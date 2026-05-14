#!/bin/bash
# Verification script for the Incident Sync service
# Run with: npm run verify (or bash verify.sh)

set -e

BASE_URL="${BASE_URL:-http://localhost:3000}"
PASS=0
FAIL=0

check() {
  local desc="$1"
  local result="$2"
  if [ "$result" = "true" ]; then
    echo "   ✓ $desc"
    PASS=$((PASS + 1))
  else
    echo "   ✗ $desc"
    FAIL=$((FAIL + 1))
  fi
}

echo "=== Incident Sync Verification ==="
echo ""

# 1. Health check
echo "1. Checking /api/health..."
HEALTH=$(curl -s "$BASE_URL/api/health")
STATUS=$(echo "$HEALTH" | node -e "process.stdin.setEncoding('utf8'); let d=''; process.stdin.on('data',c=>d+=c); process.stdin.on('end',()=>{try{console.log(JSON.parse(d).status)}catch{console.log('parse_error')}})")

if [ "$STATUS" = "ok" ]; then
  echo "   ✓ Server healthy"
  PASS=$((PASS + 1))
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
  PASS=$((PASS + 1))
else
  echo "   ✗ Legacy API check failed"
  exit 1
fi

echo ""

# 3. Sync endpoint
echo "3. Checking POST /api/incidents/sync..."
SYNC=$(curl -s -X POST "$BASE_URL/api/incidents/sync")
SYNCED=$(echo "$SYNC" | node -e "process.stdin.setEncoding('utf8'); let d=''; process.stdin.on('data',c=>d+=c); process.stdin.on('end',()=>{try{console.log(JSON.parse(d).synced)}catch{console.log('error')}})")

check "Sync returns a number" "$([ "$SYNCED" -gt 0 ] 2>/dev/null && echo true || echo false)"
check "Synced count is 19 (after dedup)" "$([ "$SYNCED" = "19" ] && echo true || echo false)"

echo ""

# 4. Incidents endpoint
echo "4. Checking GET /api/incidents..."
INCIDENTS=$(curl -s "$BASE_URL/api/incidents")

# Check it returns valid JSON with incidents array
INC_COUNT=$(echo "$INCIDENTS" | node -e "
process.stdin.setEncoding('utf8'); let d='';
process.stdin.on('data',c=>d+=c);
process.stdin.on('end',()=>{
  try { const j=JSON.parse(d); console.log(Array.isArray(j.incidents)?j.incidents.length:'not_array') }
  catch { console.log('parse_error') }
})")

check "Returns JSON with incidents array" "$([ "$INC_COUNT" != "not_array" ] && [ "$INC_COUNT" != "parse_error" ] && echo true || echo false)"
check "Contains 19 incidents (no duplicates)" "$([ "$INC_COUNT" = "19" ] && echo true || echo false)"

# Check data quality
echo "$INCIDENTS" | node -e "
process.stdin.setEncoding('utf8'); let d='';
process.stdin.on('data',c=>d+=c);
process.stdin.on('end',()=>{
  const data = JSON.parse(d);
  const incidents = data.incidents;
  const validSeverities = ['critical','high','medium','low','unknown'];
  const validStatuses = ['open','in_progress','resolved','closed','wontfix'];
  const isoRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}.\d{3}Z$/;

  const allSeverityValid = incidents.every(i => validSeverities.includes(i.severity));
  const allStatusValid = incidents.every(i => validStatuses.includes(i.status));
  const allTimestampsISO = incidents.every(i => isoRegex.test(i.created_at) && isoRegex.test(i.updated_at));
  const noEmptyTitles = incidents.every(i => i.title && i.title.length > 0);
  const noUnassigned = incidents.every(i => i.assignee !== 'unassigned');
  const noDuplicateId = new Set(incidents.map(i=>i.id)).size === incidents.length;
  const noINC012 = !incidents.some(i => i.id === 'INC-012');
  const hasFutureFlag = incidents.every(i => typeof i.has_future_date === 'boolean');
  const hasAllFields = incidents.every(i =>
    'id' in i && 'title' in i && 'description' in i && 'severity' in i &&
    'status' in i && 'created_at' in i && 'updated_at' in i && 'assignee' in i &&
    'tags' in i && 'source_system' in i && 'has_future_date' in i
  );

  console.log(JSON.stringify({
    allSeverityValid, allStatusValid, allTimestampsISO,
    noEmptyTitles, noUnassigned, noDuplicateId, noINC012,
    hasFutureFlag, hasAllFields
  }));
})" | node -e "
process.stdin.setEncoding('utf8'); let d='';
process.stdin.on('data',c=>d+=c);
process.stdin.on('end',()=>{
  const r = JSON.parse(d);
  const checks = [
    ['All severities valid', r.allSeverityValid],
    ['All statuses valid', r.allStatusValid],
    ['All timestamps ISO 8601', r.allTimestampsISO],
    ['No empty titles', r.noEmptyTitles],
    ['No raw unassigned strings', r.noUnassigned],
    ['No duplicate IDs', r.noDuplicateId],
    ['INC-012 removed (duplicate)', r.noINC012],
    ['has_future_date flag present', r.hasFutureFlag],
    ['All required fields present', r.hasAllFields]
  ];
  checks.forEach(([desc, pass]) => {
    console.log('   ' + (pass ? '✓' : '✗') + ' ' + desc);
    console.error(pass ? 'PASS' : 'FAIL');
  });
})" 2>&1 | while IFS= read -r line; do
  if [[ "$line" == PASS ]]; then
    PASS=$((PASS + 1))
  elif [[ "$line" == FAIL ]]; then
    FAIL=$((FAIL + 1))
  else
    echo "$line"
  fi
done

echo ""

# 5. Single incident endpoint
echo "5. Checking GET /api/incidents/:id..."
SINGLE=$(curl -s "$BASE_URL/api/incidents/INC-001")
SINGLE_ID=$(echo "$SINGLE" | node -e "process.stdin.setEncoding('utf8'); let d=''; process.stdin.on('data',c=>d+=c); process.stdin.on('end',()=>{try{console.log(JSON.parse(d).id)}catch{console.log('error')}})")
check "GET /api/incidents/INC-001 returns correct incident" "$([ "$SINGLE_ID" = "INC-001" ] && echo true || echo false)"

NOT_FOUND_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/incidents/INC-999")
check "GET /api/incidents/INC-999 returns 404" "$([ "$NOT_FOUND_STATUS" = "404" ] && echo true || echo false)"

echo ""

# 6. Stats endpoint
echo "6. Checking GET /api/incidents/stats..."
STATS=$(curl -s "$BASE_URL/api/incidents/stats")
echo "$STATS" | node -e "
process.stdin.setEncoding('utf8'); let d='';
process.stdin.on('data',c=>d+=c);
process.stdin.on('end',()=>{
  try {
    const s = JSON.parse(d);
    const hasTotal = typeof s.total === 'number' && s.total === 19;
    const hasBySeverity = typeof s.by_severity === 'object' && Object.values(s.by_severity).reduce((a,b)=>a+b,0) === s.total;
    const hasByStatus = typeof s.by_status === 'object' && Object.values(s.by_status).reduce((a,b)=>a+b,0) === s.total;
    const hasAvgRes = typeof s.avg_resolution_hours === 'number' && s.avg_resolution_hours > 0;

    const checks = [
      ['total is 19', hasTotal],
      ['by_severity sums to total', hasBySeverity],
      ['by_status sums to total', hasByStatus],
      ['avg_resolution_hours is positive number', hasAvgRes]
    ];
    checks.forEach(([desc, pass]) => console.log('   ' + (pass ? '✓' : '✗') + ' ' + desc));

    if (!hasTotal || !hasBySeverity || !hasByStatus || !hasAvgRes) process.exit(1);
  } catch(e) {
    console.log('   ✗ Stats endpoint returned invalid JSON');
    process.exit(1);
  }
})"

echo ""
echo "=== Verification complete ==="
