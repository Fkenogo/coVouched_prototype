# Personal workspace — transition brief (read-only preparation)

28 December 2026, COU-WS-ACA-001-CORR-001, updated by CORR-002 and CLOSE. **This is not an implementation assignment. No Personal work has started.** Assessed by reading source on `feat/academic-workspace-alignment`, plus the Academic browser journeys; no Personal walkthrough was run for this brief. Paths are under `src/`.

## What the Academic alignment added to the Personal side

- Receiving, accepting and declining an institution's record; claiming as a new graduate.
- Declaring a qualification and asking **the awarding institution only** to confirm it (D31).
- A plain message where the awarding institution cannot be reached, or returned a request.
- Correction enquiries and replies.

## Current capabilities and reusable components

| Capability | Component or module |
|---|---|
| My Passport: work records, visibility, verification invitations, private credentials list | `views/MyPassportView.tsx` |
| Guided Passport creation: qualifications with a record type, languages, per-item visibility, publish choice | `views/creation/`, `domain/passportCreation.ts` |
| Academic records: receive, accept, link, declare, request confirmation, ask for correction | `views/academic/Holder.tsx`, `domain/academic.ts` |
| Share links with expiry, revocation and recipient preview (work records only) | `views/SharePrivacyView.tsx` |
| Requests, enquiries and candidate-share decisions (can include credentials) | `views/RequestsView.tsx` |
| Certificate review by a chosen organisation | `components/CertificateReviewQueue.tsx` |
| Public profile, "Education and qualifications" | `views/PublicPassportView.tsx` |
| What others may evaluate | `domain/qualificationEvidence.ts` |

Reusable as they stand: `TrustChip`, `EvidenceBadge`, `VisibilityToggle`, `OrganisationPicker`, `SourceAction`, `attributedIssuer`, `authorisedCredentials`, the academic type and standing labels (`views/academic/labels.ts`).

## Qualification and credential presentation

Qualifications appear in three places from two models: the credentials list on My Passport and the Academic section below it (both `state.credentials`), and guided entries (`passportDraft.qualifications`), which are what the public profile shows.

**Missing publication control:** nothing changes a credential's visibility. An accepted institution record stays private. It can reach another party through a candidate-share selection, but the person cannot publish it, and share links do not offer it.

## Institutional interactions to present together

Today these are spread across My Passport and Requests: records offered by an institution (and claim by a new graduate); confirmation requests and their outcomes, including a return by a non-awarding institution; correction enquiries and replies; certificate reviews; work verification invitations; candidate-share requests; offers from organisations.

## Privacy and sharing rules affected by the Founder's direction

This reads "latest direction" as D31 to D33 and the accepted closure; no other direction was supplied.

| Rule today | Effect of the direction |
|---|---|
| Only the awarding institution can be asked to confirm, and only the qualification sent is shared | D31 approved: keep it in any consolidated screen |
| Certificate review by an academic institution is offered only to the awarding one | Same |
| Issued records are private until the person shares them | Needs the publication control before "shares" is fully true |
| Public items are read by others only when the Passport is publicly listed; an explicit grant releases items even from a private Passport | Unchanged, but the consolidated screen should say which applies to each item |
| Externally performed checks are not modelled | D32: decide what a recruiter or employer may record about a person, what the person sees and can dispute, and label it as not institution-confirmed |

## Items for the Personal experience review

| Item | Detail | Reference |
|---|---|---|
| Two qualification presentations | "Academic qualifications and institution records" (`views/academic/Holder.tsx`, `state.credentials`) sits apart from the Passport's own education entries (`passportDraft.qualifications`) | K6 |
| Guided entries cannot be verified | They can only be shared as a certificate for review with the awarding institution | K6 |
| One provenance display | "Confirmed by", "(✓ name)" and trust chips differ between screens | J14, H1 |
| Choosing the awarding institution | The academic form is free text matched to the directory; the guided form has a directory picker. One picker would be clearer | K11 |
| Externally performed checks | How a person sees a check a recruiter or employer ran elsewhere, clearly not institution-confirmed | D32, K2 |
| French and mobile | Remaining strings and layouts | K5 |
| Type of a self-entered qualification | No record type is captured, so a confirmed “Licence …” reads as registration. Decide where the type is asked | K16 (material; see register section L: keep classification, origin and verification status separate) |
| Publishing an institution record | The academic list shows Private or Shared but has no control to publish a record to public discovery | CORR-002 observation |

## Founder or Technical Lead questions to settle first

1. Is there one qualification list on My Passport, and which model survives?
2. May a person ask a recipient to rely on an external check, and how is it worded?
3. Should a person be able to invite an institution that is not yet on coVouched?

## Belongs elsewhere

Operator review: shared partnership records (K7) and the older misdirected seeded requests (K12). Engineering: K1–K5, K8, K10, K11, K13–K15, K17–K19, and the validation side of K16.

## Suggested next step

Academic is closed. The Technical Lead issues a bounded Personal experience assignment covering K6 and the record-type experience for K16.
