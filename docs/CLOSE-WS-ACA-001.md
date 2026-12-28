# Academic Institution prototype: closure record

28 December 2026, COU-WS-ACA-001-CLOSE. **Accepted by the Founder; merge of PR #16 authorised.** The merge commit is reported in the completion handover and is visible on PR #16. Experience prototype with synthetic data; not production ready. Not deployed.

## Founder acceptance

As stated in the COU-WS-ACA-001-CLOSE assignment:

- The Academic Institution prototype is accepted.
- K9 is accepted as resolved.
- Awarding institutions may officially confirm only their own awards.
- External institutional verification systems remain a supported engineering direction, not an implemented integration.
- K6 and the Personal-facing aspects of K16 transfer to the Personal workspace alignment.
- Remaining technical refinements transfer to engineering.
- No further Academic prototype refinement is required.
- Acceptance does not establish production readiness.

**Decision register:** D31–D33 are proposed identifiers (with D29–D30, and earlier D16–D28). The approved direction is recorded here; none of these numbers is claimed as incorporated into the authoritative product decision register, and `Fkenogo/coVouched` has not been modified.

## Baseline

| Item | Value |
|---|---|
| Pull request | `Fkenogo/coVouched_prototype` #16 |
| `main` before merge | `e140550699133a4cb887287ea3b083eb7cb3373c` |
| Independently reviewed source | `33eb42b88105af7d722a746ff0d971302d438b18` |
| Candidate at assignment | `d6222ea25fcce2ac3bed22318006323e68d0d2e4`; later commits are documentation only |
| Receipts | `START-01-WS-ACA-001-CLOSE.md` |

## Evidence

| Check | Result | Run on |
|---|---|---|
| Domain tests | 497/497 | `33eb42b`; repeated at `d6222ea` |
| Type check and build | Clean, `index-BJk3Xyh8.js` | `33eb42b`; repeated at `d6222ea` |
| Browser: Academic | 68/68 | `33eb42b` |
| Browser: Employer, Buyer | 97/97, 76/76 | `33eb42b` |
| Browser: Bidder, Bidder correction | 91/91, 57/57 | `33eb42b` |
| Browser: Recruitment, Recruitment correction | 76/76, 48/48 | `33eb42b` |
| Independent R2 delta review | PASS, no material findings | `d1be512` and `33eb42b` |

## Evidence limitations

- The browser check of a published record edits browser storage, because the interface has no control to publish it.
- The independent reviewer ran the type check and domain tests, not the build or browser suites.
- The repository has no CI.
- The original COU-WS-ACA-001 START-01 receipt was written after implementation began: a compliance failure that later receipts do not repair.
- The intermittent Recruitment correction browser failure (K19) is unexplained.
- The automated review on PR #16 ran on `06b260a`, before the corrections; no automated security review is listed on the PR.
- Identity, authority and delivery are simulated and enforced only in the browser. French and mobile were checked on part of the screens.

## Review threads

| Thread | State |
|---|---|
| Record type lost on acceptance | Resolved: fixed (K9) |
| Legacy review command missing a permission | Resolved: fixed |
| Guided Passport qualifications cannot be sent for verification | **Open, deferred** (K6), not fixed |
| Programme Continue button opens the first programme | **Open, deferred** (K10), not fixed |

## Carry-forward

`HOV-01-EV-001-Team-Evaluation.md`, section L (with sections D to K). Personal brief: `TRANSITION-PERSONAL-001.md`.

## Programme position

Academic Institution experience alignment: Founder-accepted and consolidated. Next: Personal workspace experience alignment, on a separate assignment from the Technical Lead. Personal and Operator implementation have not started.
