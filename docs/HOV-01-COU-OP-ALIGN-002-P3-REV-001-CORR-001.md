# HOV-01-COU-OP-ALIGN-002-P3-REV-001-CORR-001
## Functional Individuals Directory and Needs Attention Experience

**Date:** 30 December 2026  
**Authority:** Founder experience review feedback — 30 December 2026  
**Stage:** G3 — Experience Prototype  
**Review level:** Independent R2 (`PASS WITH NON-BLOCKING FINDINGS`, 0 blocking)  
**Additional expenditure:** **USD 0**  
**Stop gate:** Technical Lead engineering review & Founder experience acceptance gate (**DO NOT MERGE**)

---

## 1. Status Separation

| State | Status | Reference |
|---|---|---|
| Implemented | **Yes** | `23f2566abf709c9d73d6892a1c34345bb80296c6` |
| Tested (local) | **Yes** | `tsc` PASS, `vite build` PASS, `609/609` domain tests, `31/31` safeguards, **1,004/1,004** browser matrix (14 suites) |
| Verified (hosted) | **Yes** | `36/36` `verify-operator-p3.mjs` live on `https://dd774feb.covouched-prototype-preview.pages.dev` (JS SHA-256 bit-for-bit match) |
| Independently reviewed (R2) | **Yes** | `PASS WITH NON-BLOCKING FINDINGS` (0 blocking) on `23f2566abf709c9d73d6892a1c34345bb80296c6` |
| Founder-accepted | **No** | Awaiting Founder walkthrough on immutable candidate preview |
| Merged to `main` | **No** | [PR #24](https://github.com/Fkenogo/coVouched_prototype/pull/24) OPEN |
| Deployed to stable `main` preview | **No** | Preserved untouched at P2 (`assets/index-BelG3XXV.js`, `7979b873-59f8-43bb-bf1a-7848ebb3222a`) |
| Deployed to immutable candidate preview | **Yes** | `https://dd774feb.covouched-prototype-preview.pages.dev` |

---

## 2. START-01 Receipt

| Item | Value |
|---|---|
| Repository | `https://github.com/Fkenogo/coVouched_prototype.git` |
| Existing PR | [PR #24](https://github.com/Fkenogo/coVouched_prototype/pull/24) (`OPEN`, `feat/cou-op-align-002-p3-individuals` → `main`) |
| Starting HEAD | `36fe0624cc2d113ffa8ee4199642a1c2ef7d1c95` (matched `origin/feat/cou-op-align-002-p3-individuals`) |
| Prior R2 candidate | `91fbb7b15045b386d58efe09a60566f940d7172a` |
| Remote `origin/main` | `0baa1afabfbfacc69521755871f223a72a736ea6` (accepted P2 merge) |
| Corrected functional candidate SHA | `23f2566abf709c9d73d6892a1c34345bb80296c6` |
| Prior immutable P3 preview | `https://0e5f22a6.covouched-prototype-preview.pages.dev` (`assets/index-CYln_rfa.js`) |
| Stable accepted P2 preview | `https://covouched-prototype-preview.pages.dev` (`assets/index-BelG3XXV.js`, preserved untouched) |
| Recovery deployment (`506a019`) | `8cf8e861-0394-4302-80e3-41cbf968d9b7` |

---

## 3. Search Defect Root Cause Analysis (`CORR-01`)

Reproduced directly against the previously hosted candidate `https://0e5f22a6.covouched-prototype-preview.pages.dev` (`assets/index-CYln_rfa.js`) with the Administrator persona:

1. **Primary cause — no live/as-you-type search feedback (`TYPE_ONLY_RESULTS_COUNT=0`):** Unlike **Organisations** and **Partners** in the same Unified Directory (which filter live as you type), **Individuals** ignored input changes until the operator clicked **Search** or pressed **Enter**, leaving the empty state on screen.
2. **Stale results after clearing input (`CLEAR_INPUT_STALE_RESULTS=1`):** Clearing `<input type="search">` via backspace or the native `×` control left previous results frozen on screen until re-submission.
3. **Additional context — active service worker (`swCount: 1`):** A PWA service worker is registered on preview origins; while the live `index-CYln_rfa.js` bundle did return results on `Enter` and `Search` button click, stale cached builds are a possible contributor if an earlier preview was open.
4. **Overly technical phrasing:** Instruction copy (`"Targeted individual account lookup"`, `"Wildcard browsing and bulk export are disabled"`) felt like placeholder documentation rather than a live operational tool.

**Correction implemented:** Live bounded as-you-type search (matching Organisations & Partners behaviour), Enter-key and Search button submission preserved, instant reset on clearing input, concise `"Find an individual"` heading, clear phone-format guidance on exact-phone miss, and all anti-enumeration/privacy safeguards intact.

---

## 4. Founder Feedback Reconciliation & Implemented Corrections

| Feedback / Assignment | Resolution |
|---|---|
| `CORR-01` Working search | Live as-you-type + Enter + Search + Clear; exact email/phone without contact leakage; anti-enumeration intact |
| `CORR-02` Landing structure | Reorganised into **1. Population overview**, **2. Needs Attention**, **3. Find an individual** with concise operator language |
| `CORR-03` Interactive population cards | All 4 cards clickable, expanding reconciling aggregate breakdowns (`By country`, `By account status`, `Work Passport adoption`, `Activity by period`, `By Work Passport status`, `Registrations by period`, `30-day cohort onboarding`) |
| `CORR-04` Meaningful synthetic data | Prototype-only deterministic synthetic date projection (`SYNTHETIC_OFFSETS_BY_ID` relative to `2026-12-19`, clearly labeled synthetic) + 2 seeded individual support cases (`SUP-007` escalated restoration request, `SUP-008` onboarding/Passport setup) |
| `CORR-05` Needs Attention | Reads existing `ext.cases` (`support.view`-gated); shows 5 unresolved individual cases sorted by priority → status → date; excludes resolved `SUP-006` by default; category & status filters |
| `CORR-06` Contextual navigation | Each case links to **Open summary** (compact Account Summary) and **Open case →** (exact `caseId` handoff into existing `OperatorSupportPanel` via `initialCaseId` — no parallel case engine) |
| `CORR-07` R2 carry-forward cleanups | All 5 previous findings resolved: (1) `projectOperatorShell` `directory.permitted` aligned with `getFirstPermittedDirectorySegment`, (2) `Object.prototype.hasOwnProperty.call` validation on `accountRef`, (3) `key={actor}` resets local search state on persona switch, (4) inline comment on `DIRECTORY_SEGMENTS` `individuals` documenting aggregate-only `analytics.view` entry, (5) `duplicateNameInPage` documented as page-scoped (full-result-set ambiguity remains a production requirement) |

---

## 5. Changed Files

- `src/domain/operatorExtended.ts` (added seeded `SUP-007` and `SUP-008` using existing `SupportCase` schema)
- `src/domain/operatorIndividuals.ts` (synthetic date projection, 4 aggregate breakdown groups, `projectIndividualNeedsAttention`, own-property checks, page-scoped ambiguity note)
- `src/domain/operatorNavigation.ts` (`legacyCaseId` on `OperatorRoute`, aggregate-only comment, own-property check)
- `src/domain/operatorProjections.ts` (`projectOperatorShell` `directory.permitted` alignment)
- `src/views/OperatorServicePanels.tsx` (optional `initialCaseId` prop on `OperatorSupportPanel`)
- `src/views/OperatorConsoleView.tsx` (pass `initialCaseId` keyed on `route.legacyCaseId`)
- `src/views/operator-p1/OperatorP1Directory.tsx` (`key={actor}` on `OperatorP1Individuals`)
- `src/views/operator-p1/OperatorP1Individuals.tsx` (Population overview interactive cards, Needs Attention worklist, live `Find an individual`, compact Account Summary)
- `src/domain/__tests__/operatorP3Individuals.test.ts` (extended for breakdowns, reconciliation, Needs Attention, `support.view` restriction, own-property safety, shell alignment)
- `src/domain/__tests__/operatorReconciliation.test.ts` (updated seeded unresolved count `5 → 7`, escalated `0 → 1`, post-resolve `4 → 6`)
- `scripts/verify-operator-p3.mjs` (36 checks covering CORR-01 through CORR-07 + 6 screenshots)
- `docs/screenshots/cou-op-align-002-p3-corr-001/*.png` (6 new screenshots)
- `docs/HOV-01-COU-OP-ALIGN-002-P3-REV-001-CORR-001.md` (this record)

---

## 6. Fresh Verification Results & P2 Baseline Reconciliation

- **`tsc --noEmit`:** PASS (0 errors)
- **`vite build` (v8.4.4):** PASS (861 ms)
- **Domain unit suite (`tsx --test src/domain/__tests__/*.test.ts`):** **609 / 609 PASS** (0 fail)
- **Preview publication safeguard suite (`scripts/test-publish-preview.sh`):** **31 / 31 PASS** (0 fail)
- **Complete 14-suite browser regression matrix (local `vite preview`):** **1,004 / 1,004 PASS**, 0 failed, 0 console/page/network errors:
  - Prior P2 baseline (13 suites): **968 / 968 PASS** (`41 + 42 + 19 + 100 + 97 + 76 + 47 + 91 + 57 + 76 + 68 + 69 + 185 = 968`)
  - New `verify-operator-p3.mjs`: **36 / 36 PASS** (`0px` overflow at 390px mobile)
  - Total: **1,004 / 1,004 PASS**
- **Live hosted P3 verification (`https://dd774feb.covouched-prototype-preview.pages.dev`):** **36 / 36 PASS**, 0 failed, 0 console/page errors

---

## 7. Hosted Build Identity & Deployment Links

| Field | Value |
|---|---|
| Immutable CORR-001 preview | https://dd774feb.covouched-prototype-preview.pages.dev |
| Branch alias preview | https://feat-cou-op-align-002-p3-ind.covouched-prototype-preview.pages.dev |
| Stable `main` preview (P2 untouched) | https://covouched-prototype-preview.pages.dev (`assets/index-BelG3XXV.js`) |
| Exact source SHA | `23f2566abf709c9d73d6892a1c34345bb80296c6` |
| Served JS bundle | `assets/index-AThcnrSB.js` |
| Served JS SHA-256 (bit-for-bit match) | `4c6f3fa5605c84c3fbed1be1c602f6d8dd4c2eddaef34f8e614b953a607742a9` |
| Local `dist/index.html` SHA-256 | `0f53d456e1731135c68cc8895b41b2c2597de2766c05081501bf8de9a5a2155e` |
| Local `dist/assets/index-DbjFhZmw.css` SHA-256 | `81f73153d9d5020b7b537b10f1a5333118417d68adc6bded3302e068a1249e20` |
| Security / indexing headers | `HTTP/2 200`, `x-robots-tag: noindex, nofollow, noarchive`, `x-content-type-options: nosniff`, `referrer-policy: no-referrer` |
| Cloudflare Pages project | `covouched-prototype-preview` (`9e06bfa6-c35d-40fa-84ae-64377f2c7df0`, free tier, **USD 0**) |

### Screenshots (`docs/screenshots/cou-op-align-002-p3-corr-001/`)
1. `01-en-individuals-landing-desktop.png` — Improved Individuals landing (Population overview, Needs Attention, Find an individual)
2. `02-en-working-search-results-desktop.png` — Live search results (`nday` partial name match)
3. `03-en-population-card-expanded-desktop.png` — Expanded Registered individuals aggregate breakdown
4. `04-en-needs-attention-worklist-desktop.png` — Needs Attention unresolved case worklist
5. `05-en-selected-individual-support-context-desktop.png` — Selected individual compact Account Summary + `SUP-002` support context
6. `06-en-individuals-mobile-390.png` — Mobile 390px layout (`0px` horizontal overflow)

---

## 8. Independent R2 Review

- **Reviewer:** Fresh-context `research` subagent (`0625831c-42c1-43a4-acdf-2e263c8c5757`)
- **Exact reviewed SHA:** `23f2566abf709c9d73d6892a1c34345bb80296c6`
- **Verdict:** **`PASS WITH NON-BLOCKING FINDINGS`** (0 blocking)
- **Non-blocking observation:** `src/domain/operatorNavigation.ts:329` — `resolveOperatorRoute` returns `{ area: 'existing', legacyTab }` without forwarding `requested.legacyCaseId` (live UI works cleanly via `setRoute` in `OperatorConsoleView.tsx`, but forwarding `legacyCaseId` makes the route resolver consistent for future callers).

---

## 9. Expenditure & Stop Condition

- **Additional expenditure:** **USD 0**
- **Stop condition:** Stopped at the Technical Lead engineering review and Founder experience acceptance gate. PR #24 is **not** merged, and Trust & Safety has **not** been started.
