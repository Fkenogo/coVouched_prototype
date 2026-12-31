# HOV-01-COU-OP-OPS-001

**Assignment:** `COU-OP-OPS-001` — Operator Console Operations Experience Alignment  
**Stage:** G3 — Experience Prototype  
**Date:** 31 December 2026  
**Authority:** Founder approval (31 December 2026), recorded as `D-O01` / `D-O02` in `docs/COU-OP-OPS-001-DECISIONS.md`  
**Implementation owner:** Coding Agent  
**Review:** Independent R2 (`PASS`)  
**Additional expenditure:** **USD 0**

---

## 1. START-01 / PRG-01 receipts

Full receipt recorded in [START-01-COU-OP-OPS-001.md](./START-01-COU-OP-OPS-001.md).

- **Repository:** `https://github.com/Fkenogo/coVouched_prototype.git`
- **Base branch:** `main` @ `8e7bae0c1bd084ffe71add041681571d59ce4c12` (PR #26 & PR #27 merged; exact match)
- **Assignment branch:** `feat/cou-op-ops-001`
- **Initial functional candidate SHA:** `75b790d58edc33c93aec6fbb52539fbea2d54989`
- **R2-reviewed final functional candidate SHA:** `1a5f56e2c21cab77eddbc1050c6dcc1906bc8493`
- **PR:** https://github.com/Fkenogo/coVouched_prototype/pull/28 (**open — NOT merged**)
- **Isolated worktree:** `/Volumes/PRODUCTION/Projects/coVouched_prototype/.claude/worktrees/op-ops-001`
- **Root checkout:** Preserved untouched (legacy `main` @ `c588347`, unrelated local files undisturbed)

---

## 2. Lifecycle state matrix (strictly separate)

| State | Status | Evidence |
|---|---|---|
| Implemented | **DONE** | `75b790d` (initial) → `1a5f56e` (all 4 R2 findings resolved) |
| Tested (local) | **DONE** | `tsc --noEmit` PASS; `vite build` PASS; domain **634/634**; safeguards **31/31**; existing 15-suite browser matrix **15/15 PASS** (`p1` 42/42, `p2` 41/41, `p3` 39/39, `trust` 57/57, 11 customer suites `rc=0`); new `verify-operator-ops.mjs` **32/32** |
| Independently reviewed (R2) | **PASS** | Initial `75b790d`: PASS WITH NON-BLOCKING FINDINGS (0 blocking, 4 non-blocking); delta `1a5f56e`: **PASS** (all 4 resolved, 0 new issues) |
| PR opened | **OPEN** | PR #28 (`feat/cou-op-ops-001` → `main`) |
| Deployed (candidate preview) | **LIVE** | `https://4dcb2c9f.covouched-prototype-preview.pages.dev` (branch `feat/cou-op-ops-001`, source `1a5f56e`, bundle `assets/index-DCIW6a6q.js`) |
| Tested (hosted candidate) | **DONE** | `verify-operator-ops.mjs` **32/32 PASS** on immutable candidate preview; headers & SW verified; JS SHA-256 exact match |
| Founder-accepted | **PENDING** | Awaiting Founder experience walkthrough |
| Merged into `main` | **NOT MERGED** | Blocked pending Founder acceptance & TL clearance |
| Deployed (stable preview) | **UNCHANGED** | `https://covouched-prototype-preview.pages.dev` continues serving `assets/index-ZMSTKk-D.js` (`443897f`) |

---

## 3. Recorded Founder decision & roadmap amendment

Recorded in [COU-OP-OPS-001-DECISIONS.md](./COU-OP-OPS-001-DECISIONS.md):
- **`D-O01`:** Consolidate primary navigation from 7 areas to 6 (`Overview`, `Directory`, `Trust & Safety`, `Operations`, `Commercial`, `Administration`). Remove standalone `Services` from primary nav. Adopt 7-tab Operations workspace. Retain customer-specific engagement in Directory and catalogue/billing under Commercial. Defer final main Overview alignment until after Commercial & Administration. Narrowly supersedes only the standalone `Services` primary navigation item and "next area: Services" note in `D-T07`; Phase 2 closure and all historical decisions (`D-T01`–`D-T07`) preserved.
- **`D-O02`:** Zero new permissions invented; reuse canonical support cases (`SUP-001`–`SUP-008`) and incidents (`INC-001`–`INC-003`); preserve compatibility redirect from legacy `{ area: 'services' }` → `operations`; retain all 13 legacy operator tools inside `Existing tools`.

---

## 4. Implementation scope & affected files

### New files
- `src/domain/operatorOps.ts` — permission-aware projections, indicator counts, Needs Attention deduplication/bounding, and prototype commands (`opsDeliveryOutcome`, `opsOnboardingOutcome`, `opsNoticeUpdate`, `opsNoticeDraft`, `hasAnyPublishedNotice`, `getOpsServiceOptions`)
- `src/domain/operatorOpsFixtures.ts` — minimal synthetic fixtures for 6 services, incident metadata, 5 delivery exceptions, 4 onboarding blockers, and 3 service notices
- `src/views/operator-ops/OperatorOpsWorkspace.tsx` — seven-tab Operations workspace matching accepted six-tab Trust & Safety design
- `src/views/operator-ops/OpsDetailPanels.tsx` — compact detail & prototype-action panels for Service delivery, Onboarding, Incidents, and Service notices (including draft form & simulated preview)
- `src/domain/__tests__/operatorOps.test.ts` — 5 targeted domain tests (+R2 regression assertions)
- `scripts/verify-operator-ops.mjs` — 32-check browser verification suite + screenshot capture
- `docs/START-01-COU-OP-OPS-001.md`
- `docs/COU-OP-OPS-001-DECISIONS.md`
- `docs/screenshots/cou-op-ops-001/*.png` — 10 screenshots (all 7 tabs desktop, FR summary, 390px mobile summary)

### Updated files
- `src/domain/operatorNavigation.ts` — 6-area primary nav order; `operations` set `phase1Active: true`; `services` removed from `ALTERNATIVE_B_AREAS` with safe redirect to `operations` in `resolveOperatorRoute`; `opsTab` / `opsRef` route fields
- `src/domain/operator.ts` — wired `opsDeliveryOutcome`, `opsOnboardingOutcome`, `opsNoticeUpdate` (with `hasAnyPublishedNotice`), and `opsNoticeDraft` through `applyOperatorCommand` + audit trail
- `src/domain/operatorProjections.ts` — `operations` permitted check via `getPermittedOpsTabs`
- `src/domain/types.ts` — optional `opsDemo?: OpsDemoState`
- `src/views/OperatorConsoleView.tsx` — renders `OperatorOpsWorkspace`, preserves `opsTab`/`opsRef` state, handles `operations` denied state
- `src/views/operator-p1/OperatorP1Shell.tsx` — header label `Target areas (6)` / `Espaces cibles (6)`
- `src/domain/__tests__/operatorP1.test.ts` — updated nav count/order check + retired `services` redirect check
- `scripts/verify-operator-p1.mjs` — updated nav assertions; deferred check now targets `Commercial`

### Reused capabilities
- `OperatorSupportPanel` (`src/views/OperatorServicePanels.tsx`) reused directly inside **Customer support** tab — zero duplicate case stores or UIs
- Canonical `getExtendedOperations(state).cases` and `getOperatorOperations(state).incidents`
- Existing `applyOperatorCommand` + audit trail
- Existing `OperatorShared` components and Trust & Safety layout/pill-tab pattern

---

## 5. Permission & module-boundary assessment

| Tab | View permission | Action permission | Admin | Support | Commercial |
|---|---|---|---|---|---|
| Summary | ≥ 1 permitted tab | — | 6 cards | 3 cards (del/sup/onb) | 1 card (onb only) |
| Service health | `health.view` | — | Read | Hidden | Hidden |
| Service delivery | `support.view` | `support.manage` | Read + update | Read + update | Hidden |
| Customer support | `support.view` | `support.manage` | Full canonical | Full canonical | Hidden |
| Onboarding | `onboarding.view` | `onboarding.assist` | Read + assist | Read + assist | Read-only (no private/case refs) |
| Incidents | `health.view` | `health.manage` | Read + update | Hidden | Hidden |
| Service notices | `configuration.view` | `configuration.manage` | Read + draft/sim | Hidden | Hidden |

No private Work Passport content, confidential evaluations, applications, supporting evidence, or private contact details are exposed in Operations.

---

## 6. Verification evidence

- **`tsc --noEmit`:** PASS (0 errors)
- **`vite build`:** PASS (`dist/assets/index-DCIW6a6q.js`, 2,757.61 kB, PWA precache 23 entries)
  - JS SHA-256: `6d10003c5d6f67b59f04809931e1715d46468406ffb0ff7bd6be80b46d610b90`
  - CSS SHA-256: `52dd4c0d67e69ef4ba95a99ebe015e7cd33c8fe9578e2080caad18177df8e634`
  - `index.html` SHA-256: `f64c34934347bc1af27b65345eb1bbadca1b68654ddd77cf681eb46d6c324599`
- **Domain test suite:** **634/634 PASS** (0 fail)
- **Publication safeguards (`scripts/test-publish-preview.sh`):** **31/31 PASS** (pin untouched at `443897f`)
- **Existing 15-suite browser regression matrix (local `http://127.0.0.1:4245`):**
  - `verify-operator-p1.mjs`: **42/42 PASS**
  - `verify-operator-p2.mjs`: **41/41 PASS**
  - `verify-operator-p3.mjs`: **39/39 PASS**
  - `verify-operator-trust.mjs`: **57/57 PASS**
  - 11 legacy customer suites (`org-identity`, `personal`, `buyer`, `bidder`, `bidder-corr`, `recruitment`, `recruitment-corr`, `employer`, `academic`, `opportunities`, `opportunities-structured`): **11/11 `RC=0` PASS**
- **New Operations browser suite (`scripts/verify-operator-ops.mjs`):**
  - Local: **32/32 PASS** (0 console/page errors, 0 overflow at 390px)
  - Hosted (`https://4dcb2c9f.covouched-prototype-preview.pages.dev`): **32/32 PASS**

---

## 7. Independent R2 review & finding disposition

Fresh-context read-only subagent (`6ed02d4d-51d6-4dde-9d54-7d28104d301d`):
- **Initial review (`75b790d`):** **PASS WITH NON-BLOCKING FINDINGS** (0 blocking, 4 non-blocking).
- **Delta review (`1a5f56e`):** **PASS** (0 blocking, 0 non-blocking).
  1. `maintenanceNotice` now derived via `hasAnyPublishedNotice(outcome.nextState)` — **RESOLVED**.
  2. Cross-link buttons in `health` tab and `IncidentDetailPanel` now guarded with `canOperate` — **RESOLVED**.
  3. Exported `projectOpsNotices` / `projectOpsDeliveryExceptions` strictly enforce `configuration.view` / `support.view` — **RESOLVED**.
  4. `getOpsServiceOptions()` supplies static service options to `NewNoticeDraftForm` & `NoticeDetailPanel` even without `health.view` — **RESOLVED**.

---

## 8. Preview & recovery identities

- **Immutable candidate preview (new):** `https://4dcb2c9f.covouched-prototype-preview.pages.dev` (branch `feat/cou-op-ops-001`, source `1a5f56e`, `assets/index-DCIW6a6q.js`, SHA-256 `6d10003c5d6f67b59f04809931e1715d46468406ffb0ff7bd6be80b46d610b90`)
- **Branch alias URL:** `https://feat-cou-op-ops-001.covouched-prototype-preview.pages.dev`
- **Candidate response headers:** HTTP/2 200, `x-robots-tag: noindex, nofollow, noarchive`, `x-content-type-options: nosniff`, `referrer-policy: no-referrer`, `cache-control: public, max-age=0, must-revalidate`
- **Candidate `/sw.js`:** contains `cleanupOutdatedCaches`, `clientsClaim`, `skipWaiting`
- **Accepted stable preview (UNCHANGED):** `https://covouched-prototype-preview.pages.dev` (`assets/index-ZMSTKk-D.js`, source `443897f`)
- **Immutable recovery preview (UNCHANGED):** `https://595981c6.covouched-prototype-preview.pages.dev` (`595981c6-f6fa-4405-b95f-eaafb18abde9`, source `443897f`)

---

## 9. Screenshots (`docs/screenshots/cou-op-ops-001/`)

- `01-ops-summary-desktop.png`
- `02-ops-health-desktop.png`
- `02-ops-delivery-desktop.png`
- `02-ops-support-desktop.png`
- `02-ops-onboarding-desktop.png`
- `02-ops-incidents-desktop.png`
- `02-ops-notices-desktop.png`
- `03-ops-summary-fr.png`
- `04-ops-summary-mobile-390.png`

---

## 10. Concise Founder walkthrough

1. Open `https://4dcb2c9f.covouched-prototype-preview.pages.dev`, switch Persona to **Alex Nkurunziza (Platform Operator)**.
2. Confirm the sidebar shows **6 target areas** in order: Overview, Directory, Trust & Safety, Operations, Commercial, Administration (standalone **Services** retired; **Existing tools (13)** preserved).
3. Click **Operations** — lands on **Summary** with 6 clickable indicators and bounded **Needs Attention** worklist.
4. Click each operational tab (**Service health**, **Service delivery**, **Customer support**, **Onboarding**, **Incidents**, **Service notices**) — note Summary content is never repeated inside them, and each has a `← Summary` button.
5. Click `INC-001` or `NTC-001` to inspect contextual links and the simulated preview disclaimer (no external emails/SMS sent).
6. Switch Persona to **Support** (sees 4 tabs) and **Commercial** (sees 2 tabs, Onboarding read-only) to verify permission-aware navigation.
7. Toggle **FR** and resize to 390px mobile to verify French parity and responsive layout.

---

## 11. Production deferrals & stop condition

- **Deferred to production engineering:** live monitoring/telemetry, persistent incident/delivery engines, real email/SMS/push notification delivery, production auth/authz, database migrations, native French copy review, Commercial workspace, Administration workspace, final main Overview redesign.
- **Stop condition:** Stopped at the **Technical Lead review and Founder experience acceptance gate**. PR #28 is **not merged**; stable preview and publication pin (`443897f`) are untouched.
