/**
 * Fictional people for the team evaluation walkthrough. They are ordinary passports: an
 * institution finds them by name and reads them only after they grant access.
 */
import type { Attestation, Credential, DemoState, Passport, Person, WorkRecord } from './types';

export const DEMO_CANDIDATES = [
  { id: 'olivier', name: 'Olivier Ndikumana', en: 'confirmed and self-declared experience, private records', fr: 'expérience confirmée et déclarée, éléments privés' },
  { id: 'esther', name: 'Esther Uwimana', en: 'year-only dates and unverified registration', fr: 'dates à l’année seule et inscription non vérifiée' },
  { id: 'aline', name: 'Aline Ndayizeye', en: 'organisation-confirmed role and degree', fr: 'poste confirmé par l’organisation et diplôme' },
  { id: 'grace', name: 'Grace Mutesi', en: 'logistics work and registration copy', fr: 'travail logistique et copie d’inscription' },
] as const;

const person = (id: 'olivier' | 'esther', fullName: string, headlineEn: string, headlineFr: string, sectorEn: string, sectorFr: string): Person => ({
  id,
  fullName,
  headlineEn,
  headlineFr,
  country: 'Burundi',
  city: 'Bujumbura',
  sectorEn,
  sectorFr,
  bioEn: 'Fictional demo person.',
  bioFr: 'Personne fictive de démonstration.',
  availability: 'open_to_consultancy',
  // One shared skill each, so For You has something honest to point to.
  skills: id === 'olivier' ? ['Community Outreach', 'Stakeholder Communications'] : [],
  interests: [],
  personalisationEnabled: false,
  privateEmail: `${id}@example.com`,
  privatePhone: '',
  roleSummaryEn: 'Fictional demo passport for team evaluation',
  roleSummaryFr: 'Passeport fictif pour l’évaluation d’équipe',
});

const record = (
  id: string,
  ownerId: 'olivier' | 'esther',
  visibility: 'public' | 'private',
  roleTitle: string,
  organisationName: string,
  startDate: string,
  endDate: string,
  sector: string,
  description: string,
  contribution: Pick<WorkRecord['versions'][number], 'contributionRole' | 'additionalContributionRoles' | 'contributionDescription'> = {}
): WorkRecord => ({
  id,
  ownerId,
  visibility,
  activeVersionId: `${id}-v1`,
  sharedWithOrgIds: [],
  sourceOrigin: 'manual',
  versions: [
    {
      versionId: `${id}-v1`,
      versionNumber: 1,
      engagementType: 'consultancy',
      organisationName,
      roleTitle,
      startDate,
      endDate: endDate || undefined,
      isOngoing: !endDate,
      location: 'Bujumbura',
      country: 'Burundi',
      sector,
      description,
      skills: [],
      ...contribution,
      createdAt: '2026-01-10',
    },
  ],
});

export const DEMO_PEOPLE: Record<'olivier' | 'esther', Person> = {
  olivier: person('olivier', 'Olivier Ndikumana', 'Communications Adviser', 'Conseiller en communication', 'Development Communications', 'Communication pour le développement'),
  esther: person('esther', 'Esther Uwimana', 'Logistics Coordinator', 'Coordinatrice logistique', 'Logistics', 'Logistique'),
};

export const DEMO_PASSPORTS: Passport[] = [
  { id: 'pp-olivier', ownerId: 'olivier', status: 'active', visibility: 'public', activatedAt: '2026-01-10' },
  { id: 'pp-esther', ownerId: 'esther', status: 'active', visibility: 'public', activatedAt: '2026-01-10' },
];

// Olivier: 88 confirmed + 28 declared = 116 months (9 years 8 months) at 2026-12. The private record is extra.
export const DEMO_RECORDS: WorkRecord[] = [
  record('wr-olivier-confirmed', 'olivier', 'public', 'Communications Manager', 'Umoja Health Network (Fictional)', '2017-05', '2024-08', 'Development Communications', 'Led public health communications and bilingual campaign delivery.', {
    contributionRole: 'lead',
    additionalContributionRoles: ['coordinator'],
    contributionDescription: 'Led the campaign team and coordinated district partners.',
  }),
  record('wr-olivier-declared', 'olivier', 'public', 'Communications Adviser', 'Independent (Fictional)', '2024-09', '', 'Development Communications', 'Advises on communications and community feedback.', { contributionRole: 'advisor' }),
  // Overlaps the start of the confirmed role. It does not mention communications, so a reviewer decides.
  record('wr-olivier-outreach', 'olivier', 'public', 'Community Health Outreach Officer', 'Hills District Programme (Fictional)', '2016-02', '2017-08', 'Public Health', 'Supported household outreach and health information sessions.', { contributionRole: 'support' }),
  record('wr-olivier-private', 'olivier', 'private', 'Private communications assignment', 'Confidential client (Fictional)', '2012-01', '2015-12', 'Communications', 'Private record. Never shared.'),
  record('wr-esther-logistics', 'esther', 'public', 'Logistics Coordinator', 'Lake Supply Cooperative (Fictional)', '2021', '2024', 'Logistics', 'Coordinated logistics and supplier onboarding.', { contributionRole: 'coordinator', additionalContributionRoles: ['team_member'] }),
  record('wr-esther-private', 'esther', 'private', 'Private logistics assignment', 'Confidential client (Fictional)', '2018-01', '2020-12', 'Logistics', 'Private record. Never shared.'),
];

export const DEMO_ATTESTATIONS: Attestation[] = [
  {
    id: 'att-olivier-org',
    recordId: 'wr-olivier-confirmed',
    versionId: 'wr-olivier-confirmed-v1',
    sourceType: 'organisation',
    issuerPersonId: 'samuel',
    issuerName: 'Samuel Kato',
    issuerOrgId: 'org-cedar',
    issuerOrgName: 'Cedar Bridge Communications',
    relationshipLabel: 'Authorised organisation representative (fictional)',
    scopeSummary: 'Confirmed role title, organisation, dates (2017-05 to 2024-08) and contribution as Lead.',
    relationship: 'organisation',
    confirmedFields: ['roleTitle', 'organisationName', 'dates', 'contributionRoles'],
    confirmedRoles: ['lead'],
    status: 'confirmed',
    issuedAt: '2026-01-15',
  },
];

export const DEMO_CREDENTIALS: Credential[] = [
  { id: 'cred-olivier-degree', ownerId: 'olivier', title: 'Bachelor degree in Public Health and Communications', issuerName: 'Great Lakes University (Fictional)', issuedDate: '2016-07-01', startDate: '2012-09', endDate: '2016-06', authenticity: 'issuer_signed', validity: 'current', visibility: 'public', notes: 'Fictional.' },
  { id: 'cred-olivier-private', ownerId: 'olivier', title: 'Private assessment letter', issuerName: 'Confidential client (Fictional)', issuedDate: '2020-01-01', authenticity: 'self_uploaded', validity: 'current', visibility: 'private', notes: 'Private. Fictional.' },
  { id: 'cred-esther-registration', ownerId: 'esther', title: 'Registered Supply-Chain Practitioner', issuerName: 'Supply-Chain Board (Fictional)', issuedDate: '2023-01-01', authenticity: 'self_uploaded', validity: 'current', visibility: 'public', notes: 'Fictional.' },
];

/** Adds the demo people to a state saved before they existed, without touching anything else. */
export function withDemoPassports(state: DemoState): DemoState {
  const missing = DEMO_PASSPORTS.filter((p) => !state.passports.some((x) => x.id === p.id)).map((p) => p.ownerId);
  if (!missing.length) return state;
  const mine = <T extends { ownerId: string }>(list: T[]) => list.filter((x) => missing.includes(x.ownerId as (typeof missing)[number]));
  const records = mine(DEMO_RECORDS);
  return {
    ...state,
    passports: [...state.passports, ...mine(DEMO_PASSPORTS)],
    workRecords: [...state.workRecords, ...records],
    attestations: [...state.attestations, ...DEMO_ATTESTATIONS.filter((a) => records.some((r) => r.id === a.recordId))],
    credentials: [...state.credentials, ...mine(DEMO_CREDENTIALS)],
  };
}
