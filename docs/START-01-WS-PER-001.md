# START-01 / PRG-01 — COU-WS-PER-001 Personal workspace consolidated experience alignment

28 December 2026. Written before any source edit.

## START-01

| Dimension | Finding | State |
|---|---|---|
| Repository | `Fkenogo/coVouched_prototype` | CONFIRMED |
| Remote `main` (fetched) | `e17df54a6c4813168260e2021875ef6c4b49d908`, equal to the assignment baseline | CONFIRMED |
| Branch / worktree | `feat/personal-workspace-alignment` from `e17df54`, new clean worktree `.claude/worktrees/per-001` | CONFIRMED |
| Other checkouts | Main checkout is on a stale local `main` (`c588347`) with uncommitted files; not touched | CONFIRMED |
| Overlap | No Personal branch or open PR existed | CONFIRMED |
| Programme position | Academic merged (PR #16); Personal next (`TRANSITION-PERSONAL-001.md`) | CONFIRMED |
| Agent instructions | No `AGENTS.md` or `CLAUDE.md` in the repository | LIMITATION |
| Authority read | Technical Lead Operating Alignment (read in full from `miledge-founder-office-cos`) | CONFIRMED |
| MILEDGE-ECCL-005 | Applied through the assignment and earlier receipts; its file was not re-read this session | LIMITATION |
| Product repository | `Fkenogo/coVouched` not read and not modified | N/A |

## PRG-01 (at `e17df54`, before edits)

Domain tests 497/497. Type check clean. Production build clean. No CI. No browser walkthrough of the old Personal screens was run; the inventory below is from source.

| Item | Where (`src/`) |
|---|---|
| Navigation and route guard | `domain/personalWorkspace.ts`, `components/AppShell.tsx`, `App.tsx` |
| For You | `views/ForYouView.tsx`, `components/NextStepsPanel.tsx` |
| My Passport, guided creation | `views/MyPassportView.tsx`, `views/creation/` |
| Academic records (holder) | `views/academic/Holder.tsx`, `domain/academic.ts` |
| Discover, public passport | `views/DiscoverView.tsx`, `views/PublicPassportView.tsx`, `domain/projections.ts` |
| Requests, certificate review | `views/RequestsView.tsx`, `components/CertificateReviewQueue.tsx` |
| Connections, representation, sharing, settings | `ConnectionsView`, `RecruitmentAgenciesView`, `SharePrivacyView`, `SettingsView` |

## Approach and boundary

`isListedPublicly` (published **and** public) keeps its meaning, so evaluation, matching, shortlisting, enquiries, share projections and agency reports are unchanged for private passports. The new direction is applied in three places only: a public summary card for every eligible passport, a per-viewer access request for the detailed view, and publication of qualifications.

## Verdict: PASS WITH EXPLICIT LIMITATIONS
