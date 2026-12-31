#!/usr/bin/env bash
set -euo pipefail

# COU-OP-PREVIEW-002: Hardened direct-upload publication script for the
# dedicated free-tier Cloudflare Pages prototype preview.
#
# Usage:
#   Routine publication (exact current origin/main HEAD, containing protected candidate):
#     scripts/publish-preview.sh <40-char-commit-sha> [--dry-run]
#
#   Exceptional pre-merge candidate or rollback publication:
#     scripts/publish-preview.sh <40-char-commit-sha> \
#       --allow-exceptional-revision --authority-ref="<ref>" [--dry-run]
#
#   Rollback plan (prints verified commands, never mutates live preview):
#     scripts/publish-preview.sh --rollback-plan <deployment-id> --authority-ref="<ref>"
#
# Safeguards:
# - Requires an explicit immutable 40-char lowercase hex commit SHA.
# - Routine mode requires exact match with origin/main HEAD and ancestry of the
#   hardcoded PROTECTED_CANDIDATE_SHA (no environment-variable override allowed).
# - --skip-fetch is strictly restricted to --dry-run (fails closed on real deploys).
# - Malformed, blank, or flag-like --authority-ref values are rejected.
# - Clean detached worktree + lockfile-controlled install (bun install --frozen-lockfile
#   or npm ci). Never silently symlinks node_modules from another branch/worktree.
# - Runs typecheck, build, domain tests, and dist/ secret/header scan pre-upload.
# - Scopes all Wrangler calls explicitly to CLOUDFLARE_ACCOUNT_ID and pins
#   wrangler@4.177.0 (never wrangler@latest).
# - Verifies account ID and project identity (and exact project ID + deployed
#   commit_hash via Cloudflare API when CLOUDFLARE_API_TOKEN is set).
# - Verifies served JS bundle SHA-256 against the clean build artifact post-upload.
# - Free tier only (USD 0, zero GitHub Actions expenditure).

readonly PROJECT_NAME="covouched-prototype-preview"
readonly EXPECTED_PROJECT_ID="9e06bfa6-c35d-40fa-84ae-64377f2c7df0"
readonly EXPECTED_ACCOUNT_ID="eab63490062c69841585cbf6ee376d84"
readonly PRODUCTION_BRANCH="main"
readonly STABLE_URL="https://covouched-prototype-preview.pages.dev"
readonly WRANGLER_VERSION="4.177.0"
# Hardcoded protected baseline (advance ONLY via reviewed commit after each
# authorised publication succeeds; never overridable via environment variable).
# Reconciled to 38d0bbb under COU-OP-COM-001-P1-INT-001 (immutable https://86258ee7.covouched-prototype-preview.pages.dev, bundle assets/index-ChXhSAVc.js).
# Previous pin c2a15a1 (COU-OP-OPS-001-INT-001, https://64ed50f3.covouched-prototype-preview.pages.dev) preserved as recovery deployment.
readonly PROTECTED_CANDIDATE_SHA="38d0bbb721bedb23db4ba36e332e5f2e452a6891"
readonly BUN_BIN="${BUN_BIN:-bun}"

DRY_RUN=false
ALLOW_EXCEPTIONAL=false
SKIP_FETCH=false
AUTHORITY_REF=""
TARGET_SHA=""
ROLLBACK_DEPLOYMENT_ID=""
WORKTREE=""
DEPLOY_LOG=""
SERVED_JS=""
REPO_ROOT=""

sha256_file() {
  if command -v shasum >/dev/null 2>&1; then
    shasum -a 256 "$1" | awk '{print $1}'
  elif command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$1" | awk '{print $1}'
  else
    echo "ERROR: Neither shasum nor sha256sum is available." >&2
    exit 1
  fi
}

cleanup() {
  if [[ -n "$REPO_ROOT" ]]; then
    cd "$REPO_ROOT" >/dev/null 2>&1 || true
  fi
  if [[ -n "$WORKTREE" && -d "$WORKTREE" ]]; then
    git -C "$REPO_ROOT" worktree remove --force "$WORKTREE" >/dev/null 2>&1 || rm -rf "$WORKTREE"
  fi
  if [[ -n "$DEPLOY_LOG" && -f "$DEPLOY_LOG" ]]; then
    rm -f "$DEPLOY_LOG"
  fi
  if [[ -n "$SERVED_JS" && -f "$SERVED_JS" ]]; then
    rm -f "$SERVED_JS"
  fi
}
trap cleanup EXIT INT TERM

usage() {
  cat >&2 <<'EOF'
Usage:
  scripts/publish-preview.sh <40-char-commit-sha> [--dry-run]
  scripts/publish-preview.sh <40-char-commit-sha> --allow-exceptional-revision --authority-ref="<ref>" [--dry-run]
  scripts/publish-preview.sh --rollback-plan <deployment-id> --authority-ref="<ref>"

Options:
  --dry-run                    Run all validation, build, test, and privacy checks without uploading.
  --allow-exceptional-revision Allow a non-origin/main or pre-integration revision (requires --authority-ref).
  --authority-ref="<ref>"      Recorded Founder/TL approval reference (3-121 chars, starts alphanumeric).
  --rollback-plan <id>         Print validated rollback commands for the given deployment ID (does not execute).
  --skip-fetch                 Skip 'git fetch origin main' (STRICTLY restricted to --dry-run).
EOF
}

trim() {
  local v="$1"
  v="${v#"${v%%[![:space:]]*}"}"
  v="${v%"${v##*[![:space:]]}"}"
  printf '%s' "$v"
}

validate_authority_ref() {
  local ref="$1"
  if [[ -z "$ref" ]]; then
    echo "ERROR: A non-empty --authority-ref recording Founder/TL approval is required." >&2
    exit 1
  fi
  if [[ "$ref" == -* ]]; then
    echo "ERROR: Malformed --authority-ref (looks like a flag): '$ref'." >&2
    exit 1
  fi
  if [[ ! "$ref" =~ ^[A-Za-z0-9][A-Za-z0-9._:/\ -]{2,120}$ ]]; then
    echo "ERROR: Malformed --authority-ref: '$ref' (must be 3-121 safe chars starting with alphanumeric)." >&2
    exit 1
  fi
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run)
      DRY_RUN=true
      shift
      ;;
    --allow-exceptional-revision)
      ALLOW_EXCEPTIONAL=true
      shift
      ;;
    --skip-fetch)
      SKIP_FETCH=true
      shift
      ;;
    --authority-ref=*)
      AUTHORITY_REF="${1#*=}"
      shift
      ;;
    --authority-ref)
      if [[ $# -lt 2 ]]; then
        echo "ERROR: --authority-ref requires a value." >&2
        exit 1
      fi
      AUTHORITY_REF="$2"
      shift 2
      ;;
    --rollback-plan)
      if [[ $# -lt 2 ]]; then
        echo "ERROR: --rollback-plan requires a deployment ID." >&2
        exit 1
      fi
      ROLLBACK_DEPLOYMENT_ID="$2"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    -*)
      echo "ERROR: Unknown flag: $1" >&2
      usage
      exit 1
      ;;
    *)
      if [[ -n "$TARGET_SHA" ]]; then
        echo "ERROR: Only one immutable commit SHA may be supplied." >&2
        exit 1
      fi
      TARGET_SHA="$1"
      shift
      ;;
  esac
done

AUTHORITY_REF="$(trim "$AUTHORITY_REF")"

# Restrict --skip-fetch strictly to --dry-run
if [[ "$SKIP_FETCH" == "true" && "$DRY_RUN" != "true" ]]; then
  echo "ERROR: --skip-fetch is strictly restricted to --dry-run mode." >&2
  echo "Real deployments must always fetch origin/main to prevent stale publishes." >&2
  exit 1
fi

# Validate rollback-plan mode
if [[ -n "$ROLLBACK_DEPLOYMENT_ID" ]]; then
  validate_authority_ref "$AUTHORITY_REF"
  if [[ ! "$ROLLBACK_DEPLOYMENT_ID" =~ ^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$ ]]; then
    echo "ERROR: Invalid Cloudflare deployment UUID format: $ROLLBACK_DEPLOYMENT_ID" >&2
    exit 1
  fi
  cat <<EOF
=== Rollback Plan (Authority: ${AUTHORITY_REF}) ===
Project:       ${PROJECT_NAME} (${EXPECTED_PROJECT_ID})
Account:       ${EXPECTED_ACCOUNT_ID}
Target deploy: ${ROLLBACK_DEPLOYMENT_ID}
Wrangler pin:  ${WRANGLER_VERSION}

Option A (Dashboard - instant, zero rebuild):
  Cloudflare Dashboard -> Workers & Pages -> ${PROJECT_NAME} -> Deployments -> ${ROLLBACK_DEPLOYMENT_ID} -> Rollback to this deployment

Option B (API - instant, requires authenticated CLOUDFLARE_API_TOKEN):
  POST https://api.cloudflare.com/client/v4/accounts/${EXPECTED_ACCOUNT_ID}/pages/projects/${PROJECT_NAME}/deployments/${ROLLBACK_DEPLOYMENT_ID}/rollback

After rollback, verify:
  curl -sI ${STABLE_URL}/ | grep -iE 'HTTP/|x-robots-tag|x-content-type-options|referrer-policy'
  curl -sI ${STABLE_URL}/operator/directory | grep -i 'HTTP/'
EOF
  exit 0
fi

# 1. Require explicit immutable 40-char commit SHA
if [[ -z "$TARGET_SHA" ]]; then
  echo "ERROR: Missing required 40-character commit SHA." >&2
  usage
  exit 1
fi

if [[ ! "$TARGET_SHA" =~ ^[0-9a-f]{40}$ ]]; then
  echo "ERROR: Target must be an explicit immutable 40-character lowercase hex commit SHA (got: '$TARGET_SHA')." >&2
  echo "Branch names, tags, HEAD, and abbreviated SHAs are rejected." >&2
  exit 1
fi

if [[ "$ALLOW_EXCEPTIONAL" == "true" ]]; then
  validate_authority_ref "$AUTHORITY_REF"
elif [[ -n "$AUTHORITY_REF" ]]; then
  validate_authority_ref "$AUTHORITY_REF"
  echo "NOTE: --authority-ref provided with routine publication mode (${AUTHORITY_REF})."
fi

REPO_ROOT="$(git rev-parse --show-toplevel)"

# Confirm target SHA exists and is a commit object (rejects annotated tags/trees/blobs)
if ! git -C "$REPO_ROOT" cat-file -e "${TARGET_SHA}^{commit}" 2>/dev/null; then
  echo "ERROR: Commit object not found in repository: $TARGET_SHA" >&2
  exit 1
fi
OBJ_TYPE="$(git -C "$REPO_ROOT" cat-file -t "$TARGET_SHA")"
if [[ "$OBJ_TYPE" != "commit" ]]; then
  echo "ERROR: Target SHA $TARGET_SHA is a '$OBJ_TYPE', not a commit." >&2
  exit 1
fi

# 2. Fetch and verify origin/main authority
if [[ "$SKIP_FETCH" == "false" ]]; then
  echo "==> Fetching origin/main..."
  git -C "$REPO_ROOT" fetch origin main --quiet
else
  echo "==> Skipping git fetch (--skip-fetch with --dry-run)."
fi

if ! ORIGIN_MAIN="$(git -C "$REPO_ROOT" rev-parse --verify origin/main 2>/dev/null)"; then
  echo "ERROR: Could not resolve origin/main." >&2
  exit 1
fi

echo "==> Target SHA:          $TARGET_SHA"
echo "==> origin/main HEAD:    $ORIGIN_MAIN"
echo "==> Protected candidate: $PROTECTED_CANDIDATE_SHA"
echo "==> Project / Account:   $PROJECT_NAME ($EXPECTED_PROJECT_ID) / $EXPECTED_ACCOUNT_ID"
echo "==> Pinned Wrangler:     $WRANGLER_VERSION"

# 3. Routine publication gate: exact current origin/main + contains protected candidate
if [[ "$ALLOW_EXCEPTIONAL" != "true" ]]; then
  if [[ "$TARGET_SHA" != "$ORIGIN_MAIN" ]]; then
    if git -C "$REPO_ROOT" merge-base --is-ancestor "$TARGET_SHA" "$ORIGIN_MAIN" 2>/dev/null; then
      echo "ERROR: $TARGET_SHA is an older/stale revision of origin/main ($ORIGIN_MAIN)." >&2
      echo "Routine publication requires the exact current origin/main HEAD." >&2
    else
      echo "ERROR: $TARGET_SHA is NOT the current origin/main HEAD ($ORIGIN_MAIN)." >&2
      echo "Routine publication refuses unmerged feature branches." >&2
    fi
    echo "Use --allow-exceptional-revision --authority-ref=\"<ref>\" only with explicit recorded authority." >&2
    exit 1
  fi

  if git -C "$REPO_ROOT" cat-file -e "${PROTECTED_CANDIDATE_SHA}^{commit}" 2>/dev/null; then
    if ! git -C "$REPO_ROOT" merge-base --is-ancestor "$PROTECTED_CANDIDATE_SHA" "$TARGET_SHA" 2>/dev/null; then
      echo "ERROR: $TARGET_SHA does NOT contain the currently protected reviewed candidate ($PROTECTED_CANDIDATE_SHA)." >&2
      echo "Refusing to overwrite the live reviewed preview with a stale origin/main revision." >&2
      echo "Complete authorised integration of the protected candidate first, or pass --allow-exceptional-revision --authority-ref=\"<ref>\"." >&2
      exit 1
    fi
  else
    echo "ERROR: Protected candidate commit ($PROTECTED_CANDIDATE_SHA) is not present locally; cannot verify pre-integration safety." >&2
    echo "Fetch the candidate ref or pass --allow-exceptional-revision --authority-ref=\"<ref>\"." >&2
    exit 1
  fi
else
  echo "WARNING: Exceptional revision mode enabled (authority: $AUTHORITY_REF)."
fi

# 4. Create clean detached worktree
WORKTREE="$(mktemp -d "${TMPDIR:-/tmp}/covouched-preview-build.XXXXXX")"
echo "==> Creating clean detached worktree at $WORKTREE..."
git -C "$REPO_ROOT" worktree add --detach "$WORKTREE" "$TARGET_SHA" >/dev/null
cd "$WORKTREE"

# 5. Clean lockfile-controlled dependency installation (NO arbitrary symlink reuse)
echo "==> Installing dependencies from tracked lockfile..."
if [[ -f bun.lock ]] && command -v "$BUN_BIN" >/dev/null 2>&1; then
  echo "    Using: $BUN_BIN install --frozen-lockfile"
  "$BUN_BIN" install --frozen-lockfile
elif [[ -f package-lock.json ]]; then
  echo "    Using: npm ci --no-audit --no-fund"
  npm ci --no-audit --no-fund
else
  echo "ERROR: No lockfile-controlled installer available for clean reproducible install." >&2
  if [[ -f bun.lock ]]; then
    echo "Tracked lockfile is bun.lock, but '$BUN_BIN' is not installed on PATH." >&2
    echo "Install Bun (https://bun.sh) or pass BUN_BIN=/path/to/bun so dependencies install with 'bun install --frozen-lockfile'." >&2
  else
    echo "No bun.lock or package-lock.json found at $TARGET_SHA." >&2
  fi
  echo "Refusing to reuse unverified node_modules from another branch or worktree." >&2
  exit 1
fi

# 6. Pre-upload verification gates (any failure aborts before touching Cloudflare Pages)
echo "==> Running typecheck (npm run lint)..."
npm run lint

echo "==> Running production build (npm run build)..."
npm run build

echo "==> Running domain unit tests..."
./node_modules/.bin/tsx --test src/domain/__tests__/*.test.ts

# 7. Ensure non-indexing headers and robots.txt are present in dist/
if [[ ! -f dist/_headers ]]; then
  cat <<'EOF' > dist/_headers
/*
  X-Robots-Tag: noindex, nofollow, noarchive
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
EOF
fi
if [[ ! -f dist/robots.txt ]]; then
  cat <<'EOF' > dist/robots.txt
User-agent: *
Disallow: /
EOF
fi

# 8. Secret, credential, and privacy boundary scan on dist/
echo "==> Scanning dist/ for exposed credentials and privacy leaks..."
SECRET_PATTERN='AIza[0-9A-Za-z_-]{35}|sk-[0-9A-Za-z]{20,}|ghp_[0-9A-Za-z]{36}|github_pat_[0-9A-Za-z_]{20,}|AKIA[0-9A-Z]{16}|GEMINI_API_KEY|CLOUDFLARE_API_TOKEN|BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY'
if grep -rnE "$SECRET_PATTERN" dist/ >/dev/null 2>&1; then
  echo "ERROR: Secret/credential pattern detected in dist/! Aborting upload." >&2
  grep -rnE "$SECRET_PATTERN" dist/ | head -n 10 >&2 || true
  exit 1
fi

if ! grep -q "X-Robots-Tag: noindex, nofollow, noarchive" dist/_headers; then
  echo "ERROR: dist/_headers missing required X-Robots-Tag: noindex, nofollow, noarchive header." >&2
  exit 1
fi
if ! grep -q "Disallow: /" dist/robots.txt; then
  echo "ERROR: dist/robots.txt missing required Disallow: / directive." >&2
  exit 1
fi

JS_FILE="$(ls -1 dist/assets/index-*.js | head -n 1)"
CSS_FILE="$(ls -1 dist/assets/index-*.css | head -n 1)"
LOCAL_HTML_SHA="$(sha256_file dist/index.html)"
LOCAL_JS_SHA="$(sha256_file "$JS_FILE")"
LOCAL_CSS_SHA="$(sha256_file "$CSS_FILE")"
JS_REL_PATH="/assets/$(basename "$JS_FILE")"

echo "==> Build artifact SHA-256 identity:"
echo "    dist/index.html:       $LOCAL_HTML_SHA"
echo "    $JS_FILE: $LOCAL_JS_SHA"
echo "    $CSS_FILE: $LOCAL_CSS_SHA"

if [[ "$DRY_RUN" == "true" ]]; then
  echo "==> Dry run complete. All pre-upload gates passed; skipping Cloudflare Pages upload."
  exit 0
fi

# 9. Validate Cloudflare account and project identity (scoped explicitly to EXPECTED_ACCOUNT_ID)
echo "==> Validating Cloudflare account ($EXPECTED_ACCOUNT_ID) and project ($PROJECT_NAME / $EXPECTED_PROJECT_ID) with wrangler@${WRANGLER_VERSION}..."
WHOAMI_OUT="$(CLOUDFLARE_ACCOUNT_ID="$EXPECTED_ACCOUNT_ID" npx -y "wrangler@${WRANGLER_VERSION}" whoami 2>&1 || true)"
if ! echo "$WHOAMI_OUT" | grep -q "$EXPECTED_ACCOUNT_ID"; then
  echo "ERROR: Authenticated Wrangler session does not include expected account ID $EXPECTED_ACCOUNT_ID." >&2
  exit 1
fi

PROJ_LIST_OUT="$(CLOUDFLARE_ACCOUNT_ID="$EXPECTED_ACCOUNT_ID" npx -y "wrangler@${WRANGLER_VERSION}" pages project list 2>&1 || true)"
if ! echo "$PROJ_LIST_OUT" | grep -q "$PROJECT_NAME"; then
  echo "ERROR: Expected Pages project '$PROJECT_NAME' not found in account $EXPECTED_ACCOUNT_ID." >&2
  exit 1
fi

if [[ -n "${CLOUDFLARE_API_TOKEN:-}" ]]; then
  PROJ_JSON="$(curl -sf --max-time 15 -H "Authorization: Bearer ${CLOUDFLARE_API_TOKEN}" \
    "https://api.cloudflare.com/client/v4/accounts/${EXPECTED_ACCOUNT_ID}/pages/projects/${PROJECT_NAME}" || true)"
  ACTUAL_PROJ_ID="$(echo "$PROJ_JSON" | node -e "const d = JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d?.result?.id ?? '');" 2>/dev/null || true)"
  if [[ "$ACTUAL_PROJ_ID" != "$EXPECTED_PROJECT_ID" ]]; then
    echo "ERROR: Authoritative project ID mismatch! Expected '$EXPECTED_PROJECT_ID', got '$ACTUAL_PROJ_ID'." >&2
    exit 1
  fi
  echo "    Verified authoritative project ID: $ACTUAL_PROJ_ID"
else
  echo "    NOTE: CLOUDFLARE_API_TOKEN not set; verified account ID and project name via Wrangler OAuth session."
fi

# Record commit metadata
COMMIT_MSG="COU-OP-PREVIEW-002: Publish ${TARGET_SHA:0:12}"
if [[ -n "$AUTHORITY_REF" ]]; then
  COMMIT_MSG="${COMMIT_MSG} (authority: ${AUTHORITY_REF})"
fi

echo "==> Deploying to Cloudflare Pages project '$PROJECT_NAME' (account: $EXPECTED_ACCOUNT_ID, wrangler@${WRANGLER_VERSION})..."
DEPLOY_LOG="$(mktemp "${TMPDIR:-/tmp}/covouched-deploy.XXXXXX")"
if ! CLOUDFLARE_ACCOUNT_ID="$EXPECTED_ACCOUNT_ID" npx -y "wrangler@${WRANGLER_VERSION}" pages deploy dist \
  --project-name="$PROJECT_NAME" \
  --branch="$PRODUCTION_BRANCH" \
  --commit-hash="$TARGET_SHA" \
  --commit-message="$COMMIT_MSG" \
  --commit-dirty=false 2>&1 | tee "$DEPLOY_LOG"; then
  echo "ERROR: Cloudflare Pages upload failed. The previous live preview remains active." >&2
  exit 1
fi

DEPLOY_URL="$(grep -Eo "https://[0-9a-f]+\.${PROJECT_NAME}\.pages\.dev" "$DEPLOY_LOG" | tail -n 1 || true)"

# 10. Post-deploy hosted smoke & served artifact verification
echo "==> Running post-deploy hosted smoke and artifact verification..."
smoke_fail=0
for check_url in "$STABLE_URL/" "$STABLE_URL/operator/directory" "${DEPLOY_URL:+$DEPLOY_URL/}"; do
  [[ -z "$check_url" ]] && continue
  HDR="$(curl -sI --max-time 15 "$check_url" || true)"
  if ! echo "$HDR" | grep -qiE '^HTTP/[0-9.]+ 200'; then
    echo "FAIL: $check_url did not return HTTP 200." >&2
    smoke_fail=1
  elif ! echo "$HDR" | grep -qi 'x-robots-tag:.*noindex'; then
    echo "FAIL: $check_url missing X-Robots-Tag: noindex header." >&2
    smoke_fail=1
  else
    echo "PASS: $check_url (HTTP 200 + noindex)"
  fi
done

if ! curl -sf --max-time 15 "$STABLE_URL/robots.txt" | grep -q "Disallow: /"; then
  echo "FAIL: $STABLE_URL/robots.txt missing Disallow: /." >&2
  smoke_fail=1
else
  echo "PASS: $STABLE_URL/robots.txt (Disallow: /)"
fi

# Verify served JS bundle SHA-256 matches local clean build artifact
SERVED_JS="$(mktemp "${TMPDIR:-/tmp}/covouched-served-js.XXXXXX")"
if curl -sf --max-time 30 "${STABLE_URL}${JS_REL_PATH}" -o "$SERVED_JS"; then
  SERVED_JS_SHA="$(sha256_file "$SERVED_JS")"
  rm -f "$SERVED_JS"
  if [[ "$SERVED_JS_SHA" != "$LOCAL_JS_SHA" ]]; then
    echo "FAIL: Served JS SHA-256 mismatch! Local=$LOCAL_JS_SHA, Served=$SERVED_JS_SHA" >&2
    smoke_fail=1
  else
    echo "PASS: Served JS bundle SHA-256 matches clean build ($SERVED_JS_SHA)"
  fi
else
  rm -f "$SERVED_JS"
  echo "FAIL: Could not fetch ${STABLE_URL}${JS_REL_PATH} for artifact verification." >&2
  smoke_fail=1
fi

# Verify deployed commit_hash metadata via API when CLOUDFLARE_API_TOKEN is set
if [[ -n "${CLOUDFLARE_API_TOKEN:-}" ]]; then
  DEPS_JSON="$(curl -sf --max-time 15 -H "Authorization: Bearer ${CLOUDFLARE_API_TOKEN}" \
    "https://api.cloudflare.com/client/v4/accounts/${EXPECTED_ACCOUNT_ID}/pages/projects/${PROJECT_NAME}/deployments" || true)"
  DEPLOYED_COMMIT="$(echo "$DEPS_JSON" | node -e "const d = JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d?.result?.[0]?.deployment_trigger?.metadata?.commit_hash ?? '');" 2>/dev/null || true)"
  if [[ "$DEPLOYED_COMMIT" != "$TARGET_SHA" ]]; then
    echo "FAIL: Deployed commit_hash mismatch! Expected '$TARGET_SHA', got '$DEPLOYED_COMMIT'." >&2
    smoke_fail=1
  else
    echo "PASS: Deployed commit_hash verified ($DEPLOYED_COMMIT)"
  fi
fi

if [[ "$smoke_fail" -ne 0 ]]; then
  echo "ERROR: Post-deploy verification FAILED." >&2
  echo "Follow authorised rollback disposition using: scripts/publish-preview.sh --rollback-plan <previous-deployment-uuid> --authority-ref=\"<ref>\"" >&2
  exit 1
fi

echo "==> Publication verified."
echo "    Stable URL:     $STABLE_URL"
[[ -n "$DEPLOY_URL" ]] && echo "    Deployment URL: $DEPLOY_URL"
echo "    Source SHA:     $TARGET_SHA"
echo "    Next step:      Advance PROTECTED_CANDIDATE_SHA to $TARGET_SHA in a reviewed commit after publication verification."
