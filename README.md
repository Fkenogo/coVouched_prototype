# coVouched — Verified Work Passport Prototype (`coVouched-EX-001`)

Mobile-first interactive PWA prototype demonstrating the **coVouched** Verified Work Passport experience across English and French with deterministic synthetic data and browser-local persistence.

> **Simulation Notice**: All identities, organisations, CV extractions, verification invitations, share links, and partner batches are fictional and simulated locally. No production authentication, external CV service, cloud database, or API secret is connected.

## Local Setup & Run

```bash
npm install
npm run dev
```

- Application runs on `http://localhost:3000`.
- Run automated domain tests: `npx tsx --test src/domain/__tests__/coVouched.test.ts`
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
