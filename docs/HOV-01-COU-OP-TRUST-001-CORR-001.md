# HOV-01-COU-OP-TRUST-001-CORR-001
## Audit/Case-Note Separation, Trust Tab Return Position, and Claims Boundary Clarification

**Date:** 31 December 2026  
**Authority:** `COU-OP-TRUST-001` Founder alignment (31 December 2026) & `COU-OP-TRUST-001-CORR-001`  
**Stage:** G3 — Experience Prototype  
**Review level:** Independent targeted R2 (`PASS WITH NON-BLOCKING FINDINGS`, 0 blocking)  
**Additional expenditure:** **USD 0**  
**Stop gate:** Technical Lead engineering review & Founder experience acceptance gate (**DO NOT MERGE PR #26**)

---

## 1. Status Separation

| State | Status | Reference |
|---|---|---|
| Implemented | **Yes** | `2f06df8ab645fd5a6e164e3c4388db5c3612b00a` |
| Tested (local) | **Yes** | `tsc` PASS, `vite build` PASS, **628/628** domain, **31/31** safeguards, **1,061/1,061** browser matrix (15 suites: 1,007 existing + 54 Trust) |
| Independently reviewed (R2) | **Yes** | `PASS WITH NON-BLOCKING FINDINGS` (0 blocking) on `2f06df8ab645fd5a6e164e3c4388db5c3612b00a` |
| Deployed to immutable candidate preview | **Yes** | https://99734fad.covouched-prototype-preview.pages.dev (`99734fad-9459-4176-be0f-8a033a329ff4`) |
| Verified (hosted) | **Yes** | **54/54** hosted `verify-operator-trust.mjs` + SHA-256 bit-for-bit match + security/SW headers |
| Founder-accepted | **No** | Awaiting Founder walkthrough on immutable candidate preview |
| Merged to `main` | **No** | [PR #26](https://github.com/Fkenogo/coVouched_prototype/pull/26) OPEN |
| Deployed to stable `main` preview | **No** | Preserved untouched at `assets/index-DAKar7hU.js` (`9f118b8e-e25a-40d6-ba51-523ff07868ab`, `017b1da`) |

---

## 2. START-01 Receipt

| Item | Value |
|---|---|
| Repository | `https://github.com/Fkenogo/coVouched_prototype.git` |
| Existing PR | [PR #26](https://github.com/Fkenogo/coVouched_prototype/pull/26) (`OPEN`, `feat/cou-op-trust-001` → `main`, `MERGEABLE`, `CLEAN`) |
| `origin/main` | `e63cd00eb42314a28e63fe8dd5a659726f7e609d` |
| Starting PR #26 HEAD | `3055c0191f9436a07ae21a6a98626ed5e90d0ace` |
| Prior R2-reviewed functional SHA | `4f9eb910a28a4bb52965c227a625f7f02b138cec` (ancestor of PR #26 HEAD; delta to `3055c01` docs-only) |
| Corrected functional candidate SHA | `2f06df8ab645fd5a6e164e3c4388db5c3612b00a` |
| Prior immutable candidate preview | https://c80cf73a.covouched-prototype-preview.pages.dev (`c80cf73a-8635-44ed-83e4-6eba2e4e31da`, preserved) |
| Stable accepted `main` preview | https://covouched-prototype-preview.pages.dev (`9f118b8e-e25a-40d6-ba51-523ff07868ab`, `assets/index-DAKar7hU.js`, preserved untouched) |

---

## 3. Corrections Implemented (`CORR-01`–`CORR-04`)

| ID | Summary | Files Changed |
|---|---|---|
| `CORR-01` | **Audit and case-note separation:** Split `TrustRecordDetail.tsx` support-case actions into two distinct fields: internal note/resolution textarea (`trust-case-note`, used only by `caseNote` / `caseResolve` with static generic audit reasons) and dedicated **Escalation reason** input (`trust-escalation-reason`, required to enable **Escalate**). Private case notes are never copied into `audit.reason` or exposed to unauthorised readers. | `src/views/operator-trust/TrustRecordDetail.tsx`, `src/domain/__tests__/operatorTrust.test.ts`, `scripts/verify-operator-trust.mjs` |
| `CORR-02` | **Trust tab return position:** Evaluated `tabKept` and `refKept` independently in `OperatorConsoleView.tsx` when returning to `area === 'trust'`. When a linked record closes or disappears elsewhere (e.g. representative authority restored), only `trustRef` is dropped and the operator remains on the selected Trust tab (`Claims & authority`). If the tab itself is no longer accessible, falls back safely to the first permitted tab. | `src/views/OperatorConsoleView.tsx`, `scripts/verify-operator-trust.mjs` |
| `CORR-03` | **Claims access and data boundaries:** Retained read-only **Claims & authority** access for Commercial operators via existing `organisations.view` (metadata only; zero support case notes, private evidence, investigation contents, or decision/enforcement actions). Formally recorded as **D-T04** in `docs/COU-OP-TRUST-001-DECISIONS.md` as a prototype permission reuse decision with finer Trust permissions deferred to production engineering. Verified via `TRUST-CORR-03` and `TRUST-45`. | `docs/COU-OP-TRUST-001-DECISIONS.md`, `src/domain/__tests__/operatorTrust.test.ts`, `scripts/verify-operator-trust.mjs` |
| `CORR-04` | **Fixture and regression consistency:** Preserved synthetic `org-tanganyika` (`under_review`) alongside all 10 existing organisations (`seed.organisations.length === 11`, partner workspaces `org-northfield` and `org-riftvalley` unchanged). Reconciled via `TRUST-CORR-04` and full 15-suite browser matrix. | `src/domain/__tests__/operatorTrust.test.ts` |

---

## 4. Independent Targeted R2 Review

- **Reviewer:** Fresh-context `research` subagent (`b7a5d2bf-1f25-46da-b761-937687bcdf30`)
- **Exact reviewed SHA:** `2f06df8ab645fd5a6e164e3c4388db5c3612b00a` (parent `3055c0191f9436a07ae21a6a98626ed5e90d0ace`)
- **Verdict:** **`PASS WITH NON-BLOCKING FINDINGS`** (0 blocking findings)
- **Non-blocking observations:**
  1. `src/views/operator-trust/TrustRecordDetail.tsx:104-110`: `run()` clears both `reason` and `escalationReason` on any successful command (so an unsaved internal note draft is cleared if the operator clicks **Escalate**; no privacy/audit leak).
  2. `src/views/OperatorConsoleView.tsx:202-203`: safe for all current callers (`onSelect` always passes both `trustTab` and `trustRef`); future callers changing tab without specifying `trustRef` should pass `trustRef: undefined`.
  3. `src/domain/__tests__/operatorTrust.test.ts:259`: `TRUST-CORR-04` checks legacy `isPartnerWorkspace` flag rather than canonical `hasPartnerRelationship(o)` (both match the same two seeded organisations).

---

## 5. Fresh Verification Results

| Gate | Baseline (`4f9eb91`) | Corrected (`2f06df8`) | Hosted (`99734fad`) |
|---|---|---|---|
| Type check (`tsc --noEmit`) | PASS | **PASS** | PASS (clean detached build) |
| Production build (`vite build`) | PASS | **PASS** (`assets/index-CIc4UCjT.js`) | **PASS** |
| Domain unit suite | 625 / 625 | **628 / 628** (+3: `CORR-01`, `03`, `04`) | **628 / 628** (clean detached worktree) |
| Publication safeguard suite | 31 / 31 | **31 / 31** | — |
| Existing 14 browser suites | 1,007 / 1,007 | **1,007 / 1,007** (0 failures) | — |
| Trust & Safety browser suite | 51 / 51 | **54 / 54** (+3: `TRUST-43`–`45`) | **54 / 54** (0 console/page errors) |

Per-suite local breakdown (`1,061 / 1,061 PASS`):
- `verify-operator-trust.mjs`: 54/54
- `verify-operator-p1.mjs`: 42/42
- `verify-operator-p2.mjs`: 41/41
- `verify-operator-p3.mjs`: 39/39
- `verify-org-identity.mjs`: 19/19
- `verify-personal.mjs`: 100/100
- `verify-opportunities.mjs`: 69/69
- `verify-opportunities-structured.mjs`: 185/185
- `verify-buyer.mjs`: 76/76
- `verify-bidder.mjs`: 91/91
- `verify-bidder-corr.mjs`: 57/57
- `verify-recruitment.mjs`: 76/76
- `verify-recruitment-corr.mjs`: 47/47
- `verify-employer.mjs`: 97/97
- `verify-academic.mjs`: 68/68

---

## 6. Immutable Candidate Preview & Build Identity

| Field | Value |
|---|---|
| Immutable candidate URL | https://99734fad.covouched-prototype-preview.pages.dev |
| Deployment UUID | `99734fad-9459-4176-be0f-8a033a329ff4` (Preview, branch `feat/cou-op-trust-001`) |
| Branch alias (moves with later deploys) | https://feat-cou-op-trust-001.covouched-prototype-preview.pages.dev |
| Exact source SHA | `2f06df8ab645fd5a6e164e3c4388db5c3612b00a` |
| Served JS bundle | `assets/index-CIc4UCjT.js` |
| Served JS SHA-256 (bit-for-bit match) | `33a029f82ebc070700cc966e8b58167888ad0126c005494f78f9fa0d12eb6e8c` |
| `dist/index.html` SHA-256 | `f53694abad16ad9c56fede7353f74dc38c18bc36301afad023cab199a550422f` |
| `dist/assets/index-BxXiipVn.css` SHA-256 | `52dd4c0d67e69ef4ba95a99ebe015e7cd33c8fe9578e2080caad18177df8e634` |
| Headers (`/`, `/sw.js`) | `HTTP/2 200`, `x-robots-tag: noindex, nofollow, noarchive`, `x-content-type-options: nosniff`, `referrer-policy: no-referrer`, `cache-control: public, max-age=0, must-revalidate` |
| `robots.txt` | `User-agent: *` / `Disallow: /` |
| Prior immutable candidate (preserved) | https://c80cf73a.covouched-prototype-preview.pages.dev (`c80cf73a-8635-44ed-83e4-6eba2e4e31da`, `4f9eb91`) |
| Stable accepted `main` preview (untouched) | https://covouched-prototype-preview.pages.dev (`9f118b8e-e25a-40d6-ba51-523ff07868ab`, `assets/index-DAKar7hU.js`) |

---

## 7. Remaining Limitations & Deferred Production Requirements

- Unsaved internal note draft is cleared on successful escalation (NB-1, no privacy risk).
- Commercial read-only Claims access reuses `organisations.view`; finer Trust & Safety permissions remain deferred to production engineering.
- Persistent case management, immutable server-side audit engine, verification/enforcement/appeals engines, controlled evidence access, production auth, and DB migrations remain out of scope for G3.
- Free-text notes/history are not translated; native French copy review remains pending.

---

## 8. Founder Walkthrough Reference & Stop Gate

Follow the walkthrough steps in [HOV-01-COU-OP-TRUST-001.md](HOV-01-COU-OP-TRUST-001.md) against the **new** immutable candidate URL https://99734fad.covouched-prototype-preview.pages.dev, additionally confirming:
- On `SUP-002`, typing a private note in **Internal note or resolution** keeps **Escalate** disabled until a separate **Escalation reason** is entered, and escalating does not copy the internal note to the audit trail.
- After opening `AUT-HORIZON-MARIAM` on **Claims & authority**, restoring authority in Claim controls, and returning to **Trust & Safety**, you remain on **Claims & authority** (not **Verification activity**).
- Under **Commercial** persona, **Claims & authority** is strictly read-only with no decision or case action controls.

**Expenditure:** **USD 0**.  
**Stop condition:** Stopped at the Technical Lead engineering review and Founder experience acceptance gate. PR #26 is **NOT** merged and the stable preview has **NOT** been replaced.
