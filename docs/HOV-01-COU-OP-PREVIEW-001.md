# HOV-01 — COU-OP-PREVIEW-001
## Dedicated Hosted Prototype Preview (Cloudflare Pages Free Tier)

**Date:** 30 December 2026  
**Authority:** coVouched Technical Lead  
**Founder approval:** 29 December 2026  
**Budget / Additional expenditure:** USD 0  
**Stage:** Experience Prototype — G3  
**Stop Gate:** **Technical Lead hosted-preview verification gate** (followed by Founder experience walkthrough and acceptance). PRs #17–#21 were **not** merged or retargeted; Phase 2 has **not** started.

---

## 1. START-01 Disposition

**Verdict:** **PASS — proceed with authorised implementation.**

1. **Remote Git refs & stacked PR ancestry verified (`origin/main` → PR #21):**
   - `origin/main`: `e17df54a6c4813168260e2021875ef6c4b49d908`
   - PR #17 (`feat/personal-workspace-alignment`): `f563d10a91dfa16a1caaf419bbaec1f4c4f052b8` (ancestor of #18)
   - PR #18 (`docs/cou-op-align-001`): `6ad2432127e6b19c78c686677983337bd38eef5b` (ancestor of #19)
   - PR #19 (`docs/cou-op-align-002`): `79170c22b5adde5e6eacd51edf506f808c31169f` (ancestor of #20)
   - PR #20 (`fix/cou-op-align-002-pre-001`): `43829679262c19d0884771fb0d75b8a08137d440` (ancestor of #21)
   - PR #21 (`feat/cou-op-align-002-p1`) reviewed functional SHA: `1998bbcc716cf910007459bca048b9e62762ca0c` (ancestor of documentation HEAD)
   - PR #21 documentation HEAD: `91b7729673d07baee77d8b473a16bec949b9e977`
2. **Delta `1998bbc..91b7729` verified non-functional:** only `docs/HOV-01-COU-OP-ALIGN-002-P1-CORR-001.md`, `docs/START-01-COU-OP-ALIGN-002-P1-CORR-001.md`, and `docs/screenshots/cou-op-align-002-p1/*.png` (9 files, 0 source/build changes).
3. **Prior handover read:** `docs/HOV-01-COU-OP-ALIGN-002-P1-CORR-001.md`.
4. **Build config, routing, lockfile & privacy scan at `1998bbc`:**
   - Pure client-side Vite + React SPA (`vite build`, hash routing via `window.location.hash`, `VitePWA` with `injectRegister: false`).
   - Tracked lockfile: `bun.lock`.
   - Zero production API endpoints, databases, or runtime env secrets referenced in `src/`, `index.html`, or `vite.config.ts`.
   - Secret scan on built `dist/`: **0 matches** (`CLEAN`).
5. **Cloudflare account & free-tier check:**
   - Account: `Fredkenogo@gmail.com's Account` (`eab63490062c69841585cbf6ee376d84`).
   - Existing Pages projects untouched: `miledge-ventures`, `q4me-review`, `kids-ai-resource-hub`.
   - Project name `covouched-prototype-preview` confirmed available.
   - Free tier confirmed: USD 0, default `*.pages.dev` hostname, no custom domain, no paid add-ons.

---

## 2. Cloudflare Pages Project & Deployment Identity

| Field | Value |
|---|---|
| **Project name** | `covouched-prototype-preview` |
| **Project ID** | `9e06bfa6-c35d-40fa-84ae-64377f2c7df0` |
| **Account ID** | `eab63490062c69841585cbf6ee376d84` |
| **Stable Founder preview URL** | https://covouched-prototype-preview.pages.dev |
| **Deployment-specific URL** | https://3654c205.covouched-prototype-preview.pages.dev |
| **Deployment ID** | `3654c205-621e-4d43-a403-3366322f40f2` (short ID: `3654c205`) |
| **Environment** | `production` (Pages project primary preview alias slot) |
| **Upload mode** | Direct Upload (`wrangler 4.177.0` — no GitHub auto-deploy) |
| **Published source SHA** | `1998bbcc716cf910007459bca048b9e62762ca0c` (`commit_dirty: false`) |
| **Deployment timestamp** | `2026-12-30T07:54:48.399809Z` (completed `2026-12-30T07:54:49.742373Z`) |
| **Custom domain / DNS** | None (default Pages hostname only) |
| **Additional expenditure** | **USD 0** |

### Build Artifact SHA-256 Identity

- `dist/assets/index-D8DOQjfK.js`: `5576c660caea26d61778530fc4869e71a66a372414e967159fdc8068aa2cf750` (**byte-for-byte identical** to the JS bundle hash recorded in `HOV-01-COU-OP-ALIGN-002-P1-CORR-001.md`)
- `dist/assets/index-C_3Cnxr7.css`: `d12f0255a192f02cdbe8a954163c72bf20f1f2fbca2845e145aeca5cd6c6be0a`
- **Fresh clean reproducible build verified (dry-run, `COU-OP-PREVIEW-001-CLOSE-001`):** `bun@1.5.0 install --frozen-lockfile` (464 packages, zero symlinks) against `1998bbc` produced **byte-for-byte identical** `dist/index.html` (`c2ecd49ce31afca7a4ab7e5fa267d6bff96adc705158d2a8176a616012418ac0`), `dist/assets/index-DCJs3xMm.js` (`5576c660caea26d61778530fc4869e71a66a372414e967159fdc8068aa2cf750`), and `dist/assets/index-C_3Cnxr7.css` (`d12f0255a192f02cdbe8a954163c72bf20f1f2fbca2845e145aeca5cd6c6be0a`).
- **Live deployment (`3654c205-621e-4d43-a403-3366322f40f2`)** was preserved untouched (not redeployed or rolled back during close-out).
- **Hardened publication script & tests:** `scripts/publish-preview.sh` now pins `wrangler@4.177.0`, requires explicit 40-char immutable commit SHAs, blocks stale/older `main` and unmerged branches, enforces the pre-integration guard for `1998bbc`, requires `--authority-ref` for exceptional publish/rollback, validates Cloudflare account & project IDs, performs clean lockfile-controlled installs (no arbitrary symlink reuse), runs a `dist/` secret/header scan pre-upload, and runs hosted smoke checks post-deploy. Verified offline by `scripts/test-publish-preview.sh` (**23 / 23 PASS**).
- **Module-review handover template:** [MODULE-REVIEW-HANDOVER-TEMPLATE.md](MODULE-REVIEW-HANDOVER-TEMPLATE.md).
- Edge hosting files included in deployment (non-application metadata): `_headers` (`X-Robots-Tag: noindex, nofollow, noarchive`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`) and `robots.txt` (`User-agent: * / Disallow: /`).

### HTTP & Deep-Link Checks

- `GET https://covouched-prototype-preview.pages.dev/` → `HTTP/2 200`, `x-robots-tag: noindex, nofollow, noarchive`, `x-content-type-options: nosniff`, `referrer-policy: no-referrer`.
- `GET https://covouched-prototype-preview.pages.dev/operator/directory` → `HTTP/2 200` (SPA deep-link fallback).
- `GET https://covouched-prototype-preview.pages.dev/robots.txt` → `User-agent: * / Disallow: /`.
- `GET https://covouched-prototype-preview.pages.dev/assets/index-D8DOQjfK.js` → `HTTP/2 200` (`content-type: application/javascript`).
- `GET https://3654c205.covouched-prototype-preview.pages.dev/` → `HTTP/2 200`.

---

## 3. Build, Test & Hosted Browser Verification Results

Fresh build and test execution performed from a clean detached worktree at `1998bbcc716cf910007459bca048b9e62762ca0c` (Vite v8.4.4, `node_modules` reused from the existing lockfile-consistent install because `bun` is not installed on PATH on this workstation). All 12 browser suites ran **directly against the live hosted URL** `https://covouched-prototype-preview.pages.dev`.

| Command / Suite | Executed | Passed | Failed | Reconciliation vs HOV-01 |
|---|---|---|---|---|
| `npm run lint` (`tsc --noEmit`) | — | PASS | 0 | Exact match |
| `npm run build` (`vite build`) | — | PASS (369 ms) | 0 | Exact JS SHA-256 match |
| `./node_modules/.bin/tsx --test src/domain/__tests__/*.test.ts` | **596** | **596** | **0** | **Exact match (596/596)** |
| `scripts/verify-operator-p1.mjs` (hosted) | **37** | **37** | **0** | Exact match |
| `scripts/verify-org-identity.mjs` (hosted) | **19** | **19** | **0** | Exact match |
| `scripts/verify-personal.mjs` (hosted) | **100** | **100** | **0** | Exact match |
| `scripts/verify-employer.mjs` (hosted) | **97** | **97** | **0** | Exact match |
| `scripts/verify-recruitment.mjs` (hosted) | **76** | **76** | **0** | Exact match |
| `scripts/verify-recruitment-corr.mjs` (hosted) | **47** | **47** | **0** | Exact match |
| `scripts/verify-bidder.mjs` (hosted) | **91** | **91** | **0** | Exact match |
| `scripts/verify-bidder-corr.mjs` (hosted) | **57** | **57** | **0** | Exact match |
| `scripts/verify-buyer.mjs` (hosted) | **76** | **76** | **0** | Exact match |
| `scripts/verify-academic.mjs` (hosted) | **68** | **68** | **0** | Exact match |
| `scripts/verify-opportunities.mjs` (hosted) | **69** | **69** | **0** | Exact match |
| `scripts/verify-opportunities-structured.mjs` (hosted) | **185** | **185** | **0** | Exact match |
| **Hosted browser total (12 suites)** | **922** | **922** | **0** | **Exact match (922/922)** |

**Discrepancies:** **None** (596/596 domain tests and 922/922 hosted browser checks match prior baseline with 0 console, page, or network errors).

Verified journeys include:
- Alternative B Operator Console shell (`Overview`, `Directory`, `Trust & Safety`, `Services`, `Commercial`, `Operations`, `Administration`, `Existing tools`).
- C01 authority readiness (`org-glpa` warning surfaced; zero false warning for `org-cedar`).
- C02 restricted partner operational status (Support role denied Commercial tab; partner-status isolation preserved).
- Kigali Engineering Advisory (`Bidder organisation`, `No partner relationship`).
- Northfield Talent Partners (`Recruitment agency`, `Partner relationship active` / suspension & restoration flow).
- English and French navigation, desktop and 390px mobile layouts (no horizontal overflow).
- Personal, Employer, Recruitment Agency, Bidder, Buyer, Academic, and Structured Opportunities (D49 consent boundaries).

---

## 4. Review Disposition

- **Functional candidate (`1998bbcc716cf910007459bca048b9e62762ca0c`):** Existing independent R2 review (`PASS WITH NON-BLOCKING FINDINGS`) and Architecture & Decision Controller follow-up (`PASS`) are **preserved** without modification.
- **New preview publication configuration (`public/_headers`, `public/robots.txt`, `scripts/publish-preview.sh`):** Authored on branch `chore/cou-op-preview-001` for independent R2 review prior to merging to `main`. **Not self-certified.**

---

## 5. Principal Operator Console Screenshots (Captured from Hosted Preview)

Stored under `docs/screenshots/cou-op-preview-001/`:
- `01-en-admin-overview-desktop.png`
- `02-en-directory-kigali-desktop.png`
- `03-en-org360-kigali-bidder.png`
- `04-en-org360-northfield-partner.png`
- `05-en-org360-procurement-activity.png`
- `06-en-support-restricted-commercial.png`
- `07-fr-admin-overview-desktop.png`
- `08-en-admin-overview-mobile-390.png`
- `09-en-directory-mobile-390.png`

---

## 6. Subsequent `main` Publication Procedure

The `covouched-prototype-preview` project intentionally uses **Direct Upload** (no GitHub auto-deploy integration and no GitHub Actions workflow), ensuring:
- The initial reviewed candidate (`1998bbc`) is never overwritten by stale `main`.
- Unapproved feature branches are never automatically exposed.
- Zero GitHub Actions expenditure.
- Failed builds never replace the live preview.

To publish an **authorised, merged** `origin/main` revision after PR integration:

```bash
# Dry run first (verifies exact origin/main HEAD, protected candidate ancestry,
# clean lockfile-controlled install, typecheck, build, 596 domain tests, and dist/ scan):
scripts/publish-preview.sh <40-char-authorised-main-sha> --dry-run

# Publish to the stable Founder preview URL (uses pinned wrangler@4.177.0):
scripts/publish-preview.sh <40-char-authorised-main-sha>

# Exceptional pre-integration candidate or rollback publish (requires recorded authority):
scripts/publish-preview.sh <40-char-commit-sha> \
  --allow-exceptional-revision --authority-ref="<decision-ref>"

# Print validated rollback plan for a previous deployment ID:
scripts/publish-preview.sh --rollback-plan <deployment-id> --authority-ref="<decision-ref>"
```

The script refuses to deploy any commit that is not the exact current `origin/main` HEAD or that lacks the currently protected reviewed candidate (`1998bbc`) unless `--allow-exceptional-revision` **and** a non-empty `--authority-ref` are explicitly supplied.

When `bun` is not installed directly on PATH, invoke with a pinned shim:
```bash
BUN_BIN=/path/to/bun-1.5.0 scripts/publish-preview.sh <40-char-commit-sha> --dry-run
```

If post-deploy hosted smoke checks fail, the script exits non-zero and prints the rollback plan command referencing the previous deployment ID.

---

## 7. Rollback Procedure

1. **Instant Cloudflare Pages rollback (zero rebuild):**
   - Dashboard: Cloudflare Pages → `covouched-prototype-preview` → Deployments → select a previous successful deployment → **Rollback to this deployment**.
   - API: `POST /accounts/eab63490062c69841585cbf6ee376d84/pages/projects/covouched-prototype-preview/deployments/<deployment_id>/rollback`.
2. **Initial baseline deployment ID:** `3654c205-621e-4d43-a403-3366322f40f2` (`https://3654c205.covouched-prototype-preview.pages.dev`).
3. **Source-based republish:** `scripts/publish-preview.sh <40-char-previous-authorised-sha> --allow-exceptional-revision --authority-ref="<decision-ref>"`.

---

## 8. Outstanding Limitations & Privacy Notes

- **Demonstration prototype only:** All data is synthetic. Simulated permissions/visibility boundaries are **not** production-grade security controls.
- **No access gate / Basic Auth:** The default `*.pages.dev` URL is unauthenticated (publicly reachable if the URL is known), protected from search indexing via `X-Robots-Tag: noindex, nofollow, noarchive` and `robots.txt`. Do not share outside authorised reviewers.
- **Bun not installed on workstation PATH:** Local build reused existing lockfile-consistent `node_modules` (Vite v8.4.4); compiled JS SHA-256 matches `HOV-01-COU-OP-ALIGN-002-P1-CORR-001.md` byte-for-byte.
- **Chunk filename difference:** `dist/index.html` references `index-D8DOQjfK.js` (same JS SHA-256 as `index-DCJs3xMm.js`).
- **Pending gates:**
  - Independent R2 review of the new publication configuration PR (`chore/cou-op-preview-001`).
  - Technical Lead hosted-preview verification gate.
  - Founder experience walkthrough and acceptance for PR #20 and PR #21.
  - Explicit merge authorisation for PRs #17–#21.
