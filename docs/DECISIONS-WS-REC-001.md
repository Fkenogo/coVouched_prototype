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

## Points for Founder confirmation

These follow from the prototype and are not decided above.

- Claiming an agency's invitation raises a representation request automatically; the person still has to answer it.
- A person with an existing account claims from their Recruitment Agencies page; the reference must match their email address.
- The agency menu has no Partnerships entry. The earlier partner screens (seeded assignments, reports, onboarding drafts, invitations, partnerships) are reachable from Recruitment assignments → Earlier partner records. Retiring or migrating them needs a decision.
