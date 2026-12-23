# HOV-01 — EV-001 Buyer Workspace Refinement

Synthetic prototype only. **Not merged, not deployed. Founder acceptance is not claimed. D14 is not approved. Next owner: Technical Lead.**

The previous handover is this file at commit `2497251`.

## START-01 receipt
Observed 2026-12-23, before editing. It is recorded here; it was not shown separately before work began.

| Item | Observed |
| --- | --- |
| Branch and HEAD | `feat/passport-creation-v033`, HEAD = remote = PR #8 head = `24972515501543d3df47383b740dd9f8526b2efd` (matches the expected HEAD) |
| `origin/main` and merge base | `fa8ba041d208e36e70809a8cc43f9eb45fd1fbf8` |
| Reviewed baseline | `934b5f4` is an ancestor; later commits were documentation only |
| Worktrees, stash | one worktree, no stash |
| Protected dirty files (not committed) | `dev-dist/sw.js`, `package-lock.json`, `.claude/` |
| Active routes | `src/main.tsx` -> `src/App.tsx`; buyer screens in `TeamEvaluationWorkspace`, holder answers in `RequestsView` |
| Authority read | coVouched AGENTS.md, MP-001, DR-001 (D14 draft), EV-001, EX-001, MILEDGE-ECCL-005 |
| Not found | the "Technical Lead Operating Alignment" document (not located in the local repositories) |
| coVouched PR #9 | open, draft, head `146266e3` |

## Candidate
- **Starting SHA:** `24972515501543d3df47383b740dd9f8526b2efd`
- **Reviewed code SHA:** `0234c846e43d9048a72d832ef8b21c48661fe9a1`
- **Documentation SHA:** the commit that adds this text (documentation and screenshots only, not reviewed)
- **Preview build:** local, `http://127.0.0.1:4191`, built from the reviewed code, bundle `assets/index-Bvai1dhv.js`

## Delivered
| Scope | Result |
| --- | --- |
| Seeded walkthrough | `DEMO-WALKTHROUGH`, five weighted positions: compliant, gap, pending verification, awaiting access, vacant. Added to existing saved data without a reset |
| Permission | A new holder setting, "Team evaluation permission", off unless set. It covers public records of a publicly listed passport. Publishing alone is not permission |
| Private passports | Request by email; the answer never reveals whether a passport exists; the holder ticks exactly what to share |
| Enforcement | Declined, withdrawn and unpublished states enforced in domain actions; the holder's latest answer applies everywhere |
| Progressive processing | An authorised nomination is evaluated once, automatically. Later changes need an explicit reassessment |
| Matrix | Five summary cards, five filters, incomplete and vacancy explanations, same summary in CSV and report |
| Durations | Ambiguous ranges read as the lowest value and flagged for review |

## Decisions for the Technical Lead and Founder
1. **Standing permission is opt-in.** Real holders would have to turn it on. The fictional Olivier and Esther have it on so the walkthrough works.
2. **One answer per evaluation.** A holder's latest answer covers every position in that evaluation. So declining a request for a second position also ends an earlier grant, and choosing different evidence for it replaces the first selection for both. The Requests screen does not tell the holder this.
3. Non-procurement workspaces still read listed public passports without a request, except after a decline or withdrawal.
4. The mockup's Eligibility and Flags columns were not added; the agreed table layout is kept.
5. A position with several candidates adds no points.
6. **A private refusal can be noticed in one case.** If a private request was sent, the holder later published the passport with permission on, and then declines, the institution sees access disappear, which hints that the address was theirs. Hiding it would mean ignoring the refusal, so the refusal is kept. A grant given by name is not affected.

## Test results
On `0234c84`: `tsc --noEmit` clean, domain tests 231 / 231, `npm run build` OK.

## Browser coverage
One Chromium browser (the Claude desktop preview), driven by script. No console errors where read.

**On `b339f9b`, one commit before the reviewed code:** seeded matrix cards and rows (English).

**On `2363ffb`:** grant of a private request with selected evidence, automatic evaluation, withdrawal, the four narrowing filters (English), and an older saved state gaining the example.

**On earlier builds in this change only:** private request from the buyer screen, standing permission switched off, conflicted chair blocked from export and team changes, French desktop matrix, French matrix at 375 px.

**Not covered in the browser:** French private-request and holder screens, the English mobile layout, the content of CSV and report downloads (domain tests only), two reviewers in conflict at once, screen readers, real devices, Safari, Firefox.

Screenshots in `screenshots/ev-001-buyer/`: 01-04 were taken on earlier builds in this change, 05 on `2363ffb`.

## Independent review
R2 by a separate agent with no edit rights. At `ba29156` it found two blocking consent defects and two lesser ones; all were fixed. It passed `2363ffb`, and after one more disclosure fix passed `b339f9b`, then `0234c84`: **nothing blocks.** It did not run lint, the build or the browser. Automated commit security checks also raised findings, addressed in `ba29156`, `2363ffb`, `b339f9b` and `0234c84`. One finding is left as decision 6.

## Remaining risks
1. A holder's answer on a second position replaces the first for both (see decision 2; low, errs toward privacy).
2. A flagged duration shows a rationale saying the requirement names no specific subject, even when it does (low).
3. Spelled-out numbers such as "thirteen" are not recognised (low).
4. The walkthrough is not added where Olivier's or Esther's passport is inactive and no permission choice is saved; no screen does this today.
5. Saved data is per browser address: `localhost` and `127.0.0.1` keep separate copies.
6. Sole-chair conflict, keyword matching and line-based TOR extraction limits from the previous handover still apply.

## Founder walkthrough
All data is fictional. Open `http://127.0.0.1:4191`. No reset is needed.

1. As **Diane Uwase**, use **Switch workspace** and choose Great Lakes. Select `DEMO-WALKTHROUGH`, open **Evaluation matrix**. Expect 37.5 / 100, 1 of 3 fully compliant, 1 gap, 1 pending, 2 of 5 vacant.
2. Try each filter, open a row to see evidence, export **CSV** and **Report**.
3. As **Mariam Niyonzima**, open **Requests**, tick the record and grant. Back as Diane: the Data Protection position is filled and evaluated.
4. As Mariam, withdraw. Diane sees "Access withdrawn" and the row leaves the totals.
5. To send a new private request: Diane, **Proposed team**, choose Information Design, enter a fictional address.
6. As **Olivier**, turn off **Team evaluation permission** in Requests. Diane sees his row marked for reassessment and no longer counted.
