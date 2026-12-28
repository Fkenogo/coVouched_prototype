# HOV-01 — COU-WS-ACA-001 Academic Institution experience alignment

27 December 2026. **Status: implemented, tested and independently reviewed. Not merged, not deployed, not yet Founder-accepted.** Next owner: coVouched Technical Lead.

## Revisions

| Point | SHA |
|---|---|
| Starting (`main`) | `e140550699133a4cb887287ea3b083eb7cb3373c` |
| Implementation | `faaa53bdae6350be2bf11e01cd9c701febdcfe08` |
| Review fixes | `070ab2b`, `9875f86`, `4e41c9f` |
| Reviewed source | `4e41c9f1253a7baab44d87a8a1495c36ab1b1a61` |
| Final PR head | The commit carrying this file; it changes only `docs/` after the reviewed source |

Receipt: `START-01-WS-ACA-001.md` (written after implementation began; see there). Decisions: `DECISIONS-WS-ACA-001.md` (D29, D30 proposed; D26–D28 unchanged). `Fkenogo/coVouched` was not modified.

## Delivered

Consolidated academic navigation; Overview with five figures, attention items, programmes, activity and four quick actions; one verification page (individual requests, institution-started confirmations, shared-document review); records register with issue, correct, revoke and history; graduate cohorts with CSV import, review, issue, invite; partnerships; enquiries; holder-side receipt, request and claim; a lightweight response panel; a note on the billing page that no academic charge applies. Figures are computed from synthetic data, so they differ from the numbers in the assignment mock-up.

**Changed outside the Academic screens:** official confirmation and issuance now need representative authority as well as permission, including certificate "issuer confirmation" at an academic institution; a new self-added qualification has no established validity until confirmed; where another organisation confirmed an award, My Passport and evaluation evidence show "(✓ name)"; the sign-in page has a second claim form. Stored data is reset by a new data revision.

## Reuse

Shell, navigation and switching; credential requests and certificate review queue; organisation profile, members, invitations, permissions; representative authority and its panel; partnerships and audit; Work Passport credentials; `views/bidder/ui.tsx`.

## Acceptance

| | Criterion | Evidence (browser journey in `scripts/verify-academic.mjs`) |
|---|---|---|
| A | Overview and four quick actions | A |
| B | Individual verification | B: declare, request, clarify, reply, confirm |
| C | Institution-started confirmation | C |
| D | Lightweight response | D |
| E | Individual issuance and receipt | E |
| F | Cohort import, review, issue, invite | F |
| G | Existing holder and new graduate | C, E, G |
| H | Agency partnership without representation | H |
| I | Provenance, privacy, lifecycle | I, and domain tests |
| J | Authority, permissions, suspension | J, and domain tests |
| K | French and mobile | K: **limited** to the French overview and records screens and horizontal overflow on two mobile screens. Activity entries are English only |
| L | Accepted workspaces preserved | Earlier suites below |

## Test evidence (source `4e41c9f`, local production build, installed Chrome)

Type check clean. Domain tests 480/480 (468 at baseline). Build succeeded, `assets/index-BhFmnbNQ.js`. No CI is configured.

| Suite | Result |
|---|---|
| Academic | 59/59 |
| Employer | 97/97 |
| Buyer | 76/76 |
| Bidder | 91/91 |
| Bidder correction | 57/57 on a second run. In the full run it printed no result |
| Recruitment | 76/76 |
| Recruitment correction | 48/48 |

Seen on earlier builds: the Academic claim form reused the Bidder claim field names and failed two Bidder checks (fixed); Recruitment correction failed one check on a page-load timeout at the 6 s default (known, I12). Later runs used a 30 s step limit.

## Independent R2 review

A separate reviewer agent, started by the implementing session, with no authorship of the change. It read code and ran type check, domain tests and probes; **it did not run the browser.** No GitHub approval exists.

| Pass | Revision | Verdict |
|---|---|---|
| 1 | `faaa53b` | Changes required, 8 material findings |
| 2 | `070ab2b` | Changes required: the fix rewrote the stated institution |
| 3 | `9875f86` | Pass at code level |
| 4 | `4e41c9f` | Pass at code level; no new material defect |

Two automated commit security reviews raised six further points (linking, claim references, own-record changes, declared validity, hidden claim details, issuer attribution); all were addressed within the same commits. Deferred items are J1–J15 in `HOV-01-EV-001-Team-Evaluation.md`, engineering-owned unless stated.

## For decision

- May an institution confirm an award it did not make? The prototype allows it and names who confirmed.
- Choices C1–C7 and the production and commercial questions in `DECISIONS-WS-ACA-001.md`.

## Preview and walkthrough

Local preview `http://localhost:4201` (only while the authoring session's server runs), or `npm run build && npx vite preview`. Sign in with any demo account, then choose a persona in the prototype controls.

| Persona | Try |
|---|---|
| Dr Peter Ssemwogerere (registrar) | Overview, the four quick actions, confirm, issue, cohort |
| Josephine Auma (administrator) | Cannot confirm or issue; organisation and representatives |
| Irene Nansubuga (limited staff) | Cannot issue or invite |
| Prof. Agnes Kyomugisha | Lightweight response |
| Grace Mutesi | Accept the offered confirmation on My Passport |
| Kevin Mwangi | Add a qualification and request verification |
| Signed out | Claim `ACA-2026-R1` with `joel.haguma@example.com` |
| Mariam Niyonzima | Suspended: sees nothing |
| Sarah Namukasa (agency) | No access to academic records |

Screenshots: `docs/screenshots/ws-aca-001/` (English; French `12-overview-fr.png`, `13-records-fr.png`; mobile `14-*`).

## Pull request

https://github.com/Fkenogo/coVouched_prototype/pull/16 against `main`: open, mergeable, no CI checks. When opened it had no review, comment or thread. Any automated comments that arrive later are unreconciled.

## Next

Technical Lead reconciliation, then Founder experience acceptance. **Do not merge or deploy.**
