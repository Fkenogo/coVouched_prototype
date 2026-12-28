# HOV-01 — COU-WS-ACA-001-CORR-001 Academic verification authority

28 December 2026. **Implemented, tested and independently reviewed. Not merged, not deployed, not Founder-accepted.** Next owner: coVouched Technical Lead. Extends `HOV-01-WS-ACA-001.md`.

## Receipts

`START-01-WS-ACA-001-CORR-001.md` (START-01 and PRG-01, recorded before source edits): PASS WITH EXPLICIT LIMITATIONS. The previous assignment's late receipt remains a compliance failure.

## Revisions

| Point | SHA |
|---|---|
| `main` | `e140550699133a4cb887287ea3b083eb7cb3373c` |
| Starting PR head | `ef71311fca8e91468724d2cc6bc091c7037987a0` |
| Previously reviewed source | `4e41c9f1253a7baab44d87a8a1495c36ab1b1a61` |
| Implementation | `172ca26fa4f906df8f79eaba01256320df37ef90` |
| Review fixes | `0bffa6744f2f5db4d5ca23bf52a901b83a19623d`, `9d8c061f51e7aaf31508c102febb3821147d66bd` |
| Reviewed source | `8ec209d146eae5b2f298b60eb8f65c60518b2233` |
| Final PR head | The commit carrying this update; only `docs/` differs from the reviewed source |

An earlier version of this file was pushed at `994ebefec0655227df78de82812327a3c1e6a20d`, before the two later name-matching fixes.

## Correction

One rule, `withinAwardAuthority` (`src/domain/orgAuthority.ts`), compares directory identity, not display wording. It applies to: workspace and lightweight responses, the earlier `reviewCredentialVerification` command (which now also needs `academic.confirm` and blocks own records), requesting verification, linking a confirmation invitation to an existing entry, and sharing, listing and reviewing certificates. Organisations that are not academic institutions are unaffected.

## Acceptance

| | Criterion | Result and evidence |
|---|---|---|
| A | Horizon confirms a Horizon award | Met: domain test; browser B, D |
| B | Horizon cannot confirm or review another's | Met: domain tests; browser M |
| C | Lightweight route, same boundary | Met: domain test; browser M |
| D | Issued records, onboarding and claim | Journeys pass (browser C, E, F, G). See K9 |
| E | Accepted workspaces preserved | Six earlier suites pass |
| F | External verification recorded, not built | `DECISIONS-WS-ACA-001.md` F, G |
| G | Closure and Personal records | `CLOSE-READINESS-WS-ACA-001.md`, `TRANSITION-PERSONAL-001.md` |

## Test evidence (source `8ec209d`, local production build `index-BFREh4aM.js`, installed Chrome)

Type check clean. Domain tests 492/492 (480 at start). No CI is configured.

| Academic | Employer | Buyer | Bidder | Bidder correction | Recruitment | Recruitment correction |
|---|---|---|---|---|---|---|
| 65/65 | 97/97 | 76/76 | 91/91 | 57/57 | 76/76 | 48/48 |

On `9d8c061`, Recruitment correction failed one check once ("report prepared without any other permission", 47/48). Three reruns on that build and the run on `8ec209d` passed 48/48. Cause not established.

Tests that encoded the old behaviour (an institution confirming another body's award) were moved to Horizon-awarded qualifications.

## Independent R2 review

A separate reviewer agent, started by the implementing session, with no authorship. It ran type check, domain tests and probes; **it did not run the build or the browser.** No GitHub approval exists.

| Pass | Range | Verdict |
|---|---|---|
| 1 | `ef71311..172ca26` | PASS, no material finding; three non-material notes |
| 2 | `172ca26..0bffa67` | PASS, no material finding or regression; one older non-material note (K13) |
| 3 | `994ebef..9d8c061` | PASS; noted mixed-script names could still match |
| 4 | `9d8c061..8ec209d` | PASS, no material finding or regression; two matching edge cases (K15) |

Pass 4 also checked the records pushed at `994ebef`; its corrections are applied here.

## Automated review reconciliation

Codex, on `06b260a` (four open threads; no replies posted):

| Finding | Disposition |
|---|---|
| Record kind lost on acceptance | **Open, material** (K9); reproduced |
| Legacy command skips `academic.confirm` | Fixed |
| Guided Passport qualifications missing from academic verification | Open; Personal review (K6) |
| Programme Continue ignores the cohort | Open (K10) |

Commit security review, on `172ca26` (three findings, all fixed in `0bffa67`): private self-declared entry listed to the named institution; self-confirmation on the legacy command; picked institution id not matching the written name. It then found that names which normalise to nothing matched each other (fixed, `9d8c061`), and that non-Latin names sharing Latin text or digits still matched (fixed, `8ec209d`).

Reviewer note on overview counts is K14; name matching at declaration is K11.

## Preview and walkthrough

`http://localhost:4201` serves this worktree's build (asset `index-BFREh4aM.js`) while that local server runs; otherwise `npm run build && npx vite preview`. Use "Reset demo data" first.

| Persona | Try |
|---|---|
| Prof. Agnes Kyomugisha | Confirm Aline's certificate; Grace's and Kevin's offer only "Return to the individual" |
| Dr Peter Ssemwogerere | Verification requests: the same boundary in the workspace |
| Kevin Mwangi | The returned degree; add a qualification naming Horizon Skills Institute and ask it to verify |
| Grace Mutesi | Accept the institution's confirmation invitation |
| Signed out | Claim `ACA-2026-R1` with `joel.haguma@example.com` |

## Records

Founder decisions D31–D33 (proposed numbers) and Technical Lead recommendations: `DECISIONS-WS-ACA-001.md`. Engineering carry-forward: register section K. `Fkenogo/coVouched` was not modified.

## Status

PR https://github.com/Fkenogo/coVouched_prototype/pull/16 against `main`: open, no CI. Stopped at Academic closure readiness. **Do not merge or deploy.**
