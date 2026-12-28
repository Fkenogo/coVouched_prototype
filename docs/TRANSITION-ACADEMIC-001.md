# Academic Institution — transition brief (read-only preparation)

27 December 2026, COU-WS-EMP-001-CORR-001. **No Academic source was changed. This is not an implementation assignment.** Assessed by reading source on `feat/employer-workspace-alignment`; no Academic browser walkthrough was run. Paths are under `src/`.

**Programme position (27 December 2026, COU-WS-BUY-002):** Buyer/Procurement experience alignment comes first. Academic Institution implementation does not commence until that alignment is accepted and consolidated.

## Reusable today

| Capability | Where |
|---|---|
| Workspace entry, navigation (overview, organisation, partnerships, audit; tools: qualification verification, record issuance) | `domain/workspaceNav.ts` (`academic` mode) |
| Permissions `academic.review`, `academic.issue`, with members, invitations and suspension | `domain/permissions.ts`, `domain/orgSettings.ts`, `views/MemberDirectory.tsx` |
| Request queue (verify or reject, note required to reject), issuance, partnerships, audit | `views/InstitutionalEvaluationWorkspace.tsx` (`AcademicWorkspaceView`); `getAcademicWorkspaceProjection`, `reviewCredentialVerification`, `issueAcademicCredential` in `domain/institutional.ts` |
| Holder-shared certificate review, withdrawable by the holder, with method, outcome and scope | `requestCertificateReview`, `recordCertificateReview` in `domain/passportCreation.ts`; `components/CertificateReviewQueue.tsx` |
| Directory, claim, institution registration (simulated) | `views/OrganisationDirectoryView.tsx`, `public/PublicFlows.tsx` |
| Synthetic institution | Horizon Skills Institute, including a suspended membership for denial (`domain/institutionalFixtures.ts`) |
| Employer patterns worth copying | Action-oriented Overview, plain-language authority labels, contextual wording on shared screens, historical records under history |

## Decisions needed before an assignment

1. **One verification path or two.** Credential requests (`institutional.credentialRequests`) and certificate reviews (`passportDraft.certificateReviews`) are separate queues with different outcomes. Which does the institution see, and how are they labelled?
2. **Authority.** Employers need representative authority *and* delegated permission to confirm. Academic review and issuance need only the permission. Should academic confirmation also require established authority?
3. Whether an institution can answer without full onboarding, as employers now can.
4. Issued records default to private to the individual: confirm (open since EX-001 v0.3.0).
5. Correction, revocation and expiry of an issued qualification.
6. Whether academic verification stays free, and whether any institution usage is charged.
7. Scope of partnerships, and whether institutions get any discovery or recruitment function.

## Observed limits

- The issuance form picks from all non-operator demo personas and starts from a fixed date.
- Certificate review covers the single demo passport draft.
- Authority, identity and signature checks are simulated.

## Suggested next step

Technical Lead and Founder settle decisions 1 to 3, then issue a bounded Academic experience assignment from the `main` that results from merging PR #14.

## Reusable components from the four aligned institutional workspaces (27 December 2026)

Inventory only; no Academic product decision or implementation. Buyer alignment is accepted and consolidated through PR #15.

| Component | From | Where (`src/`) |
|---|---|---|
| Action-oriented Overview: figures, items awaiting attention, recent work, deadlines | Buyer, Employer, Bidder | `views/buyer/Buyer.tsx`, `views/employer/Employer.tsx`, `views/bidder/BidderHub.tsx` |
| Tool cards for quick actions | Bidder, Buyer | `views/bidder/ToolCards.tsx` |
| Page primitives, permission-aware actions and messages | All | `views/bidder/ui.tsx` |
| Navigation by workspace mode | All | `domain/workspaceNav.ts` |
| Members, invitations, permissions, organisation, usage and billing | All | `views/MemberDirectory.tsx`, `domain/permissions.ts`, `domain/orgSettings.ts` |
| Register with search, filters and provenance | Buyer | `SubmittedRegister` in `views/buyer/Buyer.tsx` |
| Requests and responses with outstanding state | Buyer, Employer | `BuyerEnquiries`; employer verification requests |
| Candidate evidence dossier and reports | Buyer, Bidder, Recruitment, Employer | `components/CandidateEvidenceDashboard.tsx`, `domain/teamReport.ts` |
| Requirements extraction and staged evaluation | All four | `domain/documentIntake.ts`, `views/TeamEvaluationWorkspace.tsx` |

Carry-forward H1 (provenance, proposed D28) applies to anything an institution shows or confirms about a Work Passport.

## Buyer consolidation update (COU-WS-BUY-002-CLOSE, 27 December 2026)

Returned for Technical Lead review. The consolidation precondition above is met once PR #15 is on `main`; an assignment should start from that `main`, not from PR #14 alone. Implementation is still not authorised. Read the capability table above with these additions.

**Current Academic capabilities:** workspace navigation; qualification verification queue; record issuance; partnerships; audit; members, invitations and permissions; holder-shared certificate review. (Source reading only; no Academic browser walkthrough has been run.)

**Shared Work Passport capabilities:** holder-controlled sharing and withdrawal of a certificate review; issued records private to the individual by default; candidate evidence dossier.

**Gaps for product experience discussion:** the seven decisions above, plus what an institution sees about provenance (D28) when it confirms or issues a record.

**Engineering limitations that should not trigger prototype refinement:** simulated authority, identity and signature checks; browser-local enforcement; recusal and consent enforcement (G12, G13); stored-text localisation; demo-only dates and personas in issuance; no CI.

## Update (COU-WS-ACA-001, 27 December 2026)

Academic alignment is implemented on `feat/academic-workspace-alignment`, awaiting Technical Lead reconciliation and Founder experience acceptance. It is not merged. Decisions 1 to 7 above are answered for the prototype in `DECISIONS-WS-ACA-001.md`; production and commercial questions remain open there. The sections above describe the position before this assignment.

## Update (COU-WS-ACA-001-CORR-001, 28 December 2026)

The Founder has decided that an institution confirms and reviews only its own awards (D31, proposed). This closes the question under "For decision" in `HOV-01-WS-ACA-001.md`, whether an institution may confirm an award it did not make. Current position: `CLOSE-READINESS-WS-ACA-001.md`; next workspace brief: `TRANSITION-PERSONAL-001.md`.

## Update (COU-WS-ACA-001-CORR-002, 28 December 2026)

K9 is closed: an accepted institution record keeps its type. Current position: `CLOSE-READINESS-WS-ACA-001.md`; open items: register section K.
