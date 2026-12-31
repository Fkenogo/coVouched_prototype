# HOV-01-COU-OP-COM-001-P1 — Commercial Foundation & Experience Scaffold

**Assignment:** `COU-OP-COM-001-P1`  
**Stage:** G3 — Experience Prototype  
**Date:** 31 December 2026  
**Authority:** Founder-approved Commercial decisions `D-C01`–`D-C07` (“Recommendations approved.”)  
**Independent R2 review:** **`PASS WITH NON-BLOCKING FINDINGS`** (0 blocking, 0 material)  
**Additional expenditure:** **USD 0**  
**Status:** Stopped at the **Technical Lead review and Founder experience acceptance gate**. PR #30 is open and **NOT merged**.

---

## 1. START-01 / PRG-01 receipts

- **Repository:** `https://github.com/Fkenogo/coVouched_prototype.git`
- **Starting `origin/main`:** `5a25c026df9a565fca414b19ee0a0bea226f43de` (PR #28 `c2a15a1` & PR #29 `5a25c02` merged)
- **Open PRs at start:** none
- **Assignment branch:** `feat/cou-op-com-001-p1`
- **Isolated worktree:** `/Volumes/PRODUCTION/Projects/coVouched_prototype/.claude/worktrees/op-com-001-p1` (root checkout preserved untouched)
- **Protected candidate pin (`PROTECTED_CANDIDATE_SHA` / `EXPECTED_PIN`):** `c2a15a1d523cb478dfd678512fc49b305f3ee7f4` (unchanged)
- **Klockit reference repo (read-only):** `https://github.com/Fkenogo/klockit` PR #283 merge revision `2677b4cfda11441ad64ef36d00793e51254adf28`
- **START-01 receipt:** `docs/START-01-COU-OP-COM-001-P1.md`
- **Founder decisions:** `docs/COU-OP-COM-001-DECISIONS.md`
- **Klockit reuse matrix:** `docs/KLOCKIT-REUSE-MATRIX-COU-OP-COM-001-P1.md`

---

## 2. Commit & PR identities

- **Starting commit SHA:** `5a25c026df9a565fca414b19ee0a0bea226f43de`
- **Functional & R2-reviewed candidate SHA:** `90a7e91d4722d36026644de5bb40ba17c3438f77`
- **PR link:** https://github.com/Fkenogo/coVouched_prototype/pull/30 (OPEN, NOT merged)
- **Immutable candidate preview:** `https://a3422ed1.covouched-prototype-preview.pages.dev` (branch alias: `https://feat-cou-op-com-001-p1.covouched-prototype-preview.pages.dev`; stable preview `https://covouched-prototype-preview.pages.dev` and pin `c2a15a1` preserved untouched).

---

## 3. Build artifact hashes (`90a7e91d4722d36026644de5bb40ba17c3438f77`)

- `dist/assets/index-DkGbxLQw.js`: `d022423c0bdcef39e9253012fa4cdbfb303d5f41a3818df30afef2d102ea3fa9`
- `dist/assets/index-DE5Js3cU.css`: `7a612f1eadaef9c9befd980deca2dd7957c029c61279fbc35f513fb64da59084`
- `dist/index.html`: `45806693a37a3e001f06aef518ca87b20a16d1cc81751b7f8170d28ca3c9b510`

---

## 4. Lifecycle state matrix (strictly separate)

| State | Status | Evidence |
|---|---|---|
| Implemented | **DONE** | `90a7e91d4722d36026644de5bb40ba17c3438f77` (8-tab Commercial workspace, 17-concept domain model, Org/Partner 360 links) |
| Tested (local) | **DONE** | `tsc --noEmit` PASS; `vite build` PASS; domain **644/644**; safeguards **31/31**; Commercial **20/20**; Ops **37/37**; Trust **57/57**; P2 **41/41** |
| Independently reviewed (R2) | **PASS WITH NON-BLOCKING FINDINGS** | Fresh-context read-only review (`19bc5ccd-b1af-4dcc-ada0-c72182e08787`): 0 blocking, 0 material, 5 non-blocking |
| PR opened | **OPEN** | https://github.com/Fkenogo/coVouched_prototype/pull/30 |
| Immutable candidate preview | **LIVE** | `https://a3422ed1.covouched-prototype-preview.pages.dev` (branch `feat/cou-op-com-001-p1`, JS SHA-256 exact match) |
| Founder-accepted | **NOT YET** | Stopped at Founder experience acceptance gate |
| Merged into `main` | **NO** | Not authorised in P1 |
| Deployed to stable preview | **NO** | Protected pin remains `c2a15a1d523cb478dfd678512fc49b305f3ee7f4` |

---

## 5. Commercial architecture & capability matrix

| Tab | Functional (synthetic demo) | Simulated / scaffold | Deferred beyond P1 |
|---|---|---|---|
| Summary | Per-currency KPIs (`BIF`/`USD`), clickable cards, bounded deduplicated Needs Attention, recent audit trail | All figures synthetic | Live telemetry & finance warehouse |
| Catalogue & pricing | 5 service definitions, free core (`D-C06`), unpriced service, v1 historical vs v2 illustrative rates, packages, detail drawer | Illustrative pricing only | Pricing approval engine, live catalogue CRUD |
| Commercial requests | Unified register (`COM-001`, `COM-002` canonical + `DEMO-COM-003`/`004`), proposals, decisions, Org/Partner 360 links | Proposal preparation scaffold | Automated proposal versioning & e-signature |
| Entitlements | Multiple concurrent entitlements per customer (`org-glpa`, `org-northfield`), prepaid consumed/remaining units, validity & lifecycle history | No live customer access mutation | Production entitlement enforcement engine |
| Consumption | Usage ledger separating ordinary activity vs illustrative chargeable, exception flag, traceable adjustments preserving original event | Manual adjustment command (`comConsumptionAdjust`) | Connecting live Work Passport / evaluation / recruitment events |
| Billing | Multi-line billing docs, currency filter, historical v1 pricing & destination snapshot immutability, preview & payment links | Illustrative preview (not tax invoice) | Real invoicing, tax rules, PDF generation |
| Payments | Register, Receipts sub-view, manual transfer recording scaffold (`comPaymentRecord`), unmatched transfer (`PAY-003`), separate-approver enforcement (`comPaymentConfirm`), simulated receipt | No real funds or gateway | Payment provider integration, bank reconciliation |
| Payment destinations | Country/currency/method display, EN/FR instructions, `DEMO — DO NOT PAY`, historical versions, keyed toggle (`comDestinationToggle`) | Fictional accounts only | Full destination CRUD / versioning workflow |

---

## 6. Independent R2 disposition (`90a7e91`)

- **Blocking findings:** 0
- **Material findings:** 0
- **Non-blocking findings (proposed for P2 / follow-up):**
  1. `src/domain/operator.ts` (`comPaymentRecord`): validate optional `billingDocumentId` exists, belongs to customer, and matches currency.
  2. `src/domain/operator.ts` (`comDestinationToggle`): store session toggle history as an array rather than overwriting the latest override key (audit trail already preserves all toggles).
  3. `src/domain/operatorCommercial.ts` (`projectBillingDocuments`): derive displayed document status from confirmed allocations (`partially_paid_demo` / `paid_demo`).
  4. `src/views/operator-p1/OperatorP1Partner360.tsx`: pass request ID (`req.id`) rather than proposal ID when deep-linking to Commercial requests.
  5. `src/views/operator-commercial/CommercialDetailPanels.tsx`: remove `.slice(0, 6)` on the customer `<select>` in `ManualPaymentRecordForm`.

---

## 7. Screenshots (`docs/screenshots/cou-op-com-001-p1/`)

- `01-summary-en.png` — Summary (EN desktop)
- `02-catalogue.png` — Catalogue & pricing
- `03-requests.png` — Commercial requests
- `04-entitlements.png` — Entitlements
- `05-consumption.png` — Consumption
- `06-billing.png` — Billing
- `07-payments.png` — Payments
- `08-destinations.png` — Payment destinations
- `09-summary-fr.png` — Summary (FR desktop)
- `10-summary-mobile-390.png` — Summary (390px mobile, zero horizontal overflow)

---

## 8. Expenditure & stop condition

- **Additional expenditure:** **USD 0** (zero new dependencies; reused existing local toolchain and Playwright binary).
- **Recommended next increment:** Collect Founder experience acceptance on `https://a3422ed1.covouched-prototype-preview.pages.dev` and address the 5 non-blocking R2 polish items in a follow-up PR / P2 increment.
- **Stop condition:** Stopped at **Technical Lead review and Founder experience acceptance gate**. Do not merge PR #30 or advance the protected pin without further authority.
