# Decisions: Integrated Opportunity Experience

D46–D63 were proposed by the implementer in the earlier COU-WS-PER-001 pass. Except for the D49 sharing-consent boundary expressly authorised by the COU-WS-PER-001-OPP-CORR-001 instruction, none is Founder-accepted. Numbering continues from `DECISIONS-WS-PER-001.md`. D64–D70 were added or clarified by this correction pass and remain **proposed**.

## Product and privacy

| Id | Decision |
|---|---|
| D46 | One `Posting` is the opportunity, for employers and agencies. Publication, offers, invitations and applications all point to it. |
| D47 | Information a public Work Passport does not show is "not established", never "not met". Private evidence is "unavailable due to visibility", never met or failed. |
| D48 | Matching reads only the public projection of an eligible public Work Passport. Private passports and private records are never read by it. |
| D49 | **Sharing-consent boundary authorised by the COU-WS-PER-001-OPP-CORR-001 instruction; the rest of this decision remains proposed.** A confidential client's name is withheld everywhere the individual looks. Applying never grants permission to present a candidate to a client: the agency must request a separate, specific permission naming the recipient (or the confidential-client descriptor), the publisher and the opportunity/assignment; the person grants or withdraws it. Structured disclosure controls are the primary safeguard; the client-name text check is proportionate, not a guarantee. |
| D50 | Closing an opportunity closes undecided applications. Shortlisted applications stay with the publisher. |
| D51 | A withdrawn application can be made again. An application the publisher closed cannot. |
| D52 | Withdrawal removes what was shared from the publisher's view and revokes the evaluation share. |
| D53 | A separate "Recommend opportunities to me" setting sits beside personalisation. Turning either off keeps applications and invitations. |
| D54 | Agency publication needs an existing client record and a synthetic authorisation tick. A draft may be saved without them. |
| D55 | Employers have no client fields and publish only for their own organisation. |
| D64 | Employer and agency use one shared four-section structured form: opportunity details, grouped candidate requirements, requirements review, and distribution/publication. Ordinary requirements use one vocabulary of structured inputs with an explicit need level. |
| D65 | Every ordinary requirement has Not specified / Mandatory / Desirable. Not specified never enters public display, matching, mandatory checks or handover. Unsupported attributes are never treated as matched. |
| D66 | Synthetic job-description extraction fills structured groups but leaves ambiguous lines unconfirmed with need Not specified. A draft may keep them; publication requires each unconfirmed suggestion to be confirmed or removed. Age, gender and similar restricted lines are ignored and reported, never saved or matched. |
| D67 | Restricted personal eligibility (age, gender and similar) is locked in the form and refused by domain validation. No ordinary filtering or matching by those attributes exists. |
| D68 | Posting and requirement versions are preserved. An evaluation handover is previewed and explicitly approved, then freezes the structured requirements, versions, publisher, client context, applicants, provenance and consent beside the assignment. |
| D69 | Later opportunity edits never silently rewrite an assignment rubric. Reusing an older assignment is refused after requirements change; a new assignment handover is the explicit path. |
| D70 | Personal mobile bottom navigation keeps one line without truncation at 390 px in English and French; accessible names are unchanged. |

## Commercial

| Id | Decision |
|---|---|
| D56 | Creation, publication, matching counts, recommendations, invitations, applications, review, manual shortlisting and ordinary verification are free. Structured creation is not unit-gated. |
| D57 | Evaluation activation is a separate, labelled, chargeable entry point needing `services.authorise`. No unit is deducted and no payment exists. |
| D58 | Services without a documented rate show "pending commercial configuration". |

## Field-alignment inventory (Work Passport versus opportunity requirement)

| Requirement input | Work Passport source or truthfulness position |
|---|---|
| Minimum years of experience | Stored record dates projected to unique months; year-only dates are a lower bound. A shortfall is reported as not established because private or undated records may exist. |
| Role, sector, contribution role, engagement type | Stored in public work-record versions / public profile sector; absent public data gives not established. |
| Project or assignment experience | Found by text over public record title, organisation, sector, description and skills; the Work Passport has no dedicated project entity. |
| Qualification level | **Inferred** from the public award title and explicitly labelled inferred (not a stored level field). |
| Field of study | Public qualification/credential title/field text; complete only where the projection states it. |
| Professional certification | Public professional credential/qualification wording; absent public data gives not established. |
| Skill | Public skills projection; absent public data gives not established. |
| Language and required proficiency | Stored language and stored proficiency only. No proficiency inference; a level requirement with no stored proficiency gives not established, and stored proficiency below the requirement gives not met. |
| Supporting evidence / documents | **Unsupported for public matching**: private documents are not part of the public projection, so the status is unavailable due to visibility. |
| Verification requirement | Record-level checks only: a confirmed public record, confirmed public qualification, or valid public institution-issued credential. No blanket trust score. |
| Availability and engagement preferences | Stored public availability; per-record engagement type where public; absent data gives not established or not met with a reason. |
| Available-from date | **Unsupported**: the Work Passport stores no available-from date, so it is never treated as met (not established). |
| Restricted personal eligibility (age/gender) | **Unsupported and disallowed**: group locked; extraction ignores and reports; validation refuses persistence/matching. |
| Other / ambiguous free text | Kept unconfirmed for review when structured mapping is unavailable; never matched, and publication is blocked until confirmed or removed. |

## Known gaps in the model

- Qualification level is read from the award title; the Work Passport has no level field.
- Language proficiency is shown on the opportunity and compared only when stored; seeded public passports may show no languages.
- Qualifications held only as guided-creation entries and institution-issued credentials are not all coverable through application evidence tick boxes yet; work records and institution credentials can.
- The public projection can omit private evidence; evidence requirements intentionally remain unavailable due to visibility.
- There is no stored available-from date or dedicated project entity.
- Creating a new assignment at activation approves the posting requirements as its rubric, so it needs `rubric.approve`.
- Evaluation screens inside an assignment are not unit-gated. This predates the assignment.
- Employer invitations use the person-to-person collaboration enquiry channel. Production needs an organisation channel.
- A few older mobile demo-tools layouts can still scroll sideways; this correction covers the Personal bottom navigation and the structured opportunity screens.

## Required before production (not built)

Publisher eligibility, client authorisation, checks against misleading opportunities, abuse prevention, moderation and complaints, rate limits, notification controls, server enforcement of sharing and permissions, consent records and retention, and a billing decision.

## Known limits from earlier independent review (still open unless fixed)

- An application's evaluation share covers every position in a multi-role assignment. Scoping it by role would let the snapshot read records the applicant did not choose.
- Withdrawing also ends a separate per-role grant for the same person and assignment. This errs toward less access.
- Someone shortlisted by another route who then applies and withdraws may stay excluded from client presentation for that assignment. Read from the code, not reproduced.
- Rubric role titles are not checked for a confidential client's name.
- A renamed client's previous name is not kept. A posting with no linked assignment may carry it.
- A confidential client with an ordinary word for a name (four letters or more) refuses text that merely contains those letters, such as "Care" and "Healthcare". The publisher has to reword.
- A 1–3 character client name attached to other text is not caught: "MTNRwanda", "2026GIZ", or a short Latin name run into another script ("GIZ株式会社"). The check guards against accidental naming only. It is not a guarantee, and production needs moderation as well.
- A full client-name phrase is required by the name check; a partial distinctive word alone is not treated as naming the client. The structured confidential-client controls (masked recipient descriptor, no client fields in applicant views, specific presentation consent) are the primary safeguard.

## Carry-forward for Founder experience review

- Founder acceptance of the structured opportunity model and of D46–D70 (except the authorised D49 boundary).
- Founder experience review of the shared Employer/Agency structured form, extraction review gate, Personal matching statuses and evaluation handover.
- French-language review by a named reviewer, including the new structured group/review/status/permission labels.
- Confirm whether the remaining small-screen labels should be allowed to wrap or further shortened at 320–360 px; the 390 px requirement is met.
- Production decisions listed above and operator integration items in [OPERATOR-BRIEF-WS-PER-001-OPP.md](OPERATOR-BRIEF-WS-PER-001-OPP.md).
