# HOV-01 — COU-OP-ALIGN-002-PRE-001-CORR-001 Prerequisite Engineering Closure

**Date:** 29 December 2026  
**Existing PR updated:** [PR #20](https://github.com/Fkenogo/coVouched_prototype/pull/20) (`fix/cou-op-align-002-pre-001` → `docs/cou-op-align-002`)  
**Previous published HEAD:** `4ee415990a2c567a6b22a68fb15bb479687046b3`  
**Final functional commit:** `c5c079565ccf3e64584973df928e5322149dc20d`  
**Build asset:** `dist/assets/index-vl2g-WHp.js` (440 ms, Vite v8.4.4)  
**Data revision:** `cou-op-align-002-pre-001`  
**Expenditure:** USD 0  
**Stage:** **Implemented, fully regression-tested (588/588 domain, 885/885 browser), independently R2 reviewed (`PASS WITH NON-BLOCKING FINDINGS`). Stopped at Technical Lead review gate.**

---

## 1. START-01 / Governance Record

Full receipt: [START-01-COU-OP-ALIGN-002-PRE-001-CORR-001.md](START-01-COU-OP-ALIGN-002-PRE-001-CORR-001.md).
- Branch chain verified (`origin/main` `e17df54` → PR #17 `f563d10` → PR #18 `6ad2432` → PR #19 `79170c2` → PR #20 `4ee4159` → `c5c0795`).
- Original pre-implementation controller disposition was not demonstrated; Programme Controller and Architecture & Decision Controller formal reviews remain **PENDING** (not backdated or fabricated).
- Original PRE-001 START-01, HOV-01, and R2 reports (`6c24e16`, `cfc7904`) are preserved unchanged.

## 2. Correction A — Operator Onboarding Consistency

Files updated in `c5c079565ccf3e64584973df928e5322149dc20d`:
- `src/views/OperatorOnboardingPanels.tsx`
- `src/views/OperatorNetworkPanels.tsx`

Changes:
- In **Onboarding → Organisations**, partner organisations (`hasPartnerRelationship(org)`, e.g. `org-riftvalley`, `org-northfield`) no longer display `Open claim review` or `Open representative authority` buttons (matching `operatorExtended.ts` refusal rules).
- Partner organisations instead display `Open partner view` (`Ouvrir la vue partenaire`), linking to the **Partners** tab, alongside bilingual read-only/unavailable guidance and preserved `onboarding.assist` support-case creation.
- In **Organisations**, blocker attribution, stage wording, and responsibility labels for partner organisations are marked read-only here (EN/FR) rather than claiming `Platform operator (claim review)` or `Platform operator (delegation)`.
- Non-partner organisations (including `org-kigali-advisory`) retain their existing authorised claim/authority onboarding actions.

## 3. Capability-and-Access Matrix (Partner Operational Suspension)

Verified for genuine partner `org-northfield` (`workspaceType: 'recruitment'`, active `partnerRelationship`) while suspended vs restored:

| Capability / State | While `org-northfield` suspended | While `org-northfield` active / restored | Unrelated org (`org-kigali-advisory` / `org-glbank` / `org-riftvalley`) |
|---|---|---|---|
| Partner workspace projection (`projectPartnerWorkspace`) | **Blocked** (`partner_not_authorized`) | Allowed | Unaffected |
| Authorized workspaces switcher (`getAuthorizedWorkspaces`) | **Blocked** (Northfield absent) | Allowed (Northfield present) | Unaffected |
| Recruitment institutional access (`hasActiveInstitutionalAccess` / `hasInstitutionalPermission` / `hasInstitutionalPermissionRaw`) | **Blocked** | Allowed | Unaffected |
| Firm/agency membership (`isFirmMember` / `agencyCan` / `firmCan`) | **Blocked** | Allowed | Unaffected |
| Batch staging & invitations (`stageSyntheticPartnerBatch`, `sendPartnerInvitation`) | **Blocked** (`partner.denied`) | Allowed | Unaffected |
| Shortlist & enquiry commands (`addToPartnerShortlist`, `removeFromPartnerShortlist`, `sendPartnerEnquiry`) | **Blocked** (`partner.denied`) | Allowed | Unaffected |
| Opportunity postings accepting applications (`taking`) | **Blocked** | Allowed | Unaffected |
| Ordinary account status (`isPlatformAccountActive(daniel)`) | **Available** (unchanged: active) | Active | Unaffected |
| Personal Work Passport (`daniel`) | **Available** | Available | Unaffected |
| Directory claim status (`org-northfield.claimStatus`) | **Unchanged** (`approved`) | `approved` | Unaffected |
| Representative authority (`daniel.authorityStatus`) | **Unchanged** (`active`) | `active` | Unaffected |
| Bidder workspace (`org-kigali-advisory` / `bidder`) | **Not suspendable as partner** (`error: 'target'`) | Available | Always available |

**Scope note:** Current suspension governs recruitment-partner workspace operations for organisations with an explicit `partnerRelationship`. No wider suspension policy is invented for future organisation types (employer, academic, procurement, or bidder-only).

## 4. Compatibility & Saved-State Verification (`loadDemoState()`)

Tested directly against `loadDemoState()` with mocked `window.localStorage` (`DEMO_STORAGE_KEY`) in `src/domain/__tests__/organisationIdentity.test.ts`:

| Legacy saved-state scenario | Observed behaviour on `loadDemoState()` |
|---|---|
| Legacy `org-kigali-advisory` with `isPartnerWorkspace: true` | Normalised to `bidder`, `partnerRelationship: undefined`, `isPartnerWorkspace: undefined` |
| Legacy `org-northfield` with `isPartnerWorkspace: true` only | Adopts authoritative seed `partnerRelationship` (`active`) |
| Stale/duplicate `partnerAccessSuspended` (`['org-kigali-advisory', 'org-legacy-unknown', 'org-northfield', 'org-northfield']`) | Filtered & deduplicated to `['org-northfield']` |
| Unknown legacy org with only `isPartnerWorkspace: true` | Does **not** infer partnership; strips `isPartnerWorkspace` and `partnerRelationship` |
| Unrelated accepted synthetic data (`language: 'fr'`, `workRecords`) | Preserved across same `schemaVersion` load |
| Older `schemaVersion` | Clean reset to seed while preserving UI `language` preference |
| Kigali permissions after removing `isPartnerWorkspace` | `canVerifyRecords`, `canIssueOffers`, `canManageRepresentatives`, `verification.respond`, `records.issue` all remain `false` |

`DATA_REVISION`: `'cou-op-align-002-pre-001'` (`staleSave()` flags `'ws-per-001-opp-corr-001'` as stale without mutating storage).

## 5. Final-Revision Regression Suite (`c5c079565ccf3e64584973df928e5322149dc20d`)

| Command / Suite | Executed | Passed | Failed | Errors |
|---|---|---|---|---|
| `npm run lint` (`tsc --noEmit`) | — | PASS | 0 | 0 |
| `npm run build` (`vite build`) | — | PASS (`dist/assets/index-vl2g-WHp.js`, 440 ms) | 0 | 0 |
| `./node_modules/.bin/tsx --test src/domain/__tests__/*.test.ts` | 588 | 588 | 0 | 0 |
| `node scripts/verify-org-identity.mjs` (CORR-001) | 19 | 19 | 0 | 0 |
| `node scripts/verify-personal.mjs` | 100 | 100 | 0 | 0 |
| `node scripts/verify-employer.mjs` | 97 | 97 | 0 | 0 |
| `node scripts/verify-recruitment.mjs` | 76 | 76 | 0 | 0 |
| `node scripts/verify-recruitment-corr.mjs` | 47 | 47 | 0 | 0 |
| `node scripts/verify-bidder.mjs` | 91 | 91 | 0 | 0 |
| `node scripts/verify-bidder-corr.mjs` | 57 | 57 | 0 | 0 |
| `node scripts/verify-buyer.mjs` | 76 | 76 | 0 | 0 |
| `node scripts/verify-academic.mjs` | 68 | 68 | 0 | 0 |
| `node scripts/verify-opportunities.mjs` | 69 | 69 | 0 | 0 |
| `node scripts/verify-opportunities-structured.mjs` | 185 | 185 | 0 | 0 |
| **Browser total** | **885** | **885** | **0** | **0** |

All browser suites ran with `PLAYWRIGHT_CORE=/tmp/pewa-verify-cand/node_modules/playwright-core BASE_URL=http://127.0.0.1:4241` against the freshly built `dist/`.

## 6. Independent R2 Review Results

- **Reviewer:** Independent R2 Reviewer (read-only subagent `b7955536-7bf7-4150-887d-e870ab1718f3`)
- **Reviewed commit:** `c5c079565ccf3e64584973df928e5322149dc20d`
- **Verdict:** **`PASS WITH NON-BLOCKING FINDINGS`**
- **Prior R2 reports preserved:** `6c24e16` (`PASS WITH NON-BLOCKING FINDINGS`), `cfc7904` (`PASS`).
- **Non-blocking findings carried forward (no functional impact):**
  - `R2-C01`: Inline comment in `organisationIdentity.test.ts:233` mentions custom opportunity/shortlist whereas assertions verify `language: 'fr'` and `workRecords.length`.
  - `R2-C02`: Employer-only permission check inside the CORR-001 test case is covered indirectly via existing AC-01–03 checks.
  - `R2-C03`: Post-restoration check in `verify-org-identity.mjs:189` scopes to `header, nav, body` broadly (vs `header, nav` during suspension on line 154).

## 7. Refreshed Preview & Screenshot Evidence

- **Preview URL:** `http://127.0.0.1:4241` (built from `c5c079565ccf3e64584973df928e5322149dc20d`, asset `dist/assets/index-vl2g-WHp.js`, revision `cou-op-align-002-pre-001`)
- **Screenshots:** `docs/screenshots/cou-op-align-002-pre-001-corr-001/` (`01`–`12`, covering EN/FR Overview, Kigali bidder, Northfield read-only, Onboarding partner gating, Northfield suspended, customer Daniel suspended, Kigali bidder unaffected, Northfield restored, customer Daniel restored)

## 8. Refined Integration Plan (Planning Only)

| Order | PR | Branch → Base | Merge gate / notes |
|---|---|---|---|
| 1 | #17 | `feat/personal-workspace-alignment` → `main` | Founder-accepted structured opportunity baseline (`09ddcbbc` + closure docs) |
| 2 | #18 | `docs/cou-op-align-001` → retarget to `main` after #17 | Docs-only Operator Console assessment |
| 3 | #19 | `docs/cou-op-align-002` → retarget to `main` after #18 | Experience decision package; requires formal Programme & Architecture & Decision Controller reviews |
| 4 | #20 | `fix/cou-op-align-002-pre-001` → retarget to `main` after #19 | Prerequisite correction (`c5c0795` + closure docs); Technical Lead gate |

**Safe Phase 1 starting point:** head of `fix/cou-op-align-002-pre-001` (once reviewed/authorised by the Technical Lead). No merges, retargeting, branch deletion, or deployment performed.

## 9. State Separation & Stop Condition

- **Implemented:** Yes (`6c24e16` → `cfc7904` → `c5c0795`)
- **Tested:** Yes (588/588 domain, 885/885 browser, 0 failures/errors)
- **Independently reviewed:** Yes (`PASS` on `cfc7904`, `PASS WITH NON-BLOCKING FINDINGS` on `c5c0795`)
- **Founder-accepted / Merged / Deployed:** No

**STOP at the Technical Lead review gate.**
