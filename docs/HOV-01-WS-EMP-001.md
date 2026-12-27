# HOV-01 — COU-WS-EMP-001 Organisation / Employer experience

Experience prototype: browser-local, synthetic data, EN/FR. Not production engineering. **Nothing is merged or deployed.**

## Receipts and state
| Item | Value |
|---|---|
| START-01 / PRG-01 | `START-01-WS-EMP-001.md`, PASS, 2026-12-27T08:07:20Z, before any source change |
| Repository | `Fkenogo/coVouched_prototype` |
| Start | `49c80076b8f00ff0935ead43fdb48d3efb233ec8` (`main`) |
| Branch | `feat/employer-workspace-alignment` |
| Previously reviewed code | `640ba6127926fae7a0eab48fd182f9529fc0ca33` |
| CORR-001 starting head | `a528006709afffd703f83aafa7805af3543bcbcd` (documentation only after `640ba61`, confirmed) |
| Reviewed code SHA (final) | `6d4a2a02c0138d23397f138b04010b5b89871f06` (`892b9f8` corrections, `6d4a2a0` review fixes); later commits are documentation and screenshots only |
| Pull request | against `main`; the PR head is the final SHA |
| Product repository | `Fkenogo/coVouched` not modified; PR #9 not merged |
| Documentation branch | `31d7cb1`, `86bc966` cherry-picked with `-x` as `06aa2cc`, `e1fd3a0`; `docs/ws-rec-001-close` not merged |

## Closure (27 December 2026)

The Founder accepted the Organisation / Employer workspace as an **experience prototype** and authorised merging PR #14. Not production readiness. Not deployed. Acceptance record: `ACCEPT-WS-EMP-001.md`. Open findings stay in register section G; G12 and G13 are mandatory engineering acceptance requirements. Merge and post-merge verification are recorded in `CLOSE-WS-EMP-001.md`.

## CORR-001: final experience alignment (27 December 2026)

**START-01 / PRG-01:** PASS WITH EXPLICIT LIMITATIONS. Start `a528006`, `main` `49c8007`, PR #14 open. Read: `AGENTS.md`, MP-001, DR-001 (product `main` `b8c3c276`, not modified; PR #9 still draft), MILEDGE-ECCL-005 (its header still reads "adoption candidate"), Technical Lead Operating Alignment (19 December 2026), this handover and the carry-forward register.

### Corrections
| Item | Change |
|---|---|
| Terminology (EN/FR) | Employer job description intake, "Add a position", position and applicant wording in the assessment matrix, exports, validation messages, sample job description and the job-description permission name. Other workspaces unchanged |
| History | "Earlier HR evaluations" and "Earlier reports and analytics" moved to a collapsed **Historical records** section under completed and archived recruitment. Nothing deleted or migrated |
| Verification feedback | A confirmation refused because the employer name changed now says why. The request stays pending; authority checks are unchanged |

### Confirmed Technical Lead interpretations
- Cedar Bridge and Great Lakes Bank use the same Organisation / Employer experience.
- Official verification and record issuance need applicable representative authority and delegated permissions.
- Establishing representative authority remains simulated.
- Employer recruitment ends with a recruitment outcome, not a bid submission.
- Applicants may be assessed from private CV-derived records without an account.
- Verification is independent of paid recruitment usage.

### Results on `6d4a2a0`
| Check | Result |
|---|---|
| Domain tests / `tsc --noEmit` / build | 454/454 / clean / clean |
| `scripts/verify-employer.mjs` | 97/97 |
| Bidder, Bidder corrections, Recruitment, Recruitment corrections | 91/91, 57/57, 76/76, 48/48 |

The refusal browser check edits stored demo data to create the renamed record, because no screen readdresses a request to a bank representative.

### Independent R2 delta review
Same separate reviewer agent. `892b9f8`: APPROVE WITH MINOR FINDINGS (K1 to K4; it ran type-check, 454/454 and all five browser suites). `6d4a2a0`: **APPROVE**, K1 and K2 fixed (it ran type-check, 454/454 and the employer script; not the build or other suites). K3 and K4 are in the register, section G.

### Screenshots
`13`, `15`, `16`, `18` English and `14`, `17`, `19` French for the corrections; `01`-`12` regenerated on the final code.

### Related records
Register `HOV-01-EV-001-Team-Evaluation.md` section G; `ACCEPT-WS-EMP-001.md`; `TRANSITION-ACADEMIC-001.md`.

The sections below describe the parent candidate. Where they differ, this section governs.

## Approvals and implementation interpretations
Founder decisions of 27 December 2026 as stated in the assignment: lightweight verification without full onboarding; employer scope of verification, applicant assessment and discovery; free participation and verification; usage-based direction for advanced recruitment. D14 was not applied as a restriction. D16–D25 incorporation and D14 reconciliation remain with the Technical Lead.

Interpretations to confirm:
1. An employer is an organisation workspace that is not a bidder firm, agency or procurement body. Cedar Bridge therefore gets the employer shell.
2. A representative who is also a member needs both authority and the delegated permission (`verification.respond` / `records.issue`). Non-members keep the accepted representative behaviour.
3. An authorised-representative request is checked by a **simulated** coVouched step in Prototype controls.
4. A shared record linked to another claimed organisation is not listed or answerable. An employer-linked record whose employer name was changed is refused. Unlinked or unclaimed names keep the accepted Cedar Bridge sharing behaviour.
5. Employer vacancies have no "Mark as submitted" step.
6. "Private bid readiness" is shown only where earlier bid records exist (Cedar Bridge).
7. The offline-cache file limit in `vite.config.ts` is now 3 MB; the single bundle passed the 2 MB default.

## Implemented experiences
- Navigation: Overview, Verification requests, Recruitment, Discover, Saved Work Passports, Enquiries, Organisation, Workspace settings, Usage and billing. A representative without membership sees Overview, Verification requests and Organisation.
- Overview with four indicators, items awaiting attention, continue recruitment, recent verification activity and the four tools.
- Verification: pending, clarification, confirmed, declined, history, record issuance; official, professional and personal confirmation are labelled.
- Individual side: send a record to the employer it names; personal-capacity notice when answering an invitation.
- Organisation: representatives, nomination, removal, directory and claim; members and permissions.
- Recruitment: requirements, applicants (no account needed), discovery, shortlist and compare, assessment, report, outcome.
- Usage and billing: free versus advanced, no prices or deductions.

## Reuse inventory
| Kind | Items |
|---|---|
| Reused unchanged in behaviour | Team requirement extraction and approval, CV intake, matching and discovery, team evaluation, reports, member directory, permission editor, organisation directory and claim |
| Adapted | `permissions`, `workspaceNav`, `orgAuthority`, `orgSettings`, `evaluation`, `bidder`, `projections`, `transitions`; `BidderHub`, `Tools`, `AssignmentView`, `Discovery`, `SavedPassports`, `OrganisationWorkspaceView` |
| Employer-specific | `domain/employer.ts`, `domain/employerSeed.ts`, `views/employer/Employer.tsx` |
| Consolidation candidates (not done) | `BidderHub` serves three workspace types; audience wording is done by text substitution in `views/bidder/ui.tsx`; the older organisation workspace view is still embedded for record issuance; two evaluation surfaces (team evaluation and earlier HR evaluations) |
| Simulations needing engineering | Identity and representative checks, claim approval, invitations and email, document extraction, matching, usage metering, persistence and server-side authorisation |

## Permission and authority coverage
Independently delegable: view verification requests, respond, issue records, manage assignments, import, search, contact, assess, shortlist, create/view/export reports, manage members, settings and billing. Enforced in the domain layer and the UI. A member with a declared conflict can still read, as in the accepted evaluation rule, but cannot change, create reports, export or delete a shortlisted applicant record. An administrator cannot create representative authority; suspended accounts, suspended or removed memberships and suspended representatives are refused; conflicted or recused members cannot change or close an employer vacancy.

## Verification (author-run)
| Check | Result |
|---|---|
| Domain tests | 454/454 (444 baseline + 10 employer) |
| `tsc --noEmit`, `vite build` | clean |
| `scripts/verify-employer.mjs` | 67/67 |
| Bidder, Bidder corrections, Recruitment, Recruitment corrections browser suites | 91/91, 57/57, 76/76, 48/48 (run with a 30 s step timeout) |

The reviewer independently reproduced all of these on `5cd9785`; on `41a4d67` the type-check, domain tests and employer script; on `640ba61` the type-check and domain tests. The author ran every suite on `640ba61`. The original 80-check Buyer suite was never committed and was **not** rerun; Buyer is covered by domain tests and one smoke check.

### Acceptance journeys (`scripts/verify-employer.mjs`)
| Journey | Covers |
|---|---|
| EMP-A lightweight verification | invitation, personal-capacity notice, answer, no authority gained |
| EMP-B official authority | admin and evaluator refused; representative confirms and clarifies; history; issuance; individual sees status |
| EMP-C onboarding | representatives, directory, nomination, simulated check, removal |
| EMP-D existing applicants | create, JD, approve, CV import, add, assess, report, outcome |
| EMP-E discovery, EMP-F consent | matches, shortlist, distinct namesakes, candidate enquiries only |
| EMP-G delegation, EMP-H commercial boundary | evaluator limits; no usage figures for non-admins; free-verification statement |
| EMP-I navigation, EMP-J regression | nine sections; Bidder, Agency, Buyer |
| Corrections, FR/mobile | review findings; French queue; 390 px and 320 px without sideways scroll |

Limits of this evidence: EMP-C does not register or claim a new organisation in the script; EMP-F does not exercise consent withdrawal in the browser (domain tests cover it for shared engines). Grant/revoke of each permission is covered by domain tests, not clicked through.

## Independent R2 review
Reviewer: a separate Claude agent that wrote none of the code.

| Round | SHA | Verdict |
|---|---|---|
| 1 | `4f94e6d` | CHANGES REQUIRED: four material (old organisation workspace inside record issuance; bidder wording in Enquiries; non-member representative shown dead tools; "Mark as submitted" blocked the outcome), six minor |
| 2 | `b117865` | APPROVE WITH MINOR FINDINGS: material findings fixed; N1 invitation path around the renamed-employer rule, N2 silent send failure, N3 overstated test |
| 3 | `5cd9785` | APPROVE WITH MINOR FINDINGS |
| 4–6 | `263d09c`, `41a4d67`, `640ba61` (conflict-of-interest corrections) | **APPROVE WITH MINOR FINDINGS** (final, `640ba6127926fae7a0eab48fd182f9529fc0ca33`): open items under carry-forward |

An automated commit security review also raised findings on several commits; they were fixed, except requiring every employer record to be linked and name-matched (interpretation 4).

## Screenshots
`docs/screenshots/ws-emp-001/` (01 overview … 12 French mobile).

## Preview and walkthrough
Local preview: http://127.0.0.1:4200 (`npm run build`, then `npx vite preview --host 127.0.0.1 --port 4200 --strictPort`).

| Persona | Role |
|---|---|
| Patrick Nshimirimana | Employer administrator, Great Lakes Bank |
| Chantal Irakoze | Authorised verifier |
| Yves Hakizimana | Recruitment evaluator; also the lightweight recipient |
| Olivier, Esther, Kevin | Former and current employee records |

1. Reset demo data in Prototype controls.
2. Sign in as Patrick; on Overview choose **Load the synthetic example**.
3. Switch to Chantal; confirm, decline or ask for clarification under Verification requests.
4. As Esther, invite Yves to verify a record; as Yves, answer in your personal workspace.
5. As Patrick, open Organisation, request authority for Yves, approve the simulated check in Prototype controls, then remove it.
6. Under Recruitment, create a vacancy, use the sample job description, import a sample CV, assess, report and record the outcome.
7. Open the open example vacancy for discovery and namesakes.

## Carry-forward
All earlier items stay (`HOV-01-EV-001-Team-Evaluation.md` A–F). Added:
- **Open:** a member who declared a conflict and was then recused can still open kept reports, although the comparison is denied. No employer screen was checked for producing that state.
- **Not verified, outside this assignment:** an automated review reports that Bidder and Recruitment Agency kept reports have no recusal check. Those workspaces were left as accepted.
- **Open:** a recused member sees empty Applicants, Shortlist and Outcome tabs with no explanation.
- Decision: should a declared conflict also remove reading for employers? Today it does not.
- **Open minor finding:** when confirming an invitation on a renamed employer record is refused, the screen shows no message and the request stays pending. No attestation is created.
- An unlinked, differently named record placed directly into an employer queue can still be confirmed (not reachable through the screens; reviewer assessed the risk as small).
- No test yet for the employer panel-seat reading exception.
- Metering: which advanced actions are chargeable, units, and who sees usage.
- Server-side authorisation and a single record-ownership rule to replace interpretation 4.
- Organisation suggestion and linking when an employer name is edited.
- Representative role titles and other stored text are not translated.
- Dedicated commercial-independence test; browser coverage of new-organisation claim and consent withdrawal.
- Split the shared hub by workspace type; retire the embedded older organisation view.
- Not checked by the reviewer: `.pdf`/`.docx` parsing, migration from the previous prototype version, offline mode, accessibility beyond overflow.

## Outstanding decisions
D14 reconciliation and D16–D25 incorporation; interpretations 1–7; product decisions listed in `TRANSITION-ORG-EMPLOYER-001.md` section 7.

## Next owner
coVouched Technical Lead and Founder: experience review and acceptance.
