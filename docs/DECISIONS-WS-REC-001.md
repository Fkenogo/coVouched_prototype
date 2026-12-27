# Product decision records — COU-WS-REC-001 (for incorporation into `Fkenogo/coVouched`)

Prepared in the prototype repository. **The product repository has not been modified**; incorporation is for the Technical Lead to coordinate.

Numbering checked on 26 December 2026 against `Fkenogo/coVouched` main `b8c3c276`: DR-001 ends at D13; D14 is proposed in PR #9 and D15 in PR #10. D16–D22 are therefore proposed and must be re-confirmed at incorporation.

Authority for all entries: Founder-approved assignment COU-WS-REC-001.

| ID | Decision | Prototype implementation |
|---|---|---|
| D16 | A Recruitment Agency workspace covers three activities: a talent database, recruitment assignments, and candidate and client engagement. It reuses the Buyer, Bidder, Personal and institutional components rather than separate engines. | `src/views/bidder/BidderHub.tsx`, `src/views/recruitment/`, `src/domain/workspaceNav.ts` |
| D17 | Representation is an explicit, non-exclusive relationship between an agency and a Work Passport owner. The agency sees "Represented talent"; the person sees "Recruitment Agencies". The owner accepts; either side may end it. It transfers no ownership and confers no right to edit, verify or share. It is distinct from professional connections and saved Work Passports. | `src/domain/agency.ts`, `src/views/RecruitmentAgenciesView.tsx` |
| D18 | Imported candidates are private drafts. Import publishes nothing and creates no representation. Claiming and accepting representation are separate acts. | `src/domain/agency.ts` (`importBatch`), `src/domain/bidder.ts` (claim) |
| D19 | Representation, interest in an opportunity, permission to be presented to a client, and sharing private evidence are four separate consents. A client report contains only recommended candidates who currently permit it, and published information only. | `src/domain/agency.ts` |
| D20 | An agency may coordinate verification requests and due diligence. It is not a verifier; representation confers no verification authority. The Work Passport verification model is unchanged. | `src/views/recruitment/AgencyStages.tsx` |
| D21 | A recommendation is not a hiring decision. Clients need no coVouched account; the client directory is a short list tied to assignments, not a CRM. | `src/views/recruitment/AgencyStages.tsx`, `Clients.tsx` |
| D22 | Agency members use the existing member and delegation framework (COU-WS-ACCESS-001). Added permissions: talent database, representation requests, clients. | `src/domain/permissions.ts`, `institutionalFixtures.ts` |

## Founder direction with COU-WS-REC-001-CORR-001

Recorded as given in the assignment, which applies it subject to the Founder forwarding it as approved; it was forwarded to the implementation agent on 26 December 2026. For incorporation with D16–D22.

| Direction | Prototype behaviour |
|---|---|
| Claiming an agency invitation raises a representation request, which the person separately accepts or declines. | Retained |
| A person with an existing account claims through it, with the email identity check. | Retained |
| Earlier partner records stay accessible; consolidation, migration and retirement are deferred to engineering. | Retained |
| Representation, opportunity interest, permission to present and private evidence sharing are separate consents. | Retained |
| The individual owns their Work Passport. Representation confers no verification authority. | Retained |
| A delegated permission works without general assignment management, within access, panel, approval, membership and account-status limits (CORR-A). | Implemented |
| Candidates who share a name are separate records; matching uses record identifiers or email, never the name alone (CORR-B). | Implemented |

Implementation choices, **confirmed by the Technical Lead on 27 December 2026** (COU-WS-REC-001-CLOSE):

- Reading candidate material needs relevant delegated authority (assessing, shortlisting, report-viewing or assignment management, whatever the panel seat), assignment scope and applicable consent.
- A member cannot seat themselves on a panel by delegation.
- Creating a report does not include reading it; exporting needs both viewing and export. Engineering must still give a creator a usable draft experience.
- An ambiguous shared name waits for a person to decide. Email may assist matching but does not by itself establish identity.

D16–D22 remain proposed until incorporated. The product repository was not modified.

## Incorporation material (reconciled 27 December 2026)

Checked against `Fkenogo/coVouched` main `b8c3c276`: DR-001 ends at D13. PR #9 proposes D14; PR #10, stacked on #9, proposes D15. PR #7 changes MP-001 only and adds no number. So D16–D22 are free, and D23–D25 are **proposed** for the Founder approvals in COU-WS-REC-001-CLOSE.

| ID | Proposed register row (position) | Evidence / status |
|---|---|---|
| D23 | Employer verification is lightweight: an organisation can respond to a verification request without mandatory full organisation onboarding. Verification authority must still be established (D04). | Founder approval, 27 December 2026. Proof of authority for a lightweight verifier is open. |
| D24 | Employer scope is verification, applicant assessment and candidate discovery. | Founder approval, 27 December 2026. |
| D25 | Organisation participation and verification are free; advanced recruitment capabilities are primarily monetised through usage. Refines D07 and D15; payment never buys credibility or verification status. | Founder approval, 27 December 2026. Metered actions and prices open. |

### Destination records

| Record | Change |
|---|---|
| `docs/00-program/coVouched-DR-001-Decision-Register.md` | Rows D16–D25 after D14 and D15; a "Decision updates" entry citing PR #13 and its merge commit |
| `docs/00-program/coVouched-MP-001-Master-Program.md` | Revision-history and handover entry: Recruitment Agency prototype accepted and merged; Organisation / Employer next |
| `docs/02-product/coVouched-EV-001-Work-Passport-Evaluation-Engine.md` | Note agency (D16–D22) and employer applicant assessment (D24) uses |
| `docs/04-experience/coVouched-UX-001-Journeys.md` | Representation, claim and employer verification journeys |
| `docs/03-trust/coVouched-TM-001-Trust-and-Domain-Model.md` | Representation and consent relationships; lightweight verifier authority |

### Resolve before incorporating

1. **D14 against D24.** D14, as worded in PR #9, limits "institutional evaluation" to the proposed team component of a bid and narrows D13, which names employers. Merged unchanged, it can be read to exclude employer applicant assessment and agency evaluation. Scope D14 to bid evaluation, or record that D24 supersedes it for employers.
2. **Order.** Settle PRs #9 and #10 before adding D16–D25, so the numbers and the DR-001 table do not collide.

## Buyer closure decisions (COU-WS-BUY-002-CORR-001, 27 December 2026)

Register numbers D26 to D28 are proposed, following D23 to D25. **The principles are Founder-approved** (restated in COU-WS-BUY-002-CLOSE, 27 December 2026). Not incorporated in DR-001; the product repository was not modified. Version handling and report validity (carry-forward I1, I2) are Technical Lead recommendations and are not part of D26 to D28.

| ID | Proposed register row | Status in the prototype |
|---|---|---|
| D26 | Submission availability is governed by the published deadline and authorised submission status. Starting assessment does not close submissions. Both routes (through coVouched, and received externally and recorded by the buyer) follow the same policy. A formal procedure may defer assessment until submissions close. An external submission may be recorded after closure only if received within the submission period. | Implemented; enforcement is browser-local |
| D27 | Buyer and bidding firm are told consistently whether submissions are open or closed; a firm does not discover closure only by trying to submit. | Implemented where a firm takes up and submits |
| D28 | Mandatory shared engineering requirement: distinguish CV extracts from unclaimed Work Passport drafts; unclaimed from claimed Work Passports; and ownership confirmation from verification of individual work records. Preserve these distinctions in discovery, dossiers, assessment and reports. | **Not implemented across workspaces.** Buyer external submissions carry CV wording; other workspaces show unclaimed drafts as Passport records |

Founder acceptance, same date: the Buyer workspace experience is aligned. This accepts an experience prototype, not production readiness.

D26 to D28 rows belong in DR-001 after D25. D26 and D27 also in EV-001; D28 also in TM-001.
