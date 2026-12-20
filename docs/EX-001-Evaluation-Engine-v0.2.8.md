# coVouched EX-001 v0.2.8 — Work Passport Evaluation Engine

**Revision:** `coVouched-EX-001-v0.2.8`  
**Branch:** `feat/evaluation-engine-v028` (branched from merged `main` at `a340862`)  
**Product reference:** `coVouched-EV-001-Work-Passport-Evaluation-Engine.md` and `coVouched-EX-001-Prototype-Brief.md` §26 (in `coVouched` `origin/main`, PR #8 `b8c3c27`).

> [!IMPORTANT]
> Synthetic demonstration prototype only. No real CVs, confidential bids, production procurement decisions, payments, entitlements, candidate outreach or external API integrations are authorised or active.

## Summary of Changes

### 1. Domain Model & Seeded Workflows
- [src/domain/evaluationTypes.ts](../src/domain/evaluationTypes.ts): Typed evaluation model (assignments, versioned rubrics & amendments, panel members & conflicts of interest, evidence documents & snapshots, submissions, assessments, clarifications, candidate shares & evidence requests, reassessments, versioned reports, bidder exercises, operator governance flags, and commercial proposals).
- [src/domain/evaluation.ts](../src/domain/evaluation.ts): Deterministic evaluation engine including:
  - Separate buyer/procurement (`org-glpa`), bidder (`org-kigali-advisory`), partner employer-role (`org-northfield`), candidate, and operator metadata-only projections.
  - Rubric validation, locking, and versioned amendments preserving prior approved versions.
  - Panel assignment, conflict declarations (blocking conflicted reviewers from scoring), recusal, and reassignment.
  - Overlapping elapsed-month calculation (`calculateQualifyingMonths`) counting overlapping months once.
  - Mandatory compliance reported separately from weighted scores (`role weight × role score ÷ 100`).
  - Clarification controls preserving the original submission and restricting respondents to the target bidder.
  - Evidence change detection and formal reassessment without silently rewriting closed snapshots or approved reports.
  - Versioned report lifecycle (`draft` → `approved` → `superseded`) with Markdown and CSV export.
  - Metadata-only operator oversight summary and audited `evaluationFlag` command without access to confidential bids, notes or scores.
- [src/domain/evaluationFixtures.ts](../src/domain/evaluationFixtures.ts): Synthetic seed scenarios including:
  - `GLPA-2026-014` (Regional Cold-Chain Feasibility Study): multi-specialist + firm/proposal evaluation, restricted financial envelopes, Grace Mutesi 21-month elapsed shortfall (vs 24-month threshold) and expired registration, Aline Ndayizeye org-confirmed tenure, non-passport alternative evidence (`Nadia Keza`, `Emmanuel Habimana`), competing bidder (`Nyanza Infrastructure Partners`) with missing mandatory registration (`missing_evidence`) and vacant role, and EV-001 illustrative arithmetic (`4 × 64 ÷ 100 = 2.56`).
  - `GLPA-2026-019` (Communications Campaign): receiving submissions, active private bidder draft exercise, and pending candidate share request (`aline`).
  - `GLPA-2026-007` (Kivu Basin Water Utility Business Model Review): approved rubric, staged quality-and-cost review with restricted financial gate.
  - `GLPA-2026-021`: draft TOR ready for extraction and human review.
  - `NTP-EMP-2026-04`: employer-role evaluation scoped to recruitment partner `daniel` with approved shortlist report.

### 2. UI Workspaces & Access Boundaries
- [src/views/ProcurementWorkspaceView.tsx](../src/views/ProcurementWorkspaceView.tsx): Buyer evaluation workspace (`buyer` Diane Uwase, `buyer-evaluator` Hassan Ndayishimiye, `buyer-approver` Solange Iradukunda) covering Assignments & TOR, Rubric, Panel & COI, Submissions & Financial Gate, Evidence & Scoring, Clarifications & Candidate Requests, and Decisions, Reassessment & Reports (with Markdown/CSV export). Enforces access-denied state for unauthorised personas.
- [src/views/BidderWorkspaceView.tsx](../src/views/BidderWorkspaceView.tsx): Private bidder workspace (`bidder` Eric Mugisha, Kigali Engineering Advisory) with exercise management, nominee/alternative preparation, firm/proposal documents, private internal notes, readiness self-check, nominee clarifications, buyer clarification responses, and explicit authorised snapshot submission. Enforces access-denied state for buyers, visitors and operators.
- [src/views/OperatorEvaluationPanel.tsx](../src/views/OperatorEvaluationPanel.tsx): New **Evaluations** tab in [src/views/OperatorConsoleView.tsx](../src/views/OperatorConsoleView.tsx) with metadata-only counts/status/rubric/report registers, audited governance flags, and commercial proposals (all `proposal_under_review`, core free, no price approved).
- [src/views/RequestsView.tsx](../src/views/RequestsView.tsx): Candidate evaluation evidence requests and scoped share grant responses without exposing panel notes or competitor bids.
- [src/components/AppShell.tsx](../src/components/AppShell.tsx), [src/components/DemoControlsBar.tsx](../src/components/DemoControlsBar.tsx), [src/App.tsx](../src/App.tsx): Added buyer/bidder personas and Evaluation workspace switcher while preserving Personal, Visitor, Organisation, Partner and Operator journeys.

### 3. Tests & Fixes
- Fixed `PersonaId` union indexing and `reportStatus` typing in `src/domain/evaluation.ts`.
- Added `evaluations` area/permission labels in `src/views/OperatorAccessPanels.tsx`.
- Fixed `organisationClaimProcessing` in `src/domain/operatorAnalytics.ts` so synthetic procurement orgs without claim submissions do not inflate the claim denominator.
- Updated `PROTOTYPE_VERSION` assertion in `src/domain/__tests__/coVouched.test.ts` to `coVouched-EX-001-v0.2.8`.
- Added 11 domain tests in [src/domain/__tests__/evaluation.test.ts](../src/domain/__tests__/evaluation.test.ts) covering seeded EV-001 arithmetic (`4 × 64 ÷ 100 = 2.56`), overlapping months, cross-workspace isolation, TOR extraction & rubric amendment, COI blocking & recusal, clarification safeguards, authorised submission snapshot, material edit change detection & reassessment, versioned report superseding & export, candidate evidence/share scoping, and operator metadata-only oversight.

## Verification
- Domain tests: `npx tsx --test src/domain/__tests__/*.test.ts` → **49 tests, 49 pass, 0 fail**
- Typecheck: `npm run lint` (`tsc --noEmit`) → **pass (0 errors)**
- Production build: `npm run build` → **pass (`precache 23 entries (2083.98 KiB)`, `dist/sw.js`, `dist/workbox-35e397ac.js`)**
- Browser preview walkthrough (`127.0.0.1:3000/`, 1280×900, fresh seeded `v0.2.8` localStorage):
  - Buyer (`Diane Uwase`): rendered `Great Lakes Procurement Authority`, `Evidence & Scoring` showed `64.00` and `2.56`.
  - Bidder (`Eric Mugisha`): rendered `Kigali Engineering Advisory` with `GLPA-2026-014` & `GLPA-2026-019`; switching to `Evaluations` showed `Procurement workspace access denied`.
  - Candidate (`Grace Mutesi`): `Requests` showed scoped `Evaluation evidence & share requests` with no competitor/score leaks.
  - Operator (`Alex Nkurunziza`): `Evaluations` tab showed `Assignment metadata register` with no bidder names or scores leaked; EN/FR toggle rendered `Registre des métadonnées de mission`.
  - Console logs: zero errors.
  - Note: Mobile viewport and exhaustive click-through of every form submission were not visually inspected in this pass.

## Known Limitations & Open Founder Decisions (EV-001)
- Browser `localStorage` holds synthetic demo data only; it is not a production security boundary.
- Exported Markdown/CSV files are client-side snapshots and previously downloaded copies cannot be recalled.
- Pre-existing untracked `package-lock.json` and modified `dev-dist/sw.js` remain excluded from the commit.
- Open Founder decisions carried from `coVouched-EV-001`:
  1. Initial procurement types for pilot scope.
  2. Rubric approval and amendment authority rules.
  3. Retention periods and deletion policies for closed evaluations and rejected bids.
  4. Disclosure rules for unsuccessful bidders and candidate feedback.
  5. Handling of non-passport applicants and alternative evidence equivalence.
  6. Financial evaluation opening stage scope and pricing/cost formula rules.
  7. Dispute and challenge processes.
  8. Commercial model validation (core free; optional institutional/bid workspace pricing remains unapproved).


## Review Corrections (PR #3)

Addressed all review findings on top of `a573d4f6f24947747c92157c86dfacbc0f72422a`:

1. **Bidder confidentiality**
   - Removed `evidenceScopeNote: n.internalNote` in `submitBidExercise()` ([src/domain/evaluation.ts](../src/domain/evaluation.ts)). Submitted nominees now carry a neutral scope note only.
   - `projectEvaluationAssignment()` also strips any stray `internalNote` field from nominees in stale stored state.
   - Private `exercise.internalNotes` and `exercise.alternatives` are never copied into buyer views, snapshots, reports or exports.

2. **Rubric version integrity**
   - Added optional `rubricVersionId` parameter to `getAssessmentsFor()` and `resolveAssessment()` in [src/domain/evaluation.ts](../src/domain/evaluation.ts).
   - `calculateSubmission()`, `buildReportContent()`, and [src/views/ProcurementWorkspaceView.tsx](../src/views/ProcurementWorkspaceView.tsx) now scope assessment lookups strictly to the active/applicable rubric version so old scores from v1 cannot carry over into amended criteria in v2 without reassessment.

3. **Evidence snapshot integrity**
   - Refactored `suggestEvidenceMatch()` in [src/domain/evaluation.ts](../src/domain/evaluation.ts) to read exclusively from `submission.snapshot.items` whenever a submission snapshot exists (instead of live `state.workRecords` / `state.credentials`).
   - Added `getSnapshotQualifyingMonths()` and wired [src/views/ProcurementWorkspaceView.tsx](../src/views/ProcurementWorkspaceView.tsx) to compute qualifying elapsed months from the submitted snapshot.
   - Post-submission edits to Work Passport records surface strictly through `detectEvidenceChanges()` and the formal reassessment workflow, leaving approved reports and their frozen evidence rows intact.

4. **Superseded submission versions**
   - Added `getCurrentSubmissions()` in [src/domain/evaluation.ts](../src/domain/evaluation.ts) excluding `late_rejected`, `withdrawn`, and superseded submission versions (`previousSubmissionId` / lower `versionNumber` for the same bidder & assignment).
   - Applied `getCurrentSubmissions()` in `projectProcurementWorkspace()`, `getOperatorEvaluationSummary()`, `buildReportContent()`, and [src/views/ProcurementWorkspaceView.tsx](../src/views/ProcurementWorkspaceView.tsx) (superseded versions are preserved in history and noted separately rather than counted as current bids).

### Regression Tests Added ([src/domain/__tests__/evaluation.test.ts](../src/domain/__tests__/evaluation.test.ts))
- `Regression: private bidder notes and alternative nominees never leak to buyer views, snapshots, reports or exports`
- `Regression: assessments and calculations are scoped to rubric version; amended rubric ignores old scores`
- `Regression: evidence matching and qualifying months use authorised snapshot; approved report stays frozen after passport edit`
- `Regression: superseded submission versions do not count as separate current bids in summaries or reports`

### Verification Results (Review Correction Pass)
- Domain tests: `npx tsx --test src/domain/__tests__/*.test.ts` → **53 tests, 53 pass, 0 fail**
- Typecheck: `npm run lint` (`tsc --noEmit`) → **pass (0 errors)**
- Production build: `npm run build` → **pass (`precache 23 entries (2086.81 KiB)`, `dist/sw.js`, `dist/workbox-35e397ac.js`)**
- Interactive preview walkthrough (EN/FR, fresh `v0.2.8` seed):
  - Answered `clar-glpa-014-1` as `bidder` → closed as `buyer` → advanced `GLPA-2026-014` to `approval`.
  - Recorded reasoned decision and approved `report-asg-glpa-feasibility-v1` as `buyer-approver` (`status: approved`, assignment `completed`).
  - Verified actual UI downloads:
    - `GLPA-2026-014-report-v1-approved.md` (`text/markdown`, **21,644 bytes**, contains `GLPA-2026-014`, zero private notes)
    - `GLPA-2026-014-report-v1-approved.csv` (`text/csv`, **14,932 bytes**, contains `GLPA-2026-014`, zero private notes)
  - Simulated live Work Passport edit on `wr-grace-lakeview` → verified `record change(s) detected` → clicked `Request reassessment` → `Open reassessment` → switched to `FR` (`Détection de changement et réévaluation`) while `report-asg-glpa-feasibility-v1` remained `approved`.
  - Verified Bidder workspace (`Kigali Engineering Advisory`) and Operator metadata-only Evaluations view in FR (`Registre des métadonnées de mission`, zero bidder/score leaks).
  - **Viewport note:** `preview_resize` was requested at `390×844`, but the embedded desktop preview pane reported `window.innerWidth: 1280` during evaluation, so narrow `390px` mobile CSS overflow could not be independently verified inside this browser pane.

### Screenshots
- ![Buyer Evidence & Scoring (EN)](../screenshots/evaluation-engine/01-buyer-scoring-en.png)
- ![Buyer Approved Report & Exports (EN)](../screenshots/evaluation-engine/02-buyer-approved-report-en.png)
- ![Buyer Reassessment (FR)](../screenshots/evaluation-engine/03-buyer-reassessment-fr.png)
- ![Bidder Workspace (EN)](../screenshots/evaluation-engine/04-bidder-workspace-en.png)
- ![Operator Metadata Register (FR)](../screenshots/evaluation-engine/05-operator-metadata-fr.png)
