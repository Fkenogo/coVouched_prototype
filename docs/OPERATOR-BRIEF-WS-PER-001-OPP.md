# Operator Console integration brief: opportunities

For the Technical Lead to route. Nothing here is built, and no Operator branch was edited.

| Area | What the Operator would need |
|---|---|
| Participation | Which organisations publish, by type (employer or agency); how many holders receive recommendations. |
| Lifecycle events | Drafted, published, edited, closed, deadline passed; application received, moved, withdrawn; offer and invitation sent; evaluation activated. |
| Active and closed | Counts by publisher type, country and opportunity type. |
| Applications and shortlisting | Counts only. |
| Moderation and complaints | A way to report an opportunity, suspend it and record the outcome. |
| Free to paid | Organisations that move from free shortlisting to a chargeable service. |
| Consumption | Units attributable to evaluation, linked to the opportunity reference. |
| Audit | Who published, closed, activated or shared, and when. |
| Delegated permissions | Separate operator rights to view aggregates, to moderate and to act on an account. |

**Counting rules.** Count an opportunity once, however many times it is distributed. Count an application once, however many actions follow. Report distribution events separately.

**Never available to operators:** confidential applications, private passports, client evidence, confidential client names.

The data source in the prototype is `opportunityHub` in browser state (`src/domain/opportunityTypes.ts`).
