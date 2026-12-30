# COU-OP-ALIGN-002 — Proposed First Implementation Slice Brief

**Status: PROPOSED ONLY — NOT AUTHORISED, NOT IMPLEMENTED.** Prepared for Technical Lead/Founder review as the recommended first prototype assignment after this decision package. No source, route, fixture, permission, configuration, infrastructure or production change is made by this document.

## 1. Objective

Deliver a narrowly scoped, synthetic **Operator Console prototype slice** that proves a coherent operator shell, actionable overview, organisation directory and contextual Organisation 360 experience with consistent role-aware presentation, EN/FR coverage, privacy-safe projections and preservation of all existing operator controls and customer workspaces. The slice tests the proposed navigation (recommended Alternative B; subject to Founder choice) and privacy/experience model before wider Operator workspaces are built.

## 2. Starting point and authority preconditions (not to be assumed now)

- Proposed implementation assignment identity: **COU-OP-ALIGN-002-P1** (working label; Technical Lead to issue a full governed brief).
- Start only after: Technical Lead design review; Programme Controller and Architecture & Decision Controller reconciliation recorded; Founder review/direction on navigation and scope; separate governed implementation authorisation issued with START-01/PRG-01 and exact **START FROM** SHA.
- Base from the verified deployed/prototype source head accepted by the Technical Lead, not from a docs-only branch without instruction. Application source currently equals accepted opportunity candidate `09ddcbbc0cbb421d4c359a87df96a48ade85ac07` (`docs/cou-op-align-001` changes docs only); any later functional changes re-verified at START-01.
- Do not start from, alter or merge PR #17 or PR #18; functional branch must be separately created after documentation integration/authorisation.
- **Kigali classification/suspension prerequisite:** see §5; decide whether the small prerequisite correction is completed before Phase 1 or explicitly included as a bounded first task with separate tests/R2. Phase 1 UI must not paper over or repeat the defect.

## 3. In scope (narrow first slice)

1. **Operator shell and navigation (recommended Alternative B, 7 primary areas, subject to Founder confirmation):**
   - New operator-only presentation shell with role-aware primary navigation, global search/lookup entry, EN/FR switch, operator identity/role display and responsive layout.
   - Implemented in the slice: **Overview**, **Directory → Organisations**, contextual **Organisation 360**, plus a clearly labelled **Existing tools** entry preserving the current operator console controls. Remaining areas (Trust & Safety, Services, Commercial, Operations, Administration) appear only as unavailable/coming-later labels or are omitted; no fake data or non-functional buttons.
   - If the Founder chooses Alternative A, apply the same slice scope to Overview + Organisations + Organisation 360 with existing tools preserved; brief to be adjusted by Technical Lead.
2. **Overview / Today with actionable Needs Attention:**
   - Default operator landing page with platform summary cards (derived from existing synthetic state) and a typed Needs Attention list (severity `action_required`/`warning`/`info`; record type/reference, safe label, age/source, exact deep link, read-only/permission note; dedupe/group so an item counts once).
   - Initial organisation-attention conditions derived only from real existing synthetic state already available (e.g. claim under review/declined, onboarding/readiness blockers, missing/limited operator follow-up contexts, suspended/inactive authority/member state, related support cases where existing state provides them). Do not invent activity/metrics or new workflow states. Each item links to an allowed destination or shows read-only/permission note when the operator cannot act.
3. **Organisation directory (Organisations segment):**
   - Searchable/filterable list of non-partner and correctly modelled organisation records across employer, academic, procurement, bidder and other organisation types; show canonical **organisation type**, claim/status, country/city, representative/member summary, and **partner relationship** badge where applicable (separate fields).
   - Permission-safe fields only; pagination or complete list usability (no hidden truncation); empty/loading/denied states; EN/FR.
   - Partners and Individuals segments are **not** built in this slice (show as unavailable/coming later under Directory; existing partner/account tools remain in Existing tools).
4. **Contextual Organisation 360 (read-first) for employer, academic, procurement and bidder organisations:**
   - Persistent identity/status header: canonical name, organisation type, claim/status, country/city, partner relationship badge (e.g. none), operator role/read-only indication.
   - Tabs: **Summary**, **Profile & registration** (per-field provenance from existing data where available), **People & access** (member/representative counts, roles/authority statuses — no private contacts), **Activity & adoption** (existing opportunity/application/evaluation metadata aggregates where available; no customer content), **History & notes** (claim/authority history, linked existing support/commercial metadata if available, read-only operator notes not implemented unless separately scoped; audit view of existing synthetic actions if available).
   - Commercial tab is a clear placeholder/unavailable unless existing safe data can be shown read-only; no pricing/billing/units invention.
   - Needs Attention rail using shared contract/deep links; read-only/permission notes; denied/out-of-scope record/tab fails closed.
   - **Read-first:** the new 360 presents safe data and contextual links to existing operator controls (claim review, authority status, onboarding assist, support tools) kept in the preserved Existing tools console. It does not rebuild or add action workflows in this slice.
5. **Role-aware presentation:**
   - Use the existing 3 roles and 25 permissions/13 areas and existing domain guards unchanged. No new roles, permissions, grants or elevation. Visible areas/tabs/fields/actions derive from existing read/action permissions; read-only/disabled with explanation; no universal super-admin; denied direct links safe; no operator impersonation/customer workspace access.
6. **Privacy-safe projection layer:**
   - Introduce/use explicit operator view-model/projection selectors (even in browser-local prototype) for shell/overview/directory/360, mapping synthetic `DemoState` to allow-listed operator DTOs rather than passing raw state to views. Exclude private emails/phones, passwords, private passport contents/records/evidence/documents, private credentials, confidential applications/client identities, evaluation bids/scores/notes/rubrics/reports, restricted personal eligibility attributes, and customer-owned consent/visibility. Do not add private data to operator components for convenience.
   - Sensitive read/denied audit hooks may be represented in synthetic projection/audit fixtures without claiming production security.
7. **EN/FR coverage and accessibility:**
   - All new labels, headings, empty/read-only/denied/error states, attention items, tooltips and demonstration content bilingual; 390 px mobile usable; keyboard/focus/contrast basics. Named French-language review remains required before production, not satisfied by prototype translation alone.
8. **Synthetic data and preservation:**
   - Use existing synthetic fixtures; adjust only minimal fixture/test setup needed for the corrected organisation/partner model and new tests. No real data, network, AI, secrets, external services.
   - Preserve all existing operator controls (all 13 old tabs/panels and 25 permissions/domain commands) reachable via Existing tools; no existing operator capability removed or reduced during transition. Preserve all customer workspaces (Personal, Employer, Recruitment Agency, Buyer/Procurement, Bidder, Academic, Partner, evaluation/opportunity experiences) with no behavioural change; preserve accepted structured opportunity experience and D49 boundaries.

## 4. Explicitly out of scope / deferred

- Partner 360, dataset onboarding/import operations, partner suspension UI redesign (defer after prerequisite model correction/Phase 2+).
- Individual Account 360 and account administration redesign; no new account lifecycle/deletion/export/privacy-rights workflow.
- Trust & Safety workspaces (verification/credential disputes/reports/moderation/claims approval workflow redesign); existing claim/authority actions remain via Existing tools.
- Opportunities & Evaluations operator workspaces (publication/moderation/handover/consumption/service failures), Commercial workspace (catalogue/pricing/units/entitlements/billing/payments/history), Operations workspaces (support intake/triage redesign, service health, incidents, onboarding operations, service notices). Existing synthetic controls remain in Existing tools only.
- Any new permissions/roles/delegation changes, C3 dual-control workflow, new sensitive actions or action confirmation redesign; no permission expansion.
- Real authentication/SSO/MFA/provider selection, server backend, database/schema/migrations, RLS, immutable audit storage, notifications/outbound channels, telemetry/monitoring, billing/payment, infrastructure, CI configuration changes.
- Real data/import, external provider, shared Miledge service, service extraction, deployment or merge.
- Kigali functional correction if handled as a separate prerequisite assignment (see §5); Phase 1 must not silently implement or mask it without the required domain/test/R2 scope.

## 5. Kigali classification / suspension gap — separate treatment

**Current defect (recorded in COU-OP-ALIGN-001 assessment):** `org-kigali-advisory` is a bidder firm (`isBidderFirm: true`, `workspaceType: 'organisation'`) carrying `isPartnerWorkspace: true`; current operator Partners panel lists it as a partner organisation, while operational access suspension is enforced only for recruitment-agency workspace membership (`institutional.ts` checks recruitment workspace; `isFirmMember` only checks partner suspension for recruitment agencies). Result: Kigali appears in Partners and “Partner access suspended” can display suspended while its bidder/organisation workspace remains accessible.

**Recommendation: a small prerequisite functional correction before Phase 1** (preferred), under its own narrowly scoped governed implementation assignment with START-01, tests and independent R2:

- Separate canonical organisation identity/type from partner relationship: do not use one `isPartnerWorkspace` flag as both organisation classification and operational relationship. Introduce/define an explicit partner relationship record/field distinct from organisation type (`isBidderFirm`, `workspaceType`, employer/recruitment/academic/procurement), or otherwise correct Kigali’s classification; migrate/normalise existing browser-local saved demo state with a clear data revision bump/reset policy.
- Update operator directory/partner filters/onboarding/analytics so Kigali appears as **Bidder organisation**, not Partner, unless a genuine partner relationship is established (with evidence/authority).
- Define and enforce partner operational suspension consistently across the workspaces/capabilities covered by the relationship (recruitment agency, bidder/organisation context, or capability-scoped if policy different); show scoped impact on confirmation; add domain + browser regression tests covering Kigali suspension and the preserved Kigali bidder workspace; preserve existing accepted customer behaviours and D49/opportunity boundaries.
- Update existing operator control to not present an ineffective partner suspension for a bidder-only organisation.

**Alternative if Technical Lead combines scopes:** include this correction as the first bounded task of Phase 1, but only with explicit domain/permission/database-free state migration + tests + independent R2; do not treat it as a UI label fix. If not included or not completed, Phase 1 must not display Kigali as a partner or offer ineffective partner suspension; it may show Kigali only under Organisations/Bidder based on a corrected operator projection while the functional gap remains tracked as a prerequisite. **No code or fixture change is made by this decision package.**

## 6. Acceptance criteria for the proposed slice

- New shell opens for the three existing operator personas; role-specific navigation and read-only/permission/denied states match existing permissions; no new permission or role; all existing operator controls remain reachable via Existing tools and existing operator tests pass.
- Overview/Today shows real synthetic summary/Needs Attention items with dedupe/deep links/severity/permission notes; no fabricated metrics; links to org 360 and preserved controls work.
- Organisation directory lists all organisation types correctly (including Kigali as Bidder, not Partner), with search/filter, status/type/relationship badges, EN/FR, empty/loading/denied states, 390 px mobile usable.
- Organisation 360 renders the required tabs for at least employer, academic, procurement and bidder cases; all displayed data comes from allow-listed operator projection; no forbidden/private field appears in DOM/state passed to view/components (automated privacy assertions); out-of-scope record/tab/invalid ID fails closed.
- No raw private data in new views: private emails/phones, private passports/records/evidence/documents, confidential applications/client identities, evaluation content/rankings, restricted attributes absent; source grep/test assertions and privacy projection unit tests pass.
- EN/FR strings complete for new UI; language switch works; mobile 390 no horizontal overflow on key screens; basic keyboard/accessibility checks pass.
- All existing domain tests, typecheck, build and baseline browser suites pass (preserve workspace regressions); new focused operator browser/unit tests cover Overview → Needs Attention → Org 360, directory/filter/badges, role read-only/denied, privacy-safe projection, EN/FR/mobile, Existing tools preservation.
- Screenshots and HOV-01; independent R2 on the implementation; Technical Lead/Founder review. No production security claims; synthetic/browser-local only.

## 7. Recommended implementation boundaries and review

- **Labelled scope:** synthetic experience prototype; browser-local; demo persona switching remains non-production; no real authentication/authorisation claims.
- **Changed areas expected:** operator views (`OperatorConsoleView.tsx` and new operator shell/components), an operator projection/view-model module, minimal synthetic fixture/type updates required for corrected model if included, new tests/verification script, docs/HOV/screenshots. No changes to customer workspace views/domain unless prerequisite Kigali correction is explicitly authorised; any such change must be separately listed, tested and R2-reviewed.
- **Review level:** independent R2 for functional source changes; Technical Lead design/code review; Programme Controller/Architecture & Decision Controller reconciliation as applicable; Founder experience acceptance before next phase. Documentation-only controller reviews are pending in the current decision package.
- **Stop conditions:** if Kigali prerequisite scope, permissions, privacy projections or existing-workspace preservation cannot be maintained, STOP affected work and return to Technical Lead; do not paper over with UI.
- **Not authorised by this brief:** implementation, merge, deploy, migrations, new dependencies/auth/provider, commercial model, shared service, real customer data or expenditure. This brief is for a future separately authorised assignment.
