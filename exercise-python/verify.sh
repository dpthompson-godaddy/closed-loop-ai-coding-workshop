#!/bin/bash
# Verification script for the Incident Sync service
# Run with: uv run bash verify.sh  (or bash verify.sh directly)

set -e

BASE_URL="${BASE_URL:-http://localhost:3000}"

echo "=== Incident Sync Verification ==="
echo ""

# 1. Health check
echo "1. Checking /api/health..."
HEALTH=$(curl -s "$BASE_URL/api/health")
STATUS=$(echo "$HEALTH" | python3 -c "import sys, json; print(json.load(sys.stdin).get('status', 'error'))")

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
COUNT=$(echo "$LEGACY" | python3 -c "import sys, json; print(json.load(sys.stdin).get('count', 0))")

if [ "$COUNT" -gt 0 ] 2>/dev/null; then
  echo "   ✓ Legacy API returning $COUNT incidents"
else
  echo "   ✗ Legacy API check failed"
  exit 1
fi

echo ""

# 3. GET /api/incidents — shape, dedup, valid enums, no future dates
echo "3. Checking /api/incidents..."
INCIDENTS=$(curl -s "$BASE_URL/api/incidents")

# Returns a count and array
INC_COUNT=$(echo "$INCIDENTS" | python3 -c "import sys, json; d=json.load(sys.stdin); print(d.get('count', -1))")
INC_LEN=$(echo "$INCIDENTS" | python3 -c "import sys, json; d=json.load(sys.stdin); print(len(d.get('incidents', [])))")
if [ "$INC_COUNT" -eq "$INC_LEN" ] && [ "$INC_COUNT" -gt 0 ] 2>/dev/null; then
  echo "   ✓ Returned $INC_COUNT incidents"
else
  echo "   ✗ Unexpected shape: $INCIDENTS"
  exit 1
fi

# Count must be <= legacy count (dedup + future-date filtering)
if [ "$INC_COUNT" -le "$COUNT" ] 2>/dev/null; then
  echo "   ✓ Transformed count ($INC_COUNT) <= legacy count ($COUNT)"
else
  echo "   ✗ Transformed count ($INC_COUNT) exceeds legacy count ($COUNT)"
  exit 1
fi

# No duplicate IDs
DUPE_IDS=$(echo "$INCIDENTS" | python3 -c "
import sys, json
ids = [i['id'] for i in json.load(sys.stdin)['incidents']]
dupes = [id for id in ids if ids.count(id) > 1]
print(len(set(dupes)))
")
if [ "$DUPE_IDS" -eq 0 ] 2>/dev/null; then
  echo "   ✓ No duplicate IDs"
else
  echo "   ✗ Found duplicate IDs in response"
  exit 1
fi

# All severity values from known set
BAD_SEVERITIES=$(echo "$INCIDENTS" | python3 -c "
import sys, json
valid = {'critical', 'high', 'medium', 'low', 'unknown'}
bad = [i['id'] for i in json.load(sys.stdin)['incidents'] if i.get('severity') not in valid]
print(len(bad))
")
if [ "$BAD_SEVERITIES" -eq 0 ] 2>/dev/null; then
  echo "   ✓ All severity values are valid"
else
  echo "   ✗ Found invalid severity values"
  exit 1
fi

# All status values from known set
BAD_STATUSES=$(echo "$INCIDENTS" | python3 -c "
import sys, json
valid = {'open', 'in_progress', 'resolved', 'closed', 'wontfix', 'unknown'}
bad = [i['id'] for i in json.load(sys.stdin)['incidents'] if i.get('status') not in valid]
print(len(bad))
")
if [ "$BAD_STATUSES" -eq 0 ] 2>/dev/null; then
  echo "   ✓ All status values are valid"
else
  echo "   ✗ Found invalid status values"
  exit 1
fi

# No future-dated incidents
FUTURE=$(echo "$INCIDENTS" | python3 -c "
import sys, json
from datetime import datetime, timezone
now = datetime.now(timezone.utc).timestamp()
future = [i['id'] for i in json.load(sys.stdin)['incidents']
          if i.get('created_at') and datetime.fromisoformat(i['created_at']).timestamp() > now]
print(len(future))
")
if [ "$FUTURE" -eq 0 ] 2>/dev/null; then
  echo "   ✓ No future-dated incidents"
else
  echo "   ✗ Found $FUTURE future-dated incident(s)"
  exit 1
fi

# All timestamps are ISO 8601
BAD_TS=$(echo "$INCIDENTS" | python3 -c "
import sys, json
from datetime import datetime
bad = 0
for i in json.load(sys.stdin)['incidents']:
    for field in ('created_at', 'updated_at'):
        val = i.get(field)
        if val:
            try:
                datetime.fromisoformat(val)
            except ValueError:
                bad += 1
print(bad)
")
if [ "$BAD_TS" -eq 0 ] 2>/dev/null; then
  echo "   ✓ All timestamps are valid ISO 8601"
else
  echo "   ✗ Found invalid timestamps"
  exit 1
fi

echo ""

# 4. GET /api/incidents/{id} — known good ID and 404 for unknown
echo "4. Checking /api/incidents/{id}..."
SINGLE=$(curl -s "$BASE_URL/api/incidents/INC-001")
SINGLE_ID=$(echo "$SINGLE" | python3 -c "import sys, json; print(json.load(sys.stdin).get('id', ''))")
if [ "$SINGLE_ID" = "INC-001" ]; then
  echo "   ✓ Single incident returned correctly"
else
  echo "   ✗ Unexpected response: $SINGLE"
  exit 1
fi

STATUS_404=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/incidents/INC-NOTEXIST")
if [ "$STATUS_404" = "404" ]; then
  echo "   ✓ Returns 404 for unknown ID"
else
  echo "   ✗ Expected 404, got $STATUS_404"
  exit 1
fi

echo ""

# 5. POST /api/incidents/sync — triggers sync and returns summary
echo "5. Checking POST /api/incidents/sync..."
SYNC=$(curl -s -X POST "$BASE_URL/api/incidents/sync")
SYNCED=$(echo "$SYNC" | python3 -c "import sys, json; print(json.load(sys.stdin).get('synced', -1))")
DUPES=$(echo "$SYNC" | python3 -c "import sys, json; print(json.load(sys.stdin).get('duplicates_removed', -1))")
if [ "$SYNCED" -gt 0 ] && [ "$DUPES" -ge 0 ] 2>/dev/null; then
  echo "   ✓ Sync returned: $SYNCED synced, $DUPES duplicates removed"
else
  echo "   ✗ Unexpected sync response: $SYNC"
  exit 1
fi

echo ""

# 6. GET /api/incidents/stats — expected shape and sane values
echo "6. Checking /api/incidents/stats..."
STATS=$(curl -s "$BASE_URL/api/incidents/stats")
TOTAL=$(echo "$STATS" | python3 -c "import sys, json; print(json.load(sys.stdin).get('total', -1))")
HAS_BY_SEV=$(echo "$STATS" | python3 -c "import sys, json; print('by_severity' in json.load(sys.stdin))")
HAS_BY_STA=$(echo "$STATS" | python3 -c "import sys, json; print('by_status' in json.load(sys.stdin))")

if [ "$TOTAL" -gt 0 ] && [ "$HAS_BY_SEV" = "True" ] && [ "$HAS_BY_STA" = "True" ] 2>/dev/null; then
  echo "   ✓ Stats returned: total=$TOTAL"
else
  echo "   ✗ Unexpected stats response: $STATS"
  exit 1
fi

# Stats total should match /api/incidents count
if [ "$TOTAL" -eq "$INC_COUNT" ] 2>/dev/null; then
  echo "   ✓ Stats total matches /api/incidents count"
else
  echo "   ✗ Stats total ($TOTAL) != incidents count ($INC_COUNT)"
  exit 1
fi

echo ""
echo "=== Verification complete ==="
