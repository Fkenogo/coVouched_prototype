# HOV-01-COU-OP-ALIGN-002-P3-INT-001
## Individuals Directory Integration and Unified Directory Closure

**Date:** 31 December 2026  
**Authority:** Founder experience acceptance (30 December 2026) & standing prototype integration / preview publication authority (`COU-OP-PREVIEW-AUTH-001`)  
**Stage:** G3 — Experience Prototype  
**Review level:** Independent targeted R2 (`PASS`, 0 blocking)  
**Additional expenditure:** **USD 0**  
**Stop gate:** Technical Lead Unified Directory closure gate (**Trust & Safety NOT started**)

---

## 1. Status Separation

| State | Status | Reference |
|---|---|---|
| Implemented | **Yes** | `9792d85ab5faaf25cf7f94e3f4356832df47fd3e` (refinements on top of `23f2566`) |
| Tested (local) | **Yes** | `tsc` PASS, `vite build` PASS, `610/610` domain, `31/31` safeguards, **1,007/1,007** browser matrix (14 suites) |
| Independently reviewed (R2) | **Yes** | `PASS` (0 blocking findings) on `9792d85ab5faaf25cf7f94e3f4356832df47fd3e` |
| Founder-accepted | **Yes** | 30 December 2026 — `P3-REV-001`, `P3-REV-001-CORR-001`, `23f2566abf709c9d73d6892a1c34345bb80296c6` (`https://dd774feb.covouched-prototype-preview.pages.dev`) |
| Merged to `main` | **Yes** | [PR #24](https://github.com/Fkenogo/coVouched_prototype/pull/24) MERGED → `017b1da82ebc8e02b1e5b8760df5321b9e314582` |
| Deployed to stable `main` preview | **Yes** | https://covouched-prototype-preview.pages.dev (`9f118b8e-e25a-40d6-ba51-523ff07868ab`, `assets/index-DAKar7hU.js`) |
| Verified (hosted) | **Yes** | **1,007/1,007** hosted browser matrix (14/14 suites, 0 failures) + SHA-256 bit-for-bit match + security/SW headers |
| Publication-control pin advanced | **Prepared on branch** | `chore/cou-op-align-002-p3-closure` (`PROTECTED_CANDIDATE_SHA` → `017b1da82ebc8e02b1e5b8760df5321b9e314582`, awaiting Technical Lead merge) |

---

## 2. START-01 Receipts (Initial & Final)

| Item | Initial START-01 | Final Post-Integration |
|---|---|---|
| Repository | `https://github.com/Fkenogo/coVouched_prototype.git` | Same |
| `origin/main` | `0baa1afabfbfacc69521755871f223a72a736ea6` | `017b1da82ebc8e02b1e5b8760df5321b9e314582` |
| PR #24 HEAD | `b3bc84c055e065db3ebb1bb42b7e8fa7ad1514ba` (`OPEN`, `MERGEABLE`, `CLEAN`) | `f861bdadb672538d09a0d62c57a79785422a5dcc` (`MERGED`) |
| Accepted P3 functional SHA | `23f2566abf709c9d73d6892a1c34345bb80296c6` | Ancestor of `017b1da` (confirmed) |
| Final integration functional SHA | — | `9792d85ab5faaf25cf7f94e3f4356832df47fd3e` (ancestor of `017b1da`, confirmed) |
| Doc-only check post-`23f2566` (start) | `b3bc84c` changed only `docs/HOV-01-COU-OP-ALIGN-002-P3-REV-001-CORR-001.md` | `f861bda` changed only `docs/COU-OP-ALIGN-002-P3-REV-001-DECISIONS.md` |
| Accepted immutable preview | `https://dd774feb.covouched-prototype-preview.pages.dev` (`assets/index-AThcnrSB.js`) | Preserved (`dd774feb-80e7-4684-83b8-8dcd85049f4e`) |
| Root workspace checkout | Untouched on legacy `main` (`c588347`) with unrelated local files preserved | Preserved untouched |

---

## 3. Founder Acceptance Record

On **30 December 2026**, after completing the corrected hosted Individuals Directory walkthrough at `https://dd774feb.covouched-prototype-preview.pages.dev`, the Founder confirmed:

> "Completed the walkthrough. It is acceptable and we can proceed."

Recorded formally in [COU-OP-ALIGN-002-P3-REV-001-DECISIONS.md](COU-OP-ALIGN-002-P3-REV-001-DECISIONS.md) (Section 7), preserving all historical review and correction documents untouched.

---

## 4. Routine Engineering Dispositions (`INT-01`–`INT-04`)

| ID | Disposition | Summary |
|---|---|---|
| `INT-01` | **Resolved** | `resolveOperatorRoute` (`src/domain/operatorNavigation.ts`) now forwards trimmed, validated `legacyCaseId` only when `area === 'existing'`, `legacyTab === 'support'`, the actor is authorised, and the case exists in `getExtendedOperations(state).cases`. `OperatorConsoleView.tsx` wired to consume `resolvedRoute.route.legacyCaseId` (both `key` and `initialCaseId`), closing R2 NB-1. Added unit test covering valid, trimmed, invalid, blank, wrong-tab, commercial-denied, and non-operator cases. |
| `INT-02` | **Resolved** | Added contextual **Find an individual ↓** / **Trouver une personne ↓** shortcuts in both the Population overview and Needs Attention headers (gated by `accounts.view`, scrolling smoothly and focusing the search input). Bounded Needs Attention list height (`max-h-[420px] overflow-y-auto`). Added desktop (`P3-INT-37`, `P3-INT-38`) and 390px mobile (`P3-INT-39`) browser checks. Live search, Enter/Search submission, immediate stale-result clearing, pagination, exact-match contact privacy, and persona-switch reset remain intact. |
| `INT-03` | **Resolved** | Investigation showed Cloudflare Pages serves `index.html`, `sw.js`, and JS assets with `cache-control: public, max-age=0, must-revalidate`, and both baseline/transition Playwright revisit tests received the new bundle immediately while preserving `localStorage` and `covouched_demo_state_v1`. Found that `injectRegister: false` in `vite.config.ts` suppressed `vite-plugin-pwa`'s `autoUpdate` defaults (`skipWaiting` / `clientsClaim`). Added `skipWaiting: true` and `clientsClaim: true` explicitly to `workbox` options while preserving offline precaching. Verified live `/sw.js` contains `cleanupOutdatedCaches()`, `clientsClaim()`, and `skipWaiting()`. |
| `INT-04` | **Retained (Future Production)** | Full-result-set duplicate-name detection, indexed server-side search, cursor-based production retrieval, rate limiting and anti-enumeration enforcement, production access auditing, privacy-preserving population aggregation, and production-scale performance qualification remain documented as future production engineering requirements. None were implemented during prototype closure. |

---

## 5. Independent Targeted R2 Review Evidence

1. **Interim R2 (`979dbb6e4ed411658d908e9723bc92bbc9d999c8`):** Fresh-context `research` subagent (`bdd4516a-2173-4e28-ab64-8f68096c9f54`) — `PASS WITH NON-BLOCKING FINDINGS` (0 blocking). Flagged NB-1 (`OperatorConsoleView.tsx` passed raw `route.legacyCaseId`) and NB-3 (no 390px mobile check for new shortcuts). Both resolved in `9792d85`.
2. **Final R2 (`9792d85ab5faaf25cf7f94e3f4356832df47fd3e`):** Fresh-context `research` subagent (`2f74b526-1193-4847-9aa9-519e67410c7c`) — **`PASS`** (0 blocking findings).
   - Confirmed NB-1 properly wired & safe (`resolvedRoute.route.legacyCaseId`).
   - Confirmed INT-03 SW flags preserve offline precaching config.
   - Confirmed NB-3 mobile check (`P3-INT-39`) meaningful.
   - Confirmed Founder-accepted experience intact and publication safeguards untouched.
   - Remaining cosmetic non-blocking observations: minor indentation drift in `vite.config.ts:63-72` (pre-existing on `cleanupOutdatedCaches`); `P3-INT-39` checks top edge `inputBox.y < 844` rather than full box height.

---

## 6. Fresh Verification Results

| Gate | Baseline (`23f2566`) | Local (`9792d85`) | Hosted (`017b1da` stable preview) |
|---|---|---|---|
| Type check (`tsc --noEmit`) | PASS | PASS | PASS (clean build in `publish-preview.sh`) |
| Production build (`vite build`) | PASS | PASS (`assets/index-DAKar7hU.js`) | PASS (`assets/index-DAKar7hU.js`) |
| Domain unit suite | 609 / 609 | **610 / 610** (+1 `INT-01`) | **610 / 610** (clean detached worktree) |
| Publication safeguard suite | 31 / 31 | **31 / 31** | **31 / 31** (post-pin update pending) |
| **14-suite browser matrix** | 1,004 / 1,004 | **1,007 / 1,007** (+3 `INT-02`) | **1,007 / 1,007** (0 failures, 0 console/page/network errors) |

Per-suite hosted breakdown (`https://covouched-prototype-preview.pages.dev`):
- `verify-operator-p1.mjs`: 42/42
- `verify-operator-p2.mjs`: 41/41
- `verify-operator-p3.mjs`: 39/39
- `verify-org-identity.mjs`: 19/19
- `verify-personal.mjs`: 100/100
- `verify-opportunities.mjs`: 69/69
- `verify-opportunities-structured.mjs`: 185/185
- `verify-buyer.mjs`: 76/76
- `verify-bidder.mjs`: 91/91
- `verify-bidder-corr.mjs`: 57/57
- `verify-recruitment.mjs`: 76/76
- `verify-recruitment-corr.mjs`: 47/47
- `verify-employer.mjs`: 97/97
- `verify-academic.mjs`: 68/68
- **Total:** **1,007 / 1,007 PASS**

---

## 7. Consolidated Stable Preview & Recovery References

| Role | Source SHA | Deployment UUID | URL |
|---|---|---|---|
| **Consolidated Stable (`main`)** | `017b1da82ebc8e02b1e5b8760df5321b9e314582` | `9f118b8e-e25a-40d6-ba51-523ff07868ab` | https://covouched-prototype-preview.pages.dev / https://9f118b8e.covouched-prototype-preview.pages.dev |
| **Accepted Immutable P3 CORR-001** | `23f2566abf709c9d73d6892a1c34345bb80296c6` | `dd774feb-80e7-4684-83b8-8dcd85049f4e` | https://dd774feb.covouched-prototype-preview.pages.dev |
| **Previous Accepted P2** | `9769d28` | `7979b873-59f8-43bb-bf1a-7848ebb3222a` | https://7979b873.covouched-prototype-preview.pages.dev |
| **Earlier Recovery (`506a019`)** | `506a019` | `8cf8e861-0394-4302-80e3-41cbf968d9b7` | https://8cf8e861.covouched-prototype-preview.pages.dev |
| **Earlier Recovery (`29a0097`)** | `29a0097` | `21e02200-c234-4a94-a497-eee6fec12f12` | https://21e02200.covouched-prototype-preview.pages.dev |

**Served artifact identity (bit-for-bit verified):**
- `dist/assets/index-DAKar7hU.js` SHA-256: `7c407ba90ab7e81b712fdc8a14a52616b8c7f14da16b098040fc40343df83181`
- `dist/index.html` SHA-256: `17a8aee8fefb657fde1794729f73998e72f9df6d58707f186b8994be02730f4f`
- `dist/assets/index-BWhKSERc.css` SHA-256: `a316abc85678560b6cbccbbf87ee5cf0f179802445ee238015cc911247f1333d`
- Headers: `HTTP/2 200`, `x-robots-tag: noindex, nofollow, noarchive`, `cache-control: public, max-age=0, must-revalidate`, `robots.txt` `Disallow: /`.

**Recovery procedure:** `scripts/publish-preview.sh --rollback-plan <deployment-uuid> --authority-ref="<ref>"`.

---

## 8. Unified Directory Closure

With PR #24 merged (`017b1da`) and full hosted verification passing (`1,007/1,007`), the **Unified Directory** workstream (`COU-OP-ALIGN-002` Phases 1–3) is ready for Technical Lead closure under the three approved entity management models:

- **Organisations:** Detailed commercial and operational relationship management through **Organisation 360** (canonical organisation identity, People & access, Activity & adoption, History & notes, Commercial).
- **Partners:** Detailed partner relationship management through **Partner 360** (explicit partner relationships distinct from organisation identity, partner-only navigation correction, Datasets, Usage, Outcomes, Commercial, History).
- **Individuals:** Population intelligence (4 interactive aggregate cards), targeted live account lookup (**Find an individual**), compact **Account Summary** (no Individual Account 360, no Work Passport contents), existing authorised account suspension/restoration, and case-driven **Needs Attention** linked to existing Support cases.

**Common architectural boundaries:** Existing permission matrix (`organisations.view`, `partners.view`, `accounts.view`, `analytics.view`, `support.view`, `commercial.view`, `accounts.suspend`), strict no-enumeration/no-bulk-export rules, no parallel case engines, and retained production scalability requirements (`INT-04`).

---

## 9. Next Programme Package — Trust & Safety Readiness Assessment (Assessment Only)

**Status:** Readiness assessment only. **Trust & Safety has NOT been implemented or started.**

- **Existing approved design & decisions:** Section 5 / Phase 2 of `OPERATOR-EXPERIENCE-COU-OP-ALIGN-001.md` defines **Trust & Safety** covering verification activity, claims & authority oversight, credential integrity, reports & disputes, and moderation. `ALTERNATIVE_B_AREAS` (`src/domain/operatorNavigation.ts`) already reserves `id: 'trust'` (`phase1Active: false`).
- **Current prototype capabilities & existing tools:**
  - Organisation claim submission/decision & representative authority controls (`applyOperatorCommand`, `Existing tools → Organisations`).
  - Support case schema & lifecycle (`ext.cases`, categories include `'verification'`, `'account'`, `'organisation'`, `'partner'`; seeded `SUP-002` verification clarification dispute and `SUP-004` claim evidence question).
  - Account suspension/restoration (`accounts.suspend`) and partner access suspension (`partner:access-suspended`).
  - Analytics metrics for `verificationCompletion` and `organisationClaimProcessing` (`src/domain/operatorAnalytics.ts`).
- **Dependencies on Directory & Support:** Reuses canonical `organisationId`, explicit partner relationships, `personId` references, compact Account Summary links, and existing `OperatorSupportPanel` exact-case handoff (`resolvedRoute.route.legacyCaseId`).
- **Privacy & permission boundaries:** Operators must not directly alter attestations, issue/revoke awards, or view private holder/student documents/evidence by default; dispute/moderation access must be case-scoped, purpose-bound, logged, and separate internal notes from customer-visible messages; no blanket trust scores.
- **Unresolved Founder / Technical Lead decisions required before Phase start:**
  1. Moderation, sanction, and appeal rules (including who approves reversals and whether dual approval applies).
  2. Scope of **Trust & Safety** vs **Opportunities & Evaluations** (whether opportunity moderation lives in Trust & Safety or Services).
  3. Any exceptional-access policy for dispute evidence (currently excluded by default).
  4. Whether new fine-grained permissions (e.g. `trust.view`, `disputes.manage`) are approved or if existing permissions are reused for the prototype.
- **Recommended implementation sequence:** (1) Governance & decision record resolving the 4 questions above → (2) Domain read projections & synthetic dispute/report fixtures reusing `ext.cases` → (3) Trust & Safety workspace (`Verification activity`, `Claims & authority`, `Reports & disputes`, `Moderation`) reusing Directory/Support deep links → (4) Privacy/permission & EN/FR/mobile regression tests + independent R2 → (5) Hosted candidate preview & Founder walkthrough.

---

## 10. Expenditure & Stop Condition

- **Additional expenditure:** **USD 0** (free-tier Cloudflare Pages, local verification only).
- **Stop condition:** Stopped at the **Technical Lead Unified Directory closure gate**. Trust & Safety implementation has **not** begun.
- **Next owner:** coVouched Technical Lead.
