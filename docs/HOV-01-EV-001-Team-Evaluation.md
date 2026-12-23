# HOV-01 — EV-001 / EX-001 Institutional Team Evaluation, final refinement

Synthetic prototype only. **Not merged, not deployed. Founder acceptance is not claimed. Next owner: Technical Lead** (review, then the Founder walkthrough).

The previous handover (team evaluation journey, reviewed code `a72dd80f`) is this file at commit `f4af870`.

## START-01 receipt
Observed 2026-12-23, before editing.

| Item | Observed |
| --- | --- |
| Branch and HEAD | `feat/passport-creation-v033`, HEAD = remote = PR #8 head = `f4af870507270f5b96ef40b6acd00ba35698976a` (matches the expected start) |
| `origin/main` and merge base | `fa8ba041d208e36e70809a8cc43f9eb45fd1fbf8` |
| Ancestry | `a72dd80` is an ancestor; `a72dd80..f4af870` changes documentation only |
| Worktrees | one |
| Dirty files (left alone, not committed) | `dev-dist/sw.js`, `package-lock.json`, `.claude/` |
| Active entry points | `src/main.tsx` → `src/App.tsx` |
| Authority | coVouched AGENTS.md, MP-001, DR-001 (with D14), EV-001, EX-001 §26 |
| Preview at start | nothing serving on 4191 |

**D14 approval status:** recorded in draft coVouched PR https://github.com/Fkenogo/coVouched/pull/9 (head `146266e3`), still open, draft and unmerged. It awaits Founder review of that exact revision. Nothing here changes that.

## Candidate
- **Starting SHA:** `f4af870507270f5b96ef40b6acd00ba35698976a`
- **Reviewed code SHA:** `934b5f496bef16b62d02879d7a531d0fac594501`
- **Documentation SHA:** the commit that adds this file (documentation and screenshots only)
- **Preview:** http://127.0.0.1:4191 (local, implementer's machine), built from the reviewed code, bundle `assets/index-CdNNjWNO.js`

## Delivered
| Scope | Result |
| --- | --- |
| References | Permanent `EV-YYYY-NNNN` generated on creation; name required; optional institution reference; existing references kept and not overwritable |
| Experience | Entered and shown in years and months; stored in months; ranges read as their minimum; unreadable durations go to review |
| Demo passports | Fictional Olivier Ndikumana and Esther Uwimana, with confirmed, self-declared, year-only and private evidence; used only through request, grant and withdrawal; added to saved browser data without resetting it |
| Standard matrix | One table across roles; blanks for missing numbers; vacant rows; evidence opened from the row; CSV and report match, with the screen's caveats |
| Settings | Reviewer and conflict explanation, approved rules and version, recusal and reassignment |
| Conflicts | A declared conflict or recusal blocks changes, approvals and exports in domain actions and screens. **Nobody appoints their own successor**: a non-conflicted owner, chair or approver does |
| Degrees | Job titles, licences and proficiency wording no longer count; unclear level wording goes to review |
| Navigation | The earlier full-bid toggle is gone for team accounts; screens and data are kept |

## PR #8 review threads
| Thread | Disposition |
| --- | --- |
| Apply skills visibility to institutional discovery (`passportPublic.ts`) | Already fixed: institutional summaries are built from the public projection (`publicPerson`). Regression test added that institutional search never matches a hidden skill |
| Preserve access to creation data after activation (`App.tsx`) | Already fixed: My Passport keeps the management panel (visibility, profile, education with private evidence) after activation. Checked in the browser with a newly published fictional passport |

## Test results
On `934b5f49`:

| Check | Result |
| --- | --- |
| `npm run lint` (`tsc --noEmit`) | clean |
| `npx tsx --test src/domain/__tests__/*.test.ts` | 205 / 205 |
| `npm run build` | OK |

## Browser coverage
One Chromium browser (the Claude desktop preview), driven mostly by script. No console errors where read.

**On the reviewed code `934b5f49`:** real DOCX upload and extraction; request and grant; 9 years 8 months against 10 years (partly met); two candidates with one role vacant (weighted TOR); decision with a reason; CSV and report content; withdrawal; conflicted chair denied export, requirements and team changes; approver appoints a replacement; French matrix on desktop and 375 px.

**On earlier commits in this change only:**

| Journey | Commit |
| --- | --- |
| Manual entry of a 10-year requirement | `81da4c1` |
| French weighted scoring and evidence view; owner manages a published qualification | `b75e74d` |
| Settings screen (screenshot 04) | `eecc44d` |

**Domain tests only, not shown in the browser:** misleading job titles against a degree; private records; changed (edited) shared records; year-only dates; English mobile was not separately checked. No screen-reader, real-device, Safari or Firefox testing.

Screenshots: `screenshots/ev-001-refinement/`.

## Independent review
R2 by a separate agent with no edit rights: full review of `f4af870..b75e74d`, then each fix commit up to `934b5f4`. Verdict at `934b5f4`: **nothing blocks.** It did not test the browser UI. An automated commit security scan also found two reassignment bypasses, fixed in `f98fa6c`.

## Limitations
1. **Sole chair:** if the only owner or chair declares a conflict or recuses before naming another chair or approver, that evaluation cannot continue. Settings warns about this. The demo institution has three members, so replacements run out quickly.
2. A recused reviewer no longer sees the evaluation.
3. A recusal made with the older reassignment code and then handed over cannot be told apart from an ordinary replacement.
4. "Between 3 and 5 years", "3 or 5 years" and "3/5 years" read as 5 (stricter than intended). "2 to 3 years in Africa and 10 years overall" reads as 2; correct these in the draft.
5. A few contrived titles still read as Master's level, for example "Master of Arts and Crafts guild". "Licence d'économie" and "Licence professionnelle" have no degree level and are classed as registration.
6. The Evidence count shows 0 for a not-met result even where records fall short of the threshold; after a reviewer overrides to met it counts every listed reference.
7. Seeded passports (other than one created through onboarding) have no screen for editing qualifications.
8. After a page reload an institutional persona can open in the Personal workspace; use **Switch workspace**.
9. Extraction is line-based and matching is by keyword. TOR text stays in its source language.
10. A record added after access was granted is not visible until shared again.

## Founder walkthrough
All data is fictional. Open the preview and choose **Reset demo data**.

1. As **Diane Uwase**, open the procurement workspace. Enter a name only, load the sample TOR **with weights**, create and extract, approve.
2. In **Settings**, add yourself as chair, then Solange as approver (do this before any conflict).
3. In **Proposed team**, open the demo passports panel, request access for Olivier and Esther.
4. Switch to each, grant in **Requests**, switch back, add each to a role and evaluate. Leave the third role vacant.
5. In the matrix, open a row, view evidence, record a decision with a reason, export CSV and report.
6. To see years: change the Communications Lead minimum to 10 years (amend requirements), then reassess Olivier (9 years 8 months).
7. As Olivier, withdraw sharing; see access shown as withdrawn.
8. In **Settings**, declare a conflict as Diane; changes and exports are blocked. As Solange, reassign Diane's seat.
