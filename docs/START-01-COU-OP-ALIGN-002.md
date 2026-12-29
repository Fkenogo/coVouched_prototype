# START-01 / PRG-01 — COU-OP-ALIGN-002 Operator Console Experience Decision Package

Assignment: **COU-OP-ALIGN-002** (issued by coVouched Technical Lead, 29 December 2026), owner Coding Agent, stage Founder experience review preparation, expenditure ceiling USD 0, review gate Technical Lead → Programme Controller → Architecture & Decision Controller → Founder. Scope: documentation and non-functional experience design only. **No functional Operator Console implementation, permission expansion, architecture, commercial model, provider or implementation programme is approved by this assignment.**

Observation: 29 December 2026, session clock (UTC observed 13:04 at verification start). Rev 02 references were reverified before branch creation.

## START-01 repository position

| Item | Observed value |
|---|---|
| Primary repository | `Fkenogo/coVouched_prototype` (`https://github.com/Fkenogo/coVouched_prototype.git`) |
| Worktree | `/Volumes/PRODUCTION/Projects/coVouched_prototype/.claude/worktrees/per-001` |
| Worktree branch before work | `docs/cou-op-align-001` |
| Worktree HEAD before work | `6ad2432127e6b19c78c686677983337bd38eef5b` (matches PR #18 head) |
| Remote `main` (refreshed) | `e17df54a6c4813168260e2021875ef6c4b49d908` (matches assignment) |
| PR #17 | OPEN, unmerged, base `main`, head `feat/personal-workspace-alignment` `f563d10a91dfa16a1caaf419bbaec1f4c4f052b8`; matches assignment; accepted functional candidate `09ddcbbc0cbb421d4c359a87df96a48ade85ac07` |
| PR #18 | OPEN, unmerged, base `feat/personal-workspace-alignment`, head `docs/cou-op-align-001` `6ad2432127e6b19c78c686677983337bd38eef5b`; matches assignment |
| Other open prototype PRs | None |
| Historical worktrees | Exist for prior assignments (including local `opr-001` on `feat/operator-console-shell-alignment` without open PR); no overlapping active PR/assignment evidenced; not touched |
| Dirty files | Worktree only untracked `node_modules` symlink; no tracked modifications. Root checkout `main` `c588347` has pre-existing dirty `dev-dist/sw.js`, untracked `.claude/` and `package-lock.json`; not touched |
| New branch created | `docs/cou-op-align-002` from `6ad2432127e6b19c78c686677983337bd38eef5b`; stacked PR target `docs/cou-op-align-001` unless authority requires otherwise |
| Existing PR changes | None to PR #17 or PR #18 bases/functional content/review status |

## Documents read at exact starting head `6ad2432`

- `docs/HOV-01-COU-OP-ALIGN-001.md` (SHA-256 `5e02674637db4a80155819a2add74bae763da779f07b1ef11532ea8ddc34de25`)
- `docs/ASSESSMENT-COU-OP-ALIGN-001.md` (`e5a862037a9c1d1e791fd0cd6eded62d02bd46bd9059270b8afce31079cddb6f`)
- `docs/CAPABILITY-MATRIX-COU-OP-ALIGN-001.md` (`6433261689e61dff985f5dd5bc3a8d62784d1049a3856a278554b2fd01a5f44a`)
- `docs/OPERATOR-EXPERIENCE-COU-OP-ALIGN-001.md` (`5b37bffad08db3c8c8fc0905d6e1b86ec8edaf085b099aab54dcb973c874e77f`)
- `docs/CLOSE-WS-PER-001-OPP.md` (`4def408d7f865f5826e53f73928e67f45b16494111aa666149ef4e07b3257fff`)
- Supporting programme/decision docs: `START-01-COU-OP-ALIGN-001.md`, `DECISIONS-WS-PER-001-OPP.md`, `OPERATOR-BRIEF-WS-PER-001-OPP.md`, closure/HOV opportunity records, README/operator docs.

## PRG-01 authority and accepted behaviour

- Governing programme/authority: COU-OP-ALIGN-002 assignment; published COU-OP-ALIGN-001 assessment package; Founder acceptance/closure of structured opportunity experience (`09ddcbb`, closure record `f563d10`); coVouched product truth `Fkenogo/coVouched` at `b8c3c276d5c7b22a799b59a938bbd40e27402481` (AGENTS/DR-001/Master Program; D04 organisation claim requires authority, D06 public default/private evidence, D07 free core/prices open, D13 evaluation engine); Miledge `miledge@747052dd665000afd25fb24c03933c61fe6edbda` (ECCL-005, MV-GOV-AUTH-012 AC-01–06, MV-IDENTITY-QUAL-002 D-01–D-09 Model B/no central runtime/no provider selection, MOA-001 v0.3 effective/v0.4 draft); Miledge Founder Office Technical Lead Operating Alignment `founder@333c3b019f81223f7c1d10bdd0ca2074525cb14e` (guidance only; no new scope/merge/provider permission). No coVouched repository `AGENTS.md` exists in the prototype repo; local project governance applies.
- Bound accepted behaviour to preserve: accepted structured opportunity experience and customer workspaces remain unchanged; PR #17 closure scope/merge conditions; PR #18 assessment findings are the input, not silently rewritten; no operator access to private Work Passports/records/evidence, confidential applications/client identities, evaluation content/rankings, or restricted personal eligibility attributes; no commercial rates/payments/billing; no shared Miledge service or provider selection.
- Active entrypoints relevant to design (not modified): current operator workspace mode (`OperatorConsoleView.tsx`, 13 tabs/5 groups; 25 permissions/13 areas; 3 fixed operator personas; browser-local synthetic state), `OperatorAccessPanels.tsx`, `OperatorNetworkPanels.tsx`, `OperatorOnboardingPanels.tsx`, `OperatorServicePanels.tsx`, `OperatorEvaluationPanel.tsx`; domain `operator.ts`, `operatorExtended.ts`, `operatorAnalytics.ts`; fixtures include Great Lakes Bank `org-glbank`, Horizon Skills Institute `org-horizon`, Great Lakes Procurement Authority `org-glpa`, Kigali Engineering Advisory `org-kigali-advisory` (current fixture has `isBidderFirm:true`, `isPartnerWorkspace:true`, `workspaceType:'organisation'`), Northfield Talent Partners `org-northfield`, individual `aline`/`peter`.
- Preview/build at assessment time: `http://127.0.0.1:4240`, build asset `dist/assets/index-CEGeZkst.js`, `coVouched-EX-001-v0.4.0`, data revision `ws-per-001-opp-corr-001`, synthetic reference date 2026-12-19. This assignment is documentation/design only; no preview change or new screenshots required.
- Known defect to account for (not fix): Kigali bidder/partner misclassification and partner-suspension enforcement gap recorded in COU-OP-ALIGN-001 assessment; design preserves identity/type vs partner relationship separation; treatment recommended in Phase 1 brief, no code change here.
- Controller reviews: **pending** (Programme Controller and Architecture & Decision Controller not reached/assigned in this session; no identity or approval invented). Recorded in founder walkthrough and HOV.
- Limitations/unknowns: no new controller review received; design package is non-functional concept only; no new tests/screenshots necessary; existing reference repository maturity limits remain as recorded in COU-OP-ALIGN-001; no Founder acceptance of navigation/Phase 1 yet.

**Verdict: PASS WITH EXPLICIT LIMITATIONS.** Authorised documentation/design work may proceed on `docs/cou-op-align-002` from `6ad2432`; functional implementation remains separately authorised only. No merge, deployment, provider selection, infrastructure, procurement or spend.
