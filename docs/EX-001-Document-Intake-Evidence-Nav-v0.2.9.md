# coVouched EX-001 — Document Intake & Evidence Navigation (HOV-01 Handover)

**Branch:** `feat/evaluation-doc-intake-nav-v029`  
**Base `main` SHA:** `0af70b6bd9969da9a8b86249a39d54c5b54e2d28` (merged PR #3)  
**Product reference:** `coVouched-EV-001-Work-Passport-Evaluation-Engine.md` & `coVouched-EX-001-Prototype-Brief.md` §26 (`coVouched` `origin/main` `b8c3c27`).

> [!IMPORTANT]
> Synthetic demonstration prototype only. All document parsing runs **100% locally in the browser** (`localStorage` persistence capped at 2 MB per file / 120,000 chars extracted text). No documents are uploaded to external servers or external AI services.

## What Changed

### 1. Local Document Intake & Extraction ([src/domain/documentIntake.ts](../src/domain/documentIntake.ts), [src/domain/evaluationTypes.ts](../src/domain/evaluationTypes.ts))
- **Supported formats:**
  - `TXT` / `MD`: UTF-8 local text decoding with page/section splitting.
  - `CSV`: RFC-4180 structured evaluation schedule parser (exact header matching prioritising `weight_percent` over `role_weight`).
  - `DOCX`: Zero-dependency pure-JS ZIP local file header reader + `DecompressionStream('deflate-raw')` (plus STORE method 0 fallback) extracting `word/document.xml` paragraphs.
  - `PDF`: Zero-dependency local text-stream extractor (`Tj` / `TJ`, including nested parentheses and `FlateDecode` via `DecompressionStream('deflate')`). Image-only, encrypted or scanned PDFs are clearly marked `scanned_or_unreadable` with a direct manual text entry path.
  - `XLSX` / `XLS` and other unsupported formats: Clearly rejected as `unsupported` with honest guidance to export as CSV or enter manually.
- **Categories, versioning & validation:** TOR, Procurement Instructions, Evaluation Schedule, Amendment, Other. Re-uploading the same category+name increments `version`. Uploads during non-draft procurement stages flag `isPublishedChange: true` and append an audit entry to `statusHistory`. Empty (0-byte), oversized (>2 MB), and failed extractions produce clear EN/FR states.
- **Manual entry fallback:** `addManualDocumentText()` lets buyers paste excerpts from scanned or unsupported documents.

### 2. Editable Evaluation Instrument Generator ([src/domain/documentIntake.ts](../src/domain/documentIntake.ts), [src/views/DocumentIntakePanel.tsx](../src/views/DocumentIntakePanel.tsx))
- Deterministic rule-based parser generating `GeneratedInstrumentDraft` from uploaded documents (while preserving the existing sample TOR workflow).
- Extracts roles/position weights, mandatory qualifications/registrations, general/specific experience, durations (`years` converted to `months`), scored criteria/weights/max points, firm/proposal components, required evidence, source document/section/page/quote citations, and technical/financial stage mentions.
- **Never fabricates missing data:** Missing role weights, criterion weights, max points, thresholds, evidence rules, or ambiguous mandatory/scored flags are set to `null` and flagged via `ambiguityFlags`.
- **Human review UI:** Edit, accept, reject, add, or remove proposed requirements with live `validateInstrumentDraft()` feedback (pending items, missing weights/thresholds, role criteria not summing to 100%, financial stage checks).
- **Rubric lock preservation:** Applying a validated instrument on a draft assignment updates the draft rubric; applying on an assignment with a locked/approved rubric creates a **new versioned amendment draft** and preserves prior approved rubrics and assessments.

### 3. Interactive Evidence & Source Navigation ([src/views/EvidenceDetailDrawer.tsx](../src/views/EvidenceDetailDrawer.tsx), [src/views/ProcurementWorkspaceView.tsx](../src/views/ProcurementWorkspaceView.tsx))
- Slide-over accessible drawer (`Escape` to close, clear Back/Close button, mobile full-width) linked directly from:
  - **Candidate names** → authorised submission snapshot details (+ separate **Live public passport** tab ONLY when the passport is active & public, with clear warning that scoring uses the snapshot).
  - **Experience / qualification / registration criteria** → captured snapshot work records, submitted documents, and credential validity.
  - **TOR citations** → attached source document preview with section, page, and quote (honest missing-document state when full text is unavailable).
  - **Submission references** → exact submission version, deadline status, snapshot item count, completeness checks, and sealed financial envelope protection.
  - **Clarification references** → exact request, rule notice, response, and timestamps.
  - **Report references** → exact report version, rubric version, status, and authorised read-only preview (draft export stays blocked).
- When unauthorised or missing, the drawer explains the state without simulating access or exposing private passport fields, competing bids, bidder notes, or panel deliberations.

### 4. Labels & Seed Data
- Extended [src/views/evaluationLabels.ts](../src/views/evaluationLabels.ts) with EN/FR labels for document categories, extraction statuses, ambiguity flags, and requirement review statuses.
- Seeded a synthetic sample source document (`Synthetic_TOR_GLPA-2026-014_EN.pdf`) on `GLPA-2026-014` in [src/domain/evaluationFixtures.ts](../src/domain/evaluationFixtures.ts).

## Verification
- **Domain tests:** `npx tsx --test src/domain/__tests__/*.test.ts` → **67 tests, 67 pass, 0 fail** (including 13 suites in [src/domain/__tests__/documentIntake.test.ts](../src/domain/__tests__/documentIntake.test.ts)).
- **Typecheck:** `npm run lint` (`tsc --noEmit`) → **pass (0 errors)**.
- **Production build:** `npm run build` → **pass** (`precache 23 entries (2170.43 KiB)`, `dist/sw.js`, `dist/workbox-35e397ac.js`).
- **Playwright verification (Headless Chrome against `http://127.0.0.1:3001/`):**
  - Desktop `1280×900`: `scrollWidth: 1280`, `overflow: false`, candidate drawer + live passport tab verified, TOR citation drawer verified, `.txt` upload → `Generate proposed instrument` extracted `Lead Hydraulic Engineer`, CSV conflicting role-weight upload (`5` vs `3`) → resolved once at role level (`4`), mandatory→scored transition (`Weighted score`, `40%`/`60%`), console/page errors: **0**.
  - Mobile `390×844`: `scrollWidth: 390`, `overflow: false`, French Documents & Intake (`Traitement local synthétique` verified), candidate drawer (FR), TOR citation drawer, console/page errors: **0**.

## PR #4 Preview-Readiness Corrections
1. **Role-weight consistency & single role-level editor:** Added `conflicting_role_weight` ambiguity flag and `inconsistent_role_weight_values` validation error in [src/domain/documentIntake.ts](../src/domain/documentIntake.ts). Added `updateProposedRoleWeight()` and a **Role weights (edit once per role)** editor in [src/views/DocumentIntakePanel.tsx](../src/views/DocumentIntakePanel.tsx) so every criterion in a role shares one weight.
2. **Consistent mandatory ↔ scored transitions:** `updateProposedRequirement()` transitions `pass_fail` → `weighted_score` (or `threshold_months`) and resets forced `weightPercent: 0` to `null` when moving mandatory → scored. Added a **Scoring rule** selector in the UI, `mandatory_rule_mismatch` / `scored_rule_mismatch` checks in `validateInstrumentDraft()`, and final `validateRubric()` enforcement inside `applyInstrumentDraftToRubric()`.
3. **CSV hardening:** Added strict positive/non-negative numeric parsing (`invalid_numeric_value`), UTF-8 BOM stripping, missing-required-column warnings, and graceful handling of incomplete rows with missing cells.
4. **Bounded DOCX/PDF decompression & deadlock fix:** Added `MAX_DECOMPRESSED_BYTES` (1 MB) and `MAX_PDF_STREAMS` (50) with explicit `truncated` flags, `partial` status, and EN/FR truncation warnings in both the intake list and preview drawer. Fixed a `DecompressionStream` backpressure deadlock in `inflateBytes()` by feeding the writer concurrently with the reader loop.
5. **PDF citation accuracy:** Raw PDF text streams are now labeled `--- Text stream N (page unknown) ---` instead of fabricated `--- Page N ---` headers; requirement citations show `Text stream N` with `Page unknown` / `Page inconnue` when page numbers cannot be established.
6. **FR labels:** Added EN/FR mappings for criterion categories (`labelCriterionCategory`), scoring rules (`labelScoringRule`), `conflicting_role_weight`, `invalid_numeric_value`, `Truncated` / `Tronqué`, and `Page unknown` / `Page inconnue`.

## Final Review Correction (PR #4)
**Candidate implementation SHA:** `565271602dd422a11d4a1cd16e876fb150b6198e`  
**Base `main` SHA:** `0af70b6bd9969da9a8b86249a39d54c5b54e2d28`

1. **Role weight edits preserve review status:** `updateProposedRoleWeight()` now updates `roleWeightPoints` for every criterion in the role without changing `reviewStatus`. Pending requirements remain `pending`; accepted/edited requirements keep their existing status.
2. **Field-level invalid numeric tracking:** `ProposedRequirementItem` now stores `invalidNumericFields` (`roleWeightPoints`, `weightPercent`, `maxPoints`, `minimumThresholdMonths`). `updateProposedRequirement()` and `updateProposedRoleWeight()` clear `invalid_numeric_value` only for the specific invalid field being corrected, and keep the warning while any other invalid numeric field remains. CSV parsing records the specific invalid fields per row.
3. **Threshold rule validation:** `validateInstrumentDraft()` and ambiguity flags now require a valid positive `minimumThresholdMonths` whenever `scoringRule === 'threshold_months'`, blocking application/approval until a positive threshold is entered.
4. **Regression tests:** Added three tests in [src/domain/__tests__/documentIntake.test.ts](../src/domain/__tests__/documentIntake.test.ts): role weight edit keeps pending items pending; invalid numeric warnings clear only for the corrected field; `threshold_months` requires a positive threshold before approval.
5. **Browser verification (Headless Chrome via Playwright at `1280×900`, fresh `v0.2.8` seed, `http://127.0.0.1:3001/`):**
   - Uploaded `pr4_final_tor.txt` to draft `GLPA-2026-021` (`Uploaded & extracted locally`), generated 3 proposed requirements (all `Pending review`).
   - Changed role weight `4` → `5`; all 3 requirements stayed `Pending review`.
   - Changed mandatory criterion → scored (validation issues shown) and restored to mandatory.
   - Accepted all 3 requirements explicitly (`Pending review: 0`, `Accepted: 3`), applied validated instrument to draft rubric, opened Rubric tab (`Rubric v1 (Draft)`, Water Storage Engineer, 36-month threshold), and approved & locked (`Approved & locked`, amendment form available).
   - Opened TOR source citation drawer showing the uploaded document and §2.1 p. 1 quote.
   - Opened `GLPA-2026-014` → Evidence & Scoring: deterministic weighted calculation visible (`role weight × role score ÷ 100`; e.g. `Team Leader 4 × 64.00 = 2.56`, total shown as `Incomplete / 12` while two scored criteria are not yet assessed), and FR toggle showed `Calcul pondéré déterministe`.
   - Console/page errors: **0**.

### Final Review Screenshots
- ![Pending review preserved after role weight edit (EN)](../screenshots/doc-intake-nav/pr4-final-review-pending-roleweight.png)
- ![Draft rubric from reviewed instrument (EN)](../screenshots/doc-intake-nav/pr4-final-draft-rubric-review.png)
- ![Approved & locked rubric with amendment option (EN)](../screenshots/doc-intake-nav/pr4-final-approved-rubric.png)
- ![TOR source citation drawer (EN)](../screenshots/doc-intake-nav/pr4-final-source-drawer.png)
- ![Deterministic weighted calculation (EN)](../screenshots/doc-intake-nav/pr4-final-calculation.png)

## Screenshots
- ![Desktop Role Conflict & Intake (EN)](../screenshots/doc-intake-nav/pr4-review-role-conflict-desktop.png)
- ![Desktop Role Weight Resolved & Mandatory→Scored Transition (EN)](../screenshots/doc-intake-nav/pr4-review-resolved-desktop.png)
- ![Mobile 390px Document Intake (FR)](../screenshots/doc-intake-nav/pr4-review-mobile-fr.png)
- ![Desktop Document Intake & Generated Instrument (EN)](../screenshots/doc-intake-nav/desktop-doc-intake-generated-en.png)
- ![Desktop Candidate Evidence Drawer (EN)](../screenshots/doc-intake-nav/desktop-evidence-drawer-en.png)
- ![Desktop TOR Citation Drawer (FR)](../screenshots/doc-intake-nav/desktop-tor-citation-drawer-fr.png)
- ![Mobile 390px Document Intake (EN)](../screenshots/doc-intake-nav/mobile-390-doc-intake-en.png)
- ![Mobile 390px Evidence Drawer (FR)](../screenshots/doc-intake-nav/mobile-390-evidence-drawer-fr.png)

## Known Limitations & Deferred Work
- Zero-dependency local PDF/DOCX extraction handles text streams and `word/document.xml`; complex multi-column tables, OCR/scanned PDFs, encrypted files, and `.xlsx` binaries require manual entry or CSV export.
- Browser `localStorage` is synthetic demo storage only, not production persistence or a security boundary.
- Full end-to-end journey audit across every workspace remains a separate follow-up assignment.
