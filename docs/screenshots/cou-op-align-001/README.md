# Current coVouched Operator Console evidence — COU-OP-ALIGN-001

Captured 29 December 2026 from the running local production preview. Synthetic data only; no customer data, credentials or production systems were used.

| Item | Value |
|---|---|
| Source | Accepted functional candidate `09ddcbbc0cbb421d4c359a87df96a48ade85ac07`; documentation closure HEAD `f563d10a91dfa16a1caaf419bbaec1f4c4f052b8` (application source unchanged) |
| Branch / PR context | `feat/personal-workspace-alignment`, PR #17 (open, unmerged); evidence published on `docs/cou-op-align-001` |
| Active route | `http://127.0.0.1:4240/#/sign-in`; selecting an operator persona sets `workspaceMode=operator` in application state. There is no dedicated operator URL/path route. |
| Build identity | `dist/assets/index-CEGeZkst.js`; prototype version `coVouched-EX-001-v0.4.0` |
| Fixture identity | Fresh/reset synthetic browser state; storage key `covouched_demo_state_v1`; data revision `ws-per-001-opp-corr-001`; synthetic reference date 2026-12-19 |
| Capture | Installed Chrome via local Playwright, 1440×900 desktop, 390×844 mobile; full-page screenshots; no console or page errors |
| Personas | Alex Nkurunziza (`operator`, Administrator), Maya Niyonzima (`operator-support`), David Mugisha (`operator-commercial`) |

## Files

- `01-desktop-en-overview.png` — Alex, English overview and matters-attention cards.
- `02-desktop-en-accounts.png` — Platform accounts.
- `02-desktop-en-operators.png` — Operator directory and delegated permission controls.
- `02-desktop-en-organisations.png` — Organisations directory and claim/authority detail.
- `02-desktop-en-partners.png` — Partners directory and aggregate partner detail.
- `02-desktop-en-onboarding.png` — Onboarding readiness (individuals/organisations/partners).
- `02-desktop-en-evaluations.png` — Evaluation metadata oversight and flag control.
- `02-desktop-en-analytics.png` — Synthetic analytics with denominators and unavailable measures.
- `02-desktop-en-support.png` — Support case queue/detail.
- `02-desktop-en-commercial.png` — Commercial proposals and requests (no billing/payment).
- `02-desktop-en-health.png` — Simulated incidents and release register.
- `02-desktop-en-configuration.png` — Partner onboarding pause and maintenance notice.
- `02-desktop-en-audit.png` — Mutable browser-local audit view.
- `03-desktop-en-support-operator-overview.png` — Maya (Support template), narrower navigation/permissions.
- `04-desktop-en-commercial-operator-overview.png` — David (Commercial template), narrower navigation/permissions.
- `05-desktop-fr-overview.png`, `06-desktop-fr-accounts.png`, `07-desktop-fr-organisations.png`, `08-desktop-fr-audit.png` — French rendering of representative console views.
- `09-mobile-en-overview.png`, `10-mobile-en-organisations.png` — 390 px mobile compact navigation and content (0 px horizontal overflow on captured overview).

## Evidence limits

The screenshots show the current synthetic browser prototype, not production security or production operational capability. Full-page capture with sticky application headers can repeat the header in very long screenshots. The visual/accessible check is implementer evidence; no new automated browser suite was added for the Operator Console in this assessment (domain operator tests exist; manual/scripted screenshots only).
