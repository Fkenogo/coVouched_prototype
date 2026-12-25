/** Synthetic team TORs for the walkthrough. Every organisation and requirement is fictional. */

const team = (weights: boolean) => {
  const p = (n: number) => (weights ? ` (${n}%)` : '');
  const r = (n: number) => (weights ? ` (${n} points)` : '');
  return `Synthetic Terms of Reference. Fictional assignment.
Section 4 Proposed team

Role: Communications Lead${r(40)}
Responsibilities:
- Lead bilingual campaign delivery and community feedback.
Qualifications:
- Mandatory: Bachelor degree in public health or communications${p(40)}
Experience:
- Mandatory: At least 3 years of experience in communications${p(40)}
- Desirable: Experience in bilingual campaign delivery${p(20)}

Role: Supply and Logistics Specialist${r(40)}
Responsibilities:
- Design cross-border distribution and supplier onboarding.
Qualifications:
- Mandatory: Professional registration in supply-chain practice${p(40)}
Experience:
- Mandatory: At least 5 years of experience in logistics${p(60)}

Role: Information Design Specialist${r(20)}
Responsibilities:
- Produce field guides and mobile reference material.
Qualifications:
- Mandatory: Degree in information design${p(50)}
Experience:
- Mandatory: At least 2 years of experience in information design${p(50)}

${weights ? 'Scoring rules:\n- Each weighted requirement is scored from 0 to 100 by the evaluator. Role score is the weighted sum of those scores.\n\n' : ''}Section 5 Methodology
The firm methodology and financial proposal are not part of this team evaluation.
`;
};

export const TEAM_SAMPLE_TORS = [
  { id: 'no-weights', en: 'Synthetic TOR without weights', fr: 'TDR synthétique sans pondération', name: 'TOR_team_no_weights.txt', text: team(false) },
  { id: 'weighted', en: 'Synthetic TOR with weights', fr: 'TDR synthétique avec pondération', name: 'TOR_team_weighted.txt', text: team(true) },
];
