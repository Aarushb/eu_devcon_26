#!/usr/bin/env bash
# Build, push, and roll the GuardReady ECS service.
# Uses a registry-side buildx cache so repeat builds are fast.
#
# Usage:
#   scripts/deploy.sh                # build + push + roll
#   scripts/deploy.sh --seed         # ...then refresh prod content via admin api
#   scripts/deploy.sh --seed-only    # skip build/push/roll, just reseed prod
#   scripts/deploy.sh --no-build     # roll the existing image (no rebuild)
#
# Requires: aws cli, docker buildx, jq, curl, openssl.
#
# --seed flow (no laptop access to private RDS):
#   1. ensure SEED_TOKEN env var exists in the ecs task definition
#      (registers a new revision + rolls service if not present)
#   2. waits for the service to stabilize
#   3. resolves the ALB DNS name and POSTs /api/admin/seed with the token
set -euo pipefail

REGION=us-west-2
ACCOUNT=034362030163
REPO=guardready
CLUSTER=guardready
SERVICE=guardready
TASK_FAMILY=guardready
IMAGE="${ACCOUNT}.dkr.ecr.${REGION}.amazonaws.com/${REPO}"

SEED=0
SKIP_BUILD=0
for arg in "$@"; do
  case "$arg" in
    --seed)      SEED=1 ;;
    --seed-only) SEED=1; SKIP_BUILD=1 ;;
    --no-build)  SKIP_BUILD=1 ;;
    -h|--help)
      sed -n '2,18p' "$0"
      exit 0 ;;
    *)
      echo "unknown arg: $arg" >&2
      exit 2 ;;
  esac
done

cd "$(dirname "$0")/.."

if [ "$SKIP_BUILD" -eq 0 ]; then
  aws ecr get-login-password --region "$REGION" \
    | docker login --username AWS --password-stdin "${ACCOUNT}.dkr.ecr.${REGION}.amazonaws.com" >/dev/null

  docker buildx create --use --name guardready-builder >/dev/null 2>&1 || \
    docker buildx use guardready-builder

  docker buildx build \
    --platform linux/arm64 \
    --cache-to   "type=registry,ref=${IMAGE}:buildcache,mode=max" \
    --cache-from "type=registry,ref=${IMAGE}:buildcache" \
    -t "${IMAGE}:latest" \
    --push .

  aws ecs update-service \
    --cluster "$CLUSTER" --service "$SERVICE" \
    --force-new-deployment \
    --query 'service.deployments[0].{taskDef:taskDefinition,status:status}' --output json
fi

if [ "$SEED" -eq 1 ]; then
  command -v jq >/dev/null      || { echo "✗ jq required" >&2; exit 1; }
  command -v curl >/dev/null    || { echo "✗ curl required" >&2; exit 1; }
  command -v openssl >/dev/null || { echo "✗ openssl required" >&2; exit 1; }

  echo
  echo "→ Inspecting current task definition…"
  td=$(aws ecs describe-task-definition \
    --task-definition "$TASK_FAMILY" --region "$REGION" \
    --query 'taskDefinition' --output json)

  current_token=$(echo "$td" | jq -r '
    (.containerDefinitions[0].environment // [])
    | map(select(.name == "SEED_TOKEN"))
    | .[0].value // empty')

  if [ -n "$current_token" ]; then
    SEED_TOKEN="$current_token"
    echo "  using existing SEED_TOKEN from task definition"
  else
    SEED_TOKEN="${SEED_TOKEN:-$(openssl rand -hex 24)}"
    echo "  registering new task definition revision with SEED_TOKEN…"
    new_td=$(echo "$td" | jq --arg t "$SEED_TOKEN" '
      .containerDefinitions[0].environment = (
        ((.containerDefinitions[0].environment // [])
          | map(select(.name != "SEED_TOKEN")))
        + [{name: "SEED_TOKEN", value: $t}]
      )
      | del(.taskDefinitionArn, .revision, .status, .requiresAttributes,
            .compatibilities, .registeredAt, .registeredBy)
    ')
    new_arn=$(aws ecs register-task-definition \
      --cli-input-json "$new_td" --region "$REGION" \
      --query 'taskDefinition.taskDefinitionArn' --output text)
    echo "  registered $new_arn"

    aws ecs update-service \
      --cluster "$CLUSTER" --service "$SERVICE" \
      --task-definition "$new_arn" \
      --force-new-deployment \
      --query 'service.deployments[0].{taskDef:taskDefinition,status:status}' --output json

    echo "  waiting for service to stabilize (up to ~10 min)…"
    aws ecs wait services-stable \
      --cluster "$CLUSTER" --services "$SERVICE" --region "$REGION"
  fi

  echo "→ Resolving load balancer hostname…"
  tg_arn=$(aws ecs describe-services \
    --cluster "$CLUSTER" --services "$SERVICE" --region "$REGION" \
    --query 'services[0].loadBalancers[0].targetGroupArn' --output text)
  if [ -z "$tg_arn" ] || [ "$tg_arn" = "None" ]; then
    echo "✗ no target group found on service" >&2
    exit 1
  fi
  lb_arn=$(aws elbv2 describe-target-groups \
    --target-group-arns "$tg_arn" --region "$REGION" \
    --query 'TargetGroups[0].LoadBalancerArns[0]' --output text)
  host=$(aws elbv2 describe-load-balancers \
    --load-balancer-arns "$lb_arn" --region "$REGION" \
    --query 'LoadBalancers[0].DNSName' --output text)

  url="http://$host/api/admin/seed"
  echo "→ POST $url"
  resp=$(curl -fsS -X POST \
    -H "Authorization: Bearer $SEED_TOKEN" \
    --max-time 60 "$url")
  echo "$resp"
  echo "✓ prod seed complete."
fi

echo
echo "Tail logs with:"
echo "  aws logs tail /ecs/guardready --since 2m --follow"
