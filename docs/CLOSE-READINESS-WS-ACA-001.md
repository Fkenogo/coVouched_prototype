# Academic Institution — closure readiness

28 December 2026, updated by COU-WS-ACA-001-CORR-002. **Superseded by `CLOSE-WS-ACA-001.md`: the Founder has since accepted the prototype. What follows is the position before acceptance.** Experience prototype with synthetic data; not production ready.

## Founder direction reflected

| Direction | State |
|---|---|
| Institutions are responsible for their own awarded qualifications and do not confirm or review others' (D31, proposed) | Implemented and independently reviewed |
| coVouched accommodates official external academic verification systems (D32, proposed) | Recorded for engineering; nothing built |
| Operational implementation belongs to engineering (D33, proposed) | Recorded |

## What changed in the experience

- A request naming another awarding body can only be **returned to the individual**, in the workspace and in the lightweight response.
- The individual can ask only the awarding institution. If it is not on coVouched, the screen says so.
- A certificate can be shared for review with an academic institution only if it awarded that qualification. A person whose qualification is from elsewhere now sees no review option.
- Only Horizon is an academic institution in the demo data, so two older seeded requests (Grace's registration, Kevin's degree) now demonstrate the return outcome. One correctly directed request (Aline's certificate) was added. Stored demo data resets.

## Closed since

**K9:** an accepted institution record keeps its type (degree, diploma, certificate, professional, other). Evidence: `HOV-01-WS-ACA-001-CORR-002.md`. K16 remains open.

## Before acceptance, please note

1. **K16, material and open:** an entry a person typed themselves has no record type. If it is titled “Licence …” and the institution confirms it, evaluation reads it as professional registration. K9 (the same effect for *issued* records) is closed; this is the self-declared route (also K17, K18).
2. **K10:** each programme's Continue button opens the first programme.
3. French covers only part of the Academic screens; mobile was checked for overflow on two screens.
4. Identity and authority are simulated and enforced only in the browser. The awarding institution is identified when a qualification is entered, from the directory picker or by matching its name (ignoring case, punctuation, accents and legal suffixes).

## Deferred

`HOV-01-EV-001-Team-Evaluation.md`, section K (with sections G, H and J). Personal review: K6. Operator review: K7, K12. To assign: K10, K16. Engineering: the rest.
