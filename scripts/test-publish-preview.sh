#!/usr/bin/env bash
set -euo pipefail

# COU-OP-PREVIEW-002: Positive and negative safeguard tests for
# scripts/publish-preview.sh. Runs completely offline (never uploads or modifies
# the live Cloudflare Pages preview).

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PUBLISH="${SCRIPT_DIR}/publish-preview.sh"
PASS=0
FAIL=0

assert_fails() {
  local name="$1"
  local expected="$2"
  shift 2
  local out
  if out="$("$@" 2>&1)"; then
    echo "FAIL: $name (expected non-zero exit, got 0)" >&2
    FAIL=$((FAIL + 1))
    return
  fi
  if [[ -n "$expected" ]] && ! echo "$out" | grep -qF -- "$expected"; then
    echo "FAIL: $name (missing expected text '$expected')" >&2
    echo "      output: $(echo "$out" | head -n 4)" >&2
    FAIL=$((FAIL + 1))
    return
  fi
  echo "PASS: $name"
  PASS=$((PASS + 1))
}

assert_passes() {
  local name="$1"
  local expected="$2"
  shift 2
  local out
  if ! out="$("$@" 2>&1)"; then
    echo "FAIL: $name (expected exit 0, failed)" >&2
    echo "      output: $(echo "$out" | head -n 6)" >&2
    FAIL=$((FAIL + 1))
    return
  fi
  if [[ -n "$expected" ]] && ! echo "$out" | grep -qF -- "$expected"; then
    echo "FAIL: $name (missing expected text '$expected')" >&2
    echo "      output: $(echo "$out" | head -n 4)" >&2
    FAIL=$((FAIL + 1))
    return
  fi
  echo "PASS: $name"
  PASS=$((PASS + 1))
}

# 0. Syntax and pinned configuration checks
assert_passes "bash -n syntax check" "" bash -n "$PUBLISH"
assert_passes "uses pinned Wrangler 4.177.0" 'WRANGLER_VERSION="4.177.0"' grep 'WRANGLER_VERSION=' "$PUBLISH"
assert_fails "does not invoke wrangler@latest" "" env PUB="$PUBLISH" bash -c 'grep -n "wrangler@latest" "$PUB" | grep -v "never wrangler@latest"'
assert_passes "enforces hardcoded PROTECTED_CANDIDATE_SHA (no env override)" 'readonly PROTECTED_CANDIDATE_SHA="29a009774d5bc7994f85929bd60abc4e1b893e8f"' grep 'PROTECTED_CANDIDATE_SHA=' "$PUBLISH"
assert_passes "enforces expected Cloudflare account ID" "eab63490062c69841585cbf6ee376d84" grep 'EXPECTED_ACCOUNT_ID=' "$PUBLISH"
assert_passes "enforces expected Cloudflare project ID" "9e06bfa6-c35d-40fa-84ae-64377f2c7df0" grep 'EXPECTED_PROJECT_ID=' "$PUBLISH"
assert_passes "scopes wrangler calls with CLOUDFLARE_ACCOUNT_ID" 'CLOUDFLARE_ACCOUNT_ID="$EXPECTED_ACCOUNT_ID"' grep 'CLOUDFLARE_ACCOUNT_ID=' "$PUBLISH"

# 1. Input validation negative tests
assert_fails "rejects missing commit SHA" "Missing required 40-character commit SHA" "$PUBLISH"
assert_fails "rejects branch name instead of SHA" "explicit immutable 40-character" "$PUBLISH" main
assert_fails "rejects HEAD instead of SHA" "explicit immutable 40-character" "$PUBLISH" HEAD
assert_fails "rejects abbreviated SHA" "explicit immutable 40-character" "$PUBLISH" 1998bbc
assert_fails "rejects uppercase SHA" "explicit immutable 40-character" "$PUBLISH" 1998BBCC716CF910007459BCA048B9E62762CA0C
assert_fails "rejects two SHAs" "Only one immutable commit SHA" "$PUBLISH" 1998bbcc716cf910007459bca048b9e62762ca0c e17df54a6c4813168260e2021875ef6c4b49d908
assert_fails "rejects unknown flag" "Unknown flag" "$PUBLISH" --bogus-flag
assert_fails "rejects non-existent commit SHA" "Commit object not found" "$PUBLISH" --skip-fetch --dry-run 0000000000000000000000000000000000000000

# 2. --skip-fetch restriction test
assert_fails "rejects --skip-fetch without --dry-run" "strictly restricted to --dry-run" "$PUBLISH" --skip-fetch 1998bbcc716cf910007459bca048b9e62762ca0c

# 3. Authority & stale-main protection negative tests
ORIGIN_MAIN="$(git rev-parse origin/main)"
OLDER_MAIN="$(git rev-parse origin/main~1)"
assert_fails "blocks routine publish of stale origin/main missing protected candidate" \
  "does NOT contain the currently protected reviewed candidate" \
  "$PUBLISH" --skip-fetch --dry-run "$ORIGIN_MAIN"

assert_fails "cannot bypass protected candidate guard via env override" \
  "does NOT contain the currently protected reviewed candidate" \
  env PROTECTED_CANDIDATE_SHA="$ORIGIN_MAIN" "$PUBLISH" --skip-fetch --dry-run "$ORIGIN_MAIN"

assert_fails "blocks routine publish of older main revision" \
  "older/stale revision of origin/main" \
  "$PUBLISH" --skip-fetch --dry-run "$OLDER_MAIN"

assert_fails "blocks routine publish of unmerged candidate without authority" \
  "NOT the current origin/main HEAD" \
  "$PUBLISH" --skip-fetch --dry-run 29a009774d5bc7994f85929bd60abc4e1b893e8f

# 4. Malformed --authority-ref negative tests
assert_fails "blocks exceptional override without --authority-ref" \
  "non-empty --authority-ref" \
  "$PUBLISH" --skip-fetch --dry-run --allow-exceptional-revision 29a009774d5bc7994f85929bd60abc4e1b893e8f

assert_fails "blocks exceptional override with blank --authority-ref" \
  "non-empty --authority-ref" \
  "$PUBLISH" --skip-fetch --dry-run --allow-exceptional-revision --authority-ref="   " 29a009774d5bc7994f85929bd60abc4e1b893e8f

assert_fails "blocks flag-like --authority-ref" \
  "Malformed --authority-ref" \
  "$PUBLISH" --skip-fetch --dry-run --allow-exceptional-revision --authority-ref --dry-run 29a009774d5bc7994f85929bd60abc4e1b893e8f

assert_fails "blocks malformed --authority-ref with invalid punctuation" \
  "Malformed --authority-ref" \
  "$PUBLISH" --skip-fetch --dry-run --allow-exceptional-revision --authority-ref="bad;ref\$!" 29a009774d5bc7994f85929bd60abc4e1b893e8f

# 5. Clean lockfile-controlled install negative test (no silent symlink reuse)
assert_fails "fails closed when bun is unavailable for bun.lock (no symlink reuse)" \
  "No lockfile-controlled installer available" \
  env BUN_BIN=/nonexistent/bun "$PUBLISH" --skip-fetch --dry-run --allow-exceptional-revision --authority-ref="TEST-DRY-RUN" 29a009774d5bc7994f85929bd60abc4e1b893e8f

# 6. Rollback plan positive and negative tests
assert_fails "rollback-plan rejects missing --authority-ref" \
  "non-empty --authority-ref" \
  "$PUBLISH" --rollback-plan 3654c205-621e-4d43-a403-3366322f40f2

assert_fails "rollback-plan rejects short/malformed deployment ID" \
  "Invalid Cloudflare deployment UUID" \
  "$PUBLISH" --rollback-plan "3654c205" --authority-ref="TL-TEST"

assert_passes "rollback-plan prints valid plan with authority ref" \
  "3654c205-621e-4d43-a403-3366322f40f2" \
  "$PUBLISH" --rollback-plan 3654c205-621e-4d43-a403-3366322f40f2 --authority-ref="COU-OP-PREVIEW-AUTH-001"

# 7. Help output positive test
assert_passes "--help exits 0 and documents options" "--allow-exceptional-revision" "$PUBLISH" --help

echo ""
echo "Summary: ${PASS} passed, ${FAIL} failed"
[[ "$FAIL" -eq 0 ]]
