# HOV-01 — EV-001 / EX-001 Team Evaluation Journey Alignment

Synthetic prototype only. **Not merged, not deployed. Founder acceptance is not claimed. Next owner: Technical Lead** (acceptance preparation, then the Founder walkthrough).

## START-01 receipt
Observed 2026-12-22, before editing.

| Item | Observed |
| --- | --- |
| Branch and HEAD | `feat/passport-creation-v033`, HEAD = remote = PR #8 head = `e0decce2f794aa489b2900a6fd59ce4adf302f34` (matches the expected start) |
| `origin/main` and merge base | `fa8ba041d208e36e70809a8cc43f9eb45fd1fbf8` (local `main` `aa28b7e` was 6 behind) |
| Worktrees, stash | one, none |
| Pull request | #8 open, mergeable, base `main` |
| Dirty files (left alone) | `dev-dist/sw.js`, `package-lock.json`, `.claude/` |
| Active entry points | `src/main.tsx` → `src/App.tsx` |
| Authority | coVouched `origin/main` `b8c3c276`: AGENTS.md, MP-001 v0.5, DR-001 D13, EV-001, EX-001 §26 |
| Preview at start | nothing listening on 4191; last handover bundle `index-D4Ta2LAb.js` |
| Verdict | PASS WITH EXPLICIT LIMITATIONS |

The team-only scope is recorded as D14 in DR-001 and a scope section in EV-001: draft PR https://github.com/Fkenogo/coVouched/pull/9 (not merged). Earlier decisions are kept.

## Candidate
- **Starting SHA:** `e0decce2f794aa489b2900a6fd59ce4adf302f34`
- **Reviewed code SHA:** `a72dd80ff5f4d3154989629b869bb7b92594b3a1` (later commits change documentation only)
- **Preview:** http://127.0.0.1:4191 (local, on the implementer's machine), bundle `assets/index-CJOCruFs.js`

## Delivered
- One **Create evaluation** step (assignment and TOR with documents and intake), upload or manual entry.
- Requirements extracted with source sections, editable, never inventing weights or mandatory status; compliance-only when there are no weights; approval locks a version.
- Proposed team from authorised Work Passports, one role each, with vacant and awaiting-passport states.
- Explicit evaluate action, traceable suggestions, reviewer decisions with reasons, versions and reassessment.
- Team Evaluation Matrix with evidence per row, CSV and report export.
- Panel and conflicts moved to Settings. The earlier full-bid screens remain behind a toggle.

Main files: `src/domain/teamTor.ts`, `teamSamples.ts`, `teamEvaluation.ts` (new), `evaluation.ts`, `evaluationTypes.ts`, `institutionalFixtures.ts`, `src/views/TeamEvaluationWorkspace.tsx` (new), `InstitutionalEvaluationWorkspace.tsx`, `ProcurementWorkspaceView.tsx`, `RequestsView.tsx`, `src/domain/__tests__/teamEvaluation.test.ts` (new).

## Test results
On `a72dd80f`:

| Check | Result |
| --- | --- |
| `npm run lint` (`tsc --noEmit`) | clean |
| `npx tsx --test src/domain/__tests__/*.test.ts` | 188 / 188 |
| `npm run build` | OK |
| Browser smoke (recruitment): create, approve, add, evaluate, matrix, run on `79057319`, one commit earlier | ran, no console errors |

## Browser coverage
Full A–J walkthrough was done on `aae9c9ef`, **before the review fixes**; it was not repeated on the final commit. Screenshots in `screenshots/ev-001-team/` are from that build, so some results may now read more cautiously.

| Area | Covered on `aae9c9ef` |
| --- | --- |
| A–J, TOR without weights | procurement, EN desktop |
| TOR with explicit weights (role score 82/100) | recruitment, EN desktop |
| Consulting partner | creation screen only |
| Employer / HR | domain tests only |
| French | desktop matrix; 375 px matrix, create, requirements, team, settings |
| English mobile | not separately checked |
| Real file upload, DOCX/PDF extraction | not exercised |

No screen-reader, real-device, Safari or Firefox testing.

## Independent review
R2 review by a separate agent with no edit rights, in six rounds; the defects it confirmed were fixed. Verdict on `a72dd80f`: **no blocker or high defect; accept with the open issues below.** It did not check the browser UI, DOCX/PDF extraction, submitted-bid withdrawal or new submission versions. Findings from the automated commit security scan were also addressed.

## Open issues
1. **Medium:** non-degree "Master" titles (for example "Scrum Master certification", "Master Electrician") read as Master's level, and "Driving licence" as bachelor level. One could meet a degree requirement if its title also matches the subject.
2. **Low:** team decision rationale (not passport evidence) still appears in the earlier report's panel list, the assignment projection and one earlier procurement view.
3. **Owner decision:** a conflicted panel member cannot evaluate or decide, but can still remove team members, amend requirements and approve a new version.
4. **Low:** the earlier shortlist screen shows no evidence for team-added members. Snapshots saved in a browser by `aae9c9ef` are not cleared; use **Reset demo data**.
5. **Low:** French broad phrases such as "gestion de projet" are ordinary keywords and do not go to review.
6. **Low:** requirements approved before these fixes need amending and approving again to get degree level and review flags.
7. TOR text stays in its source language; extraction is line-based and expects structured text; matching is by keyword, not semantic.
8. An assignment assessed only through the team screens cannot be moved to approval from the earlier full-bid screens.
9. A record added after a share was granted is not visible to procurement until shared again.

## Founder walkthrough
All data is fictional. Open the preview and choose **Reset demo data**.

1. As **Diane Uwase**, open the evaluation workspace. Step 1: enter a name and reference, load the sample TOR without weights, create and extract.
2. Step 2: check the three roles and source sections, then approve and lock.
3. Step 3: request passport access for Aline and Grace. Switch to each in the prototype controls, grant it in **Requests**, and switch back. Mariam's private passport is not listed.
4. Add Aline to the first role and evaluate, then Grace to the second. Leave the third vacant.
5. Step 4: open evidence from a row, record a decision (a reason is required), export CSV and the report.
6. As Aline, change a work record's dates. As Diane, see the change flagged and reassess; version 1 is kept.
7. As Aline, withdraw sharing: access shows as withdrawn and evaluation is refused.
8. For scoring, as **Daniel Okello**, repeat with the weighted sample TOR.
