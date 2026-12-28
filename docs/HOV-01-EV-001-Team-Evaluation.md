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

# Closure and acceptance record — COU-WS-ACCESS-001 (Buyer/Procurement prototype)

Recorded 2026-12-25 on the authority of COU-WS-ACCESS-001. This is a documentation and verification record only. No source file changed in this pass, nothing was deployed, and PR #11 is **not merged**.

## Return

| Field | Value |
|---|---|
| Assignment | COU-WS-ACCESS-001 — Buyer/Procurement Prototype Acceptance and Closure |
| Authority | Founder experience acceptance and scope clarification, 25 December 2026, as stated in the assignment. Merge remains subject to explicit Founder authorisation. |
| START-01 | Receipt at the top of the COU-WS-ACCESS-001 section; re-checked before this record: local/remote `main` `c588347f82af73fbdd726aec49e4b56bb62e6401`, PR #11 head `a1e764349cddd8d01cb598f9d4ddb833c3b5c9e3`, merge base `c588347...`, PR open and mergeable against `main`, no other open PR; existing worktree clean on the PR branch; main checkout's protected local changes untouched. |
| Starting `main` | `c588347f82af73fbdd726aec49e4b56bb62e6401` |
| Reviewed implementation | `57bd0df390c1671c8207ef26ae4330bc40f911c9` |
| Independent review | R2 (separate agent that wrote no code): `79aa13c` CHANGES REQUIRED; `2e8ba04`, `f09ae44`, `b3e0ed8`, `7d5cd0f` PASS WITH NOTES; **`57bd0df` PASS WITH NOTES**, no further code change required. Reviewer ran no browser checks. |
| Pre-closure PR head | `a1e764349cddd8d01cb598f9d4ddb833c3b5c9e3` (after `57bd0df`: this document and seven screenshots only) |
| Closure record candidate | Docs-only commit on `feat/org-member-access-clarity`; exact final PR head SHA is reported in the HOV-01 return. Source, tests, configuration and build inputs are unchanged from `57bd0df`. |
| Resulting `main` | `c588347f82af73fbdd726aec49e4b56bb62e6401` (unchanged) |
| PR #11 | Open, mergeable, base `main`, branch `feat/org-member-access-clarity`. **Not merged:** explicit Founder authorisation to merge was not found in the authority repository, PR #11 or the assignment. The assignment requires stopping and returning on missing authority. |
| Deployment | None. No hosted preview, infrastructure, service, data or release change. |
| New functional implementation | None. This closure pass adds documentation only. |
| Next owner | Founder: explicit merge authorisation and decisions below. Technical Lead: resolve the material policy conflict and carry-forward items. |

## Founder acceptance boundary

The experience acceptance recorded by this task is **limited to the Buyer/Procurement prototype experience**:

- member directory and access details; editable role titles; configurable permissions; grouped permissions and presets; resulting-access summary; save and cancel; invitation by name and role; invitee-controlled sign-in and membership acceptance with the intended permissions; prototype permission enforcement; member suspension and administrator controls;
- the Buyer/Procurement evaluation experience already accepted in earlier records (matrices, candidate evidence, assessments, reports, organisation navigation), preserved without retrospective change.

This record does **not** accept:

- any other workspace (Bidder/Consulting Firm, Recruitment Agency, Organisation/Employer, Academic Institution, Personal/Individual, Platform Operator, public visitor/onboarding), whether or not it consumes shared components;
- unaccepted features in shared components merely because those components are in this PR;
- production readiness, deployment, real-data processing, prices or any policy recommendation below;
- the open permission-definition conflicts below as settled policy.

Other workspaces remain open and require their own walkthrough and acceptance record. Shared components may be merged only with explicit Founder authorisation and do not imply acceptance of their other consumers.

## Material conflict and corrections

- **Invitation acceptance was not previously implemented.** The earlier assumption that an accepted invitation experience existed was inaccurate: PR #10 recorded name, email and profile with no acceptance. Invitee-controlled sign-in and membership acceptance are new COU-WS-ACCESS-001 prototype functionality, reviewed at `57bd0df`.
- **Material permission conflict (unresolved):** `tor.manage` without `rubric.edit` can currently apply or generate requirement drafts that rewrite a rubric draft, including an amendment draft (`documentIntake.ts` `requireBuyerEditor`, `applyInstrumentDraftToRubric`, `generateInstrumentFromDocuments`; `teamEvaluation.ts` gates). The catalogue presents "manage terms of reference" and "edit rubrics" as distinct permissions. This is not recorded as accepted policy. Whether it blocks the accepted Buyer/Procurement permission-enforcement experience is a Technical Lead/Founder decision; it must be resolved before production or any expansion of acceptance. PR #11 is unmerged in any event because merge authorisation is absent.
- Related definition gaps: `assignments.manage` without `tor.manage` creates an evaluation but cannot add its terms of reference; `shortlist.manage` also gates partner onboarding and enquiries without its label saying so; the seeded GLPA administrator lacks `shortlist.manage`, so nobody there can grant it; `verify.records` and `issue.records` are catalogue entries with no workspace type and govern no membership action, remaining with verified representative authority.
- R2 findings fixed in the reviewed implementation: reusable invitation references (cancelled reference could join with another invitee's permissions, including administration), unchecked assessment recording and document intake, suspended partner-firm access gaps, and two automated-scan defects (held bid preparation access could not be removed; dual buyer/bid role skipped evidence-request checks).
- **Terminology for "Partner":** existing code uses `isPartnerWorkspace` for Recruitment Agency organisations and for the consulting firm `org-kigali-advisory`; the legacy `PartnerWorkspaceView` is mounted only in Recruitment Agency mode. "Partner" is therefore ambiguous between Recruitment Agency, consulting/bid firm and general directory relationship. This record does not rename or re-model anything; see the carry-forward register.

## Final verification on the closure candidate

Performed in the existing worktree on the docs-only candidate (no source change since `57bd0df`):

- `npx tsx --test src/domain/__tests__/*.test.ts`: **364 tests, 364 pass, 0 fail**, 0 cancelled, 0 skipped.
- `npx tsc --noEmit`: clean.
- `npm run build`: clean production build; PWA generated (23 precache entries). Only the pre-existing large-chunk warning.
- `git diff --name-status 57bd0df390c1671c8207ef26ae4330bc40f911c9..HEAD`: `docs/HOV-01-EV-001-Team-Evaluation.md` and `screenshots/ws-access-001/*.png` only; no source, test, config or fixture files differ. The closure candidate adds this document change only.
- Earlier implementation verification stands: 37 scripted headless Chromium checks of journeys A–H on the local production build of `57bd0df`, all pass, no page errors, screenshots in `screenshots/ws-access-001/`. They were not repeated in this docs-only pass. Not checked in a browser: platform-account and partner-access suspension, partner-firm actions, academic and recruitment editors, physical devices, screen readers, other browsers, native-speaker French review.

## Shared capability inventory

No refactor, extraction or new shared architecture was performed. Classification is about what exists now, not what is accepted.

| Capability | Existing component / domain | Current consumers | Limitations / integration gaps | Classification |
|---|---|---|---|---|
| Permission catalogue, groups, presets, type scoping | `src/domain/permissions.ts` (`PERMISSION_CATALOGUE`, `PERMISSION_GROUPS`, `PERMISSION_PRESETS`, `permissionsFor`, `membershipEnded`) | `PermissionPicker`, `MemberDirectory`, `OrganisationSettingsView`, `orgSettings` invitations/admin checks | "No current screen" list is hand-maintained; `verify.records`/`issue.records` have no type and are not offered; catalogue declares applicability, individual commands enforce their own gates; validation of the full matrix is domain tests plus Buyer browser journeys, not every workspace. | Implemented shared domain. |
| Member directory, access details, editor, summary | `src/views/MemberDirectory.tsx`, `PermissionPicker.tsx` (`AccessSummary`) | `OrganisationSettingsView` for all institutional workspace types through Profile and members / Workspace settings | Buyer journey exercised in browser; Northfield and Horizon have no seeded administrator to demonstrate it; self-edit blocked; role title descriptive; `bid.prepare` only delegable for a person with a partner-firm profile; suspended/revoked states partly unexercised. Acceptance claimed only for Buyer/Procurement. | Implemented shared UI component with Buyer-specific acceptance evidence. |
| Member, role-title and permission mutations; suspension and admin controls | `src/domain/orgSettings.ts` (`updateMemberAccess`, `setMemberAccess`, `delegablePermissions`) | All institutional workspace types via settings; suspension also affects scoped representative authority and active workspace contexts | Domain-enforced admin checks, no self-edit, suspended membership cannot be restored by editing permissions; client-side prototype only; no concurrency or last-admin race protection; other workspace admin flows not browser-verified. | Implemented shared domain. |
| Invitations and invitee acceptance | `orgSettings.ts` (`addInvitation`, `cancelInvitation`, `acceptInvitation`); `src/public/PublicFlows.tsx` sign-in invitation form | All institutional workspace types via Organization; invitee path on public sign-in | Random reference, revalidates inviter authority and delegability at acceptance; no expiry, revocation list, single-use replay protection or server atomicity; invitee password not stored; new invitation lifecycle is not shared with legacy Partner draft invitations; accepted applicant becomes demo member with no partner-firm profile. | Implemented shared prototype capability; production engineering required. |
| Workspace nav, overview and switcher | `src/domain/workspaceNav.ts`, `src/components/AppShell.tsx`, `src/views/WorkspaceOverview.tsx`, `src/App.tsx` | All six workspace modes | Grouping only and grants no access; each workspace view still owns its actions and checks; some workspace-specific tools live outside shared sections. | Implemented shared IA shell; does not transfer acceptance. |
| Five-step evaluation engine and panels | `evaluation.ts`, `teamEvaluation.ts`, `teamReport.ts`, `documentIntake.ts`, `InstitutionalEvaluationWorkspace.tsx`, `TeamEvaluationWorkspace.tsx`, `ProcurementWorkspaceView.tsx`; panels `BidReadinessPanel`, `InstitutionalReportsPanel`, `InstitutionalPartnershipsPanel`, `DocumentIntakePanel`, `EvidenceDetailDrawer`, `CandidateEvidenceDashboard`, `ExperienceTotal` | Organisation HR (Cedar Bridge), Kigali firm's own team evaluations, Recruitment Agency (Northfield), Procurement Agency (GLPA) | Procurement-specific restrictions (submitted nominees only, sealed financial envelope, clarification enforcement) are not generic; `tor.manage`/`rubric.edit` conflict; `assignments.manage`/`tor.manage` coupling; `shortlist.manage` bundle; permission checks only prototype-local. | Implemented shared domain and panels with workspace-type gates; Buyer/Procurement earlier evaluation acceptance preserved. |
| Private bid preparation (Bidder) | `BidderWorkspaceView.tsx`; bid-exercise commands and projections in `evaluation.ts`; seeded `org-kigali-advisory` | Eric Mugisha only (`bidder`), as Organisation workspace tab `bidprep` | Not a workspace type; requires `partnerOrgId`; `bid.prepare` permission; invited staff lack firm profile; partner-firm search/shortlist/enquiry projection exists in domain but is not mounted for a consulting firm; not all bidder actions browser-verified. | Bid-preparation module inside Organisation workspace; not Buyer-shared and not a general Bidder workspace. |
| Recruitment Agency / Partner workspace | `PartnerWorkspaceView.tsx`; partner domain in `transitions.ts`, `projections.ts`; shared evaluation panels embedded | Northfield (`org-northfield`), Daniel Okello; isolated second partner `org-riftvalley` in fixtures | Partner onboarding/enquiries rely on `shortlist.manage`; no seeded Northfield administrator; `Partner` name overlaps consulting firm; legacy onboarding pending/declined/expired states are separate from new membership invitations; not browser-revalidated here. | Existing Recruitment prototype; not accepted in this closure. |
| Academic workspace | `AcademicWorkspaceView` in `InstitutionalEvaluationWorkspace.tsx`; academic commands in `institutional.ts`; `CertificateReviewQueue`; `academic.review`/`academic.issue` | Horizon (`org-horizon`), Claudine's academic membership; suspended Mariam seed | No seeded Horizon administrator; no browser check of academic editor; verification/issuance authority remains separate from membership permissions. | Existing Academic prototype; not accepted in this closure. |
| Organisation / employer verification and offers | `OrganisationWorkspaceView.tsx`, `OrganisationDirectoryView.tsx`, verification/offer commands in `transitions.ts` | Cedar Bridge legacy representative Samuel; directory public claims; shared evaluation panel for HR | Separate legacy representative path alongside institutional memberships; no automatic verification; duplicate authority concepts; not accepted in this closure. | Existing Organisation prototype; preserved. |
| Operator Console | `OperatorConsoleView.tsx`, `Operator*.tsx` panels, `operator.ts`, `operatorExtended.ts`, `operatorAnalytics.ts` | Alex Nkurunziza (admin), Maya Niyonzima (support), David Mugisha (commercial) | Separate 23-permission operator model and role templates, not the institutional membership catalogue; metadata-only evaluation oversight; broad open Founder decisions recorded in v0.2.7. | Separate existing prototype; not shared membership and not accepted in this closure. |
| Personal workspace and public visitor / onboarding | Personal views (`MyPassportView`, `ForYouView`, `DiscoverView`, `CvImportView`, `ClaimPartnerInviteView`, `RequestsView`, `ConnectionsView`, `SharePrivacyView`, `SettingsView`); `PublicSite.tsx`, `PublicFlows.tsx`, `PublicUi.tsx`, `onboarding.ts`, public passport/directory views | Individuals (Aline, Grace, Kevin, Jeanne, others), visitor, public invitee | Demo registration/sign-in and simulated digest only; unrelated to institutional membership acceptance; public discover excludes unclaimed/private data per existing records; no browser re-check in this closure. | Existing Personal/public prototype; not accepted or changed here. |
| Shared UI primitives | `EvidenceBadge`, `TrustChip`, `DatePickers`, `SkillCombobox`, `ExperienceTotal`, i18n dictionaries and workspace shell patterns | Across workspaces including Buyer/Procurement | Accessibility, cross-browser and native French review remain incomplete; no design-system extraction performed or proposed by this closure. | Implemented existing components. |

## Workspace status register

**Programme sequence (27 December 2026):** Organisation/Employer closed (PR #14, see `CLOSE-WS-EMP-001.md`; its row below predates that closure) → Buyer/Procurement experience alignment (COU-WS-BUY-002, awaiting Founder experience acceptance) → Academic Institution (not commenced).

Status is evidence in this prototype only. Absence of acceptance is not a defect against this PR unless the workspace is inside the Buyer/Procurement boundary.

| Workspace | Current model, route/entry and personas | Implemented capability | Acceptance status | Open gaps / next owner |
|---|---|---|---|---|
| **Buyer/Procurement** | `WorkspaceMode`/`InstitutionWorkspaceType` `procurement`; `org-glpa`; Diane Uwase (`buyer`, Chair/admin), Hassan Ndayishimiye (`buyer-evaluator`), Solange Iradukunda (`buyer-approver`); enters via persona switch / Workspace settings | Five-step institutional evaluation (submitted nominees only, sealed financial envelope, clarifications, per-submission weighted matrix, evidence, reports/exports/approval); member directory/access editor, permissions/presets, invitations and acceptance, suspension/admin controls through Organization | **Founder-accepted Buyer/Procurement prototype experience** on the authority of COU-WS-ACCESS-001; verified at `57bd0df`; CORR-001 verified at `47059c8`; merge of PR #11 authorised (see Final closure record, 26 December 2026); production open. | `tor.manage`/`rubric.edit` conflict resolved by CORR-001 for the implemented prototype surface. Still open: `shortlist.manage` naming/default admin, invitation lifecycle and production requirements. Owner: Technical Lead then Founder. |
| **Bidder/Consulting Firm** | Organisation workspace for a consulting firm (`org-kigali-advisory`, Eric Mugisha) with its own Bidder navigation; reviewed source `b86ffbe` | Overview tools, independent and linked assignments, TOR and CV extraction (simulated), requirements-driven discovery, shortlist, evaluation matrix, proposed team, reports, submission, saved passports, enquiries, organisation and delegated permissions | **Experience accepted for prototype closure** (Founder direction and Technical Lead assessment, 26 December 2026; see Bidder closure). Not production ready. PR #12 merged at `16c150c` on 26 December 2026. | Carry-forward section D. Owner: Technical Lead. |
| **Recruitment Agency** | `WorkspaceMode`/type `recruitment`; `org-northfield` (and isolated `org-riftvalley`); Sarah Namukasa (administrator), Daniel Okello (member) | Overview tools, talent database, imports and claim, representation, assignments, matching, evaluation, consented client reporting, due diligence, delegated permissions (COU-WS-REC-001, reviewed source `e9ba0e4`) | **Founder-accepted at prototype level**, 27 December 2026 (`CLOSE-WS-REC-001.md`). Not production ready. | Carry-forward sections E and F. Owner: Technical Lead. |
| **Organisation/Employer** | `WorkspaceMode`/type `organisation`; `org-cedar` (Claudine `hr` HR evaluation membership; Samuel Kato legacy representative), `org-kigali-advisory` bidder variant | HR evaluations via shared engine, reports, partnerships, directory; legacy verification queue/record offers/directory/representatives; member access editor for members | Existing prototype; **not accepted in this closure**. | Dual legacy representative vs membership authority; browser recheck of HR editor; policy boundaries on verification/issuance. Owner: Technical Lead. |
| **Academic Institution** | `WorkspaceMode`/type `academic`; `org-horizon`; Claudine Mukamana (`hr`, second membership), Mariam Niyonzima suspended seed | Qualification verification queue with human note, credential issuance (private default), limited partnerships, audit history; member settings/editor shell | Existing prototype; **not accepted in this closure**. | No seeded administrator; browser check of editor and suspended/revoked states missing; verification/issuance policy authority. Owner: Technical Lead. |
| **Personal/Individual** | `WorkspaceMode` `personal`; Aline, Grace, Kevin, Jeanne, Olivier, Esther and others; public passport + personal routes (`for-you`, `my-passport`, `discover`, `cv-import`, `claim-invite`, `requests`, `connections`, `share`, `settings`) | Passport ownership, visibility/share controls, requests/enquiries, connections, CV import, individual invitations/claims, settings | Existing prototype; **not accepted in this closure**. | Real account/auth and data rights; cross-workspace consistency of access requests/evidence; production privacy. Owner: Technical Lead/Founder. |
| **Platform Operator** | `WorkspaceMode` `operator`; Alex Nkurunziza, Maya Niyonzima, David Mugisha; separate console | Role templates/permissions, platform accounts, operators, organisations, partners, onboarding, analytics, support, commercial proposals, health/release simulation, configuration, audit | Existing prototype per v0.2.7 records; **not accepted in this closure**. | Separate operator Founder decisions remain as recorded; production identity/audit; no authority over private evidence. Owner: Founder/Technical Lead. |
| **Public visitor/onboarding** | Public site routes (`home`, `how`, `individuals`, `institutions`, `explore`, `passport`, `register`, `register-institution`, `sign-in`); visitor persona, demo persona buttons and public invitation acceptance form | Public discovery of approved public passports, public passport view, registration/sign-in simulation, institution entry hints, invitation-reference acceptance | Existing prototype; **not accepted in this closure** beyond invitation acceptance included in Buyer boundary. | Real authentication/authorisation, no hosted preview evidence, public privacy controls, invitation expiry/replay protection. Owner: Technical Lead. |

### "Partner" terminology reconciliation

- Current code: `Organisation.isPartnerWorkspace` is set for Northfield and Rift Valley (recruitment agencies) and Kigali Engineering Advisory (consulting firm), and is used by operator lists, directory filters, legacy `PartnerWorkspaceView` and evaluation workspace-type fallback. `Person.partnerOrgId` attaches a person to that organisation for bid/firm projections.
- Legacy prototype language calls the recruitment onboarding workspace "Partner Workspace"; EV-001 also refers to recruitment partners and consulting firms as separate participant types.
- Recommended clarification for a future product/IA decision, **not implemented here**: reserve **Recruitment Agency** for the `recruitment` workspace, **Bidder / Consulting Firm** for private bid preparation, and use "partner" only for a directory/relationship description (retaining internal flags as legacy until authorised replacement). No acceptance of either workspace follows from this record.

## Carry-forward register

### A. Other-workspace prototype gaps (prototype scope; not automatically engineering backlog)

These need a Founder/Technical Lead decision on whether to commission further prototype work; they are not silently deferred to engineering.

1. **Bidder/Consulting Firm first-class experience:** decide whether it remains a private module inside Organisation or becomes its own workspace type; define firm profile, firm staff onboarding, partner-operations UI, and navigation. Currently only `org-kigali-advisory`/Eric is seeded and organisation mode is used.
2. **Firm staff invitation gap:** invited members accepted through `acceptInvitation` do not receive `partnerOrgId`, so partner-firm search/enquiry/bid tools and `bid.prepare` stay closed; decide intended firm-staff invitation flow before demonstrating it as a capability.
3. **Seeded administrator gaps:** Northfield and Horizon have no seeded administrator, so the member access editor cannot be demonstrated there (although the shared settings view is wired).
4. **Browser coverage gaps:** academic and recruitment member editors, platform-account and partner-access suspension, partner-firm actions, revoked membership, other browsers/devices, screen readers and native French review are not covered by the 37 checks or this closure pass.
5. **Permission definition and naming gaps:** `tor.manage` vs `rubric.edit` (resolved by CORR-001 for the implemented prototype surface); `assignments.manage` without `tor.manage` cannot add TOR; `shortlist.manage` bundles partner onboarding/enquiries under a misleading label; seeded GLPA admin cannot grant `shortlist.manage`; decide whether `verify.records`/`issue.records` ever become membership permissions; keep `NO_MEMBER_SCREEN` list maintained.
6. **Terminology and IA:** reconcile "Partner" labels/README/legacy views with Recruitment Agency, Bidder/Consulting Firm and directory relationships; do not rename as part of this closure.
7. **Other-workspace acceptance:** each remaining workspace needs its own walkthrough/acceptance record; earlier prototype records are preserved as written and are not reopened here.

### B. Production engineering requirements (separate engineering authority required)

1. Real identity and authentication: server-side accounts, secure password hashing/KDF, MFA/SSO options for institutions, session management, recovery, rate limiting; replace demo persona switching and simulated digest.
2. Invitation lifecycle: server-generated high-entropy references, expiry, single-use atomic consumption, revocation, replay protection, safe delivery and acceptance transaction; revalidate inviter authority at acceptance; never rely on client storage.
3. Authorisation and isolation: enforce every command and projection server-side; tenancy and per-membership isolation; versioned permission policy; last-administrator and self-edit safeguards under concurrency; platform-account and partner-access suspension enforced across all reads/writes; no buyer/bidder leakage of private notes, scores, drafts, evidence or competitor data.
4. Data and audit: durable database with migrations/backups, tamper-evident append-only audit, retention/deletion and data-residency rules, secrets management, observability/monitoring, incident response; production-grade file intake for TOR/documents with malware scanning, storage, OCR provenance and size limits.
5. Evaluation integrity: server-enforced frozen rubric/submission snapshots, conflict-of-interest controls, separation of human decision from calculation, report version/approval/export provenance and sealed-envelope handling for financial stages.
6. Quality and accessibility: automated and manual accessibility audit (keyboard, focus, screen readers), EN/FR native review, cross-browser/device testing, security testing/threat model, performance and offline/PWA cache governance; no deployment until gates and explicit authority are satisfied.

### C. Unresolved policy decisions and owners

| Decision | Current prototype behaviour | Recommendation (not implemented) | Owner |
|---|---|---|---|
| TOR vs rubric editing separation | **Resolved by CORR-001** for the implemented prototype surface (previously `tor.manage` alone could apply/generate rubric or amendment drafts) | Keep `tor.manage` for TOR/intake/requirement drafting; require `rubric.edit` to change rubric/amendment drafts; approval remains `rubric.approve`. Resolve conflict before production or wider acceptance. | Founder + Technical Lead |
| `verify.records` / `issue.records` | In catalogue but offered to no workspace type; verified representative authority governs record verification/issuance | Keep them out of membership permissions unless a separate policy decides otherwise; do not infer verification authority from workspace permissions. | Founder |
| Delegated inviter limit and delegable authority | Admin may invite; inviter needs `members.invite`; delegated inviter cannot grant `members.invite` or `manage.representatives`; delegable = permissions held by actor | Confirm this limit and definition; keep authority check at acceptance; define any reserved authorities. | Technical Lead/Founder |
| Evaluation decisions and report approvals | Require functional permission (`decision.record`, `report.approve`, etc.) **and** assignment/panel role | Confirm dual requirement for decisions, approvals, reassessments and clarifications; keep conflict-of-interest checks. | Technical Lead/Founder |
| Invitation expiry, single use and revocation | No expiry/revocation list; reference reusable until inviter loses authority (then usable again if authority returns); acceptance revalidates delegability | Define expiry, single-use/revocation semantics and display of pending invitations for production and prototype consistency. | Technical Lead |
| `shortlist.manage` naming and bundled partner actions; assignment creation/TOR coupling | `shortlist.manage` gates shortlist, team building, partner onboarding/enquiries; `assignments.manage` creates evaluation without TOR capability; GLPA admin lacks `shortlist.manage` | Separate or relabel permissions only after decision; seed an administrator who can grant the intended set in demos. | Technical Lead |
| Bidder/Consulting Firm taxonomy and "Partner" terminology | Bidder lives in Organisation mode with partner flag; Recruitment uses Partner view | Treat Bidder/Consulting Firm as a distinct experience or explicitly retain module-in-Organisation; clarify terms before any redesign. | Founder (product decision) |
| Suspension and authority cascade | Membership suspension blocks that membership and cascades only scoped representative authority; other institutions unaffected | Confirm desired cascade and whether any suspended membership may retain legacy representative authority; keep no self-restore. | Technical Lead/Founder |
| Scope of this acceptance and other-workspace acceptance | Acceptance recorded only for Buyer/Procurement experience; shared components unaccepted for other consumers | Confirm boundary; commission separate acceptance per workspace. | Founder |

## Bidder review brief (read-only; no acceptance implied)

**Status:** existing prototype evidence only; not accepted by COU-WS-ACCESS-001; no new implementation in this review.

### What exists today

- **Type/mode:** not a WorkspaceMode or `InstitutionWorkspaceType`. It is an Organisation workspace (`org-kigali-advisory`, `isPartnerWorkspace: true`, `workspaceType: 'organisation'`) for `bidder` Eric Mugisha, with `partnerOrgId: 'org-kigali-advisory'`, default tab `bidprep` and a separate `Evaluations` entry for the firm's own team evaluations under the shared engine.
- **Private bid workspace (`BidderWorkspaceView`):** seeded `GLPA-2026-014` bid exercises (`bidex-kigali-014`, plus `019`); create private exercise from an open approved assignment; add nominees/alternatives (with optional Work Passport link or alternative evidence note); private internal notes; separate firm and proposal document metadata; internal nominee clarifications; authorised snapshot submission; buyer clarification responses only for own submissions; private estimate/readiness computed in the projection. Buyer and operator views are denied; access requires active account, active membership, partner profile and `bid.prepare` on changes; suspended firm membership blocks exercise list and reads (last R2 fixes at `57bd0df`).
- **Own-firm evaluations:** shared D14 team evaluation workspace is reachable from the firm Organisation workspace for its own team evaluations (`assignments.manage`, `tor.manage`, `rubric.edit`, `rubric.approve`, `assessment.record`, `report.export` seeded on Eric), with no buyer assignment access.
- **Member administration:** because Eric holds `manage.representatives`, the shared organisational settings/member page is available to him as a prototype administrator. Invited/joined members do not receive a partner-firm profile, so they cannot use the bid workspace or firm tools by default; `bid.prepare` is only delegable to someone already having the firm profile and is listed for removal on existing staff.
- **Partner-firm projections in domain:** `projectPartnerWorkspace`, partner shortlist and enquiry commands work for a partner-profile person against a partner workspace organisation (`org-kigali-advisory` is authorised when active), but the UI mounts `PartnerWorkspaceView` only in `recruitment` mode. There is no dedicated consulting-firm discovery/shortlist/enquiry screen for Eric in the current shell.

### Existing vs missing (review checklist)

| Area | Existing | Missing / gap |
|---|---|---|
| Workspace identity and onboarding | Seeded Organisation workspace for one consulting firm; persona selector entry; shared workspace shell/overview | First-class Bidder/Consulting Firm type or explicit product decision to remain module; firm self-onboarding/claim path; seeded multi-member firm; dedicated route/landing; unambiguous separation of buyer and bidder contexts. |
| Private bid preparation | Exercises, nominees/alternatives, notes, documents, internal clarifications, buyer clarification responses, snapshot submission, private estimate | Browser verification of all bidder journeys and permission variations; production isolation/encryption; conflict/dual-role UX testing; expiry/deadline edge-case UX; audit/export for bidder. |
| Own-firm team evaluation | Shared evaluation engine embedded for Organisation workspace under D14 | Permission coverage and browser validation in bidder context; distinction from buyer evaluations in navigation/labels; buyer-specific procurement restrictions must not be assumed or bypassed. |
| Firm search, shortlist, enquiries, onboarding | Domain projections/commands `projectPartnerWorkspace`, shortlist/enquiry functions with partner profile + permissions | No consulting-firm UI mounting of these partner operations; invited staff lack firm profile; seeded Northfield Partner view is Recruitment Agency-specific and has no seeded admin; clarify whether these tools are in Bidder scope at all. |
| Members, access, invitations | Shared member directory/editor/settings and invitation acceptance reachable where the user has admin/invite permission; Eric holds `manage.representatives` | Invited member gets no `partnerOrgId` so firm tools remain closed; no seeded second firm member/admin demo; `bid.prepare` gating and removal edge cases need visible explanation; browser walkthrough for firm editor not done. |
| Shared Buyer components that may be reused without transferring Buyer authority | Permission catalogue/presets/groups, `MemberDirectory`, `PermissionPicker`, `AccessSummary`, `OrganisationSettingsView`, domain `orgSettings` membership/invitation commands, workspace nav/overview shell, invitation acceptance form, shared evaluation panels | Reuse must be configured for bidder/consulting type and permissions, not by granting Buyer roles or procurement rules; procurement-only restrictions (submitted nominees, sealed financial envelope, buyer decision/report authority) stay with Buyer; private bid notes/estimates must never leak to buyers; invited staff/profile gap must be solved; no refactor/extraction performed. |
| Public directory and personal records | Public discovery and public passport views, individual requests/evidence responses | Bidder-specific colleague/company profile, verification of firm credentials, and production identity/data controls are not built; do not infer acceptance from personal/public prototype records. |

### Suggested preview and walkthrough (local synthetic build only)

```bash
cd .claude/worktrees/ws-org-ia-003 && npm run build && npx vite preview --host 127.0.0.1 --port 4191 --strictPort
```

Open `http://127.0.0.1:4191/#/sign-in` (or the app root and Demo controls). Use **Reset demo data** if the stale-save notice appears.

1. **Bidder:** choose **Eric Mugisha (Bidder · Kigali Advisory)**. Confirm landing in the Organisation workspace for Kigali Engineering Advisory with **Private bid readiness** first and **HR evaluations and shortlists** alongside; switch workspace menu shows authorised context(s) only. Open bid exercises, add a nominee and private note, view private estimate, and confirm no Buyer workspace is exposed.
2. **Buyer denial:** switch to **Diane Uwase** (Buyer · Chair · GLPA); confirm Procurement workspace opens and bidder-only/private bid notes are not shown. Switch back to Eric and confirm the buyer workspace/evaluations outside the firm are not accessible.
3. **Firm evaluations:** as Eric open the firm's team evaluation entry; confirm own-firm evaluation view is distinct from private bid prep and no buyer evaluation is listed.
4. **Members/invitations:** as Eric open Organization → member list (self-edit is blocked); invite a member, copy the reference, switch to **Visitor**, use **Have an invitation reference?** on `#/sign-in` with a made-up email/password, and confirm the joined member appears in the demo switcher but cannot open private bid tools (no firm profile). Use **Daniel Okello** for Recruitment Agency comparison and **Claudine Mukamana** if reviewing Organisation/Academic contexts.
5. **Public/visitor:** select **Visitor (Signed out)** and confirm public routes/passport views only; no Buyer or bidder private data.

Not covered by this suggested walkthrough: a hosted preview (none exists), real devices/screen readers/other browsers, native French review, or production authentication/isolation. This brief adds no feature and grants no acceptance.

## Confirmation

- No functional implementation, source edit, policy change, refactor, shared architecture extraction, CI/auto-fix, infrastructure change or deployment was performed in this closure pass.
- Documentation is the only change in the closure candidate; reviewed implementation remains `57bd0df390c1671c8207ef26ae4330bc40f911c9`.
- PR #11 remains **open and unmerged**; `main` remains `c588347f82af73fbdd726aec49e4b56bb62e6401`. Merge requires explicit Founder authorisation, which was not found; the material `tor.manage`/`rubric.edit` conflict is also unresolved.
- The overall coVouched prototype, Evaluation Engine, and every other workspace remain open and unclosed. No deployment or production claim is made.


---

# COU-WS-ACCESS-001-CORR-001 — Permission separation correction (TOR management / rubric editing / rubric approval)

**Status:** implemented, tested, independently reviewed, documented and pushed to PR #11 as a reviewed successor. **Not merged; not deployed; not overall prototype closure.** Next owner: coVouched Technical Lead for final closure assessment.

## START-01 compliance exception and recovery receipt (2026-12-25)

**Compliance exception recorded:** implementation of CORR-001 began before the required Founder approval was evidenced. The original START-01 for CORR-001 is **not** retrospectively recorded as passed.

**Recovery checkpoint observed before further implementation:**

| Item | Observed / disposition |
|---|---|
| Authority | Founder Authorisation of 25 December 2026 explicitly approved the permission separation direction, assignment creation under `assignments.manage` including generated defaults, requiring `tor.manage` for explicit TOR content, the permission-sensitive evaluation-creation UI correction, CORR-001 completion, functional verification, independent R2 review, and committing/pushing the reviewed successor to PR #11. No further Founder approval was required inside the defined scope. Merge and deployment were expressly not authorised. |
| Branch / remote refs | Worktree on `feat/org-member-access-clarity`; local HEAD and remote `origin/feat/org-member-access-clarity` both `a72690a1f0e6267330b51dbd5286f2d48be14eb4`; `main` and `origin/main` both `c588347f82af73fbdd726aec49e4b56bb62e6401`. |
| PR #11 | Open, unmerged, mergeable clean, base `main`; starting head `a72690a1f0e6267330b51dbd5286f2d48be14eb4`. |
| Uncommitted inventory | Seven modified source files (`documentIntake.ts`, `evaluation.ts`, `institutional.ts`, `teamEvaluation.ts`, `DocumentIntakePanel.tsx`, `ProcurementWorkspaceView.tsx`, `TeamEvaluationWorkspace.tsx`) and one untracked test (`permissionSeparation.test.ts`). Assessed against the approved mapping: conforming work was retained, not reset, discarded or overwritten. |
| Protection | Main checkout and unrelated local changes were left untouched; all implementation and verification occurred in worktree `.claude/worktrees/ws-org-ia-003`. |
| Authority conflicts / unexpected changes | None found. Recovery disposition: proceed within the bounded correction; continue preserving approved Buyer/Procurement experience and prior evidence. |

**Original conflict reproduced in the interrupted CORR-001 run before correction:** with the seeded Buyer membership narrowed through the access-editor command, `tor.manage` without `rubric.edit` allowed `applyTorExtraction` (17 rubric criteria added), `addManualDocumentText` and `generateInstrumentFromDocuments`; `rubric.edit` without `tor.manage` allowed `addManualDocumentText` and `applyTorExtraction` (which wrote `torSourceDoc`); `draftTeamRequirements` and `saveTeamDraft` succeeded with `tor.manage` only. Those results motivated the bounded correction.

## Founder-approved permission mapping implemented

| Permission / operation | Approved behaviour |
|---|---|
| `assignments.manage` | Assignment creation and applicable assignment-management functions. Generated default TOR metadata may remain part of assignment creation. Does not grant explicit TOR editing, rubric editing or approval. |
| `tor.manage` | TOR/source-document intake and explicit TOR metadata or content changes. Explicit `torTitle` and `torText` on assignment creation and update require this permission. Does not independently permit rubric generation, application, editing or amendment. |
| `rubric.edit` | Instrument and requirement generation, proposed-requirement editing, removal, weights, rubric application, criterion/role editing, amendment creation, and team requirement drafting/saving/amendment. Does not grant TOR source intake or approval. |
| `rubric.approve` | Approval only, subject to existing assignment role, conflict-of-interest and lifecycle safeguards. Does not grant editing. |
| Combined `applyTorExtraction` | Requires both `tor.manage` and `rubric.edit`. |
| Team requirements | `draftTeamRequirements`, `saveTeamDraft` and `amendTeamRequirements` require `rubric.edit`; `approveTeamRequirements` requires `rubric.approve` with existing applicable authority. |

No new permission identifiers were introduced. Assignment role, conflict, lifecycle and active-membership checks remain in place.

## Implementation

- **Starting committed candidate:** `a72690a1f0e6267330b51dbd5286f2d48be14eb4`.
- **Final implementation SHA:** `47059c886b88f5c36395bed2bcd2f76a10ca90ca` — two commits over the starting candidate:
  - `7630460bed2316c66dedd8a5a5303efe15fc6fda` — `fix(ws-access): separate TOR management from rubric editing`.
  - `47059c886b88f5c36395bed2bcd2f76a10ca90ca` — `fix(ws-access): close CORR-001 review findings` (fixes from the first R2 review; no source change after this revision).
- **Handover head:** the docs-only commit after `47059c886b88f5c36395bed2bcd2f76a10ca90ca` that adds this HOV-01 CORR-001 record (no source or test change after the reviewed implementation SHA); pushed to PR #11.

**Changed files (implementation, `a72690a..47059c8`):**

- `src/domain/documentIntake.ts`: `requireBuyerEditor` replaced by permission-specific `requireBuyerPermission`; `attachSourceDocument` requires `tor.manage`; generation, proposed-requirement editing/adding/removal and `applyInstrumentDraftToRubric` require `rubric.edit`.
- `src/domain/evaluation.ts`: added all-required helper; explicit `torTitle`/`torText` own properties on `createAssignmentDraft` and `updateAssignmentDraft` require `tor.manage` (including explicit `undefined`, closing the patch bypass); `applyTorExtraction` requires both `tor.manage` and `rubric.edit`.
- `src/domain/institutional.ts`: explicit own-property `torTitle`/`torText` on `createInstitutionalAssignment` require `tor.manage`; generated defaults remain under `assignments.manage`.
- `src/views/InstitutionalEvaluationWorkspace.tsx`: the legacy institutional creation form gates the TOR text field on `tor.manage`, shows a read-only notice otherwise, and omits `torText` when the member lacks `tor.manage` so default-metadata assignment creation still works.
- `src/domain/teamEvaluation.ts`: `draftTeamRequirements` and `saveTeamDraft` require `rubric.edit`; existing `amendTeamRequirements` remains `rubric.edit` and approval remains `rubric.approve` with safeguards.
- `src/views/DocumentIntakePanel.tsx`: separate `tor.manage` intake fieldset and read-only notice from `rubric.edit` review/apply fieldsets and read-only notice; generate button and document selection require `rubric.edit`; read-only rubric notice also appears before an instrument draft exists.
- `src/views/ProcurementWorkspaceView.tsx`: extract buttons require both permissions; amendment inputs and button are disabled without `rubric.edit`; approval remains gated on `rubric.approve`.
- `src/views/TeamEvaluationWorkspace.tsx`: requirements view-only state separated from approval; requirements edit controls and amendment action require `rubric.edit`; approval controls require `rubric.approve`; creation UI distinguishes combined TOR + rubric entry, rubric-edit-only manual entry, assignment-only "Create evaluation" with explanation, and read-only visibility. Corresponding English and French wording added.
- `src/domain/__tests__/permissionSeparation.test.ts` (new): focused tests for positive/negative separation, combined operations, approval-only safeguards, revocation, approved-data preservation, generated defaults, and explicit TOR fields on `createAssignmentDraft`, `updateAssignmentDraft` and `createInstitutionalAssignment`.

## Acceptance criteria A–I mapping

| Criterion | Evidence |
|---|---|
| A — Negative and positive permission separation | `permissionSeparation.test.ts`: `tor.manage` allows TOR intake only and refuses rubric generation/edits/application/amendments; `rubric.edit` allows instrument/rubric/requirement work and refuses TOR intake/approval; `tor.manage`/`rubric.edit` checks use the normal `updateMemberAccess` editor commands. Browser scenarios A, B, E. |
| B — Combined TOR + rubric workflow | `applyTorExtraction` requires both domain permissions; team combined create/extract UI requires both; combined access succeeds and single-permission absence refuses. Domain combined test; browser scenario C. |
| C — Approval-only | `approveRubric` and `approveTeamRequirements` allow approval with `rubric.approve` but refuse editing/amendments; role, conflict and lifecycle safeguards retain existing refusals. Domain approval test; browser scenario D (approve and lock valid requirements; no edit/amend controls). |
| D — No bypass through intake, generation, amendment or direct commands | `attachSourceDocument`/`addManualDocumentText`, `generateInstrumentFromDocuments`, proposed-requirement edits/add/remove/weights, `applyInstrumentDraftToRubric`, `updateRubricCriterion`, `updateRubricRole`, `createRubricAmendment`, `applyTorExtraction`, `createAssignmentDraft`, `updateAssignmentDraft`, `createInstitutionalAssignment`, team draft/save/amend/approve covered by domain tests; UI controls and read-only notices checked in browser scenarios A, B, E. |
| E — Revocation blocks subsequent changes from a previously opened/prepared screen | Domain test revokes `rubric.edit` after draft generation and confirms subsequent edit/apply commands refuse and leave data unchanged; browser scenario A creates a draft under full permissions, revokes `rubric.edit` through the normal admin/access-editor workflow, then confirms the existing draft is read-only and has no apply/amend action. Supported-model limitation recorded below. |
| F — Existing approved rubrics, scores and snapshots unchanged | Domain revocation test compares approved rubric versions, assessments and submissions before/after refused operations; approval test confirms prior approved rubric content and approval metadata preserved while a new version is approved; full existing suite passes. |
| G — Buyer workflows pass | Browser scenarios A–F exercise Buyer/Procurement: prepared draft and approved read-only views, manual requirements entry, combined TOR extraction, approval-only locking, assignment creation without rubric editing, read-only visibility, matrix/report viewing, and French label/notice wording. |
| H — Shared consumers do not gain access or regress | Full domain suite (370/370) includes existing workspace-permission/shared-consumer tests. Browser regression smoke scenarios G–J exercise Organisation/HR, Recruitment, Bidder own-firm evaluation and Academic workspace entry without page errors; only unaffected controls and read access render. |
| I — Preservation of Founder-accepted Buyer/Procurement experience and existing data | Existing Buyer/Procurement flows and layout preserved with permission-sensitive controls/notices only; no redesign, new permission identifiers, production/infra change, deployment or merge. Prior `57bd0df` verification evidence retained; no existing approved data changed by refusals. |

## Verification on the final implementation SHA

Run in worktree `.claude/worktrees/ws-org-ia-003` with `PATH=/opt/homebrew/bin:$PATH` on implementation `47059c886b88f5c36395bed2bcd2f76a10ca90ca` (later commits change documentation only):

- `npx tsx --test src/domain/__tests__/*.test.ts`: **370 tests, 370 pass, 0 fail**, 0 cancelled, 0 skipped, 0 todo. This includes 6 new tests in `permissionSeparation.test.ts`; the previously reported **369-test intermediate result** from the interrupted run is recorded separately and is not the final verification result.
- `npx tsc --noEmit`: clean, no output.
- `npm run build`: clean production build; generated `dist/assets/index-CeYxQBJu.js` and `dist/assets/index-CRLBKwJC.css`; PWA generated 23 precache entries. Only pre-existing Vite config-loader and chunk-size warnings.
- Headless Chromium browser verification (Playwright Core 1.63.0, Chrome channel, headless) against the local production build (`assets/index-CeYxQBJu.js`) served at `http://127.0.0.1:4191`: **10 scenarios, 80 PASS checks, 0 scenario failures, 0 page/console errors**. Script executed from temporary storage and not committed. Scenarios: A tor-only/revocation prepared draft; B rubric-edit-only manual path and positive amendment action; C combined TOR+rubric extraction; D approval-only approve-and-lock; E assignment creation without rubric editing plus English/French wording; F read-only visibility plus approved matrix/report; G shared Organisation/HR; H shared Recruitment; I shared Bidder own-firm evaluation; J shared Academic workspace smoke. All permission changes were made through the normal on-screen administrator/access-editor workflow; no browser permission injection was used.
- Shared-consumer regression scope: the domain suite covers shared commands and workspace permissions; browser smoke confirms affected shared workspaces still render and preserve combined extraction controls where seeded permissions allow, without claiming acceptance for those workspaces.

**Prior evidence preserved, not rerun as CORR-001 evidence:** the earlier COU-WS-ACCESS-001 candidate `57bd0df390c1671c8207ef26ae4330bc40f911c9` recorded 364/364 domain tests, clean typecheck, production build and 37 scripted browser checks; those remain prior evidence only. The earlier R2 review was on `57bd0df` and is not relied on for these source changes.

## Independent R2 review

**R2 disposition on final source revision `47059c886b88f5c36395bed2bcd2f76a10ca90ca`: PASS WITH NOTES.**

- The independent R2 reviewer (separate agent, no implementation role, read-only, no edits/commits/pushes/merges) first reviewed `7630460bed2316c66dedd8a5a5303efe15fc6fda` and returned **CHANGES REQUIRED** with two blocking findings: (1) `updateAssignmentDraft` accepted explicit own-property `{ torTitle: undefined }` / `{ torText: undefined }` under `assignments.manage` + `rubric.edit`, erasing TOR fields without `tor.manage`; (2) the legacy institutional creation form unconditionally sent `torText: ''`, preventing assignment creation under `assignments.manage` without `tor.manage`. Both were fixed in `47059c886b88f5c36395bed2bcd2f76a10ca90ca` with regression tests and re-reviewed.
- R2 confirmed both blocking findings resolved with custom domain probes and full diff review: own-property TOR gating on creation/update, explicit `undefined` denial without `tor.manage` with fields intact, generated defaults still allowed, explicit TOR fields allowed with `tor.manage`, and institutional creation UI omits unavailable TOR text and shows an EN/FR read-only notice.
- R2 independently ran on `47059c8`: `npx tsx --test src/domain/__tests__/*.test.ts` — 370 tests, 370 pass, 0 fail; `npx tsc --noEmit` — pass. R2 did not re-run the production build in the second round (they ran it on `7630460` and it passed; the implementer's build on `47059c8` passed). R2 ran no browser checks; browser checks are implementer-run evidence.
- R2 non-blocking notes: with `tor.manage`, explicit `undefined` TOR properties remain permitted and could write `undefined` through the spread (authorised, no permission bypass; field-invariant hardening optional); `InstitutionalEvaluationWorkspace` checks the current workspace membership while the domain checks any active membership in the organisation (conservative under-show, not an over-grant); there are no component-level UI tests for those views; browser verification is implementer-run.
- Earlier R2 `PASS WITH NOTES` on `57bd0df` was not relied on for CORR-001 source changes.

## Limitations and production deferrals

- **Revocation model:** the prototype stores state in browser localStorage and has no live cross-tab state synchronisation. Revocation was verified through the normal administrator/access-editor update and subsequent supported state/route render (and at domain command level against the revoked state), not as live cross-tab revocation. Production server-side authorisation and session handling remain engineering work.
- **Legacy `DocumentIntakePanel` / earlier Procurement view:** their controls were corrected and compiled, and their shared domain commands are covered by tests. Current seeded member journeys mount `TeamEvaluationWorkspace`, so those legacy earlier-view screens were not reachable through normal seeded member journeys for browser exercise in this pass; this is not claimed as a browser-verified legacy screen.
- **Browser scope:** desktop 1360×900 in headless Chrome only; mobile/responsive layouts, other browsers/devices, screen readers and native-speaker French review were not performed. French checks cover the new creation label/explanation wording in scenario E.
- **Prototype-only controls:** membership permissions and UI checks are client-side prototype demonstrations, with no server enforcement, durable audit, concurrency/last-admin protection, invitation lifecycle expiry/single-use or production identity. No new workspace feature was implemented to facilitate this correction.
- **Other workspaces:** Bidder, Recruitment, Organisation/HR, Academic, Personal and Operator remain outside the Buyer/Procurement acceptance boundary; smoke/domain checks are not acceptance reviews.
- **Unchanged carry-forward decisions:** the existing workspace status register, shared capability inventory, Bidder review brief and remaining carry-forward policy recommendations above are preserved. The `tor.manage`/`rubric.edit` conflict is resolved by this correction for the implemented prototype surface; other carry-forward items remain open.

## Merge, deployment and acceptance status

- **PR #11:** open, unmerged; reviewed successor pushed to `feat/org-member-access-clarity`; remote head verified as the docs-only handover commit after `47059c886b88f5c36395bed2bcd2f76a10ca90ca` (final implementation SHA); base `main` remains `c588347f82af73fbdd726aec49e4b56bb62e6401`; mergeability verified clean at handover. The exact pushed PR head is returned in the final HOV-01 receipt.
- **Merge authority:** explicit Founder merge authorisation is **not** given in this assignment; PR #11 remains unmerged. No deployment or infrastructure change was made.
- **Acceptance boundary:** Buyer/Procurement prototype acceptance boundary is preserved; CORR-001 is a permission-separation correction within that prototype scope, not overall prototype closure. Next owner: coVouched Technical Lead for final closure assessment.


---

# Final closure record — Buyer/Procurement prototype (COU-WS-ACCESS-001 Final Closure)

Recorded 2026-12-26. Documentation only. Earlier records above are preserved as written; where they say PR #11 is unmerged, awaiting authority, or that the `tor.manage`/`rubric.edit` conflict is open, this record supersedes them.

## Closed within the Buyer/Procurement acceptance boundary

- COU-WS-ORG-IA-003 (including COU-WS-ORG-IA-003-CORR-001)
- COU-WS-ACCESS-001
- COU-WS-ACCESS-001-CORR-001: completed, verified and independently reviewed (independent TOR management, rubric editing and rubric approval permissions; assignment creation with generated default metadata; explicit TOR-field permission enforcement; combined-operation permission checks; permission-sensitive creation interface; approved evaluation data and accepted workflows preserved)

The acceptance boundary is unchanged from "Founder acceptance boundary" above. This does not close the overall prototype, the Evaluation Engine or any other workspace, and no other workspace's acceptance state changes.

## Authority

- **Technical Lead:** disposition PASS, cleared for merge subject to explicit Founder authorisation.
- **Founder:** merge authorisation as stated in the Final Closure assignment ("Explicit Founder merge authorisation accompanying this assignment"), submitted to the coding agent in the working session by the repository owner on 26 December 2026. No separate authorisation text was attached.
- **Founder-approved CORR-001 permission mapping:** 25 December 2026.

## START-01 receipt (2026-12-26, before any change)

| Check | Result |
|---|---|
| Remote `main` | `c588347f82af73fbdd726aec49e4b56bb62e6401` |
| PR #11 head / remote branch | `9c08dbdd069985bd46284e6ca562b2a8e416ffc0` |
| PR #11 state | Open, not draft, `MERGEABLE` / `CLEAN`, base `main`; no status checks configured |
| Source and tests since `47059c886b88f5c36395bed2bcd2f76a10ca90ca` | Unchanged; only this document differs |
| Worktrees | Closure worktree clean; main checkout's local changes (`dev-dist/sw.js`, `.claude/`, `package-lock.json`) left untouched |
| Blocking issues | None identified |

The CORR-001 START-01 compliance exception and recovery receipt above stands; that original checkpoint is not marked as passed.

## Final verification evidence (implementation `47059c886b88f5c36395bed2bcd2f76a10ca90ca`)

- 370/370 domain tests passed; clean typecheck; successful production build.
- 10 browser scenarios, 80 passed checks. These were run by the implementer.
- Independent R2: PASS WITH NOTES. Both initial blocking findings were corrected and re-reviewed. The reviewer independently ran the domain tests and typecheck and ran no browser checks.
- The browser and independent review cycle was not repeated for this documentation-only closure.

## Carried forward, not implemented

The workspace status register, shared capability inventory, Bidder review brief and unresolved policy register above are preserved. Remaining limitations: production authorisation and session handling; invitation lifecycle and concurrency safeguards; data-integrity hardening; legacy view reconciliation; browser test reproducibility (the CORR-001 browser script was not committed); broader accessibility and device coverage; Bidder firm-profile and invited-staff access gaps; recruitment and academic workspace coverage. Shared-component regression checks do not accept any other workspace.

## Merge, deployment and next owner

PR #11 is merged by merge commit after this record is pushed. The resulting `main` SHA cannot be contained in the commit it identifies, so it is reported in the HOV-01 return and recorded by PR #11 itself. No deployment. No Bidder implementation is authorised. Next owner: coVouched Technical Lead and Founder, jointly reviewing the Bidder/Consulting Firm experience.

---

## D. Bidder closure carry-forward (26 December 2026)

Added at COU-WS-BID-001 closure. These are engineering requirements and open notes. None was fixed by the closure. They supersede section A items 1 and 2 only where the Bidder prototype now shows the experience.

### Founder walkthrough finding

**The uploaded SEZ team requirements were not recognised successfully.** The document was not available to the closure work, so the cause is not established. One candidate to check first: the deterministic reader (`src/domain/teamTor.ts`) starts a role only on lines shaped like `Role:`, `Position:`, `Expert 1:`, `Key expert …:` or `Team member …:` (and French equivalents). Engineering should reproduce with the original document.

### Engineering requirements

1. Real-world TOR extraction, document layouts and format support (tables, numbered headings, scanned PDF).
2. Structured CV extraction beyond heading-based text.
3. Requirements-to-passport field mapping, including language requirements (none is read today) and field of study (read from titles).
4. Matching accuracy and evidence explanations (keyword, date and degree rules today).
5. Evaluation calculation and scoring reliability.
6. Country of assignment separated from country of residence; claimed CV records currently carry residence as the assignment country.
7. Unknown geography stored as unknown; today a CV without a country yields "Burundi".
8. Identity-safe candidate confirmation: a hand-typed namesake without a passport can read "Confirmed".
9. Evidence attribution and Buyer visibility enforced server-side.
10. Consent, privacy, retention and workspace isolation.
11. Production authentication and permission enforcement. New invitations default to `reports.view`, which lets the member read assessments; confirm that default.
12. Reliable integration between extraction, matching and evaluation.
13. Complete Buyer regression coverage: the original 80-check script is lost; the current Buyer browser journey is a shorter reconstruction and its matrix assertion is shallow.
14. Buyer wording is proven by domain tests; no browser step opens a submitted record as the Buyer.
15. Remaining review notes: recovery R2 notes; PR #12 fix notes in the BID-001 handover; CORR-001 notes in `R2-WS-BID-001-CORR-001.md`, including the abandoned new-assignment form reopening, two requirements version numbers on linked assignments, and weak browser assertions.
16. Minor display: the procurement list shows "Alt" for a nominee without a passport; the consulting TOR sample also appears on the Buyer sample list; claimed languages cannot be edited one by one.

No open finding was identified by review as a blocking security or data-isolation defect.


## E. Recruitment Agency alignment carry-forward (COU-WS-REC-001, 26 December 2026)

Items in D still apply. Added for engineering:

1. Representation, permission-to-present and client-report rules enforced server-side, with consent history and retention.
2. Partner draft edit, merge, delete, batch staging and invitations are gated in `src/App.tsx`, not in the domain commands.
3. Real bulk migration: file formats, column mapping, duplicate detection and identity matching.
4. Earlier partner screens (seeded assignments, reports, onboarding, invitations, partnerships): migrate or retire.
5. Seeded candidate messages are English only; generated text follows the language in use when it was written.
6. No notification delivery; individuals see a count in the menu only.

## F. Recruitment Agency closure carry-forward (COU-WS-REC-001-CLOSE, 27 December 2026)

Consolidates the engineering items known at closure. It adds to D and E, which still apply; nothing here was fixed by the closure, and none of it reopens prototype work. No item was found to block closure.

| # | Item | Source | Engineering expectation |
|---|---|---|---|
| F1 | Real-document extraction reliability | D1–D2 | Layouts, tables, scans, structured CVs; reproduce the SEZ upload failure with the original |
| F2 | Unknown country handling | D6–D7 | Unknown stays unknown; assignment country separate from residence |
| F3 | Namesake identity and participation confirmation | D8, TL choice 4 | Identifier-based matching; email assists only; a person resolves ambiguity |
| F4 | Original Buyer regression coverage incomplete | D13–D14 | Rebuild the lost 80-check coverage, including submitted-record Buyer views |
| F5 | No "Add a reviewer" control for an assignment manager who neither created the assignment nor chairs it | R2 note | Control and command agree |
| F6 | Report creation, viewing and approval inconsistencies: raw `report_permission_required` for create-without-view; approval offered then refused without view | R2 notes, TL choice 3 | Usable draft creation without read rights; consistent controls |
| F7 | No agency reassessment screen (verified in domain only) | CORR-A | Provide the interface |
| F8 | `listInstitutionAssignments` and `assignmentReports` return raw records, including shortlists | HOV-01-WS-REC-001 §6 | Server returns only permitted projections |
| F9 | Legacy import rows lack record links and can keep a name after deletion; a saved name-only waiting row can be mislabelled | HOV-01-WS-REC-001 §6 | Migrate or purge; do not carry unlinked rows |
| F10 | Earlier partner screens and records: consolidate and retire | E4 | Migration plan; records stay accessible until then |
| F11 | Server-side authentication, authorisation, consent and isolation, including representation, permission-to-present and client-report rules, and the draft actions gated only in `src/App.tsx` | B1–B3, D9–D11, E1–E2 | Enforced on every command and read, with consent history and retention |
| F12 | Production storage, messaging, notifications and integrations; message language | B4, E3, E5–E6 | Durable storage, delivery, audit, retention |
| F13 | Shared component and engine consolidation (evaluation, intake, matching, member management across workspaces) | Shared capability inventory | One engine per concern, server-side |

## G. Employer closure carry-forward (COU-WS-EMP-001-CORR-001, 27 December 2026)

Items in D to F still apply. Nothing here reopens an accepted workspace.

### G0. Proposed common engineering rule: conflict of interest

**Proposed by the Technical Lead; pending authoritative decision incorporation. Not implemented as a whole.**

1. A declared conflict prevents participation in assessment and decisions concerning the affected applicant.
2. A formal recusal also prevents access to the affected confidential assessments, comparisons and reports.
3. Restrictions apply consistently across all access paths.
4. Unrelated assignments stay accessible under existing permissions.

The prototype differs: a conflict or recusal applies to the whole assignment, not one applicant, and recusal is not enforced on every path.

### Recusal findings

| # | Finding | Status |
|---|---|---|
| G1 | Employer: a member who declared a conflict **and was then recused** can still open saved reports | **Verified** by the independent reviewer on edited state and by reading `readBidderReport`; not reproduced through the screens |
| G2 | Employer: a recused member sees empty Applicants, Shortlist and Outcome tabs with no explanation | **Verified** by the independent reviewer |
| G3 | Bidder and Recruitment Agency saved reports may have no recusal check | **Unverified**: reported by an automated commit review only |

### Other items

| # | Item | Engineering expectation |
|---|---|---|
| G4 | Official confirmation and issuance need representative authority and delegated permission; establishing authority is simulated | Real establishment, review and revocation |
| G5 | Unlinked or unclaimed employer names keep the Cedar Bridge sharing behaviour | One server-side record-ownership rule |
| G6 | The invite screen offers no Great Lakes Bank representative as a person-addressed organisation confirmer; organisations are reached by sending the record | Decide whether both routes remain |
| G7 | Other refusals of a person-addressed confirmation (for example lost authority) show no new message beyond the existing notices | Consistent refusal explanations |
| G8 | Reviewer K3: the employer requirements editor offers "Consultancy engagements only" | Decide whether employers should see it |
| G9 | Reviewer K4: "role" remains in the matrix column, Discovery, the empty shortlist text and export appendices (predates this correction) | Position wording for employers |
| G10 | Reviewer note, by reading only: the shared `message()` fallback does not pass the employer context | Pass it with the wording catalogue |
| G11 | Employer wording is chosen screen by screen; stored text (audit entries, seeded notes, toasts already on screen) is not re-translated | Contextual message catalogue |

### Mandatory engineering acceptance requirements

Classified by the Founder and Technical Lead, 27 December 2026. Production engineering cannot be accepted until both are demonstrated.

| # | Requirement | Acceptance evidence |
|---|---|---|
| G12 | Recusal-related report access (covers G1 to G3): a recused member cannot read affected assessments, comparisons or reports by any path | Server-side enforcement tests for every read path, in every evaluation workspace |
| G13 | Consent withdrawal: withdrawing consent ends the affected access and use | Enforcement tests and an exercised user journey, with retained consent history |

### Evidence not obtained

- New organisation registration and claiming: not covered by browser journeys.
- Consent withdrawal: not covered by browser journeys.
- The original 80-check Buyer suite is unavailable and was not run.
- No CI checks run on PR #14.
- Production identity, security and representative-authority mechanisms do not exist.

## H. Buyer closure carry-forward (COU-WS-BUY-002-CORR-001, 27 December 2026)

Items in D to G still apply, including the mandatory G12 and G13.

| # | Item | Engineering expectation |
|---|---|---|
| H1 | **Mandatory (proposed D28): Work Passport provenance.** CV extract, unclaimed draft, claimed Passport, ownership confirmation and record verification are not consistently distinguished outside Buyer external submissions | One provenance model used by discovery, dossiers, assessment and reports, in every workspace |
| H2 | Receipt date of an external submission is what the officer states; dates have day precision | Registered, timestamped receipt evidence; exceptions with a second authoriser and audit |
| H3 | Deadline, closure and formal deferral are enforced in the browser only | Server-side enforcement, procurement rules and time zones |
| H4 | A past deadline can be set before opening; changing the deadline does not move the clarification deadline | Publication rules and validation |
| H5 | The firm's assignment header and deadline list do not show open or closed; a not-yet-open refusal is worded "no longer receiving" | One status wording everywhere |
| H6 | CV records are not confined to their own submission at domain level | Scope records to the submission |
| H7 | Recusal: a declared conflict without recusal still reads the register and comparison | Covered by G12 |
| H8 | French screens keep English role titles, access-request purpose and evidence criterion label | Localisation of stored and derived text |
| H9 | External candidates are not linked to existing Work Passports; duplicate detection covers external submissions only; CV identity unverified | Identity and duplicate handling |

## I. Buyer consolidation carry-forward (COU-WS-BUY-002-CLOSE, 27 December 2026)

Sections D to H still apply. The Founder directed that remaining refinements be addressed during engineering. Nothing here is implemented. I1 and I2 are **Technical Lead recommendations recorded as engineering requirements; they are not separately approved Founder policy.** They do not block prototype adoption.

| # | Item | Engineering expectation |
|---|---|---|
| I1 | **Revised submissions** (prototype keeps allowing revisions while submissions are open) | Submission version history; assessments bound to exact submission versions; clear notice when an assessed submission is superseded; reassessment required for revised submissions; procedure-specific restrictions on revision; no silent inheritance of an assessment |
| I2 | **Reports approved before submissions close** (prototype keeps allowing this) | Report versioning and evidence snapshots; identify reports affected by later eligible submissions; reassessment and regeneration; final approval controls; procedure-specific restrictions on approval before closure |
| I3 | Production deadline and closure enforcement (H3, H4) | Server-side |
| I4 | External submission receipt evidence (H2) | Registered, timestamped evidence |
| I5 | Recusal and conflict of interest (G12, H7) | Mandatory |
| I6 | Consent withdrawal (G13) | Mandatory |
| I7 | CV and Work Passport provenance (H1, H6; D28) | One shared model |
| I8 | Identity reconciliation (H9) | |
| I9 | Localisation limitations (H8) | |
| I10 | Reassessment after amendment has no dedicated test | Regression coverage, including I1 and I2 |
| I11 | The original 80-check Buyer suite was not recovered | Accept the newer journeys or rebuild coverage deliberately |
| I12 | No CI on this repository; one browser suite times out intermittently on page load | Production CI and required automated regression |

### Automated review findings on PR #15, not corrected

Raised at `709b37d` by the repository's automated reviewer. The code is unchanged at `9b5c102`. Confirmed by reading the source; not reproduced by test.

| # | Finding | Where |
|---|---|---|
| I13 | Comparison counts and points include assessments that need reassessment | `compareSubmissions`, `src/domain/buyer.ts` |
| I14 | Comparison points add every candidate, so two people in one position count its weight twice | `compareSubmissions` |
| I15 | One approved report marks the whole evaluation completed, hiding other submissions still to assess | `buyerSummary` |
| I16 | "Open assessment" in the register does not pass the submission, so the first submission opens | `SubmittedRegister`, `src/views/buyer/Buyer.tsx` |
| I17 | Evidence requests disappear from Enquiries once their requester is recused | `buyerEnquiries` |

I13 to I15 can mislead an award decision; correct them before any real evaluation relies on these figures.

## J. Academic alignment carry-forward (COU-WS-ACA-001, 27 December 2026)

Owner: engineering, unless stated. Items G12, G13 and H1 to H9 still apply.

| # | Item | Needed |
|---|---|---|
| J1 | Authority, identity, signatures and delivery of invitations are simulated; enforcement is browser-local | Server-side enforcement and real verification |
| J2 | Claim references are random but do not expire and have no attempt limit; seeded demo references are fixed | Expiry and rate limits |
| J3 | CSV import splits on commas only; quoted fields are not supported | A real parser with row-level errors |
| J4 | Email is the only link between an institution record and a person | Identity reconciliation (with H9) |
| J5 | Graduate data is held before any claim | Lawful basis, notice and retention (Founder and legal) |
| J6 | Audit entries, cohort names and stored notes are not localised | With H8 |
| J7 | The reused representatives panel carries employer wording and grants verification only, not issuance | Academic authority establishment |
| J8 | `issueAcademicCredential` and `AcademicWorkspaceProjection` remain for earlier tests; the screens no longer use the former | Retire on consolidation |
| J9 | Certificate review still covers only the single demo Passport draft | Shared evidence review model |
| J10 | The earlier `reviewCredentialVerification` and `issueAcademicCredential` commands do not require `academic.confirm` or block own records; no academic screen calls them | Retire with J8 |
| J11 | Linking a confirmation to an existing entry replaces its institution name, title and dates without keeping the earlier wording | Versioned credential history |
| J12 | Only a missing email can be fixed on an imported draft; other errors need removal and re-import, and draft edits are not in the history | Draft editing with history |
| J13 | A completed certificate review stays verified after the reviewer's authority or permission is removed | Re-evaluate standing on authority change |
| J14 | A different confirming organisation is shown as "(✓ name)" in My Passport and evaluation evidence, without the words "confirmed by"; other attestations may still show only the stated institution | One localised, accessible provenance display (with D28) |
| J15 | Correct and Revoke still show on confirmation records to a member without the confirm permission (the command refuses), and the heading "Qualifications naming this institution" also covers awards it only confirmed | Align controls and wording |

## K. Academic closure carry-forward (COU-WS-ACA-001-CORR-001, 28 December 2026)

| # | Item | Belongs to |
|---|---|---|
| K1 | Scalable graduate registers and bulk processing (with J3, J12) | Engineering |
| K2 | Official external academic verification integrations and the four evidence classes (D32; `DECISIONS-WS-ACA-001.md` G) | Engineering |
| K3 | Production identity and representative authority enforcement (with J1, J7) | Engineering |
| K4 | Credential authenticity and evidence provenance (with H1, J11, J14) | Engineering |
| K5 | Remaining French localisation and mobile refinements (with J6) | Engineering |
| K6 | Duplicated qualification presentations in the Personal workspace; guided Passport qualifications cannot be sent for academic verification (automated review, PR #16) | Transferred to Personal alignment (accepted closure, 28 December 2026). Not fixed |
| K7 | Shared institutional partnership records across Academic, Recruitment Agency and Operator workspaces | Operator experience review, then engineering |
| K8 | Recusal (G12), consent withdrawal (G13) and other cross-workspace requirements | Engineering |
| K9 | **Closed (COU-WS-ACA-001-CORR-002, 28 December 2026):** the accepted credential keeps the institution’s record type; no recorded type but `professional` is read as registration from its title. Fixed in `d1be512` and `33eb42b`, tested, independent review PASS | Closed |
| K10 | Each programme's Continue button on the Academic overview opens the first programme (automated review, PR #16) | Engineering. Not fixed |
| K11 | Awarding identity comes from the directory picker or a normalised name match when a qualification is entered; entries with no identity (CV import, unlisted institution) have no confirmation route, and there is no alias or merge handling | Engineering |
| K12 | The two older seeded requests name other awarding bodies and can only be returned; other workspaces that show them still describe them as pending until then | Operator or engineering |
| K13 | The unused `issueAcademicCredential` command lets an authorised representative issue to themselves (predates CORR-001; no screen calls it) | Engineering, retire with J8 |
| K14 | Overview counts misdirected requests as pending until they are returned | Engineering |
| K15 | Name matching edge cases: a legal suffix attached to a non-ASCII letter is still stripped, and accent stripping merges some letters such as Cyrillic й and и | Engineering |
| K16 | **Material, open:** a self-declared entry has no record type, so one titled “Licence …” and confirmed by the institution through a verification request counts as independently confirmed professional registration. The type has to be captured at declaration or confirmation | Personal alignment (experience) and Engineering (validation); see section L. Not fixed |
| K17 | Graduate CSV import turns unrecognised type values (for example “licence”, “Diplôme”) into `other` without flagging the row; after acceptance it is classed as academic, so the institution’s intended type is lost | Engineering. Not fixed |
| K18 | Credentials with no recorded type (self-declared, imported, older institution issuance, demo seed) and records typed `professional` are still classified by title. Production needs a structured type on every credential, with no inferred backfill. A registration issued as `certificate` or `other`, or left on the form’s default `diploma`, is not counted as registration | Engineering |
| K19 | Intermittent browser failure in `verify-recruitment-corr.mjs`, check “report prepared without any other permission”: failed once (47/48) on `9d8c061`; three reruns there, the run on `8ec209d` and the run on the K9 fix passed 48/48. Cause not established | Engineering |

## L. Academic consolidation (COU-WS-ACA-001-CLOSE, 28 December 2026)

The Founder accepted the Academic Institution prototype. K9 is accepted as resolved. Every other item below stays open and unfixed. Sections D to J, and all earlier engineering obligations, continue to apply.

| ID | Disposition |
|---|---|
| K1–K5, K8, K11, K13–K15, K18, K19 | Engineering |
| K6 | Personal workspace alignment |
| K7 | Operator experience review, then engineering |
| K10, K17 | Engineering |
| K12 | Operator or engineering |
| K16 | Material cross-workspace classification issue: Personal alignment and engineering |

**K16.** Three things must stay separate on every qualification:

| Dimension | Question | Today |
|---|---|---|
| Classification | What is it: degree, diploma, certificate, professional registration, other? | Held on issued records and guided entries; absent on self-declared, imported and older credentials, where the title decides |
| Origin | Who put it there: the individual, an import, an institution? | Partly inferable from the record link and source text |
| Verification status | Has anyone confirmed it, who, and how? | Held as authenticity, review and validity |

Confirmation changes status only. It must not set or imply a classification, and a classification must not be inferred from origin or status. Required: an explicit Personal experience for choosing and correcting the record type, and engineering validation across every entry route (declaration, guided Passport, CSV import, institutional issuance, confirmation, legacy commands) and every consumer (evaluation, search, sharing, reports), with no inferred backfill.
