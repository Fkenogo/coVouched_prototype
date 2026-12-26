# START-01 — COU-WS-BID-001-CORR-001

Recorded 2026-12-26T13:20Z, before any CORR-001 source change. Coding agent: Claude Code.

## Authority

Technical Lead assignment COU-WS-BID-001-CORR-001 (26 December 2026), from Founder walkthrough feedback of the same day. Stage 4 synthetic prototype. Independent R2. Commit, push to PR #12, PR notes and thread replies are authorised. Merge, deploy, force-push, CI and production changes are not.

## Sources read

| Source | Identity |
|---|---|
| Product Truth `Fkenogo/coVouched` `main`: AGENTS.md, MP-001, DR-001, EV-001 | `b8c3c276d5c7b22a799b59a938bbd40e27402481` |
| MILEDGE-ECCL-005 and Technical Lead Operating Alignment | read from their GitHub `main` |
| COMPLETION, HOV-01, START-01 RCV-001, findings register, browser log | this branch at the starting SHA |

The original COU-WS-BID-001 assignment was supplied in the task conversation; the RCV-001 position is read from its START-01 and HOV-01.

## Repository state

- Remote `main` and merge base: `0cd8181367e643041a3f10fa15c033f3dbc14b69`.
- **START FROM** `c657912dc6b6d3ce60214297fb013aa912529e17`: local HEAD, remote branch and PR #12 head are identical. PR open and mergeable.
- Branch `feat/bidder-workspace-alignment`, worktree `.claude/worktrees/ws-bid-001`, tracked tree clean.
- Other worktrees (bidder-walkthrough, merganser, recovery checkouts, ws-org) are left untouched. No running agent process or newer source edit was found in the implementation worktree.
- Previous review: independent R2 pass with notes on `3525bb1`; later commits are documentation only.

## Preview and baseline checks

- `http://127.0.0.1:4198` serves `dist/index.html` `cbdd019221a808317f40275578f222d0f9333f08338152e307eb150ed3a95a2c`, identical to the build in `ws-bid-001-preview` at `3525bb1`. Fixtures synthetic.
- Rerun at the starting SHA: 397 of 397 domain tests, typecheck clean.

## Behaviour to retain

Firm isolation, private CV drafts, claim ownership, sharing and withdrawal limits, participation provenance, removal and nomination integrity, closed-assignment and linked-buyer limits, readiness, report history, configurable permissions, the shared evaluation engine and accepted Buyer behaviour.

## Limitations

- The original Buyer CORR-001 browser script was not found in any local worktree or in history. Its 80 checks will not be claimed as rerun.
- The late first START-01 of COU-WS-BID-001 stays a recorded exception.
- The preview listeners on ports 4191–4197 belong to earlier work; their build identities are not used as evidence.

**PASS WITH EXPLICIT LIMITATIONS.** Baseline and authority match the assignment.
