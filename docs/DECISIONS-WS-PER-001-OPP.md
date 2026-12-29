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

## Added during independent review (proposed)

| Id | Decision |
|---|---|
| D59 | Consent covers a record's text as it stood when shared. After any edit, minor ones included, that record is neither shown to the publisher nor handed to an evaluation. |
| D60 | Withdrawing an application ends only the access that application gave. A refusal or an explicit revocation stands. |
| D61 | Once an assignment has served a confidential client, the name stays masked. Which client it serves is fixed when first fed. |
| D62 | The name check ignores case, accents, spacing and word boundaries, so it can refuse harmless text. Names of one to three Latin letters or digits must appear as a whole word. |
| D63 | An offer can point only to the sending organisation's own open opportunity. |

Known limits from review:

- An application's evaluation share covers every position in a multi-role assignment. Scoping it by role would let the snapshot read records the applicant did not choose.
- Withdrawing also ends a separate per-role grant for the same person and assignment. This errs toward less access.
- Someone shortlisted by another route who then applies and withdraws may stay excluded from client presentation for that assignment. Read from the code, not reproduced.
- Rubric role titles are not checked for a confidential client's name.
- A renamed client's previous name is not kept. A posting with no linked assignment may carry it.
- A confidential client with an ordinary word for a name (four letters or more) refuses text that merely contains those letters, such as "Care" and "Healthcare". The publisher has to reword.
- A 1–3 character client name attached to other text is not caught: "MTNRwanda", "2026GIZ", or a short Latin name run into another script ("GIZ株式会社"). The check guards against accidental naming only. It is not a guarantee, and production needs moderation as well.
