#!/usr/bin/env bash
# Build, push, and roll the GuardReady ECS service.
# Uses a registry-side buildx cache so repeat builds are fast.
#
# Usage:
#   scripts/deploy.sh                # build + push + roll
#   scripts/deploy.sh --seed         # ...then refresh prod content tables
#   scripts/deploy.sh --seed-only    # skip build/push/roll, just reseed prod
#   scripts/deploy.sh --no-build     # roll the existing image (no rebuild)
#
# Requires: aws cli, docker buildx, jq, node/npm.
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
      sed -n '2,11p' "$0"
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
  command -v jq >/dev/null || { echo "✗ jq is required for --seed" >&2; exit 1; }

  echo
  echo "→ Resolving prod DATABASE_URL from task definition…"

  td_json=$(aws ecs describe-task-definition \
    --task-definition "$TASK_FAMILY" \
    --region "$REGION" \
    --query 'taskDefinition.containerDefinitions[0]' \
    --output json)

  db_url=$(echo "$td_json" | jq -r '(.environment // []) | map(select(.name=="DATABASE_URL")) | .[0].value // empty')

  if [ -z "$db_url" ]; then
    secret_arn=$(echo "$td_json" | jq -r '(.secrets // []) | map(select(.name=="DATABASE_URL")) | .[0].valueFrom // empty')
    if [ -z "$secret_arn" ]; then
      echo "✗ DATABASE_URL not in task definition env or secrets" >&2
      exit 1
    fi
    echo "  fetching secret: $secret_arn"
    case "$secret_arn" in
      arn:aws:secretsmanager:*)
        raw=$(aws secretsmanager get-secret-value \
          --secret-id "$secret_arn" --region "$REGION" \
          --query SecretString --output text)
        if echo "$raw" | jq -e . >/dev/null 2>&1; then
          parsed=$(echo "$raw" | jq -r '.DATABASE_URL // .databaseUrl // .value // empty')
          db_url="${parsed:-$raw}"
        else
          db_url="$raw"
        fi
        ;;
      arn:aws:ssm:*)
        param_name=$(echo "$secret_arn" | sed -E 's|.*:parameter/|/|')
        db_url=$(aws ssm get-parameter \
          --name "$param_name" --with-decryption --region "$REGION" \
          --query 'Parameter.Value' --output text)
        ;;
      *)
        echo "✗ unsupported secret arn: $secret_arn" >&2
        exit 1 ;;
    esac
  fi

  if [ -z "$db_url" ]; then
    echo "✗ resolved an empty DATABASE_URL" >&2
    exit 1
  fi

  echo "→ Re-seeding prod content (modules, questions, scenarios)…"
  DATABASE_URL="$db_url" npx tsx scripts/seed.ts
  echo "✓ prod seed complete."
fi

echo
echo "Tail logs with:"
echo "  aws logs tail /ecs/guardready --since 2m --follow"
