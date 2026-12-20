# EX-001 Operator Console Reconciliation — v0.2.7 Handover

Date: 2026-12-20
Prototype: `coVouched-EX-001-v0.2.7` (synthetic prototype, browser-local state)

## START-01 baseline

| Source | Branch | Exact SHA |
| --- | --- | --- |
| Product truth (`https://github.com/Fkenogo/coVouched`) | `main` | `c0e2091c68411dd78e6022b076104410c2c653b8` |
| Product truth documentation branch | `docs/covouched-ex001-product-reconciliation-001` | `6458dde4550ad8d1b1fd4070cb0fa6730ebe8dad` |
| Prototype baseline (`https://github.com/Fkenogo/coVouched_prototype`) | `main` | `0589b85d2838067b0556aa946d0830f10be3f48b` |
| Candidate implementation | `feat/operator-console-reconciliation-v027` | Exact commit SHA is recorded in the PR description and final handover response. |

Product-truth documents reviewed: AGENTS.md and operating alignment, MP-001, DR-001, PD-001, TM-001, PT-001, UX-001, FEF alignment, platform architecture, and the EX-001 prototype brief.

## Capability classification

| Area | Supported by product truth | Proposed operational interaction (this prototype) | Future work / not authorised |
| --- | --- | --- | --- |
| Personal, Visitor, Organisation, Partner journeys | Existing journeys preserved; public discovery only; scoped authority; partner privacy rules | Unchanged | Real authentication and server-side authorisation |
| Operator identity and permissions | Operators are separate from platform accounts; least privilege; private data excluded | Role templates (`admin`, `support`, `commercial`), 23 read/action permissions, reason + audit, self-escalation and last-administrator guards | Production identity, SSO/MFA, server-side policy enforcement, immutable audit storage |
| Platform accounts | Account access can be suspended/restored with reason | Search, country/status/passport filters, pagination (4 per page), detail with workspace associations and related cases, confirmation + reason for suspension/restoration | Bulk actions, automated fraud signals, production account lifecycle |
| Organisations and Partners | Directory approval, representative authority and operational access are separate | Searchable management lists, detail views with claim history, authority controls, partner operational access suspension, related cases and audit | Legal entity verification integrations, partner contracting |
| Onboarding | Preserve candidate consent, claim review and visibility choices | Separate individual/organisation/partner readiness views with stage, blockers, responsible party and permitted next action; assisted onboarding creates a support case only | Automated onboarding, operator editing of consent/visibility/claims |
| Overview and analytics | No invented production telemetry | Actionable dashboard; synthetic periods (All records, Last 90 days, Last 30 days); rates with explicit denominators; support backlog/age; labelled unavailable measures | Real product analytics, monitoring integration, conversion tracking |
| Health, commercial and support | Incidents/release simulated; core access free; commercial offers are proposals only; support cannot implicitly change evidence or access | Simulated incident register and release readiness; proposal-only commercial requests; case detail, assignment, notes, escalation and resolution with audit | Payments, approved prices, entitlements, live monitoring, deployment automation |
| Audit and configuration | Sensitive actions require reason and record | Searchable audit with actor, target, scope, time, reason and outcome; configuration current/proposed value, impact and confirmation; pausing new partner onboarding preserves existing records | Immutable/tamper-evident audit, production configuration service |

## What changed

- `src/domain/operatorExtended.ts`: 23 read/action permissions grouped by console area, role templates, extended staff/case/commercial/configuration/partner-access/assisted-onboarding commands and domain enforcement.
- `src/domain/operator.ts`: operator defaults, base commands and audit entries with actor, target, target label, scope, date/time, reason, outcome and detail.
- `src/domain/operatorAnalytics.ts`: synthetic reporting periods, rate measures with denominators, support backlog/age and explicit unavailable measures.
- `src/domain/types.ts`, `src/domain/fixtures.ts`, `src/domain/transitions.ts`, `src/domain/projections.ts`, `src/domain/index.ts`: synthetic platform accounts (`amina`, `peter`, `claire`), claim history, richer support/commercial/partner states, partner operational-access enforcement, and fixture updates.
- `src/views/OperatorConsoleView.tsx` and new `OperatorShared.tsx`, `OperatorAccessPanels.tsx`, `OperatorNetworkPanels.tsx`, `OperatorOnboardingPanels.tsx`, `OperatorServicePanels.tsx`: grouped desktop sidebar, compact mobile navigation, overview, accounts, operators, organisations, partners, onboarding, analytics, support, commercial, health/release, configuration and audit. Removed `OperatorExtendedPanel.tsx`.
- `src/domain/__tests__/operatorReconciliation.test.ts`: new domain tests for denied commands, self-escalation, last administrator, account suspension/restoration, three-way organisation/partner separation, no impersonation, support side-effect safety, assisted onboarding, configuration preservation and analytics denominators.
- `src/domain/__tests__/coVouched.test.ts`: version assertion updated to `coVouched-EX-001-v0.2.7`.

## Verification evidence

Run from the repository root:

- Domain tests: `npx tsx --test src/domain/__tests__/*.test.ts` — 33 passed, 0 failed.
- TypeScript check: `npm run lint` (`tsc --noEmit`) — passed.
- Production build: `npm run build` — passed; PWA service worker generated.

Browser walkthroughs (local dev server at `http://127.0.0.1:3000`, EN and FR, desktop and 390px mobile):

- Overview: actionable cards navigate to permitted management views; counts derive from synthetic state.
- Platform accounts: search/filter/pagination, detail shows no private contact/passport contents; Peter Otieno suspension/restoration requires reason and confirmation; audit records actor/target/scope/time/reason/outcome.
- Operator directory: Alex (admin, 23 permissions) cannot change own permissions; self-change is blocked and last-administrator protection is shown; as Maya (support), accounts detail is read-only and suspend action is unavailable.
- Organisations: Lakeview claim submitted by Grace via Organisation Directory; Alex approves with reason; claim history updates and no representative authority is granted automatically.
- Partners: aggregate batch/invitation/commercial activity only; no private candidate data shown; pausing new onboarding blocks staging with an explicit blocker while existing batches/drafts remain.
- Support: escalation of SUP-001 requires reason + confirmation and updates status/priority/audit without changing account access or verification evidence. Notes/assignment/resolution controls present.
- Assisted onboarding: creating an assisted case for Claire creates an onboarding support case and audit entry; passport remains `unclaimed_draft` and consent/claim/visibility are unchanged.
- Analytics: All records / Last 90 days / Last 30 days switch; rates show denominators (for example `1 answered ÷ 4 enquiries created in period`); support backlog age and unavailable measures are labelled.
- Configuration: pause/resume shows current value, proposed value, impact and confirmation; pausing preserves batches, drafts, invitations, accounts, claims and evidence; change is audited.
- Audit: searchable by action/actor/target/reason; scope filter available; each entry shows actor, target, scope, time, reason and outcome.
- EN/FR and mobile: language switch updates headings and navigation; compact mobile navigation appears at 390px with no horizontal overflow.
- Existing journeys rechecked after changes: Visitor public discovery shows 3 public passports; Grace personal passport shows work history and private credentials; Samuel's Cedar Bridge organisation workspace loads with verification queue/offers/directory/representatives; Daniel's Northfield partner workspace loads with Discover/Saved/Enquiries/Data onboarding/Invitations.

Screenshots in `screenshots/operator-console/`:

- `desktop-en-overview.png`, `desktop-en-accounts.png`, `desktop-en-account-restore.png`, `desktop-en-operators.png`, `desktop-en-organisations.png`, `desktop-en-partners.png`, `desktop-en-onboarding.png`, `desktop-en-analytics.png`, `desktop-en-support.png`, `desktop-en-commercial.png`, `desktop-en-health.png`, `desktop-en-configuration.png`, `desktop-en-audit.png`, `desktop-en-audit-recorded.png`, `desktop-fr-overview.png`
- `mobile-en-overview.png`, `mobile-fr-overview.png`, `mobile-fr-accounts.png`

## Preview instructions

```bash
npm install
npm run dev
# open http://localhost:3000
```

Select `Alex Nkurunziza (Platform Operator)` in the top demo bar to open the Operator Console. Use `Reset demo data` to restore deterministic fixtures. No external service, key or network account is needed.

## Access and privacy boundaries enforced

- Operators cannot open Personal, Organisation or Partner workspaces or impersonate candidates/representatives (domain tests and projections).
- Operator projections exclude private passport contents, private contact details and confidential evidence.
- Platform account suspension/restoration does not alter verification evidence.
- Organisation directory approval does not grant representative authority; representative authority does not change claim status; partner operational-access suspension does not remove directory approval or representatives.
- Support actions and assisted onboarding do not implicitly change account access, verification evidence, consent, claim status or visibility.
- Commercial requests remain proposals; core passport access stays free; no payment or entitlement is created.
- Release controls do not deploy; incidents are simulated and are not live telemetry.

## Known limitations

- All data, dates, actors, permissions, audit records and metrics are synthetic and stored in browser `localStorage`; there is no backend, production authentication, server-side enforcement or tamper-evident audit log.
- `dev-dist/sw.js` is pre-existing generated working-tree noise and `package-lock.json` is pre-existing untracked noise; neither is part of this change.
- Screenshots were captured from the local preview browser at 2560×1440 desktop canvas; mobile captures were cropped from the 390px layout to remove the preview canvas margin.
- Denied operator commands are rejected before a state change and are not stored as audit records; only completed sensitive actions appear in the audit history.
- Reporting periods use the synthetic reference date `2026-12-19` and fixture timestamps; they are not production telemetry.
- Browser walkthrough verification was manual in the local preview; no automated browser test suite exists in this prototype.

## Proposed Founder decisions

1. **Operator role model**: confirm whether the three templates (`admin`, `support`, `commercial`) and the 23 granular read/action permissions match the intended operating model, or whether permissions should be recast before production design.
2. **Account suspension policy**: confirm who may suspend/restore platform accounts, required evidence/review, and whether restoration needs a second reviewer in production.
3. **Separation of controls**: confirm that organisation directory approval, representative authority status and partner operational access must remain three separate controls, including whether operational suspension should hide the partner workspace from representatives.
4. **Onboarding pause semantics**: confirm that pausing new partner batch onboarding should preserve all existing batches, drafts, invitations, accounts, claims and verification evidence, and whether any other onboarding entry points should be pausable.
5. **Support boundaries**: confirm that support assignment, notes, escalation and resolution must never change verification evidence or account access implicitly, and that assisted onboarding should create a support case only.
6. **Analytics definitions**: confirm the proposed reporting periods (all, 90 days, 30 days), denominators for each rate, and the decision to label unavailable measures rather than infer production telemetry.
7. **Commercial boundary**: confirm commercial requests remain proposal-only with core access free, and that no prices, payments or entitlements are implemented until product authority is granted.
8. **Audit of denied actions**: decide whether denied operator attempts should also be recorded in production audit (currently rejected before state change and not stored).

## HOV-01 handover and review gate

- Branch: `feat/operator-console-reconciliation-v027` (opened for review; not merged, not deployed).
- PR: opened against `Fkenogo/coVouched_prototype` `main` with summary, verification results and proposed decisions.
- Stop point: review gate. No merge, release or deployment performed.
