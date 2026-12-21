# coVouched — Verified Work Passport Prototype (`coVouched-EX-001`)

Mobile-first interactive PWA prototype demonstrating the **coVouched** Verified Work Passport experience across English and French with deterministic synthetic data and browser-local persistence.

> **Simulation Notice**: All identities, organisations, CV extractions, verification invitations, share links, and partner batches are fictional and simulated locally. No production authentication, external CV service, cloud database, or API secret is connected.

## Institutional Workspaces & Shared Evaluation Experience — v0.3.0

Version: `coVouched-EX-001-v0.3.0`. Six workspace types share one institutional membership and evaluation foundation: **Personal**, **Organisation**, **Recruitment Agency**, **Academic Institution**, **Procurement Agency**, and **Operator Console**. Evaluations is embedded inside Organisation, Recruitment Agency, and Procurement Agency rather than standing alone as a separate workspace.

- **Workspace switcher**: Open the header **Account & Workspaces** menu to switch between all authorised workspace contexts; the sidebar shows only the active workspace navigation, institution name, and authorised role.
- **Journey A — Organisation HR (`Claudine Mukamana` · `Cedar Bridge Communications`)**: Shared five-step workflow (`CBC-HR-2026-03`), public discovery separated from private scores, evaluation matrix, candidate evidence review, reports & analytics, and partnerships. No record verification or offer-issuance authority.
- **Organisation Bidder (`Eric Mugisha` · `Kigali Advisory`)**: Private bid preparation inside Organisation workspace.
- **Journey B — Recruitment Agency (`Daniel Okello` · `Northfield Talent Partners`)**: Client assignments (`NTP-CLT-2026-05`), rich filters, evidence gaps, candidate evidence requests, private readiness estimates (never exposed to buyers/clients), client-safe shortlist sharing, and scoped partnerships.
- **Academic Institution (`Claudine Mukamana` · `Horizon Skills Institute`)**: Qualification verification queue, credential issuance (individual-controlled `private` by default), limited partnerships (`public_discovery_only`), and audit history.
- **Journey C — Procurement Agency (`Diane Uwase` · `Great Lakes Procurement Authority`)**: Formal five-step workflow over submitted nominees only (`GLPA-2026-014`); public discovery blocked, sealed financial envelope excluded, clarifications enforced before approval, and versioned reports preserved.
- **Operator Console (`Alex Nkurunziza`)**: Metadata-only evaluation oversight and platform operations, separate from institutional permissions.

See [docs/EX-001-Institutional-Workspaces-v0.3.0.md](docs/EX-001-Institutional-Workspaces-v0.3.0.md) for the full HOV-01 handover, verification results, screenshots, and Founder review items.

## Local Setup & Run

```bash
npm install
npm run dev
```

- Application runs on `http://localhost:3000`.
- Run automated domain tests: `npx tsx --test src/domain/__tests__/*.test.ts`
- Run TypeScript check: `npm run lint`
- Run production build: `npm run build`

## Reset Controls (Demo vs Cache)

- **Reset demo data** (in the collapsible top demo bar and Settings): Restores `covouched_demo_state_v1` in `localStorage` back to the initial deterministic fixtures without clearing cached app assets.
- **Reset app cache** (in the collapsible top demo bar and Settings): Unregisters active Service Workers and clears browser `Cache Storage` entries, forcing a clean reload without deleting your demo workspace data.

## Route & Workspace Map (`v0.2.4`)

- **Shared Workspace Switcher**: Switch between `Personal`, authorised `Organisation`, and authorised `Partner` contexts in the desktop sidebar or mobile `Account & Workspaces` drawer. Unauthorised workspaces render clean access-denied / no-workspace states with zero leaked records.
- **Personal Workspace**: `For You`, `My Passport`, `Discover`, `Requests`, `CV Import`, `Claim Partner Invitation` (two-step verify + draft review/correction before explicit activation; test tokens live inside the collapsible Demo controls bar), `Connections`, `Share & Privacy`, `Organisation Directory`, and `Settings & PWA`. Bottom mobile navigation appears strictly in Personal mode.
- **Organisation Workspace (`Samuel Kato` · `Cedar Bridge Communications`)**: `Overview` (operational counts), `Verification requests` (split into `Pending verification queue` and `Verification history (completed)`, plus `Request Detail` with source, version, renewal notice, facts shared, Confirm / Clarify / Decline, and representative authority), `Record offers` (preview, issue, pending & declined/accepted lists), `Directory & claims` (keeps Organisation navigation consistent while submitting claims like `Lakeview Project Studio` into pending review without granting authority), and `Representatives` (plain-language scope permissions & Admin-restricted notice).
- **Partner Workspace (`Daniel Okello` · `Northfield Talent Partners`, fictional recruitment agency)**:
  - `Overview`: Leads with **Discover** (eligible public Work Passports) and routes to **Saved profiles** and **Enquiries**, placing **Data onboarding** and its status in a secondary section while reinforcing that partners cannot verify claims or publish passports for candidates.
  - `Discover`: Reuses public-only search and passport projections with filters, match reasons, record-level evidence/source/scope/date details, shortlist save/remove, and purpose-specific private enquiry actions. Unclaimed drafts and private records/contacts remain excluded.
  - `Saved profiles`: Private, workspace-scoped shortlist for a fictional recruitment assignment (explicitly marked as a proposed experience for Founder review; zero rankings, scores, or ATS pipelines) with add/remove and empty states.
  - `Enquiries`: Purpose-specific private enquiries with live candidate accept/decline reflection from Personal `Requests` and strict contact privacy.
  - `Data onboarding`: Authorised-source batch staging wizard (consent/notice gate + separated error simulator) and private draft review with side-by-side duplicate resolution.
  - `Invitations & retention`: Single-use invitation status tracking (zero reusable tokens exposed in normal operator UI; blocked actions disabled & explained) and draft retention/deletion controls, strictly isolated from `Rift Valley Staffing Hub`.

## Seeded Synthetic Fixtures

- **People**: Aline Ndayizeye (Burundi), Daniel Okello (Uganda, partner operator), Grace Mutesi (Rwanda), Kevin Mwangi (Kenya), Mariam Niyonzima (Rwanda, invited verifier), Samuel Kato (Uganda, Cedar Bridge rep), Jeanne Habimana (Burundi, no active passport yet).
- **Organisations**: Cedar Bridge Communications (approved, Samuel has active scoped authority without Admin representative-management rights), Lakeview Project Studio (unclaimed), Horizon Skills Institute (approved, cross-org access denied for Samuel), Northfield Talent Partners (fictional recruitment agency, Daniel's partner workspace), Rift Valley Staffing Hub (isolated second partner), Great Lakes Civic Lab (declined claim with appeal path).

## Acceptance Walkthroughs (Checks A–P & v0.2.4)

- **A–H, J–M, O–P**: Preserved across EN/FR, font presets, versioned evidence lifecycle, scoped verification, share link revocation, and PWA cache/demo resets.
- **E & L (Cedar Bridge Organisation Walkthrough)**: Switch to `Samuel Kato` → inspect `Pending verification queue` (`Grace Mutesi`) and `Verification history` (`Aline Ndayizeye`) → record Confirm/Clarify/Decline on `Grace Mutesi`, inspect `Record offers` (`Kevin Mwangi` pending & `Grace Mutesi` declined), submit an unclaimed claim for `Lakeview Project Studio` inside `Directory & claims` (remains non-authoritative), verify plain-language permissions in `Representatives`, and simulate authority change via Demo Bar `Sim Cedar Rep`.
- **Partner Recruitment & Onboarding Walkthrough (`v0.2.4`)**: Switch to `Daniel Okello` → start in `Overview` → open `Discover`, filter public passports (confirming `Jeanne Habimana` is excluded while unclaimed), open `Grace Mutesi`, save her to `Saved profiles`, and send a purpose-specific private enquiry → switch to `Grace Mutesi` → open `Requests` and Accept/Decline → switch back to `Daniel Okello` → confirm updated status in `Enquiries` without private contact exposure → resolve Jeanne's duplicate in `Data onboarding`, send her invitation in `Invitations & retention`, claim `invite-jeanne-single-use-2026` as `Jeanne`, activate as `Public`, and confirm Jeanne now appears in Partner `Discover`.

## Operator Console — v0.2.5

Select **Alex Nkurunziza (Platform Operator)** in demo controls. The Operator Console
provides global account access controls, a simulated incident and release register,
a platform maintenance notice, proposed commercial services and an action audit trail.
Enter a reason to perform an action. Suspend Aline and check public Discover, then
restore her access. Switch to another persona to confirm the console is unavailable.
The core passport remains free and paid proposals do not influence discovery or evidence.

All actions use browser-local synthetic state. Release controls do not deploy software,
incidents are not live telemetry, and catalogue listings do not process payments.
Production operator identity, server-side authorization, immutable audit, monitoring,
billing and release controls require separate engineering and security review.

Run `npx tsx --test src/domain/__tests__/*.test.ts`, `npm run lint`, and `npm run build`.

## Operator Console — v0.2.6

Select **Alex Nkurunziza** in Demo controls to open the platform-wide console.
The console is separate from Personal, Organisation and Partner workspaces.

| Area | Demonstrated capability |
| --- | --- |
| Overview | Synthetic platform counts and maintenance notice |
| Users & Access | Suspend/restore user access and manage operator staff roles |
| Organisations | Review claims, then separately grant scoped representative authority |
| Partners | Read partner directory and workspace scope |
| Onboarding | Inspect passport, claim and partner batch readiness |
| Usage & Analytics | Counts derived from current demo records |
| Commercial | Review service proposals and optional listings/prices; core stays free |
| Support | Triage synthetic cases |
| Platform Health | Review incidents and simulate a staged release |
| Audit | Review recorded operator actions, actors and reasons |
| Configuration | Pause/resume new partner batch staging |

### Walkthrough

1. As Alex, suspend Aline with a reason. Confirm she disappears from public discovery, then restore access.
2. Submit a Lakeview claim from the individual directory. As Alex, approve it in Organisations, then grant the claimant verification scope. Approval alone grants no workspace authority.
3. Select Maya Niyonzima to triage a support case. Select David Mugisha to review a commercial request. Their available menus and actions differ.
4. As Alex, pause partner onboarding in Configuration. Confirm new batch staging is blocked for Daniel, then resume it.
5. Review Audit after each change. Switch to an individual to confirm the console is unavailable.

All identities, records, permissions, metrics and actions are browser-local simulations. Commercial approval creates no payment or entitlement. Health and release actions do not monitor or deploy services. Production authentication, server-side authorisation, immutable audit, billing, telemetry and deployment controls remain separate work.

Verification used `npm run lint`, `node --import tsx --test src/domain/__tests__/*.test.ts` and `npm run build`.

## Operator Console — v0.2.7 reconciliation

Version: `coVouched-EX-001-v0.2.7`. This revision turns the console into a grouped platform-operations workspace while preserving the Personal, Visitor, Organisation and Partner journeys.

### Console navigation

- **Desktop**: grouped sidebar with `Operations` (Overview, Onboarding, Analytics), `Access` (Platform accounts, Operator directory), `Network` (Organisations, Partners), `Services` (Support, Commercial) and `Platform` (Health & release, Configuration, Audit).
- **Mobile**: compact horizontal operator navigation at narrow widths.
- **EN/FR** language switching, existing visual identity, PWA behaviour and demo resets are preserved.

### Demonstrated capabilities

- **Operators vs platform accounts**: separate operator directory and detail; 23 delegated read/action permissions across 12 console areas; role templates (`admin`, `support`, `commercial`); reason required; self-change blocked; grants the actor does not hold blocked; last administrator protected; operator enable/disable controls console access.
- **Platform accounts**: search by name/role/city/sector, country/status/passport filters, 4-per-page pagination over 10 synthetic accounts, account detail with workspace associations and related cases, suspension/restoration with confirmation and reason; audit recorded.
- **Organisations**: searchable list and detail with identity/claim status, claim history and supporting information, onboarding readiness and blockers, permitted review/claim actions, related cases and audit; directory approval, representative authority and operational access stay separate.
- **Partners**: searchable list and detail with workspace status, authorised representatives, onboarding progress/blockers, aggregate batch/invitation activity, support and commercial requests, permitted access-management actions; partner operational-access suspension is enforced in domain projections and commands.
- **Onboarding**: separate individual, organisation and partner views showing stage, blockers, responsible party and next permitted action; assisted onboarding opens a synthetic support case without changing consent, claims, visibility or passports.
- **Overview and analytics**: actionable overview cards link to permitted views; reporting periods `All records`, `Last 90 days`, `Last 30 days` around synthetic reference date `2026-12-19`; rates show explicit denominators for passport activation, verification completion, organisation claim processing, partner invitation acceptance and private enquiry responses; support backlog and age shown; unavailable measures labelled.
- **Support, commercial, health**: case detail with assignment, notes, escalation and resolution (no implicit access/evidence changes); commercial requests remain proposals with free core; simulated incidents and release readiness retained.
- **Audit and configuration**: searchable audit with actor, target, scope, time, reason and outcome; configuration changes show current value, proposed value, impact and confirmation; pausing new partner onboarding preserves existing batches, drafts, invitations, accounts, claims and evidence.
- **Privacy**: private passport contents, private contact details and confidential evidence stay outside operator views; operators cannot impersonate candidates or representatives, publish private passports or alter verification evidence.

### Walkthrough

1. As **Alex Nkurunziza**, open **Platform accounts**. Filter/search and page through accounts; open **Peter Otieno** (suspended), restore with a reason and confirmation, then confirm the audit entry in **Audit**.
2. Open **Operator directory**: selecting Alex shows self-escalation and last-administrator notices; permissions cannot be changed on self. Select **Maya Niyonzima** to confirm narrower menus and read-only account detail.
3. Submit a **Lakeview Project Studio** claim as **Grace Mutesi** in Organisation Directory; as Alex approve it in **Organisations** and confirm no representative authority is granted; grant authority separately in the same detail view.
4. Open **Partners** to inspect Northfield aggregate activity; in **Configuration** pause new partner batch onboarding with reason + confirmation, confirm existing records are preserved and the partner view shows the blocker, then resume.
5. Open **Support**, escalate SUP-001 with reason + confirmation, and confirm account access and evidence are unchanged. Open **Onboarding** and create an assisted case for a blocked individual.
6. Open **Analytics** and switch periods; confirm explicit denominators and labelled unavailable data. Open **Audit** and search by action, actor, target or reason.

### Screenshots

Saved under `screenshots/operator-console/`: desktop EN overview, accounts, account restore confirmation, operators, organisations, partners, onboarding, analytics, support, commercial, health, configuration, audit and audit recorded; desktop FR overview; mobile EN overview and mobile FR overview/accounts.

### Verification

- `npx tsx --test src/domain/__tests__/*.test.ts` (33 passed)
- `npm run lint`
- `npm run build`

Full baseline, capability classification, limitations and proposed Founder decisions are in [`docs/EX-001-Operator-Console-Reconciliation-v0.2.7.md`](docs/EX-001-Operator-Console-Reconciliation-v0.2.7.md).


## Work Passport Evaluation Engine — v0.2.8 (`coVouched-EX-001-v0.2.8`)

See [docs/EX-001-Evaluation-Engine-v0.2.8.md](docs/EX-001-Evaluation-Engine-v0.2.8.md) for full scope, verification notes, limitations, and open Founder decisions from `coVouched-EV-001`.

- **Buyer / Procurement workspace**: Switch to **Diane Uwase** (Buyer · Chair · GLPA), **Hassan Ndayishimiye** (Evaluator), or **Solange Iradukunda** (Approver). Review `GLPA-2026-014` (`4 × 64 ÷ 100 = 2.56` illustrative arithmetic, Grace Mutesi 21-month shortfall vs 24-month threshold, missing mandatory registration gap for Nyanza Infrastructure Partners, sealed financial envelopes), `GLPA-2026-019`, `GLPA-2026-007`, and draft `GLPA-2026-021`.
- **Private Bidder workspace**: Switch to **Eric Mugisha** (Bidder · Kigali Engineering Advisory) to manage bid exercises, nominees/alternatives, private notes, readiness self-checks, buyer clarifications, and authorised snapshot submissions. Switching to **Evaluations** displays access denied.
- **Candidate requests**: Switch to **Grace Mutesi** or **Aline Ndayizeye** and open **Requests** to respond to scoped evaluation evidence/share requests with no panel notes or competitor bids exposed.
- **Operator oversight**: Switch to **Alex Nkurunziza** and open **Evaluations** for metadata-only counts, statuses, rubric/report versions, audited governance flags, and unapproved commercial proposals.
