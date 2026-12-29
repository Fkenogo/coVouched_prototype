# Structured Opportunity Experience — acceptance and closure record

29 December 2026. **Accepted by the Founder for prototype closure and to proceed with Operator Console alignment.** The experience prototype is closed for further structured-opportunity refinement; the work is **not merged, not deployed and not production-ready**. PR #17 remains open.

## Founder acceptance

Founder, 29 December 2026:

> I have previewed the implementation and can confirm that the opportunity form has been improved and can close and proceed.

The Founder directed the Technical Lead to close the opportunity experience and proceed with reviewing and aligning the Operator Console.

### Acceptance is bound to

| Item | Value |
|---|---|
| Repository | `Fkenogo/coVouched_prototype` |
| Pull request | #17, `feat/personal-workspace-alignment` into `main`, **open** |
| Accepted functional candidate | `09ddcbbc0cbb421d4c359a87df96a48ade85ac07` |
| Documentation and evidence HEAD at acceptance | `f9abc01d80022975994b82aa8a472e9ba8ac9dc7` |
| Relationship | `09ddcbb` is the parent of `f9abc01`; `git diff 09ddcbb..f9abc01` changes only `docs/` and screenshots |
| `main` baseline | `e17df54a6c4813168260e2021875ef6c4b49d908` (unchanged) |
| Independent R2 | Bound to `09ddcbb`; no blocking findings; six non-blocking items addressed and follow-up rechecked |
| Preview at acceptance | `http://127.0.0.1:4240`, build asset `dist/assets/index-CEGeZkst.js`, data revision `ws-per-001-opp-corr-001` |
| Prototype version in preview | `coVouched-EX-001-v0.4.0` |
| Governance | No repository `AGENTS.md`; MILEDGE-ECCL-005 is an adoption-candidate continuity contract (guidance only); assignment authority recorded in [START-01-WS-PER-001-OPP.md](START-01-WS-PER-001-OPP.md) |

This record is documentation-only. It adds no functional commit after the accepted candidate.

## What acceptance covers

The Founder accepted the improved **structured opportunity experience** delivered in the candidate, as an experience prototype with synthetic data:

- the shared four-section structured opportunity form for employers and recruitment agencies, with grouped candidate requirements, need levels, locked restricted eligibility, structured inputs and empty states;
- synthetic job-description extraction into structured groups, with ambiguous lines left unconfirmed for review, restricted lines ignored and reported, and publication blocked while suggestions remain unconfirmed;
- requirements review, amend links and draft/publish lifecycle;
- Personal opportunity recommendations, detail and matching using the four statuses (met, not met, not established, unavailable due to visibility) and readable reasons, using public Work Passports only;
- application consent and free manual shortlisting;
- evaluation handover preview, explicit review approval, frozen structured requirements, posting/requirement versions, provenance and no silent rubric rewrite after edits;
- the D49 sharing-consent boundary previously authorised by COU-WS-PER-001-OPP-CORR-001, including the specific presentation permission and its grant/withdrawal effects;
- the Personal mobile bottom-navigation fit for “Opportunities” at 390 px in English and French; and
- the English/French coverage of the new structured UI and reasons.

The historical evidence in [HOV-01-WS-PER-001-OPP.md](HOV-01-WS-PER-001-OPP.md) is preserved and was **not re-executed** for this closure record: domain 583/583; focused structured journeys 185/185; existing opportunities 69/69; workspace regressions 681 checks with 0 failures (Personal 100, Employer 97, Recruitment 76, Recruitment corrections 47, Bidder 91, Bidder corrections 57, Buyer 76, Academic 68); independent R2 no blocking findings. Those are historical results on the accepted candidate, not new test claims.

## What acceptance does not cover

- Blanket approval of every proposed D46–D70 decision. The decision reconciliation below distinguishes the accepted experience from matters needing separate authority.
- Acceptance of the whole coVouched prototype, other workspaces, or PR #17 as a whole.
- Merge authorisation for PR #17, closure of PR #17 on GitHub, or deployment.
- Production readiness: real identity, server-side authorisation, consent records and retention, moderation, monitoring, billing/payment, migrations, integrations or matching infrastructure.
- Commercial rates, prices, billing or payment arrangements. The commercial boundary remains: free core opportunity actions; chargeable evaluation activation is a labelled simulation with no unit deducted and no approved rate.
- A named French-language review; that remains required before production.
- Any approval of Operators or Operator Console implementation. Operator implementation requires a separate governed assignment; the present COU-OP-ALIGN-001 work is assessment and documentation only.

## Decision reconciliation (D46–D70)

Decision definitions are in [DECISIONS-WS-PER-001-OPP.md](DECISIONS-WS-PER-001-OPP.md). D46–D70 are now contiguous in the register.

| Status | Decisions | Meaning |
|---|---|---|
| Accepted prototype scope | D46, D47, D48, D50, D51, D52, D53, D54, D55, D59, D60, D61, D62, D63, D64, D65, D66, D67, D68, D69, D70 | Behaviour delivered and accepted for the prototype experience. Production enforcement, retention, moderation and guarantee limits remain carry-forward. |
| Authorised separately | D49 | Sharing-consent boundary authorised by COU-WS-PER-001-OPP-CORR-001; preserved by the accepted experience. Production consent-record enforcement and retention remain separate. |
| Accepted prototype behaviour; production commercial policy separate | D56 | Free creation, publication, matching counts, recommendations, invitations, applications, review, manual shortlisting and ordinary verification; structured creation is not unit-gated. Commercial policy/rates for production are not accepted by this closure. |
| Separate commercial authority required | D57, D58 | Evaluation activation remains a labelled chargeable simulation requiring `services.authorise`, with no deduction/payment; undecided services continue to show “pending commercial configuration”. No price, rate, billing or payment is approved. |

**Documentation correction:** D59–D63 were defined in the earlier `dcd23f5b6a0cea5f5ec61a7b27ff9fdfaa458e57` decision register and were accidentally omitted by the docs-only rewrite in `f9abc01d80022975994b82aa8a472e9ba8ac9dc7`. They are restored verbatim in this closure update. The register also previously referred to “D46–D63” while carrying the definitions; D46–D70 are now present without gaps. No missing decision was invented, and no functionality changed.

## Carry-forward preserved

- **Named French-language review** of all new structured labels, reasons, warnings and permission/handover text by a named reviewer.
- **Work Passport model limitations:** qualification level inferred from award title; language proficiency compared only when stored; no stored available-from date or dedicated project entity; private evidence intentionally unavailable due to visibility; application tick boxes cover work records and institution credentials, not every guided-creation qualification in all cases.
- **Privacy and confidential-client limitations:** structured disclosure controls are primary; client-name text checks are proportionate and not a guarantee (whole full name phrase; short names attached to other text can avoid detection; harmless text can be refused); production needs moderation, server enforcement, consent-record retention and review of the earlier assignment-share/multi-role limits recorded in the decisions register.
- **Production engineering dependencies:** identity and access, server-side authorisation, immutable audit, consent records and retention, notifications, moderation and complaints, abuse prevention, rate limits, monitoring and evaluation-rubric confidentiality.
- **Commercial dependencies:** approved rates/service catalogue, billing and payment decision; none exists.
- **Separate merge authorisation:** PR #17 remains unmerged and open; see conditions below.

## PR #17 closure and merge conditions

**Closure status:** The structured opportunity experience is **closed for prototype refinement** and accepted as an experience prototype. This is not closure of PR #17.

**PR #17 remains OPEN and UNMERGED.** The following are required before any merge or closure of PR #17:

1. A separate, explicit merge authorisation from the Founder/Technical Lead under project authority; this closure record grants none.
2. Confirmation that the accepted functional candidate `09ddcbbc0cbb421d4c359a87df96a48ade85ac07` remains unchanged, or a new review/acceptance if any functional change is later proposed. Documentation-only commits after acceptance must be identifiable as such.
3. Retention of the independent R2 evidence bound to `09ddcbb` and the historical test evidence; any later functional change invalidates that binding and requires its own review.
4. Reconciliation of the remaining proposed/authority-separate decisions (commercial and production privacy enforcement items) and the carry-forward register; closure of the opportunity experience does not resolve them.
5. The ordinary PR review/merge conditions of the repository: no CI is configured, so manual verification and the Technical Lead's review are the control; the working tree must exclude untracked `node_modules` and unrelated root-checkout noise.
6. No deployment, migration or production action is authorised by the closure or by PR #17.

The separate COU-OP-ALIGN-001 assessment is documentation-only on a stacked branch from the updated PR #17 HEAD, and does not authorise Operator Console implementation.
