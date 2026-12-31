# COU-OP-ALIGN-002-P1-UX-001 — Founder Walkthrough Decisions & Prototype Adoption Direction

**Date:** 30 December 2026  
**Authority:** coVouched Technical Lead  
**Founder direction:** 30 December 2026  
**Stage:** G3 — Experience Prototype  
**Branch / PR:** `feat/cou-op-align-002-p1` ([PR #21](https://github.com/Fkenogo/coVouched_prototype/pull/21))  
**Additional expenditure:** USD 0

> This record captures Founder experience direction and deferred engineering requirements only. It does **not** authorise immediate integration into the main coVouched product repository, engineering release, or production deployment.

---

## 1. Recorded Founder Decisions

### A. Overview Sequencing
- Retain the existing Phase 1 Overview foundation without expanding it.
- Defer further Overview development and final visual/metric alignment until the other primary Operator Console modules (Directory/360s, Partners, Individuals, Trust & Safety, Services, Commercial, Operations, Administration) are completed.
- The final Overview must summarise **actual** module capabilities and provide meaningful drill-down navigation into them (no fabricated placeholders).

### B. Presentation Standard (All Subsequent Operator Console Modules)
Adopt a clean, compact, minimalistic operational interface:
- **Tables** for comparable records (e.g. memberships, representatives, activity metrics, history events).
- **Label-and-value rows** for structured profile and commercial summaries.
- **Compact lists** for histories, statuses, and attention items.
- **Summary cards** where they communicate actionable counts or status at a glance.
- **Expandable details (`<details>`)** where provenance, privacy notes, or long lists warrant progressive disclosure.
- **Concise contextual links** (`Related destinations`) instead of repetitive full-width action card stacks.

### C. Operator Assistance Principle
- Organisation 360, Partner 360, and Individual Account 360 must help operators **understand issues**, **identify relevant destinations**, and **provide authorised assistance**.
- Actionable summary counts and attention items lead directly to the relevant detail tab or, where supported, the correct entity-scoped workflow.
- **No duplicated operational engines** inside individual 360 views.
- *Update (30 December 2026):* Per **`COU-OP-ALIGN-002-P3-REV-001`** ([decisions record](COU-OP-ALIGN-002-P3-REV-001-DECISIONS.md), `D01`–`D06`), the **Individual Account 360** reference above is superseded by a search-first Individuals Directory and a compact Account Summary. Organisation 360 and Partner 360 remain unchanged.

### D. Prototype Adoption Direction
The Founder directed that the **complete accepted coVouched prototype will become the application foundation of the main coVouched application** rather than being discarded and rebuilt greenfield.

Adoption approach:
1. Preserve accepted source code, components, routes, and EN/FR mobile-responsive experiences.
2. Preserve domain contracts, privacy-safe projections, and regression suites (domain + browser).
3. Explicitly catalogue synthetic fixtures and simulated behaviours for progressive engineering replacement.
4. Enable progressive engineering inside the adopted codebase (replacing simulated layers module-by-module against accepted UX contracts).
5. Avoid unnecessary greenfield rebuilds.

---

## 2. Klockit Organisation 360 Reference Alignment

Interaction principles adapted from the Founder-supplied Klockit Organisation 360 reference:

| Principle | coVouched Adaptation (Implemented in `UX-001`) |
|---|---|
| Clickable summary information | Summary KPI cards (`Memberships`, `Representatives`, `Open support cases`, `Commercial proposals`) navigate to the permitted tab within the same organisation |
| Action-oriented attention items | `Organisation attention` items in the right rail expose concise, permission-checked links (`View people & access →`, `View profile →`, etc.) |
| Context-preserving navigation | All tab switches preserve `data-org-id`; guarded legacy links route only to existing permitted tools (entity-scoped routing limitation noted below) |
| Compact business information | Profile & registration uses compact label-and-value rows instead of loose multi-line cards |
| Structured user and access views | People & access presents memberships and representatives as compact responsive tables inside `overflow-x-auto` |
| Commercial record drill-down | Summary includes a compact commercial proposal drill-down row (when permitted) linking to the read-only Commercial tab |
| Categorised & expandable history | History & notes uses a compact table with expandable `<details>` for audit scope, provenance, and privacy notes |

**Exclusion:** Zero Klockit-specific business rules, data, infrastructure, or code were imported.

---

## 3. Known Routing Limitation (Entity-Scoped Legacy Tools)
- Existing legacy operator tool tabs (`organisations`, `partners`, `onboarding`, `support`) do not yet accept an entity ID parameter when entered from Organisation 360. Links in `Related destinations` clearly route to the permitted legacy tool section rather than inventing unsupported deep-link parameters or navigating to a different organisation.

---

## 4. Engineering Carry-Forward Requirements

| Capability | 1. Implemented Prototype Behaviour | 2. Simulated Behaviour | 3. Deferred Engineering Requirement & Intended Acceptance Criteria |
|---|---|---|---|
| **Organisation-scoped operational assistance** | Org 360 header, 6 tabs, clickable summaries, attention links, concise `Related destinations` | In-memory fixture state & tab-level navigation to legacy tools | Entity-scoped deep links/APIs passing canonical `organisationId`; every action executes against server-authorised scope with audit trail |
| **Issue detection & resolution** | Canonical C01 authority-readiness warning (`org-glpa`), deduplicated Needs Attention list | Deterministic in-memory projection over seeded state | Real-time rule engine over live org claims/reps/memberships; idempotent resolution workflow, SLA tracking, and operator assignment |
| **Production identity & permissions** | 25 permissions, persona switcher, fail-closed denied/restricted states (incl. C02) | Client-side simulated actor & permission matrix | Server-side OIDC/auth provider, signed sessions, backend RBAC/ABAC enforcement on every endpoint (zero client-trust) |
| **Real data & service connectivity** | Typed domain projections, EN/FR labels, synthetic fixtures | Static in-memory seed data | Persistent database, versioned migrations, API contracts matching existing projection DTOs, zero real PII in test/staging |
| **Support / case management** | Read-only support metadata count & link to legacy Support tool | Seeded synthetic support cases | Dedicated case lifecycle, internal vs external notes, attachments, escalation queues, and strict privacy separation |
| **Audit history** | Read-only metadata table (`Event`, `Ref`, `Status`, `Date`) with expandable note | Derived from synthetic fixture timestamps | Append-only immutable audit log with actor ID, reason code, before/after state references, retention policy, and export |
| **Commercial & evaluation engine integration** | Read-only proposal counts & compact activity metrics | Seeded commercial requests & counts | Authoritative billing/proposal engine and evaluation service integration preserving D49 consent boundaries and role isolation |
