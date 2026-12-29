# HOV-01 — COU-OP-ALIGN-002-P1-CORR-001
## Final Phase 1 Functional Corrections & Integration Candidate

**Date:** 29 December 2026  
**Branch:** `feat/cou-op-align-002-p1` ([PR #21](https://github.com/Fkenogo/coVouched_prototype/pull/21))  
**Starting HEAD:** `1fd579951f42dff3ec35b83d9993a6d35869e00a`  
**Final functional commit SHA:** `1998bbcc716cf910007459bca048b9e62762ca0c`  
**Build asset:** `dist/assets/index-DCJs3xMm.js` (415 ms, Vite v8.4.4)  
**Additional expenditure:** USD 0  
**Stage:** **Implemented, freshly verified (`596/596` domain, `922/922` browser), independently R2 reviewed (`PASS WITH NON-BLOCKING FINDINGS`), Architecture & Decision Controller follow-up (`PASS`). Stopped at the Technical Lead final Phase 1 integration-candidate review gate.**

---

## 1. START-01 Receipt & Technical Lead Dispositions
Full receipt: [START-01-COU-OP-ALIGN-002-P1-CORR-001.md](START-01-COU-OP-ALIGN-002-P1-CORR-001.md).
- Complete chain verified: `origin/main` (`e17df54`) → #17 (`f563d10`) → #18 (`6ad2432`) → #19 (`79170c2`) → #20 (`4382967`) → #21 (`1fd5799` → `1998bbc` → docs commit).
- **TL-01:** C01 authority/readiness warnings corrected before integration.
- **TL-02:** C02 restricted partner operational status corrected before integration.
- **TL-03:** Accessibility, localisation, and legacy retirement deferrals preserved.
- **TL-04:** Exact scope of Founder acceptance of PR #17 preserved (`09ddcbbc` prototype closure only).

---

## 2. Exact Functional Files Changed (`1998bbcc716cf910007459bca048b9e62762ca0c`)
- `src/domain/operatorProjections.ts`
- `src/views/operator-p1/OperatorP1States.tsx`
- `src/views/operator-p1/OperatorP1Directory.tsx`
- `src/domain/__tests__/operatorP1.test.ts`
- `scripts/verify-operator-p1.mjs`

(5 files changed, +239 / -26. No unrelated functional changes.)

---

## 3. Correction-by-Correction Implementation Evidence

### C01 — Organisation authority readiness ([`#discussion_r5086989755`](https://github.com/Fkenogo/coVouched_prototype/pull/21#discussion_r5086989755))
- Uses canonical `org.claimStatus === 'approved' && repCounts.active === 0` (matching `OperatorOnboardingPanels.tsx:256,271` — zero competing authority model).
- Emits single deduplicated `org:${org.id}:authority_missing` (`severity: 'warning'`, `category: 'rep_authority'`, EN/FR localised counts) covering:
  - Approved claim with no delegated representative (e.g. `org-glpa`).
  - Final active representative revoked (`org-cedar` revoked test).
  - Suspended representatives only (`org-cedar` suspended test — does **not** emit duplicate `authority_suspended`).
- Tightened `authority_suspended` predicate to `(repCounts.suspended > 0 && repCounts.active > 0) || memCounts.suspended > 0`, so `org-horizon` (active reps + suspended rep/membership) emits `authority_suspended` only.
- Organisations with valid active authorised representatives (`org-cedar`, `org-kigali-advisory`, `org-northfield`) produce **zero** false authority warnings.

### C02 — Restricted partner operational status ([`#discussion_r5086989764`](https://github.com/Fkenogo/coVouched_prototype/pull/21#discussion_r5086989764))
- Added explicit `ProjectedPartnerOperationalAccessStatus = PartnerOperationalAccessStatus | 'restricted'`.
- Added helper `projectPartnerAccessStatus(state, org, canViewPartners)` returning `'not_applicable'` (non-partner), `'restricted'` (`isPartner && !canViewPartners`), or the actual operational status only when `canViewPartners` is true. Never defaults to `'active'`.
- Applied consistently to `projectOrganisationDirectory`, `projectOrganisation360` (`header`, `profile`, `summary.statusSummaryEn`/`statusSummaryFr` via `formatPartnerAccessStatusLabel`), and `PartnerRelationshipBadge` (`Partner relationship · Access restricted` / `Relation partenaire · Accès restreint`).
- Directory hides `<option value="partner_suspended">` when `!projection.canViewPartners`, `partnerFilter: 'partner_suspended'` returns 0 rows, and `suspendedPartnerCount` is `0`.
- Verified identical output for active vs suspended `org-northfield` under a restricted `organisations.view`-only operator (zero indirect disclosure).

---

## 4. Fresh Verification Results (`1998bbcc716cf910007459bca048b9e62762ca0c`)

| Command / Suite | Executed | Passed | Failed |
|---|---|---|---|
| `npm run lint` (`tsc --noEmit`) | — | PASS | 0 |
| `npm run build` (`vite build`) | — | PASS (`dist/assets/index-DCJs3xMm.js`, 415 ms) | 0 |
| `./node_modules/.bin/tsx --test src/domain/__tests__/*.test.ts` | **596** | **596** | 0 |
| `scripts/verify-operator-p1.mjs` | **37** | **37** | 0 |
| `scripts/verify-org-identity.mjs` | **19** | **19** | 0 |
| `scripts/verify-personal.mjs` | **100** | **100** | 0 |
| `scripts/verify-employer.mjs` | **97** | **97** | 0 |
| `scripts/verify-recruitment.mjs` | **76** | **76** | 0 |
| `scripts/verify-recruitment-corr.mjs` | **47** | **47** | 0 |
| `scripts/verify-bidder.mjs` | **91** | **91** | 0 |
| `scripts/verify-bidder-corr.mjs` | **57** | **57** | 0 |
| `scripts/verify-buyer.mjs` | **76** | **76** | 0 |
| `scripts/verify-academic.mjs` | **68** | **68** | 0 |
| `scripts/verify-opportunities.mjs` | **69** | **69** | 0 |
| `scripts/verify-opportunities-structured.mjs` | **185** | **185** | 0 |
| **Browser total (12 suites)** | **922** | **922** | **0** |

Screenshots regenerated against `1998bbc` under `docs/screenshots/cou-op-align-002-p1/` (`01`–`09`, including `org-glpa` authority warning in Overview `01` / `07` / `08`).

---

## 5. Independent R2 & Controller Follow-Up Dispositions

- **Independent R2 Reviewer (`dffe86ca-77bf-43bd-acfd-d5e66b49c415`):**
  - Exact SHA reviewed: `1998bbcc716cf910007459bca048b9e62762ca0c`
  - Verdict: **`PASS WITH NON-BLOCKING FINDINGS`**
  - Both C01 (`#discussion_r5086989755`) and C02 (`#discussion_r5086989764`) **confirmed resolved**.
  - Non-blocking note: for a *non-approved* organisation with `repCounts.active === 0`, `repCounts.suspended > 0`, and `memCounts.suspended === 0`, neither `authority_missing` (approved-only) nor `authority_suspended` fires.
- **Architecture & Decision Controller (`c18d8fde-7819-4952-8a4d-f2f0a2f4cf55`):**
  - Exact SHA reviewed: `1998bbcc716cf910007459bca048b9e62762ca0c`
  - Verdict: **`PASS`** — carry-forward condition #3 **SATISFIED**, zero regressions.
- **Programme Controller (`e98f7c99-c1be-43e3-90d6-f4b462d0793f`):**
  - Prior `PASS WITH CONDITIONS` preserved; Founder acceptance (PR #20, #21) and merge authority remain **pending**.

---

## 6. Local Build Identity & Preview Details
- **Local preview (NOT a hosted Founder preview):** `http://127.0.0.1:4242`
- `dist/index.html` SHA-256: `c2ecd49ce31afca7a4ab7e5fa267d6bff96adc705158d2a8176a616012418ac0`
- `dist/assets/index-DCJs3xMm.js` SHA-256: `5576c660caea26d61778530fc4869e71a66a372414e967159fdc8068aa2cf750`

---

## 7. Updated PR #17–#21 Integration Matrix

| Order | PR | Branch | Verified HEAD | Gate / Status |
|---|---|---|---|---|
| 1 | #17 | `feat/personal-workspace-alignment` → `main` | `f563d10` | Founder-accepted prototype closure (`09ddcbbc`); merge auth pending |
| 2 | #18 | `docs/cou-op-align-001` | `6ad2432` | Docs-only; retarget after #17 |
| 3 | #19 | `docs/cou-op-align-002` | `79170c2` | Decision package; retarget after #18 |
| 4 | #20 | `fix/cou-op-align-002-pre-001` | `4382967` | Founder acceptance + merge auth pending |
| 5 | #21 | `feat/cou-op-align-002-p1` | `1998bbc` (functional) + docs commit | C01 & C02 resolved, R2 verified; Founder acceptance + merge auth pending |

## 8. Remaining Gates & Stop Condition
- Founder experience acceptance for PR #20 and PR #21.
- Explicit merge authorisation for PRs #17–#21.
- Explicit infrastructure authorisation to publish USD 0 hosted Founder preview from consolidated `main`.

**STOP at the Technical Lead final Phase 1 integration-candidate review gate.** Do not merge, retarget, deploy, or commence Phase 2.
