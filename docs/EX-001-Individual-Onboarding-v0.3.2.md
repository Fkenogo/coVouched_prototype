# EX-001 Individual Onboarding & Work Passport Journey — v0.3.2 handover

## START-01 baseline
- Prototype `main` = `fefcca325660d942fb71cd10d031a81f8602c47f` (PR #6, public landing v0.3.1, merged with the user's explicit approval). Branch `feat/individual-onboarding-v032` cut from it; merge-base = main.
- Product repo read-only, `main` `b8c3c276d5c7b22a799b59a938bbd40e27402481`.
- Unrelated working-tree changes preserved and **not** committed: `dev-dist/sw.js` (modified), `package-lock.json` and `.claude/` (untracked).
- Candidate SHA: the PR head (quoted exactly in the PR description).

## Journey trace: what was wrong, what changed
| Step | Before | Now |
|---|---|---|
| Registration | Name/email inputs were `defaultValue` and discarded; always signed in as the seeded Jeanne; no validation; Back went to the account form only | Controlled inputs with inline validation (EN/FR); the entered name and email become the demo registrant account and show in the header and demo bar; labelled "Prototype only: no password, no email sent"; Back to Home; step 2 shows "Account created for …" |
| Returning / repeat | Always re-entered Jeanne; an active passport showed the finished banner at once | Same email (case-insensitive, or any seeded persona's email) → "This email already has a demo account" with Continue (to workspace if active, to the draft if not) or Use a different email. A different email while a registrant exists → explains the one-registrant limit and offers "Clear it and register as new" (clears only that registrant's passport, records, requests, share links; no other persona touched) or Keep it. No full demo reset needed |
| CV import | Fixed list, no way to drop a record, unvalidated save, stayed on the CV page, only 4 engagement types, no qualification extracted | Remove any extracted record, all 8 engagement types selectable, flagged uncertain fields kept visible, per-record validation before save, double-save guard, Back to passport, saved banner → "Review my draft passport" (also sets the headline from the CV for a new registrant). Samples now include a qualification (`learning`). A note explains sample CVs belong to fictional people |
| Manual entry | Employer required for every record; new records defaulted to **Public** | Employer optional for consultancy, freelance, project, volunteer, learning (stored as "Independent / self-directed"); employment, contract and internship still need one. Records default to **Private**, with a hint. Draft records can be edited and deleted (inline confirmation); records with verification activity cannot be deleted |
| Trust | Invite verifier existed but nothing explained it; pre-activation the invite button was disabled without a reason | "How confirmation works (optional)" explainer (record-level, plain language, connection ≠ verification, verification vs endorsement vs recommendation are separate); invite modal repeats it; pending / confirmed / declined / clarification requested / expired / cancelled shown per record; draft records explain that requests open after activation |
| Visibility & activation | Modal with **Public preselected** and no preview | Passport preview listing every record with a per-record Public/Private toggle and a live "N public · M private" count; "always private" list; **no preselected choice** — Activate is disabled until Public or Private is chosen; warning if Public is chosen with no public record; Back to editing. Verification explicitly optional/later |
| First dashboard | Straight to suggestions | "Your next steps" panel: complete passport, ask someone to confirm (optional), review requests, discover people, find collaborators, share selected records. Each item states why it is shown. No scores, ranks, counts of followers or feeds. A one-line "Your passport is active" confirmation after onboarding |
| Landing | Hero example was static copy (showed a document-supported qualification that is private in the real fixture); copy said "public, shared by link or private" | Hero card is rendered from the **same authorised public projection** the "Open the example passport" link opens (3 public records; private credential absent; confirmed vs self-declared from real evidence). Copy now says public or private activation, plus selected-record sharing by link later |

## Files
New: `src/domain/onboarding.ts` (registerDemoAccount, resetRegistrantSlot, removeWorkRecord, setPersonHeadline, summariseVisibility, isValidEmail), `src/components/PassportOnboarding.tsx` (trust explainer, invitation chips, build card, activation preview), `src/components/NextStepsPanel.tsx`, `src/domain/__tests__/onboarding.test.ts`.
Changed: `src/App.tsx`, `src/domain/{types,transitions,index}.ts` (optional `registrant`; `ORG_OPTIONAL_TYPES`), `src/public/{PublicFlows,PublicSite,PublicPages,PublicSections}.tsx`, `src/views/{MyPassportView,CvImportView,ForYouView}.tsx`, `src/components/{WorkRecordFormModal,AppShell,DemoControlsBar}.tsx`, `src/services/cvExtraction.ts`, `src/i18n/{dictionary,publicSite}.ts`.

## Verification
- `npx tsx --test src/domain/__tests__/*.test.ts`: 84 pass, 0 fail (8 new onboarding tests: registration carries name/email; repeat registration is "returning"; seeded-email returning and slot-in-use; registrant reset leaves other personas intact; employer optional only for independent types; removal blocked once verification exists; private records never reach public search, including after a Public activation).
- `npm run lint` (tsc): clean. `npm run build`: success.
- Browser (Playwright, scripted end to end, plus in-app browser spot checks), zero console/page errors, no horizontal overflow at 1280 or 390:
  - Desktop CV path: empty-form validation → register → CV import → remove a record → blank role blocked → save → draft passport → preview → activation blocked until a choice → Private activation → invite confirmation (pending shown) → dashboard checklist → sign out → repeat email (returning, passport retained) → different email (slot notice) → public example passport still opens.
  - Mobile manual path: volunteer record with no employer → delete confirm/cancel → preview → toggle a record Public → Public activation → dashboard → Discover.
  - French: validation, registration, activation preview.
  - Existing workspace navigation unaffected (all persona/workspace code untouched; only the shared passport view, For You and CV import changed).
- Screenshots: `screenshots/individual-onboarding/` (01–20).

## Founder walkthrough (3 minutes)
1. Open the preview, **Create your free Work Passport**. Submit empty to see validation, then enter any name and email.
2. **Import a CV** → load the French sample → Remove one record → fix anything flagged → *Save as private drafts* → *Review my draft passport*.
3. On My Passport: open *How confirmation works*, **Add a record** → type Freelance, leave the employer blank, save.
4. **Preview & activate**: toggle one record Public; note Activate is disabled until you choose Public or Private; activate.
5. Invite someone to confirm a record → see the *pending* chip. Open **For You** → *Your next steps*.
6. Sign out → Create passport again with the same email (returning notice) and with a different email (one-registrant notice).
7. Home page: the hero card now matches *Open the example passport*.

## Limitations (deliberate, for review)
- Registration and sign-in are simulated; the prototype keeps **one** new-registrant account at a time (persona slot `jeanne`), cleared only by "Clear it and register as new" or Reset demo data. Multi-user accounts need a real backend.
- Confirmation requests can only target the seeded verifier personas; the other side (a verifier's inbox) is the existing Requests view. Declined/clarification states are displayed when they occur but are only reachable by signing in as the verifier.
- Sample CVs are bundled fictional files; no real upload or parsing.
- Reloading mid-onboarding drops the guidance banner (state is kept; the banner is session-only).
- Public/Private are the only passport activation options; link sharing is per selected record via Share & Privacy.
