# HOV-01 — COU-WS-PER-001 Personal workspace consolidated experience alignment

**State:** candidate for Technical Lead readiness and Founder acceptance. Not merged, not deployed. Experience prototype with synthetic data only.

| Item | Value |
|---|---|
| Repository / base | `Fkenogo/coVouched_prototype`, `main` at `e17df54a6c4813168260e2021875ef6c4b49d908` |
| Branch | `feat/personal-workspace-alignment` |
| Candidate SHA, PR number and R2 result | Recorded on the pull request (a file cannot name its own commit) |
| Author | Claude Code (Claude Sonnet 5.6), in one session for the Technical Lead |
| Receipts | [START-01 and PRG-01](START-01-WS-PER-001.md) |
| Decisions, carry-forward, K6, K16 | [DECISIONS-WS-PER-001](DECISIONS-WS-PER-001.md) |

## What changed

- **Navigation:** For You, My Passport, Discover, Requests, Connections, Profile, Settings. Recruitment Agencies moved to Requests (to answer) and Profile (to manage); Share & Privacy moved into Settings.
- **New components:** `PassportSummaryCard`, `PrivateAccess`, `PrivateSummaries`, `ForYouOverview`, `RequestsHub`, `ProfileView`; domain modules `privacy`, `requestItems`, `qualificationList`.
- **Reused:** TrustChip, VisibilityToggle, consent panels and their commands, AcademicPassport, SharePrivacyView, connection and suggestion rules.
- **State:** data revision is now `ws-per-001`; demo data saved by an earlier build triggers the stale-data notice and is kept until you reset it.

## Walkthrough

1. Sign in as Aline. For You shows real counts, quick actions, what needs attention and suggestions.
2. My Passport: categories, preview, share; add a qualification (a type is required); an unregistered institution can be noted for invitation; publish or hide each record.
3. Discover: open Mariam's private card. Only the summary shows. Send an access request.
4. Switch persona to Mariam (prototype controls), approve it in Requests; later withdraw it from History.
5. Grace → Connections: cards with relationship context, search and filter.
6. Profile: edit the headline; manage representation. Settings: summary fields with preview, access, sharing, language.

**Reset:** prototype controls → Reset demo data. **Personas:** Aline (main), Mariam (private holder), Grace (connections), Jeanne (guided creation).

## Acceptance evidence

`scripts/verify-personal.mjs` drives the on-screen controls only.

| Criterion | Journey |
|---|---|
| PER-A, B, C | Named journeys |
| PER-D, E | "PER-D and PER-E" |
| PER-F | "PER-F" |
| PER-G | "PER-G and H private access" |
| PER-H, I, J, K | Named journeys |
| PER-L | Covered by the institutional suites (employer, academic, recruitment), which reach the individual's Requests and My Passport |
| PER-M | French at 390px on all seven sections. English was checked at desktop width only |
| PER-N | All seven existing suites |

## Test results

Type check and production build pass. Domain tests 526/526 (baseline 497). Browser checks: Personal 71, Academic 68, Bidder 91, Bidder corrections 57, Buyer 76, Employer 97, Recruitment 76, Recruitment corrections 47; no failures in the final run.

**Limitations**

- There is still no dedicated browser suite for every Buyer journey beyond `verify-buyer.mjs`.
- Intermittent failure in the recruitment corrections suite: "report prepared without any other permission" failed twice during this work and passed in the following runs with no related change.
- No CI; all results are local, on one machine with installed Chrome.
- The French wording has not been reviewed by a French speaker.
- The Discover card still says "Request access" after access is approved; opening it works.
- Screens before the change were not walked through in a browser.
- Minor, from the final review, not fixed: skills on a confirmed entry are no longer listed publicly unless listed elsewhere; a confirmed entry's date reads "… – end date"; a revoked or expired entry keeps the holder's wording beside the revoked notice.

## Cross-workspace privacy impact

- Private passports now appear in discovery as a minimum summary. Public search matches them only on what the holder shows: with skills shown, all of them are searchable, although the card displays the first four.
- Institutional matching of the public pool, its filtering, counts and shortlists exclude them, except where the holder has shared evidence with that firm. Recruitment and bidder discovery list them separately, unmatched, with an access request in the person's own name.
- Buyer has no talent discovery.
- An approved viewer sees public records only, and gains no enquiry, evaluation, presentation or assignment right.
- **Founder and Technical Lead should note:** people who already chose "Private" would become discoverable. Production needs a notice and consent basis first. A supplied photograph is part of the minimum summary and cannot be hidden, only removed.
- All enforcement is in browser code. Server-side enforcement is mandatory for production.

## Independent R2 review

A separate reviewer agent that did not write the code reviewed the candidate. It found four material issues, then one more in the fix; all are fixed with tests. Automated commit security reviews raised further findings, fixed or recorded in the decisions file. The final SHA-bound result is on the pull request.

## Screenshots

`docs/screenshots/ws-per-001/`: the seven sections (Discover as cards), public and private card examples, a published qualification, and French mobile examples. Representation appears in `05-profile`.

## Operator transition brief (read-only, no implementation started)

- Operator will need to see discoverability and access state without reading private content.
- Open questions: support handling of access-request abuse; suspension must remove summary cards; who records institution invitations and their delivery; audit of approvals and withdrawals.
- Prerequisites from this work: server-side visibility rules, one qualification record, consent lifecycle, notification delivery.

No merge and no deployment were performed. Founder acceptance and merge authorisation are separate gates.
