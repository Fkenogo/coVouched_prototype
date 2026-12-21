# EX-001 Public Landing & Visitor Experience — v0.3.1 handover

## START-01 baseline
- Prototype main = origin/main = `aa28b7e6180c082f9d06585e21fdb5390718a9fa` (PR #5 merged, v0.3.0). Branch `feat/public-landing-v031`, merge-base = main.
- Product repo read-only, main `b8c3c276d5c7b22a799b59a938bbd40e27402481`.
- Unrelated working-tree changes preserved and not committed: `dev-dist/sw.js` (modified), `package-lock.json` (untracked).
- Candidate SHA: see PR head.

## What changed
Signed-out visitors (`activePersona === 'visitor'`) now see a public website instead of the workspace shell. Signed-in personas keep the existing AppShell and six-workspace model unchanged.

Changed/new files: `src/App.tsx`, `src/i18n/dictionary.ts` (sign-out label), `src/i18n/publicSite.ts` (EN/FR copy), `src/components/OnboardingBanner.tsx`, `src/public/{PublicSite,PublicPages,PublicSections,PublicFlows,PublicUi}.tsx`, `screenshots/public-landing/*`.

## Public routes (hash-based)
`#/` Home · `#/individuals` · `#/institutions` · `#/how-it-works` · `#/explore` (existing Discover, public only) · `#/passport/:id` (public passport) · `#/register` · `#/register/institution` · `#/sign-in`.

## CTA destinations
- Create free Work Passport → `#/register` (simulated account) → draft (CV import or manual, as demo registrant Jeanne) → existing activation modal with Public/Private → "Continue to my workspace" (For You). Banner guides the 3 steps.
- Get started as an institution → `#/register/institution`: type → find/register → authority explanation → simulated entry into only the matching workspace (Organisation/Academic: Claudine; Recruitment: Daniel; Procurement: Diane).
- Sign in → persona list; returns to the viewed passport when sign-in started from an enquiry. Sign out → `#/`.
- Explore passports → public discovery; private enquiry requires sign-in.
- Prototype controls (existing demo bar) are in a separate collapsible strip, collapsed by default; Operator Console reachable via Sign in › Platform or the bar.

## Co-verification
Not a separate flow in the prototype beyond Connections + peer verification invites; the public pages carry an explicitly labelled illustrative interactive example (no data saved).

## Verification
- `npx tsx --test src/domain/__tests__/*.test.ts`: 76 pass, 0 fail. `npm run lint`: clean. `npm run build`: success.
- Browser (Playwright + in-app browser): fresh visit, all public pages, individual and institution flows (all four types), sign in/out, enquiry sign-in return, operator persona, EN/FR, desktop 1280 and mobile 390 (no horizontal overflow). Zero console/page errors in the screenshot run.
- Screenshots: `screenshots/public-landing/` (01–16).

## Limitations
- Registration/sign-in are simulated; registrant is always Jeanne, and if her passport is already active the banner shows the finished state (use Reset demo data).
- Hero example card is static fictional copy; Aline's qualification there is shown as document-supported although her real fixture credential is private, so the opened example passport differs slightly.
- Visitor claim-token demo still opens the old shell view.
- Public Discover reuses existing view/copy as is.

## Next
Founder review of the public landing, then individual registration and Work Passport creation.
