# HOV-01 — COU-WS-ACA-001-CORR-002 Academic record integrity

28 December 2026. **Implemented, tested and independently reviewed. Not merged, not deployed, not Founder-accepted.** Next owner: coVouched Technical Lead. Extends `HOV-01-WS-ACA-001-CORR-001.md`.

## Receipts

`START-01-WS-ACA-001-CORR-002.md` (START-01 and PRG-01, recorded before source edits): PASS. Baseline 492/492, type check and build clean.

## Revisions

| Point | SHA |
|---|---|
| `main` | `e140550699133a4cb887287ea3b083eb7cb3373c` |
| Starting PR head | `73ad5c350a888bbf979826caf1f89f4c44e8ca97` |
| Receipt | `57d0d4ebcf930b2799633421ae9a0235fe34fcf4` |
| Implementation | `d1be512c069d580fde5eea6f4a50bca37f019478` |
| Review follow-up and reviewed source | `33eb42b88105af7d722a746ff0d971302d438b18` |
| Final PR head | The commit carrying this file; only `docs/` differs from the reviewed source |

## Root cause

`respondToRecord` built or updated the credential from the academic record without its `kind`. Evidence projections then classified it from the title, and the registration pattern matches the French “Licence”.

## Correction

- The credential carries an optional `kind`, set only from an institution's record (`academic.ts`, `types.ts`).
- `authorisedCredentials` marks every recorded type except `professional` as academic, using the flag the guided Passport already used. Only `professional` and untyped entries keep the title reading.
- Data revision bumped, so saved demo state resets. No second classification engine; no backfill of untyped records.

**For the Technical Lead:** that split is an implementation judgement; the reviewer passed it. A real registration typed or imported as `other`, `certificate` or `diploma` is not counted as registration. The self-declared route to a “Licence” registration stays open (K16).

## Acceptance

| | Criterion | Result and evidence |
|---|---|---|
| A | Degree keeps its type | Met: domain test; browser N |
| B | Other types keep theirs | Met: all five, new and confirmed existing entries |
| C | Non-English titles change nothing | Met: domain tests and browser N use “Licence en logistique” |
| D | Cannot satisfy registration through lost type | Met for issued records. Untyped entries: K16 to K18 |
| E | Provenance, identity, status, holder controls | Met: domain test; browser N |
| F | Downstream projections | Met: matcher test; browser N in a team evaluation |
| G | Authority correction | Met: authority tests; browser M |
| H | Other workspaces | Six suites pass |
| I | K9 closed, deferrals recorded | Register section K |

## Tests (source of `33eb42b`, local build `index-BJk3Xyh8.js`, installed Chrome)

Type check clean. Domain tests 497/497. New tests run against `73ad5c3`: 3 of 5 fail (the other 2 assert preserved behaviour).

| Academic | Employer | Buyer | Bidder | Bidder correction | Recruitment | Recruitment correction |
|---|---|---|---|---|---|---|
| 68/68 | 97/97 | 76/76 | 91/91 | 57/57 | 76/76 | 48/48 |

The `other` case was added to the test first and failed on `d1be512`. Journey N run against the old build: 66 passed, 2 failed; the French degree showed “Met (1 of 1)” for a registration requirement. On the fix it shows “Not met (0 of 1)”. Journey N publishes the credential by editing browser storage, because no on-screen control exists for that.

## Independent R2 delta review

The same separate reviewer agent as CORR-001, with no authorship, on `73ad5c3..d1be512`: **PASS, no material finding in the delta.** It ran type check, 497/497 domain tests and probes; it did not run the build or the browser. No GitHub approval exists.

It raised two points outside the delta, recorded as K16 (material) and K17.

**Follow-up.** A commit security review then found that a record typed `other` still took the title reading. Fixed in `33eb42b`; the same reviewer re-checked `d1be512..33eb42b`: **PASS, no material finding** (type check and 497/497; no build or browser). Its second finding, requiring a type at confirmation and on the older issuance command, needs a new input and is **not fixed**: K16, K13. The data revision was not bumped again; only demo data saved under the unmerged `d1be512` build could differ.

## Review comment reconciliation (PR #16)

| Codex finding | Disposition | Thread |
|---|---|---|
| Record kind lost on acceptance | Fixed, `d1be512` (K9) | Replied, resolved |
| Legacy command skips `academic.confirm` | Fixed, `172ca26` | Replied, resolved |
| Guided Passport qualifications missing | Deferred, K6; not fixed | Replied, left open |
| Programme Continue ignores the cohort | Deferred, K10; not fixed | Replied, left open |

Earlier commit security findings were fixed under CORR-001 (`0bffa67`, `9d8c061`, `8ec209d`).

## Preview

`http://localhost:4201` serves build `index-BJk3Xyh8.js` while that local server runs; otherwise `npm run build && npx vite preview`. Use “Reset demo data” first. Walkthrough: as Dr Peter Ssemwogerere issue a degree titled “Licence en logistique” to `kevin.mwangi@example.com`; as Kevin Mwangi accept it.

## Carry-forward and status

Register section K: K9 closed; K6, K10, K15 deferred as instructed; K16 to K19 added. K19 is the intermittent Recruitment correction failure. D31 to D33 remain proposed identifiers. Personal brief: `TRANSITION-PERSONAL-001.md`. Closure: `CLOSE-READINESS-WS-ACA-001.md`, **ready for reconciliation and Founder acceptance, with K16 noted**. `Fkenogo/coVouched` was not modified. **Do not merge or deploy.**
