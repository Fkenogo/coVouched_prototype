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

---

# HOV-01 — COU-WS-BID-001 Bidder prototype acceptance and closure

26 December 2026. Documentation only. Where the record above says the Bidder experience is not accepted, this section supersedes it.

## 1. START-01

[START-01-WS-BID-001-CLOSURE.md](START-01-WS-BID-001-CLOSURE.md), committed before other closure changes. PASS WITH EXPLICIT LIMITATIONS: documentation closure may proceed, merge may not.

## 2. SHAs

| Item | SHA |
|---|---|
| Base `main` | `0cd8181367e643041a3f10fa15c033f3dbc14b69` |
| Buyer implementation included | `47059c886b88f5c36395bed2bcd2f76a10ca90ca` |
| Reviewed source | `b86ffbef3d05bf01d020154d1cbd24a813e57c65` |
| PR head at closure start | `a97433e02106c9055534dcd8d4494ace0d4de8d5` |
| Final head | The documentation commit containing this section; reported in the return and on PR #12 |

## 3. Experience acceptance record

**Source of authority:** the Founder's latest direction, as stated in the closure assignment: the prototype establishes building blocks, interfaces, journeys and relationships; full engine function, accuracy, security and reliability belong to engineering. **Assessment:** the Technical Lead considers the Bidder experience sufficiently aligned for prototype closure.

**Revision:** `b86ffbe`. **Scope:** Overview and four Work Passport tool entry points; independent and linked-buyer assignments; TOR upload and requirements extraction; CV upload and Work Passport extraction; requirements-driven discovery; shortlisting; evaluation matrix; proposed team; reports and submission; saved Work Passports; enquiries and candidate communications; organisation and delegated workspace permissions.

Acceptance concerns experience and building blocks. It is not engine readiness, production readiness or deployment authority, and it extends to no other workspace. The SEZ recognition failure stands against extraction capability and is carried forward. MP-001 gate G3 asks for Founder acceptance of an exact revision; the merge authorisation can confirm `b86ffbe` for that purpose.

## 4. Evidence, re-run at closure

| Check | Result at closure (`a97433e` source, identical to `b86ffbe`) |
|---|---|
| Domain tests | 415/415 |
| Typecheck, production build | clean, succeeds |
| Workspace browser checks | 91/91, no console, page or network errors |
| Correction browser checks | 57/57, no errors |
| Independent R2 | PASS WITH NOTES on `b86ffbe`; [full reports](R2-WS-BID-001-CORR-001.md) |
| Review threads on PR #12 | 5 of 5 resolved |

Browser checks ran against the local preview build of `b86ffbe`. The original 80 Buyer checks were **not** rerun and are not claimed. Closure changes are documentation only, so the source review still applies; no separate documentation review was commissioned.

## 5. Engineering carry-forward

Recorded in the existing register: [HOV-01-EV-001-Team-Evaluation.md](HOV-01-EV-001-Team-Evaluation.md), section D.

## 6. Shared component inventory (read-only)

"Simulated" means a deterministic or browser-local stand-in. Nothing was refactored.

| Capability | Modules and UI | Consumers now | Recruitment reuse | Status |
|---|---|---|---|---|
| Requirements extraction | `teamTor.ts`, `documentIntake.ts`; requirements step in `TeamEvaluationWorkspace` | Buyer, Bidder, Organisation, Recruitment | Already mounted | Simulated (rule-based) |
| Work Passport extraction from CV | `cvIntake.ts`; `CvIntake` in `bidder/SavedPassports.tsx` | Bidder (Personal has its own `CvImportView`) | Candidate onboarding | Simulated; component lives in a Bidder folder |
| Candidate discovery | `bidder/Discovery.tsx` | Bidder | Client job search | Implemented; Recruitment uses its own public-only search |
| Matching | `matching.ts` `searchWorkPassports` | Bidder | Requirements-based matching | Implemented rules; accuracy unproven |
| Evaluation matrix | `teamEvaluation.ts`, `TeamEvaluationWorkspace` | Buyer, Bidder, Organisation, Recruitment | Already mounted | Implemented prototype |
| Evidence presentation | `EvidenceBadge`, `TrustChip`, `PublicSummary`, `EvidenceDetailDrawer`, `CandidateEvidencePanel` | All evaluating workspaces | Already partly used | Implemented; verification simulated |
| Shortlisting | Saved pool in `bidder.ts`; partner shortlist in `transitions.ts` | Bidder; Recruitment (separate) | Two models to reconcile | Implemented, duplicated |
| Communications | Enquiry commands in `transitions.ts`, `bidder.ts`; `RequestsView` | Bidder, Recruitment, Personal | Reuse replies and purposes | Simulated delivery |
| Reporting | `teamReport.ts`, `InstitutionalReportsPanel` | Buyer, Bidder, Organisation, Recruitment | Already mounted | Implemented; local export |
| Organisation management | `OrganisationSettingsView`, `orgSettings.ts` | All institutions | Already mounted | Implemented; no seeded Northfield admin |
| Invitations and permissions | `permissions.ts`, `orgSettings.ts`, `MemberDirectory`, `PermissionPicker` | All institutions | Already mounted | Client-side enforcement only |
| Workspace settings | `OrganisationSettingsView`, `workspaceNav.ts` | All | Already mounted | Implemented |
| Usage and billing | Usage screen in the shared organisation views | All | Already mounted | Interface only; nothing metered |

## 7. Recruitment Agency readiness brief

Existing prototype, **not accepted**. Walked on 26 December 2026 in the preview as Daniel Okello; no console errors. Nothing was changed.

**Navigation:** Overview, Evaluations (client assignments and evaluations; reports and analytics), Organization (profile and members; partnerships), Workspace settings, Usage and billing; tools: Discover talent, Saved profiles, Enquiries, Candidate onboarding, Candidate invitations.

| Area | Exists | Could reuse | Experience gap to review |
|---|---|---|---|
| Talent discovery and saved profiles | Public-only search with filters; one private shortlist, labelled "proposed experience" | Bidder discovery and saved passports | Not driven by a client's requirements; saved list is tied to one fictional assignment |
| Database onboarding | Staged batches, consent gate, duplicates, retention | — | Batch entry is a synthetic wizard |
| CV to Work Passport | Draft review happens in the candidate's claim journey | Bidder CV upload and extraction | No CV file upload for the agency |
| Client requirements and assignments | Shared team evaluation: create, upload TOR, requirements, proposed team, matrix, report | Already shared | Client and job framing is generic "team" wording |
| Requirements-based matching | Not mounted | Bidder "Find matching Work Passports" | Main gap |
| Evaluation and shortlisting | Matrix; separate discovery shortlist | Shared | Two shortlist concepts |
| Enquiries and responses | Purpose-specific enquiries with replies | Bidder participation flow | Not linked to an assignment role |
| Client-facing reports | Reports panel; client-safe shortlist share in the earlier evaluation view | Shared reports | Client sharing is not in the current team flow |
| Organisation and delegation | Profile readable; members for administrators | Shared | No seeded administrator, so delegation cannot be shown |
| Usage and billing | Screen exists, administrators only | Shared | Cannot be shown as Daniel |

Also for review: every screen carries an "Access boundary check (Demo)" workspace switcher, which lists the consulting firm alongside the two agencies.

**Preview:** http://127.0.0.1:4198/#/sign-in (build of `b86ffbe`, restart as in section 9 above).

**Personas:** Daniel Okello (agency coordinator); Grace Mutesi and Kevin Mwangi (candidates answering enquiries); Jeanne Habimana (claims an onboarding invitation).

**Walkthrough:** Reset demo data → sign in as Daniel Okello → Overview → Discover talent, open a passport, save it → Saved profiles, send an enquiry → switch to the recipient and answer under Requests → back to Enquiries → Candidate onboarding, resolve Jeanne's duplicate → Candidate invitations → Evaluations, open `NTP-CLT-2026-05` and step through requirements to report → Organization → switch the demo boundary to Rift Valley to see isolation.

## 8. Programme position

| Workspace | Position |
|---|---|
| Buyer/Procurement | Founder-accepted and merged (PR #11) |
| Bidder/Consulting Firm | Experience accepted for prototype closure; merge pending |
| Recruitment Agency | Next: experience review with the Founder; not authorised for changes |
| Organisation/Employer, Academic, Personal, Platform Operator, Public | Open, unchanged |

The overall prototype and Evaluation Engine remain open.

## 9. PR and merge status

PR #12 is open, mergeable and clean against `main`, with no status checks configured and no GitHub approval. **Not merged.** Explicit Founder merge authorisation has not been given.

**Founder action required:** state that you authorise merging PR #12 (`feat/bidder-workspace-alignment`, reviewed source `b86ffbe`) into `main`.

## 10. Risks and decisions

- Extraction failed on a real document in the Founder walkthrough; do not present the prototype's extraction as capability.
- Buyer regression coverage is partial.
- Invented country default and namesake confirmation must not reach production.
- Open: standalone formal submission permission, CV retention, privacy notification, account merging, default `reports.view` on invitations, and the unresolved policy table in the register.

## 11. Confirmation

No feature, source, engine, configuration, CI, infrastructure or deployment change. No force-push, no Recruitment Agency change, no merge. Other worktrees were left untouched. Commands run were tests, typecheck, build and local browser checks.

## 12. Next owner

coVouched Technical Lead: Recruitment Agency experience review with the Founder. Founder: merge authorisation above. No next implementation assignment has been started.
