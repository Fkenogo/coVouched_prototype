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

---

# HOV-01 — COU-WS-PER-001-CORR-001 final Personal experience alignment

**State:** candidate for Technical Lead readiness and final Founder experience acceptance. Not merged, not deployed, no hosted preview. Synthetic data only.

| Item | Value |
|---|---|
| Starting SHA | `218cc9f6786f7bcc0b3a9dde0557764bd55388dd` |
| Final code SHA | `9d175a9bc21899307508e27c4010e84e2550a8f6` (later commits are documentation only) |
| Independent R2 | No blocking finding open on that SHA |
| Author | Claude Code (Claude Sonnet 5.6) |
| Receipts | [START-01 and PRG-01](START-01-WS-PER-001-CORR-001.md) |
| Decisions and carry-forward | [DECISIONS-WS-PER-001](DECISIONS-WS-PER-001.md), D40 to D45 |

## Changes and reuse

- **For You:** `domain/recommendations.ts`, `RecommendationCard`; reuses public search, the public passport projection, the avatar and the personalisation setting. Replaces the old suggestions section.
- **Photograph:** `PhotoControls`, `setPhotograph`; the existing avatar shows it everywhere a summary appears, including the creation steps.
- **Study dates:** one `QualificationForm` for add and edit on the existing month/year picker; `i18n/studyPeriod.ts`. New fields are optional, so no migration.
- **Minor:** Discover wording and create action, access states on cards, one presentation per request, a pending connection fixture.
- **Data revision** is `ws-per-001-corr`: older demo data shows the stale-data notice until reset.

## Demo and reset

Preview is local: `npm run build && npx vite preview --host 127.0.0.1 --port 4220`, identified by the final SHA on the pull request. Sign in as **Aline**; reset with prototype controls → Reset demo data.

1. For You: two groups. Open Olivier, return, and Kevin's reason now refers to what you viewed. Turn personalisation off in Settings: both groups disappear, nothing else does.
2. Profile: upload, preview, use, replace, remove a photograph.
3. My Passport: add a qualification with a period and an award date; edit it.
4. Discover: request Mariam's passport; switch to Mariam, approve; back as Aline the card opens it; withdraw as Mariam and it is restricted again.
5. Connections: accepted, suggested and pending.

## Evidence (CORR-A to J)

`scripts/verify-personal.mjs`, journeys "CORR-A to C", "CORR-D", "CORR-E and F", "CORR-G and H", "CORR-I". CORR-F provenance and CORR-B permitted-state rules are also covered by `studyPeriod.test.ts` and `recommendations.test.ts`. CORR-J is covered by the seven other browser suites. Screenshots: `docs/screenshots/ws-per-001-corr/`.

## Test results

Type check and build pass. Domain tests 543/543. Browser checks: Personal 100, Academic 68, Bidder 91, Bidder corrections 57, Buyer 76, Employer 97, Recruitment 76, Recruitment corrections 47; all pass on the final code SHA.

- One full run timed out in Personal, Bidder and Bidder corrections while other programs had the machine at a load above 100; all three passed when rerun.
- The recruitment corrections check "report prepared without any other permission", reported as intermittent before, failed once during this work together with two claim checks. The two claim checks failed because of a change of ours (a hidden panel), since reverted. All three passed afterwards, but we have not shown that the report failure had the same cause, so the intermittency should still be treated as open.
- The original Buyer browser suite is still missing beyond `verify-buyer.mjs`, and there is no CI. All results are local.
- French wording has not been reviewed by a French speaker. English was checked at desktop width; French at 390px.

## Findings reconciliation

**Five automated review threads on `218cc9f`:** published added records now searchable; confirmation requests reach a representative without a workspace; unfinished study stays unfinished after copying; an institution-issued record reads as issued; request ids no longer collide. All fixed, with tests.

**Automated commit security reviews during this work:** edits to a declared qualification now require an active account, refuse revoked entries and drop earlier validity; study fields count as evidence changes; institution standing no longer covers a holder's period; reusing the demo registrant slot clears every collection tied to that person; access ids are not reused; the creation preview shows the chosen photograph. All fixed.

**Independent R2 delta review** (a separate agent, not the author). On `3f3fcdf` it found no privacy, access or withdrawal defect, and five others: an institution record could inherit "still studying" (blocking); some guided entries could not be saved from the list editor (blocking); asking for confirmation blanked the date evaluators see; an answered enquiry's message disappeared; a clarification enquiry and a declined connection were left behind. On `9d175a9` it closed these, with one leftover below, and reported no blocking finding.

Not blocking, left for engineering:
- After an institution asks for clarification, editing or removing a guided entry leaves the answered enquiry open to replies.
- The certificate-review route and an unused verification command do not check that study is complete.
- An ongoing professional entry can be marked finished only in the guided education step, not in the list editor.

**Choice for the Technical Lead:** an unfinished study can no longer be sent for confirmation through a verification request. Say if enrolment confirmation is wanted instead.

## Operator transition brief

One addition: Operator will need to remove a photograph on a complaint without reading private content. Nothing else in this correction changes Operator responsibilities.

## Personal closure readiness

Ready for Founder experience acceptance once the Technical Lead confirms the R2 result. Open for engineering, not for another prototype cycle: the carry-forward list, server-side enforcement, French review. Merge needs separate authorisation. Next owner: coVouched Technical Lead.
