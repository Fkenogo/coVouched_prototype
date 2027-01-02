#!/usr/bin/env bash
set -euo pipefail

# COU-OP-PREVIEW-002 / COU-OP-ALIGN-002-P2: Positive and negative safeguard tests for
# scripts/publish-preview.sh. Runs completely offline in isolated temporary git
# repositories (never alters real repository refs, uploads, or modifies the live
# Cloudflare Pages preview). Deterministic regardless of whether prior candidates
# have been merged into origin/main.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PUBLISH="${SCRIPT_DIR}/publish-preview.sh"
EXPECTED_PIN="38d0bbb721bedb23db4ba36e332e5f2e452a6891"
PASS=0
FAIL=0

TMP_ROOT="$(mktemp -d "${TMPDIR:-/tmp}/covouched-safeguard-test.XXXXXX")"
cleanup() {
  rm -rf "$TMP_ROOT"
}
trap cleanup EXIT INT TERM

# Create an isolated temporary git repo with deterministic commits and refs
# simulating:
#   base_commit -> stale_origin_main (origin/main HEAD, missing protected candidate)
#   base_commit -> protected_candidate (divergent commit, not in stale_origin_main)
#   base_commit -> unmerged_candidate (divergent commit, not origin/main HEAD)
TEST_REPO="${TMP_ROOT}/repo"
mkdir -p "$TEST_REPO"
git -C "$TEST_REPO" init -q -b main
git -C "$TEST_REPO" config user.email "test@covouched.local"
git -C "$TEST_REPO" config user.name "Safeguard Test"

echo "base" > "$TEST_REPO/README.md"
echo "{}" > "$TEST_REPO/bun.lock"
git -C "$TEST_REPO" add README.md bun.lock
git -C "$TEST_REPO" commit -q -m "base commit"
BASE_COMMIT="$(git -C "$TEST_REPO" rev-parse HEAD)"

echo "stale-main" >> "$TEST_REPO/README.md"
git -C "$TEST_REPO" add README.md
git -C "$TEST_REPO" commit -q -m "stale origin/main commit"
STALE_ORIGIN_MAIN="$(git -C "$TEST_REPO" rev-parse HEAD)"
git -C "$TEST_REPO" update-ref refs/remotes/origin/main "$STALE_ORIGIN_MAIN"

git -C "$TEST_REPO" checkout -q -b protected-branch "$BASE_COMMIT"
echo "protected" >> "$TEST_REPO/README.md"
git -C "$TEST_REPO" add README.md
git -C "$TEST_REPO" commit -q -m "protected reviewed candidate"
PROTECTED_FIXTURE_SHA="$(git -C "$TEST_REPO" rev-parse HEAD)"

git -C "$TEST_REPO" checkout -q -b feature-unmerged "$BASE_COMMIT"
echo "feature" >> "$TEST_REPO/README.md"
git -C "$TEST_REPO" add README.md
git -C "$TEST_REPO" commit -q -m "unmerged feature candidate"
UNMERGED_FIXTURE_SHA="$(git -C "$TEST_REPO" rev-parse HEAD)"

git -C "$TEST_REPO" checkout -q -b feat/cou-op-adm-001 "$BASE_COMMIT"
echo "admin-candidate" >> "$TEST_REPO/README.md"
git -C "$TEST_REPO" add README.md
git -C "$TEST_REPO" commit -q -m "authorised candidate branch commit"
CANDIDATE_FIXTURE_SHA="$(git -C "$TEST_REPO" rev-parse HEAD)"
git -C "$TEST_REPO" update-ref refs/remotes/origin/feat/cou-op-adm-001 "$CANDIDATE_FIXTURE_SHA"

git -C "$TEST_REPO" checkout -q main

# Prepare a copy of publish-preview.sh pinned to the fixture protected candidate
# solely to test the protected-candidate ancestry and env-override guards
# against the isolated temporary repository.
FIXTURE_PUBLISH="${TMP_ROOT}/publish-preview-fixture.sh"
sed "s|^readonly PROTECTED_CANDIDATE_SHA=\"[0-9a-f]\{40\}\"|readonly PROTECTED_CANDIDATE_SHA=\"${PROTECTED_FIXTURE_SHA}\"|" \
  "$PUBLISH" > "$FIXTURE_PUBLISH"
chmod +x "$FIXTURE_PUBLISH"

# Prepare a second copy pinned to a non-existent SHA to verify fail-closed
# behaviour when the protected candidate object is absent locally.
MISSING_SHA="deadbeefdeadbeefdeadbeefdeadbeefdeadbeef"
MISSING_PUBLISH="${TMP_ROOT}/publish-preview-missing.sh"
sed "s|^readonly PROTECTED_CANDIDATE_SHA=\"[0-9a-f]\{40\}\"|readonly PROTECTED_CANDIDATE_SHA=\"${MISSING_SHA}\"|" \
  "$PUBLISH" > "$MISSING_PUBLISH"
chmod +x "$MISSING_PUBLISH"

# Helper that executes the given publish-preview script inside $TEST_REPO.
run_in_repo() {
  local script="$1"
  shift
  (cd "$TEST_REPO" && "$script" "$@")
}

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

# 0. Syntax and pinned configuration checks (always against real publish-preview.sh)
assert_passes "bash -n syntax check" "" bash -n "$PUBLISH"
assert_passes "uses pinned Wrangler 4.177.0" 'WRANGLER_VERSION="4.177.0"' grep 'WRANGLER_VERSION=' "$PUBLISH"
assert_fails "does not invoke wrangler@latest" "" env PUB="$PUBLISH" bash -c 'grep -n "wrangler@latest" "$PUB" | grep -v "never wrangler@latest"'
assert_passes "enforces hardcoded PROTECTED_CANDIDATE_SHA (no env override)" "readonly PROTECTED_CANDIDATE_SHA=\"${EXPECTED_PIN}\"" grep 'PROTECTED_CANDIDATE_SHA=' "$PUBLISH"
assert_passes "enforces expected Cloudflare account ID" "eab63490062c69841585cbf6ee376d84" grep 'EXPECTED_ACCOUNT_ID=' "$PUBLISH"
assert_passes "enforces expected Cloudflare project ID" "9e06bfa6-c35d-40fa-84ae-64377f2c7df0" grep 'EXPECTED_PROJECT_ID=' "$PUBLISH"
assert_passes "scopes wrangler calls with CLOUDFLARE_ACCOUNT_ID" 'CLOUDFLARE_ACCOUNT_ID="$EXPECTED_ACCOUNT_ID"' grep 'CLOUDFLARE_ACCOUNT_ID=' "$PUBLISH"
assert_fails "no obsolete PR #17-#21 integration message" "" grep -E 'PRs #17-#21|on PR #22' "$PUBLISH"

# 1. Input validation negative tests
assert_fails "rejects missing commit SHA" "Missing required 40-character commit SHA" "$PUBLISH"
assert_fails "rejects branch name instead of SHA" "explicit immutable 40-character" "$PUBLISH" main
assert_fails "rejects HEAD instead of SHA" "explicit immutable 40-character" "$PUBLISH" HEAD
assert_fails "rejects abbreviated SHA" "explicit immutable 40-character" "$PUBLISH" 1998bbc
assert_fails "rejects uppercase SHA" "explicit immutable 40-character" "$PUBLISH" 1998BBCC716CF910007459BCA048B9E62762CA0C
assert_fails "rejects two SHAs" "Only one immutable commit SHA" "$PUBLISH" 1998bbcc716cf910007459bca048b9e62762ca0c e17df54a6c4813168260e2021875ef6c4b49d908
assert_fails "rejects unknown flag" "Unknown flag" "$PUBLISH" --bogus-flag
assert_fails "rejects non-existent commit SHA" "Commit object not found" run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run 0000000000000000000000000000000000000000

# 2. --skip-fetch restriction test
assert_fails "rejects --skip-fetch without --dry-run" "strictly restricted to --dry-run" "$PUBLISH" --skip-fetch "$EXPECTED_PIN"

# 3. Authority & stale-main protection negative tests (isolated temp repo)
assert_fails "blocks routine publish of stale origin/main missing protected candidate" \
  "does NOT contain the currently protected reviewed candidate" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run "$STALE_ORIGIN_MAIN"

assert_fails "cannot bypass protected candidate guard via env override" \
  "does NOT contain the currently protected reviewed candidate" \
  env PROTECTED_CANDIDATE_SHA="$STALE_ORIGIN_MAIN" bash -c 'cd "$1" && shift && exec "$@"' _ "$TEST_REPO" "$FIXTURE_PUBLISH" --skip-fetch --dry-run "$STALE_ORIGIN_MAIN"

assert_fails "blocks routine publish of older main revision" \
  "older/stale revision of origin/main" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run "$BASE_COMMIT"

assert_fails "blocks routine publish of unmerged candidate without authority" \
  "NOT the current origin/main HEAD" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run "$UNMERGED_FIXTURE_SHA"

assert_fails "fails closed when protected candidate object is absent locally" \
  "is not present locally; cannot verify pre-integration safety" \
  run_in_repo "$MISSING_PUBLISH" --skip-fetch --dry-run "$STALE_ORIGIN_MAIN"

# 4. Malformed --authority-ref negative tests
assert_fails "blocks exceptional override without --authority-ref" \
  "non-empty --authority-ref" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run --allow-exceptional-revision "$UNMERGED_FIXTURE_SHA"

assert_fails "blocks exceptional override with blank --authority-ref" \
  "non-empty --authority-ref" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run --allow-exceptional-revision --authority-ref="   " "$UNMERGED_FIXTURE_SHA"

assert_fails "blocks flag-like --authority-ref" \
  "Malformed --authority-ref" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run --allow-exceptional-revision --authority-ref --dry-run "$UNMERGED_FIXTURE_SHA"

assert_fails "blocks malformed --authority-ref with invalid punctuation" \
  "Malformed --authority-ref" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run --allow-exceptional-revision --authority-ref="bad;ref\$!" "$UNMERGED_FIXTURE_SHA"

# 5. Clean lockfile-controlled install negative test (no silent symlink reuse)
assert_fails "fails closed when bun is unavailable for bun.lock (no symlink reuse)" \
  "No lockfile-controlled installer available" \
  env BUN_BIN=/nonexistent/bun bash -c 'cd "$1" && shift && exec "$@"' _ "$TEST_REPO" "$FIXTURE_PUBLISH" --skip-fetch --dry-run --allow-exceptional-revision --authority-ref="TEST-DRY-RUN" "$UNMERGED_FIXTURE_SHA"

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

# 8. Candidate publication mode negative tests (PREVIEW-01)
assert_fails "candidate mode rejects missing branch value" \
  "--candidate-branch requires a value" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run --candidate-branch

assert_fails "candidate mode rejects empty branch" \
  "--candidate-branch requires a non-empty" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run --candidate-branch="" --authority-ref="COU-OP-ADM-001-CORR-PREVIEW-001" --confirm-reviewed-candidate "$CANDIDATE_FIXTURE_SHA"

assert_fails "candidate mode rejects flag-like branch" \
  "Malformed --candidate-branch" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run --candidate-branch --dry-run --authority-ref="COU-OP-ADM-001-CORR-PREVIEW-001" --confirm-reviewed-candidate "$CANDIDATE_FIXTURE_SHA"

assert_fails "candidate mode rejects malformed branch" \
  "Malformed --candidate-branch" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run --candidate-branch="FEAT/bad..branch" --authority-ref="COU-OP-ADM-001-CORR-PREVIEW-001" --confirm-reviewed-candidate "$CANDIDATE_FIXTURE_SHA"

assert_fails "candidate mode rejects production branch main" \
  "strictly forbidden in --candidate-branch mode" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run --candidate-branch="main" --authority-ref="COU-OP-ADM-001-CORR-PREVIEW-001" --confirm-reviewed-candidate "$CANDIDATE_FIXTURE_SHA"

assert_fails "candidate mode rejects production branch master" \
  "strictly forbidden in --candidate-branch mode" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run --candidate-branch="master" --authority-ref="COU-OP-ADM-001-CORR-PREVIEW-001" --confirm-reviewed-candidate "$CANDIDATE_FIXTURE_SHA"

assert_fails "candidate mode rejects unauthorised branch" \
  "Unauthorised --candidate-branch" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run --candidate-branch="feat/unauthorised-branch" --authority-ref="COU-OP-ADM-001-CORR-PREVIEW-001" --confirm-reviewed-candidate "$CANDIDATE_FIXTURE_SHA"

assert_fails "candidate mode rejects missing --authority-ref" \
  "non-empty --authority-ref" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run --candidate-branch="feat/cou-op-adm-001" --confirm-reviewed-candidate "$CANDIDATE_FIXTURE_SHA"

assert_fails "candidate mode rejects missing --confirm-reviewed-candidate" \
  "requires explicit --confirm-reviewed-candidate" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run --candidate-branch="feat/cou-op-adm-001" --authority-ref="COU-OP-ADM-001-CORR-PREVIEW-001" "$CANDIDATE_FIXTURE_SHA"

assert_fails "candidate mode rejects SHA not on declared branch" \
  "does NOT belong to declared candidate branch" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run --candidate-branch="feat/cou-op-adm-001" --authority-ref="COU-OP-ADM-001-CORR-PREVIEW-001" --confirm-reviewed-candidate "$UNMERGED_FIXTURE_SHA"

assert_fails "candidate mode rejects combining with --allow-exceptional-revision" \
  "Incompatible modes" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run --candidate-branch="feat/cou-op-adm-001" --allow-exceptional-revision --authority-ref="COU-OP-ADM-001-CORR-PREVIEW-001" --confirm-reviewed-candidate "$CANDIDATE_FIXTURE_SHA"

assert_fails "candidate mode rejects combining with --rollback-plan" \
  "Incompatible modes" \
  run_in_repo "$FIXTURE_PUBLISH" --candidate-branch="feat/cou-op-adm-001" --rollback-plan 3654c205-621e-4d43-a403-3366322f40f2 --authority-ref="COU-OP-ADM-001-CORR-PREVIEW-001"

assert_fails "candidate mode rejects duplicate --candidate-branch" \
  "may only be supplied once" \
  run_in_repo "$FIXTURE_PUBLISH" --candidate-branch="feat/cou-op-adm-001" --candidate-branch="feat/cou-op-adm-001" --authority-ref="COU-OP-ADM-001-CORR-PREVIEW-001" --confirm-reviewed-candidate "$CANDIDATE_FIXTURE_SHA"

assert_fails "candidate mode rejects --skip-fetch without --dry-run" \
  "strictly restricted to --dry-run" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --candidate-branch="feat/cou-op-adm-001" --authority-ref="COU-OP-ADM-001-CORR-PREVIEW-001" --confirm-reviewed-candidate "$CANDIDATE_FIXTURE_SHA"

assert_fails "candidate mode rejects arbitrary --project-name override" \
  "Unknown flag" \
  run_in_repo "$FIXTURE_PUBLISH" --project-name="evil-project" --candidate-branch="feat/cou-op-adm-001" --authority-ref="COU-OP-ADM-001-CORR-PREVIEW-001" --confirm-reviewed-candidate "$CANDIDATE_FIXTURE_SHA"

assert_fails "candidate mode rejects arbitrary --account-id override" \
  "Unknown flag" \
  run_in_repo "$FIXTURE_PUBLISH" --account-id="00000000000000000000000000000000" --candidate-branch="feat/cou-op-adm-001" --authority-ref="COU-OP-ADM-001-CORR-PREVIEW-001" --confirm-reviewed-candidate "$CANDIDATE_FIXTURE_SHA"

assert_fails "candidate mode fails closed when bun is unavailable (no symlink reuse)" \
  "No lockfile-controlled installer available" \
  env BUN_BIN=/nonexistent/bun bash -c 'cd "$1" && shift && exec "$@"' _ "$TEST_REPO" "$FIXTURE_PUBLISH" --skip-fetch --dry-run --candidate-branch="feat/cou-op-adm-001" --authority-ref="COU-OP-ADM-001-CORR-PREVIEW-001" --confirm-reviewed-candidate "$CANDIDATE_FIXTURE_SHA"

assert_fails "candidate mode rejects unexpected origin remote URL" \
  "Unexpected origin remote URL" \
  bash -c 'cd "$1" && git remote add origin https://github.com/evil/other-repo.git && exec "$2" --skip-fetch --dry-run --candidate-branch="feat/cou-op-adm-001" --authority-ref="COU-OP-ADM-001-CORR-PREVIEW-001" --confirm-reviewed-candidate "$3"' _ "$TEST_REPO" "$FIXTURE_PUBLISH" "$CANDIDATE_FIXTURE_SHA"

assert_passes "help documents --candidate-branch" "--candidate-branch" "$PUBLISH" --help
assert_passes "hardcodes authorised candidate branch allowlist" 'AUTHORIZED_CANDIDATE_BRANCHES=' grep 'readonly AUTHORIZED_CANDIDATE_BRANCHES=' "$PUBLISH"
assert_passes "deploys using dynamic DEPLOY_BRANCH (not hardcoded main in wrangler call)" '--branch="$DEPLOY_BRANCH"' grep -- '--branch=' "$PUBLISH"

echo ""
echo "Summary: ${PASS} passed, ${FAIL} failed"
[[ "$FAIL" -eq 0 ]]
