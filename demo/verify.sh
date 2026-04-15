#!/bin/bash
# Verification script for the Team Activity Dashboard
# Run with: npm run verify (or bash verify.sh)
#
# Checks /api/health and /api/prs endpoints against PRODUCT_SPEC.md requirements.

BASE_URL="${BASE_URL:-http://localhost:3000}"
PASS=0
FAIL=0
WARN=0

pass() { echo "   ✓ $1"; PASS=$((PASS + 1)); }
fail() { echo "   ✗ $1"; FAIL=$((FAIL + 1)); }
warn() { echo "   ⚠ $1"; WARN=$((WARN + 1)); }

# Helper: run a Node expression against piped JSON
json_check() {
  node -e "
    process.stdin.setEncoding('utf8');
    let d='';
    process.stdin.on('data',c=>d+=c);
    process.stdin.on('end',()=>{
      try {
        const data = JSON.parse(d);
        const result = (function(data){ return ${1}; })(data);
        console.log(JSON.stringify(result));
      } catch(e) { console.log('\"__ERROR__:' + e.message + '\"'); }
    });
  "
}

echo "=== Team Activity Dashboard Verification ==="
echo ""

# -------------------------------------------------------
# 1. Health check
# -------------------------------------------------------
echo "1. Health check"
HEALTH=$(curl -sf "$BASE_URL/api/health" 2>&1)

if [ $? -ne 0 ] || [ -z "$HEALTH" ]; then
  fail "Could not reach $BASE_URL/api/health — is the server running?"
  echo ""
  echo "=== Results: $PASS passed, $FAIL failed, $WARN warnings ==="
  exit 1
fi

STATUS=$(echo "$HEALTH" | json_check "data.status")
if [ "$STATUS" = '"ok"' ]; then
  USER=$(echo "$HEALTH" | json_check "data.github_user")
  pass "Healthy — authenticated as $USER"
else
  fail "Health check returned status=$STATUS"
fi

echo ""

# -------------------------------------------------------
# 2. Error handling — missing repos param
# -------------------------------------------------------
echo "2. Error handling"
NO_REPOS=$(curl -s "$BASE_URL/api/prs")
NO_REPOS_ERR=$(echo "$NO_REPOS" | json_check "data.error")

if [ "$NO_REPOS_ERR" != '"__ERROR__:' ] && [ "$NO_REPOS_ERR" != 'null' ] && [ "$NO_REPOS_ERR" != 'undefined' ]; then
  pass "Returns error when repos param missing"
  # Check specific error message per spec
  if echo "$NO_REPOS_ERR" | grep -qi "required"; then
    pass "Error message mentions 'required'"
  else
    warn "Error message should say 'repos parameter is required' per spec"
  fi
else
  fail "Expected error response for missing repos param, got: $NO_REPOS"
fi

echo ""

# -------------------------------------------------------
# 3. Valid request — response shape
# -------------------------------------------------------
TEST_REPOS="${TEST_REPOS:-gdcorp-identity/auth-python,gdcorp-identity/auth-ui,gdcorp-actions/gd-claude-code-action}"
echo "3. Response shape (/api/prs?repos=$TEST_REPOS)"
PRS=$(curl -sf "$BASE_URL/api/prs?repos=$TEST_REPOS" 2>&1)

if [ $? -ne 0 ] || [ -z "$PRS" ]; then
  fail "Could not reach /api/prs endpoint"
  echo ""
  echo "=== Results: $PASS passed, $FAIL failed, $WARN warnings ==="
  exit 1
fi

IS_ARRAY=$(echo "$PRS" | json_check "Array.isArray(data)")
if [ "$IS_ARRAY" = "true" ]; then
  pass "Response is a JSON array"
else
  fail "Expected array, got: $(echo "$PRS" | head -c 200)"
fi

COUNT=$(echo "$PRS" | json_check "data.length")
echo "   → Found $COUNT open PRs"

echo ""

# -------------------------------------------------------
# 4. PR object fields (per PRODUCT_SPEC.md)
# -------------------------------------------------------
if [ "$COUNT" != "0" ]; then
  echo "4. PR object fields (checking first item)"

  REQUIRED_FIELDS="title url repo user created_at age_days draft review_status reviewers"
  for FIELD in $REQUIRED_FIELDS; do
    VAL=$(echo "$PRS" | json_check "data[0]['$FIELD'] !== undefined ? 'present' : 'missing'")
    if [ "$VAL" = '"present"' ]; then
      pass "Field '$FIELD' present"
    else
      fail "Field '$FIELD' missing — required by PRODUCT_SPEC.md"
    fi
  done

  # ci_status is optional per spec (can be 'unknown')
  CI_VAL=$(echo "$PRS" | json_check "data[0]['ci_status'] !== undefined ? 'present' : 'missing'")
  if [ "$CI_VAL" = '"present"' ]; then
    pass "Field 'ci_status' present"
  else
    warn "Field 'ci_status' missing — spec allows 'unknown' as default"
  fi

  echo ""

  # -------------------------------------------------------
  # 5. Field value validation
  # -------------------------------------------------------
  echo "5. Field value validation"

  # age_days should be a non-negative integer
  AGE_CHECK=$(echo "$PRS" | json_check "typeof data[0].age_days === 'number' && Number.isInteger(data[0].age_days) && data[0].age_days >= 0")
  if [ "$AGE_CHECK" = "true" ]; then
    pass "age_days is a non-negative integer"
  else
    fail "age_days should be a non-negative integer"
  fi

  # draft should be a boolean
  DRAFT_CHECK=$(echo "$PRS" | json_check "typeof data[0].draft === 'boolean'")
  if [ "$DRAFT_CHECK" = "true" ]; then
    pass "draft is a boolean"
  else
    fail "draft should be a boolean"
  fi

  # review_status should be one of the allowed values
  REVIEW_CHECK=$(echo "$PRS" | json_check "['approved','changes_requested','review_pending','no_reviewers'].includes(data[0].review_status)")
  if [ "$REVIEW_CHECK" = "true" ]; then
    pass "review_status is a valid enum value"
  else
    REVIEW_VAL=$(echo "$PRS" | json_check "data[0].review_status")
    fail "review_status should be one of: approved, changes_requested, review_pending, no_reviewers — got $REVIEW_VAL"
  fi

  # reviewers should be an array of objects with login and state
  REVIEWERS_CHECK=$(echo "$PRS" | json_check "Array.isArray(data[0].reviewers)")
  if [ "$REVIEWERS_CHECK" = "true" ]; then
    pass "reviewers is an array"
  else
    fail "reviewers should be an array of { login, state } objects"
  fi

  # repo field should be in owner/repo format
  REPO_CHECK=$(echo "$PRS" | json_check "data[0].repo.includes('/')")
  if [ "$REPO_CHECK" = "true" ]; then
    pass "repo field is in owner/repo format"
  else
    fail "repo should be in 'owner/repo' format"
  fi

  echo ""

  # -------------------------------------------------------
  # 6. Cross-PR consistency checks
  # -------------------------------------------------------
  echo "6. Cross-PR checks"

  # All requested repos should appear in results (or errors array)
  REPOS_IN_RESPONSE=$(echo "$PRS" | json_check "[...new Set(data.map(pr => pr.repo))].sort().join(',')")
  echo "   → Repos in response: $REPOS_IN_RESPONSE"

  # PRs should be from the requested repos only
  FOREIGN_CHECK=$(echo "$PRS" | json_check "data.every(pr => '$TEST_REPOS'.split(',').includes(pr.repo))")
  if [ "$FOREIGN_CHECK" = "true" ]; then
    pass "All PRs belong to requested repos"
  else
    fail "Response contains PRs from unrequested repos"
  fi

else
  warn "No PRs found — field and value checks skipped"
fi

echo ""
echo "=== Results: $PASS passed, $FAIL failed, $WARN warnings ==="
[ "$FAIL" -eq 0 ] && exit 0 || exit 1
