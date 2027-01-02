# HOV-01 — `COU-OP-ADM-001`
## Administration Experience Implementation Handover

**Project:** coVouched  
**Programme:** Operator Console Experience Alignment — Alternative B  
**Lifecycle:** G3 Experience Prototype  
**Implementation owner:** Coding Agent  
**Review authority:** Technical Lead  
**Independent review:** R2, fresh-context reviewer (`2da96c45-cdd1-417a-8215-6c1b454560a3`)  
**Additional expenditure:** **USD 0**  
**Stop gate:** **STOP at Technical Lead implementation review and Founder Administration experience acceptance.**  
**Next owner:** coVouched Technical Lead, followed by Founder experience walkthrough.

> [!IMPORTANT]
> **Lifecycle state separation:**
> - **Stage A tooling documentation (`PR #33`):** `IMPLEMENTED` → `TESTED` → `INDEPENDENTLY REVIEWED (R2 PASS)` → **`MERGED`** (`aea08f7cd99519f877995f7c6096b2ee2d9bd571`).
> - **Stage B Administration (`feat/cou-op-adm-001`):** `IMPLEMENTED` → `TESTED` → **`INDEPENDENTLY REVIEWED (Delta R2 PASS)`** (`1cc1b32ca4baf9f9b8fc8de21c952a8ee6cb8771`). **NOT merged. NOT Founder-accepted. NOT deployed to Cloudflare.**
> - **Protected published application SHA:** **`38d0bbb721bedb23db4ba36e332e5f2e452a6891`** (unchanged).
> - **Stable preview:** `https://covouched-prototype-preview.pages.dev` (unchanged; immutable recovery `https://86258ee7.covouched-prototype-preview.pages.dev`).

---

## 1. START-01 / PRG-01 Receipts

### Receipt 1 — Initial Pre-Stage-A Baseline
| Item | Expected | Verified |
|---|---|---|
| Repository | `https://github.com/Fkenogo/coVouched_prototype.git` | Exact match |
| Remote `main` | `1bea409d6a91ec37164f3937bc4fbb3cf4bdeba6` | Exact match |
| Protected application SHA | `38d0bbb721bedb23db4ba36e332e5f2e452a6891` | Exact match (`scripts/publish-preview.sh:44`) |
| Open PRs | None | None (`no open pull requests`) |
| PR #32 | Merged | `MERGED` at `2027-01-02T11:38:30Z` (`1bea409d6a91ec37164f3937bc4fbb3cf4bdeba6`) |
| Root checkout | Preserve stale checkout | `/Volumes/PRODUCTION/Projects/coVouched_prototype` (`c588347`, behind 222) untouched (`M dev-dist/sw.js`, `?? .claude/`, `?? .wrangler/`, `?? package-lock.json`) |
| Toolchain | Node / Bun / gh | `node v26.3.1`, `/Users/theo/.bun/bin/bun 1.5.0`, `gh 2.98.0` |

### Receipt 2 — Post-Stage-A Implementation Baseline
| Item | Value |
|---|---|
| Stage A branch | `docs/cou-op-preview-tooling-closure` |
| Stage A commit | `7703ea9329fde92382cafd95bc3e06d23c705f0c` |
| Stage A PR | **PR #33** (`MERGED` via `--merge --match-head-commit`) |
| Stage A R2 verdict | **`PASS`** (`3a59812c-9498-43a3-a1c1-0bf2781f1b08`, 0 blocking / 0 material / 0 non-blocking) |
| Post-Stage-A `origin/main` | **`aea08f7cd99519f877995f7c6096b2ee2d9bd571`** |
| Stage B worktree & branch | `/Volumes/PRODUCTION/Projects/coVouched_prototype/.claude/worktrees/adm-001` (`feat/cou-op-adm-001`, branched from `aea08f7`) |
| Clean frozen install | `/Users/theo/.bun/bin/bun install --frozen-lockfile` (`bun.lock` SHA-256 unchanged: `34a1a720f13366a28d824d4e0a60dd575290da59a22c35e05f0122e0d353caf8`) |
| Protected candidate pin | `38d0bbb721bedb23db4ba36e332e5f2e452a6891` (preserved unchanged) |

---

## 2. Founder Decisions & Candidate Identity

- **Decision record:** `docs/COU-OP-ADM-001-DECISIONS.md` (Founder direction dated 2 January 2027: `D-A01`–`D-A07` and `ADM-R01`–`ADM-R05` approved verbatim).
- **Functional candidate SHA (R2-passed):** **`1cc1b32ca4baf9f9b8fc8de21c952a8ee6cb8771`** (parent `f0d601eaf786ba143a82c198cb0d97f0671909a3`).
- **Implementation branch:** `feat/cou-op-adm-001` (unmerged; PR created upon handover).

---

## 3. Capability & Canonical Reuse Matrix

| Area | Reusable Canonical Source | Implementation | Parallel Store? |
|---|---|---|---|
| **Navigation & Routing** | `ALTERNATIVE_B_AREAS`, `OperatorRoute`, `resolveOperatorRoute` (`src/domain/operatorNavigation.ts`) | Activated `admin` area (`phase1Active: true`); added `adminTab?` / `adminRef?`; fail-closed `area_denied`, `restricted_tab`, and `unknown_record` handling | None |
| **Summary** | `ext.staff`, `ext.staffInvites`, `ROLE_PERMISSIONS`, `ext.partnerOnboardingPaused`, `ops.maintenanceNotice`, `ops.audit` | `projectAdminSummaryCards`, `projectAdminNeedsAttention`, `projectAdminIntentionalStates` in `src/domain/operatorAdmin.ts` | None |
| **Operator team** | `getExtendedOperations(state).staff`, `staff` command (`operators.manage`) | Added `ExtendedOperations.staffInvites` + `staffInvite` command; searchable/filterable table; dedicated Suspend / Restore sheet; access management matrix | None (`staffInvites` extends canonical `ExtendedOperations`) |
| **Roles & permissions** | `ROLE_PERMISSIONS` (3 templates), `ALL_OPERATOR_PERMISSIONS` (25 keys), `OPERATOR_PERMISSION_GROUPS` (13 groups) | Dynamic read-only matrix & delegated exceptions lens (`projectAdminRoleComparison`) | None |
| **Platform settings** | `OnboardingPauseConfig`, `NoticeConfig` (`src/views/OperatorServicePanels.tsx`), `configuration` & `notice` commands | Reused exported components directly + 5 read-only deferred policy cards (`DEFERRED_PLATFORM_POLICIES`) | None |
| **Audit & activity** | `getOperatorOperations(state).audit` | Shared privacy-safe `projectAdminAuditEntries` used in both `OperatorAdminWorkspace.tsx` and legacy `OperatorAuditPanel` | None (`commercialDemo.audit` stays scoped to Commercial) |

---

## 4. `ADM-R01`–`ADM-R05` Compliance

- **`ADM-R01` (Risk vs intentional states):** `projectAdminNeedsAttention` surfaces only genuine risk/review items (`single-admin-continuity`, pending invitations, delegated access exceptions). Suspended operators, paused partner onboarding, and visible maintenance notices appear in `Current administrative state` instead of risk alerts.
- **`ADM-R02` (Pending invitation isolation):** Stored in `ExtendedOperations.staffInvites` (`status: 'pending_invite'`, `syntheticOnly: true`). Cannot authenticate, hold effective permissions, satisfy `isLastAdministrator()`, count as active operators/admins, or be assigned support cases.
- **`ADM-R03` (Audit privacy & redaction):** `projectAdminAuditEntries` enforces per-scope read permissions (`operators.view`, `configuration.view`, `accounts.view`, `organisations.view`, `partners.view`, `support.view`, `onboarding.view`, `commercial.view`, `evaluations.view`, `health.view`). Unauthorised entries redact `target`, `targetDisplay`, `reason`, `detail`, `destination`, and mask `scope` to `${category}:restricted` **before** search, filter dropdowns, counts, and detail panels in both Administration and legacy `OperatorAuditPanel`.
- **`ADM-R04` (Dynamic role templates):** Role overview cards, matrix columns, and route ref validation all derive dynamically from `ROLE_PERMISSIONS`, `OPERATOR_PERMISSION_GROUPS`, and `ALL_OPERATOR_PERMISSIONS`.
- **`ADM-R05` (Canonical sync with Existing tools):** All 13 legacy tabs remain accessible in `Existing tools` and read/mutate the exact same canonical state via `applyOperatorCommand`.

---

## 5. Verification Results (Actual Executed Evidence)

| Gate | Command / Suite | Result |
|---|---|---|
| Frozen-lockfile install | `/Users/theo/.bun/bin/bun install --frozen-lockfile` | **PASS** (`bun.lock` unchanged) |
| Typecheck | `./node_modules/.bin/tsc --noEmit` | **PASS** (0 errors) |
| Production build | `/Users/theo/.bun/bin/bun run build` | **PASS** (`vite v8.4.4`, 23 precache entries) |
| Domain test suite | `node --import tsx --test src/domain/__tests__/*.test.ts` | **659 / 659 PASS** (650 baseline + 9 new `operatorAdmin.test.ts`, 0 fail, 0 skipped) |
| Publication safeguards | `bash scripts/test-publish-preview.sh` | **31 / 31 PASS** (0 fail) |
| **New Administration browser suite** | `scripts/verify-operator-admin.mjs` (against `1cc1b32`) | **23 / 23 PASS** (0 console/page errors, 0 mobile overflow at 390 px) |
| **Existing Operator Console suites (6/6)** | `verify-operator-p1` (42/42), `p2` (41/41), `p3` (39/39), `trust` (57/57), `ops` (37/37), `commercial` (27/27) | **243 / 243 PASS** |
| **Existing Customer workspace suites (11/11)** | `academic` (68/68), `bidder` (91/91), `bidder-corr` (57/57), `buyer` (76/76), `employer` (97/97), `opportunities` (69/69), `opportunities-structured` (185/185 standalone\*), `org-identity` (19/19), `personal` (100/100), `recruitment` (76/76), `recruitment-corr` (47/47) | **885 / 885 PASS** |
| **Total browser matrix (18 suites)** | 17 existing + 1 new Administration suite | **1,151 / 1,151 PASS** |

*\*Note: `verify-opportunities-structured.mjs` initially reported 184/185 (`manual shortlist updates status without units`) while running concurrently with `verify-operator-admin.mjs` against a sibling preview instance; re-running standalone passed **185/185** cleanly with zero console or page errors.*

---

## 6. Independent R2 Review History

| Pass | Reviewer Conversation | Reviewed SHA | Verdict | Findings Summary |
|---|---|---|---|---|
| Initial R2 | `2da96c45-cdd1-417a-8215-6c1b454560a3` | `f0d601eaf786ba143a82c198cb0d97f0671909a3` | `FAIL` | 0 blocking, 2 material (`M1`: raw `entry.scope` leak on redacted audit entries; `M2`: `onboarding:assist` mapped to `support.view` instead of `onboarding.view`), 4 non-blocking (`N1`–`N4`). |
| **Delta R2** | `2da96c45-cdd1-417a-8215-6c1b454560a3` | **`1cc1b32ca4baf9f9b8fc8de21c952a8ee6cb8771`** | **`PASS`** | **0 blocking, 0 material, 0 non-blocking.** All 6 findings (`M1`, `M2`, `N1`–`N4`) verified resolved. |

---

## 7. Candidate Preview Publication Status — **BLOCKED (Publisher Limitation)**

> [!WARNING]
> **Section 18 Stop Condition Triggered — Candidate Preview NOT Published.**  
> `scripts/publish-preview.sh` hardcodes `readonly PRODUCTION_BRANCH="main"` (line 36) and unconditionally passes `--branch="$PRODUCTION_BRANCH"` to `wrangler@4.177.0 pages deploy` (line 420). Invoking it on `feat/cou-op-adm-001` would **overwrite the stable preview** (`https://covouched-prototype-preview.pages.dev`), which is explicitly prohibited under Sections 18 and 20.  
>
> Per Section 18 instructions:
> - **No** direct Wrangler deployment bypass was executed.
> - **No** edits were made to `scripts/publish-preview.sh`.
> - **No** symlinked dependencies were reused.
> - **No** advancement of `PROTECTED_CANDIDATE_SHA` (`38d0bbb721bedb23db4ba36e332e5f2e452a6891`).
> - Live stable preview (`https://covouched-prototype-preview.pages.dev`) and immutable recovery deployment (`https://86258ee7.covouched-prototype-preview.pages.dev`) remain untouched.
>
> **Unblocking options for Technical Lead:** Either (a) authorise a separate bounded enhancement to `scripts/publish-preview.sh` adding a `--candidate-branch <branch>` preview-only deployment mode, or (b) authorise an exceptional preview publication after review.

---

## 8. Founder Walkthrough Screenshots (`docs/screenshots/cou-op-adm-001/`)

All 11 walkthrough screenshots were captured locally from the clean Bun 1.5.0 build of `1cc1b32ca4baf9f9b8fc8de21c952a8ee6cb8771` (`verify-operator-admin.mjs`):

1. `01-summary.png` — Administration Summary landing (2x2 indicators, Needs attention: Single administrator risk, Current administrative state, Recent administrative activity).
2. `02-operator-team.png` — Searchable/filterable Operator team directory.
3. `03-operator-detail.png` — Individual operator detail (role, status, effective permissions).
4. `04-simulated-invitation.png` — Simulated internal operator invitation panel with disclaimer.
5. `05-suspend-restore.png` — Dedicated Suspend / Restore action sheet with impact summary and confirmation.
6. `06-roles-permissions.png` — Dynamic read-only Roles & permissions comparison matrix (3 templates, 25 keys, 13 groups).
7. `07-platform-settings.png` — Two canonical platform settings + 5 deferred read-only policy cards.
8. `08-audit-activity.png` — Canonical Audit & activity log with search, area/actor/scope filters, and detail navigation.
9. `09-restricted-commercial.png` — Commercial persona restricted view (2 tabs: Summary, Audit & activity).
10. `10-summary-fr.png` — French localized Administration Summary.
11. `11-summary-mobile.png` — Mobile 390 px responsive Summary (0 px horizontal overflow).

### Walkthrough Highlights
1. Open **Operator Console → Administration** as Administrator (`Alex Nkurunziza`). Review Summary cards and the genuine `Single administrator risk` item under **Needs attention** (distinct from intentional settings shown under **Current administrative state**).
2. Click **Active operators** to open **Operator team**. Search/filter operators, launch **Invite internal operator**, and confirm the simulated pending invitation (`No email is sent`, zero active access).
3. Inspect `Maya Niyonzima` → open the dedicated **Suspend operator…** sheet (impact preview, required reason, confirmation) → confirm suspension and restoration. Inspect `Alex Nkurunziza` to see **Self-modification** and **Last administrator** protections.
4. Open **Roles & permissions** to inspect the dynamic matrix and **Delegated exceptions** lens.
5. Open **Platform settings** to manage the two canonical toggles and review the five read-only deferred platform policies.
6. Open **Audit & activity** to inspect recorded events with privacy-safe redaction across **Support** and **Commercial** personas.

---

## 9. Remaining Production Deferrals & Non-Scope

- Production authentication, SSO/OIDC/IdP, MFA, session revocation, secrets management.
- Real email invitation delivery and account provisioning.
- Custom role creation, new permission keys, server-side RBAC/ABAC.
- Tamper-evident audit store, SIEM export, comprehensive denied-command logging.
- Commercial P2, Main Overview redesign, and `Existing tools` retirement.

---

**STOP at Technical Lead implementation review and Founder Administration experience acceptance.**  
**Additional expenditure:** USD 0.  
**Administration PR remains unmerged.**
