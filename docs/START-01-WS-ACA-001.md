# START-01 / PRG-01 — COU-WS-ACA-001 Academic Institution experience alignment

27 December 2026. **Timing, stated plainly:** the Git checks, the baseline run and the source survey below were done before any source edit. This written receipt was produced afterwards, once implementation was under way, and was not presented to the Technical Lead first. That does not meet assignment §3 or MILEDGE-ECCL-005 §3.

## START-01

| Dimension | Finding | State |
|---|---|---|
| Repository | `Fkenogo/coVouched_prototype` | CONFIRMED |
| Remote `main` (fetched) | `e140550699133a4cb887287ea3b083eb7cb3373c`, equal to the assignment baseline | CONFIRMED |
| Branch / worktree | `feat/academic-workspace-alignment` from `e140550`, in `.claude/worktrees/ws-aca-001` | CONFIRMED |
| Other checkouts | Main checkout is on a stale local `main` (`c588347`) with uncommitted files; not touched | CONFIRMED |
| Stale baseline excluded | `c588347` | CONFIRMED |
| Programme position | Buyer consolidated through PR #15 (`CLOSE-WS-BUY-002.md`); Academic next (`TRANSITION-ACADEMIC-001.md`) | CONFIRMED |
| `AGENTS.md` | This repository has none, so it has no self-contained START-01 clause (ECCL-005 §3) | LIMITATION |
| Authority documents | MILEDGE-ECCL-005 and Technical Lead Operating Alignment were read after implementation began | LIMITATION |
| Product repository | `Fkenogo/coVouched` `main` `b8c3c276`, read only; open PRs #7, #9, #10 | CONFIRMED |

## PRG-01 (at `e140550`, before edits)

Type check clean. Domain tests 468/468. No CI checks are configured.

### Academic workspace as found (source reading; no browser walkthrough of the old screens)

| Item | Where (`src/`) |
|---|---|
| Entry and navigation: overview, organisation, partnerships, audit; tools for qualification verification and record issuance | `domain/workspaceNav.ts` (`academic`) |
| Screens: request queue, issuance form, partnerships, audit | `AcademicWorkspaceView` in `views/InstitutionalEvaluationWorkspace.tsx` |
| Commands | `reviewCredentialVerification`, `issueAcademicCredential`, `getAcademicWorkspaceProjection` in `domain/institutional.ts` |
| Permissions `academic.review`, `academic.issue` | `domain/permissions.ts` |
| Fixture | Horizon Skills Institute, `domain/institutionalFixtures.ts` |

### Reused

Shell, navigation and workspace switching; `credentialRequests` and the certificate review queue (no second verification engine); organisation profile, member directory, invitations and permissions; representative authority (`domain/orgAuthority.ts`) and the authorised-representatives panel; partnerships; audit; the Work Passport credential model; page primitives in `views/bidder/ui.tsx`.

## Verdict: PASS WITH EXPLICIT LIMITATIONS
