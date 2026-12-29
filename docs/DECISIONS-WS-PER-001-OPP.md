# Decisions: Integrated Opportunity Experience

All items are **proposed** by the implementer. None is Founder-accepted. Numbering continues from `DECISIONS-WS-PER-001.md`.

## Product and privacy

| Id | Decision |
|---|---|
| D46 | One `Posting` is the opportunity, for employers and agencies. Publication, offers, invitations and applications all point to it. |
| D47 | Information a public passport does not show is "unknown", never "not met". |
| D48 | Matching reads only the public projection of a public passport. Private passports are never read by it. |
| D49 | A confidential client's name is withheld everywhere the individual looks, including at presentation permission. **Founder to confirm**: consent to be presented to an unnamed client is weaker. |
| D50 | Closing an opportunity closes undecided applications. Shortlisted applications stay with the publisher. |
| D51 | A withdrawn application can be made again. An application the publisher closed cannot. |
| D52 | Withdrawal removes what was shared from the publisher's view and revokes the evaluation share. |
| D53 | A separate "Recommend opportunities to me" setting sits beside personalisation. Turning either off keeps applications and invitations. |
| D54 | Agency publication needs an existing client record and a synthetic authorisation tick. A draft may be saved without them. |
| D55 | Employers have no client fields and publish only for their own organisation. |

## Commercial

| Id | Decision |
|---|---|
| D56 | Creation, publication, matching counts, recommendations, invitations, applications, review and manual shortlisting are free. |
| D57 | Evaluation activation is a separate, labelled, chargeable entry point needing `services.authorise`. No unit is deducted and no payment exists. |
| D58 | Services without a documented rate show "pending commercial configuration". |

## Known gaps in the model

- Qualification level is read from the award title. The Work Passport has no level field.
- Language proficiency is shown on the opportunity but not compared.
- Qualifications held only as guided-creation entries cannot be ticked in an application. Work records and institution credentials can.
- Creating a new assignment at activation approves the posting requirements as its rubric, so it needs `rubric.approve`.
- Evaluation screens inside an assignment are not unit-gated. This predates the assignment.
- Employer invitations use the person-to-person collaboration enquiry channel. Production needs an organisation channel.

## Required before production (not built)

Publisher eligibility, client authorisation, checks against misleading opportunities, abuse prevention, moderation and complaints, rate limits, notification controls, server enforcement of sharing and permissions, consent records and retention, and a billing decision.
