# HOV-01 — COU-OP-ALIGN-002-PRE-001 Organisation Identity & Partner Relationship Correction

**Date:** 29 December 2026  
**Branch:** `fix/cou-op-align-002-pre-001`  
**Base branch (stacked PR target):** `docs/cou-op-align-002` (`79170c22b5adde5e6eacd51edf506f808c31169f`)  
**Functional commit:** `6c24e16285c5280fae41828e99a6569ffb5499ab`  
**R2 follow-up commit:** `cfc7904ad937012c438176dd0dac9967aa6104db`  
**Build asset:** `dist/assets/index-BFjfojv1.js` (459 ms, Vite v8.4.4)  
**Data revision:** `cou-op-align-002-pre-001`  
**Expenditure:** USD 0  
**Stage:** **Implemented, tested, independently R2 reviewed (`PASS` on re-check at `cfc7904ad937012c438176dd0dac9967aa6104db`). Stopped at Technical Lead review gate.**

---

## 1. START-01 / PRG-01 Receipt Summary

Full receipt: [START-01-COU-OP-ALIGN-002-PRE-001.md](START-01-COU-OP-ALIGN-002-PRE-001.md).
- `origin/main` = `e17df54a6c4813168260e2021875ef6c4b49d908`
- PR #17 head = `f563d10a91dfa16a1caaf419bbaec1f4c4f052b8` (ancestor of PR #18; accepted opportunity baseline `09ddcbbc0cbb421d4c359a87df96a48ade85ac07`)
- PR #18 head = `6ad2432127e6b19c78c686677983337bd38eef5b` (ancestor of PR #19)
- PR #19 head = `79170c22b5adde5e6eacd51edf506f808c31169f` (START FROM)
- All intervening commits since `09ddcbbc` are docs/screenshots only.
- Isolated worktree: `/Volumes/PRODUCTION/Projects/coVouched_prototype/.claude/worktrees/op-align-002-pre-001`.

## 2. Controller Reconciliation Status

- Programme Controller formal review on `COU-OP-ALIGN-002`: **PENDING** (no approval invented).
- Architecture & Decision Controller formal review on `COU-OP-ALIGN-002`: **PENDING** (no approval invented).
- Founder direction applied (29 December 2026): separate organisation classification & partner relationship prerequisite correction prior to Phase 1 Operator Console rebuild.
- No production identity architecture selected; no new operator permissions/roles; no authority expansion; no Alternative B shell/Directory/360 screen implementation.

## 3. Root Cause & Corrected Domain Model

### Root cause
The legacy boolean `Organisation.isPartnerWorkspace` was overloaded to mean (a) directory bucket exclusion, (b) partner relationship status, (c) eligibility for operator partner-suspension controls, and (d) access to shared firm workspace helpers (`projectPartnerWorkspace`, `addToPartnerShortlist`, `sendPartnerEnquiry`). Consequently:
- `org-kigali-advisory` (Kigali Engineering Advisory, a bidder firm with `isBidderFirm: true` and `workspaceType: 'organisation'`) carried `isPartnerWorkspace: true`.
- It was mislisted under **Partners** (not Organisations) and exposed an ineffective **Suspend partner access** control.
- Partner-suspension checks in `institutional.ts`, `evaluation.ts`, and `bidder.ts` only blocked `workspaceType === 'recruitment'`, leaving Kigali's bidder workspace accessible even when marked suspended.

### Corrected model (`src/domain/organisationIdentity.ts` + `src/domain/types.ts`)
Four concepts are now cleanly separated:
1. **Canonical organisation identity:** `Organisation.id` (single record; never duplicated for partner status).
2. **Organisation classification:** `getOrganisationClassification(org)` → `'employer' | 'academic' | 'procurement' | 'bidder' | 'recruitment'` (bilingual labels via `getOrganisationClassificationLabel`).
3. **Partner relationship:** explicit `Organisation.partnerRelationship?: { status: 'active'; scope: 'partner_workspace'; establishedAt?; noteEn?; noteFr? }`, checked via `hasPartnerRelationship(org)` / `isPartnerOrganisation(state, orgId)`. Legacy `isPartnerWorkspace` is demoted to a non-authoritative compatibility flag.
4. **Partner operational access status:** `getPartnerOperationalAccessStatus(state, orgId)` → `'not_applicable' | 'active' | 'suspended'`, and `isPartnerOperationalAccessBlocked(state, orgId)` which returns `true` **only** when a genuine partner relationship exists **and** its operational access is suspended.

Bidder firm workspace access (`projectPartnerWorkspace`, `addToPartnerShortlist`, `sendPartnerEnquiry`) is gated by `hasPartnerOrBidderWorkspace(org)` so Kigali retains its authorised bidder capabilities without being classified as a partner or exposing partner-suspension controls.

## 4. Implementation Scope & Changed Files

- **New domain module:** `src/domain/organisationIdentity.ts` (exported from `src/domain/index.ts`)
- **Domain types & fixtures:** `src/domain/types.ts`, `src/domain/fixtures.ts` (`org-kigali-advisory` has `isPartnerWorkspace` removed; `org-northfield` and `org-riftvalley` carry explicit `partnerRelationship`)
- **Permissions & access enforcement:** `src/domain/permissions.ts`, `src/domain/projections.ts`, `src/domain/institutional.ts`, `src/domain/evaluation.ts`, `src/domain/bidder.ts`, `src/domain/transitions.ts`, `src/domain/opportunities.ts`, `src/domain/employer.ts`, `src/domain/operatorExtended.ts`, `src/domain/operatorAnalytics.ts`
- **Browser-local compatibility:** `src/services/persistence.ts` (`DATA_REVISION = 'cou-op-align-002-pre-001'`, `normaliseOrganisationIdentity`, `normalisePartnerAccessSuspended`)
- **Minimal UI consistency:** `src/views/OperatorConsoleView.tsx`, `src/views/OperatorNetworkPanels.tsx`, `src/views/OperatorOnboardingPanels.tsx`, `src/views/OperatorAccessPanels.tsx`, `src/views/MemberDirectory.tsx`, `src/views/PartnerWorkspaceView.tsx`, `src/views/OrganisationDirectoryView.tsx`, `src/views/OrganisationWorkspaceView.tsx`, `src/views/InstitutionalEvaluationWorkspace.tsx`
- **Tests & browser verification:** `src/domain/__tests__/organisationIdentity.test.ts`, `scripts/verify-org-identity.mjs`
- **Exclusions respected:** no Alternative B shell, no Directory/360 rebuild, no new permissions/roles, no CI/infra changes, no production DB/auth/billing.

## 5. Accepted Behaviour Preserved

- All customer workspaces preserved (`personal`, `employer`, `recruitment`, `procurement`, `bidder`, `academic`, `partner`).
- Structured opportunities (`09ddcbbc`), D49 confidential-client presentation consent, free-core boundary, public-only matching, and existing membership/role/authority checks preserved.
- English and French operator labels consistent across changed controls.
- No operator access added to private Work Passports, evidence, confidential applications, client identities, or evaluation content.

## 6. Test Results & Acceptance Criteria Matrix

### Executed checks
- **Typecheck (`npm run lint` / `tsc --noEmit`):** PASS (0 errors)
- **Production build (`npm run build` / `vite build`):** PASS (`dist/assets/index-BFjfojv1.js`, 459 ms)
- **Full domain test suite (`src/domain/__tests__/*.test.ts` on `6c24e16`):** **587/587 passed** (0 failed)
- **Targeted domain suites after R2 fixes (`organisationIdentity.test.ts`, `operator*.test.ts`, `workspacePermissions.test.ts`):** **54/54 passed** (0 failed)
- **Browser verification (`scripts/verify-org-identity.mjs` on `http://127.0.0.1:4241`):** **15/15 passed**, 0 console/page errors

### Acceptance criteria matrix (AC-01 – AC-15)

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| AC-01 | Kigali classified as bidder organisation, not partner | `organisationIdentity.test.ts` + browser check 02/04/07 | PASS |
| AC-02 | Kigali retains authorised bidder workspace access | `organisationIdentity.test.ts` + browser check 09 | PASS |
| AC-03 | Kigali does not expose partner-suspension action | `applyOperatorCommand` returns `error: 'target'` + browser check 04/08 | PASS |
| AC-04 | Northfield retains recruitment agency + genuine partner relationship | `organisationIdentity.test.ts` + browser check 03/04/08 | PASS |
| AC-05 | Single canonical organisation identity across views | `organisations.filter(o => o.id === 'org-northfield').length === 1` | PASS |
| AC-06 | Genuine partner suspension prevents partner operations | `organisationIdentity.test.ts` + browser check 05 | PASS |
| AC-07 | Alternate routes/entrypoints/commands cannot bypass suspension | Checked across `projections`, `institutional`, `evaluation`, `bidder`, `agency`, `opportunities`, `transitions` (incl. R2-03 fix) | PASS |
| AC-08 | Unrelated authorised org capabilities remain available | `organisationIdentity.test.ts` (`org-kigali-advisory`, `org-glbank`, `org-riftvalley`) | PASS |
| AC-09 | Restoration reinstates only applicable partner access | `organisationIdentity.test.ts` + browser check 05 | PASS |
| AC-10 | Unauthorised operators cannot suspend/restore partner access | `operator-support` & `operator-commercial` denied | PASS |
| AC-11 | Org, account, membership, and partner status remain distinct | `daniel` active, `claimStatus: 'approved'`, rep `active` during suspension | PASS |
| AC-12 | Legacy saved-state compatibility does not reintroduce defects | `DATA_REVISION` bump + `normaliseOrganisationIdentity` + `normalisePartnerAccessSuspended` | PASS |
| AC-13 | Existing customer workspaces/opportunities/D49 preserved | 587/587 domain tests pass | PASS |
| AC-14 | No new restricted data or permission exposure | Verified in R2 review item 5 | PASS |
| AC-15 | Changed EN/FR operator labels consistent | Browser checks 02–08 + R2 review item 9 | PASS |

## 7. Independent R2 Findings & Disposition

- **Reviewer:** Independent R2 Reviewer (read-only subagent `b2667715-53c1-4854-a154-fb8e351fff2e`)
- **Initial reviewed commit:** `6c24e16285c5280fae41828e99a6569ffb5499ab`
- **Initial verdict (`6c24e16`):** `PASS WITH NON-BLOCKING FINDINGS`
- **Re-check verdict (`cfc7904ad937012c438176dd0dac9967aa6104db`):** **`PASS`** (R2-01, R2-02, R2-03 all verified resolved, no new regressions)
- **Findings resolved in `cfc7904ad937012c438176dd0dac9967aa6104db`:**
  - `R2-01` (NON-BLOCKING): Gated `RepresentativeRow` mutation buttons, `GrantAuthorityForm`, and `ClaimReviewForm` in `OperatorOrganisationsPanel` on `!hasPartnerRelationship(org)` with a clear EN/FR read-only note directing operators to the Partners view.
  - `R2-02` (NON-BLOCKING): Removed unused `isPartnerAccessSuspended` import in `src/domain/projections.ts`.
  - `R2-03` (NON-BLOCKING): Added direct `isPartnerOperationalAccessBlocked(state, partnerOrgId)` guard to `removeFromPartnerShortlist` in `src/domain/transitions.ts`.
- **Informational notes carried forward (`INFO`):**
  - `R2-04`: `workDates.test.ts:115` still uses `!o.isPartnerWorkspace` in test fixture lookup.
  - `R2-05`: `normaliseOrganisationIdentity` uses `explicitRelationship ?? seedRelationship`.
  - `R2-06`: Pre-existing `BidderWorkspaceView.tsx:80` checks `activePerson?.partnerOrgId` (domain commands remain guarded by `isFirmMember`).

## 8. Verified Preview & Screenshot Evidence

- **Preview URL:** `http://127.0.0.1:4241`
- **Screenshots:** `docs/screenshots/cou-op-align-002-pre-001/`
  - `01-en-operator-overview.png`
  - `02-en-organisations-kigali-bidder.png`
  - `03-en-organisations-northfield-partner.png`
  - `04-en-partners-list-no-kigali.png`
  - `05-en-partners-northfield-suspended.png`
  - `06-en-accounts-eric-bidder.png`
  - `07-fr-organisations-kigali-bidder.png`
  - `08-fr-partners-northfield.png`
  - `09-bidder-workspace-preserved.png`

## 9. Proposed Integration Sequence (Planning Only)

1. **PR #17** (`feat/personal-workspace-alignment` → `main`) — opportunity acceptance baseline (`09ddcbbc` + closure docs)
2. **PR #18** (`docs/cou-op-align-001` → PR #17 branch) — Operator Console assessment
3. **PR #19** (`docs/cou-op-align-002` → PR #18 branch) — Experience decision package (pending Programme & Architecture & Decision Controller formal reviews)
4. **New PR #20** (`fix/cou-op-align-002-pre-001` → `docs/cou-op-align-002`) — this prerequisite correction

No merge, retargeting, branch deletion, or deployment is authorised.

## 10. Recommended Starting Point for Phase 1

After Technical Lead review, controller reconciliation, and separate Phase 1 authorisation, start Phase 1 (`Alternative B` shell + Overview/Needs Attention + Directory Organisations + read-first Organisation 360) from the head of `fix/cou-op-align-002-pre-001` (once integrated/authorised).

## 11. State Separation & Stop Condition

- **Implemented:** Yes (`6c24e16`, R2 fixes `cfc7904`)
- **Tested:** Yes (587/587 domain on `6c24e16`, 54/54 targeted on `cfc7904`, 15/15 browser)
- **Independently reviewed:** Yes (R2 `PASS` on re-check bound to `cfc7904ad937012c438176dd0dac9967aa6104db`)
- **Founder-accepted:** No (awaiting Technical Lead / Founder review)
- **Merged:** No
- **Deployed:** No

**STOP at the Technical Lead review gate.**
