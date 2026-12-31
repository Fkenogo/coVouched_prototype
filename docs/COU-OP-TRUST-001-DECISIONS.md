# COU-OP-TRUST-001 — Recorded decisions

Programme: COU-OP-ALIGN-002, Phase 2 (Directory and trust management). This record extends the existing
programme's decision records; it is not a separate register.

## D-T01 — Founder-approved Trust & Safety experience alignment (31 December 2026)
Five functional areas: Verification activity; Claims & authority; Credential integrity; Reports & disputes;
Moderation. The whole Operator Console experience is developed and accepted before production engineering
adoption. This approval covers a prototype only: no production engine, enforcement, permission or migration.

## D-T02 — Dispositions of the four questions raised in HOV-01-COU-OP-ALIGN-002-P3-INT-001 §9
| Question | Disposition for the prototype |
|---|---|
| Sanction and appeal rules | Deferred. Existing restrictions only; appeals are labelled prototype states. |
| Opportunity moderation home | Trust & Safety gives integrity context; Services owns publication and lifecycle. |
| Exceptional evidence access | Deferred and not implemented. |
| New permissions | Deferred. Existing permissions are reused. |

## D-T03 — Engineering choices within the approved boundaries
- Claims tab reads with `organisations.view`; all other tabs, and every dispute or moderation matter, need `support.view`. Workspace entry needs at least one permitted tab.
- A support case stays one record under its own reference (for example `SUP-002`); it is never copied into a new reference.
- One matter may be listed in two tabs (for example a representation dispute) under one reference.
- Prototype-only matters are labelled, and their outcomes are recorded through the existing operator command and audit path with `support.manage`.
- One synthetic organisation with a claim under review is seeded so existing claim controls can be demonstrated.

## D-T04 — CORR-001 clarifications (`COU-OP-TRUST-001-CORR-001`, 31 December 2026)
- **Commercial Claims access (prototype permission reuse):** The Commercial operator role retains read-only access to **Claims & authority** solely through its existing `organisations.view` permission, limited to organisation claim and representative authority metadata. It receives zero support case notes, private evidence, or investigation contents, and cannot decide claims, manage disputes, or take enforcement actions. Finer Trust & Safety permissions remain deferred to production engineering.
- **Audit and case-note separation:** Escalation uses a dedicated `escalationReason` input separate from the internal case note / resolution field so private case notes are never copied into audit-reason entries.
- **Tab return position:** Returning to Trust & Safety evaluates tab access and open-record access independently, so closing or resolving a linked record elsewhere keeps the operator on the selected Trust tab (falling back to the first permitted tab only when the tab itself is no longer accessible).

## D-T05 — Six-tab Summary & Operational Workspace Refinement (`COU-OP-TRUST-001-UX-001`, 31 December 2026)
- **Founder direction:** Move the five clickable trust indicator cards and the **Needs Attention** worklist into a dedicated **Summary** tab as the default landing experience, keeping all five operational tabs (**Verification activity**, **Claims & authority**, **Credential integrity**, **Reports & disputes**, **Moderation**) uncluttered and task-focused.
- **Permission-aware Summary:** Summary shows only the cards and Needs Attention records authorised for the current operator (e.g. Commercial operators see only the Claims indicator and authorised Claims metadata, with zero dispute, credential, moderation, or support case data).
- **No new primary navigation or permissions:** Remains within the existing Alternative B **Trust & Safety** area and existing permission matrix. This refinement does not constitute final Founder experience acceptance.

## D-T06 — Founder acceptance of six-tab Trust & Safety experience (`COU-OP-TRUST-001-INT-001`, 31 December 2026)
- **Verbatim Founder approval:**
  > revised six-tab Trust & Safety experience is accepted for integration in protoytpe experience
  >
  > proceed
- **Scope of acceptance:**
  - `COU-OP-TRUST-001`
  - `COU-OP-TRUST-001-CORR-001`
  - `COU-OP-TRUST-001-UX-001`
  - Decision `D-T05`
  - Functional candidate `f1347475864ab01e901822134ca7d3d581155cd7`
  - Immutable candidate preview: `https://4bb410a5.covouched-prototype-preview.pages.dev`
- **Authority limit:** Authorises prototype integration into `main` and publication to the stable prototype preview under existing standing authority and publication safeguards. Does **not** authorise production engineering adoption, new permissions, database migrations, or additional expenditure.

## D-T07 — Phase 2 closure: Directory and Trust Management (`COU-OP-TRUST-001-INT-001`, 31 December 2026)
- **Integration & publication:** PR #26 merged into `main` via history-preserving `--merge` at `443897fa5f783304306eb0654742de32a3cab594` (ancestors verified: `e63cd00`, `f134747`, `1a48b4a`, `ce5a4f9`). Published to stable preview `https://covouched-prototype-preview.pages.dev` (deployment `595981c6-f6fa-4405-b95f-eaafb18abde9`, immutable `https://595981c6.covouched-prototype-preview.pages.dev`, bundle `assets/index-ZMSTKk-D.js`, SHA-256 `c40727007a77097a572bf65fa09c13100064a19e4cd02a5b419f35dff4b6961c`).
- **Publication-control reconciliation:** `PROTECTED_CANDIDATE_SHA` and `EXPECTED_PIN` advanced to `443897fa5f783304306eb0654742de32a3cab594` in a bounded closure PR (`chore/cou-op-trust-001-closure`, 31/31 safeguards pass).
- **Phase 2 status:** **CLOSED** (prototype G3 stage). Both **Unified Directory** (Organisations, Partners, Individuals) and **Trust & Safety** (6-tab experience) are integrated, hosted-verified, and Founder-accepted as prototypes.
- **Next experience alignment area:** **Services** (not started under this assignment).
- **Retained production engineering deferrals (not implemented in prototype):**
  - Production authentication and authorisation.
  - Persistent case management.
  - Production verification and enforcement engines.
  - Sanction and appeal policy.
  - Exceptional evidence access.
  - Immutable server-side audit.
  - Production-scale retrieval and aggregation.
  - Database migrations.
  - Native French copy review.
