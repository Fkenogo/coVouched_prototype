# COU-OP-ALIGN-002 — Contextual 360 Experience Designs

Status: **synthetic experience concepts for Founder review; not implemented functionality and not an approved data model.** Documentation/design only. All examples use the existing synthetic prototype fixtures; numbers are illustrative fixture observations at accepted functional source `09ddcbb` / docs head `6ad2432`. Screens shown are static concept sketches.

Shared rules for every 360 experience:

- Operator authority is separate from customer authority: operators never impersonate a customer, open a customer workspace as that customer, edit customer-owned consent/visibility, or alter verification evidence/credential standing or evaluation content.
- Organisation **identity/type** is separate from **partner relationship**. One organisation has one canonical record; a partner relationship (if any) is a relationship/operational state attached to that record, not a duplicate entity. Current `isPartnerWorkspace` dual use and the Kigali bidder/partner defect are explicitly treated below and in [PHASE1-BRIEF](COU-OP-ALIGN-002-PHASE1-BRIEF.md).
- Operator views use explicit privacy-safe projections/DTOs, not raw customer state. Private Work Passports/records/evidence, confidential applications/client identities, evaluation bids/scores/notes/rubrics/reports, and restricted personal eligibility attributes (age/gender) are never ordinary operator screen data.
- Every 360 has a persistent identity/status header, URL-addressable tabs/sections with scope validation, a Needs Attention rail using one typed contract (severity, dedupe/grouping, exact destination, read-only/permission note), and an append-only note/history/audit area. Actions show permission, confirmation, reason and outcome; denied/out-of-scope routes fail closed without revealing data.
- EN/FR parity and 390 px mobile layout are required for every new label/section; no production security is claimed for the synthetic prototype.

---

## 1. Organisation 360 — Employer

**Synthetic example:** Great Lakes Bank (`org-glbank`), Bujumbura, Burundi — Employer organisation, claim approved, 3 active members (HR Director / administrator, Employment Records Officer, Recruitment Evaluator), 1 active organisation representative (Chantal Irakoze), 4 opportunity postings (2 published, 1 draft, 1 closed), 1 received application on a published opportunity, no partner-program/dataset relationship (0 partner batches/drafts).

### Static concept wireframe

```
+------------------------------------------------------------------------------------+
| Directory > Organisations > Great Lakes Bank      [Synthetic example]  EN | FR   |
| Employer organisation · Approved · Active           [Read-only: Support role]     |
+---------------------------------------------------------------------------------+  |
| [Summary] [Profile & registration] [People & access] [Activity & adoption]       |  |
| [Commercial] [History & notes]                              Needs attention rail   |  |
+------------------------------------------------------------+----------------------+  |
| Summary: identity/status · 3 active members · 2 published   | ! Draft posting      |  |
| 1 draft · 1 closed · 1 received application · no partner    | ! 1 application      |  |
| relationship · related support cases (none open)             | i Claim approved     |  |
|                                                             | [Open → exact tab]   |  |
+------------------------------------------------------------+----------------------+  |
| OPERATOR NOTES / ACTIONS (permission-gated)                                      |  |
| Existing controls: view claim history · grant/rotate authority (Admin) ·        |  |
| assisted onboarding case (Support/Admin) · open existing support tools            |  |
+------------------------------------------------------------------------------------+
```

### Summary and status

Employer organisation; claim **Approved**; operating status active; country/city (Burundi, Bujumbura); synthetic registration/claim provenance; active representative/authority summary; relationship badge **Partner relationship: none**; primary relationship is employer customer. Status chips use plain labels with accessible text, not colour alone.

### Key sections

- **Summary:** identity, status, key aggregate figures, Needs Attention, relation to opportunities/evaluations/support.
- **Profile & registration:** legal/display name, organisation type, country/city, registration/claim provenance per field, claim history; no private member contacts.
- **People & access:** 3 active members with role/permission summary (no private emails/phones/credentials), representative authority status/scope (Chantal active; verify records/issue offers per existing scope), link to existing permitted authority controls.
- **Activity & adoption:** published/draft/closed opportunity counts and aggregate applications; evaluation assignment metadata only if permitted (no bids/scores/notes); no customer-owned private records.
- **Commercial:** no approved commercial model; show “not available / future” rather than invented units/invoices; commercial proposals if linked remain proposals only.
- **History & notes:** append-only operator notes (concept; permission/purpose to be defined before implementation), unified translated history of claim, authority, support, onboarding, audit actions.

### Matters requiring attention (synthetic examples)

| Severity | Item | Destination / meaning |
|---|---|---|
| Warning | “Draft opportunity ‘Digital Product Designer’ unpublished” | Opportunity summary (metadata only) / link to preserved existing tools; read-only if operator lacks opportunity admin authority |
| Info | “1 received application awaiting publisher review” | Aggregate application state; customer-owned decision, operator cannot change it |
| Info | “Claim approved; representative authority active” | Profile/history; no action needed |
| Info/empty | “No open support case linked to this organisation in the synthetic fixture” | Support section; keeps an honest empty state |

Dedupe: count each condition once per record/condition key; do not show an item in both a generic overview card and a record card without shared dedupe key. If the operator lacks permission to view a destination, show the item read-only with a permission note or omit its details.

### Aggregate participation / activity

Synthetic fixture: 2 published opportunities, 1 draft, 1 closed; 1 received application; 0 handovers; 0 partner batches/drafts; no partner-program relationship. Any future work-Passport/verification/evaluation figures shown only as aggregates with explicit definitions/time period/denominators where applicable. No candidate identity lists or rankings.

### Available operator actions

- Read permitted sections; sensitive tab access logged in future production design.
- **Existing controls only (preserved during Phase 1):** claim review is unavailable in this approved-claim example (Admin `organisations.review` only when under review); representative authority status suspend/revoke (`organisations.authority`, Admin, reason+confirmation); create assisted onboarding support case (`onboarding.assist`, Support/Admin, creates case only); support-case actions (`support.manage`, Support/Admin, no implicit access/evidence changes).
- No operator edit of customer profile content, no consent/visibility changes, no impersonation, no action on opportunities/applications in this slice; future actions require a governed scope and permission.

### Restricted information

Private member personal details/emails/phones/credentials, private Work Passport contents, individual applicant data beyond aggregate count, application evidence/details, evaluation bids/scores/notes/rubrics/reports, confidential client identities, commercial/financial instruments, customer-owned settings and consents. Direct requests to private customer workspaces or other orgs’ records fail closed.

### Related operational records

Support cases (linked/scoped; minimal metadata), onboarding/assisted case, evaluation assignment metadata if permitted, opportunity metadata/aggregate counts, commercial requests if linked, organisation claim/authority history, audit and append-only notes.

### History and audit

Claim submitted/approved timeline (synthetic claim history), representative/authority status changes, onboarding/support actions, operator notes, sensitive-read entries and denied-action records in production design. Immutable append-only timeline; no edit/delete from UI.

### Role-based read-only or denied states

- **Admin:** can view all permitted sections and existing authority/authority-status/onboarding/support actions.
- **Support:** can view organisation summary/profile/people/activity/history, create assisted onboarding case and manage support cases; claim review/authority controls are **read-only with permission note** (“Requires Organisations review/authority”).
- **Commercial:** can view organisation/relationship/commercial summary (future) and act only within commercial permissions; no claim/authority/support mutation; no private member data.
- **No `organisations.view` / out-of-scope:** safe denial/404; no residual data in DOM/response; denied attempts audit-logged in production.

---

## 2. Organisation 360 — Academic Institution

**Synthetic example:** Horizon Skills Institute (`org-horizon`), Nairobi, Kenya — Academic institution, claim approved; 4 active memberships (Institution Administrator, Academic Registrar, Partnerships & Records Lead, Records Assistant) and 1 suspended membership (External Academic Advisor); 4 representatives (3 active, 1 suspended); no opportunities; no operator-managed partner-program/dataset relationship (academic partnership/cohort records are customer programme data, not a partner suspension record).

### Static concept wireframe

```
+------------------------------------------------------------------------------------+
| Directory > Organisations > Horizon Skills Institute    [Synthetic example]       |
| Academic institution · Approved · Active                                           |
+---------------------------------------------------------------------------------+  |
| [Summary] [Profile & registration] [People & access] [Academic activity]           |  |
| [Partnerships & evaluations] [Commercial] [History & notes]   Needs attention rail  |  |
+------------------------------------------------------------+----------------------+  |
| Summary: institution identity · 4 active members / 1 susp. | ! 1 suspended advisor|  |
| 3 active reps / 1 suspended · credential/verification       |   authority inactive |  |
| aggregates (no holder identities) · disputes count only     | i Claim approved      |  |
|                                                             | i No open support case|  |
+------------------------------------------------------------+----------------------+  |
| Academic activity: aggregate credentials issued/confirmed/   | Read-only for Support|
| revoked counts · verification request counts · disputes       | Admin: authority ctl |
+------------------------------------------------------------------------------------+
```

### Summary and status

Academic institution; claim **Approved**; active; identity/location/provenance; active/suspended member and representative counts; verification/credential activity aggregates; authority/issuing scope summary (institution is an awarding/verification authority for its own awards per existing domain rules; operator cannot edit credential evidence or standing directly). Relationship badge **Partner relationship: none** (distinct from academic partnerships/cohorts).

### Key sections

- **Summary:** status, membership/representative summary, Needs Attention, academic verification/dispute aggregate, related cases.
- **Profile & registration:** institution identity, country/city, claim/registration provenance, authority/recognition fields already held in synthetic state; per-field provenance; claim history.
- **People & access:** members with role/permission summary and active/suspended status (4 active / 1 suspended in fixture); representatives with active/suspended/revoked authority and scope; no private emails/contact/student data. Suspended status shown with reason/provenance where permitted, no private case content.
- **Academic activity:** aggregate counts of verification requests (pending/confirmed/declined/clarified), credentials/qualifications issued/confirmed/revoked/expired, active disputes; no holder names, student records, award documents, evidence or credential contents. Where source state cannot provide a metric truthfully, show “not available”/unknown rather than inventing it.
- **Partnerships & evaluations:** customer academic partnership records shown only as aggregate/status if in scope; evaluation assignments metadata only if permitted (never bids/scores/notes/reports). No operator access to private holder/student records.
- **Commercial:** no approved academic commercial model in current prototype; show unavailable/future, no rates/payment.
- **History & notes:** append-only notes, claim/authority changes, support/onboarding actions, audit timeline.

### Matters requiring attention (synthetic examples)

| Severity | Item | Destination / meaning |
|---|---|---|
| Warning | “1 representative/advisor authority suspended” | People & access; Admin may review authority status with reason; Support read-only |
| Info | “Claim approved; registrar/issuer authority active” | Profile/authority history; no action |
| Info/empty | “No open organisation-linked support case in synthetic fixture” | Support section; note verification-category case SUP-002 exists globally and is visible only if linked/assigned and permitted |
| Future concept | “Verification dispute queue: 0 linked in synthetic fixture” | Trust & Safety future; no invented dispute count |

### Aggregate participation / activity

Synthetic fixture: 4 active memberships, 1 suspended membership; 3 active representatives, 1 suspended representative; 0 opportunities; credential/verification aggregates only if sourced from synthetic state (do not fabricate counts). Activity metrics explicitly label source/period; no holder identities/evidence.

### Available operator actions

- Read permitted sections.
- Existing controls preserved: claim review (Admin `organisations.review` if under review); representative/member authority status (`organisations.authority` Admin, reason+confirmation; existing domain effect invalidates attestations via `withAuthorityLost`); assisted onboarding case (`onboarding.assist` Support/Admin); support-case triage (`support.manage`).
- **Not available to operators:** editing issuer/credential standing, viewing private holder/student documents/evidence, changing consent/visibility, impersonating staff/holders, or altering verification decisions directly. Dispute investigation/disposition is deferred to Trust & Safety phase with separate authority and audit.

### Restricted information

Private holder/student identities and records, credential/qualification evidence and documents, private contacts, individual verification request contents, individual dispute details beyond authorised scoped case metadata, evaluation bids/scores/reports, internal partnership terms, customer-owned settings. No blanket trust score/label derived by operator.

### Related operational records

Support cases (org/verification category; only linked/scoped minimal view), onboarding cases/blockers, claim/authority history, academic partnership/evaluation metadata if in scope, audit and notes. No direct credential/verification record content.

### History and audit

Claim history, representative/membership authority changes (including suspensions), onboarding/support actions, notes, sensitive reads/denials in production design; unified translated timeline; append-only.

### Role-based read-only or denied states

- **Admin:** reads all permitted sections; existing claim/authority/onboarding/support actions with confirmation/reason.
- **Support:** reads organisation profile/activity/history and creates onboarding/support cases; authority/claim controls **read-only with permission note**.
- **Commercial:** read-only organisation/partnership/commercial future view; no academic authority or support mutation.
- **No `organisations.view` or academic verification/trust permission:** denied/not found; no private student/holder data returned; direct credential tabs outside authority denied with safe message.

---

## 3. Organisation 360 — Procurement or Bidder Organisation

**Synthetic bidder example:** Kigali Engineering Advisory (`org-kigali-advisory`), Kigali, Rwanda — canonical organisation **type: Bidder / consulting firm**, claim approved, 1 active member (Eric Mugisha, Bid Manager, active representative); 0 opportunities; 0 partner batches/drafts; **no partner-program/dataset relationship in the target corrected model**. Procurement variant: Great Lakes Procurement Authority (`org-glpa`), Kigali, Rwanda — **type: Procurement institution**, claim approved, 3 active members (Procurement Lead, Technical Evaluator, Approving Authority), 0 representatives, 0 opportunities, evaluation programme/assignment metadata exists in synthetic data and is visible only as metadata where permitted.

### Current defect and target model (explicit)

Current fixture: Kigali has `workspaceType: 'organisation'`, `isBidderFirm: true` **and** `isPartnerWorkspace: true`; the current operator console therefore lists it under Partners (`isPartnerWorkspace`), while partner operational suspension is enforced only for recruitment agency workspace membership (`institutional.ts` checks recruitment workspace) and not for Kigali’s bidder workspace. **Intended design:** one organisation record with canonical type Bidder and partner relationship = none; it appears under Directory → Organisations (Bidder filter), not Partners; no partner suspension control is shown. If a genuine partner relationship is later created, it is attached to the same organisation record as a separate relationship with its own onboarding/dataset/operational-access state; operational suspension must then apply to every workspace/capability defined by that relationship scope and be visibly scoped. This is a design requirement; the functional correction is a separate prerequisite recommendation in the Phase 1 brief, not implemented by this package.

### Static concept wireframe

```
+------------------------------------------------------------------------------------+
| Directory > Organisations > Kigali Engineering Advisory  [Synthetic example]       |
| Type: Bidder organisation · Approved · Active      Relationship: None (not partner)|
+---------------------------------------------------------------------------------+  |
| [Summary] [Identity & registration] [People & access] [Participation & activity]   |  |
| [Partner relationship] [Commercial] [History & notes]         Needs attention rail  |  |
+------------------------------------------------------------+----------------------+  |
| Summary: Bidder type · 1 active member · 0 postings ·       | i Classification     |  |
| 0 partner batches/drafts · Partner relationship: None        |   corrected target   |  |
| Participation: aggregate bid exercises/submissions metadata  | ! 1? No open item in |  |
| only (never bid strategy/documents/scores/notes)             |   synthetic fixture  |  |
+------------------------------------------------------------+----------------------+  |
| Partner relationship tab: "No partner relationship"           | Support read-only;   |  |
| (If active: relationship type, datasets, operational access)   | Admin existing       |  |
+------------------------------------------------------------------------------------+
```

### Summary and status

Bidder (or procurement) organisation; approved/active; canonical type visible in header; relationship badge **None** for Kigali; procurement variant shows Procurement institution and no bidder/partner badge. Summary shows representative/member counts, opportunities/evaluation metadata summaries permitted, partner relationship absent; no private bid content.

### Key sections

- **Summary:** type/status/relationship badges, key counts, Needs Attention, related records.
- **Identity & registration:** canonical name, type, country/city, claim/registration provenance/history; if partner relationship active, separate relationship metadata (not identity type).
- **People & access:** active member/role/permission summary (Eric Bid Manager active; no private email/contact); representatives and authority scope; procurement variant roles summarised without private contacts.
- **Participation & activity:** bidder participation counts (aggregate bid exercises/submissions/evaluation metadata only if permitted; never bid documents, strategies, nominees, scores, notes/reports); procurement variant assignment/programme metadata counts (never bids/scores/notes/reports).
- **Partner relationship:** for Kigali “No partner relationship”; for any genuine partner record, relationship status/onboarding/dataset/operational access summary with link to Partner 360 and explanatory scope; no duplicate Partner entity in directory.
- **Commercial:** unavailable/future; if any proposal exists, label proposal only, no payment/entitlement.
- **History & notes:** claim history, membership/authority changes, partner relationship creation/change/suspension events if any, notes/audit.

### Matters requiring attention (synthetic examples)

| Severity | Item | Destination / meaning |
|---|---|---|
| Info | “Kigali classified as bidder organisation; partner relationship none” | Summary/relationship; design target state |
| Warning (current-state defect only shown in audit/phase note, not as operational item after prerequisite fix) | “Current fixture misclassified as partner; suspension not effective for bidder workspace — prerequisite correction required” | Design note / future fix reference; not a customer action |
| Info/empty | “No open support case or commercial request linked in synthetic fixture” | Support/commercial empty state |
| Future | “Procurement evaluation metadata available only with evaluations.view” | Procurement variant; metadata counts only, no confidential evaluation content |

### Aggregate participation / activity

Kigali synthetic fixture: 1 active member, 1 active representative, 0 postings, 0 partner batches/drafts. GLPA variant: 3 active members, 0 representatives, 0 postings; evaluation assignment metadata exists in overall synthetic data (some assignments reference GLPA) and is shown as counts/reference metadata only where `evaluations.view` permits; no bid/rubric/score/report content. No fabricated activity metrics.

### Available operator actions

- Read permitted sections; existing representative authority status controls if permitted (Admin, reason+confirmation); claim review if claim under review (Admin); onboarding assist/support controls (Support/Admin).
- **No partner operational suspension action when no partner relationship exists.** If a genuine partner relationship exists later, `partners.access` suspension must be scoped, confirmed and enforced across that relationship’s capabilities; until prerequisite domain correction, the current partner suspend control must not be presented as effective for Kigali.
- No operator access to bidder workspace, bid strategies, documents, nominees, scores, notes, reports, or other bidders; no opportunity/evaluation action in this slice.

### Restricted information

Bid strategies/drafts/documents/nominees/team proposals/private notes/scores/rubrics/reports; evaluator identities/notes; other bidders’ data; private member contacts/credentials; private Passport contents/evidence; procurement confidential bids/evaluation content; partner candidate batches/drafts/tokens if relationship exists; commercial/financial data unless approved. No impersonation or customer settings edits.

### Related operational records

Support cases/commercial requests if linked, evaluation assignment metadata only (where authorised), claim/membership/authority history, partner relationship record only if one exists, audit/notes. No bidder workspace records or private evaluation content.

### History and audit

Claim history, member/representative authority changes, partner relationship lifecycle/operational access events if any, support/onboarding actions, append-only notes, sensitive reads/denials in production. For the current defect, record correction in future functional change/HOV, not in operator user-facing history unless relevant.

### Role-based read-only or denied states

- **Admin:** reads all permitted 360 sections; existing authority/claim/onboarding/support controls; no partner suspension for non-partner; full dir entries per permission.
- **Support:** reads organisation summary/identity/people/relationship/activity/history; onboarding assist/support manage; authority controls read-only with permission note.
- **Commercial:** read-only organisation/relationship/commercial future view; no bid content/partner suspension.
- **No `organisations.view` / evaluator-only without org permission:** denied; no bid/content leak. Direct Partner 360 link for Kigali before correction denied/not-found (“No partner relationship”) after corrected classification; procurement bids/scores always denied to operator default.

---

## 4. Partner 360 — Recruitment / Data Onboarding Partner

**Synthetic example:** Northfield Talent Partners (`org-northfield`), Kampala, Uganda — canonical organisation **type: Recruitment agency**, claim approved, 2 active members (Agency Administrator; Recruitment Partner Coordinator), 1 active representative (Daniel Okello); 2 published opportunities; **partner-program relationship: active**, operational access active; 1 partner batch, 4 synthetic partner drafts; no partner-access suspension in default state.

### Static concept wireframe

```
+------------------------------------------------------------------------------------+
| Directory > Partners > Northfield Talent Partners      [Synthetic example]         |
| Organisation: Recruitment agency · Claim: Approved                                  |
| Partner relationship: Active · Operational access: Active   [Read-only? role note] |
+---------------------------------------------------------------------------------+  |
| [Summary] [Relationship & contacts] [Datasets & onboarding] [Usage & adoption]     |  |
| [Outcomes & value] [Commercial relationship] [History & notes] Needs attention rail |
+------------------------------------------------------------+----------------------+  |
| Summary: relationship status · 2 active members · 1 rep    | ! SUP-004 partner case|  |
| 2 published opportunities · 1 batch · 4 drafts (aggregate) |   (if linked/permitted)|  |
| Dataset onboarding: readiness stages, batch counts,        | ! COM-001 pending     |  |
| duplicate/import error aggregate; NO draft/candidate data   |   proposal only       |  |
| Usage/outcomes: aggregate metrics with denominators         | i Operational access  |  |
+------------------------------------------------------------+----------------------+  |
| Existing actions: suspend/restore operational access (Admin, scope + reason),     |
| onboarding assist/support (Support/Admin), commercial proposal (Commercial/Admin)  |
+------------------------------------------------------------------------------------+
```

### Identity vs relationship

The header shows both: organisation identity/type **Recruitment agency** and partner relationship **Active**. Partner 360 is the relationship-centric view of the same organisation record; a link opens the full Organisation 360 for profile/claim/people/org-level activity. Partner listings derive from the relationship, not from a separate duplicate organisation; if operational access is suspended, the badge shows **Suspended** with the exact scope and history, and enforcement is tested across the partner’s relevant workspace capabilities.

### Summary and status

Relationship type/status, operational access status (active/suspended), onboarding stage, organisation claim status, active member/representative counts, published opportunities count, partner batch/draft aggregates, related attention/cases. No candidate identities or private draft content.

### Key sections

- **Summary:** relationship/access status, key aggregate counts, Needs Attention, links to organisation identity and related records.
- **Relationship & contacts:** relationship type/onboarding owner/start-date/provenance; organisation contacts drawn only from permitted org contact records (no private personal contacts/unapproved emails); relationship agreements/notes summary (if recorded; no confidential terms unless permitted).
- **Datasets & onboarding:** onboarding readiness stages, batch status/count, active drafts count, unresolved duplicate count, invitation counts by state (issued/accepted/revoked), import errors aggregate; **no batch item/candidate draft contents, tokens or candidate personal data**.
- **Usage & adoption:** active partner operations, engaged organisations/participants aggregate (small-cell suppression), response/adoption rates with explicit denominators and period; aggregate opportunities/assignments metadata if permitted; no candidate lists.
- **Outcomes & value:** aggregate outcomes/value measures with definitions (e.g. opportunities served, claims completed, response times, satisfaction if recorded); label unavailable/stale measures honestly; no invented values.
- **Commercial relationship:** proposal/commercial request state (e.g. pending COM-001 if linked), proposal-only label, future approved entitlements/billing; no payment/invoice/entitlement unless commercial model approved.
- **History & notes:** append-only notes, operational access suspensions/restores, onboarding follow-ups/issues, support and commercial events, audit timeline.

### Matters requiring attention (synthetic examples)

| Severity | Item | Destination / meaning |
|---|---|---|
| Warning | “SUP-004 partner-category case open (if linked and permitted)” | Support case minimal metadata; case-scoped visibility only |
| Warning | “COM-001 commercial request pending (if linked)” | Commercial request; proposal only, no payment/entitlement |
| Info | “4 drafts awaiting customer invitation/claim; 1 active batch” | Datasets & onboarding aggregate; customer-owned; no draft contents |
| Info | “Operational access active; onboarding checks complete” | Summary/onboarding; no action |

### Aggregate participation / activity

Synthetic fixture: 2 published opportunities, 1 partner batch, 4 partner drafts, 2 active members, 1 active representative (counts shown are synthetic examples); all candidate/draft/invitation details remain aggregate. Measures include denominators/period and unknown/unavailable states; no ranking of candidates or partners.

### Available operator actions

- Read permitted partner/relationship sections; link to Organisation 360 for identity/profile/people.
- **Existing controls preserved:** partner operational access suspend/restore (`partners.access`, currently Admin; reason+confirmation; scoped impact summary before action; enforced across relevant capabilities after prerequisite model correction); onboard assist create support case (`onboarding.assist`, Support/Admin); support manage (`support.manage`, Support/Admin); commercial request decision/proposal (`commercial.decide`/`commercial.propose`, Commercial/Admin; proposals only). Add append-only note is future concept requiring permission definition, not in Phase 1 if not approved.
- No ability to view/edit candidate drafts, batch items, invitations/tokens, shortlists, private enquiries or client reports; no impersonation.

### Restricted information

Candidate drafts/CVs/contacts, batch item identities, invitation tokens/recipients, shortlists/private enquiries, client report contents, evaluation bids/scores/notes/reports/nominees, confidential client names, private member contacts, partner contractual/financial terms unless approved, private Passports/evidence, payment data. Aggregate only for all candidate/draft/outcome counts.

### Related operational records

Organisation 360 (same entity), support cases (case-scoped), commercial requests, onboarding follow-ups/issues, incidents/notices if linked (future), evaluation/opportunity metadata aggregates where permitted, audit/notes. No draft/candidate records.

### History and audit

Operational access status changes (actor/reason/time/scope), partner onboarding stage/follow-ups, support/commercial events, relationship created/ended/held, append-only notes, sensitive reads/denials in production. Audit must show role/permission and scope, not candidate data.

### Role-based read-only or denied states

- **Admin:** full permitted partner/relationship view; operational access suspend/restore and onboarding/authority controls; no draft/candidate content.
- **Support:** partner/relationship read, onboarding assist and support case management; operational access control **read-only with permission note** (Admin-only in current permissions).
- **Commercial:** partner/relationship read + commercial proposals/decisions; no operational access/support mutation; commercial proposal only, no entitled payment.
- **No `partners.view`:** safe denial; no aggregate/relationship data; direct dataset links fail closed.

---

## 5. Individual Account 360 — Limited Operator Support and Account Administration

> **SUPERSEDED (30 December 2026):** This detailed multi-tab **Individual Account 360** concept is superseded by **`COU-OP-ALIGN-002-P3-REV-001`** ([decisions record](COU-OP-ALIGN-002-P3-REV-001-DECISIONS.md), decisions `D01`–`D06`). The Individuals Directory is now a search-first lookup facility with headline population indicators and a **compact Account Summary** (no Work Passport contents or multi-tab profile). Historical concept text below is preserved unchanged for audit traceability.

**Synthetic example:** Aline Ndayizeye (`aline`), public Work Passport active/public; public headline “Project Communications Specialist”; Burundi, Bujumbura; public work records: 3; public credentials: 1 (institution-confirmed degree); public skills: 4; public availability: open to consultancy; default synthetic fixture has no open applications counted for this account. Operator sees only this public/aggregate summary, never private Passport contents. Account status active in synthetic fixture (suspension/restoration state can be simulated).

### Static concept wireframe

```
+------------------------------------------------------------------------------------+
| Directory > Individuals > Aline Ndayizeye        [Synthetic example]   EN | FR    |
| Individual account · Active · Public Work Passport: active/public                 |
+---------------------------------------------------------------------------------+  |
| [Summary] [Account & access] [Passport & visibility] [Participation & activity]   |  |
| [Support & cases] [History & notes]                            Needs attention rail  |  |
+------------------------------------------------------------+----------------------+  |
| Summary: public headline/location · 3 public records        | i Public Passport    |  |
| 1 public credential · 4 public skills · availability        |   active/public      |  |
| Public-only aggregates; no private records/evidence/contacts | i No open support    |  |
| Support cases: linked minimal case metadata (if any)        |   case in fixture    |  |
+------------------------------------------------------------+----------------------+  |
| Existing controls: suspend/restore account (Admin, reason+   | Support read-only;   |  |
| confirmation, scoped impact); support case manage (Support/  | Admin suspend/restore|  |
| Admin); onboarding assist (Support/Admin). No profile edit. | Commercial: denied   |  |
+------------------------------------------------------------------------------------+
```

### Summary and status

Individual account identity (name, account type, public headline/location permitted), account status active/suspended, public Work Passport status/visibility (active/public vs private — visibility summary only), aggregate public record/credential/skill/availability counts. If the passport is private, show only status/visibility and never contents. No private contact fields, no private record/evidence data.

### Key sections

- **Summary:** status, public Passport status/visibility, aggregate public counts, Needs Attention, link to support cases.
- **Account & access:** platform account status, account type (individual; also organisation membership summary if any, linking to Organisation 360 without exposing private member data), suspension/restoration controls/history; no passwords/MFA/session/credential management.
- **Passport & visibility:** public/private status and visibility level summary; public section availability counts (work records, credentials, skills, availability); no private records/evidence/documents; no consent/visibility editing; no ability to publish/unpublish.
- **Participation & activity:** aggregate counts only: applications/open/withdrawn, saved opportunities, invitations/requests counts; no content, organisation names unless public/allowed, other-person data, evaluator notes or private messages. Default fixture: aggregate where available; do not fabricate missing metrics.
- **Support & cases:** account-linked support cases minimal metadata with visibility boundaries; support actions per permission; case details never include private Passport content by default.
- **History & notes:** account suspension/restoration events (actor/reason/time), onboarding/support actions, append-only operator notes (future permission concept), audit/sensitive reads/denials in production.

### Matters requiring attention (synthetic examples)

| Severity | Item | Destination / meaning |
|---|---|---|
| Info | “Account active; public Work Passport active/public” | Summary; no action |
| Info/empty | “No open support case linked to this account in synthetic fixture” | Support section; honest empty state |
| Warning (simulated state variant) | “Account suspended — restore requires reason and confirmation” | Account & access; Admin action; impact summary shows public discovery/workspace/share access effect without private contents |
| Missing/incomplete (future) | “Onboarding blockers: e.g. no active Passport / incomplete profile” | Onboarding support; aggregate/blocker only, no private content; assisted case action |

### Aggregate participation / activity

Synthetic fixture public summary: 3 public work records, 1 public credential, 4 public skills, availability open to consultancy; default account has no open applications recorded in fixture. Participation counts include definitions/period if displayed; no private passport content; no evaluations/rankings or other users’ data.

### Available operator actions

- Read permitted limited account summary/sections.
- **Existing controls preserved:** suspend/restore platform account (`accounts.suspend`, Admin only, reason+confirmation, scoped impact shown; restore with reason; current domain effects remove public discovery/workspace/share-grant access); support-case manage (`support.manage`, Support/Admin, no implicit access/evidence change); assisted onboarding case (`onboarding.assist`, Support/Admin, creates case only).
- **Not available:** viewing/editing private passport records/evidence/contacts, editing visibility/consent, impersonating, viewing credentials/documents, resetting passwords/changing roles, accessing evaluations/applications content, deleting accounts (not in current domain scope). Future account deletion/export/privacy-rights workflows require separate authority/design.

### Restricted information

Private email/phone/address/date of birth (beyond approved public fields), private Passport contents, private work records/evidence/documents, private credentials, consent/visibility settings, authentication credentials/sessions, applications/confidential interactions, evaluation/bid content, support notes beyond case metadata, other people’s data. Operator never sees or changes these.

### Related operational records

Support cases (account category or linked), onboarding case/blockers, account status/suspension audit, organisation membership summaries linking to Organisation 360 if any, audit/notes. No private Passport/application records.

### History and audit

Suspension/restoration with actor/reason/time/outcome, support/onboarding actions, notes, sensitive-read and denied-action logs in production; immutable/append-only; public visibility change effects recorded as reason/outcome, not private content.

### Role-based read-only or denied states

- **Admin:** can view limited Account 360; suspend/restore with confirmation/reason; support/onboarding actions as role permits.
- **Support:** can view account summary/passport status/aggregates and manage support/onboarding cases; account suspend/restore **read-only with permission note** (“Requires Platform account suspension authority”).
- **Commercial:** no `accounts.view` → safe denial/no account data; even if future permission granted, only limited summary, no private contents.
- **Out-of-scope/direct URL:** fail closed; no partial private fields in DOM/response; denied attempts logged in production design.
