# HOV-01 — EV-001 / EX-001 Passport to Evaluation Integration and Closure Audit

Synthetic prototype only. **Not merged, not deployed. Independent R2 review NOT RUN. Next owner: Technical Lead** (arrange review, then the Founder walkthrough). Founder acceptance is not claimed.

## START-01 receipt
Observed 2026-12-22, before editing.

| Item | Observed |
| --- | --- |
| Authority | EV-001, DR-001 (D02, D06, D09, D13), EX-001 brief §26, AGENTS.md at coVouched `origin/main` `b8c3c276d5c7b22a799b59a938bbd40e27402481`. The local `main` checkout of that repository was behind (`c0e2091`); remote content was read |
| Branch and HEAD | `feat/passport-creation-v033`, HEAD = remote = `ff5a7059ef948c623db7290622a9b07a22ff11f5` (matches the expected start; not moved) |
| `origin/main` and merge base | `fa8ba041d208e36e70809a8cc43f9eb45fd1fbf8` |
| Worktrees | one |
| Pull requests | PR #8 only, open |
| Dirty files (left alone) | `dev-dist/sw.js`, `package-lock.json`, `.claude/` |
| Active entry points | `src/main.tsx` → `src/App.tsx` (hash routes); institutional, procurement, bidder, requests and passport views |
| Preview at start | `http://127.0.0.1:4191`, bundle `index-kOXk-T6D.js` (build of `ff5a705`); synthetic fixtures, reference date 2026-12-19 |
| Verdict | PASS WITH EXPLICIT LIMITATIONS: no independent review; local preview only |

## Defects found and corrected
Regression tests are in `src/domain/__tests__/passportEvaluation.test.ts` (none for 12, a display label).

| # | Defect | Effect | Correction |
| --- | --- | --- | --- |
| 1 | Guided-passport qualifications never reached evaluation | A new person's degree was invisible to employers | One projection for seeded credentials and guided qualifications, reconciled by id (`qualificationEvidence.ts`) |
| 2 | Public credentials were captured even when the passport was private or unpublished | Private data reached evaluations | Passport must be published and public, or the item named in a share grant |
| 3 | Any certificate or CV satisfied any qualification criterion; any registration satisfied any registration | Unrelated evidence passed | The item's own title must match the criterion subject; in-progress qualifications do not count |
| 4 | A certificate could support "specific project leadership" | Unrelated evidence passed | Certificates and registrations are excluded from specific-scope criteria |
| 5 | Year-only dates could produce a shortfall or "not evidenced" although missing months might meet the threshold | Unfair result | `pending_verification` when they could; an actual shortfall stays a shortfall |
| 6 | Minimum-experience search silently hid such people | Unfair exclusion | Kept and flagged by default; "Documented months only" lists each exclusion and why |
| 7 | One confirmed job labelled a whole total "independently confirmed"; a self-declared record was labelled "document supplied" | Overstated trust | Label follows the evidence that carries the result |
| 8 | A change of visibility after capture was not reported | No reassessment prompt | Reported as a change; captured snapshot and reports untouched |
| 9 | A granted share could not be withdrawn | Person had no control | "Withdraw sharing" in Requests; history kept |
| 10 | Evidence review listed a qualification twice (once as a "submitted bid document"), showed "0 elapsed months" for unknown totals, and called any pending item "unverified registration" | Misleading review | Listed once; "Total not calculated"; registration label only for registrations |
| 11 | French "Licence …" degrees were read as professional licences | French degree holders failed the qualification criterion | The type chosen by the person decides; French keywords added to the Cedar criterion |
| 12 | Report showed a raw decision code | Readability | Translated label |

## Decisions taken (please confirm)
- Uncertain experience is routed to a person, not auto-failed (assignment scope 2.4 and 2.5).
- A self-declared matching qualification is `pending_verification`; document supplied is `partly_met`; confirmed is `met`.
- Withdrawing a share or hiding a record does not erase snapshots already captured. Retention and disclosure rules remain an open Founder decision (EV-001).
- Added one fictional assignment, `CBC-EV-DEMO`, for the walkthrough. No existing rubric's thresholds or weights changed. The Cedar communications qualification criterion gained the keywords `communication` and `santé publique`.

## Test results
| Check | Result |
| --- | --- |
| `npm run lint` | clean |
| `npx tsx --test src/domain/__tests__/*.test.ts` | 169 / 169 |
| `npm run build` | OK, `dist/assets/index-D4Ta2LAb.js` |
| New passport → employer evaluation → report → change → reassessment → denial (EN, FR × desktop, mobile) | 96 / 96, no console errors |
| Bidder, buyer, evaluator, approver, visitor screens | 100 / 100, sealed prices not shown to buyer roles |
| Passport, skills, claim, registration, dates, forms and partner regression journeys | no failures, no console errors |
| Share withdrawal by keyboard (EN desktop, FR mobile) | passed |

Selected screens: `screenshots/ev-001/`. Browser engine: Chromium (Playwright). Journey scripts are session scratch files and are not committed.

## Journey audit matrix
"Browser" means exercised through screens in this pass. "Domain" means automated domain tests only for the behaviour described.

| Journey | Status | How checked and limits |
| --- | --- | --- |
| Visitor and discovery | PASS | Browser |
| Registration and sign-in | PASS | Browser |
| New passport, draft, resume, publication | PASS | Browser |
| CV import and partner invitation claim | PASS | Browser |
| Work and education, ongoing dates, skills | PASS | Browser |
| Evidence attachment and record-specific verification | PASS | Browser for attachment; confirmation rules Domain |
| Privacy changes and sharing withdrawal | PASS | Browser; the withdrawal check used an injected synthetic grant |
| Connections and requests | PASS (Domain) | Connection flows not re-walked in the browser |
| Organisation claim and workspace access | PASS | Browser for claim submission; approval rules Domain |
| Recruitment and consulting partner workflows | PASS (partial) | Partner onboarding and claim in browser; recruitment shortlist share and revocation Domain |
| Employer evaluation (A) | PASS | Browser, full path with a newly created passport |
| Consulting firm or bidder (B) | PASS (partial) | Screens walked; nomination, submission and isolation Domain. A newly created passport was not nominated through the bidder screens |
| Procuring institution (C) | PASS (partial) | Screens walked; assessments, approval and matrix versions Domain |
| Firm and proposal (D) | PASS (partial) | As above |
| Staged technical and financial (E) | PASS (partial) | Sealed state seen in browser; opening gate Domain |
| Reports, export, approval, reassessment | PASS | Browser (employer); procurement versions Domain |
| Operator access boundaries | PASS (Domain) | Not re-walked in the browser |

## Remaining limitations
- Matching is by keywords in titles and descriptions, mostly English. Unmatched items are reported for a reviewer to check; this is not a semantic or taxonomy match.
- Sector and specific-experience suggestions are heuristics. A person decides.
- Some evidence scope lines and change summaries in procurement views are English in the French interface (present before this pass).
- No screen-reader, real-device, Safari or Firefox testing. Accessibility was limited to labels, keyboard operation of the new control and overflow checks.
- State lives in the browser. Existing demo data needs **Reset demo data** to show `CBC-EV-DEMO`.
- Open EV-001 decisions (rubric authority, retention, disclosure, non-passport applicants, financial scope, disputes) are unchanged.

## Founder walkthrough
Local preview `http://127.0.0.1:4191` (bundle `index-D4Ta2LAb.js`). All data is fictional.

1. **Reset demo data.** Register a new account and create a passport: a communications job entered with years only (2022 to 2025) and a "Bachelor of Communications" with no certificate. Publish it publicly.
2. In the prototype controls choose **Claudine Mukamana**, then **CBC-EV-DEMO**, step 2.
3. Set minimum experience to 48: the new person stays, flagged. Tick **Documented months only**: excluded, with the reason.
4. Add the new person, Aline and Grace. Aline shows a confirmed degree and a real shortfall (under 48 months). Grace shows an unverified registration. The new person shows a self-declared degree, missing registration and an incomplete date range.
5. Step 4: review evidence and record an assessment with a reason. Step 1: move to approval. Step 5: record a decision, create, approve and export the report.
6. Switch to the new person, make the work record private. Return to Claudine: the change is reported, the report is unchanged. **Reassess snapshot**: the earlier snapshot is kept.
7. Choose **Daniel Okello** or **Eric Mugisha**: the Cedar assignment is not visible.
8. For bidder, buyer and sealed-price views use **Eric Mugisha** and **Diane Uwase** with `GLPA-2026-014`.

## Review status
Independent R2 review: **not run**. The implementation author cannot certify it. Suggested focus: privacy projection, evidence relevance, month calculation, access control, snapshot integrity, role separation.
