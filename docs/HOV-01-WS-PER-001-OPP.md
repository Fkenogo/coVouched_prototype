# HOV-01: COU-WS-PER-001 Integrated Opportunity Experience

Experience prototype with synthetic data. Not production. Next owner: Technical Lead, then Founder acceptance, then a separate consolidation authorisation.

## Status

| Stage | State |
|---|---|
| Implemented | Yes |
| Tested | Yes, see "Test evidence" |
| Independently reviewed (R2) | Yes, bound to `33e15132b11dc6b470dfb5619dc73de42d01b709`; nothing blocking |
| Founder accepted | **No** |
| Merged | **No** |
| Deployed | **No** |

## Receipts and SHAs

START-01 and PRG-01: [START-01-WS-PER-001-OPP.md](START-01-WS-PER-001-OPP.md). Verdict: proceed with limitations.

| Item | SHA |
|---|---|
| `main` | `e17df54a6c4813168260e2021875ef6c4b49d908` (unchanged) |
| Starting head of PR #17 | `fb863cff29a5ff4590b18a2ccbcc64fc1b8aaf58` |
| Previously reviewed source | `9d175a9bc21899307508e27c4010e84e2550a8f6` |
| Final source | `33e15132b11dc6b470dfb5619dc73de42d01b709` |

Later commits add this handover and screenshots only.

## Reuse inventory

| | What |
|---|---|
| Reused | Work Passport and its public projection, enquiry channel for employer invitations, agency representation and targeted offers, agency client records, recruitment assignments, evaluation sharing and presentation permission, rubric approval, organisation permissions, client reports |
| Extended | Agency offers (`postingId`), candidate shares (consented version, ended-by-withdrawal), permissions (`opportunities.manage`, `opportunities.publish`, `applications.review`, `services.authorise`), For You, overviews, navigation |
| New | `Posting`, `Application`, saved items, invitations (`src/domain/opportunities.ts`, `opportunityTypes.ts`, `opportunitySeed.ts`), views under `src/views/opportunities/` |

## What was built

- **Employer:** Opportunities navigation, quick action and activity summary; draft, publish, close; matches, invitations, applications, shortlist; handover to evaluation.
- **Agency:** Opportunities after Talent database; client association, filter by client, disclosed or confidential clients; offers to represented talent; handover into a recruitment assignment.
- **Personal:** "Opportunities for you" on For You; Recommended, Browse, Saved, My applications, Targeted invitations; review, consent, apply, withdraw; recommendation setting.

## Test evidence (on the final source)

| Check | Result |
|---|---|
| Typecheck | clean |
| Domain tests | 573 passed, 0 failed |
| Build | succeeded |
| Browser suites | opportunities 64, personal 100, academic 68, bidder 91, bidder corrections 57, buyer 76, employer 97, recruitment 76, recruitment corrections 47; all passed, none failed |

Failures, reruns and limits met on the way:

- The first opportunity browser run had 55 passes and 6 failures. Causes: wrong test assumptions, one duplicate test id and one French label. All were fixed.
- Adding a role to the application share failed a domain test by widening the evidence read. It was removed.
- One earlier check in the recruitment corrections suite ("report prepared without any other permission") has been intermittent. Load timeouts occurred once.
- There is no CI in this repository. None was configured.

## Independent review

R2 was done by an agent that did not write the code. It was read-only. It did not run the browser suites, inspect screenshots or check French.

The first pass found three blocking problems: offers could open another organisation's private opportunity, confidential client names leaked, and one client's applicants could reach another client's assignment. Further passes and automated commit security reviews found more on consent, revocation and name matching. All blocking items are closed at the final source.

Open, non-blocking (also in [DECISIONS](DECISIONS-WS-PER-001-OPP.md)):

- A 1–3 character client name attached to other text (another word, leading digits, another script) is not caught. Raised by R2 and by the automated security review; accepted as a limit of a safety-net check, pending Technical Lead review.
- Longer ordinary-word client names over-refuse text.
- A renamed client's old name is accepted where no assignment is linked.
- Withdrawing also ends a separate per-role grant.
- An application share covers every position in the assignment.

## PR #17 review threads

The assignment names four unresolved threads. GitHub shows **five**, one of them outdated. All five are reconciled. All were raised on `218cc9f`. Thread state on GitHub was not changed.

| Thread | Subject | Disposition |
|---|---|---|
| `PRRT_kwDOWZsMKc7JkGKi` (outdated) | Published credential records in projections | Fixed: `publishedCredentials` is used |
| `PRRT_kwDOWZsMKc7JkGKl` | Incoming confirmations for lightweight representatives | Fixed: representatives are included |
| `PRRT_kwDOWZsMKc7JkGKo` | Completion status in qualification list | Fixed: study status is carried and used |
| `PRRT_kwDOWZsMKc7JkGKq` | `institution_issued` in the public passport view | Fixed |
| `PRRT_kwDOWZsMKc7JkGKv` (P1) | Request id collisions | Fixed with a random suffix; issuance ids hardened the same way |

Three minor defects recorded earlier and still open:

1. A skill on a confirmed entry is no longer listed publicly unless listed elsewhere.
2. A confirmed entry date can read "… – end date".
3. A revoked or expired entry keeps the holder's wording beside the revoked notice.

Also still open from the earlier review: the clarification enquiry stays open to replies after edit or removal; the certificate-review route and an unused verification command do not check study completion; an ongoing professional entry can only be finished in the guided education step.

## Walkthroughs

Start from a reset demo. Switch persona with the demo tools.

**Employer (Patrick, `bank-admin`)**
1. Overview shows opportunity activity. Open Opportunities.
2. Create one (manually or from the synthetic job description), review, publish.
3. Open "Community Engagement Officer", review the application, shortlist, start evaluation.

**Agency (Sarah Namukasa, `agency-admin`)**
1. Open Opportunities, after Talent database. Filter by client.
2. Compare the disclosed client (Cedar Bridge) with the confidential one (Lakeshore).
3. Offer an opportunity to represented talent. Shortlist an applicant and hand over to an assignment.
4. The client sees nothing until the applicant grants presentation permission.

**Personal (Aline, then Olivier, Mariam)**
1. For You shows "Opportunities for you" with reasons.
2. Open Opportunities: Recommended, Browse, Saved, My applications, Targeted invitations.
3. Open one, choose what to share, consent, apply. Withdraw from My applications.
4. Mariam's private passport produces no matches. Browsing and applying still work.

## Synthetic fixtures

| Kind | Identities |
|---|---|
| Public individuals | aline, grace, kevin, olivier and esther (both with personalisation off) |
| Private individuals | mariam (personalisation off), amina |
| Publishers | `bank-admin`, `bank-evaluator` (no opportunity rights), `agency-admin`, `daniel` (no publish or chargeable authorisation) |
| Clients | Cedar Bridge (`client-1`), Lakeshore Health Trust (`client-2`) |
| Opportunities | `post-bank-engagement`, `post-northfield-logistics` (disclosed), `post-northfield-grants` (confidential), `post-bank-designer` (draft), `post-bank-records` (closed) |
| Applications | `app-olivier-engagement`, `app-grace-logistics` |

Reference date in the data: 2026-12-19.

## Preview

`http://127.0.0.1:4240`, a local build of the final source with data revision `ws-per-001-opp-r2`. It runs only while this machine and session keep it running. To start it again:

```bash
npm run build && npx vite preview --host 127.0.0.1 --port 4240 --strictPort
```

Screenshots: [screenshots/ws-per-001-opp/](screenshots/ws-per-001-opp/).

## Commercial and privacy decisions

Proposed D46–D63: [DECISIONS-WS-PER-001-OPP.md](DECISIONS-WS-PER-001-OPP.md). None is Founder-accepted. **D49 needs a Founder decision:** consent to be presented to an unnamed client is weaker.

Free: creation, publication, matching, recommendations, invitations, applications, review, manual shortlisting. Evaluation activation is labelled chargeable. No units are deducted and no payment exists. No rate document was found, so chargeable services show "pending commercial configuration".

## Engineering carry-forward

| Item | Next owner |
|---|---|
| Private profile consent and discoverability | Technical Lead, then Founder |
| Deletion of personalisation and viewing history | Technical Lead |
| Photograph storage and lifecycle | Engineering, production design |
| Academic enrolment confirmation as distinct from awarded qualifications | Technical Lead |
| Test reliability (intermittent recruitment-corrections check, no CI) | Engineering |
| French language review | French-language reviewer, to be named |
| Server enforcement of identity and permissions | Engineering, production design |
| Mobile: demo-tools menu makes pages scroll sideways (existing); Personal bottom bar now has six items and truncates "Opportunities" | Founder experience review, then Coding Agent |
| Production requirements listed in DECISIONS | Technical Lead |
| Operator needs: [OPERATOR-BRIEF](OPERATOR-BRIEF-WS-PER-001-OPP.md) | Operator Console assignment owner |

## Confirmation

No merge, no deployment, no production service, no real matching, notification, billing or payment. No change to another assignment's branch or to the main coVouched product repository.
