# HOV-01 — COU-WS-BID-001-CORR-001

Bidder Workspace engine accessibility and workflow alignment. Stage 4 experience prototype. Synthetic data only. Date: 2026-12-26.

**State:** implemented, tested, independently reviewed (R2: PASS WITH NOTES), pushed to PR #12. **Not merged, not deployed, not accepted.** Next owner: Technical Lead, then Founder experience acceptance.

## 1. Start receipt and SHAs

| Item | Value |
|---|---|
| START-01 | `docs/START-01-WS-BID-001-CORR-001.md`, committed before source changes. PASS WITH EXPLICIT LIMITATIONS. The earlier late first START-01 stays a recorded exception. |
| Starting SHA | `c657912dc6b6d3ce60214297fb013aa912529e17` |
| Main at start | `0cd8181367e643041a3f10fa15c033f3dbc14b69` |
| Branch / PR | `feat/bidder-workspace-alignment`, PR #12 |
| Worktree | `.claude/worktrees/ws-bid-001` |
| Reviewed source SHA | `b86ffbef3d05bf01d020154d1cbd24a813e57c65` |
| Final pushed head | The documentation commit(s) on top of the reviewed SHA; see section 10. |

## 2. Capability inventory at the start

| Capability | Existing | What was missing |
|---|---|---|
| Requirements extraction | Deterministic TOR reader inside an assignment | No direct entry; no consulting example |
| CV to Work Passport draft | Heading-based CV reader under Saved, "From CVs" | No direct entry; not reachable from discovery |
| Matching | `searchWorkPassports`, live results | No explicit start, requirements summary or version; no record filters |
| Evaluation | Shared team-evaluation engine | No direct entry; contextual entry only with two or more candidates |

## 3. Delivered

- **Overview:** four Work Passport tools, each opening an existing screen after the same permission checks. "Continue team preparation" shows roles, shortlisted count and readiness. Existing figures and deadlines are kept.
- **One assignment action:** "Open assignment" or "Continue team preparation". Inside team preparation the old nominee form is hidden; nominees on the bid record are labelled.
- **Discovery:** role selector, requirements summary and version, "Find matching Work Passports", nothing searched until asked, CV upload in place, filters for position, sector, organisation and country of assignment.
- **Requirements:** "Find matching candidates" closes the step for the bidder.
- **Buyer wording:** a Work Passport is referred to only when the buyer would actually receive evidence from it.
- **Preparation message:** states what was added, removed or updated.
- **Synthetic data:** infrastructure consulting TOR (four roles), four CVs, and a "Load the synthetic example" button that uses the ordinary commands under the signed-in person's name.

## 4. Structured matching field coverage

All matching reads only evidence the firm may see. Requirements are checked by the same function as formal evaluation. There is no score or stored rating.

| Field | Source | Operation | Limitation |
|---|---|---|---|
| Expertise / skills | Passport skills, record skills | Text filter | No controlled vocabulary |
| Qualification, field of study | Credentials and documents | Requirement check with degree level and keywords | Field of study is read from the title |
| Registration | Credentials | Requirement check | CV entries are self-declared |
| Position held | Work record role title | Text filter | Wording as written |
| Relevant experience duration | Record dates | Requirement check, overlaps counted once; minimum-years filter | Undated records are not counted; the years filter counts all dated experience |
| Project / assignment experience | Record descriptions, contribution roles | Requirement check by keywords | Keyword relevance, not semantic |
| Sector | Work record sector | Text filter | CV drafts state none |
| Organisation | Work record organisation | Text filter | None |
| Country of assignment | Work record country | Filter; unclaimed CV drafts excluded | After a claim, CV-derived records carry the CV's country of residence, or "Burundi" if it had none. This is not a stated country of assignment (R2 note N7) |
| Country of residence | Person | Filter | None |
| Languages | Passport or reviewed CV languages | Filter | No language requirement is read from a TOR; no proficiency |
| Verification status | Snapshot verification source | Shown per item; "confirmed evidence" filter | No verification service |
| Availability | Person | "Known to be available" filter | Unknown for CV drafts |

No schema was added for unsupported fields.

## 5. Engine reuse

Extraction (`teamTor`), CV reading (`cvIntake`), matching (`matching`) and evaluation (`teamEvaluation`) are the existing engines. Additions: record filters, `nomineeStandings`, `buyerEvidenceCount` (built on the existing snapshot builder) and the example loader. No second scoring model, no permission-policy change, no new dependency. All extraction is deterministic simulation, not AI.

## 6. Verification

Run at the reviewed source `b86ffbe`:

| Check | Result |
|---|---|
| `npx tsx --test src/domain/__tests__/*.test.ts` | 415 pass, 0 fail |
| `npx tsc --noEmit` | clean |
| `npm run build` | succeeds |
| `scripts/verify-bidder.mjs` (A–O and shared consumers) | 91 pass, 0 fail, 0 console/page/network errors (`WS-BID-001-browser-verification.txt`) |
| `scripts/verify-bidder-corr.mjs` (CORR-A–L, example, mobile FR, Buyer) | 57 pass, 0 fail, 0 errors (`WS-BID-001-CORR-001-browser.txt`); also 57/57 against the preview build |

### CORR-A to L

| Item | Evidence | Gap |
|---|---|---|
| A direct access | Browser | — |
| B extraction | Browser: upload, correct, approve | — |
| C requirements-driven discovery | Browser | — |
| D different roles | Browser and domain | — |
| E structured matching | Browser and domain | — |
| F CV into matching | Browser; isolation in domain tests | — |
| G secondary filters | Browser | — |
| H shortlist, matrix, assessment, preference | Browser | — |
| I unified assignment, history | Browser and domain | — |
| J Buyer wording | Domain: public, buyer-shared, firm-only, CV draft, nothing readable, withdrawn | The browser step only checks the buyer landing page; it opens no submission |
| K permissions and lifecycle | Browser and domain | Browser checks three of the four tool panels for a search-only member |
| L full demonstration | Browser journeys B to L | — |

### Buyer regression

The original Buyer CORR-001 browser script was never committed and was not found. **Its 80 checks were not rerun.** A reconstructed journey (create, extract, approve, proposed team, matrix, report) and the existing M and S journeys pass. The matrix assertion in the reconstruction is shallow.

## 7. Review notes and threads

- Buyer wording for firm-only shares: fixed.
- Success message after removals only: fixed.
- Hand-added nominee without a passport flag being replaced without its note: unchanged; the form is now hidden inside team preparation.
- Claimed languages not editable one by one: unchanged; does not affect this journey.
- PR #12: five review threads verified against source and tests `PR12-1` to `PR12-5`, replied to and resolved.

## 8. Independent R2

Separate reviewer, read-only. It did not run the browser scripts.

| SHA | Verdict |
|---|---|
| `6c386cf` | CHANGES REQUIRED (4 should-fix) |
| `9cd002f` | CHANGES REQUIRED (1 new defect from a fix) |
| `b86ffbe` | **PASS WITH NOTES** |

Open notes, none blocking:
- A hand-typed namesake without a passport can read "Confirmed".
- The new-assignment form can reopen if opened from the Overview tool and abandoned.
- Discovery shows the buyer's requirements version; the firm copy is version 1 internally.
- Country of assignment on claimed CV records (section 4).
- The consulting TOR sample also appears on the Buyer's sample list.
- The procurement list still shows "Alt" for a nominee without a passport.

## 9. Founder preview

| Item | Value |
|---|---|
| URL | http://127.0.0.1:4198/#/sign-in |
| Source SHA | `b86ffbef3d05bf01d020154d1cbd24a813e57c65` |
| Build identifier | sha256 of `index.html`: `9f8b48823fa3be4c7f87bda7801c710014f8f1b89c4b794a26c7595ac24af642` |
| Worktree | `.claude/worktrees/ws-bid-001-preview` (detached) |
| Persona | "Eric Mugisha" (bid manager, Kigali Engineering Advisory) |
| TOR and CVs to upload | `docs/fixtures/ws-bid-001-corr-001/`; the same content is behind the in-app sample buttons |

Restart, from the preview worktree:

```bash
npx vite preview --host 127.0.0.1 --port 4198 --strictPort --bypass-lock
```

`--bypass-lock` is needed because other local previews of this project are running.

### Walkthrough

If the browser has earlier data, use **Reset demo data** first.

1. **Overview:** open each of the four tools and read its three steps.
2. **Extract team requirements** → Create a new assignment → upload `TOR_consulting_infrastructure.txt` → correct a role → Approve.
3. **Candidate discovery:** choose Civil Infrastructure Engineer → Find matching Work Passports.
4. **Candidate missing? Upload CVs:** upload the four CVs and save each draft. Compare Civil (strong and unmet) with Environmental (missing evidence).
5. **Add to shortlist** → Shortlist → Evaluate → Open evaluation matrix → record a decision.
6. **Proposed team:** Approach → Simulate: interested → Confirm.
7. **Reports and submission:** prepare a team summary.

For a ready-made completed evaluation, reset and choose **Load the synthetic example** on Overview.

## 10. Source equivalence after review

Commits after `b86ffbe` change only `docs/`. Check with:

```bash
git diff --stat b86ffbef3d05bf01d020154d1cbd24a813e57c65 origin/feat/bidder-workspace-alignment -- . ':!docs'
```

Empty output means the reviewed source is the pushed source.

## 11. Genuine decisions still open

Not decided or built here: a standalone formal submission permission, CV retention policy, privacy notification, account merging, and organisation directories in other workspaces. Also: whether CV-derived records should carry no country when the CV states none (the fix would change the record schema's handling of an empty country).

## 12. Confirmation

No merge, deployment, force-push, CI or Auto-fix configuration, paid service, production authentication or database, replacement engine, or work in other workspaces.
