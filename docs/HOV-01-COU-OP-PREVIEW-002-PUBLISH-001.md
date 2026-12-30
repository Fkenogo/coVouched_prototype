# HOV-01 — COU-OP-PREVIEW-002-PUBLISH-001
## Organisation 360 Hosted Publication & Standing Authority Record

**Date:** 30 December 2026  
**Authority:** coVouched Technical Lead  
**Standing Founder Approval:** **`COU-OP-PREVIEW-AUTH-001`**  
**Stage:** G3 — Experience Prototype  
**Additional expenditure:** **USD 0**  
**Stop gate:** Technical Lead hosted-preview verification gate, followed by Founder Organisation 360 walkthrough

---

## 1. Recorded Standing Founder Authority

> Approved COU-OP-PREVIEW-AUTH-001. Proceed with publication of the reviewed Organisation 360 candidate and subsequent independently reviewed prototype module candidates within the stated boundaries.

**Scope of standing authority:**
- Authorises publication of independently reviewed prototype candidates (including unmerged module candidates) to the existing dedicated free-tier Cloudflare Pages project `covouched-prototype-preview` (`9e06bfa6-c35d-40fa-84ae-64377f2c7df0`).
- Does **not** authorise PR merges or retargeting, production releases, real customer data, custom domains/DNS, additional expenditure, or infrastructure expansion.

---

## 2. START-01 Verification Receipt

| Item | Expected | Verified |
|---|---|---|
| `origin/main` | `e17df54a6c4813168260e2021875ef6c4b49d908` | Match |
| PR #21 (`feat/cou-op-align-002-p1`) functional SHA | `29a009774d5bc7994f85929bd60abc4e1b893e8f` | Match |
| PR #21 documentation HEAD | `aa194c63d91f25d641ad8d3b5500adcc74f21d44` | Match |
| PR #22 (`chore/cou-op-preview-001`) config SHA | `d173d0d617a03694837d79e87f9a61a3ad0348d4` | Match |
| Ancestry `main → 1998bbc → 29a0097 → aa194c6` | Required | Verified |
| Prior live deployment (`1998bbc`) | `3654c205-621e-4d43-a403-3366322f40f2` | Verified (preserved for recovery) |
| Standing authority | `COU-OP-PREVIEW-AUTH-001` | Recorded in this directive |

---

## 3. Published Deployment Identity

| Field | Value |
|---|---|
| Cloudflare account | `Fredkenogo@gmail.com's Account` (`eab63490062c69841585cbf6ee376d84`) |
| Cloudflare Pages project | `covouched-prototype-preview` (`9e06bfa6-c35d-40fa-84ae-64377f2c7df0`) |
| Stable Founder preview URL | https://covouched-prototype-preview.pages.dev |
| Deployment-specific URL | https://21e02200.covouched-prototype-preview.pages.dev |
| Deployment ID | `21e02200-c234-4a94-a497-eee6fec12f12` |
| Published timestamp (UTC) | `2026-12-30T09:55:54Z` (deploy completion) |
| Published source SHA | `29a009774d5bc7994f85929bd60abc4e1b893e8f` |
| Publication config SHA (used to deploy) | `d173d0d617a03694837d79e87f9a61a3ad0348d4` |
| Wrangler version | `wrangler@4.177.0` (pinned) |
| Dependency install | `bun@1.5.0 install --frozen-lockfile` (464 packages, clean detached worktree) |
| Prior deployment preserved for recovery | `3654c205-621e-4d43-a403-3366322f40f2` (`1998bbc`, https://3654c205.covouched-prototype-preview.pages.dev) |

### Build Artifact SHA-256 Identity
- `dist/index.html`: `f8980f9a11ffbd8685206a93cd845844ed665990b7c0673627fe83f9456b1bee`
- `dist/assets/index-DaoFzh0u.js`: `6df05577a9d31e7377421343df54a5ba0d3ff5979924a30418da5bfadc0badb0` *(confirmed bit-for-bit against served bundle at stable URL)*
- `dist/assets/index-CBuIVjt2.css`: `a7c7a1ac7d3f69ee90aff9a7cbe7d83daba29a579c9abd5b22f7b0ff51bd7050`

### Security & Non-Indexing Headers
- `HTTP/2 200` on `/`, `/operator/directory`, and `https://21e02200.covouched-prototype-preview.pages.dev/`
- `x-robots-tag: noindex, nofollow, noarchive`
- `x-content-type-options: nosniff`
- `referrer-policy: no-referrer`
- `/robots.txt`: `User-agent: *` / `Disallow: /`
- Pre-upload `dist/` credential and privacy scan: **PASS** (synthetic data only)

---

## 4. Complete Hosted Verification Results

- **Typecheck (`tsc --noEmit`):** PASS
- **Production build (`vite build` v8.4.4):** PASS (382 ms)
- **Domain unit tests:** **596 / 596 PASS**
- **All 12 hosted browser suites against https://covouched-prototype-preview.pages.dev:** **927 / 927 PASS**, 0 failed, 0 console/page/network errors (reconciled exactly with 922 prior baseline + 5 new `UX-001` checks)

| Suite | Passed | Failed |
|---|---|---|
| `verify-operator-p1.mjs` | 42 | 0 |
| `verify-org-identity.mjs` | 19 | 0 |
| `verify-personal.mjs` | 100 | 0 |
| `verify-employer.mjs` | 97 | 0 |
| `verify-recruitment.mjs` | 76 | 0 |
| `verify-recruitment-corr.mjs` | 47 | 0 |
| `verify-bidder.mjs` | 91 | 0 |
| `verify-bidder-corr.mjs` | 57 | 0 |
| `verify-buyer.mjs` | 76 | 0 |
| `verify-academic.mjs` | 68 | 0 |
| `verify-opportunities.mjs` | 69 | 0 |
| `verify-opportunities-structured.mjs` | 185 | 0 |
| **Total** | **927** | **0** |

**Mobile 390px overflow check:** `0px` horizontal overflow on Overview, Directory, and Organisation 360.

---

## 5. Hosted Organisation 360 Screenshots

Stored at `docs/screenshots/cou-op-preview-002/`:
- `01-org-cedar-summary-desktop.png` — Cedar Bridge Communications (Employer baseline, healthy authority)
- `02-org-kigali-summary-desktop.png` — Kigali Engineering Advisory (Bidder organisation, no partner relationship)
- `03-org-northfield-summary-desktop.png` — Northfield Talent Partners (Recruitment agency + Partner relationship active)
- `04-org-glpa-attention-desktop.png` — Great Lakes Procurement Authority (C01 warning + clickable attention link)
- `05-org-cedar-support-restricted-desktop.png` — Support persona restricted Commercial tab (fail-closed denied state)
- `06-org-northfield-mobile-390.png` — Mobile 390px Organisation 360 (`0px` horizontal overflow)

---

## 6. Review & Closure Disposition

- **Application candidate (`29a0097`) independent R2:** `PASS WITH NON-BLOCKING FINDINGS` (0 blocking; reviewer `c72a4683-39e2-4a66-95fb-005486653acf`).
- **Publication config (`d173d0d`) independent R2 delta:** `PASS WITH NON-BLOCKING FINDINGS` (0 blocking; reviewer `377b2dc1-7a8f-43ab-90f0-d39547b96029`).
- **Protected baseline advancement:** `PROTECTED_CANDIDATE_SHA` advanced from `1998bbcc716cf910007459bca048b9e62762ca0c` to `29a009774d5bc7994f85929bd60abc4e1b893e8f` on PR #22, re-tested via `scripts/test-publish-preview.sh`, and sent for independent R2 delta review.
- **Module-review handover:** [MODULE-REVIEW-ORG360-COU-OP-PREVIEW-002.md](MODULE-REVIEW-ORG360-COU-OP-PREVIEW-002.md).

---

## 7. Known Limitations

- Synthetic prototype fixture data and simulated client-side personas/permissions only (not production security).
- Unauthenticated `*.pages.dev` preview URL protected from indexing via `X-Robots-Tag: noindex, nofollow, noarchive` and `/robots.txt`.
- Non-blocking R2 notes on PR #21 (`29a0097`): inline `"Guarded authority tools →"` link does not repeat the read-only permission note; inline links omit explicit `min-h`; right-rail `<aside>` omits `min-w-0`.
- Non-blocking R2 notes on PR #22 (`d173d0d`): `SERVED_JS` temp file not in `cleanup()`; substring `grep` on project name mitigated by API `EXPECTED_PROJECT_ID` check when token is set; `commit_hash` check inspects `result[0]` rather than matching parsed deployment ID.
- Note: `CLOUDFLARE_API_TOKEN` was not set during publish; Wrangler OAuth verified account ID and project name, and served JS SHA-256 verified the deployed artifact bit-for-bit.

---

## 8. Additional Expenditure

**USD 0** (Cloudflare Pages free tier only; no custom domain, DNS, paid add-ons, or GitHub Actions).
