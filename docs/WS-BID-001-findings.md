# Bidder recovery findings register

The source revisions and review dispositions are identified in HOV-01. “Closed” reflects source verification at `f1847a7` and its final independent R2 disposition. Automated finding numbers below identify entries in the recovered notices, not counts from progress summaries.

| Finding and source | Severity | Reproduction / operation and surface | Correction, regression and disposition |
| --- | --- | --- | --- |
| Initial R2 B1, `04fe59d` | Blocking | Confirm Olivier, stage the linked submission, remove him from Shortlist, and try to submit the staged nominee. | `8245640` validates against current team. `bb8d51f` centralises the removal in the shared command. Domain tests use both removal commands; browser J uses the matrix. Closed. |
| Initial R2 B2, `04fe59d` | Blocking | Invite a same-firm colleague with TOR and rubric rights, then attach a TOR to a colleague's assignment. | COU R2 B2 test runs manual document intake as invited colleague on a shared assignment after `8245640`. Closed. |
| Initial R2 B3, `04fe59d` | Blocking | Search at one firm with another firm's assignment ID. | `8245640` scopes matching and domain B3 tests exercise foreign ID denial. Closed. |
| Initial R2 notes 1–2 and automated scan of `8245640` | Recovery blocking | Try shared requirements and evaluation mutations on a completed record or approve/change Buyer-controlled requirements on a linked firm record. | Shared mutation guards, linked intake protection, lifecycle gates on nominee clarification and shared report approval across the three recovery commits. Domain tests and browser J/I cover representative restrictions. Closed. |
| Initial R2 note 3 and automated sibling-path finding after `8245640` | Recovery blocking | Withdraw a confirmed entry in the matrix, then add it back and try submission. | Central withdrawal invalidates nomination and preference, and re-add needs a fresh response. Domain removal tests, browser J. Closed. |
| Initial R2 note 4 | Recovery blocking | Evaluate and confirm a candidate using automated suggestions without reviewer decisions and inspect role count. | `bb8d51f` requires reviewer decisions for readiness. Domain tests cover pending and ready; browser H covers unreviewed, vacant and confirmed states. Closed. |
| Initial R2 note 5 | Privacy | Delete a CV used in an internal report and open the report. | Existing `8245640` erasure clears CV detail. Recovery uses current evidence and contribution dependencies for opening/export. Domain erasure and report read tests. Closed for prototype. |
| Initial R2 notes 6–8 | Non-blocking | Claim with simulated credentials; check French role/report language; compare GLPA fixture with accepted Buyer fixture. | Disclosed simulation, English report payload, French layout exercised, and GLPA-2026-019 uses communications roles in the Bidder candidate. Existing Buyer behaviour exercised by browser and domain tests. Notes retained. |
| Automated scan entries 1–2, `04fe59d` | High | Delete and re-add a CV across firms, then claim; share at claim and add a new record. | `730e77a` monotonic draft IDs and fixed claim reference set, plus later erasure and withdrawal checks. Domain verifies IDs, firm scope, later records excluded and withdrawal. Closed. |
| Automated scan entries 3–4, `04fe59d` | Medium | Try to enter affirmative interest as a firm for an account holder; test a private address in CV duplicate detection. | `730e77a` removes private email matching and restricts positive responses. `e689179` enforces enquiry recipient and request purpose. Domain tests cover both. Closed. |
| Automated scan on `9116217` | Medium | Record simulated interest before claim, then claim and inspect the active role. | Claim resets pending/positive simulated participation. Final read guard requires accepted participation for account holders. Domain pre-claim and account-holder tests. Closed. |
| Recovery R2 1, `bb8d51f` | Blocking | Reply as the sender or accept an evidence-only request, then attempt participation confirmation. | `e689179` and `f1847a7` enforce recipient, pending status and participation reference. Tests cover sender denial, evidence-only acceptance, and evidence follow-up after participation. Closed on final re-review. |
| Recovery R2 2, `bb8d51f` and contribution follow-up `e689179` | Blocking | List or open an internal report after partial evidence withdrawal; compare retained public record with withdrawn contribution access. | Metadata-only listings and permission-aware report projection. Shared dependency checks cover contribution scope; legacy reports without evidence provenance return outcomes when dependent on records. Domain report access regression and independent source verification. Closed on final re-review. |
| Recovery R2 3, `bb8d51f` | Blocking | On a completed linked assignment, try unsolicited draft nominee clarification. | `e689179` applies the closed exercise guard to nominee clarification and draft controls. Domain closed exercise regression. Closed on final re-review. |
| Recovery R2 closed approval, `e689179` | Blocking | Try shared team report approval after the firm assignment is closed. | `f1847a7` guards shared approval and audit write. Domain regression confirms refusal while export remains available. Closed on final re-review. |

Share behaviour follows updates to already shared records in the active granted view. Historical report text and authorised submission snapshots do not recompute in response. The firm may record external negative replies and the interface identifies their source. Both dispositions preserve existing prototype semantics.

## PR #12 automated review (`fcffff6`), closed in `3525bb1`

| Finding | Test | Disposition |
|---|---|---|
| Reviewed CV languages lost on claim | PR12-1 | Closed |
| Staged CV nominee not re-linked after claim | PR12-2 | Closed |
| Hand-added CV entry ids could collide | PR12-3 | Closed |
| General enquiries showed candidate replies to search-only members | PR12-4 | Closed |
| A preparer who could not read the team plan emptied the staged team | PR12-5 | Closed |

Independent R2 on the fix: PASS WITH NOTES. Its four notes are listed in HOV-01 and remain open.
