# HOV-01: COU-WS-PER-001-OPP-CORR-001 Integrated Opportunity Experience

Experience prototype with synthetic data. Not production. **Founder accepted the structured opportunity experience on 29 December 2026 for prototype closure and to proceed with Operator Console alignment; PR #17 remains open and unmerged.** Next owner: Technical Lead (COU-OP-ALIGN-001 assessment), then separate merge authorisation if sought. See [CLOSE-WS-PER-001-OPP.md](CLOSE-WS-PER-001-OPP.md).

## Status

| Stage | State |
|---|---|
| Implemented | Yes |
| Tested | Yes, see "Test evidence" (historical results on accepted candidate; not re-executed for closure) |
| Independently reviewed (R2) | Yes, bound to `09ddcbbc0cbb421d4c359a87df96a48ade85ac07`; no blocking findings; follow-up re-check of fixes clean |
| Founder accepted | **Yes — scoped to the structured opportunity experience on `09ddcbb`, 29 December 2026; not blanket approval of all proposed decisions, whole prototype or production readiness** |
| Merged | **No** (PR #17 open; separate merge authorisation required) |
| Deployed | **No** |

## Receipts and SHAs

START-01 and PRG-01 receipts: [START-01-WS-PER-001-OPP.md](START-01-WS-PER-001-OPP.md). Verdict: proceed with the recorded limitations (no repository `AGENTS.md`; MILEDGE-ECCL-005 adoption-candidate guidance only; no approved rate document; no invented decisions).

| Item | SHA |
|---|---|
| `main` | `e17df54a6c4813168260e2021875ef6c4b49d908` (unchanged) |
| Starting head of PR #17 | `dcd23f5b6a0cea5f5ec61a7b27ff9fdfaa458e57` |
| Previously reviewed source | `33e15132b11dc6b470dfb5619dc73de42d01b709` |
| Final source for this correction | `09ddcbbc0cbb421d4c359a87df96a48ade85ac07` |

Later commits add only documentation, this closure record and screenshots.

## Founder acceptance and closure

Founder, 29 December 2026: “I have previewed the implementation and can confirm that the opportunity form has been improved and can close and proceed.” Recorded against accepted functional candidate `09ddcbbc0cbb421d4c359a87df96a48ade85ac07` and evidence head `f9abc01d80022975994b82aa8a472e9ba8ac9dc7` in [CLOSE-WS-PER-001-OPP.md](CLOSE-WS-PER-001-OPP.md). The acceptance is scoped to the structured opportunity experience; it does not accept all proposed decisions, the whole prototype, merge or production readiness. D46–D70 are reconciled individually in [DECISIONS-WS-PER-001-OPP.md](DECISIONS-WS-PER-001-OPP.md); D59–D63, omitted from the register by the earlier docs-only rewrite, were restored from `dcd23f5` without functional change.

## Field-alignment inventory

The structured form and synthetic matching are aligned to what the public Work Passport actually stores. An unsupported attribute is never treated as matched.

| Requirement input | Stored / inferred / unsupported | Truthful matching behaviour |
|---|---|---|
| Minimum years of experience | Stored record dates projected to unique months; year-only dates are a lower bound | Meets from public months; a shortfall stays not established because private or undated records may exist |
| Role, sector, contribution role, engagement type | Stored in public record versions / public profile | Matches shown public value; absent public data is not established |
| Project or assignment experience | Found by text over public records; no dedicated project entity is stored | Matches a public record mention; otherwise not established |
| Qualification level | **Inferred** from the public award title; the Passport stores no level field | Explicit reason says inferred from the title; achievements below the level are reported as not established, not certainty |
| Field of study / professional certification | Public qualification/credential title, field or category | Matches shown public wording; absent data is not established |
| Skill | Stored public skills projection | Matches shown public skill; absent data is not established |
| Language and required proficiency | Stored language name and proficiency only | No inference; missing name or missing required-level proficiency is not established; lower stored proficiency is not met |
| Supporting evidence / documents | **Unsupported for public matching**: private documents are excluded from the public projection | Always unavailable due to visibility in public matching; never claimed as met |
| Verification requirement | Record-level public evidence only: confirmed record, confirmed qualification, or valid institution-issued credential | No blanket trust score; absent public evidence is not established |
| Availability, engagement preferences and available-from date | Availability and per-record engagement type are stored where public; **available-from date is not stored** | Availability mismatch is not met with a reason; available-from is always not established |
| Restricted personal eligibility (age/gender) | **Unsupported and disallowed** | Group locked; extraction ignores and reports; validation refuses persistence and matching |
| Other / ambiguous free text | **Unsupported** until the publisher confirms a structured field and need level | Kept unconfirmed, never matched; publication blocked until confirmed or removed |

## Reuse, extension and new components

| | What |
|---|---|
| Reused | Public Work Passport projection and published-credential projection; enquiry and invitation channel; agency representation, client records and targeted offers; recruitment assignments, team requirements and rubric approval; candidate shares, presentation permissions and client reports; institutional permissions and audit; shared UI primitives (`Field`, `Badge`, `useRun`, `MESSAGES`); Personal/Employer/Agency/Workspace navigation |
| Extended | `Requirement` / `Posting` / `OpportunityState` with structured groups, need levels, unconfirmed suggestions, versions and frozen handovers; `opportunities.ts` validation, matching, extraction, recommendation and activation; `opportunitySeed.ts` with realistic multi-group `post-bank-mel`; `agencyTypes.ts` / `agency.ts` with recipient/opportunity consent context; `requestItems.ts`; `PostingForm.tsx` shared 4-section structured editor; `shared.tsx` grouped Requirements and 4 match statuses; `PersonalOpportunities.tsx`; `PublisherOpportunities.tsx` handover preview/review/version UI; `RecruitmentAgenciesView.tsx` and `AgencyStages.tsx` D49 context; `AppShell.tsx` mobile nav fit; `bidder/ui.tsx` messages; `persistence.ts` data revision `ws-per-001-opp-corr-001` |
| New | `src/domain/opportunityRequirements.ts` (groups, vocabularies, matching rules and readable EN/FR explanations); `src/domain/__tests__/opportunitiesStructured.test.ts`; `scripts/verify-opportunities-structured.mjs` |

## What was built

- **Shared structured requirement model (Employer and Recruitment Agency):** one four-section form — 1 Opportunity details, 2 Candidate requirements, 3 Requirements review, 4 Distribution/publication. Ordinary groups: professional experience, projects/assignments, education/qualifications, skills/languages, supporting evidence/documents, verification requirements, availability/engagement preferences; restricted personal eligibility is locked and inactive. Empty groups have empty states; groups are collapsible.
- **Need levels and inputs:** every ordinary requirement has Not specified / Mandatory / Desirable; Not specified never affects display/matching/review/handover. Inputs are structured: searchable selection (skills/roles/sectors/fields/projects with datalists), multi-select skills, numeric years, dates, language proficiency, qualification levels, repeatable rows, evidence and verification selectors. Other/ambiguous free text is marked for review only and blocked from publication until confirmed or removed.
- **Synthetic JD extraction:** upload/paste populates structured groups (no real AI, nothing sent anywhere). Restricted age/gender lines are ignored and listed separately. Ambiguous lines become unconfirmed suggestions with Not specified need. The review step summarises details, mandatory, desirable, verification, evidence and distribution/recipient, with amend links. Draft can save; publish requires every suggestion confirmed or removed.
- **Review/publication lifecycle:** draft, save, publish, edit and close are preserved; publication and structured creation stay free. Agency distribution shows the hiring client or confidential descriptor; the structured disclosure controls are primary and the name check is explicitly proportionate, not a guarantee.
- **Personal opportunities:** recommendations and detail use the same structured groups and four matching statuses — met, not met, not established, unavailable due to visibility — with plain-language explanations, no score, no ranking, no automatic hiring. Only eligible public Work Passports are matched; private passports can browse and apply but never produce automatic matches. Not specified rows are absent from the public view.
- **Applications and shortlisting:** explicit consent to share chosen items with Public/Private labels; application is received by the publisher, never the client; manual shortlisting stays free and aggregate potential matches contain counts only.
- **Evaluation handover:** preview is side-effect-free and shows posting/requirement versions, publisher, client/recipient context, applicants and grouped structured requirements. Activation is disabled until explicit review approval, then freezes an immutable handover (requirements copy, versions, publisher, client context, applicant provenance, consent and rubric version). Later edits bump versions; an older assignment is refused after requirement changes and a new assignment handover is the explicit route (both domain and UI now pass `createNew`).
- **D49 sharing consent:** a confidential client's name stays masked from applicants and in permission requests; applying never grants presentation consent; the specific permission names the recipient (or confidential descriptor), publisher, opportunity/assignment and scope; granting/withdrawing controls client report content. A disclosed client's recipient is named specifically.
- **Mobile:** Personal bottom navigation labels are single-line and measured to fit without truncation at 390 px EN/FR (also 360 px); accessible names are unchanged.
- **French:** new groups, review labels, need levels, extraction warnings, matching statuses/explanations, permission scope and handover labels have EN/FR translations and are exercised by the focused browser journeys.

## Unsupported attributes and dependencies

- Unsupported by the current Work Passport public projection: supporting evidence/documents, available-from dates, restricted age/gender (also disallowed), and arbitrary free-text criteria until structured. Qualification level is inferred from award titles; language proficiency is only compared where stored; projects are text-matched over records; no dedicated project entity exists.
- Dependencies: synthetic extraction runs locally in the browser; no document upload leaves the browser and no model is called. Commercial services remain labelled with reference values only; no payment, rate card or unit deduction exists.
- Existing earlier-review limits remain recorded in [DECISIONS-WS-PER-001-OPP.md](DECISIONS-WS-PER-001-OPP.md), including whole-name-only client-text detection and assignment-share scope limits.

## Walkthroughs

Start from a reset demo; switch persona with the demo tools. Synthetic data only.

**Employer (Patrick, `bank-admin`)**
1. Overview → Opportunities → Create. Use the shared structured form or "Use a synthetic sample" + "Read requirements"; review, remove/confirm the ambiguous suggestion, amend need levels, inspect the review summary and amend links.
2. Save a draft (free), publish (free), open the detail; see grouped requirements including Not specified marked unused; edit adds a version.
3. Shortlist an applicant (free), inspect the evaluation handover preview, tick explicit approval, activate the simulated chargeable service; open the assignment and see provenance.
4. Edit requirements after handover: the old handover stays frozen; the existing assignment is refused and a new assignment handover is required.

**Recruitment Agency (Sarah, `agency-admin`; Daniel, limited member)**
1. Opportunities (after Talent database) → New opportunity. Same 4-section structured form; add a client, choose confidential, see the masked recipient summary and disclosure-control copy.
2. Publish for a confidential client; applicant cannot see the client name or own application as presentation consent.
3. Open the confidential posting's applicant, shortlist, preview/approve handover, open the assignment → Recommended candidates; request specific presentation permission naming the confidential descriptor and opportunity.
4. Client report cannot include the candidate before consent; after consent it can be shared; after withdrawal contents are withheld. A disclosed client permission names the recipient.
5. Daniel can view but cannot publish/close/authorise the chargeable service.

**Personal (Aline, Kevin, Mariam)**
1. For You and Opportunities → Recommended shows structured reasons; open `post-bank-mel` or a newly published multi-group opportunity to see grouped statuses (met, not met, not established, unavailable due to visibility) and explanations, with no Not specified row and no scores/rankings.
2. Kevin sees a differing availability as not met with a reason; Mariam's private passport gets no automatic recommendation but can browse.
3. Apply: review recipient, Public/Private evidence, tick explicit consent; apply; withdraw; opt out of recommendations while keeping applications/invitations.
4. Requests shows the specific presentation permission context; grant/withdraw it.

Screenshots: [screenshots/ws-per-001-opp/](screenshots/ws-per-001-opp/). The focused set is `A*-structured*`, `B-agency-structured-detail`, `C-extracted-published`, `D-french-structured-review`, `E1-realistic-review`…`E5-private-excluded`, `F1-applied`, `F2-shortlist-free`, `G1-handover-review`, `G2-handover-assignment`, `H1-first-handover`…`H3-new-assignment`, `I1-confidential-apply`…`I4-client-report-shared`, `J-disclosed-permission`, `K-institution-issued`, `L-390/360-en/fr-nav`, `N-french-handover`, `O-withdrawn-opt-out`; the existing A–S journey screenshots were also refreshed.

## Test evidence (on the final source)

| Check | Result |
|---|---|
| Typecheck | clean (`npx tsc --noEmit`) |
| Domain tests | **583 passed, 0 failed** |
| Build | succeeded (`npm run build`; PWA generated) |
| Focused structured opportunity journeys A–O | **185 passed, 0 failed**, no console/page errors |
| Existing opportunity journey suite | **69 passed, 0 failed** |
| Personal regression | **100 passed, 0 failed** |
| Employer regression | **97 passed, 0 failed** |
| Recruitment regression | **76 passed, 0 failed** |
| Recruitment corrections regression | **47 passed, 0 failed** |
| Bidder regression | **91 passed, 0 failed** |
| Bidder corrections regression | **57 passed, 0 failed** |
| Buyer regression | **76 passed, 0 failed** |
| Academic/institutional regression | **68 passed, 0 failed** |

Browser runs use the installed Chrome against the rebuilt preview, with fresh browser profiles per focused journey. No CI exists in this repository and none was configured. The earlier intermittent recruitment-corrections check ("report prepared without any other permission") remains a known test-reliability limit if observed.

## Independent review (R2)

R2 was performed by a separate non-implementer agent, read-only, against the exact final source `09ddcbbc0cbb421d4c359a87df96a48ade85ac07`. It did not run the browser suites, inspect screenshots or check French; those remain implementer evidence.

First pass: **no blocking findings** across shared structured form/groups/need levels, synthetic extraction gate, matching privacy/statuses/explanations, handover freeze and version guard, D49 specific consent, commercial boundaries, mobile nav and thread regressions. It raised six non-blocking items, all addressed in the final source: (1) legacy restricted eligibility rows are listed in the review alert with a `remove-restricted` control; (2) the restricted-line extraction regex was narrowed so legitimate "Gender equality reporting" / "Experience with female entrepreneurs" lines are not ignored, with tests; (3) an unknown legacy qualification level returns not established with an explanation instead of matching any award, with a test; (4) legacy language proficiency display is normalised before EN/FR lookup; (5) the confidential presentation descriptor is localised in Requests and For You through a `confidentialWho` flag, with a test that no client name appears; (6) the handover approval checkbox resets after a successful activation.

A read-only follow-up R2 re-check of those six changes plus the `ws-per-001-opp-corr-001` persistence bump recorded **no blocking findings or concerns**. R2 limits: it did not run the browser suites, inspect screenshots or validate French; those remain the implementer evidence below.

## PR #17 review threads

All five named threads were still open on GitHub when this correction started. Dispositions after final verification: all five were replied to individually with current-source evidence, covered by targeted tests/browser evidence, and resolved on GitHub (final source `09ddcbb`).

| Thread | File / subject | Disposition |
|---|---|---|
| `PRRT_kwDOWZsMKc7JkGKi` (outdated) | `src/domain/projections.ts`: published credentials in discovery | Fixed; reply posted and thread resolved on GitHub |
| `PRRT_kwDOWZsMKc7JkGKl` | `src/domain/requestItems.ts`: pending confirmations for lightweight representatives | Fixed; reply posted and thread resolved on GitHub |
| `PRRT_kwDOWZsMKc7JkGKo` | `src/domain/qualificationList.ts`: unfinished guided qualification copy/status | Fixed; reply posted and thread resolved on GitHub |
| `PRRT_kwDOWZsMKc7JkGKq` | `src/views/PublicPassportView.tsx`: institution-issued standing | Fixed; reply posted and thread resolved on GitHub |
| `PRRT_kwDOWZsMKc7JkGKv` (P1) | `src/domain/passportCreation.ts`: request id collisions | Fixed; reply posted and thread resolved on GitHub |

## Preview and build identity

`http://127.0.0.1:4240` serves a local production build of the final source with data revision `ws-per-001-opp-corr-001` (build asset `dist/assets/index-CEGeZkst.js`). It runs only while this machine and session keep it running. Restart with:

```bash
npm run build && npx vite preview --host 127.0.0.1 --port 4240 --strictPort
```

## Commercial and privacy decisions

Decisions D46–D70: [DECISIONS-WS-PER-001-OPP.md](DECISIONS-WS-PER-001-OPP.md). The D49 sharing-consent boundary is authorised by the correction instruction; the Founder accepted the structured opportunity experience as prototype scope on 29 December 2026, while the remaining decisions, commercial authority and production privacy enforcement are reconciled individually in the register. Creation, publication, automatic matching counts, recommendations, invitations, applications, review, manual shortlisting and ordinary verification remain free; structured creation is not unit-gated. Evaluation activation is labelled chargeable with no deduction/payment and no rate document found; reference values are shown only.

## Engineering carry-forward

| Item | Next owner |
|---|---|
| Founder acceptance of structured requirements, extraction review, Personal statuses and handover | Closed 29 December 2026 on `09ddcbb` (scoped experience acceptance); D46–D70 reconciliation in [CLOSE-WS-PER-001-OPP.md](CLOSE-WS-PER-001-OPP.md) |
| French-language review of new labels and reasons | Named French-language reviewer (still outstanding) |
| Remaining small-screen label fit at 320–360 px (390 px requirement met) | Technical Lead follow-up, then Coding Agent |
| Private profile consent and discoverability | Technical Lead, then Founder |
| Deletion of personalisation and viewing history | Technical Lead |
| Photograph storage and lifecycle | Engineering, production design |
| Academic enrolment confirmation as distinct from awarded qualifications | Technical Lead |
| Test reliability (intermittent recruitment-corrections check, no CI) | Engineering |
| Server enforcement of identity, permissions, sharing and consent records | Engineering, production design |
| Earlier review limits in DECISIONS (assignment share scope, name-check limits, renamed client old name) | Technical Lead |
| Production requirements listed in DECISIONS | Technical Lead |
| Operator integration: [OPERATOR-BRIEF-WS-PER-001-OPP.md](OPERATOR-BRIEF-WS-PER-001-OPP.md) | Operator Console assignment owner |

## Confirmation

No merge, no deployment, no production service, no production migrations or matching infrastructure, no real document processing/AI, no new evaluation engine, no billing/payment, and no change to another assignment's branch or to the main coVouched product repository. The accepted acceptance/closure work is documentation-only in `.claude/worktrees/per-001` on `feat/personal-workspace-alignment`; the root checkout was not touched. The structured opportunity experience is closed for prototype refinement and accepted on `09ddcbb`; PR #17 remains open, unmerged and undeployed. The follow-on COU-OP-ALIGN-001 assessment is documentation-only and does not authorise Operator Console implementation.
