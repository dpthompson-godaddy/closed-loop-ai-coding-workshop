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

# 3. GET /api/incidents
echo "3. Checking /api/incidents..."
INCIDENTS=$(curl -s "$BASE_URL/api/incidents")

COUNT=$(echo "$INCIDENTS" | node -e "
  process.stdin.setEncoding('utf8'); let d='';
  process.stdin.on('data',c=>d+=c);
  process.stdin.on('end',()=>{ try{ console.log(JSON.parse(d).count) }catch{ console.log('error') } })
")

if [ "$COUNT" = "19" ]; then
  echo "   ✓ Returns 19 incidents (duplicates removed)"
else
  echo "   ✗ Expected 19 incidents, got: $COUNT"
  exit 1
fi

SEVERITY_VALID=$(echo "$INCIDENTS" | node -e "
  process.stdin.setEncoding('utf8'); let d='';
  process.stdin.on('data',c=>d+=c);
  process.stdin.on('end',()=>{
    const allowed = new Set(['critical','high','low','unknown']);
    const { incidents } = JSON.parse(d);
    const bad = incidents.filter(i => !allowed.has(i.severity));
    if (bad.length) console.log('BAD: ' + bad.map(i => i.id + '=' + i.severity).join(', '));
    else console.log('ok');
  })
")
if [ "$SEVERITY_VALID" = "ok" ]; then
  echo "   ✓ All severity values normalized"
else
  echo "   ✗ Invalid severity values: $SEVERITY_VALID"
  exit 1
fi

STATUS_VALID=$(echo "$INCIDENTS" | node -e "
  process.stdin.setEncoding('utf8'); let d='';
  process.stdin.on('data',c=>d+=c);
  process.stdin.on('end',()=>{
    const allowed = new Set(['open','in_progress','resolved','wontfix']);
    const { incidents } = JSON.parse(d);
    const bad = incidents.filter(i => !allowed.has(i.status));
    if (bad.length) console.log('BAD: ' + bad.map(i => i.id + '=' + i.status).join(', '));
    else console.log('ok');
  })
")
if [ "$STATUS_VALID" = "ok" ]; then
  echo "   ✓ All status values normalized"
else
  echo "   ✗ Invalid status values: $STATUS_VALID"
  exit 1
fi

TIMESTAMP_VALID=$(echo "$INCIDENTS" | node -e "
  process.stdin.setEncoding('utf8'); let d='';
  process.stdin.on('data',c=>d+=c);
  process.stdin.on('end',()=>{
    const { incidents } = JSON.parse(d);
    const bad = incidents.filter(i => isNaN(Date.parse(i.created_at)) || isNaN(Date.parse(i.updated_at)));
    if (bad.length) console.log('BAD: ' + bad.map(i => i.id).join(', '));
    else console.log('ok');
  })
")
if [ "$TIMESTAMP_VALID" = "ok" ]; then
  echo "   ✓ All timestamps are valid ISO 8601"
else
  echo "   ✗ Invalid timestamps: $TIMESTAMP_VALID"
  exit 1
fi

NO_DUPE=$(echo "$INCIDENTS" | node -e "
  process.stdin.setEncoding('utf8'); let d='';
  process.stdin.on('data',c=>d+=c);
  process.stdin.on('end',()=>{
    const { incidents } = JSON.parse(d);
    const hasINC012 = incidents.some(i => i.id === 'INC-012');
    console.log(hasINC012 ? 'FOUND_DUPLICATE' : 'ok');
  })
")
if [ "$NO_DUPE" = "ok" ]; then
  echo "   ✓ INC-012 deduplicated (not present)"
else
  echo "   ✗ INC-012 still present — duplicate not removed"
  exit 1
fi

echo ""

# 4. GET /api/incidents/:id
echo "4. Checking /api/incidents/:id..."
INC001=$(curl -s "$BASE_URL/api/incidents/INC-001")
SEV=$(echo "$INC001" | node -e "process.stdin.setEncoding('utf8'); let d=''; process.stdin.on('data',c=>d+=c); process.stdin.on('end',()=>{ console.log(JSON.parse(d).severity) })")
if [ "$SEV" = "critical" ]; then
  echo "   ✓ INC-001 severity is critical"
else
  echo "   ✗ INC-001 severity expected 'critical', got: $SEV"
  exit 1
fi

STATUS_404=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/incidents/INC-012")
if [ "$STATUS_404" = "404" ]; then
  echo "   ✓ INC-012 returns 404 (deduplicated)"
else
  echo "   ✗ INC-012 should return 404, got: $STATUS_404"
  exit 1
fi

NOT_FOUND=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/incidents/INC-999")
if [ "$NOT_FOUND" = "404" ]; then
  echo "   ✓ Unknown id returns 404"
else
  echo "   ✗ Unknown id should return 404, got: $NOT_FOUND"
  exit 1
fi

echo ""

# 5. POST /api/incidents/sync
echo "5. Checking POST /api/incidents/sync..."
SYNC=$(curl -s -X POST "$BASE_URL/api/incidents/sync")
SYNCED=$(echo "$SYNC" | node -e "process.stdin.setEncoding('utf8'); let d=''; process.stdin.on('data',c=>d+=c); process.stdin.on('end',()=>{ try{ console.log(JSON.parse(d).synced) }catch{ console.log('error') } })")
DUPES=$(echo "$SYNC" | node -e "process.stdin.setEncoding('utf8'); let d=''; process.stdin.on('data',c=>d+=c); process.stdin.on('end',()=>{ try{ console.log(JSON.parse(d).duplicates_removed) }catch{ console.log('error') } })")

if [ "$SYNCED" = "19" ] && [ "$DUPES" = "1" ]; then
  echo "   ✓ Sync returned synced=19, duplicates_removed=1"
else
  echo "   ✗ Sync expected synced=19 duplicates_removed=1, got: synced=$SYNCED duplicates_removed=$DUPES"
  exit 1
fi

echo ""

# 6. GET /api/incidents/stats
echo "6. Checking /api/incidents/stats..."
STATS=$(curl -s "$BASE_URL/api/incidents/stats")

TOTAL=$(echo "$STATS" | node -e "process.stdin.setEncoding('utf8'); let d=''; process.stdin.on('data',c=>d+=c); process.stdin.on('end',()=>{ console.log(JSON.parse(d).total) })")
if [ "$TOTAL" = "19" ]; then
  echo "   ✓ stats.total = 19"
else
  echo "   ✗ stats.total expected 19, got: $TOTAL"
  exit 1
fi

STATS_VALID=$(echo "$STATS" | node -e "
  process.stdin.setEncoding('utf8'); let d='';
  process.stdin.on('data',c=>d+=c);
  process.stdin.on('end',()=>{
    const s = JSON.parse(d);
    const errs = [];
    if (s.count_by_severity.critical !== 5) errs.push('critical=' + s.count_by_severity.critical);
    if (s.count_by_severity.high    !== 10) errs.push('high='    + s.count_by_severity.high);
    if (s.count_by_severity.low     !== 3)  errs.push('low='     + s.count_by_severity.low);
    if (s.count_by_severity.unknown !== 1)  errs.push('unknown=' + s.count_by_severity.unknown);
    if (s.count_by_status.open        !== 6) errs.push('open='        + s.count_by_status.open);
    if (s.count_by_status.in_progress !== 4) errs.push('in_progress=' + s.count_by_status.in_progress);
    if (s.count_by_status.resolved    !== 8) errs.push('resolved='    + s.count_by_status.resolved);
    if (s.count_by_status.wontfix     !== 1) errs.push('wontfix='     + s.count_by_status.wontfix);
    if (s.avg_resolution_time_ms !== 86400000) errs.push('avg_ms=' + s.avg_resolution_time_ms);
    if (errs.length) console.log('BAD: ' + errs.join(', '));
    else console.log('ok');
  })
")
if [ "$STATS_VALID" = "ok" ]; then
  echo "   ✓ Stats counts and avg_resolution_time_ms are correct"
else
  echo "   ✗ Stats mismatch: $STATS_VALID"
  exit 1
fi

echo ""
echo "=== Verification complete ==="
