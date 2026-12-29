# COU-OP-ALIGN-002 — Founder Review Walkthrough

Status: **experience decision package for Founder walkthrough; nothing here is approved implementation.** Documentation and non-functional design only. Prepared from the published [COU-OP-ALIGN-001 HOV-01](HOV-01-COU-OP-ALIGN-001.md), [assessment](ASSESSMENT-COU-OP-ALIGN-001.md), [capability matrix](CAPABILITY-MATRIX-COU-OP-ALIGN-001.md), [experience proposal](OPERATOR-EXPERIENCE-COU-OP-ALIGN-001.md) and [opportunity closure](CLOSE-WS-PER-001-OPP.md), without repeating the Klockit/PEWA/Miledge research. Starting package head `6ad2432127e6b19c78c686677983337bd38eef5b`; branch `docs/cou-op-align-002`.

## 1. What the Founder is being asked to review

This package turns the COU-OP-ALIGN-001 assessment into concrete choices for the first Operator Console prototype:

1. **Navigation direction** — nine areas (Alternative A) or seven consolidated areas with a unified Directory (Alternative B, recommended).
2. **How operator experiences look** — synthetic Organisation/Partner/Individual 360 concepts and eight core operational journeys, with privacy/read-only/denial behaviour shown.
3. **First prototype slice** — a narrow shell + Overview/Needs Attention + Organisation directory + Organisation 360 slice, with the rest deferred and existing controls/customer workspaces preserved.
4. **Kigali classification/suspension defect** — whether to correct it as a small prerequisite before the slice (recommended) or include it as a bounded domain task inside the slice.

**Already settled and not reopened by this package:** Founder acceptance and prototype closure of the structured opportunity experience (`09ddcbb`); opportunity decision reconciliation and D49 consent boundary; Miledge Model B direction (no central identity runtime, no provider selection); no shared Operator Console/service; free-core/commercial boundary with no approved rates/billing/payment; no ordinary operator access to private Work Passports/records/evidence, confidential applications/client identities, evaluation bids/scores/notes/reports or restricted personal eligibility attributes; no functional Operator implementation authorised yet.

## 2. Programme and architecture reconciliation

### 2.1 Programme Controller

| Field | Record |
|---|---|
| Reviewer identity | Programme Controller role — **not assigned/reached in this session**; no individual reviewer named |
| Exact document revision submitted | Package `docs/cou-op-align-002` from starting head `6ad2432127e6b19c78c686677983337bd38eef5b`; content commit `3b2a5bfedc3912e1bf93d16ca5e559352c585c23` (A), HOV/review metadata follow-up on PR #19; final head on PR |
| Findings | **Pending — none received** (no approval or findings invented) |
| Disposition | **Pending Programme Controller review** |

Programme position supplied for that review (Coding Agent reconciliation, not controller approval):

| Item | Observed position |
|---|---|
| Opportunity experience | Founder accepted/closed for prototype refinement on `09ddcbb`; PR #17 remains open/unmerged at `f563d10a91dfa16a1caaf419bbaec1f4c4f052b8`; merge of PR #17 still requires separate authorisation; PR #17 merge conditions explicit in closure record |
| PR #18 documentation dependency | COU-OP-ALIGN-001 assessment package open on `docs/cou-op-align-001` head `6ad2432`, base `feat/personal-workspace-alignment`; this package is stacked docs-only on PR #18 branch; no change to PR #17/#18 bases or functional content/review status |
| Operator Console alignment stage | Experience decision package for Founder review; no functional Operator implementation, provider, shared service or production work authorised |
| Pending workspace acceptance/engineering adoption dependencies | Existing workspace prototypes and opportunity closure carry forward named French review, production identity/auth/server enforcement/audit, consent/retention/moderation, commercial/pricing/billing decisions, evaluation-rubric confidentiality and engineering acceptance gates; Operator implementation must preserve these and not reopen accepted customer flows |
| Appropriate first prototype milestone | Recommended narrow Phase 1 slice: shell/navigation + Overview with actionable Needs Attention + Organisation directory + read-only Organisation 360; see [COU-OP-ALIGN-002-PHASE1-BRIEF.md](COU-OP-ALIGN-002-PHASE1-BRIEF.md) |

**Programme questions for the Controller:** confirm PR #17 closure vs integration state is correctly separated from this docs-only follow-up; confirm PR #18 → #19 stacked documentation dependency is acceptable; confirm Phase 1 milestone is the right next gate and no other active assignment overlaps; confirm carry-forward acceptance dependencies are not bypassed; record any closure/dependency finding.

### 2.2 Architecture & Decision Controller

| Field | Record |
|---|---|
| Reviewer identity | Architecture & Decision Controller role — **not assigned/reached in this session**; no individual reviewer named |
| Exact document revision submitted | Same package revision as above (`docs/cou-op-align-002`, starting `6ad2432`, content commit `3b2a5bf…`, HOV/PR #19) |
| Findings | **Pending — none received** (no approval or findings invented) |
| Disposition | **Pending Architecture & Decision Controller review** |

Architecture/decision boundaries supplied for that review (not controller approval):

| Topic | Boundary to verify |
|---|---|
| Identity boundaries / Model B | Founder-confirmed Model B direction (reusable standards/components, no central identity runtime); no provider selection (WorkOS candidate, Keycloak alternative, Ory deferred); bounded VIUWA-only WorkOS qualification D-06 does not authorise coVouched provider/auth; MOA-001 v0.3 effective conditional separation pattern, v0.4 draft not effective; no provider/auth implementation in Phase 1 |
| Organisation vs partner identity | Canonical organisation identity/type separate from partner relationship/data onboarding relationship; current Kigali bidder `isPartnerWorkspace:true` misclassification and ineffective partner suspension recorded; prerequisite correction recommended; Phase 1 design preserves the distinction |
| Operator permissions / delegated authority | Existing 3 roles/25 permissions/13 areas preserved; role-aware visibility/read-only/denied states; no permission expansion/delegation redesign/C3 workflow in Phase 1; no self-elevation/last-admin violation; future server-enforced RBAC/audit deferred |
| Data visibility / confidentiality | Business-support-first + minimum necessary; private Work Passport/records/evidence, confidential client identities/applications, evaluation content/rankings, restricted attributes excluded from ordinary operator screens; explicit privacy-safe projection/DTO layer even in synthetic Phase 1; no exceptional access approved |
| Sensitive actions / separation of duties | Existing actions remain permission-gated with confirmation/reason where present; Phase 1 Org 360 read-first, existing controls preserved in Existing tools; no new sensitive actions, no self-approval/C3 claims; commercial SoD deferred; Kigali prerequisite needs domain tests/R2 |
| Shared-capability referrals | No shared identity/audit/monitoring/support/notification service or shared Operator Console authorised; Miledge Model B/MV-203 reference-only/MOA pattern; any shared capability referred to Miledge Technical Lead/Founder via MPA/MPI; no cross-project migration/provider/spend in Phase 1 |
| Commercial and production deferrals | No approved prices/rates/units/billing/payments/commercial model; Commercial workspace deferred; no real auth/server/DB/RLS/immutable audit/telemetry/notifications in Phase 1; synthetic browser-local prototype only; no production security claims; French named review before production |

**Architecture questions for the Controller:** confirm identity boundary/Model B compliance and no unintended provider/shared-service implication; confirm organisation-vs-partner identity model and prerequisite Kigali correction classification; confirm no new permission/delegation/commercial scope is implied by the proposed shell/360 concepts; confirm Phase 1 privacy projection and deferred production dependencies are acceptable; record any security/architecture/privacy finding.

### 2.3 Controller review status

Both controller reviews are **pending**. No controller finding or disposition exists at publication time. The package remains at the **Technical Lead design review gate**; Technical Lead coordinates controller reviews and the Founder walkthrough. No approval is implied by the Coding Agent's reconciliation notes.

## 3. Navigation alternatives — summary and recommendation

Full comparison: [COU-OP-ALIGN-002-NAVIGATION-OPTIONS.md](COU-OP-ALIGN-002-NAVIGATION-OPTIONS.md).

| | Alternative A — Nine areas (currently proposed) | Alternative B — Seven areas + unified Directory (recommended) |
|---|---|---|
| Primary areas | Overview; Organisations; Partners; Accounts; Trust & Safety; Opportunities & Evaluations; Commercial; Operations; Administration | Overview; Directory (Organisations / Partners / Individuals segmented); Trust & Safety; Services (Opportunities / Evaluations); Commercial; Operations; Administration |
| Desktop | 9-item sidebar + tab row; 360 within area | 7-item sidebar + global search + contextual tab row; 360 from Directory |
| Mobile | Drawer of 9 + horizontal tab strip | Drawer of 7 + Directory segmented scope + horizontal 360 tabs; shorter menu |
| Find person/org | Separate Organisations/Partners/Accounts destinations; higher duplicate/misclassification risk | One Directory search with type + relationship badges; one entity record; partner relationship explicit, not separate identity |
| Attention | Overview Today + per-area; cross-area dedupe needed | Overview Today + single-record attention rail; stronger dedupe |
| Related records | Cross-area links | Contextual Related panel + validated deep links; org ↔ partner relationship section |
| Role-aware | Permission-filtered areas/tabs/actions | Same, plus permission-filtered Directory segments/fields |
| Complexity | Medium; lower upfront search work, higher maintenance/ambiguity | Medium-high upfront (Directory/search/relationship model), lower long-term duplication |
| Recommendation | Viable fallback | **Recommended**: search-first, fewer primary choices, clearer organisation type vs partner relationship, fits Phase 1; not frozen — Founder choice requested |

## 4. Contextual 360 experiences — summary

Full designs: [COU-OP-ALIGN-002-360-EXPERIENCES.md](COU-OP-ALIGN-002-360-EXPERIENCES.md). All are synthetic static concepts, not implemented screens.

| Experience | Synthetic example | Design focus / restricted by default |
|---|---|---|
| Organisation 360 — Employer | Great Lakes Bank (`org-glbank`): approved employer, 3 active members, 2 published/1 draft/1 closed opportunity, 1 received application, no partner relationship | Summary, profile/provenance, people/access summaries, opportunity/application aggregates, future commercial placeholder, history/notes; no applicant records, private contacts, evidence/evaluation content |
| Organisation 360 — Academic institution | Horizon Skills Institute (`org-horizon`): approved academic, 4 active + 1 suspended members, 3 active + 1 suspended representatives, no operator partner relationship | Academic authority/representative status, aggregate credential/verification/dispute counts, no holder/student names/documents/evidence; operator cannot edit credential standing |
| Organisation 360 — Procurement or bidder | Kigali Engineering Advisory (`org-kigali-advisory`, bidder; current fixture defect `isPartnerWorkspace:true`) and GLPA (`org-glpa`, procurement variant) | Canonical type + separate partner relationship; Kigali shows **Bidder · relationship none** (target), not Partner; no bid strategies/docs/nominees/scores/notes; no ineffective partner suspension; GLPA evaluation metadata only if permitted |
| Partner 360 — Recruitment/data onboarding partner | Northfield Talent Partners (`org-northfield`): recruitment agency + active partner relationship, 2 members, 2 published opportunities, 1 partner batch, 4 drafts aggregate | Identity/type link to Organisation 360 + relationship/operational access; datasets/onboarding aggregate readiness/errors; usage/outcomes with denominators; no candidate drafts/tokens/report contents; suspend/restore existing permission gated |
| Individual Account 360 — limited support/admin | Aline Ndayizeye (`aline`): active individual, public Passport active/public, public summary only (3 public records, 1 credential, 4 skills) | Account status/suspension/restore with reason/confirmation (Admin), support/onboarding cases, public visibility summary, aggregate participation; never private Passport/records/evidence/contacts/consent; Support read-only for suspension, Commercial denied |

**Kigali defect accounting:** the designs explicitly separate organisation type from partner relationship and expose the current Kigali misclassification/ineffective suspension as a design and data-model issue requiring a small prerequisite functional correction (see §6), not a cosmetic label change.

## 5. Core operational journeys — annotated static wireframes

All journeys are **concept designs using synthetic data**, not implemented routes. They assume the recommended Alternative B navigation and shared 360 frame; each shows permission/confirmation/read-only/denial/privacy boundaries. No private Work Passport evidence, confidential applications or restricted evaluation information appears in ordinary operator screens.

### J1 — Platform Overview → Needs Attention → Organisation 360

```
Overview / Today (Support/Admin)                  Needs Attention → Organisation 360
+------------------------------------+            +-----------------------------------------------+
| Action required (1)                |  click →   | Great Lakes Bank · Employer · Approved        |
|  ! 1 draft opportunity unpublished |            | Summary | Profile | People | Activity | ...  |
| Warning (2)                        |            | Activity tab opens at highlighted posting      |
|  ! 1 received application          |            | Needs attention: Draft opportunity (Warning)   |
| Info (1)                           |            | Permission note: read-only — opportunity admin |
|  i Claim approved                  |            |   not held / use preserved Existing tools      |
+------------------------------------+            +-----------------------------------------------+
```
- **Actor:** Support/Admin with `overview.view`, `organisations.view`; action links filtered by permission. **Steps:** scan deduped severity groups → open card → land on exact Organisation 360 tab/section with context/breadcrumb → see read-only/permission note → return to preserved Overview/Directory. **Privacy:** only approved aggregate/summary labels, no applicant/nominee/evidence details. **Denied:** unpermitted destination shows read-only item without sensitive label, or safe denial; no data leak.

### J2 — Organisation 360 → Activation issue → Follow-up

```
Organisation 360: Lakeview Project Studio (synthetic unclaimed org)
+-------------------------------------------------------------+
| Unclaimed · Onboarding/activation blockers: no approved claim|
| [People & access] no active representative / authority       |
| Needs attention: ! Activation incomplete — no authority      |
| [Create assisted onboarding case]  (Support/Admin, existing |
|   onboarding.assist control) → confirmation checkbox? reason |
+-------------------------------------------------------------+
        │ confirmation/reason            │ cancel/read-only
        v                                v
Assisted onboarding case created (support case only; no claim/authority/consent/visibility/evidence changed)
Read-only (Commercial/no onboarding.assist): disabled action + "Requires onboarding assist permission"
```
- **Actor:** Support/Admin; creation of support case only, no implicit customer changes; confirmation/reason as required by proposed policy. **Follow-up:** case links back to Organisation 360 History/Support; follow-up work tracked in Operations (future) / existing tools. **Denied:** missing permission read-only; no private claim evidence/free-text shown beyond permitted provenance; direct out-of-scope org fails closed.

### J3 — Opportunity report → Public posting review → Moderation decision

```
Trust & Safety → Reports & disputes (concept; not in Phase 1)
+-----------------------------------+   +-----------------------------------------------+
| Report RPT-014 · opportunity      | → | Public posting snapshot (public fields only)   |
| Category: misleading requirements |   | Title/org/type/versions/public structured reqs |
| Status: open · Age 2d             |   | Confidential client: masked; no applications    |
+-----------------------------------+   | No confidential client/applicant/evidence       |
                                      | Decision: [Dismiss] [Request change] [Suspend] |
                                      | Reason* confirmation actionId → notice/appeal   |
                                      +-----------------------------------------------+
```
- **Concept:** no opportunity operator workflow exists today; designed for later phase with `moderation` permission. **Privacy:** public posting snapshot, aggregate metrics only; never applications, confidential client identities, private evidence, rankings/scores, restricted attributes; reporter identity minimised. **Confirmation/denial:** decision requires reason/confirmation and audit; read-only role sees snapshot only; out-of-scope report is safe denial.

### J4 — Verification dispute → Investigation → Authorised outcome

```
Trust & Safety → Reports & disputes: credential/record dispute (concept)
+-----------------------------------+   +-----------------------------------------------+
| DSP-007 · credential dispute      | → | Subject/org minimal ref · standing category     |
| Issuer/authority scope            |   | Timeline: reported → info requested → review   |
| Case-scoped metadata only         |   | Evidence: index only (no documents in default)  |
+-----------------------------------+   | Outcome: [Route to authority] [Dismiss]        |
                                      | [Request correction] — issuer action required  |
                                      | Reason + confirmation + customer-visible reply |
                                      | Internal notes separated; append-only audit    |
                                      +-----------------------------------------------+
```
- **Concept:** future Trust & Safety workflow; operator does not alter credential standing or view private holder evidence by default. **Investigation:** case-scoped minimal metadata/time-bound; evidence access excluded/requires separate future authority not granted here. **Outcome:** routes to authoritative issuer/process; confirmation/reason; customer-visible reply vs internal notes split; read-only role denied actions; audit/denials recorded.

### J5 — Partner dataset issue → Partner 360 → Support follow-up

```
Directory → Partners → Northfield Talent Partners (Partner 360)
+-----------------------------------+   +-----------------------------------------------+
| Relationship active · Access active|   | Datasets & onboarding: 1 batch · 4 drafts      |
| Needs attention: ! Dataset issue   | → | aggregate; duplicate/import error counts only  |
| (synthetic SUP-004 partner case)   |   | NO candidate drafts/names/tokens/content       |
+-----------------------------------+   | Follow-up: create/link support case (existing  |
                                      | support tools), assign/note (future), reason   |
                                      | Read-only w/o support.manage; no draft access  |
                                      +-----------------------------------------------+
```
- **Actor:** Support with `partners.view` + `support.manage`/`onboarding.assist`; Commercial read-only plus commercial proposal only; Admin includes `partners.access` suspension (not shown unless genuine relationship). **Privacy:** aggregate dataset/batch/draft counts, no candidate content/tokens; support case case-scoped. **Denied:** no `partners.view` → safe denial; missing management permission read-only; suspension confirmation requires reason/scope (Admin, after prerequisite model fix).

### J6 — Commercial consumption discrepancy → Organisation → Audit history

```
Commercial → Consumption [conditional; no commercial model approved]
+-----------------------------------+   +-----------------------------------------------+
| Service unit record ref · amount  | → | Organisation 360 · Commercial tab (read-only)  |
| Activation ref / unit · status    |   | Discrepancy: 1 unit vs acceptance evidence?    |
| [Review discrepancy]              |   | Ledger history immutable · [Propose correction]|
+-----------------------------------+   | Maker-checker approval; reason; not self-      |
                                      | approved; no payment/money movement/settlement |
                                      | Read-only w/o commercial permission; audit     |
                                      +-----------------------------------------------+
```
- **Status:** concept only; commercial model/rates/units/billing not approved; mock/synthetic only, no real payment. **Actions:** correction proposal separate from approval (SoD concept), reason/confirmation, immutable audit; no deletion. **Privacy:** financial/account data restricted; no payment instruments; denied role read-only/safe denial.

### J7 — Customer support intake → Operator support case → Resolution

```
Customer (authenticated individual/org, own workspace)    Operator Support queue
+--------------------------------------+                  +-------------------------+
| Help & Support: new case             |  creates case →  | SUP-xxx · category      |
| Subject/description (no private data |                  | status/priority/owner   |
| needed by default)                   |                  | visible reply vs internal|
| Submit → case ID                     |                  | note (badged separately) |
+--------------------------------------+                  | resolve / reopen / close |
                                                           +-------------------------+
                                                                │ customer sees only own/org
                                                                v case + customer-visible entries
```
- **Concept:** customer intake does not exist today; operator synthetic triage exists. **Steps:** customer creates case → operator queue filters/assigns → replies or internal note/contact log (visibility forced/badged) → set waiting/status with follow-up → resolve with outcome/summary → customer reply/reopen or close per policy; confirmation/reason where required. **Privacy:** customer-visible only own/org case and visible entries; internal notes never visible; cross-org returns 404; no private Passport/evidence/application/evaluation content; no implicit access/evidence change. **Denied:** no `support.manage` read-only; no `support.view` denial; closed/resolved restrictions.

### J8 — Administrator → Delegate permissions → Restricted operator view

```
Administration → Operators → Maya Niyonzima (existing fixed operator account concept)
+--------------------------------------+      +--------------------------------------+
| Current role: Support · permissions  |      | Maya's restricted operator view      |
| [x] support.view [x] support.manage  |      | Nav: only permitted areas            |
| [ ] support.manage  (Admin updates    |      | Support actions disabled with note   |
|     with reason + confirmation;      |  →   | "Requires support management"       |
|     self-edit disabled; last-admin   |      | Direct action attempt → safe denial  |
|     guard; audit before/after)       |      | + audit/denial record (future server)|
+--------------------------------------+      +--------------------------------------+
```
- **Existing behavior preserved:** 3 fixed operator accounts, 25 permissions, self-edit blocked, cannot grant permission actor lacks, last-admin protected, reason/confirmation/audit; operator account creation/invitation/SSO/delegation redesign is not implemented/deferred. **Steps:** Admin updates another operator's permissions (confirmation + reason) → audit entry → restricted operator view loses hidden tab/actions; read-only note; direct out-of-scope action denied with no data. **Privacy:** no customer data in permission screen; no self-elevation; no super-admin bypass.

## 6. Recommended first implementation slice

Full proposed brief: [COU-OP-ALIGN-002-PHASE1-BRIEF.md](COU-OP-ALIGN-002-PHASE1-BRIEF.md).

**In scope:** operator shell/navigation (recommended Alternative B, subject to Founder decision); Overview/Today with typed actionable Needs Attention; Directory — Organisations segment across employer/academic/procurement/bidder types with canonical type + relationship badges; read-first Organisation 360 (Summary/Profile & registration/People & access/Activity & adoption/History & notes) for those org types; consistent role-aware/read-only/denied presentation using existing 3 roles/25 permissions/13 areas (no expansion); EN/FR; synthetic data; explicit privacy-safe operator projection/DTO layer; preserve all existing operator controls in a clearly labelled **Existing tools** entry and preserve all customer workspaces/opportunity experience.

**Deferred:** Partner 360/dataset onboarding UI, Individual Account 360, Trust & Safety/disputes/moderation, Opportunities/Evaluations operator workspaces, Commercial/units/billing/payments, Operations support-intake/health/incidents/onboarding operations/notices, new permissions/roles/C3 workflow, real auth/SSO/DB/RLS/immutable audit/notifications/telemetry/production, external integrations, shared services/provider selection, Kigali correction if done separately.

**Kigali classification/suspension gap — separate treatment:** current fixture marks Kigali as bidder **and** partner (`isPartnerWorkspace:true`), but it is listed under Partners while partner suspension only affects recruitment agencies; bidder workspace remains accessible when “suspended”. **Recommendation: treat as a small prerequisite functional correction before Phase 1** in its own narrowly scoped assignment with domain/fixture/data-revision/tests/independent R2 — separate canonical organisation type from explicit partner relationship, correct Kigali to Bidder/no relationship, enforce any future partner operational suspension across all relevant workspace capabilities with scoped confirmation, update operator directory/partner views, preserve accepted customer behaviour. Do not implement as a UI label change. If Technical Lead combines it into Phase 1, it must still be a bounded domain task with tests/R2; otherwise Phase 1 must not present Kigali as a partner or show ineffective suspension.

## 7. Material Founder decisions requested

Only decisions not already settled are requested:

1. **Navigation direction:** confirm Alternative A (nine areas) or Alternative B (seven areas with unified Directory, recommended), or direct a revision. Not frozen.
2. **Operator scope/privacy confirmation for Phase 1:** confirm business-support-first/minimum-necessary model and that Phase 1 excludes private Work Passport/records/evidence, confidential applications/client identities, evaluation content/rankings and restricted attributes; confirm read-first Org 360/Existing tools preservation approach.
3. **Kigali prerequisite:** confirm small prerequisite correction before Phase 1 (recommended) or a bounded domain task inside Phase 1 with tests/independent R2.
4. **Phase 1 authorisation:** whether to authorise a separate governed Phase 1 prototype implementation assignment for the scope/deferrals above (with own START-01, tests, independent R2), or request changes first. No functional work begins from this package.
5. **Deferred decisions not requested now:** commercial model/rates/billing is explicitly deferred; no decision needed on settled Model B/privacy prohibitions, free-core boundary or shared-service deferral. Future role/C3/delegation redesign, provider selection, commercial workspace and production engineering require separate decisions later.

## 8. Controller and review status

- **Programme Controller review: PENDING** — reviewer identity not assigned/reached; package revision `docs/cou-op-align-002` from `6ad2432`, content commit `3b2a5bf…`, HOV/PR #19; no findings/disposition received.
- **Architecture & Decision Controller review: PENDING** — same; no findings/disposition received.
- **Technical Lead design review:** this package submitted; stop at Technical Lead design review gate.
- **Founder walkthrough:** next after Technical Lead/controller review; no acceptance claimed.
- **Independent R2:** not required for this documentation/design package; required for any future functional implementation. Existing opportunity R2 bound to `09ddcbb` preserved.
- **No implementation, merge, deployment, provider selection, infrastructure change, procurement or expenditure:** USD 0.
