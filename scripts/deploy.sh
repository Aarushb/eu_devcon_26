#!/usr/bin/env bash
# Build, push, and roll the GuardReady ECS service.
# Uses a registry-side buildx cache so repeat builds are fast.
set -euo pipefail

REGION=us-west-2
ACCOUNT=034362030163
REPO=guardready
CLUSTER=guardready
SERVICE=guardready
IMAGE="${ACCOUNT}.dkr.ecr.${REGION}.amazonaws.com/${REPO}"

cd "$(dirname "$0")/.."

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

echo
echo "Rolling. Tail with:"
echo "  aws logs tail /ecs/guardready --since 2m --follow"
