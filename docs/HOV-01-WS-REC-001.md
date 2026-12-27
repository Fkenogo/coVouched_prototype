# HOV-01 — COU-WS-REC-001 and CORR-001, Recruitment Agency workspace

Experience prototype: browser-local, synthetic data, simulated extraction, invitations and messages. **Founder-accepted at prototype level on 27 December 2026; merge of PR #13 authorised. Not deployed.** See `CLOSE-WS-REC-001.md`. Sections below record the pre-closure position.

## 1. Agent and START-01
Claude Code (Claude Sonnet 5.6), implementation author, under MILEDGE-ECCL-005. Receipts: `START-01-WS-REC-001.md` and `START-01-WS-REC-001-CORR-001.md` (both PASS). Independent R2 by a separate reviewer agent that wrote none of the code.

## 2. Source
| Item | Value |
|---|---|
| Main baseline | `16c150c738c0ef15459fc3bd65ff7924b5eac19d` |
| CORR-001 starting candidate | `764c0987bdb8b5537f62de3c8bf1b40854a25fd9` |
| Previously reviewed source | `99261b1ce2fc4d1f2c6aec0fda8f60b77344fc09` |
| Implementation and reviewed SHA | `e9ba0e4b03799b7babf03e58be8f7df31c416e24` |
| Pushed head | the documentation-only commit adding this text, on top of the reviewed SHA |

## 3. Correction outcomes
**CORR-A, independent delegation.** Requirements, rubric editing and approval, panel management, reassessment and report creation, viewing and export each work on their own permission; none needs `assignments.manage`, and nobody was granted it. Panel seats, conflicts, membership and account status still apply. Controls follow permissions, including intake controls in the talent database and panel controls on the Reports tab. Reassessment is verified in the domain only: an agency has no reassessment screen.

**CORR-B, namesakes.** Candidates with the same name and different emails import as separate drafts. Without a distinguishing email, the row waits for a decision. Deleting or declining one erases only its own rows (matched by draft id or email) within one agency. Skipped rows keep nothing.

**Also changed:** a phone shows the Recruitment Agencies alert count on the account menu button.

## 4. Test evidence (reviewed source)
| Command | Result |
|---|---|
| `npx tsx --test src/domain/__tests__/*.test.ts` | 444/444 |
| `npx tsc --noEmit` | clean |
| `npx vite build` | succeeds |
| `scripts/verify-recruitment-corr.mjs` (new, blob `29c40e3c`) | 48/48 |
| `scripts/verify-recruitment.mjs` (blob `b15e73a1`) | 76/76 |
| `scripts/verify-bidder.mjs` (blob `b027a016`) | 91/91 |
| `scripts/verify-bidder-corr.mjs` (blob `b2215b24`) | 57/57 |

Browser commands, against `npx vite preview --host 127.0.0.1 --port 4194 --strictPort`, Node 22.23.2, installed Chrome, `PLAYWRIGHT_CORE` set to a local `playwright-core`:
`STEP_TIMEOUT_MS=30000 node scripts/verify-recruitment-corr.mjs <screenshot-dir>`; the other three were run from temporary copies with the 6 s default timeout raised to 30 s.

Environment limits: Google Fonts was unreachable from the test machine, so pages loaded slowly in fallback fonts and some screenshots timed out (the checks themselves ran).

Delegation and namesake tests: `src/domain/__tests__/agencyCorrections.test.ts`. Browser journeys: claim with an existing account (A), decline (B), namesakes (C), delegated requirements, reports and panel (D, E, E2), restricted member (F), one complete assignment with consent withdrawal (G), phone alert count (H), Buyer shared screens (I).

**Buyer coverage** is targeted: journey I, journey M of `verify-bidder.mjs` and the domain tests. It is not the original 80-check suite, which was not re-run.

Screenshots from the final run are kept outside the repository (path given in the handover message).

## 5. Independent R2
| Candidate | Verdict |
|---|---|
| `11393a8`, `e7bf8e9`, `b497e85` | FAIL (original assignment) |
| `99261b1` | PASS WITH NOTES (original assignment) |
| `75c9f06` | FAIL: delegated panel management had no screen |
| `e9ba0e4` | **PASS WITH NOTES** |

Automated commit security reviews raised six further points during CORR-001 (export without viewing, requirement-only members reading candidate material, skipped rows keeping names, self-seating, analytics). All are fixed in the reviewed source.

## 6. Limitations and engineering deferrals
- Domain functions `listInstitutionAssignments` and `assignmentReports` return raw records, including shortlists, to members who only edit requirements or create reports. No screen shows them; a server must enforce this.
- Import rows saved by an earlier preview lack record links and can keep a name after deletion. **Reset demo data** clears them.
- No agency reassessment control.
- Intake gates for earlier partner draft actions sit in the app layer, not the commands.
- Consolidation, migration and retirement of earlier partner records.
- Carried forward: real-document extraction, unknown country handling, identity confirmation, incomplete Buyer regression coverage, production authentication, messaging and storage (section E of `HOV-01-EV-001-Team-Evaluation.md`).

Open notes from R2 on `e9ba0e4` (not fixed):
- A member with `assignments.manage` who did not create an assignment and holds no chair seat gets no "Add a reviewer" control, although the command accepts them. This predates CORR-001 and errs towards refusing.
- With `report.create` but no `reports.view`, the older Report and Audit screen can show the raw code `report_permission_required` instead of a draft preview.
- An approver without `reports.view` is refused at approval after the button is offered. The seeded approver access includes it.
- A name-only waiting row saved by an intermediate preview would be labelled as a published-passport duplicate. **Reset demo data** clears it.

R2 ran type-check, domain tests and `verify-recruitment-corr.mjs` on `e9ba0e4`; the other three browser scripts and the build are author evidence.

## 7. Decisions
`DECISIONS-WS-REC-001.md`: proposed D16–D22, Founder direction from CORR-001 and four choices to confirm. `Fkenogo/coVouched` was **not** modified.

## 8. Local preview and personas
`http://127.0.0.1:4194/#/sign-in`, served from worktree `.claude/worktrees/ws-rec-001`, built from the reviewed source.

| Persona | Role |
|---|---|
| Sarah Namukasa | Northfield agency administrator |
| Daniel Okello | Northfield member; change their access under Organisation |
| Aline Ndayizeye | Individual: represented by Northfield, request from Rift Valley, one offer |
| Olivier Ndikumana | Individual with a pending Northfield request |
| Esther Uwimana | Individual with no agency |

## 9. Founder acceptance walkthrough
Choose **Reset demo data** first.
1. Sign in as Sarah. Talent database → Bulk import candidates. Paste two rows named `Sam Lee` with different emails and import. Delete one draft; the other and its history stay.
2. Import `Esther Synthetic,esther@example.com` (with the header row), invite, and note the reference. As Esther: Recruitment Agencies → enter it → Claim, then accept or decline representation.
3. As Sarah: create a client assignment, extract and approve requirements, find candidates, shortlist Aline, evaluate, review due diligence.
4. Recommended candidates: ask permission, recommend. As Aline: allow. As Sarah: prepare the client report and share it.
5. As Aline: withdraw permission. As Sarah: the old report's contents are withheld, sharing it is refused and a new one cannot include Aline.
6. As Sarah: Organisation → Daniel → Edit access. Give only **Create reports**; as Daniel, prepare a report (reading it is refused). Repeat with only **Manage evaluation panels**: assign a reviewer on the Reports tab; Daniel cannot choose themselves.
7. Give Daniel only **View reports**: no intake, report creation or panel controls.
8. Switch to the Bidder and Buyer personas; try FR and a narrow window.

## 10. PR and merge
PR #13 (`Fkenogo/coVouched_prototype`), open. Not merged and not to be merged under this assignment. Nothing deployed; no CI or Auto-fix configured.
