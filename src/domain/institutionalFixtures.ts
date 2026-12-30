import type { DemoState, InstitutionMembership, InstitutionalPermission } from './types';
import type { InstitutionalPartnership, InstitutionalState } from './institutionalTypes';

const ACTIVE = '2026-12-19';

function membership(
  id: string,
  personId: InstitutionMembership['personId'],
  orgId: string,
  workspaceType: InstitutionMembership['workspaceType'],
  roleTitleEn: string,
  roleTitleFr: string,
  permissions: InstitutionalPermission[],
  scopeNoteEn: string,
  scopeNoteFr: string,
  authorityStatus: InstitutionMembership['authorityStatus'] = 'active'
): InstitutionMembership {
  return {
    id,
    personId,
    orgId,
    workspaceType,
    roleTitleEn,
    roleTitleFr,
    authorityStatus,
    permissions,
    scopeNoteEn,
    scopeNoteFr,
    updatedAt: ACTIVE,
  };
}

/**
 * Seeds institutional memberships, limited partnerships, academic verification
 * requests and audit metadata. Memberships are separate from organisation
 * representative authority, workspace type and assignment roles.
 */
export function withSeededInstitutionalState(baseState: DemoState): DemoState {
  const memberships: InstitutionMembership[] = [
    membership(
      'mem-cedar-hr',
      'hr',
      'org-cedar',
      'organisation',
      'HR Manager',
      'Responsable RH',
      [
        'panel.manage',
        'clarification.manage',
        'manage.representatives',
        'assignments.manage',
        'tor.manage',
        'rubric.edit',
        'rubric.approve',
        'discovery.search',
        'shortlist.manage',
        'evidence.review',
        'assessment.record',
        'clarification.request',
        'decision.record',
        'report.create',
        'report.approve',
        'report.export',
        'reassess.manage',
        'readiness.view',
        'bid.prepare',
        'share.client',
        'partnerships.manage',
        'reports.view',
      ],
      'HR recruitment shortlisting and evaluation for Cedar Bridge assignments only. No record verification or offer-issuance authority.',
      'Présélection et évaluation RH uniquement pour les missions Cedar Bridge. Aucune autorité de vérification ni d’émission de titres.'
    ),
    membership(
      'mem-horizon-records',
      'hr',
      'org-horizon',
      'academic',
      'Partnerships & Records Lead',
      'Responsable des partenariats et dossiers',
      ['academic.review', 'academic.issue', 'partnerships.manage', 'reports.view'],
      'Academic records, qualification verification and institutional partnerships for Horizon Skills Institute.',
      'Dossiers académiques, vérification des qualifications et partenariats institutionnels pour Horizon Skills Institute.'
    ),
    membership(
      'mem-northfield-admin',
      'agency-admin',
      'org-northfield',
      'recruitment',
      'Agency Administrator',
      'Administratrice d’agence',
      [
        'manage.representatives', 'members.invite', 'assignments.manage', 'tor.manage', 'rubric.edit', 'rubric.approve',
        'panel.manage', 'discovery.search', 'shortlist.manage', 'evidence.review', 'assessment.record',
        'clarification.request', 'clarification.manage', 'decision.record', 'report.create', 'report.approve',
        'report.export', 'reassess.manage', 'readiness.view', 'passports.intake', 'share.client', 'talent.manage',
        'representation.manage', 'clients.manage', 'partnerships.manage', 'reports.view',
        'opportunities.manage', 'opportunities.publish', 'applications.review', 'services.authorise',
      ],
      'Administers the Northfield recruitment agency workspace. Synthetic persona.',
      'Administre l’espace de l’agence de recrutement Northfield. Persona fictif.'
    ),
    membership(
      'mem-northfield-daniel',
      'daniel',
      'org-northfield',
      'recruitment',
      'Recruitment Partner Coordinator',
      'Coordinateur partenaire de recrutement',
      [
        // May draft and review, but not publish, spend or share with a client.
        'opportunities.manage', 'applications.review',
        'readiness.view',
        'panel.manage',
        'rubric.approve',
        'share.client',
        'assignments.manage',
        'tor.manage',
        'rubric.edit',
        'discovery.search',
        'shortlist.manage',
        'evidence.review',
        'assessment.record',
        'clarification.request',
        'passports.intake',
        'talent.manage',
        'report.create',
        'reports.view',
      ],
      'Recruitment agency shortlisting and evaluation for Northfield client assignments only. Client sharing is limited to authorised shortlist summaries.',
      'Présélection et évaluation pour les missions clients Northfield uniquement. Le partage client se limite à un résumé autorisé.'
    ),
    membership(
      'mem-glpa-buyer',
      'buyer',
      'org-glpa',
      'procurement',
      'Procurement Lead',
      'Responsable des marchés publics',
      [
        'manage.representatives',
        'assignments.manage',
        'tor.manage',
        'rubric.edit',
        'rubric.approve',
        'panel.manage',
        'assessment.record',
        'clarification.request',
        'clarification.manage',
        'decision.record',
        'report.create',
        'report.approve',
        'report.export',
        'reassess.manage',
        'reports.view',
      ],
      'Formal procurement evaluation for Great Lakes Procurement Authority. No public-discovery replacement of submitted nominees and no passport verification authority.',
      'Évaluation formelle des marchés pour Great Lakes Procurement Authority. Aucun remplacement des candidats soumis par découverte publique et aucune autorité de vérification des passeports.'
    ),
    membership(
      'mem-glpa-evaluator',
      'buyer-evaluator',
      'org-glpa',
      'procurement',
      'Technical Evaluator',
      'Évaluateur technique',
      ['assessment.record', 'reports.view'],
      'Assignment-specific technical evaluation for GLPA-2026-014 only, subject to panel assignment and conflict-of-interest checks.',
      'Évaluation technique propre à GLPA-2026-014 uniquement, sous réserve d’affectation au panel et de contrôle des conflits d’intérêts.'
    ),
    membership(
      'mem-glpa-approver',
      'buyer-approver',
      'org-glpa',
      'procurement',
      'Approving Authority',
      'Autorité d’approbation',
      ['panel.manage', 'decision.record', 'report.approve', 'report.export', 'reports.view'],
      'Reasoned human decision and report approval for delegated GLPA procurement assignments.',
      'Décision humaine motivée et approbation des rapports pour les missions GLPA déléguées.'
    ),
    membership(
      'mem-nyanza-bid',
      'member-801',
      'org-nyanza',
      'organisation',
      'Bid Manager',
      'Responsable des offres',
      ['manage.representatives', 'bid.prepare', 'readiness.view', 'discovery.search', 'shortlist.manage', 'reports.view', 'assignments.manage', 'tor.manage', 'rubric.edit', 'rubric.approve', 'assessment.record', 'report.create', 'report.export', 'passports.intake', 'clarification.request'],
      'Bidder workspace for a second fictional firm.',
      'Espace soumissionnaire d’un second cabinet fictif.'
    ),
    membership(
      'mem-kigali-bidder',
      'bidder',
      'org-kigali-advisory',
      'organisation',
      'Bid Manager',
      'Responsable des offres',
      [
        'panel.manage',
        'report.create',
        'manage.representatives',
        'bid.prepare', 'readiness.view', 'discovery.search', 'shortlist.manage', 'evidence.review', 'reports.view',
        // Own team evaluations in the firm's workspace (D14). No buyer assignment access.
        'assignments.manage', 'tor.manage', 'rubric.edit', 'rubric.approve', 'assessment.record', 'report.export',
        'passports.intake', 'clarification.request',
      ],
      'Private bid preparation workspace for Kigali Engineering Advisory. Private estimates are never shared with buyers.',
      'Espace privé de préparation des offres pour Kigali Engineering Advisory. Les estimations privées ne sont jamais partagées avec les acheteurs.'
    ),
    membership(
      'mem-horizon-mariam',
      'mariam',
      'org-horizon',
      'academic',
      'External Academic Advisor (suspended)',
      'Conseillère académique externe (suspendue)',
      ['academic.review'],
      'Suspended membership used to demonstrate denied academic workspace access.',
      'Adhésion suspendue utilisée pour démontrer le refus d’accès à l’espace académique.',
      'suspended'
    ),
  ];

  const partnerships: InstitutionalPartnership[] = [
    {
      id: 'partnership-northfield-cedar',
      leadOrgId: 'org-northfield',
      partnerOrgId: 'org-cedar',
      scopeEn: 'Graduate communications and operations recruitment shortlists; employer brand events.',
      scopeFr: 'Listes restreintes de recrutement en communication et opérations ; événements marque employeur.',
      status: 'active',
      dataAccess: 'public_discovery_only',
      createdAt: '2026-11-20',
      createdByPersonId: 'daniel',
      note: 'Limited to agreed referral collaboration. Grants no access to Cedar Bridge private records, confidential evaluations or verification authority.',
    },
    {
      id: 'partnership-northfield-horizon',
      leadOrgId: 'org-northfield',
      partnerOrgId: 'org-horizon',
      scopeEn: 'Internship placement and qualification referral pathway for early-career candidates.',
      scopeFr: 'Parcours de stages et d’orientation des qualifications pour les jeunes candidats.',
      status: 'active',
      dataAccess: 'public_discovery_only',
      createdAt: '2026-11-28',
      createdByPersonId: 'daniel',
      note: 'Limited to public-discovery referrals. Horizon Skills Institute controls its own academic records and verification decisions.',
    },
  ];

  const institutional: InstitutionalState = {
    memberships,
    partnerships,
    credentialRequests: [
      {
        id: 'cvreq-grace-registration',
        credentialId: 'cred-grace-registration',
        ownerPersonId: 'grace',
        institutionOrgId: 'org-horizon',
        requestNoteEn:
          'Confirm the current registration status for the Regional Programme Operations Officer shortlist. The individual controls credential sharing.',
        requestNoteFr:
          'Confirmer le statut d’inscription actuel pour la liste restreinte Chargé régional des opérations de programme. L’individu contrôle le partage du titre.',
        status: 'pending',
        requestedAt: '2026-12-18',
      },
      {
        id: 'cvreq-kevin-degree',
        credentialId: 'cred-kevin-degree',
        ownerPersonId: 'kevin',
        institutionOrgId: 'org-horizon',
        requestNoteEn:
          'Qualification authenticity check requested for the alternative shortlisted candidate. No automatic verification is applied.',
        requestNoteFr:
          'Contrôle d’authenticité du diplôme demandé pour le candidat alternatif présélectionné. Aucune vérification automatique n’est appliquée.',
        status: 'pending',
        requestedAt: '2026-12-18',
      },
    ],
    audit: [
      {
        id: 'instaudit-seed-1',
        orgId: 'org-cedar',
        at: '2026-12-16',
        byPersonId: 'hr',
        action: 'assignment_created',
        detail: 'Created organisation assignment CBC-HR-2026-03 with approved HR evaluation rubric.',
      },
      {
        id: 'instaudit-seed-2',
        orgId: 'org-northfield',
        at: '2026-12-17',
        byPersonId: 'daniel',
        action: 'assignment_created',
        detail: 'Created recruitment client assignment NTP-CLT-2026-05 for Cedar Bridge Communications.',
      },
      {
        id: 'instaudit-seed-3',
        orgId: 'org-northfield',
        at: '2026-11-20',
        byPersonId: 'daniel',
        action: 'partnership_created',
        detail: 'Partnership created with Cedar Bridge Communications; limited to public discovery and referrals, no private records or evaluations shared.',
      },
      {
        id: 'instaudit-seed-4',
        orgId: 'org-horizon',
        at: '2026-12-18',
        byPersonId: 'hr',
        action: 'credential_reviewed',
        detail: 'Qualification verification requests queued for human academic review; visibility remains controlled by the individual.',
      },
    ],
  };

  return { ...baseState, institutional };
}
