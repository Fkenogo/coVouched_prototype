# START-01 — COU-OP-COM-001-P1 (Commercial Foundation & Experience Scaffold)

**Observed:** 31 December 2026. **Verdict:** PASS.

| Item | Value |
|---|---|
| Repository | `https://github.com/Fkenogo/coVouched_prototype.git` |
| Remote `main` (verified) | `5a25c026df9a565fca414b19ee0a0bea226f43de` |
| Expected starting SHA | `5a25c026df9a565fca414b19ee0a0bea226f43de` (exact match) |
| PR #28 (Operations) | MERGED (`c2a15a1d523cb478dfd678512fc49b305f3ee7f4`) |
| PR #29 (Operations closure) | MERGED (`5a25c026df9a565fca414b19ee0a0bea226f43de`) |
| Open PRs at branch time | none (`[]`) |
| Assignment branch | `feat/cou-op-com-001-p1` @ `5a25c026df9a565fca414b19ee0a0bea226f43de` |
| Isolated worktree | `/Volumes/PRODUCTION/Projects/coVouched_prototype/.claude/worktrees/op-com-001-p1` |
| Root checkout | Preserved untouched (legacy `main` @ `c588347`, unrelated local files undisturbed) |
| Protected candidate pin (`PROTECTED_CANDIDATE_SHA` / `EXPECTED_PIN`) | `c2a15a1d523cb478dfd678512fc49b305f3ee7f4` (exact match) |
| Reference Klockit repository | `https://github.com/Fkenogo/klockit` (read-only local inspection) |
| Reference Klockit PR #283 merge revision | `2677b4cfda11441ad64ef36d00793e51254adf28` (verified via `gh api` and `git cat-file`) |
| Baseline checks at start | `tsc --noEmit` PASS; 0 errors |
| Programme position | `COU-OP-ALIGN-002` — Operations closed (`D-O03`); Commercial Foundation & Experience Scaffold (`D-C01`–`D-C07`) |
| Delivery stage | G3 experience prototype |
| Additional expenditure | USD 0 |

## Existing capabilities inventoried
- **Primary navigation:** `src/domain/operatorNavigation.ts` (`ALTERNATIVE_B_AREAS`: 6 primary areas — `Overview | Directory | Trust & Safety | Operations | Commercial | Administration` — plus transitional `Existing tools`).
- **Commercial route:** `area: 'commercial'`, currently `phase1Active: false` (deferred placeholder). Existing legacy `catalogue` tab remains under `Existing tools`.
- **Existing commercial permissions:** `commercial.view`, `commercial.propose`, `commercial.decide` (no new permissions added in P1).
- **Existing commercial records:** `state.operatorOps.catalogue` (offers with `core` flag preserving free Core Work Passport) and `getExtendedOperations(state).commercialRequests` (`COM-001` pending for `org-northfield`, `COM-002` declined for `org-cedar`).
- **Canonical customers:** `state.organisations` (`org-cedar`, `org-lakeview`, `org-horizon`, `org-northfield`, `org-riftvalley`, `org-kivu-civic`, `org-tanganyika`, `org-glpa`, `org-kigali-advisory`, `org-nyanza`) and `state.people` (eligible individual references; no Work Passport contents exposed).
- **Contextual 360 surfaces:** `OperatorP1Organisation360.tsx` (`commercial` tab) and `OperatorP1Partner360.tsx` (`commercial` tab).
- **Publication safeguards:** `scripts/publish-preview.sh` and `scripts/test-publish-preview.sh` pinned to `c2a15a1d523cb478dfd678512fc49b305f3ee7f4`.

## Authority read
- Assignment `COU-OP-COM-001-P1` (Founder approval: “Recommendations approved.”)
- `docs/START-01-COU-OP-OPS-001.md`
- `docs/COU-OP-OPS-001-DECISIONS.md`
- `docs/HOV-01-COU-OP-OPS-001-INT-001.md`
- Eight Founder-supplied Commercial concept reference screenshots
- Klockit PR #283 (`2677b4cfda11441ad64ef36d00793e51254adf28`) read-only reference files
