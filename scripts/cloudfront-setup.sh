#!/usr/bin/env bash
# Put CloudFront in front of the GuardReady ALB so the site is served over HTTPS.
# Browsers require a secure context for navigator.mediaDevices (the mic).
#
# Usage: scripts/cloudfront-setup.sh
# Requires: aws cli, jq.
set -euo pipefail

REGION=us-west-2
CLUSTER=guardready
SERVICE=guardready

command -v jq >/dev/null || { echo "✗ jq required" >&2; exit 1; }

echo "→ Resolving ALB DNS name…"
tg_arn=$(aws ecs describe-services \
  --cluster "$CLUSTER" --services "$SERVICE" --region "$REGION" \
  --query 'services[0].loadBalancers[0].targetGroupArn' --output text)
lb_arn=$(aws elbv2 describe-target-groups \
  --target-group-arns "$tg_arn" --region "$REGION" \
  --query 'TargetGroups[0].LoadBalancerArns[0]' --output text)
alb_host=$(aws elbv2 describe-load-balancers \
  --load-balancer-arns "$lb_arn" --region "$REGION" \
  --query 'LoadBalancers[0].DNSName' --output text)
echo "  ALB: $alb_host"

# AWS managed policies (these IDs are stable across accounts):
CACHE_DISABLED=4135ea2d-6df8-44a3-9df3-4b5a84be39ad   # CachingDisabled
ORIGIN_ALL_VIEWER=216adef6-5c7f-47e4-b989-5492eafa07d3 # AllViewer (forwards all headers/cookies/qs)

CALLER_REF="guardready-$(date +%s)"

cat >/tmp/cf-config.json <<JSON
{
  "CallerReference": "$CALLER_REF",
  "Comment": "GuardReady HTTPS front for ALB",
  "Enabled": true,
  "PriceClass": "PriceClass_100",
  "HttpVersion": "http2",
  "IsIPV6Enabled": true,
  "Origins": {
    "Quantity": 1,
    "Items": [{
      "Id": "alb-origin",
      "DomainName": "$alb_host",
      "CustomOriginConfig": {
        "HTTPPort": 80,
        "HTTPSPort": 443,
        "OriginProtocolPolicy": "http-only",
        "OriginSslProtocols": { "Quantity": 1, "Items": ["TLSv1.2"] },
        "OriginReadTimeout": 60,
        "OriginKeepaliveTimeout": 5
      },
      "CustomHeaders": { "Quantity": 0 }
    }]
  },
  "DefaultCacheBehavior": {
    "TargetOriginId": "alb-origin",
    "ViewerProtocolPolicy": "redirect-to-https",
    "AllowedMethods": {
      "Quantity": 7,
      "Items": ["GET","HEAD","OPTIONS","PUT","POST","PATCH","DELETE"],
      "CachedMethods": { "Quantity": 2, "Items": ["GET","HEAD"] }
    },
    "Compress": true,
    "CachePolicyId": "$CACHE_DISABLED",
    "OriginRequestPolicyId": "$ORIGIN_ALL_VIEWER"
  },
  "DefaultRootObject": "",
  "ViewerCertificate": { "CloudFrontDefaultCertificate": true }
}
JSON

echo "→ Creating CloudFront distribution…"
out=$(aws cloudfront create-distribution --distribution-config file:///tmp/cf-config.json)
dist_id=$(echo "$out" | jq -r '.Distribution.Id')
domain=$(echo "$out" | jq -r '.Distribution.DomainName')

echo
echo "✓ Distribution created."
echo "  ID:     $dist_id"
echo "  HTTPS:  https://$domain"
echo
echo "Deployment takes ~5–10 min to finish (status InProgress → Deployed)."
echo "Watch with:"
echo "  aws cloudfront get-distribution --id $dist_id --query 'Distribution.Status' --output text"
