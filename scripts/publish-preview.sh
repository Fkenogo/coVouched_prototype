#!/usr/bin/env bash
set -euo pipefail

# COU-OP-PREVIEW-001: Repeatable direct-upload publication script for the
# dedicated free-tier Cloudflare Pages prototype preview.
#
# Usage:
#   scripts/publish-preview.sh <commit-sha> [--dry-run] [--allow-reviewed-candidate]
#
# Safeguards:
# - Requires an explicit full or short commit SHA (never deploys implicit HEAD).
# - Fetches origin/main and verifies the SHA is an ancestor of origin/main
#   unless --allow-reviewed-candidate is explicitly passed for an authorised
#   pre-merge candidate.
# - Builds in a clean detached worktree so dirty local edits cannot leak.
# - Runs typecheck, build, and domain unit tests before uploading. Any failure
#   aborts before touching Cloudflare Pages so the last working preview stays live.
# - Always injects _headers (X-Robots-Tag: noindex, nofollow, noarchive) and
#   robots.txt (Disallow: /) if not already present in dist/.
# - Uses Cloudflare Pages free-tier direct upload only (USD 0 GitHub Actions).

PROJECT_NAME="covouched-prototype-preview"
PRODUCTION_BRANCH="main"
DRY_RUN=false
ALLOW_CANDIDATE=false
TARGET_REF=""

for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=true ;;
    --allow-reviewed-candidate) ALLOW_CANDIDATE=true ;;
    -*)
      echo "ERROR: Unknown flag: $arg" >&2
      exit 1
      ;;
    *)
      if [[ -n "$TARGET_REF" ]]; then
        echo "ERROR: Only one commit SHA may be supplied." >&2
        exit 1
      fi
      TARGET_REF="$arg"
      ;;
  esac
done

if [[ -z "$TARGET_REF" ]]; then
  echo "Usage: scripts/publish-preview.sh <commit-sha> [--dry-run] [--allow-reviewed-candidate]" >&2
  exit 1
fi

REPO_ROOT="$(git rev-parse --show-toplevel)"
echo "==> Fetching origin/main..."
git -C "$REPO_ROOT" fetch origin main --quiet

SHA="$(git -C "$REPO_ROOT" rev-parse --verify "${TARGET_REF}^{commit}")"
ORIGIN_MAIN="$(git -C "$REPO_ROOT" rev-parse origin/main)"
echo "==> Resolved target SHA: $SHA"
echo "==> origin/main HEAD:    $ORIGIN_MAIN"

if ! git -C "$REPO_ROOT" merge-base --is-ancestor "$SHA" "$ORIGIN_MAIN"; then
  if [[ "$ALLOW_CANDIDATE" != "true" ]]; then
    echo "ERROR: $SHA is NOT an ancestor of origin/main ($ORIGIN_MAIN)." >&2
    echo "Refusing to publish an unmerged branch to the Founder preview." >&2
    echo "Pass --allow-reviewed-candidate only with explicit Founder/TL authority." >&2
    exit 1
  fi
  echo "WARNING: Publishing authorised pre-merge candidate $SHA (--allow-reviewed-candidate)."
fi

WORKTREE="$(mktemp -d "${TMPDIR:-/tmp}/covouched-preview-build.XXXXXX")"
cleanup() {
  git -C "$REPO_ROOT" worktree remove --force "$WORKTREE" >/dev/null 2>&1 || rm -rf "$WORKTREE"
}
trap cleanup EXIT

echo "==> Creating clean detached worktree at $WORKTREE..."
git -C "$REPO_ROOT" worktree add --detach "$WORKTREE" "$SHA" >/dev/null

echo "==> Installing dependencies..."
if [[ -d "${REPO_ROOT}/node_modules" ]]; then
  ln -s "${REPO_ROOT}/node_modules" "${WORKTREE}/node_modules"
else
  echo "ERROR: No node_modules found at ${REPO_ROOT}/node_modules." >&2
  echo "Install dependencies using the repository lockfile (bun install --frozen-lockfile) first." >&2
  exit 1
fi

pushd "$WORKTREE" >/dev/null

echo "==> Running typecheck (npm run lint)..."
npm run lint

echo "==> Running production build (npm run build)..."
npm run build

echo "==> Running domain tests..."
./node_modules/.bin/tsx --test src/domain/__tests__/*.test.ts

# Ensure non-indexing headers and robots.txt are always present in dist/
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

echo "==> Build artifact SHA-256 identity:"
shasum -a 256 dist/index.html dist/assets/index-*.js dist/assets/index-*.css

if [[ "$DRY_RUN" == "true" ]]; then
  echo "==> Dry run complete. Skipping Cloudflare Pages upload."
  popd >/dev/null
  exit 0
fi

echo "==> Deploying to Cloudflare Pages project '$PROJECT_NAME'..."
npx -y wrangler@latest pages deploy dist \
  --project-name="$PROJECT_NAME" \
  --branch="$PRODUCTION_BRANCH" \
  --commit-hash="$SHA" \
  --commit-message="COU-OP-PREVIEW-001: Publish verified revision ${SHA:0:12}" \
  --commit-dirty=false

popd >/dev/null
echo "==> Done. Stable preview URL: https://${PROJECT_NAME}.pages.dev"
