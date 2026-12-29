# COU-OP-ALIGN-002 — Navigation Options and Recommendation

Status: **proposal for Founder experience review; not an approved navigation decision.** Documentation/design only. Builds on [COU-OP-ALIGN-001 proposed experience](OPERATOR-EXPERIENCE-COU-OP-ALIGN-001.md) and [assessment](ASSESSMENT-COU-OP-ALIGN-001.md). Synthetic concepts only.

## 1. Design requirements carried forward

- Operator surface distinct from customer workspaces; no impersonation; business-support-first with minimum necessary oversight.
- Private Work Passports/records/evidence, confidential applications/client identities, evaluation bids/scores/notes/reports, restricted personal eligibility attributes and customer-internal decisions never appear in ordinary operator screens.
- Role-aware visibility using the existing 3 operator roles and 25 permissions/13 areas; no permission expansion in this proposal. Read-only/denied states must explain the required authority; actions require confirmation/reason where applicable.
- Global find of a person or organisation; actionable, deduplicated matters needing attention; easy movement between related records; deep links preserve context/language.
- Organisation identity/type is distinct from partner relationship; a partner relationship must not create a duplicate organisation or hide that the entity is an employer, agency, academic institution, procurement body or bidder.
- EN/FR labels; desktop and 390 px mobile usable; no Klockit attendance/subscription or PEWA restaurant assumptions.

## 2. Alternative A — Nine primary areas (current proposal)

### 2.1 Desktop structure

Persistent left sidebar with nine primary areas, top bar for global search/lookup, EN/FR and operator identity/role. Each area opens a secondary tab row; contextual records (Organisation 360, Partner 360, Account 360) open inside their area with a persistent record header, tab row and right-side Needs Attention rail.

| # | Primary area | Tabs / context |
|---|---|---|
| 1 | Overview / Vue générale | Today / Aujourd’hui; Analytics / Analyses |
| 2 | Organisations / Organisations | Directory; Onboarding; Organisation 360 (employer, academic, procurement, bidder, etc.) |
| 3 | Partners / Partenaires | Directory; Datasets & onboarding; Partner 360 |
| 4 | Accounts / Comptes | Individuals; Account support; Account 360 (limited) |
| 5 | Trust & Safety / Confiance et sécurité | Verification activity; Claims & authority; Credential integrity; Reports & disputes; Moderation |
| 6 | Opportunities & Evaluations / Opportunités et évaluations | Opportunities; Evaluation services; Handovers & consumption; Service failures |
| 7 | Commercial / Commercial | Summary; Catalogue & pricing; Units & entitlements; Consumption; Billing & payments (future); History; Payment destinations (future) |
| 8 | Operations / Opérations | Service health; Incidents; Customer support; Onboarding operations; Service notices |
| 9 | Administration / Administration | Operators; Roles & permissions; Delegation & approval rules; Security & access; Audit; Platform settings |

### 2.2 Mobile structure

Compact top app bar (menu, area title, search icon, language, account). Menu opens a full-height drawer listing nine primary areas, each expandable to its tabs/future tabs; active area shows a horizontally scrollable secondary tab strip. Contextual 360 uses a sticky record header, horizontally scrollable record tabs, attention summary at top and sections stacked in one column. Actions open a bottom sheet/page with confirmation/reason; permission notes remain visible.

### 2.3 Role-aware visibility

Areas/tabs are hidden when the operator lacks the read permission; the first permitted area is the fallback. Actions are hidden or shown disabled with a permission note; server-side denial is still the authority in production. Direct links to unpermitted areas/tabs produce a safe denial (not 403 with data). All three existing templates (Admin/Support/Commercial) see different subsets; no universal super-admin bypass.

### 2.4 Finding a person or organisation

The operator chooses the appropriate destination: Organisations directory (non-partner orgs), Partners directory (partner workspaces) or Accounts (individuals). Global search can return permitted matches across these destinations, but results remain separated by area. Risk: a partner organisation is not in Organisations because `isPartnerWorkspace` is true; operators may look in the wrong list and see duplication/misclassification (current Kigali case).

### 2.5 Matters requiring attention

Overview / Today is the default landing page with severity-grouped attention cards; each card states source, safe label, age, exact destination and read-only/permission note. Contextual 360 screens also show an attention rail. Because Organisations, Partners and Accounts are separate areas, partner/organisation duplicate records and attention items must be cross-deduplicated by a shared entity/relationship key.

### 2.6 Moving between related records

Within a 360, record tabs show profile, people, activity, commercial and history; related panels link to cases, incidents, opportunities, evaluations and commercial records. Organisation ↔ partner links are cross-area hyperlinks. Breadcrumbs return to the originating directory; global search is the fallback for jumping to a person or unrelated organisation.

### 2.7 Assessment

- **Advantages:** clear domain-aligned homes for specialist roles; maps naturally onto the 13 current tabs and 25 permission areas; simpler per-area screen changes; partner-focused operators have a dedicated top-level area; lower initial unified-search/data-model effort.
- **Disadvantages:** nine primary choices is still dense; Organisation/Partner/Account separation encourages siloed records and duplicate attention; partner relationship is presented as a separate directory rather than an attribute/relationship of an organisation, which contributed to the Kigali defect; mobile drawer is longer; cross-area entity linking is more fragile.
- **Expected complexity:** **Medium**. Lower upfront search/entity consolidation, but higher ongoing navigation/duplication/cross-area attention maintenance and higher risk of repeating identity/type vs relationship confusion.

## 3. Alternative B — Seven primary areas with a unified Directory

### 3.1 Desktop structure

Left sidebar with seven primary areas; a global “Search people, organisations, partners, references” field in the top bar; secondary tab bar for the active area; contextual 360 records open from a single Directory with an explicit identity header and relationship badge. Commercial remains separate for separation-of-duties/financial specialization; Trust & Safety remains separate for specialist moderation/permissions; Opportunities & Evaluations share a Services area.

| # | Primary area | Tabs / context |
|---|---|---|
| 1 | Overview / Vue générale | Today / Aujourd’hui; Analytics / Analyses |
| 2 | Directory / Annuaire | Segmented scope: **Organisations / Organisations**, **Partners / Partenaires**, **Individuals / Personnes**; filters: organisation type (employer, recruitment agency, procurement, bidder, academic, other) and relationship (partner relationship active / none / pending). Contextual **Organisation 360**, **Partner 360**, **Individual Account 360**. |
| 3 | Trust & Safety / Confiance et sécurité | Verification activity; Claims & authority; Credential integrity; Reports & disputes; Moderation |
| 4 | Services / Services | Opportunities; Evaluations; Handovers & consumption; Service failures |
| 5 | Commercial / Commercial | Summary; Catalogue & pricing; Units & entitlements; Consumption; Billing & payments (future); History; Payment destinations (future) |
| 6 | Operations / Opérations | Service health; Incidents; Customer support; Onboarding operations; Service notices |
| 7 | Administration / Administration | Operators; Roles & permissions; Delegation & approval rules; Security & access; Audit; Platform settings |

**Identity vs relationship:** “Kigali Engineering Advisory” is one organisation record with **type: Bidder organisation** and **partner relationship: none** (corrected target state). If an organisation has an active partner relationship, it remains one organisation record (e.g. Northfield: type Recruitment agency; partner relationship active) with a **Partner relationship** section/tab and a link to Partner 360 for datasets/operational access. Partner listing derives from the relationship record, not the organisation type flag.

### 3.2 Mobile structure

Top app bar: menu, global search, EN/FR, operator role. Menu drawer lists seven areas; Directory opens with segmented control (`Organisations | Partners | Individuals`) that can be horizontally scrolled; users can switch scope and search without returning to the menu. Contextual 360 uses sticky identity/status header, relationship badge, horizontally scrollable tabs, attention summary first and single-column sections. Tables become cards; deep-link/back preserves Directory scope/search/filters.

### 3.3 Role-aware visibility

Same permission filtering as A, applied to areas, tabs, Directory segments and record tabs/actions. A Support operator sees Directory organisations/individuals as permitted and no Commercial/Administration; Commercial sees Directory/Commercial; Administrator sees all. Read-only sections/actions show explicit permission notes; an unpermitted Directory segment is not offered; direct record/tab URLs deny safely. No new role or permission is introduced.

### 3.4 Finding a person or organisation

Single primary entry **Directory**: one search box and three clear scopes, with results showing a type badge and relationship badge (e.g. “Organisation · Employer”, “Organisation · Bidder”, “Organisation · Recruitment agency · Partner relationship active”, “Individual”). Partner records are the same organisation identity with a relationship link, not a duplicate; searching “Kigali” returns the bidder organisation, not a partner record. Default scope is permission-aware and remembers last valid scope; “Organisations” primary view supports filters by type/claim/country/status; “Partners” filters by relationship/dataset/operational access; “Individuals” filters by account/passport status without exposing private contents. Global search results are grouped by entity type and never reveal unpermitted records.

### 3.5 Matters requiring attention

Overview / Today remains the actionable default with typed severity, grouping/dedupe, exact deep links, read-only/permission notes. Directory/360 uses the same attention contract tied to the single entity/relationship record, so items about the same organisation/partner are not split across two listings; dedupe key includes record type + reference + source + condition. Contextual attention rail appears in every 360. Direct links preserve `tab`, `section`, `recordId`, directory scope and filters.

### 3.6 Moving between related records

Within a 360, a **Related records** panel links to support cases, incidents, opportunity/evaluation metadata, commercial history and audit entries; organisation ↔ partner relationship is a tab/section in the same record, with an explicit “Open Partner 360” action when relationship exists. Breadcrumbs return to Directory preserving scope/search; global search can jump to related records; cross-record links use validated record IDs (out-of-scope references fail closed). Needs Attention items land on the exact tab/section/record.

### 3.7 Assessment

- **Advantages:** fewer primary choices (7); one search-first place for all entities; explicit separation of organisation type from partner relationship (addresses Kigali class of defect); one record per entity reduces duplicate attention and cross-links; mobile menu shorter; clean separation of Commercial (SoD) and Trust & Safety (specialist) while grouping opportunities/evaluations under Services and operations under Operations; strong fit for Phase 1 (Overview + Directory + Organisation 360 under one clear entry).
- **Disadvantages:** Directory is denser (three entity scopes with different permissions/tabs) and needs careful UX/filtering; partner-focused operators take one extra step/segment filter (mitigate with default saved scope/attention links); requires upfront unified entity/search view-model design and careful partner-relationship migration; consolidation requires careful permission testing.
- **Expected complexity:** **Medium-High upfront** (unified Directory/search/relationship model and permissions), **lower ongoing** navigation/duplication maintenance than A. It is still tractable as a narrow Phase 1 slice by implementing Overview + Directory Organisations + Organisation 360 and leaving other segments/areas clearly deferred/preserved.

## 4. Comparison summary

| Criterion | A — Nine areas | B — Seven areas + Directory |
|---|---|---|
| Primary choices | 9 | 7 |
| Desktop/mobile | Sidebar 9 / drawer 9 + tab strip | Sidebar 7 / drawer 7 + Directory segmented scope |
| Person/org find | 3 separate destinations | 1 Directory search with scoped segments and type/relationship badges |
| Org vs partner identity | Separate top-level lists; higher risk of duplicate/misclassification | Single entity, explicit relationship attribute/Partner 360 link |
| Attention dedupe | Across separate org/partner/account areas | Single record/relationship key; stronger dedupe |
| Related records | Cross-area links; more fragile | Contextual related panel + validated deep links from same entity |
| Role-aware fit | Direct mapping to 13 current areas; good | Fewer areas with permission-aware segments/tabs; good; requires careful denial testing |
| Mobile density | Longer drawer/menu | Shorter menu; Directory segmented control and 360 tabs scroll |
| Upfront design/implementation | Lower search consolidation effort | Higher unified Directory/search/relationship effort |
| Long-term maintenance/ambiguity | More duplicated navigation/attention | Lower duplication; clearer entity/partner separation |
| Phase 1 fit | Works, but Organisations vs Partners split complicates Kigali correction | Strong: Overview + Directory/Organisations + Organisation 360 fit one shell cleanly |

## 5. Recommendation

**Recommend Alternative B — seven primary areas with a unified Directory.** It preserves the capability domains that need separation (Trust & Safety, Commercial, Administration, Operations), reduces the primary choices, makes search the primary way to find any person or organisation, and—most importantly—models organisation identity/type separately from partner relationship rather than treating “Partner” as a parallel organisation silo. This directly addresses the Kigali bidder/partner misclassification class of problem and reduces duplicate attention/navigation maintenance.

This is a **recommendation for Founder review, not a frozen decision**. If the Founder prefers Alternative A, Phase 1 can still proceed with the same Org 360/Needs Attention privacy design, but the organisation/partner relationship distinction and prerequisite Kigali correction remain required. Likewise, if Alternative B is chosen, the first slice should implement only the shell, Overview, Directory (Organisations) and Organisation 360, with remaining tabs/segments marked unavailable or served by the preserved existing operator tools until later phases. Detailed wireframes and acceptance boundaries are in [COU-OP-ALIGN-002-PHASE1-BRIEF.md](COU-OP-ALIGN-002-PHASE1-BRIEF.md) and [COU-OP-ALIGN-002-360-EXPERIENCES.md](COU-OP-ALIGN-002-360-EXPERIENCES.md).

### Material choice for the Founder
- Confirm **Alternative A** or **Alternative B** (or direct a revised option) for the Operator Console navigation direction. No navigation is approved or frozen by this document.
