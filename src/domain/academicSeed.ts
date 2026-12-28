/** Horizon Skills Institute demonstration data. Every person and record is fictional. */
import type { AcademicRecord, AcademicState } from './academicTypes';
import type { DemoState, InstitutionMembership, InstitutionalPermission, OrgRepresentative, Person, PersonaId } from './types';

export const HORIZON = 'org-horizon';
type Id = Exclude<PersonaId, 'visitor'>;
const AT = '2026-12-19';

const person = (id: Id, fullName: string, headlineEn: string, headlineFr: string, email: string): Person => ({
  id, fullName, headlineEn, headlineFr, country: 'Uganda', city: 'Kampala', sectorEn: 'Education', sectorFr: 'Éducation', bioEn: 'Synthetic account.', bioFr: 'Compte fictif.',
  availability: 'not_currently_seeking', skills: [], interests: [], personalisationEnabled: false, privateEmail: email, privatePhone: '', roleSummaryEn: `${headlineEn} · Horizon Skills Institute`, roleSummaryFr: `${headlineFr} · Horizon Skills Institute`,
});

export const academicPeople = () => ({
  'academic-admin': person('academic-admin', 'Josephine Auma', 'Institution Administrator', 'Administratrice de l’établissement', 'josephine.auma@example.com'),
  'academic-registrar': person('academic-registrar', 'Dr Peter Ssemwogerere', 'Academic Registrar', 'Secrétaire académique', 'peter.ssemwogerere@example.com'),
  'academic-staff': person('academic-staff', 'Irene Nansubuga', 'Records Assistant', 'Assistante des dossiers', 'irene.nansubuga@example.com'),
  'academic-dean': person('academic-dean', 'Prof. Agnes Kyomugisha', 'Dean of Studies', 'Doyenne des études', 'agnes.kyomugisha@example.com'),
});

const ALL: InstitutionalPermission[] = ['academic.review', 'academic.confirm', 'academic.issue', 'academic.cohorts', 'academic.invite', 'partnerships.manage'];

const member = (personId: Id, roleTitleEn: string, roleTitleFr: string, permissions: InstitutionalPermission[]): InstitutionMembership => ({
  id: `mem-${personId}`, personId, orgId: HORIZON, workspaceType: 'academic', roleTitleEn, roleTitleFr, authorityStatus: 'active', permissions,
  scopeNoteEn: 'Synthetic Horizon Skills Institute membership.', scopeNoteFr: 'Adhésion fictive à Horizon Skills Institute.', updatedAt: AT,
});

const representative = (personId: Id, personName: string, roleTitle: string): OrgRepresentative => ({
  personId, personName, roleTitle, authorityStatus: 'active', canVerifyRecords: true, canIssueOffers: true, canManageRepresentatives: false,
  scopeNote: 'Confirm qualifications and issue academic records for Horizon Skills Institute (simulated authority).', updatedAt: AT,
});

const record = (n: number, over: Partial<AcademicRecord> & Pick<AcademicRecord, 'holderName' | 'holderEmail' | 'status'>): AcademicRecord => ({
  id: `acr-${n}`, orgId: HORIZON, purpose: 'issue', title: 'Diploma in Business Management', kind: 'diploma', studentRef: `HSI-26-00${n}`, awardedDate: '2026-12-05', cohortId: 'cohort-1',
  history: [{ at: AT, byPersonId: 'academic-registrar', event: 'imported' }], ...over,
});

const state0: AcademicState = {
  cohorts: [{ id: 'cohort-1', orgId: HORIZON, name: 'December 2026 graduating cohort', programme: 'Diploma in Business Management', period: '2025–2026', partnershipId: 'partnership-northfield-horizon', createdAt: '2026-12-10' }],
  records: [
    record(1, { holderName: 'Joel Haguma', holderEmail: 'joel.haguma@example.com', status: 'issued', claimReference: 'ACA-2026-R1' }),
    record(2, { holderName: 'Miriam Achieng', holderEmail: 'miriam.achieng@example.com', status: 'issued' }),
    record(3, { holderName: 'Dennis Mugisha', holderEmail: 'dennis.mugisha@example.com', status: 'approved' }),
    record(4, { holderName: 'Faith Namuli', holderEmail: '', status: 'draft' }),
    // An institution-initiated confirmation of an earlier award, delivered to an existing account.
    record(5, { purpose: 'confirm', title: 'East Africa Cold-Chain Compliance Practicum', kind: 'certificate', holderName: 'Grace Mutesi', holderEmail: 'grace.mutesi@example.com', studentRef: 'HSI-22-014', awardedDate: '2022-03-01', expiryDate: '2025-03-01', cohortId: undefined, status: 'issued', claimReference: 'ACA-2026-R5' }),
  ],
  enquiries: [
    { id: 'aenq-1', orgId: HORIZON, topic: 'onboarding', cohortId: 'cohort-1', counterparty: 'Northfield Talent Partners', status: 'open', messages: [{ at: '2026-12-18', from: 'other', authorName: 'Northfield Talent Partners', text: 'When will graduate invitations for the December cohort go out? We would like to time the careers campaign.' }] },
  ],
};

export function withSeededAcademic(state: DemoState): DemoState {
  if (state.academic) return state;
  const inst = state.institutional!;
  return {
    ...state,
    academic: state0,
    organisations: [
      ...state.organisations.map((o) => (o.id === HORIZON ? { ...o, representatives: [
        ...o.representatives,
        representative('hr', 'Claudine Mukamana', 'Partnerships & Records Lead'),
        representative('academic-registrar', 'Dr Peter Ssemwogerere', 'Academic Registrar'),
        // A representative with no workspace membership: the lightweight response route.
        representative('academic-dean', 'Prof. Agnes Kyomugisha', 'Dean of Studies'),
      ] } : o)),
    ],
    institutional: {
      ...inst,
      // A correctly directed request: Horizon's own award. The two older seeded requests name other
      // awarding bodies and so can only be returned to the individual.
      credentialRequests: [
        ...inst.credentialRequests,
        {
          id: 'cvreq-aline-certificate', credentialId: 'cred-aline-horizon', ownerPersonId: 'aline' as const, institutionOrgId: HORIZON,
          requestNoteEn: 'Please confirm my certificate.', requestNoteFr: 'Merci de confirmer mon certificat.', status: 'pending' as const, requestedAt: '2026-12-19',
        },
      ],
      memberships: [
        ...inst.memberships.map((m) => (m.id === 'mem-horizon-records' ? { ...m, permissions: [...ALL] } : m)),
        member('academic-admin', 'Institution Administrator', 'Administratrice de l’établissement', ['manage.representatives', 'members.invite', ...ALL]),
        member('academic-registrar', 'Academic Registrar', 'Secrétaire académique', ALL),
        member('academic-staff', 'Records Assistant', 'Assistante des dossiers', ['academic.review', 'academic.cohorts']),
      ],
      partnerships: [
        ...inst.partnerships.map((p) => (p.id === 'partnership-northfield-horizon' ? {
          ...p, kind: 'agency_introduction' as const,
          scopeEn: 'Northfield introduced Horizon to coVouched and supports the December graduate onboarding campaign.',
          scopeFr: 'Northfield a présenté Horizon à coVouched et accompagne la campagne d’intégration des diplômés de décembre.',
        } : p)),
        { id: 'partnership-covouched-horizon', leadOrgId: HORIZON, partnerOrgId: '', partnerName: 'coVouched', kind: 'direct' as const, scopeEn: 'Direct institutional engagement: verification and academic record issuance.', scopeFr: 'Partenariat direct : vérification et émission de dossiers académiques.', status: 'active' as const, dataAccess: 'public_discovery_only' as const, createdAt: '2026-11-15', createdByPersonId: 'hr' as const, note: 'Grants no access to academic records beyond what the institution publishes to a holder.' },
        { id: 'partnership-council-horizon', leadOrgId: HORIZON, partnerOrgId: '', partnerName: 'East Africa Skills Council (Fictional)', kind: 'professional_body' as const, scopeEn: 'Recognition of skills programmes among member institutions.', scopeFr: 'Reconnaissance des programmes de compétences entre établissements membres.', status: 'pending' as const, dataAccess: 'public_discovery_only' as const, createdAt: '2026-12-12', createdByPersonId: 'hr' as const, note: 'Grants no access to academic records.' },
      ],
    },
  };
}
