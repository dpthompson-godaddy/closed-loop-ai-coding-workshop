#!/bin/bash
# Post-exercise sanity check — run this to see if your implementation clears the minimum bar.
# This is for YOU, not for the agent. Don't add this to CLAUDE.md or verify.sh.

set -e

BASE_URL="${BASE_URL:-http://localhost:3000}"
PASS=0
FAIL=0

check() {
  local desc="$1"
  local result="$2"
  if [ "$result" = "true" ]; then
    echo "  ✓ $desc"
    PASS=$((PASS + 1))
  else
    echo "  ✗ $desc"
    FAIL=$((FAIL + 1))
  fi
}

echo "=== Exercise Sanity Check ==="
echo ""

# Can we reach the endpoint?
echo "1. Endpoint exists"
RESPONSE=$(curl -s -w "\n%{http_code}" "$BASE_URL/api/incidents" 2>/dev/null)
HTTP_CODE=$(echo "$RESPONSE" | tail -1)
BODY=$(echo "$RESPONSE" | sed '$d')

check "GET /api/incidents returns 200" "$([ "$HTTP_CODE" = "200" ] && echo true || echo false)"

if [ "$HTTP_CODE" != "200" ]; then
  echo ""
  echo "  Endpoint not responding. Is the server running? (npm run dev)"
  echo "  Stopping early."
  exit 1
fi

# Valid JSON array?
echo ""
echo "2. Response shape"
IS_ARRAY=$(echo "$BODY" | node -e "
  process.stdin.setEncoding('utf8');
  let d=''; process.stdin.on('data',c=>d+=c);
  process.stdin.on('end',()=>{
    try {
      const j=JSON.parse(d);
      const arr = Array.isArray(j) ? j : (j.incidents || j.data || []);
      console.log(Array.isArray(arr) && arr.length > 0 ? 'true' : 'false');
    } catch { console.log('false'); }
  });
")
check "Response contains an array of incidents" "$IS_ARRAY"

# Parse incidents for remaining checks
CHECKS=$(echo "$BODY" | node -e "
  process.stdin.setEncoding('utf8');
  let d=''; process.stdin.on('data',c=>d+=c);
  process.stdin.on('end',()=>{
    try {
      const j = JSON.parse(d);
      const incidents = Array.isArray(j) ? j : (j.incidents || j.data || []);

      // Count
      const count = incidents.length;

      // Severity: check no raw legacy strings
      const legacyStrings = ['CRITICAL','HIGH','high','P1','Low',''];
      const rawSeverities = incidents.filter(i =>
        legacyStrings.includes(i.severity)
      );
      const severitiesClean = rawSeverities.length === 0;

      // Timestamps: check ISO 8601
      const hasUnixTs = incidents.some(i => {
        const ts = i.created_at || i.created || i.timestamp;
        return typeof ts === 'number';
      });

      // Future dates
      const now = Date.now();
      const hasFuture = incidents.some(i => {
        const ts = i.created_at || i.created || i.timestamp;
        const d = new Date(ts);
        return d.getTime() > now;
      });

      // Empty titles
      const emptyTitles = incidents.filter(i => !i.title || i.title.trim() === '');

      // Duplicates (by legacy ID if present, or by title)
      const titles = incidents.map(i => i.title).filter(Boolean);
      const hasDupTitles = titles.length !== new Set(titles).size;

      console.log(JSON.stringify({
        count,
        severitiesClean,
        hasUnixTs,
        hasFuture,
        emptyTitleCount: emptyTitles.length,
        hasDupTitles
      }));
    } catch(e) { console.log(JSON.stringify({error: e.message})); }
  });
")

COUNT=$(echo "$CHECKS" | node -e "process.stdin.setEncoding('utf8');let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>console.log(JSON.parse(d).count||0))")
SEV_CLEAN=$(echo "$CHECKS" | node -e "process.stdin.setEncoding('utf8');let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>console.log(JSON.parse(d).severitiesClean||false))")
HAS_UNIX=$(echo "$CHECKS" | node -e "process.stdin.setEncoding('utf8');let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>console.log(JSON.parse(d).hasUnixTs||false))")
HAS_FUTURE=$(echo "$CHECKS" | node -e "process.stdin.setEncoding('utf8');let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>console.log(JSON.parse(d).hasFuture||false))")
EMPTY_TITLES=$(echo "$CHECKS" | node -e "process.stdin.setEncoding('utf8');let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>console.log(JSON.parse(d).emptyTitleCount||0))")
HAS_DUPS=$(echo "$CHECKS" | node -e "process.stdin.setEncoding('utf8');let d='';process.stdin.on('data',c=>d+=c);process.stdin.on('end',()=>console.log(JSON.parse(d).hasDupTitles||false))")

echo ""
echo "3. Data quality ($COUNT incidents)"
check "Fewer than 20 incidents (duplicates handled)" "$([ "$COUNT" -lt 20 ] && echo true || echo false)"
check "Severities normalized (no raw legacy strings)" "$SEV_CLEAN"
check "No unix timestamps (all ISO 8601)" "$([ "$HAS_UNIX" = "false" ] && echo true || echo false)"
check "No future-dated incidents" "$([ "$HAS_FUTURE" = "false" ] && echo true || echo false)"
check "No empty titles passed through" "$([ "$EMPTY_TITLES" = "0" ] && echo true || echo false)"
check "No duplicate incidents" "$([ "$HAS_DUPS" = "false" ] && echo true || echo false)"

# Single incident endpoint
echo ""
echo "4. Single incident endpoint"
SINGLE_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/incidents/INC-001" 2>/dev/null)
NOT_FOUND_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/incidents/NOPE-999" 2>/dev/null)
check "GET /api/incidents/:id returns 200 for valid ID" "$([ "$SINGLE_CODE" = "200" ] && echo true || echo false)"
check "GET /api/incidents/:id returns 404 for invalid ID" "$([ "$NOT_FOUND_CODE" = "404" ] && echo true || echo false)"

# Summary
echo ""
echo "=== Results: $PASS passed, $FAIL failed ==="
if [ "$FAIL" -eq 0 ]; then
  echo "All checks passed. Nice work."
else
  echo "Some checks failed — but that might be a deliberate design choice."
  echo "Check CHECKLIST.md to see what each check is testing."
fi
