# coVouched EX-001 — Institutional Workspaces & Shared Evaluation Experience (HOV-01 Handover)

**Version:** `coVouched-EX-001-v0.3.0`  
**Base `main` SHA:** `2601725272edf8f1a3b77cc6edf8ed2dc4d640e6` (PR #4 merged)  
**Product references:** `coVouched-EV-001-Work-Passport-Evaluation-Engine.md`, `coVouched-PD-001-Product-Definition.md`, `coVouched-DR-001-Decision-Register.md`.

> [!IMPORTANT]
> Synthetic demonstration prototype only. All institutional memberships, partnerships, verification requests, candidate snapshots, rubrics, scores, readiness estimates, reports, and exports run locally in browser state (`localStorage`). No production authentication, database, external AI, payment processing, or automatic hiring/award decisions exist.

## What Changed

### 1. Six Workspace Types & Separated Authority Model
- **Domain layer:** [src/domain/types.ts](../src/domain/types.ts), [src/domain/institutionalTypes.ts](../src/domain/institutionalTypes.ts), [src/domain/institutional.ts](../src/domain/institutional.ts), [src/domain/institutionalFixtures.ts](../src/domain/institutionalFixtures.ts), [src/domain/fixtures.ts](../src/domain/fixtures.ts), [src/domain/index.ts](../src/domain/index.ts).
- Six workspace types: **Personal**, **Organisation**, **Recruitment Agency**, **Academic Institution**, **Procurement Agency**, and **Operator Console**.
- Workspace type, institutional membership, permission set, and assignment role are modelled and enforced separately in domain commands and projections.
- **Evaluations is no longer an independent workspace**; it is a shared institutional capability embedded inside **Organisation**, **Recruitment Agency**, and **Procurement Agency**.
- **Multi-institution persona:** Claudine Mukamana (`hr`) holds two separate memberships:
  - **Cedar Bridge Communications** (`organisation`, HR Manager) — HR shortlisting/evaluation permissions only; no `verify.records` or `issue.records`.
  - **Horizon Skills Institute** (`academic`, Partnerships & Records Lead) — academic qualification verification, credential issuance, and limited partnerships; no `shortlist.manage`.
- Existing verification authority stays with Samuel Kato (`samuel`, legacy org representative flow), and private bidder Eric Mugisha (`bidder`) operates inside **Organisation** (`org-kigali-advisory`).
- Suspended memberships (e.g. Mariam at Horizon) never grant active workspace contexts.
- Operator Console (`operator`) remains separate with metadata-only evaluation oversight and no institutional evaluation or verification authority.

### 2. Shared Five-Step Evaluation Engine & Components
- **Domain layer:** [src/domain/evaluation.ts](../src/domain/evaluation.ts), [src/domain/evaluationTypes.ts](../src/domain/evaluationTypes.ts), [src/domain/evaluationFixtures.ts](../src/domain/evaluationFixtures.ts), [src/domain/institutional.ts](../src/domain/institutional.ts).
- **UI layer:** [src/views/InstitutionalEvaluationWorkspace.tsx](../src/views/InstitutionalEvaluationWorkspace.tsx), reused across:
  - **Organisation** (HR recruitment & private bid readiness)
  - **Recruitment Agency** (built on the Partner workspace in [src/views/PartnerWorkspaceView.tsx](../src/views/PartnerWorkspaceView.tsx))
  - **Procurement Agency** ([src/views/ProcurementWorkspaceView.tsx](../src/views/ProcurementWorkspaceView.tsx))
- Five-step workflow rail preserving selected assignment, candidate, and review context with back navigation:
  1. **Assignment** — scope, approved rubric, local TOR/document intake (`DocumentIntakePanel`), rubric approval.
  2. **Shortlist / submitted nominees** — rich discovery & shortlist filters for Organisation/Recruitment (never exposing private scores in public discovery); submitted nominees only for Procurement (public discovery blocked with `public_discovery_not_permitted_for_procurement`).
  3. **Evaluation matrix** — role, weight, candidate/vacancy, mandatory compliance, evidence status, pending verification, score/weighted contribution, outstanding actions; summary cards (weighted points achieved, fully compliant nominees, open mandatory gaps, pending verifications, vacant positions/weight); filters (`All`, `Vacant`, `Has gaps`, `Pending verification`, `Fully compliant`); honest incomplete states.
  4. **Candidate evidence** — TOR/role requirement, source citation, Work Passport records, qualification/registration, dates, qualifying months (overlapping months counted once), verification source/status, evaluator rationale, include/exclude evidence with reason (immutable on submitted procurement snapshots), snapshot history & reassessment.
  5. **Report and audit** — human decision history, versioned reports, approved exports, client-safe shortlist sharing (no private notes or estimates), and audit trail.
- **Private Bid Readiness panel (`BidReadinessPanel`)** — private to the preparing institution (`organisation` / `recruitment`), clearly labelled **ESTIMATES ONLY**, never exposed to buyers or clients (`readiness_private_to_preparing_institution`).
- **Institutional Reports & Analytics (`InstitutionalReportsPanel`)** — institution-scoped progress, gaps, pending verifications, vacancies, weighted contributions, decision history, report versions, and explicit denominators.
- **Institutional Partnerships (`InstitutionalPartnershipsPanel`)** — scoped to `public_discovery_only`; `partnershipGrantsPrivateAccess()` always returns `false`.

### 3. Academic Institution Workspace
- `AcademicWorkspaceView` in [src/views/InstitutionalEvaluationWorkspace.tsx](../src/views/InstitutionalEvaluationWorkspace.tsx): qualification verification queue (`Verify` / `Reject` with required note; individual retains visibility control), credential issuance (defaults to individual-controlled `private`), limited institutional partnerships, and audit history.

### 4. Navigation & Workspace Switcher
- Rewrote [src/components/AppShell.tsx](../src/components/AppShell.tsx) and wired [src/App.tsx](../src/App.tsx) and [src/components/DemoControlsBar.tsx](../src/components/DemoControlsBar.tsx).
- Header/account-drawer workspace switcher shows all authorised workspace contexts with institution name, workspace type, and role.
- Sidebar displays **only the active workspace navigation**.

### 5. Seeded Assignments & Fixtures
- `asg-cedar-hr-001` (`CBC-HR-2026-03`, Organisation HR, Cedar Bridge Communications, approved rubric `v1`, shortlisted: Aline).
- `asg-northfield-client-001` (`NTP-CLT-2026-05`, Recruitment Agency, Northfield Talent Partners for client Cedar Bridge, approved rubric `v1`, Grace selected + Kevin shortlisted alternative).
- `asg-glpa-feasibility` (`GLPA-2026-014`, Procurement Agency, Great Lakes Procurement Authority — preserved submitted nominees, clarifications, sealed financial envelope protection, versioned reports).
- Public credentials added for deterministic walkthroughs (`cred-aline-degree`, `cred-grace-registration`, `cred-kevin-degree`) plus pending verification requests (`cvreq-grace-registration`, `cvreq-kevin-degree`) at Horizon Skills Institute.

## Verification

- **Typecheck (`npm run lint` / `tsc --noEmit`):** PASS (0 errors).
- **Domain tests (`npx tsx --test src/domain/__tests__/*.test.ts`):** **74/74 pass, 0 fail** (67 existing + 7 new suites in [src/domain/__tests__/institutional.test.ts](../src/domain/__tests__/institutional.test.ts) covering workspace/permission separation, Journeys A/B/C, TOR upload & rubric approval reuse for HR, Academic verification/issuance/partnerships, and institution-scoped analytics).
- **Production build (`npm run build`):** PASS (`vite build`, PWA `precache 23 entries (2344.61 KiB)`).
- **Playwright verification (Headless Chrome against `http://127.0.0.1:4173/`):**
  - **0 console errors, 0 page errors.**
  - Verified all six workspaces: Personal, Organisation HR (Cedar Bridge — Journey A steps 1–5 + EN/FR toggle), Organisation Bidder (Kigali Advisory), Recruitment Agency (Northfield — Journey B, matrix, private readiness), Academic Institution (Horizon Skills Institute — switched via header Account & Workspaces menu), Procurement Agency (GLPA — Journey C matrix showing `7.36 / 24`), and Operator Console.
  - Mobile `390×844` Academic Institution layout: `overflow: 0px`.

### Screenshots
- ![Account & Workspace Switcher (EN)](../screenshots/institutional-workspaces/07b-workspace-switcher-menu.png)
- ![Organisation HR — Evaluation Matrix (EN)](../screenshots/institutional-workspaces/04-org-hr-step3-matrix.png)
- ![Organisation HR — Reports & Analytics (FR)](../screenshots/institutional-workspaces/07-org-hr-fr.png)
- ![Recruitment Agency — Private Bid Readiness (EN)](../screenshots/institutional-workspaces/11-recruitment-readiness.png)
- ![Academic Institution — Horizon Skills Institute (EN)](../screenshots/institutional-workspaces/08-academic-horizon.png)
- ![Procurement Agency — Evaluation Matrix (EN)](../screenshots/institutional-workspaces/13-procurement-matrix.png)
- ![Operator Console — Platform Operations (EN)](../screenshots/institutional-workspaces/16-operator-console.png)
- ![Academic Institution — Mobile 390×844 (EN)](../screenshots/institutional-workspaces/18-academic-mobile.png)

## PR #5 Final Correction Pass

**Previous reviewed head SHA:** `b0d9301b05e77118e8e6ce79126f8c637e8b2733`  
**Correction implementation SHA:** `b4288c91cf386e5393af6cdcfee7f8afcb97e972`

1. **Consistent suspension & authority guards (`src/domain/institutional.ts`, `src/domain/evaluation.ts`):**
   - Added `hasActiveInstitutionalAccess()` and tightened `hasInstitutionalPermission()`, `hasInstitutionalPermissionRaw()`, `listInstitutionAssignments()`, `createInstitutionalAssignment()`, `getSharedShortlistPreview()` (both owner and client sides), `getInstitutionalMatrix()` (non-procurement), `getInstitutionalEvidenceReview()` (non-procurement), `getInstitutionAnalytics()`, and `getAcademicWorkspaceProjection()`.
   - Every check now enforces non-visitor, non-operator, active platform account (`isPlatformAccountActive`), approved organisation claim (`claimStatus === 'approved'`), active membership (`authorityStatus === 'active'`), and active recruitment partner access (`!isPartnerAccessSuspended`).
2. **Immutable versioned client-safe shortlist shares (`src/domain/evaluationTypes.ts`, `src/domain/institutionalTypes.ts`, `src/domain/institutional.ts`, `src/views/InstitutionalEvaluationWorkspace.tsx`):**
   - `shareInstitutionalShortlistWithClient()` now captures a frozen snapshot (`versionNumber`, `rubricVersionId`, `rubricVersionNumber`, `capturedRows`) at share time via `buildClientSafeShortlistRows()`.
   - Subsequent edits to the agency's live shortlist never alter existing shares; revoking a share blocks previews with `shortlist_share_revoked`; creating a new share produces the next version (`v2`, etc.).
   - Private notes, scores, and readiness estimates remain strictly excluded (`includesPrivateNotes: false`, `includesPrivateEstimates: false`).
3. **Per-submission weighted procurement matrix (`src/domain/institutionalTypes.ts`, `src/domain/institutional.ts`, `src/views/InstitutionalEvaluationWorkspace.tsx`):**
   - Added `SubmissionMatrixSummary` and `submissionSummaries` on procurement `InstitutionalMatrixResult`.
   - Each competing submission displays its own weighted total (`Kigali Engineering Advisory v2: 7.36 / 12`, `Nyanza Infrastructure Partners v1: 0.00 / 12`) with `totalPossibleWeight` reflecting a single rubric (`12`), never summed across competing bids (`24`).
   - Assignment-wide counts remain aggregated (`openMandatoryGaps: 7`, `pendingVerifications: 2`, `vacantPositions: 1`, `vacantWeight: 2`, `fullyCompliantCount: 2`).
4. **Sidebar footer & mobile nav polish (`src/components/AppShell.tsx`, `src/views/InstitutionalEvaluationWorkspace.tsx`):**
   - Sidebar footer now displays the active institution context's role and org name (`Partnerships & Records Lead · Horizon Skills Institute`) instead of a static persona summary.
   - `AcademicWorkspaceView` hides its inner horizontal tab bar below `md` (`hidden md:flex`) so mobile `390×844` renders a single navigation strip.

### Correction Pass Verification
- **Typecheck (`npx tsc --noEmit`):** PASS (0 errors).
- **Domain tests (`npx tsx --test src/domain/__tests__/*.test.ts`):** **76/76 pass, 0 fail** (including new tests for all three suspension layers — account, recruitment partner operational access, and single membership — plus immutable versioned shortlist share snapshot, revoke, and re-share, and two-submission procurement scoring).
- **Production build (`npm run build`):** PASS (`vite build`, PWA `precache 23 entries (2348.86 KiB)`).
- **Targeted Playwright check (Headless Chrome at `http://127.0.0.1:4173/`):** **10/10 passed, 0 console/page errors**:
  - Procurement EN: `Weighted results per competing submission`, `Kigali Engineering Advisory v2: 7.36 / 12`, `Nyanza Infrastructure Partners v1: 0.00 / 12`, no summed `/ 24`.
  - Procurement FR: `Résultats pondérés par soumission concurrente`, `7.36 / 12`.
  - Academic Horizon desktop: sidebar footer shows `Horizon Skills Institute` and omits `Cedar Bridge`.
  - Academic Horizon mobile `390×844`: `0px` horizontal overflow, `1` visible nav strip.

### Correction Pass Screenshots
- ![Procurement Matrix per Submission (EN)](../screenshots/institutional-workspaces/pr5-procurement-matrix-per-submission-en.png)
- ![Procurement Matrix per Submission (FR)](../screenshots/institutional-workspaces/pr5-procurement-matrix-per-submission-fr.png)
- ![Academic Horizon Sidebar Footer (Desktop)](../screenshots/institutional-workspaces/pr5-academic-horizon-footer-desktop.png)
- ![Academic Horizon Mobile Deduplicated Nav (390×844)](../screenshots/institutional-workspaces/pr5-academic-mobile-deduped.png)

## Remaining Limitations & Items for Founder Review
- The two minor visual polish items noted in the initial v0.3.0 pass (sidebar footer for multi-institution personas and duplicated mobile tab bar on Academic Institution) are resolved in `b4288c91cf386e5393af6cdcfee7f8afcb97e972`.
- All persistence is browser-local synthetic data (`localStorage`); production auth, multi-tenant authorization, server-side audit immutability, and real file storage remain future engineering scope.
- Pricing, subscriptions, and payments remain intentionally out of scope.
- **Founder decisions requested:**
  1. Confirm the six-workspace taxonomy and removal of **Evaluations** as a standalone workspace.
  2. Confirm whether **Academic Institution** verification should default to individual-controlled `private` for newly issued credentials (as implemented).
  3. Confirm whether **Recruitment Agency** client-shared shortlist previews should remain score-free and estimate-free by default.
