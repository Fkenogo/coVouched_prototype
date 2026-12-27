# Organisation / Employer — transition brief (read-only assessment)

27 December 2026. Prepared under COU-WS-REC-001-CLOSE. **No Employer source was changed; this is not an implementation assignment.**

**Start from:** `Fkenogo/coVouched_prototype` `main` = `49c80076b8f00ff0935ead43fdb48d3efb233ec8`.

Assessed by reading source. No browser walkthrough of the Organisation workspace was run for this brief. Paths are under `src/`.

## 1. Approved direction

- Lightweight employer verification, without mandatory full organisation onboarding.
- Scope: verification, applicant assessment, candidate discovery.
- Free participation and verification; advanced recruitment mainly monetised by usage.

Founder reference supplied with the assignment (two screens, not in the repository):

- An employer Overview for a fictional "Great Lakes Bank". Navigation: Overview, Verification requests, Recruitment, Discover, Saved Work Passports, Enquiries, Organisation, Workspace settings, Usage and billing. Figures: pending confirmations, confirmed records, active recruitment, applicants. Four tools: extract job requirements, extract Work Passports, match Work Passports, evaluate applicants. Then "Awaiting your attention" and "Continue recruitment".
- Two ways to start recruitment: **I already have applicants** (job description → import CVs or receive Work Passports → evaluate) and **I am looking for candidates** (job description → match → contact interested candidates). Both then shortlist, compare, review verification evidence, request more information, prepare a report and record the outcome.

"Great Lakes Bank" is not in the fixtures. `org-glpa` (Great Lakes Procurement Authority) is a different, procurement organisation.

## 2. What exists today: two disconnected Organisation experiences

`domain/workspaceNav.ts` picks one by whether the person holds a membership.

| | Legacy representative | Institutional member |
|---|---|---|
| Persona | Samuel Kato, `org-cedar` | Claudine (`hr`), `org-cedar` |
| Navigation | Overview; Profile and verification; Organisation directory; Verification requests; Record offers | Overview; HR evaluations, Private bid readiness, Reports; Profile and members, Partnerships, Directory; Workspace settings; Usage and billing |
| View | `views/OrganisationWorkspaceView.tsx` | `views/WorkspaceOverview.tsx`, `views/InstitutionalEvaluationWorkspace.tsx`, `views/OrganisationSettingsView.tsx` |
| Can verify | Yes | No (stated in the membership scope note) |
| Can recruit | No | Evaluation only |

The reference screen needs both in one navigation. That is the central piece of work.

A third variant, the bidder firm (`isBidderFirm`), is separate and must not change.

## 3. Verification and claiming

| Capability | Where | Notes |
|---|---|---|
| Individual asks a named person to confirm a record | `inviteVerifier`, `respondToVerificationInvitation` (`domain/transitions.ts`); `views/MyPassportView.tsx` (request), `views/RequestsView.tsx` (response) | Scoped fields, expiry, relationship. Addressed to a person, not an organisation |
| Organisation queue of records shared with it | `orgRespondToSharedRecord` (`transitions.ts`); `projectOrganisationWorkspace` (`domain/projections.ts`) | Confirm, decline, clarify, re-review. Fed by `sharedWithOrgIds`, set when a record matches an organisation or an offer is accepted |
| Organisation issues a record | `issueOrgRecordOffer`, `respondToOrgOffer` | Holder accepts |
| Authority to confirm | `domain/orgAuthority.ts` (`hasOrgVerificationAuthority`) | Needs an approved claim **and** an active representative entry; suspension removes it and marks past confirmations |
| Directory and claim | `submitOrgClaim`; `views/OrganisationDirectoryView.tsx`; operator decision in `domain/operatorExtended.ts` | Approval sets directory status only and grants **no** representative authority |
| Suggestions while typing | `components/OrganisationPicker.tsx`; `searchOrganisations`, `directoryStanding` (`domain/personalWorkspace.ts`) | Used in record, education, CV and client forms |
| Qualification checks | `components/CertificateReviewQueue.tsx` | Shown in Organisation and Academic modes |
| Institution registration | `public/PublicFlows.tsx` (`InstitutionRegisterPage`), route `register-institution` | Simulated; enters an existing demo persona |

## 4. Reuse for recruitment

| Need | Reuse | Change required |
|---|---|---|
| Overview and four tools | `views/bidder/BidderHub.tsx` (`Overview`), `views/bidder/Tools.tsx` (`WorkPassportTools`) | Employer wording and figures |
| Recruitment assignments | `views/bidder/AssignmentView.tsx`; `createIndependentAssignment` (`domain/bidder.ts`) | Own-organisation hiring; applicant wording |
| Requirements extraction | `domain/teamTor.ts`, `domain/documentIntake.ts`, `views/DocumentIntakePanel.tsx` | None expected; extraction is simulated |
| CV intake and claim | `domain/cvIntake.ts`; `saveCvDraft`, `sendClaimInvitation`, `claimWithAccount` (`bidder.ts`); `views/recruitment/TalentDatabase.tsx` for bulk import; `views/bidder/ClaimCvView.tsx` | Decide applicant-data ownership and retention |
| Matching and discovery | `domain/matching.ts` (`searchWorkPassports`); `views/bidder/Discovery.tsx`, `SavedPassports.tsx` | Open to employers |
| Evaluation and reports | `domain/teamEvaluation.ts`, `evaluation.ts`; `views/TeamEvaluationWorkspace.tsx`; `createBidderReport` | The HR evaluation entry already exists (CBC-HR-2026-03); decide whether it folds into Recruitment |
| Contact and responses | `sendCandidateRequest`, `recordResponse`, enquiry operations (`bidder.ts`, `transitions.ts`) | Employer wording |
| Members and delegation | `domain/permissions.ts`, `domain/orgSettings.ts`, `views/MemberDirectory.tsx`, `PermissionPicker.tsx` | Add verification permissions |
| Usage | `views/OrganisationSettingsView.tsx`, `part="billing"` | Fictional demo units only; nothing is metered |

**The gate:** talent tools open only when `runsTalentTools` (bidder firm or recruitment agency) is true (`domain/permissions.ts`, `isFirmMember` in `bidder.ts`, `hubOrgId` in `App.tsx`). Extending it to employers is the main switch, and many agency and bidder branches test these flags, so each needs checking. Agency-only behaviour (representation, clients, permission to present) should stay off for employers.

## 5. Permissions, personas, fixtures

- Claudine's `org-cedar` membership holds 22 permissions, including member management, assignments, discovery, evaluation and reports.
- `verify.records` and `issue.records` are in the catalogue but offered to no workspace type. Verification authority lives only on `representatives`.
- Personas: Claudine (member), Samuel Kato (representative), Aline and other individuals. Demo entry for `organisation` is `hr`.
- No applicant or application record type exists. Evaluations use nominees and shortlist entries; some seeded entries describe a non-passport applicant assessed on alternative CV evidence (`domain/evaluationFixtures.ts`), a path worth reusing.

## 6. Gaps against the approved direction

1. No lightweight verification path: confirming needs a claimed, approved organisation and a representative entry.
2. A newly approved claim gives nobody authority to verify, and no screen grants it to the claimant.
3. A verification request cannot be addressed to an organisation from the Requests flow; the organisation queue depends on record sharing.
4. Representative and member are separate identities with separate screens.
5. No single employer navigation, Overview, figures or "awaiting your attention".
6. Talent tools are closed to employers.
7. No applicant concept: receiving Work Passports for a vacancy, applicant consent, and tracking applicants per vacancy are absent.
8. No two-path recruitment start and no recorded recruitment outcome for an employer.
9. No free-versus-metered boundary.

## 7. Decisions needed before the implementation assignment

1. What proves a lightweight verifier's authority (for example a work email domain), and what label does such a confirmation carry compared with a claimed organisation's?
2. Does the representative model merge into membership permissions, or stay separate under one screen? (Register section C, `verify.records`.)
3. Do applicants need an account or Work Passport, or can the employer assess private CV drafts throughout?
4. Which actions are metered?
5. Is the persona a new "Great Lakes Bank" fixture, or Cedar Bridge extended?
6. D14, as proposed in `Fkenogo/coVouched` PR #9, would read as excluding employer applicant assessment. Resolve before building on D24.

## 8. Preserve

Buyer/Procurement, Bidder and Recruitment Agency accepted experiences; the verification model (scoped fields, no automatic verification, authority checked at response time, private evidence); holder ownership of Work Passports.
