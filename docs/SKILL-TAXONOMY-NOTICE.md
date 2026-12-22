# Skill taxonomy: source, licence and attribution

> "This service uses the ESCO classification of the European Commission."

The statement is shown in the public site footer and in Settings. It is the only place the source is named: the product stays coVouched-branded, and concept ids and ESCO category labels are never shown.

## What is included
| Item | Value |
|---|---|
| Dataset | ESCO (European Skills, Competences, Qualifications and Occupations) |
| Version | v1.2.1 |
| Retrieved | 2026-12-22, public ESCO API `https://ec.europa.eu/esco/api` |
| File | `src/domain/skillTaxonomyData.ts` |
| Content | 73 skill concepts: id, English preferred label, French preferred label |
| Adapted | **Yes.** A small hand-picked subset. Labels are unchanged. |

## Excluded
Definitions, scope notes, alternative and hidden labels, broader/narrower relations, occupations, qualifications, all other languages. No O*NET material. Custom skills typed by users are their own text and are not part of ESCO.

## Usage terms
- ESCO is published by the European Commission and may be reused free of charge under Commission Decision 2011/833/EU, provided the source is acknowledged and adaptations are indicated.
- References: <https://esco.ec.europa.eu/en/about-esco/faq>, <https://esco.ec.europa.eu/en/use-esco/download>.
- Reuse does not imply endorsement by the European Commission.

## Alternative considered
O*NET database (CC BY 4.0, <https://www.onetcenter.org/license_db.html>): usable with attribution, but English only and built on the United States occupation system. ESCO was chosen for its French labels.

## Before production use
- This assessment was made by the implementer, not by legal counsel.
- The full dataset was not downloaded (the download form asks for an email address, which was not submitted). A full import needs the official package and a new review.
- A small subset means many searches find nothing and fall back to a custom skill.
- Future engineering consideration: a larger skills library. This refinement did not expand the list or add a provider.
