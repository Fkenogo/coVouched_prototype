# START-01 and PRG-01: COU-WS-ACA-001-CORR-002

Written before any source modification. Contract: MILEDGE-ECCL-005.

## START-01

| Item | Value |
|---|---|
| Repository and task | `Fkenogo/coVouched_prototype`, COU-WS-ACA-001-CORR-002 (K9 only) |
| Observed | 2026-12-28 09:27 CAT |
| Remote `main` | `e140550699133a4cb887287ea3b083eb7cb3373c` |
| Branch and PR head | `feat/academic-workspace-alignment`, PR #16 (open, mergeable, no CI), `73ad5c350a888bbf979826caf1f89f4c44e8ca97` |
| Merge base | `e140550699133a4cb887287ea3b083eb7cb3373c` (main is an ancestor of the head) |
| Previously reviewed source | `8ec209d146eae5b2f298b60eb8f65c60518b2233` |
| Reviewed to head | Documentation only (four files under `docs/`, 21 insertions, 11 deletions) |
| Worktree | `.claude/worktrees/ws-aca-001`; clean apart from untracked `.claude/` and `node_modules` |
| Other worktrees | Left untouched. The main checkout is on a stale local `main` with uncommitted files and is excluded |
| Open PRs | Prototype: #16 only. Product repository: #7, #9, #10 (main `b8c3c276`), read only |
| Review activity since last handover | None new. One Codex review (`06b260a`) with four unresolved threads; no security review listed on the PR |
| Accepted evidence | COU-WS-ACA-001 and CORR-001 handovers; D31 to D33 remain proposed identifiers |
| Start from | `73ad5c3` |
| Excluded baselines | Local `main` at `c588347`; other workspace branches |
| Preview | None running. The port 4201 preview from CORR-001 has stopped |
| Fixtures | Synthetic seed (`src/domain/academicSeed.ts`, records `acr-1` to `acr-5`) |
| Conflicts | None |
| Verdict | **PASS** |

## PRG-01 (baseline at `73ad5c3`)

| Check | Result |
|---|---|
| `npx tsx --test src/domain/__tests__/*.test.ts` | 492 passed, 0 failed |
| `npx tsc --noEmit` | Clean |
| `npm run build` | Built, `index-BFREh4aM.js` |
| K9 | Open: `respondToRecord` does not carry `AcademicRecord.kind` onto the credential |

Scope: the record type on acceptance and the projections that classify credentials. No merge, deployment, product-repository change or Personal/Operator work.
