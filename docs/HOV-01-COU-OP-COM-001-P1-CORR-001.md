# HOV-01-COU-OP-COM-001-P1-CORR-001 — Commercial P1 Review Corrections

**Assignment:** `COU-OP-COM-001-P1-CORR-001`  
**Stage:** G3 — Experience Prototype  
**Date:** 31 December 2026  
**Authority:** Founder experience acceptance recorded as **`D-C08`** in `docs/COU-OP-COM-001-DECISIONS.md`  
**Independent R2 review:** **`PASS WITH NON-BLOCKING FINDINGS`** (0 blocking, 0 material)  
**Additional expenditure:** **USD 0**  
**Status:** Stopped at the **Technical Lead integration review gate**. PR #30 is open and **NOT merged**.

---

## 1. START-01 / PRG-01 & identities

- **Repository:** `https://github.com/Fkenogo/coVouched_prototype.git`
- **PR:** https://github.com/Fkenogo/coVouched_prototype/pull/30 (OPEN, NOT merged)
- **Branch:** `feat/cou-op-com-001-p1`
- **`origin/main` (unchanged):** `5a25c026df9a565fca414b19ee0a0bea226f43de`
- **Protected stable pin (`PROTECTED_CANDIDATE_SHA` / `EXPECTED_PIN`):** `c2a15a1d523cb478dfd678512fc49b305f3ee7f4` (unchanged)
- **Starting PR head:** `76e958af18c72726add28b53bd9d2192594c2c82`
- **Previous R2-reviewed functional candidate:** `90a7e91d4722d36026644de5bb40ba17c3438f77`
- **Corrected R2-reviewed functional candidate:** **`364324c4ddf89fe281ccb7efc7c7a4119f5d878f`**
- **Previous immutable candidate (preserved):** `https://a3422ed1.covouched-prototype-preview.pages.dev`
- **New immutable candidate preview:** **`https://b8e88d79.covouched-prototype-preview.pages.dev`** (branch alias: `https://feat-cou-op-com-001-p1.covouched-prototype-preview.pages.dev`)
- **Accepted stable preview (unchanged):** `https://covouched-prototype-preview.pages.dev` (`assets/index-CfQai-Rv.js`)

---

## 2. Recorded Founder acceptance (`D-C08`)

Recorded verbatim in `docs/COU-OP-COM-001-DECISIONS.md` (tied to `90a7e91d4722d36026644de5bb40ba17c3438f77` and `https://a3422ed1.covouched-prototype-preview.pages.dev`):

> I have previewed and the scaffolding for commercial is in place and and right direction
>
> this is acceptabled for prototype experience

Scope: G3 experience prototype only — does not authorise production pricing, real billing/invoicing, payment providers, production migrations, live customer entitlement activation, or merging PR #30.

---

## 3. Correction matrix & GitHub thread status

| Ref | Thread ID | Fix (`364324c`) | Thread status |
|---|---|---|---|
| **CORR-01** | `PRRT_kwDOWZsMKc7K28uZ` | Added `parseStrictPositiveInteger` and `parseStrictNonZeroInteger` rejecting decimals, trailing characters, negatives, zero, and unsafe ints in payment and consumption adjustment forms. | **REPLIED & RESOLVED** |
| **CORR-02** | `PRRT_kwDOWZsMKc7K28uf` (+ R2 #1/#5) | Removed `.slice(0, 6)` so all canonical organisations appear with a safe initial `orgId`; added optional matching open-bill dropdown cleared on customer change; added command-level customer/bill/currency validation in `comPaymentRecord`. | **REPLIED & RESOLVED** |
| **CORR-03** | `PRRT_kwDOWZsMKc7K28uX` | Moved explicit `key={...}` props onto `<PaymentDetailPanel>` and `<DestinationToggleConfirm>` invocations in `OperatorCommercialWorkspace.tsx`, incrementing `attempt` on switch/cancel/confirm. | **REPLIED & RESOLVED** |
| **CORR-04** | `PRRT_kwDOWZsMKc7K28uc` (+ R2 #3) | `projectBillingDocuments` derives `status` (`issued_demo`, `partially_paid_demo`, `paid_demo`) strictly from confirmed allocations while preserving `draft` and `void_demo`. | **REPLIED & RESOLVED** |
| **CORR-05** | `PRRT_kwDOWZsMKc7K28uj` (+ R2 #4) | Mapped `assisted` → `svc-assisted-verification` so canonical `COM-002` keeps its true service identity; clarified Partner 360 passes canonical request ID (`ext.commercialRequests`). | **REPLIED & RESOLVED** |
| **CORR-06** | HOV-01 R2 #2 | Added `CommercialDemoState.destinationHistory` preserving every enable/disable transition per destination while keeping `ops.audit` and historical billing snapshots intact. | **VERIFIED** |

---

## 4. Verification & build identities (`364324c`)

- **`dist/assets/index-BqzRnXo3.js`:** `53903990a302d6437a0a30d1b1a81d49ac34bb20d4e9cc9312033c422c30cde6`
- **`dist/assets/index-DE5Js3cU.css`:** `7a612f1eadaef9c9befd980deca2dd7957c029c61279fbc35f513fb64da59084`
- **`dist/index.html`:** `0ab66fd6bfdab5b0fe8d70c880888b101babf6ba290a952413f567ddbc8feca9`

| Check | Result |
|---|---|
| `tsc --noEmit` | **PASS** (0 errors) |
| `vite build` | **PASS** (`dist/assets/index-BqzRnXo3.js`, 23 PWA precache entries) |
| Domain test suite (`src/domain/__tests__/*.test.ts`) | **649/649 PASS** (+5 new tests for CORR-01–CORR-06) |
| Publication safeguards (`scripts/test-publish-preview.sh`) | **31/31 PASS** |
| Commercial browser suite (local) | **26/26 PASS** (all CORR checks green) |
| Commercial browser suite (hosted `b8e88d79`) | **26/26 PASS** (exact JS SHA-256 match; 0 console/page errors) |
| Operations regression (local) | **37/37 PASS** |
| Trust & Safety regression (local) | **57/57 PASS** |
| Independent R2 review (`364324c`) | **`PASS WITH NON-BLOCKING FINDINGS`** (0 blocking, 0 material) |

---

## 5. Non-blocking R2 observations (deferred)

1. Shared `attempt` counter between `<PaymentDetailPanel>` and `<DestinationToggleConfirm>` (different tabs; harmless).
2. Command-level `comPaymentRecord` rejects `draft`/`void_demo`; optionally disallow allocating to already-settled `paid_demo` bills in a future hardening pass.

---

## 6. Lifecycle states & stop condition

| State | Status |
|---|---|
| Implemented | **DONE** (`364324c`) |
| Tested (local) | **DONE** |
| Independently reviewed (R2) | **PASS** (`PASS WITH NON-BLOCKING FINDINGS`, 0 blocking/material) |
| GitHub Codex threads | **5/5 REPLIED & RESOLVED** |
| Founder-accepted (initial P1) | **DONE** (`D-C08`, tied to `90a7e91`) |
| Immutable candidate preview | **LIVE** (`https://b8e88d79.covouched-prototype-preview.pages.dev`) |
| Merged into `main` | **NO** |
| Deployed to stable preview | **NO** (pin unchanged at `c2a15a1`) |

**Additional expenditure:** **USD 0**.  
**Stop condition:** Stopped at the **Technical Lead integration review gate**. Do not merge PR #30 or advance the protected pin without further authority.
