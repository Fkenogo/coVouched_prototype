# Organisation / Employer prototype — acceptance record

**Status: ACCEPTED as an experience prototype by the Founder, 27 December 2026; merge of PR #14 authorised.** Not deployed. This is not production readiness, and not acceptance of unresolved access-control or engineering limitations.

| Item | Value |
|---|---|
| Assignments | COU-WS-EMP-001 and COU-WS-EMP-001-CORR-001 |
| Pull request | `Fkenogo/coVouched_prototype` #14 into `main` (`49c80076b8f00ff0935ead43fdb48d3efb233ec8`) |
| Code proposed for acceptance | `6d4a2a02c0138d23397f138b04010b5b89871f06` |
| Independent review | R2 delta: APPROVE (minor wording items K3 and K4 carried forward) |
| Founder walkthrough | Positive on the parent candidate (reported in CORR-001); corrections not yet walked through |

## What acceptance covers
The synthetic, browser-local experience: verification, organisation and representatives, recruitment from requirements to outcome, discovery, members and permissions, usage information, in English and French.

## What it does not cover
Production identity, security, authority establishment, billing or integrations. D14 reconciliation and D16-D25 incorporation. The proposed conflict-of-interest rule.

## Outstanding, not accepted by this decision
- Recusal gaps: register G1, G2 (verified) and G3 (unverified).
- **Mandatory engineering acceptance requirements** (register G12, G13): recusal-related report access, and consent withdrawal.
- Not verified in the browser: new organisation registration and claiming; consent withdrawal.
- Original 80-check Buyer suite unavailable. No PR CI checks.

## Decision
| | |
|---|---|
| Accept the Employer prototype | Yes, as an experience prototype |
| Authorise merge of PR #14 | Yes |
| Founder, date | Founder instruction in the Technical Lead assignment, 27 December 2026 |

## START-01 and PRG-01 before merge
| Check | Result |
|---|---|
| PR head | `7f25fe9a411602514b19c7f9d1c23be5fdf8f6a6`, matches the authorisation; this record adds a documentation-only commit after it |
| Reviewed implementation | `6d4a2a02c0138d23397f138b04010b5b89871f06` |
| Changes after review | Four documents and screenshots only (`git diff --name-only`), so the R2 approval still applies |
| `main` | `49c80076b8f00ff0935ead43fdb48d3efb233ec8`, matches the baseline; PR clean and mergeable |
| Programme (PRG-01) | Authorities as recorded in `HOV-01-WS-EMP-001.md`; product repository not modified |
