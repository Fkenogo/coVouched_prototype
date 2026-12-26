# Independent R2 reports — COU-WS-BID-001-CORR-001

Verbatim reports from the separate read-only reviewer, preserved at closure.

**R2 review of COU-WS-BID-001-CORR-001**

**Verdict: CHANGES REQUIRED**, for SHA `6c386cf93fae10833d517d8db762126f69a693b1`. HEAD matched it and the tree was clean. I changed nothing in the repository.

**What I ran:** `npx tsc --noEmit` was clean and the domain tests passed 409 of 409. I also ran probe scripts from the scratchpad. I did not run the browser scripts (no preview allowed), so `docs/WS-BID-001-CORR-001-browser.txt` (57/57) is unverified by me.

No blockers. I found no widened sharing, no new authority, no private CV draft leak and no second scoring model.

## Should-fix

**1. A submitted nominee can be relabelled as never confirmed.** `src/views/BidderWorkspaceView.tsx:363-367` and `src/views/bidder/AssignmentView.tsx:426`. Domain sequence reproduced; the label follows from the code.
- Confirm Olivier, prepare and submit. Then use `recordResponse(..., 'unavailable')`, which is still allowed at stage `submitted`.
- `teamPlan` now has no confirmed member, while the exercise nominee remains `selected`.
- The submitted record then reads "Earlier nomination: not evaluated and confirmed through team preparation". That is false about a historical submission.
- Suggested fix: after submission, don't derive standing from the current plan.

**2. Users without assessment access see every nominee as unconfirmed.** Same lines. Code reading only.
- `teamPlan` returns `[]` without `canSeeAssessments`, so `confirmedNominees` is `[]`. That is not `undefined`.
- A member with `bid.prepare` but none of the assessment or report permissions can open the Reports tab. There, properly confirmed and staged nominees are all labelled "Earlier nomination: not evaluated…".

**3. An earlier nomination can be shown as confirmed.** Same lines. Code reading only.
- The match is `confirmedNominees.includes(nom.displayName)`, ignoring role, personId and passport flag.
- A legacy nomination of the same person for another role shows "Confirmed through team preparation". So does a namesake, or a stale same-role entry claiming a Work Passport that the buyer would no longer receive.
- This runs against "legacy nominees distinguished, never silently confirmed".
- A confirmed member who has since become ineligible is also labelled confirmed, although `submissionBlock` refuses them.
- Suggested fix: compare role plus the expected nominee (`isMemberOf` with `nomineeFor`), using `submittable`.

**4. A failed "Continue team preparation" is now silent.** `src/views/bidder/BidderHub.tsx:221`. Code reading only.
- `!res.error && run(res)` never passes the error to `run`, so nothing is shown.
- Example: a member with `assignments.manage` but not `bid.prepare` clicks the button and lands on the old bid record, with its free nominee form, with no explanation. The old button showed the error.

## Notes

**5. The example loader fails after the normal walkthrough.** `src/domain/consultingExample.ts:172-173`. Reproduced.
- If the firm already uploaded the sample civil CV, loading returns `draft_already_exists`.
- It is atomic (original state returned) and the message is understandable, but the button stays and can never succeed while that draft exists.

**6. The loader's permission precheck and description are incomplete.** `consultingExample.ts:143` and `BidderHub.tsx:135-139`. Code reading.
- `clarification.request` is missing from the precheck although the loader sends a request and records replies. It fails late, still atomically.
- The on-screen text does not say that it records reviewer decisions and a participation confirmation under the signed-in person's name.
- Failures are collected but later steps still dereference earlier results (`.assignmentId`, `.at(-1)!`, `.roles`). An early command failure would throw instead of returning an error.

**7. "Create a new assignment" sticks.** `BidderHub.tsx:333-339, 353`. Code reading.
- `onPage` does not bump `visit`, so `start.create` survives.
- Start from the Overview tool, create the assignment, press Back: the list reopens on the new-assignment form.

**8. The requirements version can mislead on linked assignments.** `Discovery.tsx:633`. Code reading.
- `expertRubric` resets the firm copy to version 1, so the panel says "Version 1" whatever the buyer's version is (`meta.linkedRubricVersion`).

**9. The country-of-assignment filter drops a claimed person.** `matching.ts`, `workCountry` line. Code reading.
- `drafts` includes claimed drafts, so someone this firm once drafted is always excluded, even after claiming. The on-screen note mentions only CV drafts.

**10. The preparation message counts a re-worded nominee twice.** `bidder.ts:888-905`. Code reading.
- The same person re-staged because evidence changed reads as "1 added… 1 earlier nominee removed".

**11. Buyer screens still say "alternative evidence".** `EvidenceDetailDrawer.tsx:126`. Code reading.
- For a nominee with no passport and no documents, the heading reads "Non-passport nominee (alternative evidence)", directly above the new scope note "No Work Passport evidence included". `ProcurementWorkspaceView.tsx` shows "Alt".

**12. The new consulting TOR also appears on the Buyer screen.** It is added to the shared `TEAM_SAMPLE_TORS`. Harmless, but a Buyer-visible change.

## Test strength (`scripts/verify-bidder-corr.mjs`)

- **"CORR-J buyer sees no private material"** only reads the buyer's landing page. The journey never prepares or submits, and never opens a submission, so it proves nothing about buyer wording or the snapshot. The domain CORR-J tests do cover the snapshot and are meaningful.
- **Position and duration filter checks** (CORR-G) pass on an empty result list (`every`, `!includes`).
- **CORR-K** checks entry panels for three tools only, not Match or the destinations.
- **"Buyer matrix renders"** only checks that the text is longer than 300 characters.
- **Untested:** nominee standing is checked only for the untouched legacy entry, which is why findings 1-3 pass.

## Otherwise as assigned

- Matching reuses `searchWorkPassports` and the approved role criteria, and runs only on explicit request. Secondary filters only narrow results, and nothing is auto-shortlisted.
- `buyerEvidenceCount` is built from the same snapshot builder as submission, scoped to the buyer assignment. Firm-only shares and unclaimed drafts yield no passport claim.

---

**R2 re-review of COU-WS-BID-001-CORR-001**

**Verdict: CHANGES REQUIRED**, for SHA `9cd002f5107315b74044fadc04b8b33f43648af6`. HEAD matched it and the tree was clean. I changed nothing in the repository and ran no servers.

`npx tsc --noEmit` was clean and the domain tests passed 414 of 414. The one-line browser log change and the browser script are unverified, since I did not run them.

## New should-fix (introduced by the fix for finding 10)

**N1. The preparation message can report a negative number of additions.** `src/domain/bidder.ts:928-930`, shown by `src/views/bidder/AssignmentView.tsx` `preparedMessage`. Reproduced by probe.
- `updated` counts stale nominees, not re-added members. Two stale entries with the same name and role count as 2 updates against 1 addition.
- **Case A:** the old form added Olivier twice to a role before preparation. The result is `{ added: -1, removed: 1, updated: 2 }`.
- **Case B:** the draft holds the correct staged Olivier plus one stale same-name entry. The result is `{ added: -1, removed: 0, updated: 1 }`. What actually happened is that one entry was removed and nothing was added or updated.
- The screen would say "-1 confirmed team member(s) added to the submission draft". This breaks the requirement that feedback describe what happened. The old form does not dedupe, so both states are reachable.
- **Fix:** count `updated` over the members actually re-added in the loop (those with a stale entry of the same role and person), at most one each. Then `removed = stale.size - updated`. Add both cases as tests.

## Verification of the earlier findings

| # | Result |
|---|---|
| 1 Submitted record relabelled | **Fixed.** A submitted exercise reads "As submitted". |
| 2 No assessment access | **Fixed.** No standing is claimed. |
| 3 Name-only match | **Fixed** for role, personId, passport flag and ineligibility. See N2 and N3. |
| 4 Silent failure | **Fixed.** The error now reaches the alert. |
| 5 Loader after own upload | **Fixed.** Reproduced as succeeding. |
| 6 Precheck, description, guards | **Fixed**, apart from one unguarded step (N4). |
| 7 Form sticking after create | **Fixed** for the reported path. See N5. |
| 8 Linked version number | **Fixed** in the Discovery panel. See N6. |
| 9 Claimed person dropped | **Fixed.** See N7. |
| 10 Double count | Fixed for the single case, but introduces N1. |
| 11 "Alternative evidence" heading | **Fixed** in the drawer. `ProcurementWorkspaceView` still shows "Alt". |
| Position and duration assertions | **Fixed.** They can no longer pass on an empty list. |

## Notes (none blocks on its own)

- **N2. Stale staged entry wording** (reproduced). If a confirmed member is staged and the buyer can then no longer read their evidence, the entry reads "Earlier nomination: not evaluated and confirmed through team preparation". They were both; only the draft wording is out of date. Submission is still correctly blocked. A label such as "Out of date: bring the confirmed team in again" would be accurate.
- **N3. Namesake without a passport** (code reading). When the confirmed member is named without a Work Passport, a hand-typed entry with the same name and role is indistinguishable and reads "Confirmed".
- **N4. Unguarded evaluation step** (code reading). In `consultingExample.ts`, a failed evaluation followed by `teamEvaluations!.at(-1)!` would still throw. The permission precheck makes this unlikely.
- **N5. New-assignment form** (code reading). If someone opens the form from the Overview tool, does not create anything, then opens an assignment and presses Back, the form reopens.
- **N6. Two version numbers** (code reading). Discovery now shows the buyer's version number. I did not check what the Requirements tab shows for the firm copy, which is version 1 internally.
- **N7. Country of assignment for claimed CVs** (code reading). Records from a claimed CV carry the CV's country of residence, or "Burundi" if none, as the country of assignment. The filter now matches on that. The data issue predates this change, and the on-screen note does not mention it.

Finding 12 and the remaining test-strength gaps stand as the limitations you recorded.

---

**R2 re-review of COU-WS-BID-001-CORR-001**

**Verdict: PASS WITH NOTES**, for SHA `b86ffbef3d05bf01d020154d1cbd24a813e57c65`.

HEAD matched and the tree was clean. `npx tsc --noEmit` was clean and the domain tests passed 415 of 415. I changed nothing in the repository and ran no servers.

## Fixes verified

- **N1: fixed.** I reran both reproductions:
  - Two duplicate entries now give `{ added: 0, removed: 2, updated: 1 }`. That is correct with the seeded non-confirmed nominee also removed.
  - The correct entry plus a stale one gives `{ added: 0, removed: 1, updated: 0 }`.
  - The count can no longer go negative: `updated` is at most one per re-added role, and each is backed by at least one stale entry. Both cases are now tested.
- **N2: fixed.** The new label, "Does not match the confirmed team: an earlier nomination, or out of date", is true for both kinds of entry, in English and French.
- **N4: fixed.** A failed evaluation now stops the loader before the unguarded dereference, and the original state is returned.

I found no new problems in this diff.

## Notes

- **Browser evidence:** the CORR-I assertion in `scripts/verify-bidder-corr.mjs` was updated to the new label. I did not run it, and `docs/WS-BID-001-CORR-001-browser.txt` did not change in this diff. Rerun the script at this SHA before citing the browser log as evidence for it.
- **Recorded limitations, unchanged:**
  - N3: a hand-typed namesake without a passport can read "Confirmed".
  - N5: the new-assignment form can reopen if it was abandoned before anything was created.
  - N6: the Discovery panel and the firm copy can carry different version numbers.
  - N7: the country of assignment on claimed CV records is really the country of residence, or "Burundi" by default.
  - Finding 12 and the remaining test-strength gaps also stand.
  - `ProcurementWorkspaceView` still shows "Alt" for a nominee without a passport.
