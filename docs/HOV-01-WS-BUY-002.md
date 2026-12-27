# HOV-01 — COU-WS-BUY-002 Buyer workspace experience alignment

27 December 2026. **State: implemented, tested, independently reviewed; not Founder-accepted, not merged, not deployed. Next owner: Technical Lead.** Synthetic data, browser-local prototype; not production ready.

## Identity

| Item | Value |
|---|---|
| Branch | `feat/buyer-workspace-experience-alignment` into `main` |
| Starting SHA | `eb5ae576695e773738a7fdc380f33d7e79d003bf` |
| Reviewed implementation SHA | `0fb58237a974e6cb8a8041a8d557a2bd45788871` (later commits are documents and screenshots only) |
| Final SHA | The PR head; see the pull request |
| START-01 | `START-01-WS-BUY-002.md` (authorities, programme position, reuse inventory; records its own timing) |
| PRG-01 | Type check clean; domain 463/463; production build; browser suites below |
| Employer closure | `CLOSE-WS-EMP-001.md`: PR #14 merged as `eb5ae57` |

## What changed

- **Overview:** procurement dashboard with five figures, four quick actions, items awaiting attention, recent evaluations, deadlines and New evaluation.
- **Navigation:** Overview, Evaluations, Submitted Work Passports, Enquiries, Organisation, Workspace settings, Usage and billing.
- **Evaluations:** the eight named stages over the shared team evaluation engine.
- **Two submission routes:** bidding firms through coVouched (the officer opens the evaluation); officers record submissions received outside it from CVs. External ones carry "(external)" and CV wording in the register, dossier and report.
- **Register, enquiries, comparison:** new Buyer pages; comparison does not rank or award.

## Rules this introduces, for your confirmation

1. Adding or reopening submissions needs the evaluation's owner or chair.
2. **Once anyone has been assessed, the field is closed:** no further submission by either route, even inside the submission window. This also applies to the Bidder submit button.

## Acceptance journeys (`scripts/verify-buyer.mjs`, 63/63)

A overview and quick actions; B create and requirements; C coVouched submission; D external submission; E register and evidence; F clarification and response; G panel and assessment; H comparison and report; I limited member; J French and mobile; K other workspace navigation. All pass.

This is new focused coverage. The original 80-check Buyer suite has **not** been recovered or rerun.

## Regression

Bidder 91/91, Bidder correction 57/57, Recruitment 76/76, Recruitment correction 48/48, Employer 97/97. Three older suites expected the previous Buyer step names and the spelling "Organization"; those expectations were updated to the new names.

## Independent review (R2)

A separate reviewer that wrote none of the code. `f20ca9e`: changes required. `61b0aa2`: changes required. `52e438c`: changes required. **`0fb5823`: approve with non-blocking notes.** Findings corrected: withdrawn evidence shown in the register; unguarded reopening; recusal masked by a conflict; CV extracts labelled as Passport records, and then real Passports labelled as CVs; submissions accepted after assessment. An automated commit check raised several of the same points. The reviewer did not run the browser suites.

## Outstanding, carried forward

- After assessment starts, the Buyer panel still says firms can submit, and a firm learns of the refusal only on submit.
- CV records are not confined to their own submission at domain level (no screen route found).
- French screens keep English role titles, access-request purpose and evidence criterion label.
- Withdrawn evidence reads "No evidence" in the register.
- Duplicate detection compares external submissions only with each other.
- External candidates are not linked to an existing Work Passport; CV identity is unverified.
- A member with a declared conflict who is not recused can still read the register and comparison.
- The engineering register (`HOV-01-EV-001-Team-Evaluation.md`, section G), including G12 and G13, remains open.
- Not verified: other browsers, physical devices, screen reader, native-speaker French review. No PR CI checks.

## Preview and walkthrough

Local only: `npm run build && npx vite preview --host 127.0.0.1 --port 4210 --strictPort`, then `http://127.0.0.1:4210/#/sign-in`. Build identity: `assets/index-DYQirD-R.js`.

Personas: **Diane Uwase** (procurement lead, chair), **Hassan Ndayishimiye** (limited member), **Solange Iradukunda** (approver), **Eric Mugisha** (bidding firm).

1. As Diane, read the Overview and open each of the four tools.
2. New evaluation; use the sample TOR without weights; approve the requirements; under Evaluation panel declare no conflict.
3. Under Submissions, open for submissions. As Eric, take it up under Assignments & bids, New assignment; confirm a team member and submit.
4. As Diane, add a submission received outside coVouched from a sample CV.
5. Review Submitted Work Passports; send a request under Enquiries and record the answer.
6. Assess, compare, and preview the report.
7. Switch to Hassan to see the restrictions, then to French and a narrow window.

Screenshots (English and French): `screenshots/ws-buy-002/`.
