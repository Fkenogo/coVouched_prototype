# HOV-01 — COU-WS-REC-001 Recruitment Agency workspace alignment

Experience prototype: browser-local, synthetic data, simulated extraction, invitations and messages. **Not merged, not deployed.** Stops at Technical Lead review and Founder acceptance.

## 1. Agent and receipts
Claude Code (Claude Sonnet 5.6), implementation author, under MILEDGE-ECCL-005. START-01/PRG-01: `START-01-WS-REC-001.md` (PASS). Independent R2 by a separate reviewer agent that wrote none of the code.

## 2. Source
| Item | Value |
|---|---|
| Starting SHA (main) | `16c150c738c0ef15459fc3bd65ff7924b5eac19d` (merge of PR #12, COU-WS-BID-001 closure) |
| Branch | `feat/recruitment-agency-workspace-alignment` |
| Reviewed source SHA | `99261b1ce2fc4d1f2c6aec0fda8f60b77344fc09` |
| Final PR head | the documentation-only commit adding this file, on top of the reviewed SHA |

## 3. Decisions and programme
`DECISIONS-WS-REC-001.md`: proposed D16–D22 and three points for Founder confirmation. The product repository `Fkenogo/coVouched` was **not** modified; the Technical Lead is asked to incorporate the records after re-checking numbering (D14 in its PR #9, D15 in PR #10).

## 4. Delivered and journey results
`scripts/verify-recruitment.mjs`, run on the reviewed source: **76 passed, 0 failed**.

| Journey | Result |
|---|---|
| A Overview and quick tools | Pass |
| B Bulk import, review, invitation, claim, acceptance | Pass |
| C Single CV onboarding | Pass |
| D Existing Work Passport: request, accept, Represented talent | Pass |
| E Decline, end from either side, non-exclusive | Pass |
| F Client assignment, requirements, match, shortlist, evaluate | Pass |
| G Due diligence and requests | Pass |
| H Opportunity offer and response | Pass |
| I Recommendation, permission, client report and sharing | Pass |
| J Administrator and restricted member | Pass |
| K Buyer and Bidder intact | Pass |
| L French and mobile width | Pass (one screen checked for width) |
| M Earlier partner records | Pass |

## 5. Reuse inventory
| Reused | Adapted | New |
|---|---|---|
| Matching, CV and requirements extraction, evaluation, team evaluation, private drafts and claim, candidate requests, member and delegation screens, organisation settings, navigation shell | Bidder hub, assignment view, Discovery (search within, request representation), saved passports, Work Passport tools, claim screen, wording, permissions | Representation, clients, offers, permission to present, recommendations, client reports, bulk import; Talent database, Clients, due diligence, recommended candidates, individual Recruitment Agencies page |

## 6. Test evidence (reviewed source)
- `npx tsx --test src/domain/__tests__/*.test.ts`: 432/432
- `npx tsc --noEmit`: clean · `npx vite build`: succeeds
- Recruitment journeys 76/76 · Bidder `verify-bidder.mjs` 91/91 · `verify-bidder-corr.mjs` 57/57, no console or network errors
- One earlier correction run stopped on a screenshot timeout; it passed 57/57 when run without screenshots.
- On the final source, Google Fonts was unreachable from the test machine, so the three scripts were run from temporary copies with a 30 s step limit instead of 6 s. No other change.

## 7. Independent R2
| Candidate | Verdict |
|---|---|
| `11393a8` | FAIL: report release after removal, closed assignments writable, no interest request, earlier screen removed |
| `e7bf8e9` | FAIL: earlier records still mostly unreachable, menu trapped, draft edits ungated |
| `b497e85` | FAIL: evidence request blocked the interest request |
| `6a9879c` | PASS WITH NOTES; a later push security review then raised agency staff access to evaluations and older drafts, and incomplete erasure |
| `99261b1` | **PASS WITH NOTES** |

Note on the pass: intake gates for partner draft actions sit in the app layer, not the commands. The reviewer ran type-check, tests and probes on the final SHA, not a browser; browser evidence is the author's. Findings from the automated security reviews were fixed in the same line of commits.

Open notes on `99261b1` (not fixed):
1. An agency member given `report.create`, `rubric.edit`, `rubric.approve`, panel, reassessment or requirements permissions **without** `assignments.manage` is refused by those commands, and the report button still shows. No seeded member is affected. Decide whether such delegation should work.
2. Deleting or declining a draft also blanks import-history rows of a namesake in the same agency, and marks a namesake's unresolved duplicate as skipped.

Outstanding, not verified in a browser: claim with an existing account (preview, claim, decline), the mobile alert count, and the hidden tabs for a member without intake permission. The first is covered by domain tests.

## 8. Carry-forward
Section E of `HOV-01-EV-001-Team-Evaluation.md`. Earlier known limitations still apply: real-document extraction, unknown country handling, identity confirmation, incomplete Buyer regression coverage (the original 80 checks were not re-run).

## 9. Local preview
`http://127.0.0.1:4194/#/sign-in`, served by `npx vite preview --host 127.0.0.1 --port 4194 --strictPort` from worktree `.claude/worktrees/ws-rec-001`, built from the reviewed source. Data revision `ws-rec-001`.

## 10. Personas
| Persona | Role |
|---|---|
| Sarah Namukasa | Northfield agency administrator |
| Daniel Okello | Northfield member, restricted |
| Aline Ndayizeye | Individual: represented by Northfield, request from Rift Valley, one offer |
| Olivier Ndikumana | Individual with a pending Northfield request |
| Esther Uwimana | Individual with no agency |

## 11. PR, merge, deployment
One prototype PR from the feature branch. Not to be merged under this assignment. Nothing deployed.

## 12. Founder walkthrough
Choose **Reset demo data** first.
1. Sign in as Sarah. Read the Overview, then choose **Load the synthetic example**.
2. Talent database: the four views; Bulk import candidates with the synthetic database; select one draft and invite.
3. Sign out, then on the sign-in page open "Invited to claim a Work Passport?" with the reference shown under Invitations. Claim, then accept representation.
4. As Sarah: Discover → request representation from Esther. As Esther: Recruitment Agencies → accept.
5. As Aline: Recruitment Agencies → decline Rift Valley, express interest in the offer.
6. As Sarah: Recruitment assignments → open the example → Due diligence → Recommended candidates (ask interest, ask permission, recommend).
7. As Aline: allow presentation. As Sarah: Reports and client sharing → prepare and share; then Clients.
8. As Daniel: confirm ending representation and editing clients are not offered.
9. Switch to the Bidder and Buyer personas to confirm they are unchanged; try FR and a narrow window.
