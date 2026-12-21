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
