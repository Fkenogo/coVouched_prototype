# HOV-01 — COU-WS-BUY-002 Buyer workspace experience alignment

27 December 2026. **State: implemented, tested, independently reviewed; not Founder-accepted, not merged, not deployed. Next owner: Technical Lead.** Synthetic data, browser-local prototype; not production ready.

**Successor:** COU-WS-BUY-002-CORR-001, at the end of this file, supersedes the state above, "Rules this introduces", the SHAs and the preview identity below.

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

## Rules this introduced (rule 2 is superseded by CORR-001)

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

---

## COU-WS-BUY-002-CORR-001 — submission policy correction (27 December 2026)

**State: implemented, author-tested, independently reviewed; workspace experience Founder-accepted as stated in the assignment; not merged, not deployed. Next owner: Technical Lead.**

### Receipts and identity

| Item | Value |
|---|---|
| START-01 / PRG-01 | `START-01-WS-BUY-002-CORR-001.md`, committed as `0cc630c` before any source change; PASS WITH EXPLICIT LIMITATIONS |
| Earlier exception | COU-WS-BUY-002 wrote its receipt after implementation; left unchanged |
| Starting baseline | candidate `709b37d2fb417a1b3a581aef18c47dc223f4f160`, `main` `eb5ae576695e773738a7fdc380f33d7e79d003bf` |
| Implementation and reviewed SHA | `9b5c102621a50ed09ee0150471e6eb73a2da8983` |
| Final PR head | The head of PR #15; only documents and a screenshot follow `9b5c102` |

### Corrected behaviour

- One submission window, from status and published deadline, for both routes and both sides: not yet open, open, open to late submissions, closed, deadline passed. Assessment does not change it.
- The owner or chair publishes the deadline, and optionally "assess only after submissions close", before opening or receiving anything. The terms are then fixed.
- A formal procedure defers assessment until closure or the deadline, and does not reopen once assessment has begun.
- After closure an external submission is recorded only if its stated receipt date is within the period. Receipt and recording dates are both kept.
- Amending requirements or opening a reassessment no longer ends an open period.
- **Changed for the firm:** an approved evaluation that was never opened now refuses submissions (for example seeded `asg-glpa-2026-007`). Before, it accepted them.

### Acceptance criteria

| | Result | Evidence |
|---|---|---|
| A Open submissions | Pass | Domain test: Firm A external, assessed, Firm B submits through coVouched |
| B Closed submissions | Pass | Domain (closure and deadline); browser L (closure) |
| C External after closure | Pass | Domain (timely recorded, late refused); browser L (timely recorded) |
| D Formal procedure | Pass | Domain and browser L |
| E Assessment preservation | Pass | Domain: assessments, requirements and first submission unchanged |
| F Permissions | Pass | Domain (evaluator, approver, bidder); browser L (limited member) |
| G Experience preserved | Pass | Browser A to J |
| H Other workspaces | Pass | Bidder, Recruitment, Employer suites |

The formal-procedure scenario uses synthetic data and a browser-local rule. A past deadline and the clock are set directly in domain tests; the demo date is fixed.

### Test results at `9b5c102`

Type check clean; production build succeeded; domain 468/468; Buyer journeys 76/76 (A to L); Bidder 91/91 and 57/57; Recruitment 76/76 and 48/48; Employer 97/97. The original 80-check Buyer suite was not recovered. No CI checks are configured.

### Independent review (R2)

Same reviewer as the alignment review; it wrote none of the code. `bb96413`: changes required (closing through the earlier procurement screen was not a closure). `da67779`: approve with notes. A later automated check found that amending requirements ended an open period; fixed. **`9b5c102`: approve with non-blocking notes.** The reviewer did not run the browser suites. The reassessment change has no test. An automated suggestion to refuse external recording once assessment starts was not applied: the approved policy allows timely recording after closure, and the reviewer agreed.

### Remaining limitations

Carry-forward `HOV-01-EV-001-Team-Evaluation.md`, sections D to H: G12 recusal, G13 consent, H1 provenance (proposed D28), H2 to H5 submission enforcement and wording, H6 to H9 CV scoping, recusal reads, localisation and identity. Also noted by reading: the institution's own-shortlist command still ends an open status; it cannot be mixed with submissions.

### Preview and walkthrough

`http://127.0.0.1:4210/#/sign-in`, local only, build `assets/index-BQFEBGco.js`, synthetic data. Restart with `npm run build && npx vite preview --host 127.0.0.1 --port 4210 --strictPort`. Use "Reset demo data" first.

1. Sign in as **Diane Uwase**. New evaluation, use the sample TOR without weights, approve requirements, declare no conflict under Evaluation panel.
2. Submissions: it reads "not yet open". Set a deadline, tick "Assess only after submissions close", save, then open.
3. Switch to **Eric Mugisha** (bidder), Assignments & bids, New assignment: the evaluation reads "Submissions open". Prepare a team, then open the Reports tab.
4. As Diane, add an external submission from a sample CV. Try to assess it: refused while open.
5. Close submissions. As Eric, the status reads closed and Submit is disabled.
6. As Diane, add another external submission dated today: recorded, with receipt and recording dates. Assessment is now available.

### Status

PR #15 open; nothing merged or deployed; `Fkenogo/coVouched` not modified. Buyer closure: ready for reconciliation (`CLOSE-WS-BUY-002.md`). Academic Institution: transition brief ready (`TRANSITION-ACADEMIC-001.md`), implementation not started.

---

## COU-WS-BUY-002-CLOSE — consolidation (27 December 2026)

Supersedes the state and status lines above. **Founder-accepted; merge authorised; not deployed. Next owner: Technical Lead.**

- START-01 / PRG-01 and baseline results: `START-01-WS-BUY-002-CLOSE.md`.
- Reviewed implementation `9b5c102621a50ed09ee0150471e6eb73a2da8983`. Every later commit changes `docs/` only, so the independent source review still applies.
- Decisions: D26 to D28 principles approved; numbering awaits incorporation.
- Carry-forward: register section I, including five uncorrected automated review findings (I13 to I17) not listed in earlier handovers.
- Closure record: `CLOSE-WS-BUY-002.md`. Academic brief: `TRANSITION-ACADEMIC-001.md`.
