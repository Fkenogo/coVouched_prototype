# COU-OP-COM-001 — Recorded Founder Decisions

Programme: `COU-OP-ALIGN-002`. This record extends the programme decision history (`docs/COU-OP-OPS-001-DECISIONS.md` and `docs/COU-OP-TRUST-001-DECISIONS.md`). Historical Commercial proposals do not override these Founder-approved decisions.

**Founder approval:** “Recommendations approved.” (31 December 2026)  
**Stage:** G3 — Experience Prototype (`COU-OP-COM-001-P1`)  
**Additional expenditure:** USD 0

## Decisions D-C01 – D-C07

- **D-C01:** Adopt the eight-tab Commercial workspace:
  1. Summary (default landing tab)
  2. Catalogue & pricing
  3. Commercial requests
  4. Entitlements
  5. Consumption
  6. Billing
  7. Payments
  8. Payment destinations
- **D-C02:** Adopt a service-based commercial foundation rather than a subscription-first model. Subscriptions are represented as one entitlement/charging model inside the service catalogue and entitlements register, not as a separate primary workspace.
- **D-C03:** Support multiple commercial arrangements and entitlements per customer across canonical organisations, partners and eligible individuals.
- **D-C04:** Reuse applicable Klockit experience patterns and components (PR #283, `2677b4cfda11441ad64ef36d00793e51254adf28`), subject to compatibility review, without importing Klockit’s production database, authentication, subscription rules, or deployment infrastructure.
- **D-C05:** Demonstrate the complete commercial lifecycle using clearly labelled synthetic records and simulated transactions.
- **D-C06:** Preserve free core access (Core Work Passport remains free). Actual prices, chargeable events, payment policies and entitlement activation rules require separate Founder approval.
- **D-C07:** Maintain Commercial as the central commercial management workspace, with contextual customer records accessible through Organisation 360 and Partner 360 without duplicating commercial management inside Directory.

## Scope & Permission Guardrails (P1)
- Existing `OperatorPermission` keys are reused strictly without silently broadening permissions:
  - `commercial.view`: Read access to the eight-tab Commercial workspace and contextual commercial summaries in Organisation 360 and Partner 360.
  - `commercial.propose`: Simulated draft/proposal actions, manual payment recording scaffold, and consumption adjustment scaffold (all clearly marked synthetic, requiring audit reason).
  - `commercial.decide`: Decision actions on commercial requests, simulated payment confirmation (subject to independent separate-approver check using immutable actor ID), and payment destination enable/disable toggles.
- **Gaps documented (not widened in P1):** Separate fine-grained permissions for finance reconciliation, destination administration, or commercial read-only vs billing-only staff do not exist in the prototype permission model; they remain deferred for separate approval before production engineering.
- **No implicit cross-lifecycle activation:** Accepting a proposal or request does not create entitlements, billing documents, payments, or customer access changes.
- **Historical immutability:** Changing catalogue pricing versions or payment destination versions never retrospectively alters previously issued billing documents or payment instruction snapshots.
- **Monetary precision & currency separation:** All monetary calculations use integer minor units (`bigint`-safe integer arithmetic for BIF/KES/UGX/RWF/USD minor units) with explicit currency codes. Unlike currencies are never aggregated into a single financial total.
- **Authorised boundary:** P1 establishes the G3 foundation and experience scaffold only. It does not authorise production monetisation, real invoicing, tax documents, payment gateways, production migrations, or changes to live customer access.

## D-C08 — Founder Experience Acceptance of Commercial P1 (`COU-OP-COM-001-P1-CORR-001`, 31 December 2026)
- **Verbatim Founder feedback:**
  > I have previewed and the scaffolding for commercial is in place and and right direction
  >
  > this is acceptabled for prototype experience
- **Scope of acceptance (G3 experience prototype only):**
  - Tied to functional candidate `90a7e91d4722d36026644de5bb40ba17c3438f77` and immutable preview `https://a3422ed1.covouched-prototype-preview.pages.dev`.
  - Covers the eight-tab Commercial workspace, service-based commercial model, connected synthetic records, contextual Organisation/Partner 360 links, and existing permission boundaries.
- **Authority limit:** Does **not** authorise actual commercial policies, production pricing, real billing/invoicing, payment providers, production migrations, live customer entitlement activation, merging PR #30, or advancing the protected publication pin.
