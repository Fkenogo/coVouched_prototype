# HOV-01 — EV-001 Candidate Detail View and Remaining Evidence Gaps

Synthetic prototype only. **Next owner: Technical Lead** (assessment, then the Founder walkthrough).

| Status | |
| --- | --- |
| Implementation | Complete for this assignment, with the limitations below |
| Independent review | R2 accepts `d853b2b`, on condition that limitation 1 is knowingly accepted |
| Founder acceptance | Not given, not claimed |
| Merge | Not merged |
| Deployment | Not deployed |
| D14 | Draft in coVouched PR #9. Not approved, not touched |

The previous handover is this file at commit `af9dc02`.

## START-01 receipt (recorded before implementation)
Observed 2026-12-24. Result: **pass.**

| Item | Observed |
| --- | --- |
| Starting SHA | `af9dc02cf32e19c98068032b7b70f7bd072c0cc6`: local, remote branch and PR #8 head (expected) |
| `origin/main` and merge base | `fa8ba041d208e36e70809a8cc43f9eb45fd1fbf8` (unmoved) |
| After reviewed code `508bc22` | documentation and screenshots only (verified) |
| PR #8 | open, mergeable, base `main` |
| Worktrees | one |
| Protected dirty files | `dev-dist/sw.js`, `package-lock.json`, `.claude/` (left uncommitted) |
| Preview | `127.0.0.1:4191`, bundle `index-C-2tBEYn.js`. A dev server on 3010, not started by this work, left alone |
| Limitation | no AGENTS.md or CLAUDE.md in this repository |

## Candidate
- **Final code SHA:** `d853b2ba72bdd0dfe8e0ecf50293de4dfa5d2f97`
- **Branch head:** the commit adding this handover and screenshots; no source change after the final code SHA
- **Preview:** local, `http://localhost:4191` (`covouched-preview`), bundle `assets/index-DP6l6AnZ.js`

## What changed
No URL route exists or was added. Screen affected: team evaluation (matrix and the new candidate detail).

| Item | Result |
| --- | --- |
| One **View details** action | Replaces Open and Dashboard. Opens candidate-and-role detail with tabs Summary, Requirement assessment, Work Passport, Experience, Review history. The inline panel is gone. Back restores filter, scroll and focus. The separate score chart was removed (scores are in Requirement assessment) |
| Reviewer controls | Offered only to a viewer who may record; others see a note. Domain checks unchanged |
| Certificate standing | A change (up or down) marks the result for reassessment, removes the score and dependent decisions, holds approval, and is kept out of new drafts' panel decisions. Seeded submitted certificates that overstated their standing were corrected |
| Reviewer text | New evaluations, decisions, notes and reports record what they rested on and are withheld on exactly that. Text written after a clean reassessment shows. Stored history is unchanged |
| Older saved data | The app shows a stale-data notice with **Download a copy** and **Reset demo data**. Nothing is read or overwritten until reset |

Files: `App`, `components/CandidateEvidenceDashboard`, `components/StaleDataNotice` (new), `views/TeamEvaluationWorkspace`, `services/persistence`, `domain/{evaluation, evaluationTypes, evaluationFixtures, teamEvaluation, teamReport}`, `domain/__tests__/candidateDetail.test.ts` (new).

## Verification on the final code
| Check | Result |
| --- | --- |
| Lint | `npm run lint` passes. It is only `tsc --noEmit`; there is no separate linter |
| Type check | `tsc --noEmit` passes |
| Domain tests | 281 / 281 |
| Production build | `npm run build` passes |

**Browser:** headless Chromium 153.0.8010.12, scripted, bundle `index-DP6l6AnZ.js`.

| Check | Viewport | Result |
| --- | --- | --- |
| Matrix, all five tabs, arrow / Home / End keys, back | 1360×900 EN | pass |
| Scroll position restored after back | 1100×420 | pass |
| One person in two roles; two submissions | 1360×900 | pass |
| Authorised and unauthorised reviewer | 1360×900 | pass |
| Certificate change, then attempted approval | 1360×900 | blocked, pass |
| Withdrawal, reassessment, review history | 1360×900 | pass |
| Stale saved data: notice, copy, reset, reload | 1360×900 | pass |
| Detail view FR desktop; FR and EN mobile | 1360×900, 390×844 | pass, no horizontal page overflow |
| Earlier journeys: records, sharing, grant and withdrawal, suspension, French forms | 1360×900, 390×844 | pass, no console errors |

Certificate changes and some withdrawals were made by editing saved data, because no screen edits a seeded certificate. **CSV and report** after withdrawal carry neither the old reason, the withdrawn record nor an email address. Screenshots: `screenshots/ev-001-candidate-detail/`.

## Independent review
R2 by a separate agent with no edit rights; code reading, tests and its own probes, no browser. It rejected `36132f3` (removed-member text, contribution-only withdrawal, stale refs, certificate upgrade, stale panel result) and `4aa3da2` (clean text withheld when no evidence was left; a withdrawn certificate title reappearing), and accepted `0c7cf4a`. and then the final code `d853b2b`, subject to limitation 1. In its own archive copy it saw type errors confined to test files; the project's command in this repository exits clean.

## Automated security review findings
| Finding | Disposition |
| --- | --- |
| Dependencies dropped at write time; coordinator note check skipped when unnamed | Fixed |
| Withdrawn certificate named after a standing change; run standing and decision dependencies handed to the matrix | Fixed |
| Empty dependency list treated as clean | Fixed for the older workspaces. An evaluation run with no evidence still counts as clean, so clean reassessment text shows |
| Evidence of removed entries and superseded bids is recorded only if readable when text is written | **Not changed, deliberate.** See limitation 1 |

## Remaining risks and limitations
1. **Decision for the Technical Lead or Founder.** Evidence that only a removed member or a superseded bid version held, already withdrawn when a later note is written, does not withhold that note. A reviewer who saw it earlier could repeat it from memory; the earlier build withheld such a note. Withholding instead would block every later note on that evaluation. A middle option is a warning when writing it.
2. Older procurement and institutional workspaces have no reassessment button, so a certificate hold on a submitted bid clears only with a new bid version.
3. Text written after a withdrawal but before reassessment is withheld as soon as it is saved, without prompting the reviewer to re-evaluate first.
4. Text recording no dependencies (older data) uses the coarser person-and-bid rule. Free text about another person written under a different subject cannot be detected.
5. The tab list scrolls sideways on narrow screens with no visual cue.
6. Report drafts do not lapse when reviewers later change the rubric, assessments, decisions or clarifications.
7. A suspended person can still give a personal supervisor, client or peer confirmation. Peer-based eligibility is unchanged. Opening an approved report without export permission gives no message.
8. Exports include the invitation address the buyer typed for an awaited person.
9. Not tested: screen readers, real devices, Safari, Firefox.

## Founder walkthrough
All data is fictional. Open `http://localhost:4191`; if the stale-data notice appears, select **Reset demo data**.

1. As **Diane Uwase**, use **Switch workspace** to choose the Procurement Agency, select `DEMO-WALKTHROUGH`, open **Evaluation matrix**. Expect 37.5 / 100.
2. Select **View details** on a candidate; move through the five tabs; use **Back to matrix**.
3. As **Aline**, in **Requests**, withdraw sharing for `EV-2026-0001`. As Diane, check the matrix (25.5 / 100), her detail view and the CSV.

**Recommended next action:** Technical Lead assesses this candidate, decides limitation 1, then runs the Founder walkthrough.
