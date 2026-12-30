# Operator Console integration brief: opportunities

**Status:** Input to the COU-OP-ALIGN-001 Operator Console alignment assessment. The structured opportunity experience was Founder-accepted and closed for prototype refinement on 29 December 2026 (`09ddcbbc0cbb421d4c359a87df96a48ade85ac07`; see [CLOSE-WS-PER-001-OPP.md](CLOSE-WS-PER-001-OPP.md)). Nothing here is built, and no Operator branch was edited. This brief is one input, not the complete Operator Console specification.

| Area | What the Operator would need |
|---|---|
| Participation | Which organisations publish, by type (employer or agency); how many holders receive recommendations. |
| Lifecycle events | Drafted, published, edited (with posting/requirement version), closed, deadline passed; application received, moved, withdrawn; offer and invitation sent; evaluation handover previewed, approved, refused for changed requirements, or replaced by a new assignment; presentation permission requested, granted, declined or withdrawn. |
| Active and closed | Counts by publisher type, country, opportunity type and structured requirement groups (aggregate only). |
| Structured requirements | Counts of postings with mandatory/desirable/Not specified rows and unsupported attribute requests; never individual demographic eligibility or restricted attributes. |
| Applications and shortlisting | Counts only. |
| Moderation and complaints | A way to report an opportunity, suspend it and record the outcome. |
| Free to paid | Organisations that move from free shortlisting to a chargeable service. Structured creation, publication, matching counts, recommendations, invitations, applications, review and manual shortlisting are not unit-gated. |
| Consumption | Units attributable to evaluation, linked to the opportunity reference. No unit is deducted in the prototype and no payment exists. |
| Audit | Who published, closed, activated, approved a handover or shared, and when; posting and requirement versions frozen in the handover record. |
| Delegated permissions | Separate operator rights to view aggregates, to moderate and to act on an account. |

**Counting rules.** Count an opportunity once, however many times it is distributed. Count an application once, however many actions follow. Report distribution events separately. Report handovers by approved version, not by replayed edit.

**Never available to operators:** confidential applications, private passports, private records or evidence, confidential client names, restricted personal eligibility attributes, and any per-candidate ranking or supplier score.

The data source in the prototype is `opportunityHub` in browser state (`src/domain/opportunityTypes.ts`), including `Posting.version`, `Posting.requirementVersion`, structured `Requirement` rows and immutable `OpportunityHandover` records.
