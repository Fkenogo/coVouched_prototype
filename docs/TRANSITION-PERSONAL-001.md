# Personal workspace — transition brief (read-only preparation)

28 December 2026, COU-WS-ACA-001-CORR-001, updated by CORR-002. **This is not an implementation assignment. No Personal work has started.** Assessed by reading source on `feat/academic-workspace-alignment`, plus the Academic browser journeys; no Personal walkthrough was run for this brief. Paths are under `src/`.

## What the Academic alignment added to the Personal side

- Receiving, accepting and declining an institution's record; claiming as a new graduate.
- Declaring a qualification and asking **the awarding institution only** to confirm it (D31).
- A plain message where the awarding institution cannot be reached, or returned a request.
- Correction enquiries and replies.

## Items for the Personal experience review

| Item | Detail | Reference |
|---|---|---|
| Two qualification presentations | "Academic qualifications and institution records" (`views/academic/Holder.tsx`, `state.credentials`) sits apart from the Passport's own education entries (`passportDraft.qualifications`) | K6 |
| Guided entries cannot be verified | They can only be shared as a certificate for review with the awarding institution | K6 |
| One provenance display | "Confirmed by", "(✓ name)" and trust chips differ between screens | J14, H1 |
| Choosing the awarding institution | The academic form is free text matched to the directory; the guided form has a directory picker. One picker would be clearer | K11 |
| Externally performed checks | How a person sees a check a recruiter or employer ran elsewhere, clearly not institution-confirmed | D32, K2 |
| French and mobile | Remaining strings and layouts | K5 |
| Type of a self-entered qualification | No record type is captured, so a confirmed “Licence …” reads as registration. Decide where the type is asked | K16 |
| Publishing an institution record | The academic list shows Private or Shared but has no control to publish a record to public discovery | CORR-002 observation |

## Founder or Technical Lead questions to settle first

1. Is there one qualification list on My Passport, and which model survives?
2. May a person ask a recipient to rely on an external check, and how is it worded?
3. Should a person be able to invite an institution that is not yet on coVouched?

## Belongs elsewhere

Operator review: shared partnership records (K7) and the older misdirected seeded requests (K12). Engineering: K1–K5, K8, K11.

## Suggested next step

Technical Lead reconciles Academic closure, assigns or defers K10 and K16, then issues a bounded Personal experience assignment.
