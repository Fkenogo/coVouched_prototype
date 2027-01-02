# HOV-01 — `COU-OP-PREVIEW-COMPLIANCE-001-CLOSE-001`
## Publication Provenance Closure, PR #32 Integration & Bun 1.5.0 Clean-Build Qualification

**Project:** coVouched  
**Assignment:** `COU-OP-PREVIEW-COMPLIANCE-001-CLOSE-001`  
**Authority:** Existing `PREVIEW-001` / `PREVIEW-002` publication controls, Commercial P1 closure, and Technical Lead Option A disposition  
**Expenditure:** **USD 0**  
**Stop gate:** **STOP at Technical Lead tooling-readiness closure.** (No deployment, no rollback, no Commercial P2 or Administration work.)  
**Next owner:** coVouched Technical Lead  

---

## 1. START-01 / PRG-01 Receipts

| Item | Value | Verification |
|---|---|---|
| Repository | `https://github.com/Fkenogo/coVouched_prototype.git` | Verified (`git remote -v`) |
| PR | `https://github.com/Fkenogo/coVouched_prototype/pull/32` | Verified (`gh pr view 32`) |
| Branch | `chore/cou-op-preview-compliance-001` | Verified |
| Starting `origin/main` | `0431e2ecd59af13242e7da9b521a4629bcc2836b` | Exact match |
| Starting PR #32 head | `1e5dad35a8bcf8e36458be499e4265a81b690128` | Exact match |
| Protected published application SHA | `38d0bbb721bedb23db4ba36e332e5f2e452a6891` | Exact match |
| Functional candidate (`feat/cou-op-com-001-p1`) | `66fd55f847dfee348d8db397ec43691508e93b7b` | Merge parent of `38d0bbb`; identical tree `a36cf147d427c5453b99899d82e43bf68d4ce876` |
| Stable preview | `https://covouched-prototype-preview.pages.dev` | `HTTP/2 200`, untouched |
| Immutable recovery deployment | `https://86258ee7.covouched-prototype-preview.pages.dev` | `HTTP/2 200`, untouched |
| Root checkout | `/Volumes/PRODUCTION/Projects/coVouched_prototype` (`main`, `c588347`) | Preserved untouched (`M dev-dist/sw.js`, `?? .claude/`, `?? .wrangler/`, `?? package-lock.json`) |

---

## 2. CLOSE-01 — Documentation Correction (`docs/HOV-01-COU-OP-PREVIEW-COMPLIANCE-001.md`)

**Commit:** `ed234efe1c308b8ba4dcea05c5e269f9e3498039` (`chore/cou-op-preview-compliance-001`, 1 file, `+3 / -2`)

Addressed both minor independent R2 observations without changing product code or publication safeguards:

1. **1,128/1,128 browser suite cross-reference:** Added explicit reference in §6 to `docs/HOV-01-COU-OP-COM-001-P1-INT-001.md` §4 with exact breakdown (`6/6` Operator Console suites = `243/243` checks; `11/11` Customer workspace suites = `885/885` checks; total `1,128/1,128` local browser checks).
2. **`66fd55f` → `38d0bbb` relationship:** Documented in §1 and §2.1 that `38d0bbb721bedb23db4ba36e332e5f2e452a6891` is the history-preserving GitHub merge commit of PR #30 (`Merge: 5a25c02 66fd55f`), integrating `66fd55f847dfee348d8db397ec43691508e93b7b` into `5a25c026df9a565fca414b19ee0a0bea226f43de`, with identical Git tree hash `a36cf147d427c5453b99899d82e43bf68d4ce876` and empty `git diff 66fd55f 38d0bbb`.

**Preserved unchanged:**
- All four historical procedural deviations for deployment `86258ee7-cd93-40de-bb02-e34f7e8a3c03`.
- Evidence classifications (`Verified`, `Agent-reported`, `Unavailable`).
- Rejection of `PREVIEW-001`/`PREVIEW-002` as exception authority for the historical alternate deploy.
- No retroactive rewrite claiming `86258ee7` was published as a compliant clean build.

---

## 3. CLOSE-02 — Safeguards, Independent Review & PR #32 Integration

*(Author-tested and independently reviewed states kept separate below.)*

| Verification State | Scope / Reviewer | Result |
|---|---|---|
| **Author-tested** | `bash scripts/test-publish-preview.sh` on `chore/cou-op-preview-compliance-001` | **31 / 31 PASS** (0 failed) |
| **Independently reviewed (R2)** | Fresh-context `research` subagent (`7d92a8cd-6d12-4213-bdce-22da87e947a1`) reviewing `ed234efe1c308b8ba4dcea05c5e269f9e3498039` vs `0431e2ec` | **`PASS`** — 0 blocking, 0 material, 0 non-blocking findings |
| **Mergeability check** | `gh pr view 32` | `OPEN`, `MERGEABLE`, `CLEAN`, `headRefOid` = `ed234efe1c308b8ba4dcea05c5e269f9e3498039`, `statusCheckRollup` = `[]` |
| **PR #32 integration** | `gh pr merge 32 --merge --match-head-commit ed234efe1c308b8ba4dcea05c5e269f9e3498039` | **`MERGED`** at `2027-01-02T11:38:30Z` |
| **Actual PR #32 merge SHA** | `origin/main` | **`1bea409d6a91ec37164f3937bc4fbb3cf4bdeba6`** |

---

## 4. CLOSE-03 — Bun 1.5.0 Tooling Readiness

- **Source:** Official `oven-sh/bun` release `bun-v1.5.0` (`bun-darwin-aarch64.zip`, Darwin arm64, USD 0).
- **Archive SHA-256 verification (against official `SHASUMS256.txt`):**
  - Expected: `f194c2c97c18cf3b1e55b5be86bcc6f31d8fb614e196da266986df44027e6e67`
  - Actual:   `f194c2c97c18cf3b1e55b5be86bcc6f31d8fb614e196da266986df44027e6e67` (**MATCH**)
- **Installed executable path:** `/Users/theo/.bun/bin/bun`
- **Installed version:** `1.5.0`
- **Binary SHA-256:** `1a41a4c12c8d5ea97ae760da50fdd914a8c912214ac12581026530f75f3a3a00`
- **Isolation compliance:**
  - Installed user-locally only under `$HOME/.bun/bin/bun`.
  - No shell profile modified, no global package manager modified, no other project touched, no root checkout modified, no tooling or lockfile committed.
  - Future approved publisher invocation:
    ```bash
    BUN_BIN=/Users/theo/.bun/bin/bun scripts/publish-preview.sh <40-char-origin-main-sha>
    ```

---

## 5. CLOSE-04 — Clean-Build Qualification (`38d0bbb721bedb23db4ba36e332e5f2e452a6891`)

Executed in a fresh, isolated detached worktree (`git worktree add --detach "$QUAL_WT" 38d0bbb721bedb23db4ba36e332e5f2e452a6891`), removed automatically on exit (no symlinked `node_modules`).

| Gate | Command / Check | Result |
|---|---|---|
| Lockfile integrity (before) | `shasum -a 256 bun.lock` | `34a1a720f13366a28d824d4e0a60dd575290da59a22c35e05f0122e0d353caf8` |
| Frozen install | `/Users/theo/.bun/bin/bun install --frozen-lockfile` | **PASS** — `464 packages installed [567.00ms]`, clean `git status` *(note: Bun blocked 2 postinstall scripts by default; run `bun pm untrusted` if reviewing)* |
| Lockfile integrity (after) | `shasum -a 256 bun.lock` | `34a1a720f13366a28d824d4e0a60dd575290da59a22c35e05f0122e0d353caf8` (**UNCHANGED**) |
| Typecheck | `./node_modules/.bin/tsc --noEmit` | **PASS** (0 errors) |
| Production build | `/Users/theo/.bun/bin/bun run build` | **PASS** (`vite v8.4.4`, 501ms, 23 precache entries) |
| Domain tests | `node --import tsx --test src/domain/__tests__/*.test.ts` | **650 / 650 PASS** (0 fail, 0 skipped, 8.0s) |
| Publication safeguards | `bash scripts/test-publish-preview.sh` | **31 / 31 PASS** (0 failed) |
| Secret-pattern scan | `grep -rnE "$SECRET_PATTERN" dist/` (exact publisher regex) | **PASS** (0 matches) |
| Preview asset checks | `dist/index.html` (1,950 B), `dist/sw.js` (2,841 B), `dist/_headers` (113 B, `noindex, nofollow, noarchive` PASS), `dist/robots.txt` (26 B, `Disallow: /` PASS) | **PASS** *(note: `dist/_redirects` is not present/generated in `38d0bbb`)* |

*(Note: `CLOSE-04` qualification tests above are **author-tested** in this closure session; the R2 review in §3 covered the PR #32 documentation-only commit `ed234efe`.)*

---

## 6. Artifact Digest Comparison (Clean Bun 1.5.0 Build vs Live Deployments)

**Verdict: IDENTICAL (4 / 4 verified assets match byte-for-byte).**

| Asset | Clean Bun 1.5.0 Build (`38d0bbb`) | Stable Preview (`covouched-prototype-preview.pages.dev`) | Immutable Recovery (`86258ee7.covouched-prototype-preview.pages.dev`) | Match |
|---|---|---|---|---|
| `assets/index-ChXhSAVc.js` | `17c3f42c7704e4ff9ffce8bd77a7b8485b0068e33eaa4f4fffbc2094d8ea7074` | `17c3f42c7704e4ff9ffce8bd77a7b8485b0068e33eaa4f4fffbc2094d8ea7074` | `17c3f42c7704e4ff9ffce8bd77a7b8485b0068e33eaa4f4fffbc2094d8ea7074` | **IDENTICAL** |
| `assets/index-DE5Js3cU.css` | `7a612f1eadaef9c9befd980deca2dd7957c029c61279fbc35f513fb64da59084` | `7a612f1eadaef9c9befd980deca2dd7957c029c61279fbc35f513fb64da59084` | `7a612f1eadaef9c9befd980deca2dd7957c029c61279fbc35f513fb64da59084` | **IDENTICAL** |
| `index.html` | `241084ae952ca0eebdcbad7f51566934040ffc9416f944d32aa007f5366acdfe` | `241084ae952ca0eebdcbad7f51566934040ffc9416f944d32aa007f5366acdfe` | `241084ae952ca0eebdcbad7f51566934040ffc9416f944d32aa007f5366acdfe` | **IDENTICAL** |
| `sw.js` | `a6cf321ca570b6a35c014704b0b5d820f840215f2707d5f8ff721f45abd1c28f` | `a6cf321ca570b6a35c014704b0b5d820f840215f2707d5f8ff721f45abd1c28f` | `a6cf321ca570b6a35c014704b0b5d820f840215f2707d5f8ff721f45abd1c28f` | **IDENTICAL** |

Live response headers confirmed on `https://covouched-prototype-preview.pages.dev/`:
- `HTTP/2 200`
- `cache-control: public, max-age=0, must-revalidate`
- `referrer-policy: no-referrer`
- `x-content-type-options: nosniff`
- `x-robots-tag: noindex, nofollow, noarchive`
- `/robots.txt`: `User-agent: *` / `Disallow: /`

*(Minor script note: in the initial bash wrapper inside `task-41`, zsh-style lowercase parsing affected only the trailing diff-echo loop after all digests were already printed; immutable `86258ee7` digests and headers were subsequently verified cleanly with exit 0.)*

---

## 7. Remaining Compliance Qualifications & Publication Restrictions Check

1. **Historical deployment provenance remains accurately classified:** Even though a fresh clean Bun 1.5.0 build of `38d0bbb` now **reproduces** the live served JS/CSS/HTML/SW digests byte-for-byte, the historical deployment `86258ee7-cd93-40de-bb02-e34f7e8a3c03` itself was executed with the four documented procedural deviations and is **not** retroactively reclassified as having been published through `scripts/publish-preview.sh` with pinned `wrangler@4.177.0`.
2. **Untracked `package-lock.json` in root checkout:** Still present and untouched (not tracked in git). Removal requires separate workspace-owner authorisation.
3. **`dist/_redirects`:** Not present/generated in `38d0bbb` (Cloudflare Pages SPA routing works without it; `dist/_headers` and `dist/robots.txt` are present and verified).
4. **Bun postinstall policy:** `bun install --frozen-lockfile` reported `Blocked 2 postinstalls` (Bun 1.5.0 default security behavior); typecheck, build, domain tests, and served hashes all passed identically.
5. **Restrictions observed:** No Cloudflare deployment, no stable preview replacement, no rollback, no `PROTECTED_CANDIDATE_SHA` advancement, no `--allow-exceptional-revision` bypass, no publisher weakening, no paid tooling, no Commercial/Administration/customer changes, and no Klockit or other Miledge project modifications.

---

## 8. Lifecycle Summary & Handover

| State | Status |
|---|---|
| PR #32 R2 documentation remediation | **COMPLETE** (`ed234efe1c308b8ba4dcea05c5e269f9e3498039`) |
| Publication safeguard tests | **PASS** (31 / 31, author-tested) |
| Independent targeted R2 review (PR #32 docs) | **`PASS`** (`7d92a8cd-6d12-4213-bdce-22da87e947a1`, 0 findings) |
| PR #32 merged to `main` | **MERGED** (`1bea409d6a91ec37164f3937bc4fbb3cf4bdeba6`) |
| User-local Bun 1.5.0 toolchain | **READY** (`/Users/theo/.bun/bin/bun`, SHA-256 verified) |
| Clean frozen-lockfile build qualification (`38d0bbb`) | **PASS** (author-tested; 650/650 domain, 31/31 safeguards, secret scan clean) |
| Artifact digest comparison vs live stable & `86258ee7` | **IDENTICAL** (4 / 4 assets byte-for-byte match) |
| Live deployment & `PROTECTED_CANDIDATE_SHA` | **UNCHANGED** (`86258ee7` / `38d0bbb`) |
| Additional expenditure | **USD 0** |

**STOP at Technical Lead tooling-readiness closure.**  
**Next owner:** coVouched Technical Lead.
