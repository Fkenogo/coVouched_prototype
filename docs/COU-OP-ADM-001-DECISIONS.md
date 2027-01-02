# COU-OP-ADM-001 — Administration Decisions & Refinements

**Project:** coVouched  
**Programme:** Operator Console Experience Alignment — Alternative B  
**Lifecycle:** G3 Experience Prototype  
**Date:** 2 January 2027  
**Authorising authority:** Founder direction  
**Review authority:** Technical Lead  
**Additional expenditure:** USD 0

## Founder Direction (2 January 2027)

> "Approve all D-A01–D-A07 recommendations and ADM-R01–ADM-R05 refinements. Additional feedback: None. Proceed with the authorised next assignment."

## Approved Decisions (`D-A01`–`D-A07`)

| ID | Decision | Status |
|---|---|---|
| **D-A01** | Five-tab Administration structure: `Summary` (default landing), `Operator team`, `Roles & permissions`, `Platform settings`, `Audit & activity`. | **APPROVED** |
| **D-A02** | Simulated internal operator invitations (`pending_invite`) inside canonical extended operator state (`ExtendedOperations.staffInvites`). No email sent, no credentials created, no real identity provisioned. | **APPROVED** |
| **D-A03** | Read-only role template comparison in `Roles & permissions`; individual access management remains under `Operator team`. No custom role builder or new permission keys. | **APPROVED** |
| **D-A04** | Existing two platform settings (`partnerOnboardingPaused`, `maintenanceNotice`) plus bounded informational read-only treatment of deferred platform policies. No fake toggles. | **APPROVED** |
| **D-A05** | Dedicated Suspend / Restore operator action sheets with explicit identity, current/proposed state, impact summary, required reason, and confirmation checkbox. | **APPROVED** |
| **D-A06** | Retain all 13 `Existing tools` destinations as the transitional bridge until whole-console experience review. | **APPROVED** |
| **D-A07** | Preserve canonical console audit ownership (`operatorOps.audit`), keep `commercialDemo.audit` scoped to Commercial, and integrate accepted Bun 1.5.0 tooling qualification handover (`docs/HOV-01-COU-OP-PREVIEW-COMPLIANCE-001-CLOSE-001.md`) in Stage A docs-only PR. | **APPROVED** |

## Approved Technical Lead Refinements (`ADM-R01`–`ADM-R05`)

| ID | Refinement | Implementation Approach |
|---|---|---|
| **ADM-R01** | Needs Attention distinguishes genuine risks from intentional administrative states. | `projectAdminNeedsAttention` surfaces only genuine risk/review conditions (single-administrator continuity risk, unresolved pending invitations, delegated access exceptions). Suspended operators, paused partner onboarding, and visible maintenance notices appear strictly in contextual summaries rather than as unresolved risk alerts. |
| **ADM-R02** | Pending invitations do not grant access, count as active operators or appear as available support case assignees. | Stored separately in `ExtendedOperations.staffInvites` (never merged into selectable `StaffId` / `ext.staff`). Cannot authenticate, cannot hold effective permissions, do not satisfy `isLastAdministrator`, do not count toward active operator/admin totals, and never appear in support case assignee pickers. |
| **ADM-R03** | Audit visibility must not expose restricted information indirectly. | Both `Administration → Audit & activity` and legacy `OperatorAuditPanel` use `projectAdminAuditEntries`, which checks the viewer's read permission for each entry's scope. Unauthorised entries redact `target`, `targetLabel`, `reason`, `detail`, and contextual links before search/filtering/counting so restricted values cannot be probed via search hits or filters. |
| **ADM-R04** | Role presentation accommodates future role templates without redesign. | `Roles & permissions` derives role columns and counts dynamically from `Object.keys(ROLE_PERMISSIONS)`, `OPERATOR_PERMISSION_GROUPS`, and `ALL_OPERATOR_PERMISSIONS` with responsive horizontal scrolling rather than a hardcoded three-column layout. |
| **ADM-R05** | Existing tools and Administration operate on the same canonical state. | Both surfaces read and mutate `ext.staff`, `ext.staffInvites`, `ext.partnerOnboardingPaused`, `ops.maintenanceNotice`, and `ops.audit` through `applyOperatorCommand`. No parallel operator, permission, configuration, or audit stores are introduced. |

## Authority Sources

- `HOV-01-COU-OP-ADM-001-PRE-001.md`
- `docs/COU-OP-ALIGN-002-NAVIGATION-OPTIONS.md`
- `docs/COU-OP-TRUST-001-DECISIONS.md`
- `docs/COU-OP-OPS-001-DECISIONS.md`
- `docs/COU-OP-COM-001-DECISIONS.md`
- `docs/HOV-01-COU-OP-PREVIEW-COMPLIANCE-001-CLOSE-001.md` (integrated via Stage A PR #33, merge SHA `aea08f7cd99519f877995f7c6096b2ee2d9bd571`)

## Explicit Exclusions Preserved

- No Commercial P2, Main Overview redesign, or Existing tools retirement.
- No production authentication, IdP/SSO, MFA, real invitation delivery, credentials, databases, or new permission keys.
- Protected application candidate pin remains `38d0bbb721bedb23db4ba36e332e5f2e452a6891`.
