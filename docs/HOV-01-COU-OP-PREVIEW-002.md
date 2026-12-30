# HOV-01 — COU-OP-PREVIEW-002
## Organisation 360 Publication Readiness & Targeted Safeguard Hardening

**Date:** 30 December 2026  
**Authority:** coVouched Technical Lead  
**Stage:** G3 — Experience Prototype  
**Budget / Additional expenditure:** **USD 0**  
**Stop gate:** **STOPPED at publication readiness (explicit Founder authority for publishing unmerged candidate `29a0097` is NOT yet recorded). Live preview was NOT uploaded, redeployed, or rolled back.**

---

## 1. START-01 Verification Summary
- `origin/main`: `e17df54a6c4813168260e2021875ef6c4b49d908` (verified).
- PR #22 (`chore/cou-op-preview-001`): `25d39d347ae000c2257fa168a8fcab9141fed83a` (verified OPEN).
- PR #21 (`feat/cou-op-align-002-p1`): functional SHA `29a009774d5bc7994f85929bd60abc4e1b893e8f`, docs HEAD `aa194c63d91f25d641ad8d3b5500adcc74f21d44` (verified OPEN).
- Complete ancestry confirmed: `e17df54` → #17 (`f563d10`) → #18 (`6ad2432`) → #19 (`79170c2`) → #20 (`4382967`) → #21 (`1998bbc` → `29a0097` → `aa194c6`).
- Delta `29a0097..aa194c6` confirmed docs & screenshots only (21 files, 0 source/build changes).
- Cloudflare project: `covouched-prototype-preview` (`9e06bfa6-c35d-40fa-84ae-64377f2c7df0`), canonical live deployment unchanged: `3654c205-621e-4d43-a403-3366322f40f2` (`1998bbcc716cf910007459bca048b9e62762ca0c`).
- **Publication authority check:** Explicit Founder authority dated 29 December 2026 covers initial candidate `1998bbc`. **No explicit Founder authority is recorded in PR #21, PR #22, or repo docs for uploading unmerged candidate `29a0097`.** Per Section 7, execution stopped cleanly at publication readiness.

---

## 2. Targeted Publication Hardening (PR #22)
Updated `scripts/publish-preview.sh` and `scripts/test-publish-preview.sh`:
1. **Removed env override** of `PROTECTED_CANDIDATE_SHA` (`readonly PROTECTED_CANDIDATE_SHA="1998bbcc716cf910007459bca048b9e62762ca0c"`).
2. **Authoritative account & project ID checks:** all Wrangler calls explicitly scoped with `CLOUDFLARE_ACCOUNT_ID="$EXPECTED_ACCOUNT_ID"`, plus direct API check verifying `result.id === EXPECTED_PROJECT_ID` when `CLOUDFLARE_API_TOKEN` is set.
3. **Restricted `--skip-fetch`** strictly to `--dry-run` (exits non-zero on real deploys).
4. **Validated `--authority-ref`** rejecting empty, whitespace-only, flag-like (`-*`), or malformed characters.
5. **Post-publication artifact & commit metadata verification:** downloads served JS bundle to verify SHA-256 equals clean local build, and verifies deployed `commit_hash` via API when `CLOUDFLARE_API_TOKEN` is set.
6. **Signal-safe cleanup & Linux portability:** `cleanup()` handles `EXIT INT TERM` and removes `WORKTREE`/`DEPLOY_LOG`; `sha256_file()` supports both `shasum -a 256` and `sha256sum`.
7. **Advancing protected baseline:** script reminds the operator to advance `PROTECTED_CANDIDATE_SHA` in a reviewed commit on PR #22 after each authorised publication succeeds.

---

## 3. Authorised Integration & Ancestry Preservation
To ensure routine `origin/main` publications pass `PROTECTED_CANDIDATE_SHA` ancestry checks cleanly:
- **Preferred:** Merge PRs #17–#21 using **merge commits** or **fast-forward**, preserving the exact reviewed commit SHA (`29a009774d5bc7994f85929bd60abc4e1b893e8f`) as an ancestor of `origin/main`.
- **If squash-merge or rebase is used instead:** Prove equivalent source content before advancing `PROTECTED_CANDIDATE_SHA`:
  ```bash
  git diff 29a009774d5bc7994f85929bd60abc4e1b893e8f <merged-main-sha> -- src/ public/ package.json bun.lock vite.config.ts tsconfig.json index.html
  ```
  An empty diff proves identical runtime/build source content; only then may `PROTECTED_CANDIDATE_SHA` be updated via a reviewed commit on PR #22.

---

## 4. Verification Results
- **`scripts/test-publish-preview.sh`:** **29 / 29 PASS**, 0 failed.
- **Clean reproducible dry-run build (`29a0097` via `bun@1.5.0 install --frozen-lockfile`, 464 packages, zero symlinks):** **PASS**
  - `dist/index.html`: `f8980f9a11ffbd8685206a93cd845844ed665990b7c0673627fe83f9456b1bee` (exact match to `HOV-01-COU-OP-ALIGN-002-P1-UX-001.md`)
  - `dist/assets/index-DaoFzh0u.js`: `6df05577a9d31e7377421343df54a5ba0d3ff5979924a30418da5bfadc0badb0` (exact match)
  - `dist/assets/index-CBuIVjt2.css`: `a7c7a1ac7d3f69ee90aff9a7cbe7d83daba29a579c9abd5b22f7b0ff51bd7050` (exact match)
- **Typecheck / build / domain tests:** `tsc --noEmit` **PASS**, `vite build` **PASS** (951 ms), domain tests **596 / 596 PASS**.
- **Secret, `_headers` (`noindex, nofollow, noarchive`), and `robots.txt` scan:** **PASS**.
- **Module-review handover:** [MODULE-REVIEW-ORG360-COU-OP-PREVIEW-002.md](MODULE-REVIEW-ORG360-COU-OP-PREVIEW-002.md).

---

## 5. Exact Command Ready Once Founder Authority Is Recorded
```bash
BUN_BIN=/path/to/bun-1.5.0 scripts/publish-preview.sh \
  29a009774d5bc7994f85929bd60abc4e1b893e8f \
  --allow-exceptional-revision \
  --authority-ref="<FOUNDER-AUTHORITY-REF>"
```
Immediately after successful publication:
1. Run all 12 hosted browser suites against `https://covouched-prototype-preview.pages.dev` (expected: `927` checks = prior `922` + `5` new `UX-001` checks).
2. Capture fresh hosted screenshots of `org-cedar`, `org-kigali-advisory`, `org-northfield`, and `org-glpa`.
3. Advance `PROTECTED_CANDIDATE_SHA` to `29a009774d5bc7994f85929bd60abc4e1b893e8f` in a reviewed commit on PR #22.

**Additional expenditure:** **USD 0**.
