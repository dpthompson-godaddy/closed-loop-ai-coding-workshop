#!/bin/bash
# Verification script for the Team Activity Dashboard
# Run with: npm run verify (or bash verify.sh)
#
# This script checks that the API is running and returning valid data.
# Participants should extend this to verify their /api/prs endpoint.

set -e

BASE_URL="${BASE_URL:-http://localhost:3000}"

echo "=== Team Activity Dashboard Verification ==="
echo ""

# 1. Health check
echo "1. Checking /api/health..."
HEALTH=$(curl -s "$BASE_URL/api/health")
STATUS=$(echo "$HEALTH" | node -e "process.stdin.setEncoding('utf8'); let d=''; process.stdin.on('data',c=>d+=c); process.stdin.on('end',()=>{try{console.log(JSON.parse(d).status)}catch{console.log('parse_error')}})")

if [ "$STATUS" = "ok" ]; then
  USER=$(echo "$HEALTH" | node -e "process.stdin.setEncoding('utf8'); let d=''; process.stdin.on('data',c=>d+=c); process.stdin.on('end',()=>console.log(JSON.parse(d).github_user))")
  echo "   ✓ Healthy — authenticated as $USER"
else
  echo "   ✗ Health check failed: $HEALTH"
  exit 1
fi

echo ""

# TODO: Participants add verification for /api/prs here
# Example:
#   echo "2. Checking /api/prs..."
#   PRS=$(curl -s "$BASE_URL/api/prs?repos=org/repo1,org/repo2")
#   COUNT=$(echo "$PRS" | node -e "...")
#   echo "   ✓ Found $COUNT open PRs"

echo "=== Verification complete ==="
