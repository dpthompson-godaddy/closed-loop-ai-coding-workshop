#!/bin/bash
# Verification script for the Incident Sync service
# Run with: npm run verify (or bash verify.sh)

set -e

BASE_URL="${BASE_URL:-http://localhost:3000}"

echo "=== Incident Sync Verification ==="
echo ""

# 1. Health check
echo "1. Checking /api/health..."
HEALTH=$(curl -s "$BASE_URL/api/health")
STATUS=$(echo "$HEALTH" | node -e "process.stdin.setEncoding('utf8'); let d=''; process.stdin.on('data',c=>d+=c); process.stdin.on('end',()=>{try{console.log(JSON.parse(d).status)}catch{console.log('parse_error')}})")

if [ "$STATUS" = "ok" ]; then
  echo "   ✓ Server healthy"
else
  echo "   ✗ Health check failed: $HEALTH"
  exit 1
fi

echo ""

# 2. Legacy API check
echo "2. Checking /api/legacy/incidents..."
LEGACY=$(curl -s "$BASE_URL/api/legacy/incidents")
COUNT=$(echo "$LEGACY" | node -e "process.stdin.setEncoding('utf8'); let d=''; process.stdin.on('data',c=>d+=c); process.stdin.on('end',()=>{try{console.log(JSON.parse(d).count)}catch{console.log('error')}})")

if [ "$COUNT" -gt 0 ] 2>/dev/null; then
  echo "   ✓ Legacy API returning $COUNT incidents"
else
  echo "   ✗ Legacy API check failed"
  exit 1
fi

echo ""

# TODO: Participants add verification for new endpoints here
#
# Ideas:
#   - Check /api/incidents returns valid JSON array
#   - Verify no duplicate incidents in response
#   - Confirm all severity values are from a known set
#   - Check all timestamps are valid ISO 8601
#   - Verify no future-dated incidents (or however you decided to handle them)
#   - Check /api/incidents/stats returns expected shape
#   - Verify incident count relationships (transformed <= legacy)

echo "=== Verification complete ==="
