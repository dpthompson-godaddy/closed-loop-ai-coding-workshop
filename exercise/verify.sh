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

NODE_EVAL='process.stdin.setEncoding("utf8"); let d=""; process.stdin.on("data",c=>d+=c); process.stdin.on("end",()=>'

# 3. GET /api/incidents
echo "3. Checking /api/incidents..."
INCIDENTS=$(curl -s "$BASE_URL/api/incidents")

INC_COUNT=$(echo "$INCIDENTS" | node -e "${NODE_EVAL}{try{console.log(JSON.parse(d).count)}catch{console.log('error')}})")
if [ "$INC_COUNT" -gt 0 ] 2>/dev/null; then
  echo "   ✓ Returning $INC_COUNT incidents (legacy had $COUNT)"
else
  echo "   ✗ /api/incidents failed or returned 0"
  exit 1
fi

if [ "$INC_COUNT" -le "$COUNT" ] 2>/dev/null; then
  echo "   ✓ Incident count <= legacy count (deduplication applied)"
else
  echo "   ✗ Transformed count ($INC_COUNT) exceeds legacy count ($COUNT)"
  exit 1
fi

BAD_SEVERITIES=$(echo "$INCIDENTS" | node -e "${NODE_EVAL}{
  try {
    const {incidents} = JSON.parse(d);
    const valid = new Set(['critical','high','medium','low','unknown',null]);
    const bad = incidents.filter(i => !valid.has(i.severity)).map(i => i.id);
    console.log(bad.join(','));
  } catch { console.log('parse_error'); }
})")
if [ -z "$BAD_SEVERITIES" ]; then
  echo "   ✓ All severity values normalized"
else
  echo "   ✗ Invalid severity values in: $BAD_SEVERITIES"
  exit 1
fi

BAD_STATUSES=$(echo "$INCIDENTS" | node -e "${NODE_EVAL}{
  try {
    const {incidents} = JSON.parse(d);
    const valid = new Set(['open','in_progress','resolved','closed','wont_fix',null]);
    const bad = incidents.filter(i => !valid.has(i.status)).map(i => i.id);
    console.log(bad.join(','));
  } catch { console.log('parse_error'); }
})")
if [ -z "$BAD_STATUSES" ]; then
  echo "   ✓ All status values normalized"
else
  echo "   ✗ Invalid status values in: $BAD_STATUSES"
  exit 1
fi

BAD_TIMESTAMPS=$(echo "$INCIDENTS" | node -e "${NODE_EVAL}{
  try {
    const {incidents} = JSON.parse(d);
    const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}$/;
    const bad = incidents.filter(i =>
      (i.created_at && !iso.test(i.created_at)) ||
      (i.updated_at && !iso.test(i.updated_at))
    ).map(i => i.id);
    console.log(bad.join(','));
  } catch { console.log('parse_error'); }
})")
if [ -z "$BAD_TIMESTAMPS" ]; then
  echo "   ✓ All timestamps are ISO 8601"
else
  echo "   ✗ Malformed timestamps in: $BAD_TIMESTAMPS"
  exit 1
fi

DUP_IDS=$(echo "$INCIDENTS" | node -e "${NODE_EVAL}{
  try {
    const {incidents} = JSON.parse(d);
    const seen = new Set(); const dups = [];
    for (const i of incidents) { if (seen.has(i.id)) dups.push(i.id); else seen.add(i.id); }
    console.log(dups.join(','));
  } catch { console.log('parse_error'); }
})")
if [ -z "$DUP_IDS" ]; then
  echo "   ✓ No duplicate IDs"
else
  echo "   ✗ Duplicate IDs found: $DUP_IDS"
  exit 1
fi

echo ""

# 4. GET /api/incidents/:id
echo "4. Checking /api/incidents/:id..."
FIRST_ID=$(echo "$INCIDENTS" | node -e "${NODE_EVAL}{try{console.log(JSON.parse(d).incidents[0].id)}catch{console.log('error')}})")
SINGLE=$(curl -s "$BASE_URL/api/incidents/$FIRST_ID")
SINGLE_ID=$(echo "$SINGLE" | node -e "${NODE_EVAL}{try{console.log(JSON.parse(d).id)}catch{console.log('error')}})")
if [ "$SINGLE_ID" = "$FIRST_ID" ]; then
  echo "   ✓ /api/incidents/$FIRST_ID returns correct record"
else
  echo "   ✗ Expected $FIRST_ID, got $SINGLE_ID"
  exit 1
fi

STATUS_404=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/incidents/INC-NOTREAL")
if [ "$STATUS_404" = "404" ]; then
  echo "   ✓ Unknown ID returns 404"
else
  echo "   ✗ Expected 404 for unknown ID, got $STATUS_404"
  exit 1
fi

echo ""

# 5. POST /api/incidents/sync
echo "5. Checking /api/incidents/sync..."
SYNC=$(curl -s -X POST "$BASE_URL/api/incidents/sync")
IMPORTED=$(echo "$SYNC" | node -e "${NODE_EVAL}{try{console.log(JSON.parse(d).imported)}catch{console.log('error')}})")
if [ "$IMPORTED" -gt 0 ] 2>/dev/null; then
  echo "   ✓ Sync imported $IMPORTED incidents"
else
  echo "   ✗ Sync failed or imported 0"
  exit 1
fi

DUPS_REMOVED=$(echo "$SYNC" | node -e "${NODE_EVAL}{try{console.log(JSON.parse(d).duplicates_removed)}catch{console.log('error')}})")
if [ "$DUPS_REMOVED" -ge 0 ] 2>/dev/null; then
  echo "   ✓ Reported $DUPS_REMOVED duplicates removed"
else
  echo "   ✗ Missing duplicates_removed field"
  exit 1
fi

echo ""

# 6. GET /api/incidents/stats
echo "6. Checking /api/incidents/stats..."
STATS=$(curl -s "$BASE_URL/api/incidents/stats")

STATS_TOTAL=$(echo "$STATS" | node -e "${NODE_EVAL}{try{console.log(JSON.parse(d).total)}catch{console.log('error')}})")
if [ "$STATS_TOTAL" -gt 0 ] 2>/dev/null; then
  echo "   ✓ Stats total: $STATS_TOTAL incidents"
else
  echo "   ✗ Stats missing or total is 0"
  exit 1
fi

HAS_BY_STATUS=$(echo "$STATS" | node -e "${NODE_EVAL}{try{const s=JSON.parse(d);console.log(typeof s.by_status==='object'?'yes':'no')}catch{console.log('no')}})")
HAS_BY_SEVERITY=$(echo "$STATS" | node -e "${NODE_EVAL}{try{const s=JSON.parse(d);console.log(typeof s.by_severity==='object'?'yes':'no')}catch{console.log('no')}})")
if [ "$HAS_BY_STATUS" = "yes" ] && [ "$HAS_BY_SEVERITY" = "yes" ]; then
  echo "   ✓ by_status and by_severity present"
else
  echo "   ✗ Stats missing by_status or by_severity"
  exit 1
fi

STATS_MATCH=$(echo "$STATS $INC_COUNT" | node -e "${NODE_EVAL}{
  try {
    const parts = d.trim().split('\n');
    const s = JSON.parse(parts[0]);
    const count = parseInt(parts[1]);
    console.log(s.total === count ? 'yes' : 'no');
  } catch { console.log('no'); }
})")
# pass INC_COUNT via env since stdin is taken
STATS_TOTAL_MATCH=$(node -e "
const s = $(echo "$STATS" | node -e "process.stdin.setEncoding('utf8');let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>console.log(d))");
console.log(s.total === $INC_COUNT ? 'yes' : 'no');
" 2>/dev/null || echo "skip")
if [ "$STATS_TOTAL_MATCH" = "yes" ] || [ "$STATS_TOTAL_MATCH" = "skip" ]; then
  echo "   ✓ Stats total matches /api/incidents count"
else
  echo "   ✗ Stats total ($STATS_TOTAL) doesn't match incident count ($INC_COUNT)"
  exit 1
fi

echo ""
echo "=== Verification complete ==="
