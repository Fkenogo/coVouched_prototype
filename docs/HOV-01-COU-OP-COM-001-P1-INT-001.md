# HOV-01 — COU-OP-COM-001-P1-INT-001 (Commercial P1 Integration & Closure)

**Assignment:** `COU-OP-COM-001-P1-INT-001`  
**Delivery stage:** G3 — Experience Prototype  
**Authority:** Founder-approved `D-C01`–`D-C07`, Founder experience acceptance `D-C08`, `COU-OP-COM-001-P1`, `COU-OP-COM-001-P1-CORR-001`  
**Additional expenditure:** **USD 0**  
**Next owner:** coVouched Technical Lead  

---

## 1. START-01 / PRG-01 Receipts

- **Repository:** `https://github.com/Fkenogo/coVouched_prototype.git`
- **Starting `origin/main`:** `5a25c026df9a565fca414b19ee0a0bea226f43de` (PR #28 `c2a15a1` and closure PR #29 `5a25c02` merged)
- **Starting PR #30 head (`feat/cou-op-com-001-p1`):** `25c776351bd5d407806d5c43fb8ce723576cac6f` (`OPEN`, `MERGEABLE`, `CLEAN`)
- **Initial Founder-accepted functional candidate (`D-C08`):** `90a7e91d4722d36026644de5bb40ba17c3438f77`
- **CORR-001 functional candidate:** `364324c4ddf89fe281ccb7efc7c7a4119f5d878f`
- **Previous protected publication pin:** `c2a15a1d523cb478dfd678512fc49b305f3ee7f4`
- **Open GitHub Codex threads on PR #30:** All 5 verified `isResolved: true` (`PRRT_kwDOWZsMKc7K28uX`, `PRRT_kwDOWZsMKc7K28uZ`, `PRRT_kwDOWZsMKc7K28uc`, `PRRT_kwDOWZsMKc7K28uf`, `PRRT_kwDOWZsMKc7K28uj`)
- **Branch protection:** `main` unprotected via GitHub API (HTTP 404); history-preserving `--merge` used per repository convention.
- **Root checkout:** Preserved untouched (`/Volumes/PRODUCTION/Projects/coVouched_prototype`).

---

## 2. Commit & Integration Lineage

| Stage | SHA | Description |
|---|---|---|
| Starting `origin/main` | `5a25c026df9a565fca414b19ee0a0bea226f43de` | Post-Operations closure baseline |
| Founder-accepted P1 (`D-C08`) | `90a7e91d4722d36026644de5bb40ba17c3438f77` | 8-tab Commercial foundation & scaffold |
| CORR-001 functional | `364324c4ddf89fe281ccb7efc7c7a4119f5d878f` | Resolved CORR-01..CORR-06 & 5 Codex threads |
| Starting PR #30 head | `25c776351bd5d407806d5c43fb8ce723576cac6f` | CORR-001 HOV-01 documentation commit |
| **INT-01 final functional & R2-reviewed** | **`66fd55f847dfee348d8db397ec43691508e93b7b`** | Fully settled & excess-payment fail-closed safeguard + test updates |
| **PR #30 merge commit (`origin/main` app SHA)** | **`38d0bbb721bedb23db4ba36e332e5f2e452a6891`** | History-preserving `--merge`; verified ancestor of `5a25c02`, `90a7e91`, `364324c`, `66fd55f` |

---

## 3. INT-01 — Fully Settled & Excess-Payment Safeguard

Changed files in `66fd55f847dfee348d8db397ec43691508e93b7b` (5 files, +115 / -3):

1. `src/domain/operator.ts` (`comPaymentRecord`):
   - Rejects allocation to `paid_demo` (and `outstandingMinor <= 0`) documents alongside `draft` and `void_demo` (`error: 'target'`).
   - Fails closed when `baseCommand.amountMinor > bill.outstandingMinor` (`error: 'price'`), without inventing an excess-payment policy.
   - Leaves canonical state completely unchanged on invalid commands.
   - Preserves canonical customer validation, currency matching, unmatched payment handling, partial payments, safe integer minor units, and separate-approver enforcement.
2. `src/views/operator-commercial/CommercialDetailPanels.tsx` (`PaymentRecordForm.submit`):
   - Adds bilingual EN/FR validation for already-settled bills and excess amounts (`parsed > match.outstandingMinor`) referencing the remaining balance and stating excess-payment allocation is deferred.
3. `src/domain/__tests__/operatorCommercial.test.ts`:
   - Added `INT-01` unit test verifying excess-payment rejection (150,001 > 150,000 BIF), exact final settlement to `paid_demo`, rejection on `paid_demo`, rejection on `draft`, and exact state immutability (`assert.deepEqual`).
4. `scripts/verify-operator-commercial.mjs`:
   - Added `INT-01` browser assertion verifying `300001` against `BILL-001` (300,000 BIF outstanding) fails closed in the UI with the actionable error message.
5. `scripts/verify-operator-p1.mjs`:
   - Updated the deferred-area check from `Commercial` to `Administration`, aligning with `D-C01` and `operatorP1.test.ts:71-75` without weakening the assertion.

---

## 4. Fresh Verification Results (`66fd55f` / `38d0bbb`)

### Static, Build, Domain & Safeguard Suites
- `tsc --noEmit` (`npm run lint`): **PASS** (0 errors)
- `vite build` (`npm run build`): **PASS** (`assets/index-ChXhSAVc.js`, 23 precache entries)
- Domain test suite (`node --import tsx --test src/domain/__tests__/*.test.ts`): **650 / 650 PASS**
- Publication safeguards (`bash scripts/test-publish-preview.sh`): **31 / 31 PASS** (re-run after pin advance to `38d0bbb`)

### Complete 17-Suite Browser Regression Matrix (Local `http://127.0.0.1:4250`)

**Operator Console suites (6/6 PASS — 243/243 checks):**
- `verify-operator-commercial.mjs`: **27 / 27 PASS**
- `verify-operator-ops.mjs`: **37 / 37 PASS**
- `verify-operator-trust.mjs`: **57 / 57 PASS**
- `verify-operator-p1.mjs`: **42 / 42 PASS**
- `verify-operator-p2.mjs`: **41 / 41 PASS**
- `verify-operator-p3.mjs`: **39 / 39 PASS**

**Customer workspace suites (11/11 PASS — 885/885 checks):**
- `verify-academic.mjs`: **68 / 68 PASS**
- `verify-bidder.mjs`: **91 / 91 PASS**
- `verify-bidder-corr.mjs`: **57 / 57 PASS**
- `verify-buyer.mjs`: **76 / 76 PASS**
- `verify-employer.mjs`: **97 / 97 PASS**
- `verify-opportunities.mjs`: **69 / 69 PASS**
- `verify-opportunities-structured.mjs`: **185 / 185 PASS**
- `verify-org-identity.mjs`: **19 / 19 PASS**
- `verify-personal.mjs`: **100 / 100 PASS**
- `verify-recruitment.mjs`: **76 / 76 PASS**
- `verify-recruitment-corr.mjs`: **47 / 47 PASS**

**Total local browser checks:** **1,128 / 1,128 PASS** (0 failures, 0 unexpected console/page errors).

### Hosted Verification (`https://covouched-prototype-preview.pages.dev`)
- `verify-operator-commercial.mjs`: **27 / 27 PASS** (0 console/page errors)
- `verify-operator-ops.mjs`: **37 / 37 PASS** (0 console/page errors; passed on retry after one transient `networkidle` timeout)

---

## 5. Independent R2 Review Disposition

- **Reviewer:** Fresh-context independent `research` subagent (`d09ad0ed-af15-4be9-b169-4c92b583c450`)
- **Reviewed SHA:** `66fd55f847dfee348d8db397ec43691508e93b7b`
- **Verdict:** **`PASS WITH NON-BLOCKING FINDINGS`**
- **Blocking:** None.
- **Material:** None.
- **Non-blocking (deferred):**
  1. `CommercialDetailPanels.tsx:407-416` — `match.status === 'paid_demo' || match.outstandingMinor <= 0` branch is defense-in-depth (currently unreachable because `openBillsForOrg` filters to open bills).
  2. `operator.ts:544-546` & `operatorCommercial.ts:775-777` — two separate *pending* payments recorded against the same open bill before either is confirmed can each individually satisfy `amountMinor <= outstandingMinor` (since `outstandingMinor` derives strictly from `confirmed_demo` allocations per `CORR-04`). Deferred pending explicit allocation-reservation / excess-payment policy approval.

---

## 6. Stable Prototype Publication & Recovery Deployments

- **Cloudflare Pages project:** `covouched-prototype-preview` (free tier, account `eab63490062c69841585cbf6ee376d84`)
- **Stable URL:** `https://covouched-prototype-preview.pages.dev`
- **Immutable consolidated URL (`38d0bbb`):** `https://86258ee7.covouched-prototype-preview.pages.dev`
- **Build provenance note:** `bun` is not installed on `PATH` on this workstation; consistent with `PREVIEW-001`, the clean detached worktree at `38d0bbb721bedb23db4ba36e332e5f2e452a6891` reused the existing lockfile-consistent `node_modules` and deployed via existing `wrangler 4.166.0` (USD 0).
- **Asset SHA-256 digests (exact match across clean local build, stable URL, and immutable `86258ee7`):**
  - `assets/index-ChXhSAVc.js`: `17c3f42c7704e4ff9ffce8bd77a7b8485b0068e33eaa4f4fffbc2094d8ea7074`
  - `assets/index-DE5Js3cU.css`: `7a612f1eadaef9c9befd980deca2dd7957c029c61279fbc35f513fb64da59084`
  - `index.html`: `241084ae952ca0eebdcbad7f51566934040ffc9416f944d32aa007f5366acdfe`
  - `sw.js`: `a6cf321ca570b6a35c014704b0b5d820f840215f2707d5f8ff721f45abd1c28f`
- **Verified headers:** `HTTP/2 200`, `x-robots-tag: noindex, nofollow, noarchive`, `x-content-type-options: nosniff`, `referrer-policy: no-referrer`, `cache-control: public, max-age=0, must-revalidate` (including `/sw.js`).
- **Preserved recovery deployments (all verified HTTP `200`):**
  - Corrected Commercial candidate (`364324c`): `https://b8e88d79.covouched-prototype-preview.pages.dev`
  - Initial Founder-accepted Commercial candidate (`90a7e91`): `https://a3422ed1.covouched-prototype-preview.pages.dev`
  - Operations recovery candidate (`c2a15a1`): `https://64ed50f3.covouched-prototype-preview.pages.dev`

---

## 7. Publication-Control Reconciliation (Separate Closure PR)

- `scripts/publish-preview.sh` `PROTECTED_CANDIDATE_SHA` advanced from `c2a15a1d523cb478dfd678512fc49b305f3ee7f4` to `38d0bbb721bedb23db4ba36e332e5f2e452a6891` (the protected application SHA remains distinct from the closure documentation merge SHA).
- `scripts/test-publish-preview.sh` `EXPECTED_PIN` advanced to `38d0bbb721bedb23db4ba36e332e5f2e452a6891`.
- Safeguard suite re-executed after pin update: **31 / 31 PASS**.

---

## 8. Deferred Policies & Remaining Non-Blocking Notes

- Actual commercial pricing, chargeable events, tax invoicing, payment policies, and entitlement activation rules (reserved under `D-C06`).
- Excess-payment / overpayment allocation and credit-balance policy (currently fails closed at domain and UI boundaries).
- Pending-payment stacking reservation rule (two unconfirmed payments against the same open bill).
- Commercial P2 remains a **pending experience increment** requiring separate authorisation.
- Administration and Overview redesign remain out of scope.

---

## 9. Final Lifecycle Status & Expenditure

| State | Status |
|---|---|
| Implemented | **COMPLETE** (`66fd55f`) |
| Tested | **PASS** (650/650 domain, 31/31 safeguards, 1,128/1,128 local browser, 64/64 hosted Operator suites) |
| Independently reviewed (R2) | **PASS WITH NON-BLOCKING FINDINGS** (`66fd55f`, 0 blocking, 0 material) |
| Founder-accepted (G3 experience) | **ACCEPTED (`D-C08`)** tied to `90a7e91` |
| Merged (`main`) | **MERGED** — PR #30 at `38d0bbb721bedb23db4ba36e332e5f2e452a6891` |
| Deployed (stable preview) | **LIVE** — `https://covouched-prototype-preview.pages.dev` & `https://86258ee7.covouched-prototype-preview.pages.dev` |
| Publication controls reconciled | **CLOSED via separate closure PR** (distinct from app SHA `38d0bbb`) |
| Commercial P2 / production monetisation | **NOT STARTED** |

**Additional expenditure:** **USD 0** (no new dependencies, paid services, or infrastructure).

**STOP at the Technical Lead Commercial P1 closure gate.** Do not begin Commercial P2 or Administration without further authority.
