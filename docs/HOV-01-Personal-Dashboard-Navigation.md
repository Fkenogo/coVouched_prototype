# HOV-01: Personal dashboard and navigation correction (PR #7)

- **Repository / PR:** Fkenogo/coVouched_prototype, PR #7, branch `feat/individual-onboarding-v032`
- **Starting SHA:** `88bfe7eaf8366383525c1abe93a5b5b52e9010ca` (reviewed candidate). `origin/main` `fefcca325660d942fb71cd10d031a81f8602c47f`, merge base equal to main, no other open PRs.
- **Ending SHA:** the head of PR #7 after this correction (quoted exactly in the PR comment and the hand-back message; a document cannot contain its own commit id).
- **Preview:** local only, `http://127.0.0.1:4180/#/register`, a production build of the ending SHA. Not deployed.
- **Product repo:** read-only, untouched. Unrelated local files (`dev-dist/sw.js`, `package-lock.json`, `.claude/`) preserved, not committed.

## What changed

1. **Welcome / how it works.** Registration is unchanged and still lands on the welcome dashboard with *Create your Work Passport*. The expanded explanation now opens with the value of one growing Work Passport, then four areas (employment history; projects and practical experience; skills, qualifications and supporting evidence; sharing when opportunities arise) and a "You stay in control" block: private by default, confirmation optional and asked record by record, records without it stay self-declared, nothing is called verified unless confirmed or supported. EN and FR.
2. **Personal navigation (all personal personas, desktop and mobile).** CV Import, Organisation Directory and Claim Partner Invitation are gone from the sidebar, the mobile bottom bar and the account drawer. One shared definition (`personalNavIds`) drives all three. A brand-new account (no passport yet) sees only For You, My Passport, Discover and Settings; Requests, Connections and Share appear once a passport exists. Route guard `resolvePersonalRoute`: `org-directory` is retired and redirects to My Passport with an explanation; `claim-invite` opens only from a direct invitation (demo claim token or the invitation link inside passport creation), otherwise returns to the dashboard with an explanation; `cv-import` is not reachable before the passport is started.
3. **CV import** is a choice inside Create your Work Passport (and My Passport while drafting). Synthetic import, correction, validation and private drafts are unchanged. Saving now leads straight to the draft passport review. Manual entry remains.
4. **Progressive organisation directory.** New `OrganisationPicker` in record entry and CV-import rows: search as you type; select an existing entry; or add a new one. A new entry is added once to the shared library as **unclaimed**, with a notice that adding it gives no authority to manage it or verify records. Names are normalised (case, punctuation, accents, legal suffixes) so obvious duplicates are reused. Unclaimed, claim-under-review and claimed-and-verified are labelled distinctly. An empty library is handled. Institutions keep their claim journey in their own workspace Directory tab; no directory administration is exposed to personal users.
5. **Connections** is now three lists: Connected Work Passports, Suggested connections (each states its shared context: shared organisation from public records, shared sector, or a prepared suggestion) and Pending requests (incoming accept/decline; outgoing awaiting). Entries link to the Work Passport only when the viewer is authorised; otherwise "Work Passport not shared with you". Helpful empty states. The request form and the endorsement and recommendation forms are removed from this page.
6. **Actions on the viewed Work Passport** (`PassportRelationshipPanel`): request a connection, endorse a skill, write a recommendation, with accept/decline for an incoming request. Self-requests, duplicate or reverse-duplicate requests, self-endorsement and repeat endorsements are prevented in the domain layer. Connection, endorsement, recommendation and verification remain separate, and a note says so. No scores, counts or rankings.

## Changed files
Domain: `src/domain/personalWorkspace.ts` (new), `transitions.ts`, `projections.ts`, `index.ts`. Components: `OrganisationPicker.tsx`, `PassportRelationshipPanel.tsx` (new), `AppShell.tsx`, `WorkRecordFormModal.tsx`. Views: `WelcomeView.tsx`, `ConnectionsView.tsx` (rewritten), `PublicPassportView.tsx`, `CvImportView.tsx`, `MyPassportView.tsx`. Other: `App.tsx`, `src/public/PublicSite.tsx`, `src/i18n/auth.ts`, `src/i18n/connections.ts` (new). Tests: `src/domain/__tests__/personalWorkspace.test.ts` (new). Screenshots: `screenshots/personal-dashboard-navigation/` (23).

## Tests and results
- Domain tests: **101 pass, 0 fail** (was 89; 12 new for navigation, route guard, directory search/normalisation/reuse/unclaimed, connection rules, overview, private-passport exposure, endorsement rules). `npm run lint` (tsc) clean. `npm run build` OK.
- Browser run (Playwright, desktop 1280, mobile 390, EN and FR): every check passed, **0 console errors**, no horizontal overflow. The registration journey from the previous review was re-run and still passes.
- Evidence: registration lands on welcome; how-it-works shows the four areas; new user sees no misplaced menu items; Aline, Grace and Kevin have the same corrected navigation; CV import reached through passport creation and leads to draft review; organisation added then reused with no duplicate; empty directory and unclaimed/verified states; institutional Directory tab and claim controls remain for Samuel; Connections shows connected, suggested (with reasons) and pending; request, endorse and recommend work from the viewed passport; duplicate request shows pending; no actions on one's own passport; private passports are not linked or suggested (domain test).

## Remaining limitations
- Still one registrant account at a time; the digest is non-cryptographic and simulated.
- Institutional claim uses the existing evidence-note claim and operator review. A full claim-invitation flow (inviting an unclaimed organisation to claim) is **not** built and no invitation is sent; adding an organisation or inviting grants no authority.
- Suggestions use simple signals (shared organisation in public records, shared sector, prepared suggestions) and are deterministic synthetic data.
- Seeded connected people without a passport (for example Mariam) show "not shared with you".
- Retired-route redirect is verified in unit tests and in code; the UI has no longer any link that reaches it.
- Detailed Work Passport creation (date of birth, telephone, education, languages, evidence) is still deferred to the next review, as directed.

## Review and merge status
Author-verified only. Not independently reviewed. **Not merged, not deployed.** Next owner: Technical Lead review of the exact candidate, then Founder preview.
