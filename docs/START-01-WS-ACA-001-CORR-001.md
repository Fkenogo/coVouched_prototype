# START-01 / PRG-01 — COU-WS-ACA-001-CORR-001 Academic verification authority

Recorded 28 December 2026, 07:43 CAT onwards, **before any source modification**. Implementation author: the coding agent of this session.

The receipt for the previous assignment (`START-01-WS-ACA-001.md`) was written after implementation had begun. That remains a recorded compliance failure and is not reclassified here.

## START-01

| Dimension | Finding | State |
|---|---|---|
| Repository | `Fkenogo/coVouched_prototype` (`origin`) | CONFIRMED |
| Remote `main` (fetched) | `e140550699133a4cb887287ea3b083eb7cb3373c` | CONFIRMED |
| PR #16 | Open, not draft, mergeable, base `main`, head `ef71311fca8e91468724d2cc6bc091c7037987a0` | CONFIRMED |
| Branch / worktree | `feat/academic-workspace-alignment`, `.claude/worktrees/ws-aca-001`, HEAD equals the PR head | CONFIRMED |
| Ancestry | `e140550` is an ancestor; six commits `faaa53b` … `ef71311` | CONFIRMED |
| Previously reviewed source | `4e41c9f1253a7baab44d87a8a1495c36ab1b1a61` | CONFIRMED |
| Dirty state | Untracked `.claude/` and the `node_modules` link only | CONFIRMED |
| Other checkouts | Main checkout is on a stale local `main` (`c588347`) with uncommitted files; excluded, not touched | CONFIRMED |
| START FROM | `ef71311`. Retain: navigation, overview, issuance, onboarding, institution-initiated confirmation, claim journeys, partnerships, representation acceptance, lightweight participation, organisation/member/permission components | CONFIRMED |
| Product repository | `Fkenogo/coVouched` `main` `b8c3c276`, read only; open PRs #7, #9, #10 | CONFIRMED |
| `AGENTS.md` | None in this repository (ECCL-005 §3) | LIMITATION |
| Active routes | `views/academic/Academic.tsx`, `views/academic/Holder.tsx`, `components/CertificateReviewQueue.tsx`, `components/EvidenceBlock.tsx`; domain `academic.ts`, `institutional.ts`, `passportCreation.ts` | CONFIRMED |
| Preview | No deployed preview; local production build only | UNKNOWN (not a deployment) |

## PRG-01

1. **Authority:** read the assignment, MILEDGE-ECCL-005, the Technical Lead Operating Alignment, `HOV-01-WS-ACA-001.md`, `DECISIONS-WS-ACA-001.md`, `TRANSITION-ACADEMIC-001.md` and carry-forward section J of `HOV-01-EV-001-Team-Evaluation.md`. Authorised: the verification-authority correction, records, commit and push to PR #16, independent review. Excluded: merge, deployment, live integrations, general refinement, Personal or Operator implementation, changes to `Fkenogo/coVouched`.
2. **Baseline at `ef71311`:** domain tests 480/480, type check clean, build succeeded (`index-BhFmnbNQ.js`). No CI is configured.
3. **Review position:** independent R2 pass at code level on `4e41c9f`; no GitHub approval.
4. **Automated review:** four unresolved P2 threads from the Codex review of `06b260a`, posted after the previous handover. None is addressed yet. #2 (legacy command skips `academic.confirm`) is inside this correction. #1, #3 and #4 are outside it and are returned in the handover.
5. **Defect confirmed by reading:** `answerVerificationRequest`, `reviewCredentialVerification`, `respondToRecord` (linking) and certificate review check the confirming institution's authority but never whether it awarded the qualification.

## Verdict: PASS WITH EXPLICIT LIMITATIONS

No material baseline or authority discrepancy. Implementation may proceed within the scope above.
