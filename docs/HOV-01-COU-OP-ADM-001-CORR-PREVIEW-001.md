# HOV-01 — COU-OP-ADM-001-CORR-PREVIEW-001

**Project:** coVouched  
**Programme:** Operator Console Experience Alignment — Alternative B  
**Lifecycle stage:** G3 Experience Prototype  
**Assignment:** `COU-OP-ADM-001-CORR-PREVIEW-001`  
**Additional expenditure:** USD 0  
**Next owner:** coVouched Technical Lead, followed by Founder experience walkthrough

---

## 1. START-01 / PRG-01 Receipt

| Item | Verified value |
|---|---|
| Repository | `https://github.com/Fkenogo/coVouched_prototype.git` |
| `origin/main` | `aea08f7cd99519f877995f7c6096b2ee2d9bd571` |
| PR #34 (Administration) | OPEN, UNMERGED, MERGEABLE — `https://github.com/Fkenogo/coVouched_prototype/pull/34` |
| PR #34 branch & starting HEAD | `feat/cou-op-adm-001` at `091d078df62d9ff29e5643413e54e6a69489b7bb` |
| Previous R2-reviewed functional SHA | `1cc1b32ca4baf9f9b8fc8de21c952a8ee6cb8771` |
| Protected published application SHA | `38d0bbb721bedb23db4ba36e332e5f2e452a6891` (UNCHANGED) |
| Stable preview URL | `https://covouched-prototype-preview.pages.dev` (UNCHANGED) |
| Preserved recovery preview URL | `https://86258ee7.covouched-prototype-preview.pages.dev` (PRESERVED) |
| Root checkout | Preserved untouched (`c588347`, behind 224; existing `M dev-dist/sw.js` and untracked files untouched) |

Open Codex review threads verified at START-01:
- `PRRT_kwDOWZsMKc7LViIC` (comment DB ID `5122450542`) — embedded record identifiers in redacted audit `action` strings.
- `PRRT_kwDOWZsMKc7LViIE` (comment DB ID `5122450546`) — platform events excluded from Administrative activity drill-down.

---

## 2. Corrections Matrix (Workstream A — PR #34)

| ID | Thread | Resolution | Exact Files |
|---|---|---|---|
| **CORR-01** | `PRRT_kwDOWZsMKc7LViIC` | Added `REDACTED_ACTION_ALLOWLIST` and `sanitizeRedactedAuditAction(action, category)` inside `src/domain/operatorAdmin.ts`, called inside `projectAdminAuditEntries` when `!hasScopePermission`. Embedded IDs (e.g. `onboarding:assist-created:SUP-009`) are normalized to record-independent labels (`onboarding:assist-created`) and unknown verbs fail closed to `${prefix}:restricted` or `${category}:restricted`. Both `OperatorAdminWorkspace` and legacy `OperatorAuditPanel` consume `projectAdminAuditEntries`, so labels, search indexes, filters, and details are protected uniformly. Authorised viewers still see canonical `action` verbatim; stored `ops.audit` records are never mutated. | `src/domain/operatorAdmin.ts`, `src/domain/__tests__/operatorAdmin.test.ts` |
| **CORR-02** | `PRRT_kwDOWZsMKc7LViIE` | Added `AdminAuditCategoryFilter`, `ADMIN_PLATFORM_FILTER_CATEGORIES = ['admin', 'platform']`, `ADMIN_AUDIT_COMBINED_FILTER_LABEL`, and `matchesAdminAuditCategoryFilter`. Shared across Summary `Administrative activity` card count, card click destination (`targetFilter: 'admin_platform'`), `Recent administrative activity` list, and `View audit log →` link. Individual category filters (`admin`, `platform`, `operations`, etc.) remain preserved; unrelated events (e.g. `operations`) are excluded from `admin_platform`. | `src/domain/operatorAdmin.ts`, `src/views/operator-admin/OperatorAdminWorkspace.tsx`, `src/domain/__tests__/operatorAdmin.test.ts`, `scripts/verify-operator-admin.mjs` |
| **CORR-03** | Both threads | Independent fresh-context R2 review completed on `98f9e05b15a5dbc9a7c8b645d693c9fee701e8c6` (**PASS**). Replied to both Codex comments (`5122450542`, `5122450546`) with exact evidence and resolved both threads (`isResolved: true`). | GitHub PR #34 |

**Exact corrected functional candidate SHA:** `98f9e05b15a5dbc9a7c8b645d693c9fee701e8c6`

---

## 3. Publisher Candidate Mode (Workstream B — PR #35)

| Item | Value |
|---|---|
| Separate branch | `chore/cou-op-preview-candidate-mode` (from `aea08f7cd99519f877995f7c6096b2ee2d9bd571`) |
| Separate PR | **PR #35** — `https://github.com/Fkenogo/coVouched_prototype/pull/35` (OPEN / UNMERGED, awaiting TL merge approval if desired) |
| Reviewed SHA | `26de329f47c6174f616025f47abeb40c67fb6d4f` |
| Files changed | `scripts/publish-preview.sh` (+244/−11), `scripts/test-publish-preview.sh` (+84) |
| Mode interface | `--candidate-branch="<authorised-branch>" --authority-ref="<ref>" --confirm-reviewed-candidate` |
| Authorised allowlist | Hardcoded `readonly AUTHORIZED_CANDIDATE_BRANCHES=("feat/cou-op-adm-001")` (no env override) |
| Production isolation | Rejects `main`/`master`/`production`/`prod`, rejects incompatible modes (`--allow-exceptional-revision`, `--rollback-plan`), double-checks `DEPLOY_BRANCH != PRODUCTION_BRANCH`, verifies `origin` remote and `merge-base --is-ancestor`, verifies stable preview remains unchanged, never advances `PROTECTED_CANDIDATE_SHA`. |
| Routine publisher | Behaviour unchanged (all 31 prior checks continue to pass). |

---

## 4. Independent Fresh-Context R2 Results

| Workstream | Reviewed SHA | Reviewer Conversation | Verdict | Blocking | Material | Non-blocking |
|---|---|---|---|---|---|---|
| **Workstream A (`CORR-01` & `CORR-02`)** | `98f9e05b15a5dbc9a7c8b645d693c9fee701e8c6` | Fresh-context `research` (`e2f39c0f-ef84-4a42-bbba-96f422e1f824`) | **PASS** | 0 | 0 | 2 (allowlist specificity only; fail closed safely) |
| **Workstream B (`PREVIEW-01` publisher)** | `26de329f47c6174f616025f47abeb40c67fb6d4f` | Fresh-context `research` (`b0876c6c-d6b7-4ae0-b995-3bc2f7ec94e6`) | **PASS** | 0 | 0 | 3 (see §8) |

---

## 5. Verification Results (Actual Executed Evidence)

### Local / CI-equivalent gates
- **Dependency install (`bun install --frozen-lockfile` via `/Users/theo/.bun/bin/bun` v1.5.0):** PASS (464 packages, clean detached worktree inside `publish-preview.sh`).
- **Typecheck (`tsc --noEmit`):** PASS (0 errors).
- **Production build (`vite build` v8.4.4):** PASS (23 precache entries, `assets/index-2a-GSS0g.js`).
- **Full domain test suite (`tsx --test src/domain/__tests__/*.test.ts`):** **661 / 661 PASS** (0 fail, 0 skipped; +2 new tests: `CORR-01`, `CORR-02`).
- **Expanded publication safeguard suite (`scripts/test-publish-preview.sh`):** **52 / 52 PASS** (31 prior + 21 new candidate-mode negative/positive checks).
- **Updated Administration browser suite (`scripts/verify-operator-admin.mjs` local):** **29 / 29 PASS** (0 console errors, 0 page errors, 0 horizontal overflow at 390px).

### Candidate Preview Publication & Hosted Verification
- **Publisher command executed:**
  `BUN_BIN=/Users/theo/.bun/bin/bun ./scripts/publish-preview.sh 98f9e05b15a5dbc9a7c8b645d693c9fee701e8c6 --candidate-branch="feat/cou-op-adm-001" --authority-ref="COU-OP-ADM-001-CORR-PREVIEW-001" --confirm-reviewed-candidate`
- **Wrangler pin:** `wrangler@4.177.0` (scoped to account `eab63490062c69841585cbf6ee376d84`, project `covouched-prototype-preview`).
- **Immutable candidate preview URL:** `https://5657e067.covouched-prototype-preview.pages.dev`
- **Branch alias URL:** `https://feat-cou-op-adm-001.covouched-prototype-preview.pages.dev`
- **Artifact SHA-256 identity (clean build == hosted served byte-for-byte):**
  - `/` (`dist/index.html`): `bdfc87f8bb83d5c220846193dac0ca4a3e2bf4ca3c2ee9e3a2b0162ba1c34cce` — **MATCH**
  - `/assets/index-2a-GSS0g.js`: `31ab8af78c297364785a6474f5fb8964b34d0823b0016cd6d3479d4b2ae36efd` — **MATCH**
  - `/assets/index-DXg4rQWv.css`: `b09696b284c4a004f4f12a999444bc5f93121f9988eb05d0328f8c03b73f1c4b` — **MATCH**
- **Safety headers / robots / SW / deep links:**
  - `/`, `/operator/admin`, `/operator/directory`, `/robots.txt`: HTTP/2 200, `X-Robots-Tag: noindex, nofollow, noarchive`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`.
  - `/robots.txt`: `User-agent: *` / `Disallow: /`.
  - `/sw.js`: HTTP/2 200, `cache-control: public, max-age=0, must-revalidate`.
- **Hosted browser verification on `https://5657e067.covouched-prototype-preview.pages.dev`:**
  - `verify-operator-admin.mjs`: **29 / 29 PASS**
  - `verify-operator-commercial.mjs`: **27 / 27 PASS**
  - `verify-operator-ops.mjs`: **37 / 37 PASS**

---

## 6. Stable Preview & Recovery Protection Evidence

- **Stable preview (`https://covouched-prototype-preview.pages.dev`):** Still serves `assets/index-ChXhSAVc.js` (`38d0bbb721bedb23db4ba36e332e5f2e452a6891`) — **UNCHANGED**.
- **Recovery deployment (`https://86258ee7.covouched-prototype-preview.pages.dev`):** Still serves `assets/index-ChXhSAVc.js` — **PRESERVED**.
- **`PROTECTED_CANDIDATE_SHA`:** Remains `38d0bbb721bedb23db4ba36e332e5f2e452a6891`.

---

## 7. Founder Walkthrough

**Preview URL:** `https://5657e067.covouched-prototype-preview.pages.dev` (switch persona to **Administrator / Alex Nkurunziza** and open **Administration**).

Screenshots refreshed under `docs/screenshots/cou-op-adm-001/` (`01-summary.png` – `11-summary-mobile.png`):
1. **Summary (`01-summary.png`):** Five-tab bar, clickable permission-aware indicators, **Needs attention** (`Single administrator risk`), contextual intentional states, and **Recent administrative activity** (clicking **Administrative activity** or **View audit log →** opens both `admin` and `platform` events).
2. **Operator team (`02-operator-team.png`):** Searchable canonical operator table with role/status filters and isolated pending invitations.
3. **Operator detail (`03-operator-detail.png`):** Role template vs delegated-access exceptions, self-modification and last-administrator protections.
4. **Simulated invitation (`04-invite-operator.png`):** 6-step simulated invite flow with explicit no-email / no-identity / no-access notice; pending invitations cannot sign in, count as active staff, or take support cases.
5. **Suspend / Restore (`05-suspend-restore.png`):** Dedicated action sheets showing impact, required reason, and confirmation; distinct from customer/partner suspension.
6. **Roles & permissions (`06-roles-permissions.png`):** Read-only dynamic comparison across 3 role templates, 25 permission keys, and 13 groups, plus delegated exceptions lens.
7. **Platform settings (`07-platform-settings.png`):** Canonical partner batch onboarding pause/resume and platform maintenance notice (distinct from Operations service notices), plus read-only deferred platform policies.
8. **Audit & activity (`08-audit-activity.png`):** Shared privacy-safe trail with combined `Administration & platform settings` filter alongside individual area filters, search, actor/scope filters, and detail panel. Redacted entries sanitize embedded IDs from `action`, `scope`, `target`, `reason`, and `detail`.
9. **Restricted role (`09-restricted-commercial.png`):** Commercial persona sees only `Summary` and `Audit & activity` with zero leakage of operator/configuration counts or restricted record identifiers.
10. **French Summary (`10-summary-fr.png`)** and **Mobile 390px Summary (`11-summary-mobile.png`):** Localized EN/FR parity and zero horizontal overflow.

---

## 8. Non-Blocking Deferred Findings

**From Workstream A R2 (`98f9e05`):**
1. `REDACTED_ACTION_ALLOWLIST.commercial` lacks `-demo` suffixes (`payment-recorded-demo`, `payment-confirmed-demo`, `payment-rejected-demo`) emitted by `operator.ts`; fails closed safely to `commercial:restricted`.
2. `REDACTED_ACTION_ALLOWLIST.ops` lacks `notice-*` verbs; fails closed safely to `ops:restricted`.

**From Workstream B R2 (`26de329`):**
1. Tighten `origin` remote regex start anchor (`^(https://|git@|ssh://git@)github\.com[:/]...`).
2. Normalize trailing slash on `CAND_COMMIT` API lookup and warn/fail if empty when `CLOUDFLARE_API_TOKEN` is set.
3. Add duplicate `--authority-ref` rejection guard (matching `--candidate-branch`).

---

## 9. Lifecycle Status & Expenditure

| State | Administration PR #34 | Publisher PR #35 |
|---|---|---|
| Implemented | **YES** (`98f9e05b15a5dbc9a7c8b645d693c9fee701e8c6`) | **YES** (`26de329f47c6174f616025f47abeb40c67fb6d4f`) |
| Author-tested | **YES** (661/661 domain, 29/29 local + hosted Admin, 27/27 hosted Commercial, 37/37 hosted Ops) | **YES** (52/52 safeguard tests) |
| Independently R2-reviewed | **YES — PASS** (0 blocking, 0 material) | **YES — PASS** (0 blocking, 0 material) |
| Candidate preview published | **YES** (`https://5657e067.covouched-prototype-preview.pages.dev`) | N/A (tooling only) |
| Founder-accepted | **PENDING** | N/A |
| Merged to `main` | **NO (PR #34 OPEN / UNMERGED)** | **NO (PR #35 OPEN / UNMERGED)** |
| Stable preview deployed | **NO (protected `38d0bbb` unchanged)** | N/A |

**Additional expenditure:** **USD 0**.

**STOP:** Ready for Technical Lead implementation review and Founder Administration experience acceptance. Neither PR #34 nor PR #35 has been merged; stable preview and `PROTECTED_CANDIDATE_SHA` remain unchanged.
