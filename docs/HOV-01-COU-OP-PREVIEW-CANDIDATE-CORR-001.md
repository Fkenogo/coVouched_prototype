# HOV-01 — `COU-OP-PREVIEW-CANDIDATE-CORR-001`

**Project:** coVouched  
**Assignment:** `COU-OP-PREVIEW-CANDIDATE-CORR-001`  
**Owner:** Coding Agent  
**Independent Review:** Fresh-context R2 (**PASS WITH NON-BLOCKING NOTES**)  
**Date:** 2 January 2027  
**Additional Expenditure:** USD 0  
**Next Owner:** coVouched Technical Lead (STOP at publisher integration review)

---

## 1. START-01 / PRG-01 Receipt

All baseline refs, ancestry checks, PR states, and live review threads were verified before editing:

| Item | Expected | Verified |
| --- | --- | --- |
| Repository | `https://github.com/Fkenogo/coVouched_prototype.git` | Confirmed |
| `origin/main` | `aea08f7cd99519f877995f7c6096b2ee2d9bd571` | Confirmed (`aea08f7cd99519f877995f7c6096b2ee2d9bd571`) |
| Publisher PR #35 branch | `chore/cou-op-preview-candidate-mode` | Confirmed (`OPEN`, `MERGEABLE`) |
| Publisher PR #35 initial head | `26de329f47c6174f616025f47abeb40c67fb6d4f` | Confirmed (`26de329f47c6174f616025f47abeb40c67fb6d4f`) |
| Administration PR #34 head | `f5e8b050734242de804a8e8e90042329982350bc` | Confirmed (`OPEN`, `MERGEABLE`, untouched) |
| Reviewed Administration functional SHA | `98f9e05b15a5dbc9a7c8b645d693c9fee701e8c6` | Confirmed ancestor of PR #34 head |
| Protected published application SHA | `38d0bbb721bedb23db4ba36e332e5f2e452a6891` | Confirmed ancestor of `origin/main`; pin unchanged |
| PR #35 descends from `origin/main` | Yes | Confirmed |

Work was executed exclusively inside the isolated PR #35 worktree (`.claude/worktrees/preview-candidate-mode`). Root checkout (`main`, pre-existing unrelated files) and Administration worktrees were left untouched.

---

## 2. Final Publisher SHA & PR #35 Status

- **Pull Request:** https://github.com/Fkenogo/coVouched_prototype/pull/35 (`OPEN`, `MERGEABLE`, **not merged**)
- **Branch:** `chore/cou-op-preview-candidate-mode`
- **Correction baseline SHA:** `26de329f47c6174f616025f47abeb40c67fb6d4f`
- **R2-reviewed publisher implementation SHA:** `1a6d00910c96e040a25818b6c57a828415a858ce`
- **Files modified in implementation commit:**
  - `scripts/publish-preview.sh`
  - `scripts/test-publish-preview.sh`
- **Handover commit:** Adds this docs-only handover record (`docs/HOV-01-COU-OP-PREVIEW-CANDIDATE-CORR-001.md`) on top of `1a6d00910c96e040a25818b6c57a828415a858ce`; zero changes to `scripts/` or product code.
- **PR #34 status:** `OPEN`, `MERGEABLE` at `f5e8b050734242de804a8e8e90042329982350bc` (**not merged, untouched**).

---

## 3. Correction & Review-Thread Matrix

### Open GitHub Codex findings on PR #35

| ID | Thread ID | Summary | Fix in `1a6d00910c96e040a25818b6c57a828415a858ce` | Reply URL | Status |
| --- | --- | --- | --- | --- | --- |
| **CORR-01** | `PRRT_kwDOWZsMKc7LVvX-` | Production deployment lookup relied on first unfiltered deployments page | Added `lookup_production_commit` + `parse_production_deployment_json` querying `?env=production&page=N&per_page=25` independently (bounded by `MAX_CF_API_PAGES=10`), validating `success === true && Array.isArray(result)`, branch, and `commit_hash`, and failing closed on `FETCH_ERROR`, `PARSE_ERROR`, `API_ERROR`, `WRONG_BRANCH:*`, `MISSING_COMMIT`, `NOT_FOUND`, and `PAGE_LIMIT_EXCEEDED`. Also applied to routine stable deployment verification. | https://github.com/Fkenogo/coVouched_prototype/pull/35#discussion_r5122648533 | **Resolved** (after R2 verification) |
| **CORR-02** | `PRRT_kwDOWZsMKc7LVvYD` | Candidate fetch did not populate remote-tracking ref in single-branch clones | Origin URL is now validated *before* candidate fetch. Candidate fetch uses explicit force refspec `+refs/heads/${CANDIDATE_BRANCH}:refs/remotes/origin/${CANDIDATE_BRANCH}`, populating/updating the tracking ref in single-branch clones and overwriting stale local refs. Routine `origin/main` fetch preserved. | https://github.com/Fkenogo/coVouched_prototype/pull/35#discussion_r5122648661 | **Resolved** (after R2 verification) |
| **CORR-03** | `PRRT_kwDOWZsMKc7LVvYG` | Origin regex only matched trailing substring (`notgithub.com`, `evil.example/github.com/...`) | Added `validate_origin_url` anchored strictly with `^...$` across approved HTTPS (`https://github.com/Fkenogo/coVouched_prototype[.git]`), SCP SSH (`git@github.com:Fkenogo/coVouched_prototype[.git]`), and `ssh://git@github.com/Fkenogo/coVouched_prototype[.git]` forms. Rejects lookalikes, extra usernames, ports, query strings, wrong schemes, trailing suffixes, and malformed remotes. | https://github.com/Fkenogo/coVouched_prototype/pull/35#discussion_r5122648748 | **Resolved** (after R2 verification) |

### Prior R2 notes reconciled

| Note | Disposition |
| --- | --- |
| Candidate deployment metadata lookup when `CLOUDFLARE_API_TOKEN` is set | **Closed:** Added `lookup_candidate_commit` + `parse_candidate_deployment_json` querying `?env=preview&page=N&per_page=25` (bounded by `MAX_CF_API_PAGES=10`). |
| Trailing-slash normalisation and missing candidate commit metadata | **Closed:** URL comparison strips trailing slashes (`String(u ?? "").trim().replace(/\/+$/, "")`); missing/empty `commit_hash` returns `STATUS:MISSING_COMMIT` and fails closed; missing `DEPLOY_URL` also fails closed when `CLOUDFLARE_API_TOKEN` is set. |
| Duplicate `--authority-ref` rejection | **Closed:** Added `AUTHORITY_REF_SET` guard rejecting duplicate `--authority-ref=`, space-separated `--authority-ref`, and mixed forms. |
| Origin matching | **Closed:** Superseded by CORR-03 (`validate_origin_url`). |

---

## 4. Verification Results

| Check | Result | Details |
| --- | --- | --- |
| `bash -n scripts/publish-preview.sh` | **PASS** | Exit 0 (macOS bash `3.2.57(1)-release`) |
| `bash -n scripts/test-publish-preview.sh` | **PASS** | Exit 0 |
| `bash scripts/test-publish-preview.sh` | **PASS** | **101 passed, 0 failed** (includes all prior safeguards plus CORR-01, CORR-02 single-branch/wrong-ancestry/stale-ref, CORR-03 positive/negative origin matrix, duplicate `--authority-ref`, trailing-slash normalisation, missing metadata, bounded pagination, API/JSON/fetch failure tests) |
| Clean-build candidate dry-run (`98f9e05b15a5dbc9a7c8b645d693c9fee701e8c6` on `feat/cou-op-adm-001`) | **PASS** | Bun `1.5.0` (`bun install --frozen-lockfile`, 464 packages), `tsc --noEmit` PASS, `vite build` PASS (481 ms), domain unit tests **661 pass / 0 fail** (8,640 ms), secret/header scan PASS, upload skipped (`--dry-run`) |
| Dry-run artifact SHA-256 identity | Recorded | `dist/index.html`: `bdfc87f8bb83d5c220846193dac0ca4a3e2bf4ca3c2ee9e3a2b0162ba1c34cce`; `dist/assets/index-2a-GSS0g.js`: `31ab8af78c297364785a6474f5fb8964b34d0823b0016cd6d3479d4b2ae36efd`; `dist/assets/index-DXg4rQWv.css`: `b09696b284c4a004f4f12a999444bc5f93121f9988eb05d0328f8c03b73f1c4b` |
| Mandatory safeguards | **Preserved** | `PROTECTED_CANDIDATE_SHA=38d0bbb721bedb23db4ba36e332e5f2e452a6891` unchanged; `WRANGLER_VERSION=4.177.0` unchanged; hardcoded `AUTHORIZED_CANDIDATE_BRANCHES=("feat/cou-op-adm-001")`; no symlinked `node_modules` reuse; production branch isolation intact |

---

## 5. Independent Fresh-Context R2 Evidence

- **Reviewer:** Fresh-context independent R2 (`research` read-only subagent)
- **Commit reviewed:** `1a6d00910c96e040a25818b6c57a828415a858ce`
- **Verdict:** **PASS WITH NON-BLOCKING NOTES**
- **BLOCKING findings:** None (`0`)
- **MATERIAL findings:** None (`0`)
- **Confirmed:** CORR-01, CORR-02, CORR-03, all 4 prior R2 notes, mandatory safeguards, macOS bash 3.2.57 compatibility, and bounded scope.
- **Non-blocking notes (deferred):**
  1. `scripts/publish-preview.sh:158,196` — Raw Cloudflare API JSON is passed via `process.argv[1]` rather than stdin (`ARG_MAX` would still fail closed to `STATUS:PARSE_ERROR`, though piping via stdin like `PROJ_JSON` avoids `ARG_MAX` altogether).
  2. `scripts/publish-preview.sh:175,213` — `if (branch && branch !== ...)` accepts an omitted/empty `deployment_trigger.metadata.branch` when `commit_hash` matches; requiring a non-empty matching branch would be slightly stricter.

---

## 6. Stable & Accepted Preview Preservation

Verified read-only (no deployments, no rollbacks, no mutations):

| Surface | URL | HTTP | Security / Privacy Headers | Status |
| --- | --- | --- | --- | --- |
| Stable preview | `https://covouched-prototype-preview.pages.dev/` | `200` | `x-robots-tag: noindex, nofollow, noarchive`, `x-content-type-options: nosniff`, `referrer-policy: no-referrer` | **Unchanged** |
| Accepted immutable Administration preview | `https://5657e067.covouched-prototype-preview.pages.dev/` | `200` | `x-robots-tag: noindex, nofollow, noarchive`, `x-content-type-options: nosniff`, `referrer-policy: no-referrer` | **Unchanged** |

---

## 7. Founder Acceptance Directive (Verbatim)

```text
# COU-OP-ADM-001 — Founder Acceptance Directive

**Date:** 2 January 2027  
**Authority:** Founder  
**Lifecycle:** G3 Experience Prototype

## Founder decision

ACCEPT G3 prototype experience of Administration at candidate:

`98f9e05b15a5dbc9a7c8b645d693c9fee701e8c6`

Feedback: None.

Keep publication hardening and integration gates separate.

## Execution direction

Continue the active assignment `COU-OP-PREVIEW-CANDIDATE-CORR-001` without scope expansion.

Repository:

`https://github.com/Fkenogo/coVouched_prototype.git`

Expected baseline from the latest Technical Lead verification:

- `origin/main`: `aea08f7cd99519f877995f7c6096b2ee2d9bd571`
- Administration PR #34 head: `f5e8b050734242de804a8e8e90042329982350bc`
- Publisher PR #35 original correction baseline: `26de329f47c6174f616025f47abeb40c67fb6d4f`
- Protected published application: `38d0bbb721bedb23db4ba36e332e5f2e452a6891`

Reconfirm actual repository state through START-01. Do not reset or discard legitimate work already completed under the active assignment.

## Required handover additions

Record this Founder acceptance verbatim in the forthcoming HOV-01.

Distinguish:

- Administration experience: Founder-accepted.
- Administration implementation: independently reviewed.
- Administration integration: pending.
- Publisher corrections: subject to independent R2 and Technical Lead closure.
- Stable publication: pending.

Preserve the accepted immutable preview:

https://5657e067.covouched-prototype-preview.pages.dev

The acceptance does not authorise additional Administration functionality, PR merges, protected candidate advancement, stable publication or production deployment.

Do not modify Administration product code.

The formal repository integration of the Founder acceptance record will be included in the subsequent controlled integration assignment.

**Additional expenditure:** USD 0.

**STOP at Technical Lead publisher integration review.**

**Next owner:** coVouched Technical Lead.

END OF DIRECTIVE
```

### Gate status distinction

- **Administration experience:** Founder-accepted (candidate `98f9e05b15a5dbc9a7c8b645d693c9fee701e8c6`, immutable preview `https://5657e067.covouched-prototype-preview.pages.dev`).
- **Administration implementation:** independently reviewed.
- **Administration integration:** pending (PR #34 remains open and unmerged).
- **Publisher corrections:** subject to Technical Lead closure (fresh-context independent R2 returned **PASS WITH NON-BLOCKING NOTES** on `1a6d00910c96e040a25818b6c57a828415a858ce`; all three Codex review threads replied to and resolved).
- **Stable publication:** pending (`PROTECTED_CANDIDATE_SHA` remains `38d0bbb721bedb23db4ba36e332e5f2e452a6891`).

---

## 8. Remaining Risks & Non-Blocking Findings

1. **R2 non-blocking note 1:** Pass Cloudflare API JSON via stdin instead of `process.argv[1]` in `parse_production_deployment_json` and `parse_candidate_deployment_json` in a future maintenance pass.
2. **R2 non-blocking note 2:** Require a non-empty matching `deployment_trigger.metadata.branch` in `parse_production_deployment_json` and `parse_candidate_deployment_json` in a future maintenance pass.
3. **Operational boundary:** Live candidate upload with `CLOUDFLARE_API_TOKEN` was not re-run under this assignment (prohibited by scope: do not redeploy the Administration candidate or publish to stable). Cloudflare API parsing and pagination were verified offline via mock `curl` responses.

---

## 9. Additional Expenditure

**USD 0.** Zero paid tooling, zero GitHub Actions runs, zero Cloudflare plan changes.

---

## 10. Recommended Integration Disposition

**READY FOR TECHNICAL LEAD PUBLISHER INTEGRATION REVIEW (PR #35).**

Recommend integrating PR #35 (`chore/cou-op-preview-candidate-mode`) via Technical Lead disposition before executing the subsequent controlled integration assignment for Administration PR #34, formal repository integration of the Founder acceptance record, and any stable preview publication.

**STOP at Technical Lead publisher integration review.**  
**Next owner:** coVouched Technical Lead.
