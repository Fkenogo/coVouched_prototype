# HOV-01-COU-OP-OPS-001-CORR-001

**Assignment:** `COU-OP-OPS-001-CORR-001` — Operations Consistency Corrections  
**Stage:** G3 — Experience Prototype  
**Date:** 31 December 2026  
**Authority:** Bounded correction of 3 GitHub Codex review findings on PR #28 (`D-O01` / `D-O02` unchanged)  
**Review:** Independent targeted R2 (`PASS WITH NON-BLOCKING FINDINGS`; all 3 findings `CLOSED / PASS`)  
**Additional expenditure:** **USD 0**

---

## 1. START-01 / PRG-01 receipts

- **Repository:** `https://github.com/Fkenogo/coVouched_prototype.git`
- **PR:** https://github.com/Fkenogo/coVouched_prototype/pull/28 (**open — NOT merged**)
- **Branch:** `feat/cou-op-ops-001`
- **Base `origin/main`:** `8e7bae0c1bd084ffe71add041681571d59ce4c12` (exact match)
- **Starting PR head:** `ba70a01d07abc71e0955ac0d18dc27cdda0d5177` (exact match)
- **Previous functional candidate:** `1a5f56e2c21cab77eddbc1050c6dcc1906bc8493`
- **New R2-reviewed functional candidate SHA:** `5de748689d6ba724e8ddf710fd2de14d41fe1a1a`
- **Protected publication pin (`PROTECTED_CANDIDATE_SHA` / `EXPECTED_PIN`):** `443897fa5f783304306eb0654742de32a3cab594` (untouched)
- **Root checkout & unrelated worktrees:** Preserved untouched

---

## 2. Lifecycle state matrix (strictly separate)

| State | Status | Evidence |
|---|---|---|
| Implemented | **DONE** | `5de748689d6ba724e8ddf710fd2de14d41fe1a1a` (6 files, +121 / -30) |
| Tested (local) | **DONE** | `tsc --noEmit` PASS; `vite build` PASS; domain **634/634**; safeguards **31/31**; existing 15-suite matrix **15/15 PASS** (`p1` 42/42, `p2` 41/41, `p3` 39/39, `trust` 57/57, 11 customer suites `rc=0`); `verify-operator-ops.mjs` **37/37** |
| Independently reviewed (R2) | **PASS** | `5de748689d6ba724e8ddf710fd2de14d41fe1a1a` — **PASS WITH NON-BLOCKING FINDINGS** (0 blocking; CORR-01, CORR-02, CORR-03 all `CLOSED / PASS`) |
| GitHub review threads | **RESOLVED** | All 3 Codex threads replied to with SHA/evidence and marked `isResolved: true` |
| Deployed (candidate preview) | **LIVE** | `https://cebdeabb.covouched-prototype-preview.pages.dev` (branch `feat/cou-op-ops-001`, source `5de7486`, bundle `assets/index-DoWIMFFJ.js`) |
| Tested (hosted candidate) | **DONE** | `verify-operator-ops.mjs` **37/37 PASS**; headers, SW flags, and exact JS SHA-256 verified |
| Founder-accepted | **PENDING** | Awaiting Founder experience acceptance |
| Merged into `main` | **NOT MERGED** | PR #28 intentionally unmerged |
| Deployed (stable preview) | **UNCHANGED** | `https://covouched-prototype-preview.pages.dev` still serves `assets/index-ZMSTKk-D.js` (`443897f`) |

---

## 3. Changes made & GitHub review-thread dispositions

| ID | GitHub thread | File(s) | Correction | Thread status |
|---|---|---|---|---|
| **CORR-01** | `PRRT_kwDOWZsMKc7K1sHN` | `src/domain/operator.ts`, `src/views/operator-ops/OperatorOpsWorkspace.tsx` | Removed the `maintenanceNotice` overwrite from `opsNoticeUpdate` so simulated Operations service-notice lifecycle changes stay independent from the `Existing tools → Configuration` maintenance banner (`notice` command). Added concise UI note clarifying independence. | Replied & **resolved** (`isResolved: true`) |
| **CORR-02** | `PRRT_kwDOWZsMKc7K1sHW` | `src/views/OperatorServicePanels.tsx`, `src/views/operator-ops/OperatorOpsWorkspace.tsx` | Added `initialStatusFilter` and `unresolved` option (`c.status !== 'resolved'`) to canonical `OperatorSupportPanel`. Passed Summary card filter and remount key from `OperatorOpsWorkspace` so clicking the Support card opens strictly unresolved cases (matching the card count and excluding `SUP-006`), while direct tab clicks default to `all` and users can switch freely. | Replied & **resolved** (`isResolved: true`) |
| **CORR-03** | `PRRT_kwDOWZsMKc7K1sHb` | `src/domain/operatorOps.ts` | Replaced date-equality suppression in `projectOpsIncidents` with chronological transition history derived directly from canonical `ops.audit` entries matching `scope === 'health:incidents' && target === inc.id`, preserving repeated same-day transitions. | Replied & **resolved** (`isResolved: true`) |

Regression tests added in `src/domain/__tests__/operatorOps.test.ts` (CORR-01 & CORR-03) and `scripts/verify-operator-ops.mjs` (CORR-02 & CORR-03, increasing suite from 32 → **37** checks).

---

## 4. Fresh verification evidence

- **Typecheck (`tsc --noEmit`):** PASS (0 errors)
- **Production build (`vite build`):** PASS
  - `dist/assets/index-DoWIMFFJ.js` (2,758.08 kB), SHA-256 `145c4e8ecfa93eddafb4ece76fcbbd203936c281c54607bd75785eb411c85879`
  - `dist/assets/index-BDzqfx0r.css`, SHA-256 `48eb5d729f8f5cb6c607ea7c65130e3d37f0b20820a2ac0cf1b165afab7d6896`
  - `dist/index.html`, SHA-256 `e940b4888866cf2176a34823fced7e57a4830da11e6fe5f01e2ef32f0b3cd73a`
- **Domain test suite (`npx tsx --test src/domain/__tests__/*.test.ts`):** **634/634 PASS** (0 fail)
- **Publication safeguards (`scripts/test-publish-preview.sh`):** **31/31 PASS** (pin untouched at `443897f`)
- **Existing 15-suite browser regression matrix (local `http://127.0.0.1:4245`):**
  - `verify-operator-p1.mjs`: **42/42 PASS**
  - `verify-operator-p2.mjs`: **41/41 PASS**
  - `verify-operator-p3.mjs`: **39/39 PASS**
  - `verify-operator-trust.mjs`: **57/57 PASS**
  - 11 customer suites (`org-identity`, `personal`, `buyer`, `bidder`, `bidder-corr`, `recruitment`, `recruitment-corr`, `employer`, `academic`, `opportunities`, `opportunities-structured`): **11/11 `RC=0` PASS**
- **Operations browser suite (`scripts/verify-operator-ops.mjs`):**
  - Local: **37/37 PASS** (0 console/page errors, EN/FR, 390px mobile zero overflow)
  - Hosted (`https://cebdeabb.covouched-prototype-preview.pages.dev`): **37/37 PASS**

---

## 5. Independent targeted R2 review notes

Fresh-context read-only reviewer (`121f499d-3d4d-40d9-b3db-7bed9ba3eeff`) reviewed `5de748689d6ba724e8ddf710fd2de14d41fe1a1a` against `ba70a01`:
- **CORR-01:** `CLOSED / PASS`
- **CORR-02:** `CLOSED / PASS`
- **CORR-03:** `CLOSED / PASS`
- **Non-blocking observations carried forward (cleanup only):**
  1. `hasAnyPublishedNotice` in `src/domain/operatorOps.ts` has no remaining callers in `src/`.
  2. Incident audit history text passes the raw canonical audit string to both EN and FR slots of `t(...)`.
  3. R2 reviewer performed static read-only inspection only; fresh test execution was performed by the implementation agent (results above).

---

## 6. Deployment & recovery identities

- **New immutable candidate preview:** `https://cebdeabb.covouched-prototype-preview.pages.dev` (branch `feat/cou-op-ops-001`, source `5de7486`, `assets/index-DoWIMFFJ.js`, SHA-256 `145c4e8ecfa93eddafb4ece76fcbbd203936c281c54607bd75785eb411c85879`)
- **Branch alias:** `https://feat-cou-op-ops-001.covouched-prototype-preview.pages.dev`
- **Headers:** HTTP/2 200, `x-robots-tag: noindex, nofollow, noarchive`, `x-content-type-options: nosniff`, `referrer-policy: no-referrer`, `cache-control: public, max-age=0, must-revalidate`
- **Service worker (`/sw.js`):** `cleanupOutdatedCaches`, `clientsClaim`, `skipWaiting`
- **Prior candidate preview (preserved):** `https://4dcb2c9f.covouched-prototype-preview.pages.dev` (`1a5f56e`, `assets/index-DCIW6a6q.js`)
- **Accepted stable preview (UNCHANGED):** `https://covouched-prototype-preview.pages.dev` (`443897f`, `assets/index-ZMSTKk-D.js`)
- **Immutable recovery preview (UNCHANGED):** `https://595981c6.covouched-prototype-preview.pages.dev` (`443897f`)

---

## 7. Production deferrals & stop condition

- **Production deferrals unchanged:** live telemetry/monitoring, persistent case/incident engines, real external notification delivery, production auth/authz, database migrations, native French copy review, Commercial/Administration workspaces, final main Overview redesign.
- **Additional expenditure:** **USD 0**.
- **Stop condition:** Stopped at the **Technical Lead review and Founder experience acceptance gate**. PR #28 is **not merged**; stable preview and publication pin (`443897f`) remain untouched.
