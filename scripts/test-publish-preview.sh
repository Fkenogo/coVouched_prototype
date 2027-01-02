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

# 9. Duplicate --authority-ref rejection (R2 note)
assert_fails "rejects duplicate --authority-ref= flags" \
  "--authority-ref may only be supplied once" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run --candidate-branch="feat/cou-op-adm-001" --authority-ref="AUTH-ONE" --authority-ref="AUTH-TWO" --confirm-reviewed-candidate "$CANDIDATE_FIXTURE_SHA"

assert_fails "rejects duplicate --authority-ref space-separated flags" \
  "--authority-ref may only be supplied once" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run --candidate-branch="feat/cou-op-adm-001" --authority-ref "AUTH-ONE" --authority-ref "AUTH-TWO" --confirm-reviewed-candidate "$CANDIDATE_FIXTURE_SHA"

assert_fails "rejects mixed duplicate --authority-ref forms" \
  "--authority-ref may only be supplied once" \
  run_in_repo "$FIXTURE_PUBLISH" --skip-fetch --dry-run --allow-exceptional-revision --authority-ref="AUTH-ONE" --authority-ref "AUTH-TWO" "$UNMERGED_FIXTURE_SHA"

# Helper harness that extracts only pure helper functions + constants from publish-preview.sh
# without executing the main publication flow.
HELPER_SH="${TMP_ROOT}/publish-helpers.sh"
{
  sed -n '/^readonly PROJECT_NAME=/,/^readonly BUN_BIN=/p' "$PUBLISH"
  sed -n '/^validate_origin_url()/,/^validate_candidate_branch()/p' "$PUBLISH" | sed '$d'
} > "$HELPER_SH"

# 10. CORR-03 — Strict GitHub origin validation (positive + negative)
for valid_origin in \
  "https://github.com/Fkenogo/coVouched_prototype.git" \
  "https://github.com/Fkenogo/coVouched_prototype" \
  "git@github.com:Fkenogo/coVouched_prototype.git" \
  "git@github.com:Fkenogo/coVouched_prototype" \
  "ssh://git@github.com/Fkenogo/coVouched_prototype.git" \
  "ssh://git@github.com/Fkenogo/coVouched_prototype"
do
  assert_passes "CORR-03 accepts origin: $valid_origin" "" \
    bash -c 'source "$1" && validate_origin_url "$2"' _ "$HELPER_SH" "$valid_origin"
done

for invalid_origin in \
  "https://notgithub.com/Fkenogo/coVouched_prototype.git" \
  "https://evil.example/github.com/Fkenogo/coVouched_prototype.git" \
  "https://github.com.evil.example/Fkenogo/coVouched_prototype.git" \
  "https://user@github.com/Fkenogo/coVouched_prototype.git" \
  "https://github.com/evil/coVouched_prototype.git" \
  "https://github.com/Fkenogo/other_repo.git" \
  "https://github.com/Fkenogo/coVouched_prototype.git/extra" \
  "https://github.com/Fkenogo/coVouched_prototype.git?foo=bar" \
  "http://github.com/Fkenogo/coVouched_prototype.git" \
  "git@notgithub.com:Fkenogo/coVouched_prototype.git" \
  "evil@github.com:Fkenogo/coVouched_prototype.git" \
  "ssh://evil@github.com/Fkenogo/coVouched_prototype.git" \
  "ssh://git@github.com:2222/Fkenogo/coVouched_prototype.git" \
  "file:///tmp/github.com/Fkenogo/coVouched_prototype.git" \
  "git://github.com/Fkenogo/coVouched_prototype.git" \
  "https://github.com/Fkenogo/coVouched_prototype.git.evil" \
  "git@github.com/Fkenogo/coVouched_prototype.git" \
  "https://github.com//Fkenogo/coVouched_prototype.git"
do
  assert_fails "CORR-03 rejects origin: $invalid_origin" "Unexpected origin remote URL" \
    bash -c 'source "$1" && validate_origin_url "$2"' _ "$HELPER_SH" "$invalid_origin"
done

assert_fails "CORR-03 end-to-end rejects lookalike origin https://notgithub.com/..." \
  "Unexpected origin remote URL" \
  bash -c 'cd "$1" && git remote set-url origin https://notgithub.com/Fkenogo/coVouched_prototype.git && exec "$2" --skip-fetch --dry-run --candidate-branch="feat/cou-op-adm-001" --authority-ref="COU-OP-PREVIEW-CANDIDATE-CORR-001" --confirm-reviewed-candidate "$3"' _ "$TEST_REPO" "$FIXTURE_PUBLISH" "$CANDIDATE_FIXTURE_SHA"

assert_fails "CORR-03 end-to-end rejects host with github.com in path" \
  "Unexpected origin remote URL" \
  bash -c 'cd "$1" && git remote set-url origin https://evil.example/github.com/Fkenogo/coVouched_prototype.git && exec "$2" --skip-fetch --dry-run --candidate-branch="feat/cou-op-adm-001" --authority-ref="COU-OP-PREVIEW-CANDIDATE-CORR-001" --confirm-reviewed-candidate "$3"' _ "$TEST_REPO" "$FIXTURE_PUBLISH" "$CANDIDATE_FIXTURE_SHA"

# 11. CORR-02 — Explicit candidate remote-tracking ref in single-branch clone
BARE_ORIGIN="${TMP_ROOT}/origin.git"
git clone -q --bare "$TEST_REPO" "$BARE_ORIGIN"

SINGLE_CLONE="${TMP_ROOT}/single-clone"
git clone -q --single-branch --branch main "$BARE_ORIGIN" "$SINGLE_CLONE"
git -C "$SINGLE_CLONE" remote set-url origin "https://github.com/Fkenogo/coVouched_prototype.git"

# Also make the unrelated commit object available locally in SINGLE_CLONE so we can test ancestry rejection
git -C "$SINGLE_CLONE" fetch -q "$BARE_ORIGIN" "+refs/heads/feature-unmerged:refs/heads/local-unmerged"

assert_fails "CORR-02 setup: single-branch clone initially lacks candidate remote-tracking ref" "" \
  git -C "$SINGLE_CLONE" rev-parse --verify refs/remotes/origin/feat/cou-op-adm-001

# Local git shim solely so CORR-02 tests can exercise the real `git fetch` against a local bare
# repo via url.<bare>.insteadOf while publish-preview.sh continues enforcing strict GitHub origin
# validation on `git remote get-url origin`.
CORR02_BIN="${TMP_ROOT}/corr02-bin"
mkdir -p "$CORR02_BIN"
REAL_GIT="$(command -v git)"
cat <<EOF > "${CORR02_BIN}/git"
#!/usr/bin/env bash
if [[ "\$*" == *"remote get-url origin"* ]]; then
  echo "https://github.com/Fkenogo/coVouched_prototype.git"
  exit 0
fi
exec "$REAL_GIT" "\$@"
EOF
chmod +x "${CORR02_BIN}/git"

# Positive single-branch clone test: real fetch runs with explicit refspec, populates refs/remotes/origin/feat/cou-op-adm-001,
# verifies candidate ancestry, and proceeds past ancestry gate to the offline install check.
assert_passes "CORR-02 single-branch clone populates candidate ref and verifies ancestry" \
  "Candidate ancestry verified: ${CANDIDATE_FIXTURE_SHA} is on origin/feat/cou-op-adm-001" \
  bash -c '
    cd "$1"
    out="$(PATH="$5:$PATH" GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0="url.$2.insteadOf" GIT_CONFIG_VALUE_0="https://github.com/Fkenogo/coVouched_prototype.git" BUN_BIN=/nonexistent/bun "$3" --dry-run --candidate-branch="feat/cou-op-adm-001" --authority-ref="CORR-02-TEST" --confirm-reviewed-candidate "$4" 2>&1 || true)"
    echo "$out"
    echo "$out" | grep -qF "Candidate ancestry verified: $4 is on origin/feat/cou-op-adm-001"
  ' _ "$SINGLE_CLONE" "$BARE_ORIGIN" "$FIXTURE_PUBLISH" "$CANDIDATE_FIXTURE_SHA" "$CORR02_BIN"

assert_passes "CORR-02 single-branch clone remote-tracking ref matches candidate tip" "$CANDIDATE_FIXTURE_SHA" \
  git -C "$SINGLE_CLONE" rev-parse --verify refs/remotes/origin/feat/cou-op-adm-001

# Wrong ancestry test in single-branch clone
assert_fails "CORR-02 single-branch clone rejects SHA not on declared candidate branch" \
  "does NOT belong to declared candidate branch" \
  env PATH="${CORR02_BIN}:$PATH" GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0="url.${BARE_ORIGIN}.insteadOf" GIT_CONFIG_VALUE_0="https://github.com/Fkenogo/coVouched_prototype.git" \
    bash -c 'cd "$1" && exec "$2" --dry-run --candidate-branch="feat/cou-op-adm-001" --authority-ref="CORR-02-TEST" --confirm-reviewed-candidate "$3"' _ "$SINGLE_CLONE" "$FIXTURE_PUBLISH" "$UNMERGED_FIXTURE_SHA"

# Stale/spoofed local ref test: even if refs/remotes/origin/feat/cou-op-adm-001 is poisoned locally to point to UNMERGED_FIXTURE_SHA,
# fetching with the explicit refspec overwrites it with the true remote tip and rejects UNMERGED_FIXTURE_SHA.
git -C "$SINGLE_CLONE" update-ref refs/remotes/origin/feat/cou-op-adm-001 "$UNMERGED_FIXTURE_SHA"
assert_fails "CORR-02 explicit refspec overwrites stale remote-tracking ref and rejects wrong SHA" \
  "does NOT belong to declared candidate branch" \
  env PATH="${CORR02_BIN}:$PATH" GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0="url.${BARE_ORIGIN}.insteadOf" GIT_CONFIG_VALUE_0="https://github.com/Fkenogo/coVouched_prototype.git" \
    bash -c 'cd "$1" && exec "$2" --dry-run --candidate-branch="feat/cou-op-adm-001" --authority-ref="CORR-02-TEST" --confirm-reviewed-candidate "$3"' _ "$SINGLE_CLONE" "$FIXTURE_PUBLISH" "$UNMERGED_FIXTURE_SHA"

# 12. CORR-01 & R2 — Cloudflare Pages API deployment lookup and parsing tests
MOCK_BIN="${TMP_ROOT}/mock-bin"
mkdir -p "$MOCK_BIN"
cat <<'EOF' > "${MOCK_BIN}/curl"
#!/usr/bin/env bash
url=""
for arg in "$@"; do
  case "$arg" in
    https://*) url="$arg" ;;
  esac
done
case "${MOCK_CF_SCENARIO:-}" in
  paginated-prod-outside-first-page)
    if [[ "$url" == *"env=production&page=1"* ]]; then
      printf '{"success":true,"result":[{"environment":"production","url":"https://86258ee7.covouched-prototype-preview.pages.dev","deployment_trigger":{"metadata":{"branch":"main","commit_hash":"%s"}}}],"result_info":{"page":1,"per_page":25,"total_pages":1}}\n' "$MOCK_PROD_SHA"
    else
      # Unfiltered request returns only preview deployments (production pushed off page 1)
      printf '{"success":true,"result":[{"environment":"preview","url":"https://cand-01.covouched-prototype-preview.pages.dev","deployment_trigger":{"metadata":{"branch":"feat/cou-op-adm-001","commit_hash":"%s"}}}],"result_info":{"page":1,"per_page":25,"total_pages":2}}\n' "$MOCK_CAND_SHA"
    fi
    ;;
  prod-mismatch)
    printf '{"success":true,"result":[{"environment":"production","url":"https://old.covouched-prototype-preview.pages.dev","deployment_trigger":{"metadata":{"branch":"main","commit_hash":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}}}],"result_info":{"page":1,"per_page":25,"total_pages":1}}\n'
    ;;
  prod-wrong-branch)
    printf '{"success":true,"result":[{"environment":"production","url":"https://bad.covouched-prototype-preview.pages.dev","deployment_trigger":{"metadata":{"branch":"feat/other","commit_hash":"%s"}}}],"result_info":{"page":1,"per_page":25,"total_pages":1}}\n' "$MOCK_PROD_SHA"
    ;;
  prod-missing-commit)
    printf '{"success":true,"result":[{"environment":"production","url":"https://bad.covouched-prototype-preview.pages.dev","deployment_trigger":{"metadata":{"branch":"main"}}}],"result_info":{"page":1,"per_page":25,"total_pages":1}}\n'
    ;;
  prod-page-2)
    if [[ "$url" == *"env=production&page=1"* ]]; then
      printf '{"success":true,"result":[],"result_info":{"page":1,"per_page":25,"total_pages":2}}\n'
    elif [[ "$url" == *"env=production&page=2"* ]]; then
      printf '{"success":true,"result":[{"environment":"production","url":"https://86258ee7.covouched-prototype-preview.pages.dev","deployment_trigger":{"metadata":{"branch":"main","commit_hash":"%s"}}}],"result_info":{"page":2,"per_page":25,"total_pages":2}}\n' "$MOCK_PROD_SHA"
    fi
    ;;
  cand-trailing-slash-page-2)
    if [[ "$url" == *"env=preview&page=1"* ]]; then
      printf '{"success":true,"result":[{"environment":"preview","url":"https://other.covouched-prototype-preview.pages.dev/","deployment_trigger":{"metadata":{"branch":"feat/cou-op-adm-001","commit_hash":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"}}}],"result_info":{"page":1,"per_page":25,"total_pages":2}}\n'
    elif [[ "$url" == *"env=preview&page=2"* ]]; then
      printf '{"success":true,"result":[{"environment":"preview","url":"https://5657e067.covouched-prototype-preview.pages.dev/","deployment_trigger":{"metadata":{"branch":"feat/cou-op-adm-001","commit_hash":"%s"}}}],"result_info":{"page":2,"per_page":25,"total_pages":2}}\n' "$MOCK_CAND_SHA"
    fi
    ;;
  cand-missing-commit)
    printf '{"success":true,"result":[{"environment":"preview","url":"https://5657e067.covouched-prototype-preview.pages.dev","deployment_trigger":{"metadata":{"branch":"feat/cou-op-adm-001"}}}],"result_info":{"page":1,"per_page":25,"total_pages":1}}\n'
    ;;
  cand-wrong-branch)
    printf '{"success":true,"result":[{"environment":"preview","url":"https://5657e067.covouched-prototype-preview.pages.dev","deployment_trigger":{"metadata":{"branch":"main","commit_hash":"%s"}}}],"result_info":{"page":1,"per_page":25,"total_pages":1}}\n' "$MOCK_CAND_SHA"
    ;;
  cand-not-found)
    printf '{"success":true,"result":[],"result_info":{"page":1,"per_page":25,"total_pages":1}}\n'
    ;;
  api-error)
    printf '{"success":false,"result":null,"errors":[{"message":"Unauthorized"}]}\n'
    ;;
  invalid-json)
    printf 'not-json\n'
    ;;
  empty-response)
    exit 1
    ;;
esac
EOF
chmod +x "${MOCK_BIN}/curl"

assert_passes "CORR-01 finds production via env=production even when absent from unfiltered page 1" \
  "STATUS:FOUND:${EXPECTED_PIN}" \
  env PATH="${MOCK_BIN}:$PATH" CLOUDFLARE_API_TOKEN="mock-token" MOCK_CF_SCENARIO="paginated-prod-outside-first-page" MOCK_PROD_SHA="$EXPECTED_PIN" MOCK_CAND_SHA="$CANDIDATE_FIXTURE_SHA" \
    bash -c 'source "$1" && lookup_production_commit' _ "$HELPER_SH"

assert_passes "CORR-01 reports real production mismatch SHA" \
  "STATUS:FOUND:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" \
  env PATH="${MOCK_BIN}:$PATH" CLOUDFLARE_API_TOKEN="mock-token" MOCK_CF_SCENARIO="prod-mismatch" MOCK_PROD_SHA="$EXPECTED_PIN" \
    bash -c 'source "$1" && lookup_production_commit' _ "$HELPER_SH"

assert_passes "CORR-01 detects wrong production branch" \
  "STATUS:WRONG_BRANCH:feat/other" \
  env PATH="${MOCK_BIN}:$PATH" CLOUDFLARE_API_TOKEN="mock-token" MOCK_CF_SCENARIO="prod-wrong-branch" MOCK_PROD_SHA="$EXPECTED_PIN" \
    bash -c 'source "$1" && lookup_production_commit' _ "$HELPER_SH"

assert_passes "CORR-01 fails closed on missing production commit_hash" \
  "STATUS:MISSING_COMMIT" \
  env PATH="${MOCK_BIN}:$PATH" CLOUDFLARE_API_TOKEN="mock-token" MOCK_CF_SCENARIO="prod-missing-commit" MOCK_PROD_SHA="$EXPECTED_PIN" \
    bash -c 'source "$1" && lookup_production_commit' _ "$HELPER_SH"

assert_passes "CORR-01 follows bounded pagination for production lookup" \
  "STATUS:FOUND:${EXPECTED_PIN}" \
  env PATH="${MOCK_BIN}:$PATH" CLOUDFLARE_API_TOKEN="mock-token" MOCK_CF_SCENARIO="prod-page-2" MOCK_PROD_SHA="$EXPECTED_PIN" \
    bash -c 'source "$1" && lookup_production_commit' _ "$HELPER_SH"

assert_passes "CORR-01 fails closed on Cloudflare API error (success=false)" \
  "STATUS:API_ERROR" \
  env PATH="${MOCK_BIN}:$PATH" CLOUDFLARE_API_TOKEN="mock-token" MOCK_CF_SCENARIO="api-error" \
    bash -c 'source "$1" && lookup_production_commit' _ "$HELPER_SH"

assert_passes "CORR-01 fails closed on malformed API JSON" \
  "STATUS:PARSE_ERROR" \
  env PATH="${MOCK_BIN}:$PATH" CLOUDFLARE_API_TOKEN="mock-token" MOCK_CF_SCENARIO="invalid-json" \
    bash -c 'source "$1" && lookup_production_commit' _ "$HELPER_SH"

assert_passes "CORR-01 fails closed on empty/failed HTTP response" \
  "STATUS:FETCH_ERROR" \
  env PATH="${MOCK_BIN}:$PATH" CLOUDFLARE_API_TOKEN="mock-token" MOCK_CF_SCENARIO="empty-response" \
    bash -c 'source "$1" && lookup_production_commit' _ "$HELPER_SH"

assert_passes "R2 candidate lookup normalizes trailing slashes and follows bounded pagination" \
  "STATUS:FOUND:${CANDIDATE_FIXTURE_SHA}" \
  env PATH="${MOCK_BIN}:$PATH" CLOUDFLARE_API_TOKEN="mock-token" MOCK_CF_SCENARIO="cand-trailing-slash-page-2" MOCK_CAND_SHA="$CANDIDATE_FIXTURE_SHA" \
    bash -c 'source "$1" && lookup_candidate_commit "https://5657e067.covouched-prototype-preview.pages.dev" "feat/cou-op-adm-001"' _ "$HELPER_SH"

assert_passes "R2 candidate lookup fails closed on missing commit_hash" \
  "STATUS:MISSING_COMMIT" \
  env PATH="${MOCK_BIN}:$PATH" CLOUDFLARE_API_TOKEN="mock-token" MOCK_CF_SCENARIO="cand-missing-commit" \
    bash -c 'source "$1" && lookup_candidate_commit "https://5657e067.covouched-prototype-preview.pages.dev" "feat/cou-op-adm-001"' _ "$HELPER_SH"

assert_passes "R2 candidate lookup rejects wrong branch" \
  "STATUS:WRONG_BRANCH:main" \
  env PATH="${MOCK_BIN}:$PATH" CLOUDFLARE_API_TOKEN="mock-token" MOCK_CF_SCENARIO="cand-wrong-branch" MOCK_CAND_SHA="$CANDIDATE_FIXTURE_SHA" \
    bash -c 'source "$1" && lookup_candidate_commit "https://5657e067.covouched-prototype-preview.pages.dev" "feat/cou-op-adm-001"' _ "$HELPER_SH"

assert_passes "R2 candidate lookup fails closed when deployment not found" \
  "STATUS:NOT_FOUND" \
  env PATH="${MOCK_BIN}:$PATH" CLOUDFLARE_API_TOKEN="mock-token" MOCK_CF_SCENARIO="cand-not-found" \
    bash -c 'source "$1" && lookup_candidate_commit "https://5657e067.covouched-prototype-preview.pages.dev" "feat/cou-op-adm-001"' _ "$HELPER_SH"

assert_passes "CORR-01 script uses env=production query filter" 'deployments?env=production' grep 'deployments?env=production' "$PUBLISH"
assert_passes "R2 script uses env=preview query filter" 'deployments?env=preview' grep 'deployments?env=preview' "$PUBLISH"
assert_passes "CORR-02 script fetches explicit candidate refspec" '+refs/heads/${CANDIDATE_BRANCH}:refs/remotes/origin/${CANDIDATE_BRANCH}' grep '+refs/heads/${CANDIDATE_BRANCH}:refs/remotes/origin/${CANDIDATE_BRANCH}' "$PUBLISH"

assert_passes "help documents --candidate-branch" "--candidate-branch" "$PUBLISH" --help
assert_passes "hardcodes authorised candidate branch allowlist" 'AUTHORIZED_CANDIDATE_BRANCHES=' grep 'readonly AUTHORIZED_CANDIDATE_BRANCHES=' "$PUBLISH"
assert_passes "deploys using dynamic DEPLOY_BRANCH (not hardcoded main in wrangler call)" '--branch="$DEPLOY_BRANCH"' grep -- '--branch=' "$PUBLISH"

echo ""
echo "Summary: ${PASS} passed, ${FAIL} failed"
[[ "$FAIL" -eq 0 ]]
