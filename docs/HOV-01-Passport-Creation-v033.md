# HOV-01 — Ongoing Work and Date Precision Correction (EX-001, v0.3.3)

Synthetic prototype only. **Not merged, not deployed. Next owner: Technical Lead.** Founder acceptance is not claimed. Earlier handovers follow as history.

## START-01 receipt
- Recorded before editing (2026-12-22): HEAD and `origin/feat/passport-creation-v033` = `bff06fdc190b54b5e58da142b20aa47acc0b5e7f`; `origin/main` = merge base = `fa8ba041d208e36e70809a8cc43f9eb45fd1fbf8`; one worktree; PR #8 the only open PR. No baseline change to reconcile.
- Unrelated local items, left uncommitted: `dev-dist/sw.js`, `package-lock.json`, `.claude/`.

## Candidate
PR #8, branch `feat/passport-creation-v033`. Ending SHA and preview build are quoted in the PR comment.

## Ongoing work
One shared control (`EndDateField` in `src/components/DatePickers.tsx`) in the record form (add and edit), CV review, invitation claim, partner batch wizard, partner draft editor and organisation record offer.
- It sits before the end date. When ticked, the end inputs are replaced by a note that the work continues.
- Summaries show "Present" / "Aujourd’hui".
- A typed end date returns if the box is unticked before leaving the form. No ongoing record, draft or offer stores one.
- Completed work needs an end year. Claim, partner staging, invitation sending and offers did not check this before; they do now.

## Date precision and duration
- `YYYY` and `YYYY-MM` are stored as typed. No month is invented.
- A total counts only months that are certain, once each. A year-only start adds nothing. A known start with a year-only end adds the start month.
- When anything is left out, the total reads "At least N months of work", or "Total not calculated" when nothing is certain, with the reason beside it.
- Months after the reference date (2026-12-19 in the demo) are not counted.
- Shown on Discover, passport details, My Passport, partner views, institutional candidate summaries, procurement criteria and experience-criterion rationales.

## Decisions for the Technical Lead
Evaluation rules are unchanged, apart from no longer counting future months.
1. A year-only record still adds nothing to a threshold, so a candidate can show `partly_met` or `not_evidenced` only because months are missing. The rationale now says so. Should such cases go to manual review instead?
2. The institutional "minimum relevant months" filter still compares the certain months, so it can hide a candidate whose total is incomplete, with no notice. Should it keep them and flag them?

## Privacy regression
The visibility gates in `passportPublic.ts` and `institutional.ts` are unchanged. New tests show a private record changes neither the public total nor its precision, and the browser journey shows a record made private leaves the public total. Earlier privacy tests and journeys pass.

## Verification
- `npm run lint` clean; 154/154 domain tests; `npm run build` succeeds.
- Browser, EN and FR, desktop and mobile: ongoing and year-only journey 104/104; other forms (offer, partner wizard and draft, claim, CV review) 52/52; acceptance 34/34 in each; skill picker 48/48; invitation claim 16/16; sign-in, CV import, Connections and workspaces 40/40.
- Institutional organisation claim and partner drafting: passed (EN desktop).
- The old-draft check in the acceptance journey still writes a previous-format draft to storage to test migration.
- Screenshots: `screenshots/ongoing-and-dates/`.

## Changed
`src/components/`: `DatePickers`, `ExperienceTotal` (new), `WorkRecordFormModal`, `PassportOnboarding`. `src/domain/`: `evidence`, `evaluation`, `evaluationTypes`, `projections`, `institutional`, `institutionalTypes`, `transitions`, `__tests__/workDates.test.ts` (new). `src/i18n/`: `passportRefine`, `passportCreation`. `src/public/PublicSections`. `src/views/`: CV import, claim, partner, organisation, My Passport, public passport, Discover, share, requests, evidence drawer, institutional and procurement workspaces.

## Known limitations
- A year-only range such as 2019–2021 adds no months, although some of that time was certainly worked.
- A start date in the future can still be entered; it is not counted.
- Data lives in the browser only.

## Review and acceptance
Implementation verification only. No independent review of this revision has run; it touches institutional evaluation wording and summaries. Technical Lead review and Founder acceptance are pending.

---

# HOV-01 — Final Work Passport Refinement and Skills Taxonomy Reuse (EX-001, v0.3.3)

Synthetic prototype only. **Not merged, not deployed. Stops for Technical Lead review.** Founder acceptance is not claimed. Earlier handovers follow as history.

## START-01 receipt
- Checked before editing: HEAD and `origin/feat/passport-creation-v033` = `0fb6238b843f3dccafa33ccef950bcd1578dc539`; `origin/main` = merge base = `fa8ba041d208e36e70809a8cc43f9eb45fd1fbf8`; one worktree; PR #8 the only open PR.
- Unrelated local items, left uncommitted: `dev-dist/sw.js`, `package-lock.json`, `.claude/`.
- The receipt was verified before editing and written down here at handover.

## Candidate
PR #8, branch `feat/passport-creation-v033`. Ending SHA and preview build are quoted in the PR comment.

## What changed
1. **Skills:** Tanova names, aliases, categories and related links are added to the ESCO suggestions. Source, licence, exclusions and changes: `docs/SKILL-TAXONOMY-NOTICE.md`.
2. **Related skills** are offered under the picker and added only on selection.
3. **No-passport personas** (`hr`, `buyer`, `buyer-evaluator`, `buyer-approver`, `bidder`) now see a plain empty state in My Passport. No passport is created for them.
4. **Label:** the skills field no longer says "comma-separated".

## Privacy checks
Skill and record consumers reviewed: Discover cards and filters, public passport, Connections, endorsement suggestions, share links, partner views, institutional discovery, shortlist and evaluation evidence. Two gaps found and fixed:
- A passport that is private or unpublished still exposed its standalone skills through `publicPerson`. It now exposes no skills.
- A shortlisted candidate who went private still had public-marked records, credentials, months and skills in the institutional summary. Those now require a published, public passport. Name, headline, location, sector and availability still follow their field settings.

Records shared under an explicit grant are unchanged.

**For focused review:** `src/domain/passportPublic.ts`, `src/domain/institutional.ts`.

## Verification
- `npm run lint` clean; 144/144 domain tests; `npm run build` succeeds.
- Browser, EN and FR, desktop and mobile: acceptance journeys 34/34 in each; skill picker 48/48; invitation claim through partner and candidate screens 16/16; sign-in, CV import, organisation reuse, Connections and every workspace section 40/40.
- Institutional organisation claim and partner drafting: passed (EN desktop).
- No local storage edits in the invitation claim. The old-draft check in the acceptance journey still writes a draft in the previous format to storage to test migration.
- Screenshots: `screenshots/passport-taxonomy/`.

## Known limitations
- Tanova has no French labels and is mostly technology.
- "Related skills" come only from the Tanova links.
- Skill text already saved on a previously captured evaluation snapshot is not rewritten when visibility changes.
- Data lives in the browser only. The bundle is one file of about 1.56 MB.

## Outstanding review
Technical Lead review of the exact revision, including the two privacy changes. No independent review of this revision has run.

---

# HOV-01 — Final Passport Creation and Discover Refinement (EX-001, v0.3.3)

Synthetic prototype only. **Not merged, not deployed. Stops at Founder walkthrough.** The sections below this one are earlier handovers, kept as history.

## Candidate
- PR #8, branch `feat/passport-creation-v033`. Merge base and `origin/main`: `fa8ba041d208e36e70809a8cc43f9eb45fd1fbf8`.
- Starting SHA: `f9039e25c2fe208c7fa204c9abad720f206574dd`. Ending SHA and preview build: quoted in the PR comment.
- Untouched local items, not committed: `dev-dist/sw.js`, `package-lock.json`, `.claude/`.

## What changed
1. Four creation steps: Profile and languages; Work and projects; Education and qualifications; Review and publish. A draft saved on the old Skills step resumes at Review.
2. Month/year pickers replace typed dates in work forms (add/edit, CV import review, invitation claim, partner drafting, organisation offers). Year-only is stored without a month.
3. Skills are added on work and education records. The public summary is the de-duplicated skills of visible records. Older standalone skills are kept under "Other skills" and can be moved to a record or removed.
4. Behaviour change: the skills Public/Private setting now governs only those standalone skills. Skills on a record follow that record's setting.
5. Discover cards share one layout, show initials when there is no picture, omit empty or placeholder values, and summarise confirmation from visible records only.

## Verification
- `npx tsc --noEmit` clean; 137/137 domain tests; `npm run build` succeeds.
- Acceptance journeys A–L: 34/34 in each of EN desktop, EN mobile, FR desktop, FR mobile.
- Regressions (sign-in, CV import, organisation reuse, Connections, invitation claim, every workspace section): 40/40.
- Institutional organisation claim and partner drafting with year-only dates: passed (EN desktop).
- Screenshots: `screenshots/passport-simplification/`.

## Remaining limitations
- **Existing defect, also on `main`:** opening My Passport as a demo persona that has no passport (for example `hr`, `buyer`, `bidder`) throws and blanks the page. Not changed here; those screens were skipped in the regression sweep.
- The claim journey was tested by marking the seeded invitation as sent and de-duplicated in local storage, not through the partner's screens.
- The skills library is still a small ESCO subset. A larger library is a future engineering consideration.
- Data lives in the browser only.

---

# HOV-01 — Passport Creation and Visibility Refinement (EX-001, v0.3.3)

Synthetic prototype only. **Not merged, not deployed. Stops at Founder preview.** Supersedes the six-step handover below, kept as history.

## Candidate
- PR #8, branch `feat/passport-creation-v033`. Merge base and `origin/main`: `fa8ba041d208e36e70809a8cc43f9eb45fd1fbf8`.
- Starting SHA: `d0154474d444b1e317e0b8ec8b2d497e21a50073`. Ending SHA and preview build: quoted in the PR comment (a document cannot contain its own commit id).
- Untouched local items, not committed: `dev-dist/sw.js`, `package-lock.json`, `.claude/`.

## What changed
1. **Profile:** year/month/day date of birth with leap-year and future-date checks; optional fictional picture (preview, replace, remove); Public/Private for picture, telephone and date of birth (the last two default Private, with consequences explained; age-only display available). Account email is always private.
2. **Education:** month/year pickers, explicit "Month unknown" (stored as year only), ordering checks, ongoing study.
3. **Evidence:** attached to the exact work record or qualification; always private. The separate evidence step is gone; old drafts move to Review.
4. **Certificate status:** a file or URL only gives *Certificate provided*. *Certificate verified* needs a simulated review by an authorised reviewer who confirmed with the issuer, on an item the owner shared. Reviewer, date, scope and outcome are recorded.
5. **Skills:** one shared typeahead (passport, work records, qualifications, endorsements, offers) with custom skills and source-labelled suggestions that are never added automatically. Taxonomy: `docs/SKILL-TAXONOMY-NOTICE.md`.
6. **Five sections,** inline visibility in Review, one publish action, and field-by-field changes afterwards in My Passport.
7. **Discover and views:** trust summaries count visible records only; internal match labels removed; hidden fields are emptied in Discover, public passport, filters, partner views and Connections.

## Author testing
- `npx tsx --test src/domain/__tests__/*.test.ts`: 132 pass, 0 fail (122 before).
- `npm run lint` (`tsc --noEmit`) clean; `npm run build` OK.
- Playwright against the production build, EN and FR, 1280 and 390 wide: 220 of 220 checks pass, 0 console errors, no horizontal overflow at each captured screen. Covers acceptance demos A to O, with K, L, M, O checked through stored state and another persona's view.
- Screenshots: `screenshots/passport-refinement/` (`screenshots/passport-creation/` shows the earlier six-step version).
- The journey script is a session scratch file and is not in the repository. Sign-in, CV import, directory, Connections, institutional and partner journeys were **not** re-run in the browser this time; they rely on the domain tests.

## Limitations
- Simulation only: no real file upload, no real issuer check; pictures are fixtures.
- Field-by-field management is for the registrant's own passport; seeded personas keep record-level controls only.
- Work-record dates are still typed (the pickers cover date of birth and education).
- The name has no separate control: it follows the passport's Public/Private setting.
- When the passport is kept private, the publish button reads "Activate Work Passport privately".
- Skill list is a 73-concept ESCO subset.
- Institutional discovery does not include draft qualifications (unchanged behaviour).
- Discover still shows pre-existing wording such as "Not specified" (sector) and "1 public records".
- Licence assessment has not had legal review.

## Review status
Author-verified only. Technical Lead review of the exact final revision is pending.

---

# HOV-01 — Individual Work Passport Creation (v0.3.3)

Synthetic prototype refinement only. Not merged, not deployed. Stops at Founder preview.

## Previous task
- PR #7 was open at head `17bc588`. Technical review re-run on that exact head (lint, 101/101 tests, build) was clean. Merged under the Founder's stated authorisation with `--match-head-commit`.
- PR #7 merge commit (actual): `fa8ba041d208e36e70809a8cc43f9eb45fd1fbf8`. Remote main before: `fefcca3`.

## This candidate
- Branch: `feat/passport-creation-v033`, created from `fa8ba04`. Merge base = `fa8ba04`.
- Candidate SHA: quoted in the PR comment (a document cannot contain its own commit id).

## What was built
Guided, mobile-first six-step creation opened by "Create your Work Passport". Progress bar and step chips, Back/Continue, Save draft, Save draft and exit, skip for optional steps, resume from the dashboard card or My Passport. Draft is stored in `DemoState.passportDraft` (localStorage).

1. Profile: name from registration, headline, country, city, summary, preferred language. Private optional telephone and date of birth. Explains what can appear.
2. Experience: import a fictional CV (EN/FR) or add manually (all engagement types, independent work without employer). Review/correct/remove extracted records, saved as private drafts, editable afterwards. Edit/remove drafts. Duplicate guard on add and on import.
3. Education: degree, diploma, certificate, short course, other. Directory-backed institution reuse. Always self-declared.
4. Skills and languages: add/remove skills, suggest from records, link skills to records, multiple languages with self-described level, edit/remove. No scores.
5. Evidence: certificate, reference letter, completion document, portfolio link, each tied to one record or qualification. Simulated attachment, private, not a confirmation.
6. Review and activate: consolidated preview with Public / Private / Self-declared / Has supporting evidence / Confirmed badges, Edit per section, no default activation choice. Private activation or public activation with ticked items. Explainer of what will be visible and what stays private. Returns to dashboard with next steps.

Domain (`src/domain/passportCreation.ts`, `passportPublic.ts`): validation, duplicate detection, org reuse, evidence association, standings, activation, and public gating. Public projections now expose chosen qualifications and languages; summary and skills only if chosen; telephone, date of birth, email and evidence are never projected.

Fixed along the way: `addWorkRecord` reused an existing organisation by name but did not link the record's version to it.

## Changed files
New: `src/domain/passportCreation.ts`, `src/domain/passportPublic.ts`, `src/i18n/passportCreation.ts`, `src/views/creation/*` (PassportCreationView, ProfileStep, ExperienceStep, EducationStep, SkillsStep, EvidenceStep, ReviewStep, ResumeCreationCard, shared), `src/domain/__tests__/passportCreation.test.ts`.
Modified: `src/domain/types.ts`, `index.ts`, `projections.ts`, `transitions.ts`, `onboarding.ts`, `src/App.tsx`, `src/components/WorkRecordFormModal.tsx` (field-level errors, hidden visibility, duplicate check), `src/views/PublicPassportView.tsx`, `src/i18n/dictionary.ts`.

## Tests
- Domain: 122 pass, 0 fail (101 existing + 21 new: draft persistence/resume, profile and qualification validation, org reuse, multiple languages, evidence association, public/private projections, activation choices, dedupe).
- `tsc --noEmit` clean. `npm run build` OK.
- Browser (Playwright, dev server): EN desktop private, EN desktop public, EN mobile 390, FR desktop public, FR mobile 390. All checks pass, 0 console errors, no horizontal overflow.
- Regression (nav, connections, institutional directory and claim controls, EN/FR, mobile): pass, 0 errors. The older `dash`/`reg` scripts asserted the superseded creation screen and were trimmed accordingly.

## Acceptance items
1 register→welcome→create; 2 profile; 3 employment + independent project; 4 CV import with correction/removal; 5 org added and reused (record and qualification); 6 education; 7 skills and languages; 8 evidence; 9 save, leave, reload, resume; 10 review and edit; 11 private activation; 12 public activation with selected records; 13 private data absent from Discover and another user's view; 14 institutional and partner journeys unchanged. Screenshots: `screenshots/passport-creation/`.

## Limitations
- Single registrant slot; simulated credential digest unchanged.
- No real file handling: evidence is a label or link only. CV import uses fictional samples.
- Qualifications have no confirmation path yet, so they never show as Confirmed.
- Sector and availability are not collected in this journey.
- Preferred language is stored but does not change the interface language.
- Discover/search results show seeded personas as before.
- Review status: author-verified only; Technical Lead review pending. Not merged, not deployed.

Next owner: Technical Lead review of the exact candidate, then Founder preview and refinement of fields, sequence and presentation.
