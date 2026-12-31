# COU-OP-OPS-001 — Recorded decisions

Programme: `COU-OP-ALIGN-002`. This record extends the existing programme's decision records (`docs/COU-OP-TRUST-001-DECISIONS.md`); it is not a separate register.

## D-O01 — Founder-approved Operations experience alignment & navigation consolidation (31 December 2026)
- **Primary navigation consolidated from 7 areas to 6** in the exact order:
  1. Overview
  2. Directory
  3. Trust & Safety
  4. Operations
  5. Commercial
  6. Administration
- **Standalone Services removed** from primary navigation. Customer-specific service engagement stays within the respective Directory experiences (Organisation 360, Partner 360). Service delivery oversight and exceptions move under **Operations**. Service catalogue, entitlements, consumption, and billing remain under **Commercial**.
- **Seven-tab Operations workspace adopted:** Summary (default landing tab), Service health, Service delivery, Customer support, Onboarding, Incidents, Service notices.
- **Klockit operational patterns reused conceptually** (summary-first triage, clickable indicators, compact searchable tables, contextual record detail, clear return navigation, honest synthetic states) without importing Klockit attendance concepts, auth, infrastructure, or business rules.
- **Main Overview alignment** remains deferred until the remaining Operator Console modules (Commercial, Administration) are completed.
- **Supersession (narrow scope):** Supersedes only the standalone `Services` primary navigation entry and the "next area: Services" sequencing note within `D-T07` (`docs/COU-OP-TRUST-001-DECISIONS.md`). Phase 2 closure and all other historical decisions (`D-T01` through `D-T07`) are preserved verbatim.
- **Authority limit:** Experience prototype only (G3). No production engineering adoption, new permissions, database migrations, monitoring infrastructure, real notification delivery, or additional expenditure (USD 0).

## D-O02 — Permission reuse and canonical state choices within approved boundaries
- **No new permissions introduced.** Existing `OperatorPermission` keys are mapped strictly:
  - `health` and `incidents` tabs: `health.view` (incident status transitions require `health.manage`).
  - `delivery` tab: `support.view` (read-only exception oversight; no global applicant or evaluation-content browser).
  - `support` tab: `support.view` (case actions require `support.manage`).
  - `onboarding` tab: `onboarding.view` (assistance recording requires `onboarding.assist`; read-only for Commercial).
  - `notices` tab: `configuration.view` (draft, publish, schedule, and withdraw actions require `configuration.manage`).
  - `summary` tab: visible if at least one operational tab is permitted; renders **only** indicator cards and Needs Attention records from permitted tabs.
- **Canonical records reused:** Support cases (`getExtendedOperations(state).cases`, `SUP-001`–`SUP-008`) and incidents (`getOperatorOperations(state).incidents`, `INC-001`–`INC-003`) are projected from their single existing stores with zero duplicate case/incident engines.
- **Compatibility for retired `services` route:** Removing `services` from `ALTERNATIVE_B_AREAS` hides it from primary navigation while `resolveOperatorRoute` resolves legacy `{ area: 'services' }` requests to `operations` so bookmarks and contextual links do not break.
- **All 13 legacy operator tools** remain reachable in `Existing tools` under their existing permission guards.
- **Prototype-only state (`opsDemo`):** Delivery exception dispositions and simulated service notice lifecycle changes (`draft` / `scheduled` / `published` / `withdrawn`) are recorded via the existing `applyOperatorCommand` + audit trail path and clearly labelled as synthetic prototype state with no external email/SMS/push delivery.

## D-O03 — Founder experience acceptance of Operations prototype (`COU-OP-OPS-001-INT-001`, 31 December 2026)
- **Verbatim Founder feedback:**
  > so far the Operations has demostrated acceptable experience for a prototype
- **Scope of acceptance (G3 experience prototype only):**
  - Six primary Operator Console areas (`Overview`, `Directory`, `Trust & Safety`, `Operations`, `Commercial`, `Administration`) with standalone `Services` retired and all 13 legacy tools preserved under `Existing tools`.
  - Seven Operations tabs (`Summary`, `Service health`, `Service delivery`, `Customer support`, `Onboarding`, `Incidents`, `Service notices`).
  - Summary-first daily triage, clickable indicators, bounded Needs Attention worklist, Service health, Service delivery exceptions, canonical Customer support with unresolved drill-down filter, Onboarding, Incidents with audit-backed same-day history, simulated Service notices independent from the Configuration maintenance banner, and existing privacy and permission restrictions.
  - Accepted functional candidate: `5de748689d6ba724e8ddf710fd2de14d41fe1a1a`
  - Accepted immutable candidate preview: `https://cebdeabb.covouched-prototype-preview.pages.dev`
- **Authority limit:** Authorises prototype integration into `main`, publication to the stable prototype preview, and publication-control reconciliation under existing safeguards. Does **not** authorise production operation, real notifications, production monitoring, new permissions, database migrations, or additional expenditure (USD 0).
- **Next experience alignment area:** **Commercial** (not started under this assignment).
