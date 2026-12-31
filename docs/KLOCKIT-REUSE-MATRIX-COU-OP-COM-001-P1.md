# Klockit Reuse Matrix — COU-OP-COM-001-P1

**Reference repository:** `https://github.com/Fkenogo/klockit` (read-only)  
**Reference PR:** `https://github.com/Fkenogo/klockit/pull/283`  
**Verified merge revision:** `2677b4cfda11441ad64ef36d00793e51254adf28`  
**Assessment verdict:** **No material architectural conflict — proceed to Stage B.**

## Reuse Classification

| Klockit artifact | Classification | coVouched adaptation | Notes / limitations |
|---|---|---|---|
| `src/app/operator/commercial/commercial-workspace-helpers.ts` | **Pattern reimplementation** | Reimplemented in `src/domain/operatorCommercial.ts` | Adapted: per-currency metrics (never mixing currencies), bounded deduplicated Needs Attention derivation, default payment currency from open bill, `evaluatePaymentApprovalPresentation` failing closed using immutable actor ID. Replaced 6-tab subscription-first route resolver with 8-tab service-based resolver. |
| `src/app/operator/commercial/payment-destinations-panel.tsx` | **Adaptation (UI pattern)** | Reimplemented in `OperatorCommercialWorkspace.tsx` + `CommercialDetailPanels.tsx` | Kept: country/currency/method filters, grouped display, EN/FR customer instructions, enabled/disabled toggle, version history, keyed confirmation panels. Added prominent `DEMO — DO NOT PAY` labels and fictional-only details. Removed `operatorApi` server calls and `ConfirmPanel` Next.js dependency. |
| `src/app/operator/commercial/page.tsx` | **Experience pattern reuse** | Reimplemented across `OperatorCommercialWorkspace.tsx` | Kept: Summary-first landing, clickable indicators, compact searchable registers, progressive disclosure drawers, billing document & receipt previews, clear return navigation, separate recording vs confirmation steps. Removed: 3,270-line monolith, Next.js `"use client"`, one-open-bill restriction, monthly subscription-first assumptions. |
| `src/messages/operator-commercial-i18n.ts` | **Pattern reimplementation** | Inline `L(lang, en, fr)` / `ComText` pairs matching coVouched convention | Preserves exact EN/FR parity without importing Klockit attendance/subscription terminology (`plan_name`, `billing_interval: "month"`). |
| `src/app/operator/operator.css` | **Not directly imported** | Styled with coVouched Tailwind v4 design tokens (`#101820`, `#D9E0E3`, `#006B5E` / `#065F46`, `OperatorShared`) | Klockit uses custom `.op-com-*` CSS variables (`--kl-ink`, `--kl-line`, `#4f46e5` indigo). coVouched maintains visual coherence with Trust & Safety and Operations. |
| `docs/product-foundation/operator-console-experience-standards.md` | **Experience pattern reference** | Followed conceptually | Summary-first triage, clickable KPIs, honest empty/restricted states, keyboard focus visibility, responsive mobile layouts. |
| `tests/unit/op-com-ux-001-commercial-workspace.test.ts` | **Test pattern reuse** | Adapted in `src/domain/__tests__/operatorCommercial.test.ts` | Adapted assertions for 8 tabs, service-based model, integer minor-unit arithmetic, historical immutability, multi-entitlement customers, and 12 journeys. |
| `tests/unit/commercial-confirmation-isolation.test.ts` | **Test pattern reuse** | Applied via keyed confirmation panels & clearing prior success notice on error | Every confirmation panel receives an explicit `key` containing target ID and attempt counter so stale reasons/errors never bleed across records. |
| `db/migrations/0111_op_com_ux_001_approval_eligibility.sql` | **Do NOT transfer** | Excluded | Klockit PostgreSQL migration — prohibited in coVouched G3 prototype. |
| Klockit auth, session, `operatorApi`, Postgres gateway | **Do NOT transfer** | Excluded | Incompatible with coVouched client-side synthetic `DemoState` prototype architecture. |
| One-open-bill rule & subscription-first billing | **Do NOT transfer** | Excluded | Conflicts with Founder decisions `D-C02` and `D-C03` (multiple concurrent arrangements/entitlements and multi-line service billing). |

## Dependencies, permissions & portability notes
- **Zero new dependencies added.** coVouched uses React 19, Vite 8, Tailwind v4, `lucide-react`, TypeScript 7, and Node `tsx` test runner.
- **No modifications made to Klockit.** All reads used `git show 2677b4cfda11441ad64ef36d00793e51254adf28:<path>`.
- **Permission assumption difference:** Klockit derives `can_approve` server-side inside PostgreSQL `operator_commercial_console_read`. In coVouched's client-side prototype, approval eligibility is evaluated deterministically from `state.activePersona` (immutable `PersonaId`), `canOperate(state, actor, 'commercial.decide')`, and `payment.recordedBy !== actor` (failing closed when ambiguous).
