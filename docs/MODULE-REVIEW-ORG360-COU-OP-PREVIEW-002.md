# Module Review — `COU-OP-PREVIEW-002` (Directory → Organisations → Organisation 360)

**Date:** 30 December 2026  
**Module & implementation scope:** Alternative B Operator Console — **Directory → Organisations → Organisation 360** (`PR #21`, functional SHA `29a009774d5bc7994f85929bd60abc4e1b893e8f`, docs HEAD `aa194c63d91f25d641ad8d3b5500adcc74f21d44`)  
**Publication status:** **PUBLISHED & HOSTED-VERIFIED** under standing Founder authority **`COU-OP-PREVIEW-AUTH-001`** (`2026-12-30T09:55:54Z`).  
**Currently live preview SHA:** `29a009774d5bc7994f85929bd60abc4e1b893e8f` (deployment `21e02200-c234-4a94-a497-eee6fec12f12`)  
**Prior deployment preserved for recovery:** `1998bbcc716cf910007459bca048b9e62762ca0c` (deployment `3654c205-621e-4d43-a403-3366322f40f2`)  
**Stable Founder preview URL:** https://covouched-prototype-preview.pages.dev  
**Current deployment-specific URL:** https://21e02200.covouched-prototype-preview.pages.dev  
**Founder feedback & acceptance status:** **Pending targeted walkthrough** *(Preview access alone never implies acceptance.)*

---

## 1. Exact Persona & Navigation Path
- **Personas to review:**
  - `Administrator` (`operator`) — full Operator Console view across all 6 Organisation 360 tabs.
  - `Support` (`operator-support`) — restricted view demonstrating fail-closed `Commercial` tab denial and C02 restricted partner operational status.
- **Languages to check:** `EN` and `FR` (top-right language toggle).
- **Starting URL / hash:** `https://covouched-prototype-preview.pages.dev/#/`
- **Navigation steps:**
  1. Open **Prototype controls / Demo tools** → select persona (`Administrator` or `Support`).
  2. In the left navigation (or mobile console menu on 390px), select **Directory** (FR: **Annuaire**).
  3. Filter by organisation name/ID and click **Open 360** for each of the four examples below.

---

## 2. Four Walkthrough Examples & Purpose

| Organisation | Canonical ID | Classification | Partner Relationship | Walkthrough Purpose |
|---|---|---|---|---|
| **Cedar Bridge Communications** | `org-cedar` | Employer | None | Baseline healthy Employer 360: zero false C01 authority warnings, clickable `Memberships` & `Representatives` cards, compact `People & access` tables, and `Support` persona denied `Commercial` tab |
| **Kigali Engineering Advisory** | `org-kigali-advisory` | Bidder organisation | No partner relationship | Verifies canonical classification separation (Bidder is **not** conflated with Partner), clickable `Memberships` card preserving `data-org-id="org-kigali-advisory"`, and clean read-first layout |
| **Northfield Talent Partners** | `org-northfield` | Recruitment agency | Partner relationship · Active *(Restricted under `organisations.view`-only)* | Verifies separate partner relationship badge, concise `Open Partner tools` link in `Related destinations`, C02 restricted status isolation, and mobile 390px overflow-free layout |
| **Great Lakes Procurement Authority** | `org-glpa` | Procurement authority | None | Verifies C01 authority-readiness warning (`Approved claim, no active delegated representative`), clickable attention link → `People & access`, and compact tabular `Activity & adoption` metrics |

---

## 3. Reviewable User Journeys
- [ ] Compact Organisation 360 header (inline canonical ID, tight wrapping badges, underline tab strip).
- [ ] Clickable Summary KPI cards (`Memberships` → `People & access`, `Representatives` → `People & access`, `Open support cases` → `History & notes`, `Commercial proposals` → `Commercial`).
- [ ] Clickable `Organisation attention` link on `org-glpa` navigates directly to `People & access`.
- [ ] Structured label-and-value rows (`Profile`, `Commercial`) and responsive `overflow-x-auto` tables (`People & access`, `Activity & adoption`, `History & notes`).
- [ ] Expandable `<details>` for provenance, privacy, and audit scope notes.
- [ ] Concise `Related destinations` link list replaces the old repetitive action card stack.
- [ ] `Support` persona sees `(Restricted)` on `Commercial` and gets a fail-closed denied state on click.
- [ ] `EN` and `FR` labels accurate; synthetic-data disclosure clear.
- [ ] Mobile 390px Overview, Directory, and Organisation 360 have zero horizontal page overflow.

---

## 4. Deliberately Deferred Capabilities
- **Overview expansion** (deferred until remaining Operator Console modules complete).
- **Partners Directory / Partner 360** and **Individuals Directory / Account 360** (Phase 2+).
- **Trust & Safety, Services, Commercial, Operations, Administration** full consoles (show honest `Deferred · Phase 2+` notices).
- **Entity-scoped deep links into legacy operator tools** (`organisations`, `partners`, `onboarding`, `support` tabs do not yet accept an `organisationId` parameter).

---

## 5. Known Experience Limitations & Deferred Engineering Requirements
- **Prototype-only:** Synthetic fixture data, simulated client-side permissions/personas, and unauthenticated `*.pages.dev` preview URL (`X-Robots-Tag: noindex, nofollow, noarchive` and `robots.txt` enforced).
- **Non-blocking UX notes from R2 (`29a0097`):** Inline `"Guarded authority tools →"` link does not repeat the read-only permission hint; inline links lack explicit `min-h` touch height; right-rail `<aside>` omits `min-w-0`.
- **Deferred engineering requirements:** Server-side OIDC/auth & RBAC enforcement, persistent database/API connectivity, real-time issue detection/resolution engine, dedicated support/case management, immutable audit trail, and commercial/evaluation engine integration (see [COU-OP-ALIGN-002-P1-UX-001-DECISIONS.md](https://github.com/Fkenogo/coVouched_prototype/blob/aa194c63d91f25d641ad8d3b5500adcc74f21d44/docs/COU-OP-ALIGN-002-P1-UX-001-DECISIONS.md)).

---

## 6. Test & Independent Review Disposition
- **Typecheck / clean reproducible build (`29a0097` via `bun@1.5.0 --frozen-lockfile`):** **PASS**
  - `dist/index.html`: `f8980f9a11ffbd8685206a93cd845844ed665990b7c0673627fe83f9456b1bee`
  - `dist/assets/index-DaoFzh0u.js`: `6df05577a9d31e7377421343df54a5ba0d3ff5979924a30418da5bfadc0badb0`
  - `dist/assets/index-CBuIVjt2.css`: `a7c7a1ac7d3f69ee90aff9a7cbe7d83daba29a579c9abd5b22f7b0ff51bd7050`
- **Domain tests:** **596 / 596 PASS**
- **Browser checks (`29a0097` hosted against https://covouched-prototype-preview.pages.dev):** **927 / 927 PASS**, 0 failed, 0 console/page/network errors across all 12 suites (`operator-p1`: 42, `org-identity`: 19, `personal`: 100, `employer`: 97, `recruitment`: 76, `recruitment-corr`: 47, `bidder`: 91, `bidder-corr`: 57, `buyer`: 76, `academic`: 68, `opportunities`: 69, `opportunities-structured`: 185). Reconciled exactly with prior hosted baseline (`1998bbc`: 922) + 5 new `UX-001` checks.
- **Served JS SHA-256 verification:** `6df05577a9d31e7377421343df54a5ba0d3ff5979924a30418da5bfadc0badb0` (bit-for-bit match to clean build).
- **Independent R2 review (`29a0097`):** **`PASS WITH NON-BLOCKING FINDINGS`** (0 blocking findings; Reviewer `c72a4683-39e2-4a66-95fb-005486653acf`).
- **Hosted Organisation 360 screenshots (PR #22):** `docs/screenshots/cou-op-preview-002/` (`01-org-cedar-summary-desktop.png`, `02-org-kigali-summary-desktop.png`, `03-org-northfield-summary-desktop.png`, `04-org-glpa-attention-desktop.png`, `05-org-cedar-support-restricted-desktop.png`, `06-org-northfield-mobile-390.png`).
- **Before/after screenshots (PR #21):**
  - Before (`91b7729` / `1998bbc`): `docs/screenshots/cou-op-align-002-p1-ux/before/`
  - After (`29a0097`): `docs/screenshots/cou-op-align-002-p1-ux/after/`

---

## 7. Founder Feedback Log
| Date | Area | Feedback / Question | Disposition |
|---|---|---|---|
| | | | |
