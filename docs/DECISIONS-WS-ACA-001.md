# Decision records — COU-WS-ACA-001 (for incorporation into `Fkenogo/coVouched`)

27 December 2026. **The product repository has not been modified.** Checked against its `main` `b8c3c276`: DR-001 ends at D13; D14 and D15 are proposed in PRs #9 and #10; D16–D28 are proposed in this repository (`DECISIONS-WS-REC-001.md`). Numbers D29–D30 are therefore **proposed**. D26–D28 are unchanged and still await incorporation.

## A. Founder-approved direction (assignment §4, Founder direction of 27 December 2026)

| ID | Proposed register row | Prototype |
|---|---|---|
| D29 | Academic institutions contribute trusted evidence and are a graduate acquisition channel. Relationships may arise through direct coVouched engagement, recruitment agency introductions or university campaigns, or other authorised partnerships. | Partnerships register |
| D30 | Graduate onboarding and institution-initiated verification are core. The institution keeps its identity and academic authority. An agency introduction grants no access to records, graduate information or verification, and onboarding creates no agency representation. | Implemented |

## B. Technical Lead prototype defaults (assignment §7–§13; not Founder decisions)

- One verification workspace keeps confirmation requests, institution-initiated confirmations and shared-document review distinct.
- Official confirmation and issuance need established representative authority **and** delegated permission. Membership or an academic email is not enough, and administration does not confer issuance.
- A named representative can answer a scoped request without a workspace.
- Issued records are private to the individual, who controls sharing. Issuer provenance is shown. Correction keeps history; revocation does not delete; expiry applies only to some record types.
- No charge or unit deduction is applied.

## C. Implementation choices to confirm

| # | Choice |
|---|---|
| C1 | The authority rule also applies to the earlier `reviewCredentialVerification` and `issueAcademicCredential` commands. |
| C2 | A record is offered to a person only through the email on the institution's record; there is no name matching and no search of Work Passports. |
| C3 | A graduate without an account claims with the reference and that email. |
| C4 | A representative without a membership answers from their organisation workspace. |
| C5 | Nominating a representative in the reused panel grants verification authority only, not issuance. |
| C6 | An institution-initiated confirmation is created and invited in one step; it needs the issue permission to create and the invite permission to send. |
| C7 | A partnership recorded in the workspace starts as proposed, and grants no data access. |

## D. Outstanding production decisions

Whether an institution may confirm an award it did not make (the prototype allows it, keeps the stated institution and records who confirmed); identity verification of graduates; proof of representative authority; signature and integrity of issued records; correction, revocation and expiry policy, and who is notified; the lawful basis and retention for graduate data an institution holds before a claim; delivery and lifetime of claim references; duplicate and identity reconciliation across institutions; accreditation status of institutions.

## E. Outstanding commercial decisions

Whether academic verification stays free (D25 covers organisation participation and verification); whether issuance, imports or onboarding are ever charged; terms with introducing agencies. No commission or settlement exists.
