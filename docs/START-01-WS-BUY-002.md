# START-01 — COU-WS-BUY-002 Buyer workspace experience alignment

27 December 2026.

**Timing, stated plainly:** the starting SHA was verified and the branch created before any edit, and the existing components were surveyed before implementation. This written receipt, with the reuse inventory, was completed after implementation, not before it.

## Receipt

| Item | Value |
|---|---|
| Repository | `Fkenogo/coVouched_prototype` |
| Base | `main` |
| Branch | `feat/buyer-workspace-experience-alignment` |
| Starting SHA | `eb5ae576695e773738a7fdc380f33d7e79d003bf` (verified remote `main`, the authorised merge of PR #14) |
| Baseline check | Type check clean, domain tests 454/454, build succeeded |

## Authority

- Founder-approved Buyer alignment direction, 27 December 2026 (assignment COU-WS-BUY-002).
- COU-WS-ACCESS-001 and the Buyer acceptance it records: `HOV-01-EV-001-Team-Evaluation.md`, "Workspace permission management and delegation" and "Workspace status register" (accepted source `57bd0df`; CORR-001 `47059c8`).
- COU-WS-BID-001 (`COMPLETION-WS-BID-001.md`), COU-WS-REC-001 (`CLOSE-WS-REC-001.md`), COU-WS-EMP-001 (`ACCEPT-WS-EMP-001.md`, `CLOSE-WS-EMP-001.md`).
- coVouched-EV-001 Work Passport Evaluation Engine (`HOV-01-EV-001-Team-Evaluation.md`).
- MILEDGE-ECCL-005 Portfolio Engineering Continuity Contract, `miledge-ventures-knowledge/00-governance/` (its header still reads "adoption candidate").
- Miledge Technical Lead Operating Alignment, 19 December 2026 (`Fkenogo/Miledge-Founder-Office-CoS`, `docs/technical-lead/`).
- coVouched-MP-001 v0.5 and coVouched-DR-001 are cited as recorded in the ACCESS-001 receipt. The product repository was not changed.

## Programme position

Organisation/Employer (closed) → **Buyer/Procurement experience alignment (this assignment)** → Academic Institution (not commenced; starts only after Buyer alignment is accepted and consolidated).

## Shared component inventory

| Capability | Existing component | Buyer use |
|---|---|---|
| Requirements extraction from a TOR | `documentIntake`, team evaluation create and requirements steps | Reused unchanged |
| CV reading and extraction | `extractTextFromBytes`, `parseCv`, sample CVs (Bidder) | Reused for externally received submissions |
| Private CV records | Bidder `CvDraft`, `firmView` / `stripFirmView` | Reused; records stay inside the institution that holds them |
| Submission snapshot | `captureInstitutionalSnapshot`, `BidSubmission` | Reused; external submissions marked `channel: 'external'` |
| Evidence review, assessment, matrix, reports, approval | `TeamEvaluationWorkspace` | Reused; procurement sees eight named stages |
| Clarifications and evidence requests | `requestClarification`, `requestCandidateEvidence` | Reused; a nomination link and officer-recorded external responses added |
| Overview tool cards | Bidder `WorkPassportTools` | Card presentation extracted to `ToolCards`, used by both |
| Page primitives | `views/bidder/ui.tsx` | Reused |
| Members, permissions, organisation, usage and billing | `OrganisationSettingsView`, `MemberDirectory` | Reused unchanged |

## New Buyer-specific interface (`views/buyer/Buyer.tsx`)

| Component | Purpose |
|---|---|
| `BuyerOverview` | Operational procurement dashboard and quick actions |
| `SubmittedRegister` | Records submitted through procurement exercises, with provenance and filters |
| `BuyerEnquiries` | Requests to bidding organisations and their answers |
| `SubmissionsPanel` | The two submission routes within one evaluation |
| `CompareSubmissions` | Side-by-side figures, in order received, without ranking |

`domain/buyer.ts` holds the matching reads and three commands (open or close submissions, record an external submission, record an external response). There is no new evaluation engine.
