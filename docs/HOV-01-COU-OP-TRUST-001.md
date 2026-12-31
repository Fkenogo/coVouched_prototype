# HOV-01 — COU-OP-TRUST-001: Trust & Safety experience prototype

**Status:** stopped at the TL engineering review and Founder experience acceptance gate.
**Next owner:** coVouched Technical Lead. **Additional expenditure:** USD 0.

## State
| State | Value |
|---|---|
| Implemented | Yes |
| Tested | Yes, local and hosted |
| Independently reviewed | Yes — R2 PASS WITH NON-BLOCKING FINDINGS on `4f9eb91` |
| Founder-accepted | **No** |
| Merged | **No** — Fkenogo/coVouched_prototype#26 open |
| Deployed to candidate preview | Yes |
| Deployed to stable preview | **No** |

## Identity
- Programme: COU-OP-ALIGN-002, Stage G3, Phase 2. Founder approval 31 December 2026 (`COU-OP-TRUST-001-DECISIONS.md`, D-T01).
- Starting SHA: `e63cd00eb42314a28e63fe8dd5a659726f7e609d`
- Final functional candidate: `4f9eb910a28a4bb52965c227a625f7f02b138cec`
- Final PR head: the documentation commit that adds this file (no functional change after the candidate).
- P3 closure: `HOV-01-COU-OP-ALIGN-002-P3-CLOSE-001.md`
- START-01 (initial): `START-01-COU-OP-TRUST-001.md`

## Final START-01 receipt
Branch `feat/cou-op-trust-001` from the merged main above; work done in an isolated worktree; tree clean apart from untracked local tool settings. The initial limitations stand: no separate text of the P3-CLOSE-001 or PREVIEW-AUTH amendments was found, and this repository has no AGENTS.md. The canonical product decision register (DR-001) has no operator entries and was not updated.

## Candidate preview
| Item | Value |
|---|---|
| Immutable URL | https://c80cf73a.covouched-prototype-preview.pages.dev |
| Deployment | `c80cf73a-8635-44ed-83e4-6eba2e4e31da` (Preview, branch `feat/cou-op-trust-001`, source `4f9eb91`) |
| Branch alias (moves with later deploys) | https://feat-cou-op-trust-001.covouched-prototype-preview.pages.dev |
| `index.html` SHA-256 | `4a13e9c18c55b8b530548a8fb7d7d64cd3a9e0e6e8980cbfe06a3593a336d07d` |
| `assets/index-Dg0KG0_D.js` | `1766b0609e924ef250feae4630640545245302c26b6d87c59c95e9a18a530407` |
| `assets/index-BxXiipVn.css` | `52dd4c0d67e69ef4ba95a99ebe015e7cd33c8fe9578e2080caad18177df8e634` |
| Headers (`/`, `/operator/directory`, `/sw.js`) | noindex, nosniff, no-referrer, `max-age=0, must-revalidate`; robots disallows all |
| Service worker | references the served bundle; skipWaiting, clientsClaim, cleanupOutdatedCaches |

Build identity is established by source SHA and file digests. `publish-preview.sh` deploys only to `main`, so the same gates (clean checkout, frozen lockfile, lint, build, domain tests, header/robots/secret checks) were run by hand and deployed with `wrangler@4.177.0 --branch=feat/cou-op-trust-001`.

**Stable preserved:** https://covouched-prototype-preview.pages.dev still serves `assets/index-DAKar7hU.js` (`9f118b8e`, `017b1da`). Recovery deployments untouched.

## Verification
| Check | Baseline | Now |
|---|---|---|
| Type check, production build | pass | pass |
| Domain suite | 610/610 | 625/625 (+13 Trust, +2 review regressions) |
| Existing browser suites (14: P1, P2, P3, org identity, customer workspaces) | 1,007/1,007 | 1,007/1,007, local and hosted |
| Trust browser suite | — | 51/51, local and hosted |
| Publication safeguards | 31/31 | 31/31 |

Three existing assertions changed: the P1 "deferred area" checks (domain and browser) now use Services, and the claim-processing figures moved (below).

## Independent R2
Fresh-context reviewer, three rounds.
- `b5d4be7` — FAIL. B1: operators could resolve verification records. B2: internal note text reached audit readers without support access.
- `31b27ee` — FAIL. B3: Trust could stick on a "restricted" page after a representative authority was restored.
- `4f9eb91` — PASS WITH NON-BLOCKING FINDINGS. The reviewer ran type check, 625 domain tests, build, the Trust suite and its own probes; it did not run the 1,007 existing checks or the safeguards.

## Scope delivered
Summary cards, Needs Attention (8 shown of the unresolved priority matters) and five tabs with search and status/priority filters, record detail and guarded links.

**Reused:** claim approve/decline command; support case note, escalate and resolve commands; representative authority controls; Organisation 360, Partner 360, Account Summary and support case routes; existing permissions, audit trail and route guards; existing invitations, organisations and support cases. No new role, permission, engine or migration.

**Synthetic data** (`operatorTrustFixtures.ts`, labelled in the screen): verification VER-021, 024, 028, 031; credentials CRD-008, 012, 016, 018; disputes DSP-004, 009, 011, 012, 013, 014; moderation MOD-003, 006, 008, 009, 011, 012; plus organisation `org-tanganyika` with a pending claim. Cards at seed: 2 verifications, 1 claim, 3 credential concerns, 7 disputes, 6 moderation cases. Outcomes on synthetic matters are browser-local; nothing is sent and no account, claim or credential changes.

**Changed files:** `git diff --stat e63cd00 4f9eb91`. Core additions: `src/domain/operatorTrust.ts`, `operatorTrustFixtures.ts`, `src/views/operator-trust/`, `operatorTrust.test.ts`, `verify-operator-trust.mjs`.

## Founder walkthrough
Open the immutable URL, choose persona **Alex Nkurunziza (Platform Operator)**, press **Reset demo data**, then open Operator Console → Trust & Safety.
1. Landing: select each summary card.
2. Verification: open VER-024. It is view-only; follow the related dispute.
3. Claims: open CLM-TANGANYIKA, give a reason, confirm, approve.
4. Credential concern: open CRD-008.
5. Dispute: open DSP-004, add an outcome note, Start review, then Record resolution.
6. Opportunity moderation: open MOD-006 and read the posting snapshot.
7. Needs attention: open SUP-002 and follow the support case link.
8. Repeat the landing and one record on a phone.

Screenshots: `docs/screenshots/cou-op-trust-001/` (01 landing; 02, 03, 05, 07, 09 the five tabs; 04, 06, 08, 10, 14 selected records; 11 French; 12 restricted role; 13–14 mobile).

## Risks and limitations
- The synthetic pending claim changes existing figures: claim processing is 3/4 overall and 1/2 for the last 90 days, and the Directory has one more organisation. Saved demo data gets the organisation appended.
- The commercial role sees the Claims tab read-only, following its existing `organisations.view`. **TL to confirm.**
- After a record closes elsewhere (for example authority restored), returning to Trust opens the Verification tab, not the tab you left.
- Claim decision and escalation reasons are recorded in the audit trail. Text typed in the shared note box and submitted with Escalate is therefore copied there.
- Support-backed records show the case owner's name to `support.view`, as the existing Support panel does.
- Free-text history and notes are not translated; French interface text has not had a native review.
- No operator view of job opportunities: the posting is an inline snapshot until Services.
- Organisation 360 "back" goes to the Directory; return through the Trust & Safety navigation item.

## Deferred production requirements
Finer permissions for Trust data and audit reason visibility; separated note and audit-reason inputs; persistent case management and immutable audit; verification, enforcement and appeals engines and policy; controlled evidence access; authentication and identity provider; database migrations; Services-owned publication controls.

## Gate
Not authorised and not done: merging the Trust PR, replacing the stable preview, starting Services or other phases.
