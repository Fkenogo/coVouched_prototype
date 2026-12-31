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
