# HOV-01 — COU-WS-ORG-IA-002 Workspace team access and usage refinement

Synthetic prototype only. **Next owner: Technical Lead / Founder** (assessment). No merge or deployment is implied.

| State | |
| --- | --- |
| Implemented | Final code `7e0d0839f7b984258bac7063dfff9f05f78280e3` on `feat/org-workspace-access-usage-prototype` |
| Tested | Type check, 338/338 domain tests, production build (`assets/index-Bkp7ComE.js`); browser checks below |
| Independently reviewed | Separate read-only agent, static review, no tests run by it. `9b5595a`: **FAIL**. Corrected, then **PASS** on `7e0d083` |
| Founder accepted | No |
| Merged | No |
| Deployed | No |

## START-01 receipt
Observed 2026-12-25. Gate: **pass.**

| Item | Observed |
| --- | --- |
| START FROM | `origin/main` = `9841795eff0dcc60f4015e728d2f849af5424bcc` (PR #9 merge commit), matching the assignment |
| Open PRs | none |
| Protected dirty files | `dev-dist/sw.js`, `package-lock.json`, `.claude/` in the main checkout, left untouched |
| Isolation | new worktree and branch from `origin/main` |
| Instructions | no `AGENTS.md` or `CLAUDE.md` in the repository |

The "Merged: No" rows in the older sections below describe the state when they were written; PR #9 is merged.

## Changed
- **Organization:** each member row shows name, Active/Suspended, role title, Administrator marker and a short access summary read from existing permissions (none while the membership or platform account is suspended).
- **Invite member:** name, email and one profile (Administrator, Evaluator, Approver). It creates a pending invitation in local demo state (`orgInvitations`), which can be cancelled. No email, account, membership or permission. Add and cancel require `manage.representatives`; duplicates are refused per organisation. Administration history records the profile, not the invitee's name.
- **Usage and billing:** the subscription-shaped plan summary is replaced by fictional demo consumption units (120 available, 35 used, 1–19 December 2026, three example lines). Billing contact is unchanged. Administrators only.
- **Overview:** "Recent evaluations", "Showing 3 recent of 5" from live data, and "View all evaluations".

Files: `src/domain/orgSettings.ts`, `types.ts`, `institutionalTypes.ts`, `src/views/OrganisationSettingsView.tsx`, `WorkspaceOverview.tsx`, this document and `screenshots/ws-org-ia-002/`.

## Role editing: deferred
Role titles are free text tied to fixed permission sets. Changing a role would either change what a member may do, which redefines permission semantics, or change only the label, which would misstate access. The existing administrator and suspend controls are unchanged.

## Checks on `7e0d083` (local production build, headless Chrome)
22 scripted checks passed, no page errors: invite validation, keyboard submit and cancel, persistence after reload, duplicate refusal, scoping to the organisation, no membership or representative change, profile errors kept outside the invite form, demo reset, billing contact save, non-administrator sees no billing, units, members or invitations, French, and no horizontal scroll at 375 px on the three pages. "View all evaluations" was checked for the buyer and, with a seeded synthetic evaluation, for the bidder. Only external requests seen: Google Fonts.

Not done: other browsers, real devices, screen reader. The suspended-platform-account line was reviewed but not exercised in a browser. No tests were added.

Screenshots in `screenshots/ws-org-ia-002/`: `before-*` from a build of `9841795`, `after-*` from `7e0d083`.

## Known limitations
- A member with a suspended platform account still shows the membership badge "Active" beside the access line saying none.
- Administration history shows action names and the profile key in English, and does not name the invitee.
- Invitation profiles are labels for the demo; they do not map to permission sets.
- Unit figures are fixed and do not respond to use.
- "Recent" means the last three in register order, as before.
- "Open · Evaluations" under Next actions still opens bid readiness first for the bidder, as before.
- No preview is accessible to the Founder; it ran only on the build machine.

# HOV-01 — COU-WS-ORG-IA-001 Shared organization workspace navigation

Synthetic prototype only. **Next owner: Founder** (preview and acceptance). No merge or deployment is implied.

| State | |
| --- | --- |
| Implemented | Final code `e7f0e7664fc47a74778929bdfdeffc4c041ad31e` on `feat/org-workspace-shell` |
| Tested | Type check, 338/338 domain tests, production build (`assets/index-B4FF8vG4.js`); browser checks below |
| Independently reviewed | Separate read-only agent, no write or shell access, static review. `9276696`: **FAIL** (institution sign-up skipped the Overview). Corrected, then **PASS** on `e7f0e76` |
| Founder accepted | No |
| Merged | No |
| Deployed | No |

## PR #8 and deferred limitations
PR #8 was merged to `main` at `3ed486addc5cb4761bc9417554a425455bca1091`. By Founder direction it is the prototype baseline with the limitations recorded below, and the remaining findings and policy questions are deferred to engineering. They are not settled product policy. This assignment changed none of them. The "Merged: No" rows in the sections below describe the state when they were written.

## START-01 receipt
Observed 2026-12-25. Gate: **pass.**

| Item | Observed |
| --- | --- |
| START FROM | `origin/main` = `3ed486addc5cb4761bc9417554a425455bca1091` (PR #8 merge commit) |
| DO NOT START FROM | `b40e0f1` (old PR #8 head), `24338de` (main checkout, behind) |
| PR #8 | merged 2026-12-25T07:33:06Z; 7 comments, 3 reviews; no CI in the repository |
| Other open PRs | none |
| Protected dirty files | `dev-dist/sw.js`, `package-lock.json`, `.claude/` in the main checkout, left untouched |
| Instructions | no `AGENTS.md` or `CLAUDE.md` in the repository |
| Preview | no existing preview used as evidence; new builds served locally |

## Changed
- Shared destinations: Overview (default on entry), Evaluations, Organization, Workspace settings, Usage and billing. Grouping is in `src/domain/workspaceNav.ts`.
- Other existing functions stay reachable: as sub-sections (private bid readiness, reports, partnerships, directory, audit history) or under **Workspace tools** (recruiter talent and onboarding tools, academic verification and issuance, legacy representative queues).
- The old organisation settings page is split into Organization (profile, verification status, members and access), Workspace settings (language and font, workspace administration and history) and Usage and billing (existing synthetic billing and a note on the consumption-unit direction).
- The recruiter landing page is now headed "Overview"; its content is unchanged.

## Browser checks (local build)
Buyer, evaluator, approver, bidder, HR, recruiter, academic and legacy representative landings and navigation; buyer evaluation to matrix and candidate details; institution sign-up entry as recruiter; English and French; 375 px width with no horizontal page scroll; keyboard focus and Enter on the navigation.

Console: "An unknown error occurred when fetching the script" appears on the local preview, as it did before this change. Cause not established. No failed requests once the server was up.

Screenshots: `screenshots/ws-org-ia-001/`, taken from the `e7f0e76` build.

## Known limitations
- Academic workspaces have no Evaluations destination, and the legacy representative has no Evaluations, Workspace settings or Usage and billing: no such function exists for them.
- Non-admins see Usage and billing with only the direction note and a restriction message.
- Language and font settings apply to the whole browser, not one organisation.
- Tests cover the grouping, not the entry paths in `App.tsx`.
- **No preview is accessible to the Founder.** It ran only on the build machine.

# HOV-01 — COU-PR8-CORR-001 Corrections after the whole-PR review

Synthetic prototype only. **Next owner: Founder** (decisions below, then whole-PR acceptance).

| State | |
| --- | --- |
| Implemented | Final code `5a847e120b6039fd81deff29421e54a75a13a689` |
| Tested | Type check, 334/334 domain tests, production build; browser checks as below |
| Independently reviewed | Two separate read-only agents, neither wrote code. Evidence: **PASS** on `5a847e1`. Privacy/drafts/claim: PASS WITH CONDITIONS (minor) on `5e2cd29`; its residuals were closed by `5370f9d` and checked in the evidence reviewer's final delta review |
| Founder accepted | Evaluation Matrix and the bounded legacy-history limitation only. **Not the complete PR** |
| Merged | No |
| Deployed | No |

Review PASS is not Founder acceptance.

## START-01 receipt
Observed 2026-12-25. Gate: **pass.**

| Item | Observed |
| --- | --- |
| Start SHA | `f5c6887e72c4175fb902800804a7681e33d3d8f4` (PR #8 head and remote branch) |
| `main` / PR base / merge base | `fa8ba041d208e36e70809a8cc43f9eb45fd1fbf8` |
| PR #8 | open, mergeable, no CI checks, 7 comments, 3 reviews |
| Other open PRs | none |
| Protected dirty files | `dev-dist/sw.js`, `package-lock.json`, `.claude/` in the main checkout, left untouched; work done in a separate worktree |
| Start from / not from | `f5c6887`; not `main`, not the stale local `24338de` |
| Preview | none running; only a localhost preview is possible from this machine |

End: the code SHA above plus this handover commit. PR head moved only by these commits; base unchanged.

## Findings

| Finding | Disposition | Evidence |
| --- | --- | --- |
| H1 skills or sector change | Fixed: stale, holds approval, a repeated edit is flagged again, not counted as withdrawn | `reviewCorrections.test.ts` |
| H2 private headline or location in search and shortlists | Fixed, including stored client shares (blanked on reading; blanked too when the person cannot be matched by name) | `reviewCorrections.test.ts`, browser |
| H3 draft edit drops contribution role and description | Fixed | test, browser |
| M2 replacement registrant inherits access | Fixed: permissions, grants, invitations, requests, partner bookmarks, relationships, credentials | test |
| M3 report detail after evidence becomes unreadable | Fixed; the stored report is unchanged | `candidateDetail.test.ts`, browser |
| M4 withdraw a completed certificate review | Exposed the existing owner operation; no new authority. Withdrawing a confirmed review also removes that standing. "Reviewed, did not confirm" wording clarified | browser (keyboard) |
| M6 "Not completed" shown as ongoing | Fixed, EN and FR | browser |
| M7 claim publishes unreviewed draft fields | Fixed; an already active passport is not touched | test |
| M8 claim action missing | Restored throughout creation | browser |
| Private passport on a shortlist | Fixed: name only | test |
| Older CSV formulas | Fixed in both exporters | test |
| Issuer / issue-date freshness | Fixed | `candidateDetail.test.ts` |
| Submitted bid, pending or declined **by name** | Fixed: no Passport evidence, in matrix, export, months, capture and preview; bid documents stay; stored snapshots unchanged | tests, browser |
| M1, M5, suspended-partner matrix access | **Unchanged, blocked** on the suspension decision | see below |
| French bio replaced by the draft summary | Verified non-issue: one summary field feeds both languages, registrant record only | code |
| "There is no default" publish copy | Verified non-issue: the string is not rendered | code |
| Silent save failure when storage is full | Deferred. Impact: changes can be lost on reload without notice | |
| Future dates accepted | Deferred, needs a policy. Impact: an implausible date can be shown | |
| Skill typed but not selected is dropped | Deferred. Impact: the user must add it again | |
| Edits after publication skip some validation | Deferred. Impact: incomplete values can be saved | |
| Headline may reach connections before publication | Deferred, suspected only, not reproduced | |
| Skills taxonomy notice has no copyright line | Deferred; confirm before any public release | |
| No migration of data saved by `main` | Deferred: existing reset notice | |
| A later "not confirmed" does not override an earlier confirmation | Deferred, suspected. Impact: standing may stay confirmed | |
| Legacy report clarification text, matrix rationale, raw assignment lists, seeded credential validity | Deferred, suspected. Impact: older screens may show wording about withdrawn evidence | |
| Expiry date added where the snapshot had none | Deferred. Impact: on a submitted bid, a second change to it after reassessment is not flagged | reviewer |
| Nominee grants access after a capture that excluded them | Limitation: the bidder must resubmit to include their Passport evidence | reviewer |
| Replaced registrant's shortlist entries and bid nominees | Kept as history; they show the newcomer's name | code |

## Founder decisions needed
1. **Suspension.** M1: suspended accounts stay searchable and evaluable. M5: the older procurement export ignores membership suspension. Suspended partners keep matrix access. Decide what suspension removes.
2. **Private email request on a submitted bid.** A pending or declined private request is deliberately not applied: removing that nominee's public evidence would show the institution whose address it was. So "declined must not contribute" is not met for this one case. Choose which rule wins.
3. **Withdrawn grant on a submitted bid.** Unchanged: the nominee's public records can still be used after they withdraw a grant. Decide whether withdrawal should block them.

## Observed public/private and grant behaviour (preserved)
An explicit grant still releases the granted records and credentials when the passport is private. Headline and location are not part of a grant, so a private passport shows the name only. Grant storage and revocation were not changed.

## Verification
- Clean install in a new worktree: `npm install --no-package-lock --legacy-peer-deps`. Bun is not available, so versions may differ from `bun.lock`. No lockfile written.
- `npm run lint` (`tsc --noEmit`), `npx tsx --test src/domain/__tests__/*.test.ts`, `npm run build`.
- Browser (Chromium pane, `127.0.0.1`, test data injected into a fresh origin): claim action, draft edit, completed-review removal by keyboard (EN 1200 px; FR 375 px display), not-completed qualification (375 px EN), candidate search, decline, stale evidence, withdrawal, report withholding. The final build was rechecked for the claim action and a declined submitted nominee.
- **Not covered:** French on the team, search and report screens; mobile on the team screens; full keyboard pass; screen readers; Safari, Firefox, real devices.
- Console: repeated "An unknown error occurred when fetching the script" (also seen before these corrections; cause not established, service worker suspected). No failed network requests were listed.
- **Preview:** localhost only and now stopped. **This is not Founder walkthrough readiness.**

---

# Earlier handover: EV-001 Uncertain Legacy Evidence History

Synthetic prototype only. **Next owner: Founder** for the walkthrough. Technical Lead remains responsible for recording the walkthrough outcome and proposing the next governed task.

| Status | |
| --- | --- |
| Implementation | Done. Final code `bee053bb7b3daaf984b4b8e97c0a14f801fc8249` |
| Testing | Automated and browser checks on `bee053b`, as listed below |
| Independent review | R2 (a separate agent that wrote no code): `bee053b` **accepted with conditions** (record the limitations here and in PR #8) |
| Founder acceptance | The legacy-history limitation below is accepted for the prototype (Founder, 2026-12-25). This is not acceptance of the complete PR or authorization to merge/deploy. |
| Merge | Not merged |
| Deployment | Not deployed |
| PR #9, #10 | Not touched |

## Founder disposition — 2026-12-25

The Founder accepts this prototype limitation: legacy bids and shortlist entries without a usable evidence-history baseline may show **unknown history** and remain held for reassessment, without claiming that evidence changed. This is acceptable for the prototype; it can be refined during product engineering.

This decision accepts that bounded limitation only. It does **not** accept the full PR, merge it, deploy it, or close the Founder walkthrough gate. The next step is the Founder walkthrough of the current candidate.

## START-01 receipt
Observed 2026-12-24 before editing. Result: **pass.**

| Item | Observed |
| --- | --- |
| Starting SHA | `55c49cb52f8ced5e66ffa44a00b787db101351bd`: local, remote branch and PR #8 head (as stated) |
| `origin/main` / PR base | `fa8ba041d208e36e70809a8cc43f9eb45fd1fbf8` (as stated) |
| PR #8 | open, base `main` |
| Protected dirty files | `dev-dist/sw.js`, `package-lock.json`, `.claude/` (left uncommitted) |
| Project instructions | no AGENTS.md or CLAUDE.md |

## Founder boundary
Only Work Passports and evidence files eligible for evaluation enter an evaluation. Content the evaluator has no permission to use, and a Passport request awaiting a response, stay outside. A shared credential record or its confirmed standing may be evaluation evidence even when its file was not shared.

## The three states
| State | When | Effect |
| --- | --- | --- |
| Confirmed change | The saved baseline shows permitted evidence that is now different or withdrawn, including a confirmed review lost after it was recorded | Warning; earlier acknowledgement is void; report approval blocked |
| Rule-only reclassification | Education saved as "Document supplied", no document review ever confirmed, entry otherwise unaltered | Notice naming the earlier rule; held until evaluated again; nothing to acknowledge |
| Historical state unknown | As above, but a document review was confirmed at some time and the saved snapshot cannot show whether it was there | "We can’t confirm the review status for this older evaluation"; held until evaluated again; nothing to acknowledge; not called changed, withdrawn or superseded |

**What sets a new baseline:** **Evaluate again** for that person in that position. It saves a new snapshot and keeps the old one. Changing the requirements or saving a decision does not release the hold. New evidence snapshots record that they were captured under the current rule, so a later lost review on them is a confirmed change.

A private attachment's addition, removal or replacement alone produces nothing. Saved evaluations and reports are not reset or rewritten.

## What changed
Code since `55c49cb`: `src/domain/evaluation.ts`, `teamEvaluation.ts`, `teamReport.ts`, `institutional.ts`, `evaluationTypes.ts`, `institutionalTypes.ts`, `src/views/TeamEvaluationWorkspace.tsx`, `ProcurementWorkspaceView.tsx`, `InstitutionalEvaluationWorkspace.tsx`, `src/domain/__tests__/candidateDetail.test.ts`.

Commits: `5f3fb7d`, `37df90c`, `243974c`, `5e219a0`, `bee053b`.

An automated commit security check found two faults in the first of these, both fixed: a review lost after a new baseline did not block approval of an older bid (`37df90c`), and an issuer confirmation recorded at a new baseline and then lost was ignored (`5e219a0`). Its suggestion to treat an issuer confirmation as older history was not taken: under the old rule it would have read "Independently confirmed", so it was not behind a "Document supplied" snapshot. `243974c` was committed with that test failing; `5e219a0` corrects it.

## Verification on `bee053b`
| Command | Result |
| --- | --- |
| `npm run lint` (`tsc --noEmit`) | pass |
| `npx tsx --test src/domain/__tests__/*.test.ts` | 322 passed, 0 failed (R2 got the same) |
| `npm run build` | pass, bundle `index-TtAVK2zp.js` |

**Browser** (app pane, local preview, team evaluation screens). The data was generated with the domain functions and loaded into saved data, driven mostly by scripts. The preview's own data was backed up and restored unchanged.

| Check | English and French, wide (1024 px) | English and French, 375 px |
| --- | --- | --- |
| Unknown history: neutral notice, no score | yes | yes |
| Rule-only: earlier-rule notice | yes | yes |
| Shared standing lost (confirmed review removed): "Records changed" | yes | yes |
| Private attachment removed: no warning, no file name | yes | yes |

- Keyboard, 375 px, English: unknown history reassessed with Tab and Enter; the genuine change kept save disabled until the box was ticked with Space. Focus then falls to the page body after saving.
- Requirements changed on an unknown-history case (wide): row says "Evaluate again", the report lists the unconfirmed status.
- No horizontal overflow and no console errors seen.

Not checked in the browser: the older procurement and institutional screens (a member with an active institutional role does not reach them), submitted bids, the CSV download, screen readers, real devices, Safari, Firefox. The reviewer did no browser testing.

## Limitations (open)
1. **Accepted by Founder for this prototype (2026-12-25).** Bids or shortlist entries captured by builds of this branch from `f960d7a` up to this change carry no rule marker. A lost review on one reads as unknown history (held, no warning) unless a later evaluation recorded a baseline.
2. A review confirmed after an old evaluation and lost before any re-evaluation is also reported as unknown history.
3. After a real loss, report approval on a bid waits for a formal reassessment even when the team matrix is clear.
4. Some stored assessments can carry into new report drafts.
5. Reports approved under the old rule are not flagged.
6. "Save assessment" on the older screens can show the raw code `reassessment_required`.
7. The older procurement row can read "Matches captured snapshot" after re-evaluation.
8. A re-evaluation against any rubric version releases the hold.
9. The public Work Passport still says "Certificate provided" for an attached file (out of scope).

---

# Earlier handover: EV-001 Rule Changes Separated From Evidence Changes

Its Limitation 1 (unordered history reading as "changed") is resolved by the section above.

Synthetic prototype only.

| Status | |
| --- | --- |
| Implementation | Done. Final code `a6942cb59fc1ed628315301747052884628c0043` |
| Testing | Automated checks passed on `a6942cb`; browser checks ran on `5de6088` and are partial |
| Independent review | R2 (a separate agent that wrote no code): `a6942cb` **accepted with conditions** (record the limitations here and in PR #8) |
| Founder acceptance | Not given, not claimed |
| Merge | Not merged |
| Deployment | Not deployed |
| PR #9, #10 | Not touched |

## START-01 receipt
Observed 2026-12-24 before editing. Result: **pass.**

| Item | Observed |
| --- | --- |
| Starting SHA | `b01908821d4973aeb73a898fda1be2432100731a`: local, remote branch and PR #8 head (as stated) |
| `origin/main` / PR base | `fa8ba041d208e36e70809a8cc43f9eb45fd1fbf8` (as stated) |
| PR #8 | open, base `main` |
| Protected dirty files | `dev-dist/sw.js`, `package-lock.json`, `.claude/` (left uncommitted) |
| Project instructions | no AGENTS.md or CLAUDE.md |

## Founder decision
Files the evaluator has no permission to use are not evaluation evidence, and a pending access request is outside evaluation. A shared credential record or its confirmed standing **can** be evaluation evidence even when its file was never shared. So:

| Holder action | Buyer sees |
| --- | --- |
| Removes or replaces a private attachment that no confirmed review rests on | Nothing |
| Changes, removes or unshares a shared record or education entry | Warning; earlier acknowledgement is void |
| Removes or replaces a file that a confirmed review rested on | Warning, because the **confirmed standing** is withdrawn. The file is never shown |
| Nothing: only the evidence rule changed | A reassessment notice naming the earlier rule. No "changed", "withdrawn" or "superseded", nothing to acknowledge |

## What changed
- An item counts as rule-only when it is education saved as "Document supplied", no document review of it was ever confirmed, it now reads "Self-declared", and nothing else about it differs. Review history is read for this; attached files are not.
- Such items are held: the score is cleared, team decisions and approval wait, and report approval waits with its own message. Once the person is evaluated again the notice clears, and a report draft made before that must be remade.
- Panel and institutional assessments wait until the person is evaluated again. Text about the firm or a vacant role waits for every older nominee.
- Saved evaluations are not reset or deleted.

Changed files since `b019088`: `src/domain/evaluation.ts`, `teamEvaluation.ts`, `teamReport.ts`, `institutional.ts`, `evaluationTypes.ts`, `institutionalTypes.ts`, `src/views/TeamEvaluationWorkspace.tsx`, `ProcurementWorkspaceView.tsx`, `InstitutionalEvaluationWorkspace.tsx`, `src/domain/__tests__/candidateDetail.test.ts`.

Commits: `5de6088`, `f6a9a4d`, `e18aba3`, `ead0c27`, `a6942cb`.

## Verification
Automated, on `a6942cb`:

| Command | Result |
| --- | --- |
| `npm run lint` (`tsc --noEmit`) | pass |
| `npx tsx --test src/domain/__tests__/*.test.ts` | 316 passed, 0 failed (R2 got the same) |
| `npm run build` | pass |

**Browser**, on `5de6088`, team evaluation screens in the app pane (local preview on 4191). Older data was generated with the domain functions and loaded into saved data; the preview's own data was backed up and restored unchanged.

| Check | Result |
| --- | --- |
| Older run: notice, EN and FR, desktop and 375 px | Rule wording only; matrix says "Evaluate again"; no overflow |
| Older run: reassessment by keyboard, EN desktop and FR 375 px | Saved, notice cleared, no acknowledgement asked; focus then falls to the page body |
| Genuine institution change on an older run, EN desktop and FR | "Records changed" warning; save disabled until acknowledged (EN keyboard: Tab, Space, Tab) |
| Older submitted bid: detail notice (FR) and report summary (EN and FR), desktop | Rule wording |
| Console errors | None seen |

Not checked in the browser: anything changed after `5de6088` (including a start-date edit on an older run and the assessment holds); the genuine-change warning at 375 px; the older procurement and institutional screens, which a member with an active institutional role does not reach; a private attachment removal (tests only here); screen readers, real devices, Safari, Firefox. The reviewer did no browser testing.

## Review history
| SHA | R2 verdict | Main finding, then addressed |
| --- | --- | --- |
| `5de6088` | changes required | A stale report draft could be approved; a holder's start-date edit read as rule-only |
| `f6a9a4d` | changes required | Panel assessment on an older bid; shortlist draft still approvable |
| `e18aba3` | accepted with conditions | Institutional assessments not held |
| `ead0c27` | accepted with conditions | None blocking |
| `a6942cb` | accepted with conditions | None blocking |

An automated commit security check also raised the assessment holds. Its sibling-route, firm or vacant-role and two-position points were fixed. Its point about team-added entries with no stored items was not changed: the reviewer probed it and agreed that no old standing is read or shown.

## Limitations
1. **For the Founder.** A confirmed review that was lost before an older evaluation was saved, or confirmed after an older bid was submitted and then lost, can still read as "changed" or "superseded". It errs toward warning.
2. Some stored assessments can carry into new report drafts: experience and sector assessments that do not cite the certificate, and ones saved on old snapshots by earlier builds of this branch.
3. Reports already approved under the old rule stay as approved, with no flag.
4. The assessment save actions on the older screens can show the raw code `reassessment_required`. The older procurement row can read "Matches captured snapshot" after re-evaluation.
5. A re-evaluation against any rubric version releases the hold.
6. A run saved without its captured state cannot show whether a start date changed. It is held as "cannot be checked".
7. The public Work Passport still says "Certificate provided" for an attached file. Out of scope, unchanged.

---

# Earlier handover: EV-001 Ineligible Evidence Kept Out of Evaluations

Its "To decide" points 1 and 2 and Limitation 1 are resolved or replaced by the section above.

Synthetic prototype only.

| Status | |
| --- | --- |
| Implementation | Done: `ebff5764a8ecf5812a28844eb186b51c1c769918`, then `f960d7a6e8e4b93e98035cd1639a6a90f26186ac` (final) |
| Testing | Automated checks passed on `f960d7a`; browser checks as listed below |
| Independent review | R2 (a separate agent that wrote no code): `ebff576` accepted with conditions (rule not yet met); `f960d7a` **accepted with conditions**, documentation only |
| Founder acceptance | Not given, not claimed |
| Merge | Not merged |
| Deployment | Not deployed |
| PR #9, #10 | Not touched |

## START-01 receipt
Observed 2026-12-24 before editing. Result: **pass.**

| Item | Observed |
| --- | --- |
| Starting SHA | `c9dae8a2d79b470ed741f35eeb7bc6fb111f34fd`: local, remote branch and PR #8 head (as stated) |
| `origin/main` / PR base | `fa8ba041d208e36e70809a8cc43f9eb45fd1fbf8` (as stated) |
| PR #8 | open, base `main` |
| Protected dirty files | `dev-dist/sw.js`, `package-lock.json`, `.claude/` (left uncommitted) |
| Project instructions | no AGENTS.md or CLAUDE.md |

## Founder decision
Only Work Passports and evidence files eligible for evaluation are included from the start. Content the evaluator has no permission to use does not enter the evaluation. A passport request still awaiting a response does not enter the evaluation stage.

This resolves the earlier handover's decision 2 (private files raising a count-only warning): they are outside the evidence set.

## How it is enforced
- **Attached files.** Every attached file is private and there is no way to share one with an evaluator. Runs no longer read, store or compare anything about them: no identifier, label, link, count or digest. Replacing or renaming one raises nothing.
- **Standing.** An attached file no longer raises an education entry to "Document supplied". Only a completed review does. **This changes suggested results:** an entry with an unreviewed certificate is now evaluated as self-declared. Rubric and score arithmetic are unchanged.
- **Permitted evidence.** Records, certificates and education entries that were shared or public still warn when changed or removed, and void an earlier acknowledgement. Saving is still checked against the full state.
- **Pending requests.** No change in code. A test shows a pending request produces no member row, run or snapshot item.

## Older saved evaluations
Nothing is reset. Runs, decisions and history stay stored.

| Saved run | Behaviour |
| --- | --- |
| File details saved by the earlier build | Removed from `evidenceSeen` when the app loads saved data |
| Records and stored certificates, no captured state | Compared with the run's own snapshot, now including expiry date |
| Education entry, no captured state | Flagged for reassessment with an explanation; score cleared; approval held; new decisions on that run refused |
| Education entry recorded as "Document supplied" under the earlier rule | Same |

New runs carry `evidenceRules: 2`. `DATA_REVISION` is unchanged.

Changed files: `src/domain/teamEvaluation.ts`, `src/domain/qualificationEvidence.ts`, `src/domain/evaluationTypes.ts`, `src/services/persistence.ts`, `src/views/TeamEvaluationWorkspace.tsx`, `src/domain/__tests__/candidateDetail.test.ts`.

## Verification on `f960d7a`
| Command | Result |
| --- | --- |
| `npm run lint` (`tsc --noEmit`) | pass |
| `npx tsx --test src/domain/__tests__/*.test.ts` | 302 passed, 0 failed (R2 got the same) |
| `npm run build` | pass, bundle `index-DGyXvBqO.js` |

**Browser** (app pane, local preview on 4191). The starting state was generated with the domain functions and loaded into saved data, because only one fictional person can attach files. Changes marked "screen" were then made through the app's own screens, driven mostly by scripted clicks.

| Check | SHA | Result |
| --- | --- | --- |
| Private letter replaced (screen), EN desktop | `ebff576` | No warning, no file name in the page |
| Private letter removed (screen), FR mobile width | `ebff576` | No warning, no overflow |
| Shared work record edited (screen), EN desktop | `ebff576` | Warning; save disabled; Tab, Space, Tab reaches save with visible focus |
| Same warning, FR desktop and 375 px | `ebff576` | Shown, no overflow |
| Access requested (screen), EN desktop | `ebff576` | No row for that person in the matrix |
| Education entry with a private certificate, EN desktop | `f960d7a` | Shows "Self-declared" |
| Older-run notice (saved data edited to look old), EN and FR desktop, FR 375 px | `f960d7a` | Shown, no overflow, no console errors |
| Reassessing an older run by keyboard, FR 375 px | `ebff576` | Version 2 saved, notice cleared; focus then falls to the page body |

Not checked in the browser: private **certificate** replacement or removal (domain tests only), a permitted certificate or education change, removal of a shared record, the refused-decision message, screen readers, real devices, Safari, Firefox. The preview already held older demo data; it was backed up and restored unchanged.

## To decide
1. **A reviewed file still reaches the buyer as a warning.** If a holder removes (or, by code reading, replaces) a certificate that a reviewing organisation confirmed, the review is withdrawn, standing falls and the buyer is warned. The buyer never sees the file, but relied on the reviewed standing. Confirm this is wanted.
2. **Older runs can show "superseded" when only the rules changed.** Where an old run or submitted bid recorded "Document supplied" from a file, notes and approval may ask for acknowledgement of a change the holder did not make, including after reassessment. It does not depend on whether the file is still there. Left as the cautious behaviour; an automated security review also flagged the wording.
3. **The public Work Passport still shows "Certificate provided"** from an attached file. That is outside evaluation and unchanged.

## Limitations
1. Older runs backed by a real document review cannot be told apart from file-derived ones, so they must be repeated too.
2. Audit entries written by the earlier build may keep acknowledgement counts and a short digest that a private-file change caused. History is not rewritten.
3. Older **submitted-bid** runs resting on education entries were read in code only, not tested.
4. Whether older approved reports still display a stored "Document supplied" was not checked.
5. In the next handover, limitations 1 and 2 (about files) no longer apply; its file-replacement statements are superseded.

---

# Earlier handover: EV-001 Material Evidence Change Detection

Synthetic prototype only. **Next owner: Technical Lead** (two decisions below, then assessment and the Founder walkthrough).

| Status | |
| --- | --- |
| Implementation | Done: `75f7b72702ae491317cc39b8203524fee18890a7` |
| Testing | Automated checks passed on `75f7b72`; limited browser check |
| Independent review | R2 (a separate agent that wrote no code): `75f7b72` **accepted with conditions** |
| Founder acceptance | Not given, not claimed |
| Merge | Not merged |
| Deployment | Not deployed |
| PR #9, #10 | Not touched |

## START-01 receipt
Observed 2026-12-24 before editing. Result: **pass.**

| Item | Observed |
| --- | --- |
| Starting SHA | `5db001ff9d280f8427eb164b2a57501496cd9419`: local, remote branch and PR #8 head (as stated) |
| `origin/main` / PR base | `fa8ba041d208e36e70809a8cc43f9eb45fd1fbf8` (as stated) |
| PR #8 | open, base `main` |
| Protected dirty files | `dev-dist/sw.js`, `package-lock.json`, `.claude/` (left uncommitted) |
| Project instructions | no AGENTS.md or CLAUDE.md |

## What changed
- **Cause.** A warning depended on the change summary already noticing a difference (title, validity, expiry, verification level), so a first edit to anything else was missed.
- **Fix.** Each evaluation run now keeps, per record, the stored certificate or education entry and the files linked to it (`evidenceSeen`). Current evidence is compared with that in full. Issuer and issue date are also compared with the snapshot, which covers submitted bids and older runs.
- **Files.** A captured file that is replaced or removed raises the warning. This includes files linked to work records.
- **Unchanged.** Warning wording and controls, audit format, snapshot format, scoring, access rules, withdrawal, supersession, reassessment, approval holds. `evidenceSeen` is not handed to viewers or exports.
- **Scope.** As before: the person in that position, not the single requirement. The model does not reliably tie a record to one requirement, so no narrower rule was invented.

Changed files: `src/domain/teamEvaluation.ts`, `src/domain/evaluationTypes.ts`, `src/domain/__tests__/candidateDetail.test.ts`.

## Verification on `75f7b72`
| Command or check | Result |
| --- | --- |
| `npm run lint` (`tsc --noEmit`) | pass |
| `npx tsx --test src/domain/__tests__/*.test.ts` | 296 passed, 0 failed (R2 got the same) |
| `npm run build` | pass, bundle `index-DsJCRkN3.js` |
| Fresh seeded data | no warning on any seeded assignment |
| Browser (app pane, `localhost:4192`) | First edit of a stored certificate issuer, made in saved data then reloaded: warning shown, box unticked, EN and FR; at 375 px no horizontal overflow; no console errors |

No UI code changed. The browser check did not cover education entries, file replacement, saving a note or keyboard use.

## Decisions for the Technical Lead
1. **Evaluations saved before this change.** They have no `evidenceSeen`, so a first edit to an education start date or kind, or a file replacement, raises nothing. Institution, end date, field, issuer and issue date are still caught. Reassessing makes the edited state the new baseline. Raising `DATA_REVISION` would close this by making older saved demo data require a reset. Not done.
2. **Private files.** Replacing a private file linked to a used record warns the buyer, although the file was never sent to them. Only a count is shown. Confirm this is wanted.

## Limitations
1. New content under the same file label cannot be identified: a file is only a label or link here, and the screen offers sample labels only.
2. Files added after a run are not tracked until the next evaluation.
3. Submitted bids: the state is captured when the evaluation runs, not at submission. Before any run, education start date, kind and files cannot be compared.
4. Seeded stored credentials have no files in the model.
5. The warning persists after reassessment, because earlier runs still count.
6. Conflict declarations, recusal, reassignment and requirement amendments remain out of scope.
7. Not verified by R2: drafts in the older pre-upgrade format (could plausibly show a false "superseded"), and report preview and read functions for leaks (not changed here).
8. Limitations 1–2, 4 and 5 of the handover below still apply. Its limitations 1 and 3 are addressed, subject to the above.

---

# Earlier handover: EV-001 Acknowledgement Invalidation When Evidence Changes

Synthetic prototype only. **Next owner: Technical Lead** (assessment, then the Founder walkthrough).

| Status | |
| --- | --- |
| Implementation | Done: `748f1977d4e59b787bae0046387a31b4b39d7514`, then `f87da75fbde0613b41dfce95870adb4291ea0ef6` |
| Testing | Automated and browser checks passed on `f87da75` |
| Independent review | R2 (a separate agent that wrote no code): `748f197` **rejected**; `f87da75` **accepted** |
| Founder acceptance | Not given, not claimed |
| Merge | Not merged |
| Deployment | Not deployed |
| PR #9, #10, D14 | Not touched |

## START-01 receipt
Observed 2026-12-24 before editing. Result: **pass.**

| Item | Observed |
| --- | --- |
| Starting SHA | `38938006aa99d6a841cfb95018607f474a3a89a7`: local, remote branch and PR #8 head (as stated) |
| `origin/main` / PR base | `fa8ba041d208e36e70809a8cc43f9eb45fd1fbf8` (as stated) |
| PR #8 | open, mergeable |
| Protected dirty files | `dev-dist/sw.js`, `package-lock.json`, `.claude/` (left uncommitted) |

## What changed
- **Cause.** The certificate change summary behind the acknowledgement held title, validity and verification source, not the expiry date, so a second expiry edit left it unchanged.
- **Fix.** For a certificate already flagged as changed, the acknowledgement now covers the whole certificate as stored: stored credentials (title, issuer, issue and expiry dates, validity, authenticity) and passport education entries (kind, title, field, institution, dates, status). Holder notes and skills are excluded. The R2 rejection of `748f197` was because education entries were missing.
- **Audit.** `evidenceAcknowledged` now has `state`, a short digest of the acknowledged evidence state. It keeps no readable content. Older entries have none. It is not shown in the screen or export.
- **Unchanged.** What raises a warning, its wording and controls, withdrawal, supersession, reassessment, scoring, approval holds, source links and snapshots.

Changed files: `src/domain/teamEvaluation.ts`, `src/domain/evaluationTypes.ts`, `src/domain/__tests__/candidateDetail.test.ts`.

## Verification on `f87da75`
| Command or check | Result |
| --- | --- |
| `npm run lint` (`tsc --noEmit` only) | pass |
| `npx tsx --test src/domain/__tests__/*.test.ts` | 291 passed, 0 failed |
| `npm run build` | pass, bundle `index-Bb-810A7.js` |
| Scripted Chromium, EN and FR, 1360 px and 390 px (browser) | After a second expiry edit and reload, the box is unticked and save disabled; Space ticks it, Tab reaches save; the audit `state` differs from the first; no overflow or page errors |

The browser edits were made in saved demo data and the page reloaded, so the browser run does not show an in-page stale acknowledgement being refused; the domain tests do. The browser run used a stored credential, not an education entry. One existing assertion now checks the audit counts separately from `state`.

## Remaining limitations
1. A first edit to only the issuer or issue date (or an education entry's institution or dates) on an otherwise unaffected certificate still raises no warning.
2. The audit digest is 32-bit. Saving is checked against the full state, so a collision cannot let a note through. Someone able to guess every input could confirm the guess.
3. Replacing a certificate file without changing its verification level is not covered.
4. The share response lists stored credentials only; tests add education entries to the grant directly.
5. Limitations 1–4 and 6–9 of the handover below still apply. Its limitation 5 is fixed.

---

# Earlier handover: EV-001 Work Passport Source Links and Withdrawal-Aware Notes

Synthetic prototype only. **Next owner: Technical Lead** (assessment, then the Founder walkthrough).

| Status | |
| --- | --- |
| Implementation SHA | `194a5ba174fd2f1784274eb5b2a8edba2b4e717c` (`9d24f70` plus review fixes) |
| Independent review | R2 (a separate agent that wrote no code): `9d24f70` accepted with conditions; `194a5ba` **accepted** |
| Founder acceptance | Not given, not claimed |
| Merge / deployment | Not merged, not deployed |
| PR #9, #10, D14 | Not touched |

## START-01 receipt
Observed 2026-12-24 before editing. Result: **pass.**

| Item | Observed |
| --- | --- |
| Starting SHA | `e2b70f22ed97438295e3dab3d01db3b28719630b`: local, remote branch and PR #8 head (as stated) |
| `origin/main` and merge base | `fa8ba041d208e36e70809a8cc43f9eb45fd1fbf8` (as stated) |
| PR #8 | open, mergeable, base `main` |
| Worktrees / stash | one / none |
| Protected dirty files | `dev-dist/sw.js`, `package-lock.json`, `.claude/` (left uncommitted) |
| Project instructions | no AGENTS.md or CLAUDE.md |

## What changed
- **Source links.** In the Work Passport tab each snapshot record names its record and version, and **View source record** opens it. Permission is re-derived from the capture rules when it is opened. The view shows the record as shared now, labelled apart from the snapshot; a newer version is marked superseded. A record no longer permitted shows only the evaluation version and date, its position and record version, with no identifier, link or content.
- **Note warning.** The evaluate-again reason, requirement decision reason, related-experience reason and approval note are saved only after acknowledging that evidence was withdrawn or superseded. This includes revoked certificates and lapsed confirmations. The domain refuses the save without it. The acknowledgement is tied to the evidence as it stands, clears after each save, and is written to the audit entry (counts only) and the matrix export.
- **Scope.** A note on a person uses that person's evidence for that position. The approval note uses the whole evaluation, including removed members and earlier bid versions.

Scoring, matrix totals, stored snapshots, withholding and reassessment rules are unchanged. **View details** remains the single matrix action.

Changed files: `src/domain/sourceRecords.ts` (new), `src/components/SourceAction.tsx` (new), `src/components/EvidenceWarning.tsx` (new), `src/components/CandidateEvidenceDashboard.tsx`, `src/views/TeamEvaluationWorkspace.tsx`, `src/domain/{evaluation,evaluationTypes,index,teamEvaluation,teamReport}.ts`, and tests in `src/domain/__tests__/{candidateDetail,teamEvaluation,trustCorrections}.test.ts`.

## Verification on `194a5ba`
| Command or check | Result |
| --- | --- |
| `npm run lint` (`tsc --noEmit` only) | pass |
| `npx tsx --test src/domain/__tests__/*.test.ts` | 288 passed, 0 failed |
| `npm run build` | pass, bundle `index-BF23v1yz.js` |
| Scripted Chromium, EN and FR, 1360 px and 390 px | Source record opens by keyboard with focus on its heading; Escape closes and returns focus; superseded and withheld states correct; withdrawn identifier absent; save disabled until the box is ticked with Space; Tab reaches the save button; box unticked for the next note; no horizontal overflow; no page errors |
| Scripted Chromium, EN desktop | Approval note warning, acknowledgement and audit line |

Some tests that save a note after evidence changes now pass an acknowledgement; their other assertions are unchanged. Browser withdrawals and new versions were made by editing saved demo data, not through the holder's screens. Screenshots: `screenshots/ev-001-source-links/`.

## Limitations and decisions for the Technical Lead
1. **Reasons not covered:** conflict declarations, recusal and reassignment, requirement amendments, and the older institutional and procurement workspaces.
2. **Current version, not snapshot version:** the source view opens the record as it is now, including new wording after supersession. The snapshot keeps the evaluated version. Confirm this is what "open the source record" should mean.
3. The warning persists on later notes after reassessment, because earlier runs still count.
4. "Superseded" covers any detected difference, including a certificate whose verification went up.
5. Editing a used certificate's expiry date a second time did not void an earlier acknowledgement. **Fixed, see above.**
6. A certificate already expired or revoked when captured, then retitled, is counted as withdrawn rather than superseded.
7. Changed evidence of a nominee without a Work Passport, and firm-level bid items, are not counted. In a multi-bidder case a row could warn because of another bid's snapshot of the same person.
8. A reviewer who has declared a conflict can still read the source record, matching the existing read-only rule. If access goes while a source view is open, the row disappears and focus is not restored.
9. No screen reader, real device, Safari or Firefox testing.

## Founder walkthrough
All data is fictional. Open `http://localhost:4191`; if the stale-data notice appears, select **Reset demo data**.

1. As **Diane Uwase**, choose the Procurement Agency, select `DEMO-WALKTHROUGH`, open **Evaluation matrix**, then **View details** for Aline and the **Work Passport** tab. Select **View source record**.
2. As **Aline**, in **Requests**, withdraw sharing for `EV-2026-0001`.
3. As Diane, reopen Aline and type a reason for evaluating again. The warning appears and must be ticked before saving.

---

# Earlier handover: EV-001 Candidate Detail View and Remaining Evidence Gaps

Accepted by R2 at `d853b2b`. Its limitation 1 is now partly addressed by the warning above (the withholding rule itself is unchanged); limitation 3 is addressed for the team flow.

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

# Closure addendum — COU-WS-ORG-IA-002 (PR #10)

Recorded 2026-12-25. PR #10 is **Founder accepted** and **merged** to `main` at `c588347f82af73fbdd726aec49e4b56bb62e6401`. It is **not deployed**. The IA-002 section above describes the state before acceptance and merge and is left as written. Acceptance is recorded on the authority of the IA-003 assignment.

# HOV-01 — COU-WS-ORG-IA-003 Organization member access clarity

Synthetic prototype only. **Next owner: Technical Lead** (assessment), then Founder (walkthrough and acceptance).

| State | |
| --- | --- |
| Implemented | `1f7f02133088472d899aac5c8acbd466ff866f81` on `feat/org-member-access-clarity` |
| Tested | Type check, 338/338 domain tests, production build (`assets/index-CY_LYsM1.js`), 29 browser checks |
| Independently reviewed (R2) | **PASS** on `1f7f021`, no blocking findings. Separate read-only agent |
| Founder accepted | No |
| Merged | No |
| Deployed | No |

## START-01 receipt
Observed 2026-12-25, before edits. Gate: **pass.**

| Item | Observed |
| --- | --- |
| Live `main` | `c588347f82af73fbdd726aec49e4b56bb62e6401`, equal to the expected starting SHA |
| Open PRs | none; PR #10 merged |
| Working tree (main checkout) | `dev-dist/sw.js` modified; `.claude/`, `package-lock.json` untracked. Left untouched |
| Isolation | worktree `.claude/worktrees/ws-org-ia-003`, branch from `origin/main` |
| Instructions | no `AGENTS.md` or `CLAUDE.md` in the repository |

## Changed
- `src/views/MemberDirectory.tsx` (new): search by name or role title (ignores case and accents), All/Active/Suspended membership filter, and a "View access details" disclosure per member with role title, membership status, platform account, whether permissions are in effect and why not, scope note, and the stored permissions grouped for display.
- `src/views/OrganisationSettingsView.tsx`: uses the directory. Member actions call `setMemberAccess` as before.
- A suspended platform account now has its own "Account suspended" badge, addressing the IA-002 limitation.
- This document and `screenshots/ws-org-ia-003/`.

No domain, access-policy, invitation, billing, evaluation or navigation code changed. No tests added: the change is view-only.

## Browser checks
Local production build of `1f7f021`, headless Chrome, buyer (administrator) and evaluator (non-administrator) in Great Lakes Procurement Authority. 29 passed, no page or console errors: search and filters, no email search, disclosure and visible focus by keyboard, exact stored permissions, suspend/restore and administrator controls changing the same stored values, membership-suspended and platform-suspended states, invitation notice, French, non-administrator view, no horizontal scroll at 1280, 375 and 320 px. The platform suspension was seeded in browser storage.

Screenshots in `screenshots/ws-org-ia-003/`: `before-*` from a build of `c588347`, `after-*` from `1f7f021`.

## Limitations and deferred (R2, non-blocking)
- A revoked membership shows "Revoked" and appears only under All. None is seeded.
- With a status filter on, suspending or restoring removes the row and keyboard focus is lost.
- Some labels are looser than the operation behind them: "Share with clients" (an authorised shortlist summary only), "Review academic records" (verify or reject qualification requests), and the French for "Issue records".
- Some stored permissions have no code gate that R2 found (`panel.manage`, `clarification.manage`, `report.create`, `reports.view`, `verify.records`, `issue.records`). "In effect" means the membership is not blocked.
- The partner-access-suspended and revoked wording was not exercised in a browser.
- Not done: other browsers, real devices, screen reader, native-speaker review of the French.
- No hosted preview was set up; the checks ran on the build machine.

# Correction — COU-WS-ORG-IA-003-CORR-001 Keyboard focus and access wording

Same PR (#11) and branch. **Next owner: Technical Lead** (reassessment), then Founder. This section supersedes the IA-003 candidate, status table, and the focus and label limitations above; that section is left as written.

| State | |
| --- | --- |
| Implemented | Final code `b245ba5af31533025c1dde06ba96d042a8ccded0` |
| Tested | Type check, 338/338 domain tests, production build (`assets/index-BOyyGesh.js`), browser checks below |
| Independently reviewed (R2) | **PASS** on `b245ba5`, no blocking findings. `c7a24a9` and `23706e1` also passed, with a finding each that the next commit fixed |
| Founder accepted | No |
| Merged | No |
| Deployed | No |

## START-01 receipt
Observed 2026-12-25, before edits. Gate: **pass.** PR #11 open and mergeable, head `fe37153720f4f0bae9e045fded9bd461c39ecc28`, base and `origin/main` `c588347f82af73fbdd726aec49e4b56bb62e6401`; no other open PR; existing worktree on the PR branch, clean; no `AGENTS.md` or `CLAUDE.md`. The main checkout's local changes recorded above were not touched.

## Changed (`src/views/MemberDirectory.tsx` only)
- **Focus:** reproduced on `fe37153` (focus fell to the page body). When a suspend or restore filters the row out, focus now goes to the next visible member's control, otherwise to the active filter. The existing result count announces the change.
- **Held Enter:** ignored on suspend/restore. Without this, the focus move let one long press suspend several members (reproduced, then fixed).
- **Status wording:** "Permissions in effect" is now "Access blocked by a status". The list is "Permissions recorded on this demo membership", with a note that a recorded permission does not by itself make an action available.
- **Unchecked values:** `panel.manage`, `clarification.manage`, `report.create`, `reports.view`, `verify.records` and `issue.records` are marked "recorded only; no action checks it".
- **Labels:** `share.client`, `academic.review` (EN and FR) and the French for `issue.records` corrected.

No domain, permission, invitation, billing or navigation change.

## Checks on `b245ba5` (local production build, headless Chrome)
- 95 assertions, EN and FR at 1280 and 375 px: focus under All, Active and Suspended, with another row following and with the only result; stored statuses; counts; new wording; no horizontal scroll; no page or console errors.
- Held Enter suspends one member; held Tab still moves on.
- The 29 earlier IA-003 checks, with expected wording updated, passed.

Screenshots in `screenshots/ws-org-ia-003/corr-001/`, taken from `b245ba5`. `wording-labels-*.png` use **injected permissions**: the three corrected labels were written into one member in browser storage to display them.

## Limitations (open)
- `UNCHECKED` is maintained by hand and must be revisited if a permission gains or loses a check.
- After two identical refused actions a pending focus target could remain; R2 found no way to reach this from the page.
- The revoked and partner-access-suspended states were not exercised in a browser.
- Not done: other browsers, physical devices, screen reader, native-speaker review of the French.

# HOV-01 — COU-WS-ACCESS-001 Workspace permission management and delegation

States: implemented and tested; independently reviewed (see below); **not** Founder-accepted, **not** merged, **not** deployed. Next owner: Technical Lead, then Founder walkthrough.

## START-01 receipt (2026-12-25)

- Branch `feat/org-member-access-clarity`, PR #11 open, head `3e0e511a38f2fb056e12003f17bd7b8431ae09a4`; `main` `c588347f82af73fbdd726aec49e4b56bb62e6401`. Both matched the assignment.
- Authority: COU-WS-ACCESS-001 and the Founder direction of 25 Dec 2026; MILEDGE-ECCL-005 (START-01/HOV-01); coVouched-MP-001 v0.5 (working programme, stage 4 experience prototype). coVouched-DR-001 records no permission or delegation decision.
- **Baseline discrepancy:** the "accepted invitation experience" (name and role, generated reference, invitee's own sign-in, acceptance) was not present on any branch. PR #10 recorded name, email and profile with no acceptance. It was built here as specified; treat it as new behaviour.

## What changed

- One permission catalogue (`src/domain/permissions.ts`) drives the editor, invitations and directory.
- "Edit access" in the member directory: role title, grouped permissions, presets, resulting-access summary, save and cancel.
- Invitations by name and role with a random reference; acceptance on the sign-in page creates the person and membership with exactly the invited permissions. Delegated inviters need `members.invite` and cannot pass on that or administration.
- Actions that previously checked only assignment role now also check permissions. Seeded chairs and approvers received the permissions their existing actions need.
- Saved demo data from earlier revisions shows the reset notice (`ws-access-001`).

## Permission coverage matrix

Scope is always one membership: (person, organisation, workspace type). O = organisation, R = recruitment partner, P = procurement, A = academic. Platform operator permissions are separate and unchanged.

| Function (EN / FR) | Identifier | Types | Enforced by | Member screen / state |
|---|---|---|---|---|
| Manage members and organisation / Gérer les membres et l’organisation | `manage.representatives` | O R P A | organisation settings, member edits | Organization |
| Invite members / Inviter des membres | `members.invite` | O R P A | invite, cancel, accept | Organization (new) |
| Manage partnerships / Gérer les partenariats | `partnerships.manage` | O R A | partnership actions | Partnerships |
| Create and manage evaluations / Créer et gérer les évaluations | `assignments.manage` | O R P | create, edit, stage changes, team building | Team evaluation |
| Manage terms of reference / Gérer les termes de référence | `tor.manage` | O R P | extraction, requirement drafting, document intake | Requirements |
| Edit rubrics / Modifier les grilles | `rubric.edit` | O R P | rubric edits and amendments | Requirements |
| Approve rubrics / Approuver les grilles | `rubric.approve` | O R P | requirement approval | Requirements |
| Manage evaluation panels / Gérer les panels | `panel.manage` (was recorded only) | O R P | assign, reassign, recuse others | Report and Audit |
| Search for candidates / Rechercher des candidats | `discovery.search` | O R | search projection | not on current screens |
| View bid readiness / Consulter l’état de préparation | `readiness.view` | O R | readiness projection | Bid preparation |
| Manage shortlists and teams / Gérer les présélections et équipes | `shortlist.manage` | O R P | team building, partner-firm actions | Proposed team |
| Review evidence / Examiner les justificatifs | `evidence.review` | O R | evidence decisions and reads | not on current screens |
| Record assessments / Consigner des évaluations | `assessment.record` | O R P | assessments and decisions per requirement | Evaluation matrix |
| Request clarifications / Demander des clarifications | `clarification.request` | O R P | clarification and evidence requests | Proposed team (access requests) |
| Close clarifications / Clôturer les clarifications | `clarification.manage` (was recorded only) | O R P | close | not on current screens |
| Prepare bids (partner-firm staff) / Préparer des offres | `bid.prepare` | O R | bid exercise changes | only for people with a partner-firm profile |
| Share with clients / Partager avec les clients | `share.client` | O R | share and revoke | not on current screens |
| View reports / Consulter les rapports | `reports.view` (was recorded only) | O R P | report list, previews, approved reports | Reports; Report and Audit |
| Create reports / Créer des rapports | `report.create` (was recorded only) | O R P | draft team report preview | Report and Audit |
| Approve reports / Approuver des rapports | `report.approve` | O R P | approval (panel approver only) | Report and Audit |
| Export reports / Exporter des rapports | `report.export` | O R P | downloads | Report and Audit |
| Record decisions / Consigner des décisions | `decision.record` | O R P | final decision | not on current screens |
| Manage reassessments / Gérer les réévaluations | `reassess.manage` | O R P | request and open | not on current screens |
| Review verification requests / Examiner les demandes de vérification | `academic.review` | A | verification review | Academic |
| Issue academic records / Délivrer des titres | `academic.issue` | A | issue | Academic |
| Verify records / Vérifier des dossiers | `verify.records` | none | — | **not offered** |
| Issue records / Émettre des dossiers | `issue.records` | none | — | **not offered** |

## Verification

- `npx tsx --test src/domain/__tests__/*.test.ts`: 364 tests, 364 pass (baseline 338). `npx tsc --noEmit` and `npm run build`: clean, on `57bd0df`.
- Headless Chromium on the local production build: 37 scripted checks of journeys A–H, all pass, no page errors, using only on-screen controls. The script is not committed. Desktop 1280×900; 390×844 checked for the French editor's layout only.
- Screenshots: `screenshots/ws-access-001/` (`before-*` from `3e0e511`).
- Changed files: the catalogue and picker (`permissions.ts`, `PermissionPicker.tsx`), domain checks (`evaluation.ts`, `orgSettings.ts`, `transitions.ts`, `teamReport.ts`, `teamEvaluation.ts`, `documentIntake.ts`, `institutional.ts`, `projections.ts`, seeds, types), screens (directory, organisation settings, sign-in, evaluation workspaces, demo bar) and `workspacePermissions.test.ts`. Full list: `git diff --stat 3e0e511 57bd0df`.
- Not checked in a browser: platform-account and partner-access suspension, the partner-firm actions, academic and recruitment editors, physical devices, screen readers.

## Independent review (R2)

A separate reviewer agent that did not write the code reviewed exact revisions.

| Revision | Disposition | Main findings, fixed in the next revision |
|---|---|---|
| `79aa13c` | CHANGES REQUIRED | invitation references could be reissued (a cancelled one could join with another invitee’s permissions, including administration); assessment recording and document intake unchecked; partner-firm actions open to suspended members |
| `2e8ba04`, `f09ae44` | PASS WITH NOTES | firm clarification answers open to suspended members; evidence review offered in procurement although nothing checked it |
| `b3e0ed8` | PASS WITH NOTES | firm evidence requests and workspace read open to suspended members |
| `7d5cd0f` | PASS WITH NOTES | bid exercise list still shown to suspended members |
| `57bd0df` | **PASS WITH NOTES** | no further code change required |

An automated commit scan also found two defects, both fixed: held bid preparation access could not be removed (`f09ae44`), and a person holding both a buyer role and a bid skipped both checks on evidence requests (`10d004c`).

**Final reviewed implementation: `57bd0df390c1671c8207ef26ae4330bc40f911c9`.** Later commits change only this document and screenshots. The reviewer ran no browser checks.

## Limitations and production deferrals

- Prototype only: permissions are client-side data, with no authentication or server enforcement. Accepted invitees' passwords are not stored, so they return through the demo persona switcher.
- Two tabs do not share live state; a stale tab keeps its old view until reloaded.
- Invitations do not expire. One refused because the inviter lost authority becomes usable again if that authority returns.
- Northfield (recruitment) and Horizon (academic) have no seeded administrator, so the editor cannot be shown there.
- Invited members of a partner firm get no partner-firm profile: the partner search, enquiry and bid tools stay closed to them.
- `tor.manage` without `rubric.edit` can still rewrite a rubric draft, including an amendment draft; approval still needs `rubric.approve`.
- `assignments.manage` without `tor.manage` creates an evaluation but cannot add its terms of reference.
- Partner onboarding and enquiries require `shortlist.manage`, which its label does not say.
- The seeded GLPA administrator does not hold `shortlist.manage`, so nobody there can grant it. Only an administrator who holds `bid.prepare` can remove it.

## Decisions for the Technical Lead

1. Should `tor.manage` alone be able to apply a rubric draft? And should `verify.records` / `issue.records` ever be membership permissions? Today verified representative authority governs them.
2. Delegated inviters cannot grant `members.invite` or administration. Confirm.
3. "Delegable authority" is read as the permissions the administrator holds (plus `members.invite`). Confirm.
4. Report approval, decisions and other guarded actions now need the permission as well as the panel role. Confirm.

## Founder walkthrough (local)

```bash
cd .claude/worktrees/ws-org-ia-003 && npm run build && npx vite preview --host 127.0.0.1 --port 4191 --strictPort
```

Open `http://127.0.0.1:4191/#/sign-in`. Sign in as Diane Uwase → Organization → Edit access on Hassan Ndayishimiye. Use the persona switcher to see the result as Hassan. To let Hassan assess the walkthrough evaluation, add them first: Evaluations → EV-2026-0001 → Report and Audit → Add a reviewer. For invitations: Organization → Invite member, copy the reference, switch to Visitor, then "Have an invitation reference?" with a made-up email and password. After a reload, use Switch workspace to return to the organisation.
