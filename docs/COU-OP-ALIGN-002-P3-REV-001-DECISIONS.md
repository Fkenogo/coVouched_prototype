# COU-OP-ALIGN-002-P3-REV-001 — Governance Decisions & Scalability Requirements

**Date:** 30 December 2026  
**Authority:** coVouched Technical Lead — Founder direction approved 30 December 2026  
**Stage:** G3 — Experience Prototype  
**Supersedes:** Original Assignment B — `COU-OP-ALIGN-002-P3` (Individuals Directory and Individual Account 360)  
**Branch:** `feat/cou-op-align-002-p3-individuals`  
**Starting SHA (consolidated `origin/main` post-P2 merge):** `0baa1afabfbfacc69521755871f223a72a736ea6`  
**Additional expenditure:** USD 0

> **Operating principle (Founder-approved):**  
> Organisations are managed as relationships.  
> Individuals are managed as a network.  
> Exceptions are managed as cases.

---

## 1. Supersession Notice

This record supersedes the previous **Individual Account 360** design described in Section 5 of [COU-OP-ALIGN-002-360-EXPERIENCES.md](COU-OP-ALIGN-002-360-EXPERIENCES.md) and referenced in prior P3 planning materials.

- Historical design and acceptance records are preserved verbatim and are **not** silently rewritten.
- Organisation 360, Partner 360, unified Directory navigation (`Organisations | Partners | Individuals`), privacy decisions, and all accepted customer workspace experiences remain unchanged and approved.
- No prior P3 branch (`feat/cou-op-align-002-p3-individuals`) existed prior to this assignment; no superseded P3 source components required retirement.

---

## 2. Authorising Decisions (`D01`–`D06`)

Recorded under the `COU-OP-ALIGN-002-P3-REV-001` decision numbering sequence:

### D01 — Search-first Individuals Directory
The Individuals segment is primarily an account lookup facility, not a browsable customer relationship database. The landing view must not automatically load or render a large list of individual accounts.

### D02 — Compact Account Summary
Replace the detailed multi-tab Individual Account 360 with a compact Account Summary and existing authorised account administration controls. Do not reproduce Work Passport contents (employment, education, skills, qualifications, credentials, documents, applications, or detailed activity) in operator views.

### D03 — Self-service-first management
Routine individual account and Work Passport maintenance remains the individual’s responsibility through the existing personal workspace.

### D04 — Exception-based intervention
Operational intervention is driven by legitimate support, account access, Trust & Safety, verification, and privacy cases. Operators intervene only when an authorised operational need arises.

### D05 — Population intelligence
Individual network growth, adoption, engagement, and market composition should be understood through aggregate statistics rather than detailed individual profiles. Aggregate visibility does **not** grant access to underlying individual records.

### D06 — Scalable and privacy-preserving access
Use bounded retrieval, explicit minimum-necessary projections, and existing permission enforcement. Do not expose the entire individual population to the operator interface. Prevent unrestricted wildcard enumeration and bulk export.

---

## 3. Reconciled Contract Boundaries

The prototype implementation (`src/domain/operatorIndividuals.ts`) enforces strict separation across five logical operations:

| Operation | Contract | Permission Boundary |
|---|---|---|
| Population summary retrieval | `projectIndividualPopulationSummary(state, actor)` | `accounts.view` **or** `analytics.view` (aggregates only; zero PII/IDs) |
| Individual account search | `searchIndividualAccounts(state, actor, request)` | `accounts.view` required; empty/wildcard/1-char queries rejected; bounded `limit` (max 25); cursor continuation; exact-match email/phone only without returning contact values |
| Compact account summary | `projectIndividualAccountSummary(state, actor, accountRef)` | `accounts.view` required; on-demand single-account fetch; minimum-necessary fields only; operator personas excluded |
| Account administration | Existing `applyOperatorCommand({ kind: 'account', ... })` | `accounts.suspend` required; confirmation + reason + audit entry; no new admin engine |
| Contextual operational cases | Exact `personId` match against existing `ext.cases` | `support.view` required for minimal case refs; deep links to legacy Support tool (no new case engine) |

---

## 4. Future Production Scalability Requirements (Not Authorised Now)

The following are documented future engineering requirements for production scale (hundreds of thousands to millions of individuals). They do **not** authorise provisioning infrastructure or implementing production services during G3:

1. **Indexed server-side account search** (normalized name tokens, unique account reference, hashed/indexed exact email and phone lookups).
2. **Cursor-based pagination** over stable sort keys (no offset scans on large tables).
3. **On-demand account detail retrieval** via dedicated single-record API endpoints.
4. **Precomputed aggregate statistics** (materialized views or scheduled rollups for population indicators).
5. **Search rate limiting** per operator actor and tenant/role.
6. **Protection against account enumeration** (minimum query length, exact-match contact lookup, no wildcard dumps, anti-scraping controls).
7. **Access auditing** (append-only audit entries for searches, contact-identifier lookups, and account summary views).
8. **Privacy-preserving aggregation** (minimum cell-size thresholds / k-anonymity where cohorts could re-identify individuals).
9. **Restricted bulk extraction** (no routine bulk export; any legal/compliance export requires separate governed workflow and dual approval).
10. **Production-scale performance qualification** (load testing at target volumes prior to launch; prototype tests do not certify production readiness).

---

## 5. Explicit Exclusions and Deferrals

Not authorised in `COU-OP-ALIGN-002-P3-REV-001`:

- Detailed Individual Account 360 or multi-tab individual profiles.
- Operator access to Work Passport contents, skills, employment/education, documents, or confidential applications.
- Individual commercial relationship management or profiling.
- Bulk individual account browsing or extraction.
- New account/identity models, production auth, provider selection, DB migrations, analytics infrastructure, or telemetry pipelines.
- Full Operations, Trust & Safety, verification dispute, or privacy-request engines.
- New commercial, billing, payment, role, or permission expansion.
- Additional infrastructure or expenditure (USD 0).

---

## 6. Governance Reconciliation Note

- **Programme Controller / Architecture & Decision Controller reconciliation:** Scope, decision numbering (`D01`–`D06`), and superseded provisions have been recorded in this file and cross-referenced in `COU-OP-ALIGN-002-360-EXPERIENCES.md` and `COU-OP-ALIGN-002-P1-UX-001-DECISIONS.md`. No controller identities, sign-offs, or external approvals are invented here; final approval remains at the Technical Lead review and Founder experience acceptance gate.

---

## 7. Founder Experience Acceptance Record (`COU-OP-ALIGN-002-P3-INT-001`)

**Date:** 30 December 2026  
**Authority:** Standing prototype integration and preview publication authority (`COU-OP-PREVIEW-AUTH-001` and subsequent approved amendments)

The Founder completed the corrected hosted Individuals Directory walkthrough and confirmed:

> "Completed the walkthrough. It is acceptable and we can proceed."

| Record | Value |
|---|---|
| Accepted assignments | `COU-OP-ALIGN-002-P3-REV-001`, `COU-OP-ALIGN-002-P3-REV-001-CORR-001` |
| Accepted functional SHA | `23f2566abf709c9d73d6892a1c34345bb80296c6` |
| Accepted immutable preview | https://dd774feb.covouched-prototype-preview.pages.dev |
| Accepted served bundle | `assets/index-AThcnrSB.js` (`SHA-256: 4c6f3fa5605c84c3fbed1be1c602f6d8dd4c2eddaef34f8e614b953a607742a9`) |
| Acceptance date | 30 December 2026 |
| Routine engineering refinements | `INT-01` (exact-case route consistency + console wiring), `INT-02` (jump-to-search shortcuts + bounded worklist + mobile check), `INT-03` (Workbox `autoUpdate` flags `skipWaiting: true` / `clientsClaim: true` with `injectRegister: false`) |
| Final integration functional candidate | `9792d85ab5faaf25cf7f94e3f4356832df47fd3e` (independent targeted R2: `PASS`, 0 blocking) |
| Carry-forward production requirements | Retained in Section 4 above (`INT-04`); not implemented in prototype closure |
| Additional expenditure | USD 0 |

Historical review and correction records (`HOV-01-COU-OP-ALIGN-002-P3-REV-001.md` and `HOV-01-COU-OP-ALIGN-002-P3-REV-001-CORR-001.md`) are preserved unchanged.
