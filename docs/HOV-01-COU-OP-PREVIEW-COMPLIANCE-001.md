# HOV-01 — `COU-OP-PREVIEW-COMPLIANCE-001`
## Commercial P1 Publication Provenance & Safeguard Compliance Reconciliation

**Project:** coVouched  
**Assignment:** `COU-OP-PREVIEW-COMPLIANCE-001`  
**Branch:** `chore/cou-op-preview-compliance-001`  
**Additional expenditure:** **USD 0**  
**Disposition:** **Documentation-only compliance reconciliation; no publisher code weakened; no redeployment performed; live preview and `PROTECTED_CANDIDATE_SHA` unchanged.**  
**Stop gate:** **STOP at Technical Lead publication-compliance review.**  
**Next owner:** coVouched Technical Lead  

---

## 1. START-01 / PRG-01 Receipts

- **Repository:** `https://github.com/Fkenogo/coVouched_prototype.git`
- **Starting `origin/main`:** `0431e2ecd59af13242e7da9b521a4629bcc2836b`
- **Published application SHA / `PROTECTED_CANDIDATE_SHA` / `EXPECTED_PIN`:** `38d0bbb721bedb23db4ba36e332e5f2e452a6891`
- **Functional candidate to merge relationship (`66fd55f` → `38d0bbb`):** `38d0bbb721bedb23db4ba36e332e5f2e452a6891` is the history-preserving GitHub merge commit of PR #30 (`Merge: 5a25c02 66fd55f`), integrating the final R2-reviewed functional candidate `66fd55f847dfee348d8db397ec43691508e93b7b` (`feat/cou-op-com-001-p1`) into `5a25c026df9a565fca414b19ee0a0bea226f43de`. Both commits resolve to the exact same Git tree hash (`a36cf147d427c5453b99899d82e43bf68d4ce876`), and `git diff 66fd55f 38d0bbb` is empty. Consequently, source-tree checks executed on `66fd55f` (including the local `dist/` secret scan) apply identically to `38d0bbb`.
- **Relevant merged PRs:**
  - PR #30 — `MERGED` (`38d0bbb721bedb23db4ba36e332e5f2e452a6891`)
  - PR #31 — `MERGED` (`0431e2ecd59af13242e7da9b521a4629bcc2836b`)
- **Open PRs at start:** `[]`
- **Tracked lockfile:** `bun.lock` only (SHA-256: `34a1a720f13366a28d824d4e0a60dd575290da59a22c35e05f0122e0d353caf8`)
- **Untracked file observed in root checkout:** `/Volumes/PRODUCTION/Projects/coVouched_prototype/package-lock.json` (323,661 bytes, dated Dec 20 13:57; NOT tracked in git)
- **Live stable preview:** `https://covouched-prototype-preview.pages.dev` (`HTTP/2 200`, untouched)
- **Recovery preview:** `https://86258ee7.covouched-prototype-preview.pages.dev` (`HTTP/2 200`, untouched)

---

## 2. Scope A — Publication Provenance Audit (`86258ee7-cd93-40de-bb02-e34f7e8a3c03`)

### 2.1 Evidence Classification

| Item | Evidence Class | Detail |
|---|---|---|
| Cloudflare deployment UUID `86258ee7-cd93-40de-bb02-e34f7e8a3c03` | **Verified** (live `wrangler pages deployment list`) | Environment `Production`, branch `main`, source `38d0bbb`, URL `https://86258ee7.covouched-prototype-preview.pages.dev` |
| Cloudflare Dashboard Build URL | **Verified** (live CLI) | `https://dash.cloudflare.com/eab63490062c69841585cbf6ee376d84/pages/view/covouched-prototype-preview/86258ee7-cd93-40de-bb02-e34f7e8a3c03` |
| Previous Operations recovery UUID `64ed50f3-ff58-428b-8a7d-fb95f6f15702` | **Verified** (live CLI) | Source `c2a15a1`, preserved |
| Previous Commercial CORR-001 UUID `b8e88d79-3c41-430c-a7aa-8ab89b9166e1` | **Verified** (live CLI) | Source `364324c`, preserved |
| Served JS bundle SHA-256 on stable & `86258ee7` | **Verified** (live HTTPS download) | `assets/index-ChXhSAVc.js` = `17c3f42c7704e4ff9ffce8bd77a7b8485b0068e33eaa4f4fffbc2094d8ea7074` |
| Live `/robots.txt` | **Verified** (live HTTPS download) | `User-agent: *` / `Disallow: /` |
| Local `dist/` secret scan (`66fd55f` worktree; identical tree to `38d0bbb`) | **Verified** (executed regex scan) | `CLEAN (0 matches)` against `SECRET_PATTERN` (`66fd55f^{tree}` = `38d0bbb^{tree}` = `a36cf147d427c5453b99899d82e43bf68d4ce876`) |
| Exact deploy command executed | **Agent-reported** (prior session `task-379` log) | Direct `wrangler pages deploy dist --project-name=covouched-prototype-preview --branch=main --commit-hash=38d0bbb721bedb23db4ba36e332e5f2e452a6891 --commit-dirty=false` with `CLOUDFLARE_ACCOUNT_ID=eab63490062c69841585cbf6ee376d84` |
| Wrangler binary & version used | **Verified** (present on host) | `/Volumes/PRODUCTION/Projects/Aktivate-agency/node_modules/.bin/wrangler` — **`4.166.0`** (update available: `4.177.0`) |
| Dependency install / reuse | **Agent-reported** (prior session `task-379` log) | `ln -s "$REPO_ROOT/node_modules" "$BUILD_WT/node_modules"` (no `bun install --frozen-lockfile`) |
| Worktree used for build | **Agent-reported** (prior session `task-379` log) | Temp detached worktree created via `git worktree add --detach "$BUILD_WT" "38d0bbb..."` (removed on trap exit) |
| Clean frozen-lockfile reproduction of `38d0bbb` | **Unavailable** | `bun` is not installed on this workstation; cannot run `bun install --frozen-lockfile` locally without installing Bun |
| Exact Cloudflare internal upload audit log | **Unavailable** | Not fetched via tokened REST API (only Wrangler OAuth session available) |

### 2.2 Discrepancies Identified (Procedural Non-Compliance)

This audit does **not** retroactively classify deployment `86258ee7-cd93-40de-bb02-e34f7e8a3c03` as a compliant clean build. Four procedural deviations occurred:

1. **Alternate publisher command:** `scripts/publish-preview.sh` was bypassed in favour of a direct `wrangler pages deploy` invocation.
2. **Unpinned Wrangler version:** Deployed with **`wrangler 4.166.0`** (borrowed from `/Volumes/PRODUCTION/Projects/Aktivate-agency/node_modules/.bin/wrangler`) instead of the pinned **`wrangler@4.177.0`**.
3. **Symlinked `node_modules` reuse:** Reused the root checkout's `node_modules` via symlink instead of a clean `bun install --frozen-lockfile` against tracked `bun.lock`. Moreover, the root checkout contains an untracked `package-lock.json`, meaning the symlinked `node_modules` is **not** cryptographically attested against `bun.lock`.
4. **Incomplete in-script pre-upload gates:** The alternate command ran `npm run lint`, `npm run build`, and checked `_headers`/`_redirects`/`noindex`, but omitted the script's in-worktree domain test run, `SECRET_PATTERN` scan, `wrangler whoami` / `pages project list` checks, and `robots.txt` check (note: domain tests `650/650` and hosted browser suites `27/27` + `37/37` were executed separately, and the `SECRET_PATTERN` scan + `/robots.txt` check were executed during this audit and passed).

### 2.3 Exception Authority Check (`PREVIEW-001` / `PREVIEW-002`)

- **`docs/HOV-01-COU-OP-PREVIEW-001.md:79`** documented an initial one-off historical build note (before `publish-preview.sh` was finalized), while line `63` of the **same** document explicitly established the hardened publisher requiring `wrangler@4.177.0` and clean lockfile-controlled installs (**no arbitrary symlink reuse**).
- **`docs/HOV-01-COU-OP-PREVIEW-002.md`** further hardened `scripts/publish-preview.sh` (removed env override of `PROTECTED_CANDIDATE_SHA`, enforced `CLOUDFLARE_ACCOUNT_ID`, restricted `--skip-fetch`, added served-JS SHA-256 verification) and granted **zero** exception for future deploys to bypass `publish-preview.sh`, downgrade Wrangler, or symlink `node_modules`.
- **Conclusion:** **No PREVIEW-001 or PREVIEW-002 exception authorised the alternate Commercial P1 deployment procedure.** Citing `PREVIEW-001` as precedent in `HOV-01-COU-OP-COM-001-P1-INT-001.md` was inaccurate and is corrected by this disposition.

---

## 3. Scope B — Reproducible Publisher Qualification

### Tool Versions on Workstation
- `node`: `v26.3.1`
- `npm`: `10.9.8`
- `npx`: `11.16.0`
- `bun`: **NOT FOUND** on `PATH` (nor in `~/.bun/bin`, `/opt/homebrew/bin`, `/usr/local/bin`)
- `wrangler` (borrowed path): `4.166.0` (pinned script requires `4.177.0` via `npx -y wrangler@4.177.0`)

### Verified Safeguard Behaviour (`scripts/publish-preview.sh`)
- `bash scripts/test-publish-preview.sh`: **31 / 31 PASS**, 0 failed.
- Confirmed safeguards remain intact and unweakened:
  - Hardcoded `PROTECTED_CANDIDATE_SHA="38d0bbb721bedb23db4ba36e332e5f2e452a6891"` (no env override).
  - Stale `origin/main` revision rejected (`scripts/publish-preview.sh 38d0bbb... --dry-run --skip-fetch` exited `1` with stale-revision error).
  - Missing Bun fails closed (`scripts/publish-preview.sh 0431e2e... --dry-run --skip-fetch` exited `1`: `Tracked lockfile is bun.lock, but 'bun' is not installed on PATH... Refusing to reuse unverified node_modules`).
  - Pinned `wrangler@4.177.0`, explicit `CLOUDFLARE_ACCOUNT_ID`, project ID check when `CLOUDFLARE_API_TOKEN` is set, secret scan, `_headers`/`robots.txt` checks, served-JS SHA-256 verification, and rollback-plan validation.

### Smallest Compliant Path to Make Bun Available (USD 0)
1. **Option 1 (Recommended — Free local workstation):** Install Bun (open-source, USD 0) at a user-local path and pass `BUN_BIN` (or add `~/.bun/bin` to `PATH`) when invoking the approved publisher:
   ```bash
   # After installing Bun (e.g. pinned v1.5.0 per PREVIEW-001/002):
   BUN_BIN="$HOME/.bun/bin/bun" scripts/publish-preview.sh <40-char-origin-main-sha>
   ```
   `npx -y wrangler@4.177.0` will automatically resolve the pinned Wrangler version without modifying global installs or paid services.
2. **Option 2 (Alternative — Free GitHub Actions / clean container with Bun):** Execute `scripts/publish-preview.sh` in an approved CI/runner environment that already has pinned Bun, keeping `USD 0` within free-tier allowance.

*(Note: Bun was **not** installed during this audit to avoid unrequested workstation environment modifications.)*

---

## 4. Scope C — Disposition & Remaining Risks

- **No publisher code modified:** `scripts/publish-preview.sh` and `scripts/test-publish-preview.sh` were preserved unchanged; all 31 safeguard checks continue to pass.
- **No product/Commercial code modified:** The Founder-accepted eight-tab Commercial experience is untouched.
- **No redeployment performed:** `https://covouched-prototype-preview.pages.dev` remains at `86258ee7-cd93-40de-bb02-e34f7e8a3c03` (`38d0bbb`), and `PROTECTED_CANDIDATE_SHA` remains `38d0bbb721bedb23db4ba36e332e5f2e452a6891`.

### Remaining Risks & Gaps
1. **Unreproduced clean install of `38d0bbb`:** Because `bun` is not installed on this workstation, the live JS bundle (`17c3f42c...`) matches the symlink-built local artifact, **not** a fresh `bun install --frozen-lockfile` build.
2. **Untracked `package-lock.json` in root checkout:** Could create drift risk if someone assumes npm-managed `node_modules` matches tracked `bun.lock`. It was not committed and should be removed only if separately authorised by the workspace owner.
3. **Borrowed `wrangler 4.166.0`:** Future deploys must use `npx -y wrangler@4.177.0` via `scripts/publish-preview.sh`, never a sibling repo's Wrangler binary.

---

## 5. Verification Summary

| Check | Command | Result |
|---|---|---|
| Publication safeguards | `bash scripts/test-publish-preview.sh` | **31 / 31 PASS** |
| Stale SHA guard | `scripts/publish-preview.sh 38d0bbb... --dry-run --skip-fetch` | **PASS (failed closed, exit 1)** |
| Missing Bun guard | `scripts/publish-preview.sh 0431e2e... --dry-run --skip-fetch` | **PASS (failed closed, exit 1)** |
| Live `robots.txt` | `curl -s https://covouched-prototype-preview.pages.dev/robots.txt` | **PASS (`Disallow: /`)** |
| Worktree `dist/` secret scan | `grep -rnE "$SECRET_PATTERN" dist/` | **PASS (`CLEAN`, 0 matches)** |
| Live Cloudflare deployments | `wrangler pages deployment list --project-name=covouched-prototype-preview` | **Verified (`86258ee7-cd93-40de-bb02-e34f7e8a3c03` = `38d0bbb`)** |
| Clean Bun frozen-lockfile build | Not executable (`bun` absent) | **UNAVAILABLE / RECORDED** |

---

## 6. Recommended Closure Action

For the Technical Lead to decide:
1. **Accept this compliance reconciliation** recording the four procedural deviations of deployment `86258ee7-cd93-40de-bb02-e34f7e8a3c03` without weakening `scripts/publish-preview.sh`, **and**
2. **Either:**
   - **(a)** Retain `86258ee7` as the live prototype preview (given zero secret findings, verified `robots.txt`/headers, and 650/650 domain + 1,128/1,128 local browser tests — see `docs/HOV-01-COU-OP-COM-001-P1-INT-001.md` §4 for the full 17-suite breakdown: 6/6 Operator Console suites, 243/243 checks; 11/11 Customer workspace suites, 885/885 checks) and mandate `BUN_BIN=<bun-1.5.0> scripts/publish-preview.sh` for the **next** authorised publication; **or**
   - **(b)** Authorise installing Bun (USD 0) and running a fresh compliant republish of `origin/main` via `scripts/publish-preview.sh` with pinned `wrangler@4.177.0` to achieve full clean-build attestation of the live preview.

**Additional expenditure:** **USD 0**.  
**STOP at Technical Lead publication-compliance review.** Do not merge this PR or start Commercial P2 / Administration without further authority.
