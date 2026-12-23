# HOV-01 — EV-001 Evidence Trust and Privacy Corrections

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

---

<!-- previous handover below until replaced -->

# HOV-01 — EV-001 Work Passport Evidence and Buyer Analytics

Synthetic prototype only. **Not merged, not deployed. Founder acceptance is not claimed. D14 is not approved. Next owner: Technical Lead** (assessment, then the Founder walkthrough).

The previous handover is this file at commit `1fd9041`.

## START-01 receipt
Observed 2026-12-23, before editing. Result: **pass with explicit limitations.**

| Item | Observed |
| --- | --- |
| Branch and HEAD | `feat/passport-creation-v033`; HEAD = remote = PR #8 head = `1fd9041b01544ce1a07909078fed9965d993436f` (matches the expected HEAD) |
| `origin/main` and merge base | `fa8ba041d208e36e70809a8cc43f9eb45fd1fbf8` |
| Protected dirty files | `dev-dist/sw.js`, `package-lock.json`, `.claude/` (left uncommitted) |
| coVouched PR #9 | open, draft |
| Limitations | This repository has no AGENTS.md (the coVouched one was applied). MILEDGE-ECCL-005 was read from a local checkout and is marked an adoption candidate |

## Candidate
- **Starting SHA:** `1fd9041b01544ce1a07909078fed9965d993436f`
- **Reviewed code SHA:** `df73fff9a27413f6fa0d32b19277afe2b8686b5f`
- **Later commits:** this handover and screenshots only; not reviewed
- **Preview:** local, `http://localhost:4191` (`covouched-preview`), built from the reviewed code, bundle `assets/index-H9yJuGeb.js`

## Delivered
| Scope | Result |
| --- | --- |
| Contributions | Optional primary and additional roles and a short description on work records, with suggestions the holder confirms. Creation, add/edit, CV import review, My Passport, public and shared views. EN and FR. Existing records need nothing new |
| Verification scope | Verifiers confirm named fields and roles. Sources are labelled. Documents confirm no field. Only organisation, supervisor or client confirmations count towards requirements; a peer's is shown but does not count |
| Engine | Requirements map to permitted Passport fields. A confirmed duration needs confirmed dates. A contribution tag alone does not meet a mandatory contribution |
| Dashboard and calculator | Opened from the matrix: requirements, contributions, records and confirmation scope, timeline, score chart, reviewer decisions. Overlapping months count once |
| Report and Audit | Replaces the evaluation Settings tab: reviewers and conflicts, outstanding items, approval by an assigned approver, preserved reports, CSV and report exports |
| Organisation settings | Sidebar entry: profile, members and access, synthetic billing. No payment or subscription enforcement |
| Sharing | Permission is per position. Contribution fields are included only where the holder's sharing covers them; an earlier private grant gains nothing |

The matrix table, summary cards and filters are kept.

## Behaviour to know about
1. A confirmation that recorded no field scope now claims no field. An organisation's own confirmation covers role title, organisation and dates.
2. Refusing or withdrawing one position's request leaves another position's grant standing (previous handover decision 2, now closed).
3. Approved reports re-check permission on each read and show results only once any evidence in them may no longer be read.
4. Re-evaluating a submitted bid drops confirmations and credentials that have since lapsed. It adds nothing new.
5. The walkthrough records are seeded; a browser with older saved data needs **Reset demo data**.

## Verification
On `df73fff`: `tsc --noEmit` clean, domain tests 252 / 252, `npm run build` OK.

**Browser** (headless Chromium, scripted, on the reviewed build): add a record with contributions, send and answer a verification invitation, Passport labels (EN, and FR at 390 px), evidence dashboard, report and audit, organisation settings (EN and FR, desktop and 390 px, no horizontal overflow, no console errors in the buyer runs), approval (EN desktop). CSV and report downloads were saved and checked.

**Not covered in the browser:** CV import review, the creation flow, record editing, public and shared-link views, sharing settings screens, French add-record and verifier forms, private grant and withdrawal (domain tests only), screen readers, real devices, Safari, Firefox.

Screenshots: `screenshots/ev-001-evidence/`.

## Independent review
R2 by a separate agent with no edit rights, by static reading only (it ran no tests or app). It rejected `843b644`, `a499239` and `199fa0f`, accepted `956459c`, then accepted **`df73fff`: no blocker.** Automated commit security checks also raised findings, addressed in the same commits; one of those checks did not complete (API busy).

## Remaining limitations
1. Snapshots saved without the newer confirmation fields do not flag a lost organisation or client confirmation while a peer's remains; re-evaluating corrects them.
2. Suspending a member in Organisation settings does not remove their authority to verify records. This needs a product decision.
3. Opening an approved report without export permission does nothing and gives no message.
4. Passport activation preview does not summarise contributions.
5. Items 2 to 6 of the previous handover's remaining risks were not revisited.

## Open findings from the push security review
Raised after the push on the reviewed code. **Not fixed; for the Technical Lead to decide.**
1. **Verifier independence is what the holder says it is (medium).** The holder chooses "Supervisor or client" on the invitation, and the verifier does not affirm that relationship, yet it counts as independent. This is the prototype's existing invitation model; changing it is a product decision.
2. **Contribution redaction is incomplete (medium).** After permission for contribution fields is withdrawn, the fields are removed from the snapshot shown, but earlier results and reasons that mention a contribution role remain, and the submission data returned alongside is unredacted.
3. **Older submitted snapshots do not flag a revocation (medium).** Without recorded field scope, a revoked confirmation raises no "reassess" flag, so approval is not held until someone re-evaluates.

## Founder walkthrough
All data is fictional. Open `http://localhost:4191` and select **Reset demo data** first.

1. As **Aline**, open **My Passport**, **Add work record**. Set a primary contribution role, add another, describe it, save.
2. On that record choose **Invite verifier**: pick Samuel, relationship Client, tick role title, dates and contribution roles.
3. As **Samuel**, open **Requests** and confirm only some fields. As Aline, open the record's field-by-field list.
4. As **Diane Uwase**, use **Switch workspace** to choose the Procurement Agency, select `DEMO-WALKTHROUGH`, open **Evaluation matrix**. Expect 37.5 / 100, 1 of 3 fully compliant, 1 gap, 1 pending, 2 of 5 vacant.
5. Open Olivier's **Dashboard**. Look at the confirmation scope, the timeline and the score chart; accept the related experience with a reason.
6. Open **Report and Audit**: preview and download the report.
7. To approve: as Diane, record a decision on Esther's and Aline's open mandatory requirements; then as **Solange**, approve in Report and Audit.
8. Open **Organisation settings** from the sidebar.
