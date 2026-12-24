# HOV-01 — EV-001 Evidence Trust and Privacy Corrections

Synthetic prototype only. **Next owner: Technical Lead** (assessment, then the Founder walkthrough).

| Status | |
| --- | --- |
| Implementation | Complete for this assignment, with the limitations below |
| Independent review | R2 accepts `508bc22` (static reading) |
| Founder acceptance | Not given, not claimed |
| Merge | Not merged |
| Deployment | Not deployed |
| D14 | Draft in coVouched PR #9. Not approved |

The previous handover is this file at commit `807ba7f`.

## START-01 receipt (recorded before implementation)
Observed 2026-12-23 19:24 CAT. Result: **pass.**

| Item | Observed |
| --- | --- |
| Branch and HEAD | `feat/passport-creation-v033`; local = remote = PR #8 head = `807ba7ffd76291e53e5c9c4818ebdb541467fa79` (expected) |
| `origin/main` and merge base | `fa8ba041d208e36e70809a8cc43f9eb45fd1fbf8` (unmoved) |
| Ancestry | reviewed code `df73fff` is an ancestor; no source change after it |
| PR #8 | open, not draft, mergeable, base `main` |
| Worktrees and stashes | one worktree, no stash |
| Protected dirty files | `dev-dist/sw.js`, `package-lock.json`, `.claude/` |
| coVouched PR #9 (D14) | open, draft, head `146266e3bbdfe86419cd949b8e58b60d3a002b67` |
| Preview | `127.0.0.1:4191`, bundle `index-H9yJuGeb.js` (build of `df73fff`). A dev server on 3010, not started by this work, is left running |
| Limitation | no AGENTS.md in this repository |

## Candidate
- **Starting SHA:** `807ba7ffd76291e53e5c9c4818ebdb541467fa79`
- **Reviewed code SHA:** `508bc22e79abc6df846ce3325683266104a22ca0`
- **Final branch HEAD:** the commit adding this handover and screenshots; no source change after the reviewed SHA
- **Preview:** local, `http://localhost:4191` (`covouched-preview`), built from the reviewed code, bundle `assets/index-C-2tBEYn.js`
- **History note:** `b404e17` fails three domain tests; `f9cc139` replaces it. The handover first pushed at `0a67a88` reviewed `f9cc139`; later security findings led to the fixes above it.

## The three recorded findings and suspension
| Item | Resolution |
| --- | --- |
| Holder-chosen verifier relationship counted as independent | The verifier must state: supervised, client, or colleague. Only supervised and client count; colleague is stored as peer. Older confirmations with no statement count at peer level. No one can confirm their own record |
| Withdrawn contribution recoverable | Matrix, dashboard, results, reasons, history, audit, submissions and exports are redacted. Affected scores are removed until re-evaluated. Stored history is unchanged. Earlier procurement projections carry no team-workspace fields, shortlist evidence, invitation data, draft fingerprints or withdrawn submitted evidence. Older reports, assessments and decision reasons withhold reviewer text about withdrawn evidence; stored copies are unchanged. A deleted record counts as withdrawn |
| Older snapshots not flagging revocation | Revoked, expired or invalidated confirmations flag reassessment and hold approval, even when a peer confirmation survives. Submissions are not rewritten |
| Suspension left verification authority | Membership and representative suspension both remove confirming and offer-issuing authority, including for earlier invitations. Earlier confirmations are marked and stay marked after restoration |

The earlier (procurement and institutional) report approval now also holds for lapsed or unreadable evidence, and asks for a new draft when the bids, shortlist or a certificate's standing changed since drafting.

Dashboard: mandatory requirements, outstanding verification and score come first; contribution, records, calculator and decisions are collapsible; "Back to matrix" keeps the selected evaluation and filter. The matrix table, cards and filters are unchanged.

## Changed files and screens
Domain: `contribution`, `evidence`, `evaluation`, `evaluationTypes`, `teamEvaluation`, `teamReport`, `transitions`, `orgAuthority` (new), `orgSettings`, `operatorExtended`, `types`, `fixtures`, `index`. Also `services/persistence`, `i18n/dictionary`, `views/RequestsView`, `views/TeamEvaluationWorkspace`, `components/CandidateEvidenceDashboard`, and tests `trustCorrections` (new) and `passportEvidence`.

No URL route was added. Screens affected: Requests (verifier), team evaluation matrix, evidence dashboard, Report and Audit, and report approval in the earlier workspaces.

## Verification on `508bc22`
**Automated:** `tsc --noEmit` (the lint and type check) clean; domain tests 269 / 269; `npm run build` OK.

**Browser:** headless Chromium (Playwright 1.63), scripted, build `index-C-2tBEYn.js`.

| Check | Viewport | Result |
| --- | --- | --- |
| Create a record with primary and additional roles; invite; verifier cannot confirm before stating the relationship; field-by-field labels | 1360×900 EN; FR labels 390×844 | pass |
| Edit a record; CV import review | 1360×900 | pass |
| Shared link without and with contribution; public passport hides private contribution | 1360×900 | pass |
| Private grant, then withdrawal; matrix, dashboard, audit, CSV and report | 1360×900 | pass |
| Representative suspended before answering; restored; earlier confirmations stay invalid | 1360×900 | pass |
| French add-record and verifier forms | 390×844 | pass, no horizontal overflow |
| Buyer matrix, dashboard, back to matrix | 1360×900 EN | pass |
| Dashboard, report, settings in EN and FR | 1360×900 and 390×844 | pass, no overflow or console errors |
| Team evaluation approval and approved report | 1360×900 EN | pass |

**Downloads checked:** CSV and report show 37.5 / 100 (2 of 5 positions) before withdrawal and 25.5 / 100 (1 of 5) in the withdrawal journey. The test reason marked for withdrawal is absent. Exports include the invitation address the buyer typed for an awaited person.

**Domain tests only:** the older report, assessment and decision withholding, removed shortlist entries, legacy submissions, the earlier report-approval hold, membership suspension, direct calls that bypass the screens.

The main seeded procurement assignment projects in about 20 ms. Screenshots: `screenshots/ev-001-trust/`.

## Independent review
R2 by a separate agent with no edit rights, static reading only. It rejected `d2c411c`, `6c45081`, `46f897e`, `1db857e`, `a4ea462`, `77616c5`, `92d4e40`, `1372e1c`, `8ed3f2b` and `42ed737`; accepted `87d3787` with a condition, then `ae4c2aa`, `68e00e4`, `f9cc139`, `5f5d767`, `363cb82` and **`508bc22`: no defect.** It covered authority boundaries, redaction, legacy approval gates and suspension with pending invitations.

## Automated security review findings
| Finding | Disposition |
| --- | --- |
| Membership restoration revived a separately suspended representative | Fixed |
| Report draft could take a team decision as the latest ordinary one | Fixed |
| Approval hold skipped shortlist entries, hidden records and stale drafts | Fixed |
| Draft could pass after shortlist changes or new bids; certificates did not hold | Fixed |
| Certificate verification downgrade unnoticed | Partly: it retires an existing draft. A draft made afterwards shows the lower standing and is not held |
| Draft record omits rubric, assessments, decisions and clarifications | **Not changed.** Approval did not track these before this work. For the Technical Lead |
| (On `f9cc139`, high) Certificate standing comparison absent from change detection | **Not changed.** It was tried in `b404e17` and removed: seeded submitted certificates already sit below their recorded standing, so it held approvals that work today and failed three tests. See limitation 1 |
| (Medium) An acknowledged certificate downgrade could hide a later one | Concerns the removed `b404e17` code. The older change summary still omits the expiry date |
| Corrected decisions, submitted-change labels, earlier projections and draft fingerprints exposed withdrawn data | Fixed |
| Bidder and buyer projections carried invitations or shortlist data; deleted records still shown | Fixed |
| Older reports, assessments and decisions showed reviewer text after full or contribution-only withdrawal | Fixed, within limitations 4 to 6 |
| Removed shortlist entries: re-adding unlocked old text; the entries were handed to buyer views | Fixed for entries removed from now on |

## Remaining risks and limitations
1. **A certificate whose verification standing drops, with validity unchanged, is not flagged for reassessment.** It retires an existing report draft only; a later draft, or a team result already recorded, is not held. Fixing it needs the seeded certificate standings corrected first.
2. Report drafts do not lapse when reviewers later change the rubric, assessments, decisions or clarifications.
3. Earlier workspaces: no reassessment button outside procurement; a shortlist hold on a procurement assignment has no refresh action (remove the entry and redraft); the new errors show as raw keys.
4. **Reviewer text not tied to the affected person is not withheld:** report notes, approval notes, a decision's authority note, and remarks written under the firm or another subject. Reassessment entries keep the item labels and summaries captured when requested, and older institutional views still show stored snapshots.
5. **Withholding can outlast the problem:** decision reasons recorded after a clean reassessment stay withheld, as do later reasons about the same person in shortlists and the team workspace. Drafts created during a withdrawal keep the notice.
6. Shortlist entries removed before `42ed737` are gone from saved browser data, so re-adding that person can make earlier text readable again.
7. Saved browser data is not backfilled. Self-confirmations already saved still count, and drafts saved before these fixes may keep team reasons. Drafts made before this work must be redrafted. **Reset demo data** before the walkthrough.
8. A suspended person can still give a personal supervisor, client or peer confirmation. A pending invitation can be answered after restoration, as a new act.
9. Peer-based eligibility and scoring rules are unchanged.
10. Carried over: opening an approved report without export permission gives no message; passport activation preview does not summarise contributions.
11. Not tested: screen readers, real devices, Safari, Firefox.

## Founder walkthrough
All data is fictional. Open `http://localhost:4191` and select **Reset demo data** first.

1. As **Aline**, open **My Passport**, **Add work record**. Set a primary contribution role, add another, save.
2. On that record choose **Invite verifier**: pick Samuel, tick role title, dates and contribution roles.
3. As **Samuel**, open **Requests**. State your relationship, confirm only some fields. As Aline, check the field-by-field list.
4. As **Diane Uwase**, use **Switch workspace** to choose the Procurement Agency, select `DEMO-WALKTHROUGH`, open **Evaluation matrix**. Expect 37.5 / 100.
5. Open a **Dashboard**, expand the sections, use **Back to matrix**.
6. As Aline, in **Requests**, withdraw sharing for `EV-2026-0001`. As Diane, check the matrix (25.5 / 100), the dashboard and the CSV.
7. Reset. Set the **Sim Cedar Rep** control to Suspended and try to confirm as Samuel.

**Recommended next action:** Technical Lead assesses this candidate and decides on limitations 1 to 4, then runs the Founder walkthrough.
