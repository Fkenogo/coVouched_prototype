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

## Route & Workspace Map

- **Public & Visitor**: `Discover` (landing, search, filters), `Public Passport` (public records, attributed evidence, collaboration enquiry with simulated sign-in).
- **Personal Mobile Bottom Nav / Sidebar**: `For You`, `My Passport`, `Discover`, `Requests`.
- **Account & Workspaces Menu**: `CV Import`, `Connections`, `Share & Privacy`, `Organisation Workspace`, `Partner Workspace`, `Settings & PWA`, plus Persona Switcher and In-App PWA Install.

## Seeded Synthetic Fixtures

- **People**: Aline Ndayizeye (Burundi), Daniel Okello (Uganda, partner operator), Grace Mutesi (Rwanda), Kevin Mwangi (Kenya), Mariam Niyonzima (Rwanda, invited verifier), Samuel Kato (Uganda, Cedar Bridge rep), Jeanne Habimana (Burundi, no active passport yet).
- **Organisations**: Cedar Bridge Communications (approved, Samuel has active scoped authority), Lakeview Project Studio (unclaimed), Horizon Skills Institute (approved, automatic verification disabled; cross-org access denied for Samuel), Northfield Talent Partners (synthetic partner staging), Great Lakes Civic Lab (declined claim with appeal path).

## Acceptance Walkthroughs (Checks A–P)

- **A**: Start as Visitor → Search & filter public passports → Open Aline or Grace → Verify private records/credentials/contacts are hidden.
- **B**: Switch to Jeanne → Add work record or preview visibility → Activate as Public or Private; verify overlapping roles do not inflate elapsed months.
- **C**: Open CV Import → Load synthetic French or English CV, test simulated error/retry, edit uncertain fields, save as private Self-declared drafts.
- **D & K**: Aline edits a confirmed record (creating v2 and moving v1's attestation to `Historical (prior version)`), or simulates expiry/revocation in `Requests` (`Demo lifecycle controls`). Switch to Mariam to confirm/decline/request clarification on scoped facts; confirm expired invitation is blocked.
- **E & L**: Switch to Samuel → Open `Organisation Workspace` → Confirm scoped record or issue offer in Cedar Bridge Communications → Suspend/Revoke Samuel's authority and verify Aline's record immediately loses active `Organisation-confirmed` status; verify Horizon Skills Institute shows `Access denied`.
- **F**: Switch to Grace → `Connections` → Send relationship request, endorse observed skill, write recommendation without public counts/scores.
- **G**: Switch between Grace and Kevin → Compare `For You` public-context suggestions, toggle personalisation, and exchange a `Collaboration enquiry`.
- **H**: Switch to Aline → `Share & Privacy` → Preview recipient view, create link + QR, test link, revoke link, and confirm live access is immediately blocked.
- **I & N**: Switch to Daniel → `Partner Workspace` → Confirm consent requirement before staging, resolve Jeanne's duplicate draft before sending single-use invitation → Switch to Jeanne to claim token `invite-jeanne-single-use-2026`; test wrong-person, reused, and expired token rejection.
- **J & O**: Switch EN/FR mid-form and compare fonts (`Instrument Sans + IBM Plex Sans`, `Geist`, `Bricolage Grotesque + Inter`) on mobile (`360–390px`) with collapsible demo bar and unobstructed bottom navigation.
- **P**: Toggle optional offline caching in `Settings & PWA`, inspect online/offline banner, and verify `Reset demo data` vs `Reset app cache`.
