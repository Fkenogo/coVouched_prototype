# HOV-01 · Bidder workspace recovery · COU-WS-BID-001-RCV-001

## Recovery

[Recovery START-01](START-01-WS-BID-001-RCV-001.md) records authority and state before recovery edits. Work continued in `.claude/worktrees/ws-bid-001` on `feat/bidder-workspace-alignment` from `9116217da319eb45b398f67f9677000c582c5bcb`. The expected branch matched. The recovery ref points there. The preserved evidence archive and byte-compared extraction are in the local `coVouched-bidder-recovery.wp4VnW` checkpoint directory beside the repository. It contains the original untracked draft and 17 screenshots. The index and tracked source had no uncommitted changes. The earlier walkthrough and main checkout were excluded.

The original Bidder START-01 receipt was recorded after implementation began. The CORR-001 START-01 exception and PR #11 merge-authority record stand as recorded in the Buyer closure. This handover grants no retrospective approval.

The prior session yielded the original assignment, the complete initial R2 report and seven detailed automated findings. Its progress summary mentions eight automated findings. No eighth detailed scan entry or final R2 disposition on `9116217` was recovered. The follow-up review session ended at a usage limit. The initial R2 and automated findings are retained in the local checkpoint alongside the new review evidence.

## Source and implementation

The committed chain is `04fe59d → 730e77a → 8245640 → 9116217 → bb8d51f → e689179 → f1847a7`. The original four commits are preserved, and their exact SHAs are in START-01. Recovery successors implement:

- Shared shortlist and matrix withdrawal invalidates nomination, current preference and participation while retaining assessment, preference and communication history. CV erasure also withdraws the active nomination. Submission checks the current plan before capturing a new authorised snapshot.
- Closed assignment mutation guards cover shared evaluation, intake, draft bid exercises and report approval. Linked copies keep Buyer TOR and rubric authority fixed. Private preparation and shared team scoring remain available with the applicable permission.
- Readiness depends on current eligibility, reviewed requirements and confirmed participation. Proposed team, Overview and report counts use the same role plan. Submission continues to apply the existing disclosed-gap rules.
- The recipient answers their own enquiry. Participation and supporting-evidence enquiries keep separate references. Claiming invalidates simulated pre-claim interest and confirmation. Existing simulation is identified in the UI.
- Report lists project metadata. Opening and exporting a report check current evidence and contribution access and may return the retained outcome summary. The authorised historical submission snapshot is preserved.

Recovery source changes are in `src/App.tsx`, `src/domain/{bidder,bidderTypes,documentIntake,evaluation,teamEvaluation,teamReport,transitions}.ts`, `src/views/TeamEvaluationWorkspace.tsx` and `src/views/bidder/AssignmentView.tsx`. Regression changes are in `src/domain/__tests__/{bidderWorkspace,coVouched}.test.ts` and `scripts/verify-bidder.mjs`.

### Mutation inventory

| Operations | Boundary |
| --- | --- |
| Independent and linked creation, assignment metadata and lifecycle transitions | Assignment creation uses `assignments.manage`. Shared Buyer-style metadata/status commands refuse linked copies and closed firm records. Bidder completion/archive uses its own allowed stage transitions. |
| TOR upload, manual source, extraction, source-draft edits and rubric application | Document intake retains distinct `tor.manage` and `rubric.edit` gates. Commands that do both require both. Linked/closed records refuse intake mutations. |
| Requirements draft, edits, amendment, criteria, roles and approval | Shared team requirement creation/amendment rejects linked requirements. Shared rubric paths enforce the closed/linked guard with the existing edit/approve permissions. |
| Panel, reviewer conflict, assessment, final decision and reassessment | Buyer-style writes are guarded for linked/closed firm records. Private team evaluation and reviewer decisions use the shared team gate. |
| Candidate access request, shortlist, named awaiting-passport entries, withdrawal, related experience | Shared team mutation gate checks actor, workspace, permission and closure. Candidate sharing/withdrawal remains under the holder's authority. |
| Saved pool, CV draft, claim and review | Firm-bound saved and draft commands. Erasure removes draft evidence and active nomination references. Claim and withdrawal are separate from the firm assignment lifecycle. |
| Preference, participation and proposed team | Bidder editing gate and per-role selection. Enquiries check recipient provenance. Closed assignments retain read access to history. |
| Reports and audit | Bidder report creation and shared approval block after closure. Reads and authorised export remain available within current evidence scope. |
| Bid exercise, nominees, notes, nominee clarification and submission | Firm authority, lifecycle and existing submitted-exercise restrictions apply. Buyer clarifications retain their own authority and invitation window. Submission validates current nominees and captures a separate snapshot. |

### Original acceptance journeys

| Journey | Implementation and evidence | Evidence boundary |
| --- | --- | --- |
| A · Independent assignment | Browser creates an external assignment, selects contextual organisation and approves extracted TOR. Domain also checks no Buyer exercise is created. | Synthetic source. |
| B · Requirements-driven matching | Browser demonstrates separate communications and logistics results, filtering, explanations and evidence gaps. | Keyword, date and degree matching. |
| C · External CV | Browser loads synthetic samples, checks review and private save, then shortlists a draft. | PDF and DOCX parsing are outside this browser run. |
| D · Claim | Browser uses the sign-in claim entry and checks default privacy, ownership and firm editing denial. Domain exercises share scope, withdrawal and pre-claim provenance. | Simulated sign-in and delivery. |
| E · Saved Work Passports | Browser saves once and reuses the record on another assignment. Domain covers scope and duplicate safeguards. | Cross-firm negative case also covered in L. |
| F · Comparison | Browser evaluates three candidates in the shared matrix and checks preference ordering. Domain checks ranking and an ineligible high-score case. | Synthetic assessor decisions. |
| G · Alternative | Browser records first candidate unavailability, gets the alternative's own Requests answer and confirms. | Candidate communication simulated. |
| H · Readiness | Browser checks confirmed, pending, unreviewed and vacant outcomes. Domain checks reviewed positive readiness and mandatory shortfall. | Suggested criterion results remain labelled until reviewed. |
| I · Reports and history | Browser exports, completes and reopens historical evidence. Domain covers creation gate, withdrawal and report access. | English report payload. |
| J · Linked Buyer | Browser checks Buyer requirements read-only, matrix removal, stale submission rejection and renewed participation followed by authorised submission. Domain covers linked mutation and private material boundaries. | Buyer clarification safeguards also covered by domain tests. |
| K · Delegated access | Browser invites a search member, shows allowed and denied actions, then revokes access using controls. Domain checks permissions and suspension. | Prototype membership model. |
| L · Isolation | Browser switches firms and checks assignments, saved profiles, CV drafts and communications. Domain also checks matrix, search and reports. | Client-side prototype. |
| M · Buyer preservation | Browser opens Buyer evaluation, matrix, report and member management. Full domain suite exercises Buyer evaluation, permissions, reports and submission. | Original 80-check CORR-001 browser script was not recovered. This run covers representative Buyer UI rather than all historical scenarios. |
| N · Navigation | Browser checks eight approved routes, omitted legacy destinations and contextual organisation suggestion. Domain checks suggestion grants no authority. | Existing usage and billing simulation. |
| O · English/French responsive | English desktop journey plus French mobile overview, navigation and assignment tabs. | 1280×900 and 390×844 Chrome. No physical devices or native French review. |

### Reuse and status register

The shared Work Passport schema, evidence presentation, matching/evaluation criteria, TOR extraction, evaluation matrix, candidate Requests, report and audit projections, organisation picker, member settings, permissions and usage/billing remain the foundation. Linked Bidder submission reuses the Buyer-facing snapshot model. Firm-private CV records enter only the owning firm's projected view and are stripped before saving shared state. No second scoring engine was introduced.

| Workspace | Status |
| --- | --- |
| Buyer/Procurement | Founder-accepted under ACCESS-001, CORR-001 and PR #11. Recovery exercised relevant regressions. |
| Bidder/Consulting Firm | Stage 4 candidate for Technical Lead assessment and Founder walkthrough. Founder acceptance pending. |
| Recruitment Agency and Organisation/Employer | Existing implementations with shared-consumer smoke evidence. Future reuse includes matching, CV/claim, saved references, embedded evaluation, organisation suggestions and report snapshots. Acceptance remains outside this assignment. |
| Other workspaces | Acceptance remains as recorded in ACCESS-001 closure. |

## Verification, independent review and repository state

Application source candidate is `f1847a73cef04df95ff491ec6c0d20b4d073d3d1`. Commands are `npx tsx --test src/domain/__tests__/*.test.ts`, `npx tsc --noEmit`, `npm run build` and the browser procedure below. Domain suite passed 392/392. Typecheck and build passed. The build warns about bundle size and Vite config compatibility. The earlier script-fetch failure was not reproduced in the recorded successful runs. Its cause remains unconfirmed.

Independent reviewer `independent_r2` did not edit source. Review on `bb8d51f2d153e96ac9d3776bd6c3b0803ebd20b6` returned CHANGES REQUIRED (enquiry recipient, evidence-only acceptance, report list and per-record visibility, closed nominee clarification). Correction is `e6891792330c3bce726aabef37f1e4495154a1e0`. Re-review on that exact revision returned CHANGES REQUIRED (closed team report approval and contribution dependency withdrawal). Correction is `f1847a73cef04df95ff491ec6c0d20b4d073d3d1`.

Final review and repository return are tracked below. Remote main at recovery was `0cd8181367e643041a3f10fa15c033f3dbc14b69`. No merge or deployment occurred.

## Founder preview

Local candidate at `http://127.0.0.1:4197/#/sign-in` from the pinned `preview-final` checkout within the recovery directory. The served index matched its build byte-for-byte. SHA-256 build identifier for `dist/index.html` is `50bc32de456b1d11ff7f611bc498be9420961a2a6ac89e1305092653657d17a2`. From that checkout the restart command is `npm run build && npm exec -- vite preview --host 127.0.0.1 --port 4197 --strictPort`.

Open as Eric Mugisha. Use a fresh browser context or Reset demo data if a previous demo is present. `GLPA-2026-019` is the seeded linked communications assignment. For the independent journey create a synthetic Lake Water assignment and use the weighted sample TOR.

1. Create an assignment, enter a client and load the sample TOR. Extract, review and approve requirements.
2. Change the role in Candidate discovery. Inspect the evidence and gaps and save a Work Passport.
3. Open Saved Work Passports and load a sample CV in From CVs. Review it, save the firm draft and send a claim invitation. Use the sign-in claim route with the synthetic invite credentials to review ownership and visibility.
4. Shortlist, evaluate and open the comparison matrix. Review evidence, rank candidates and approach the leading candidate. Record unavailability and approach an alternative.
5. Switch to the alternative's persona and respond in Requests. Return to Eric, confirm the alternative and inspect readiness. Record mandatory reviewer decisions to make an eligible confirmed role ready.
6. Prepare, open and export a report. Complete the independent assignment and reopen its historical evidence. Use the linked fixture to demonstrate formal submission and the separation from private preparation.
7. Open Organisation, invite a search-only member and redeem the reference via sign-in. Return to Eric and revoke the permission.

Browser reproduction from the exact checkout:

```bash
BASE_URL=http://127.0.0.1:4197 PLAYWRIGHT_CORE=/path/to/playwright-core \
  node scripts/verify-bidder.mjs /path/to/screenshot-directory
```

The Technical Lead owns completion assessment. The Founder owns the Bidder walkthrough and acceptance. Existing open choices cover separate submission permission, CV retention/notice, an existing-account claim merge, and whether to extend library suggestions to other workspaces. Production deferrals include identity, authorisation and firm isolation, durable invitations and audit, secure retention and deletion, genuine CV parsing, search and delivery. The prototype uses synthetic data and local simulation for these workflows and billing.

## Final verification and R2 return

- Independent `independent_r2` disposition on `f1847a73cef04df95ff491ec6c0d20b4d073d3d1`: **PASS WITH NOTES**. Independent typecheck and 392/392 domain tests passed. The reviewer confirmed the shared report approval lifecycle guard, report access checks including contribution withdrawal, and revalidation of accepted participation. Browser evidence is author-run.
- The exact production build passed **90 browser checks, 0 failed, 0 console, page or network errors**. Reports include tests for a confirmed candidate removed through the matrix, stale submission blocked and fresh participation obtained before submission. Representative [screenshots](../screenshots/ws-bid-001) and the [browser log](WS-BID-001-browser-verification.txt) are retained.
- The [findings register](WS-BID-001-findings.md) records dispositions and evidence boundaries. The documentation/evidence successor retains byte-identical application and verification source. The PR body records the pushed head and remote verification separately from the reviewed SHA.

## Completion round: PR #12 review findings (2026-12-26)

This section supersedes the candidate, preview and verification figures above where they differ.

An automated review of PR #12 at `fcffff6` raised five findings that the recovery records did not cover. Each was reproduced by a failing domain test (PR12-1 to PR12-5), then fixed in `3525bb145c7bec7bd386dba808e90a81eeffe551`.

| Item | Result on `3525bb1` |
|---|---|
| Domain tests | 397 of 397 |
| Typecheck, production build | pass |
| Browser journeys (headless Chrome) | 90 of 90, no console, page or network errors |
| Independent R2 on `fcffff6..3525bb1` | **PASS WITH NOTES**, no blocking findings. The reviewer ran no browser checks. |
| Local preview | `http://127.0.0.1:4198/#/sign-in`, detached worktree `.claude/worktrees/ws-bid-001-preview`; build identifier (SHA-256 of `dist/index.html`) `cbdd019221a808317f40275578f222d0f9333f08338152e307eb150ed3a95a2c` |

Restart the preview from that worktree:

```bash
npx vite preview --host 127.0.0.1 --port 4198 --strictPort
```

Open R2 notes, not fixed:

1. A claimant who shares only with the firm is named to the buyer with `hasWorkPassport: true` and the note "Authorised public/shared Work Passport snapshot", although the buyer receives no evidence for them. No private evidence is sent. The wording should be corrected before this is shown as buyer-facing behaviour.
2. When preparing a submission only removes people, the screen still says the confirmed team was added.
3. A hand-added nominee without a passport flag, for the same person, is replaced and its attached note is not carried over. The current screens cannot create that case.
4. Languages reviewed at claim cannot be edited or removed one by one afterwards.

Process: the recovery run recorded a final R2 pass on `f1847a7`. The first reviewer's re-review of `9116217` was cut off by a usage limit and has no disposition.

For the Founder: "Role ready" now requires a recorded reviewer decision on each mandatory requirement, which answers the question raised in the first handover draft.
