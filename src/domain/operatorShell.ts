import type { DemoState, Organisation, Passport, PersonaId } from './types';
import { getExtendedOperations, isOperatorPersona } from './operatorExtended';
import type { OperatorPermission, SupportCase } from './operatorExtended';
import { getOperatorOperations, isPlatformAccountActive } from './operator';
import type { OperatorAuditEntry } from './operator';

export type OperatorSection =
  | 'overview'
  | 'users'
  | 'trust'
  | 'operations'
  | 'commercial'
  | 'analytics'
  | 'audit'
  | 'administration';

export type WorkspaceCapability =
  | 'employer'
  | 'bidder'
  | 'procurement'
  | 'academic'
  | 'recruitment_agency';

export type AuditCategory = 'operator' | 'account' | 'authority' | 'commercial' | 'trust';

export interface OperatorSectionDef {
  id: OperatorSection;
  en: string;
  fr: string;
  anyPermission: OperatorPermission[];
}

export const OPERATOR_SECTIONS: OperatorSectionDef[] = [
  { id: 'overview', en: 'Overview', fr: 'Vue générale', anyPermission: ['overview.view'] },
  {
    id: 'users',
    en: 'Users',
    fr: 'Utilisateurs',
    anyPermission: ['accounts.view', 'organisations.view', 'partners.view'],
  },
  {
    id: 'trust',
    en: 'Trust & verification',
    fr: 'Confiance et vérification',
    anyPermission: ['organisations.view', 'evaluations.view', 'support.view'],
  },
  {
    id: 'operations',
    en: 'Operations',
    fr: 'Opérations',
    anyPermission: ['health.view', 'support.view', 'onboarding.view', 'configuration.view'],
  },
  { id: 'commercial', en: 'Commercial', fr: 'Commercial', anyPermission: ['commercial.view'] },
  { id: 'analytics', en: 'Analytics', fr: 'Analyses', anyPermission: ['analytics.view'] },
  { id: 'audit', en: 'Audit', fr: 'Audit', anyPermission: ['audit.view'] },
  {
    id: 'administration',
    en: 'Administration',
    fr: 'Administration',
    anyPermission: ['operators.view', 'configuration.view'],
  },
];

export const OPERATIONS_SUBSECTIONS = [
  'summary',
  'service_health',
  'incidents',
  'support',
  'onboarding',
  'service_notices',
] as const;
export type OperationsSubsection = (typeof OPERATIONS_SUBSECTIONS)[number];

export const COMMERCIAL_SUBSECTIONS = [
  'overview',
  'products',
  'usage',
  'subscriptions',
  'payments',
  'follow_ups',
] as const;
export type CommercialSubsection = (typeof COMMERCIAL_SUBSECTIONS)[number];

export const ANALYTICS_SUBSECTIONS = [
  'growth',
  'trust',
  'engagement',
  'institutional',
  'commercial',
] as const;
export type AnalyticsSubsection = (typeof ANALYTICS_SUBSECTIONS)[number];

export const ADMIN_SUBSECTIONS = [
  'accounts',
  'roles',
  'settings',
  'access',
] as const;
export type AdminSubsection = (typeof ADMIN_SUBSECTIONS)[number];

export const WORKSPACE_CAPABILITY_LABELS: Record<WorkspaceCapability, { en: string; fr: string }> = {
  employer: { en: 'Employer', fr: 'Employeur' },
  bidder: { en: 'Bidder', fr: 'Soumissionnaire' },
  procurement: { en: 'Procurement', fr: 'Achats' },
  academic: { en: 'Academic institution', fr: 'Établissement académique' },
  recruitment_agency: { en: 'Recruitment agency', fr: 'Agence de recrutement' },
};

/**
 * Derive workspace capabilities for a single organisation without duplicating its identity.
 */
export function deriveInstitutionalCapabilities(org: Organisation, state: DemoState): WorkspaceCapability[] {
  const caps = new Set<WorkspaceCapability>();

  if (org.workspaceType === 'recruitment' || org.isPartnerWorkspace) {
    caps.add('recruitment_agency');
  }
  if (org.workspaceType === 'academic') {
    caps.add('academic');
  }
  if (
    org.workspaceType === 'procurement' ||
    state.evaluation?.assignments.some((a) => a.clientOrgId === org.id)
  ) {
    caps.add('procurement');
  }
  if (org.isBidderFirm) {
    caps.add('bidder');
  }
  if (
    org.workspaceType === 'organisation' ||
    (!org.isPartnerWorkspace && caps.size === 0)
  ) {
    caps.add('employer');
  }
  if (caps.size === 0) {
    caps.add('employer');
  }
  return Array.from(caps);
}

export interface DirectoryEntry {
  kind: 'individual' | 'organisation';
  id: string;
  name: string;
  country: string;
  status: string;
  passportStatus?: Passport['status'] | 'none';
  passportVisibility?: Passport['visibility'];
  capabilities: WorkspaceCapability[];
  claimStatus?: Organisation['claimStatus'];
  isPartnerWorkspace?: boolean;
}

export function buildDirectoryRows(state: DemoState): DirectoryEntry[] {
  const rows: DirectoryEntry[] = [];
  const peopleIds = Object.keys(state.people).filter((id) => !isOperatorPersona(id as PersonaId));
  for (const id of peopleIds) {
    const person = state.people[id as Exclude<PersonaId, 'visitor'>];
    if (!person) continue;
    const passport = state.passports.find((p) => p.ownerId === id);
    const active = isPlatformAccountActive(state, id as PersonaId);
    rows.push({
      kind: 'individual',
      id,
      name: person.fullName,
      country: person.country,
      status: active ? 'active' : 'suspended',
      passportStatus: passport ? passport.status : 'none',
      passportVisibility: passport?.visibility,
      capabilities: [],
    });
  }
  for (const org of state.organisations) {
    rows.push({
      kind: 'organisation',
      id: org.id,
      name: org.name,
      country: org.country,
      status: org.claimStatus,
      capabilities: deriveInstitutionalCapabilities(org, state),
      claimStatus: org.claimStatus,
      isPartnerWorkspace: Boolean(org.isPartnerWorkspace),
    });
  }
  return rows;
}

export interface Individual360Summary {
  id: string;
  fullName: string;
  country: string;
  headline: string;
  accountActive: boolean;
  passportStatus: Passport['status'] | 'none';
  passportVisibility: Passport['visibility'] | 'none';
  workRecordCount: number;
  confirmedRecordCount: number;
  credentialCount: number;
  supportCases: SupportCase[];
  commercialRequestsCount: number;
  auditEntries: OperatorAuditEntry[];
}

/**
 * Privacy-safe Individual 360 projection.
 * Deliberately excludes private contact details, private passport descriptions,
 * confidential evidence payloads and private notes.
 */
export function buildIndividual360(
  state: DemoState,
  personId: string,
  lang: 'en' | 'fr' = 'en'
): Individual360Summary | null {
  if (isOperatorPersona(personId as PersonaId)) return null;
  const person = state.people[personId as Exclude<PersonaId, 'visitor'>];
  if (!person) return null;
  const passport = state.passports.find((p) => p.ownerId === personId);
  const ops = getOperatorOperations(state);
  const ext = getExtendedOperations(state);

  const workRecords = state.workRecords.filter((r) => r.ownerId === personId);
  const attestedIds = new Set(
    state.attestations
      .filter((a) => a.status === 'confirmed' && !a.revokedAt && !a.authorityLostAt)
      .map((a) => a.recordId)
  );
  const confirmedRecordCount = workRecords.filter((r) => attestedIds.has(r.id)).length;
  const credentialCount = state.credentials.filter((c) => c.ownerId === personId).length;

  return {
    id: person.id,
    fullName: person.fullName,
    country: person.country,
    headline:
      passport?.visibility === 'public'
        ? lang === 'fr'
          ? person.headlineFr
          : person.headlineEn
        : lang === 'fr'
          ? 'Masqué (passeport privé)'
          : 'Hidden (private passport)',
    accountActive: isPlatformAccountActive(state, person.id),
    passportStatus: passport?.status ?? 'none',
    passportVisibility: passport?.visibility ?? 'none',
    workRecordCount: workRecords.length,
    confirmedRecordCount,
    credentialCount,
    supportCases: ext.cases.filter((c) => c.personId === personId),
    commercialRequestsCount: 0,
    auditEntries: ops.audit.filter((a) => a.target === personId || a.targetLabel === person.fullName),
  };
}

export interface Organisation360Summary {
  id: string;
  name: string;
  country: string;
  typeEn: string;
  typeFr: string;
  claimStatus: Organisation['claimStatus'];
  isPartnerWorkspace: boolean;
  operationalAccessSuspended: boolean;
  capabilities: WorkspaceCapability[];
  activeRepresentativesCount: number;
  suspendedRepresentativesCount: number;
  revokedRepresentativesCount: number;
  representatives: Organisation['representatives'];
  claimHistoryCount: number;
  enquiriesCount: number;
  invitationsCount: number;
  supportCases: SupportCase[];
  commercialRequestsCount: number;
  auditEntries: OperatorAuditEntry[];
}

/**
 * Operator-specific Organisation 360 read model inspired by Klockit OP-0-07.
 * Does not embed customer workspaces or impersonate representatives.
 */
export function buildOrganisation360(state: DemoState, orgId: string): Organisation360Summary | null {
  const org = state.organisations.find((o) => o.id === orgId);
  if (!org) return null;
  const ops = getOperatorOperations(state);
  const ext = getExtendedOperations(state);

  return {
    id: org.id,
    name: org.name,
    country: org.country,
    typeEn: org.typeEn,
    typeFr: org.typeFr,
    claimStatus: org.claimStatus,
    isPartnerWorkspace: Boolean(org.isPartnerWorkspace),
    operationalAccessSuspended: ext.partnerAccessSuspended.includes(org.id),
    capabilities: deriveInstitutionalCapabilities(org, state),
    activeRepresentativesCount: org.representatives.filter((r) => r.authorityStatus === 'active').length,
    suspendedRepresentativesCount: org.representatives.filter((r) => r.authorityStatus === 'suspended').length,
    revokedRepresentativesCount: org.representatives.filter((r) => r.authorityStatus === 'revoked').length,
    representatives: org.representatives,
    claimHistoryCount: (org.claimHistory ?? []).length,
    enquiriesCount: state.enquiries.filter((e) => e.partnerOrgId === org.id).length,
    invitationsCount: state.invitations.filter((i) => i.intendedVerifierOrgId === org.id).length,
    supportCases: ext.cases.filter((c) => c.organisationId === org.id || c.partnerOrgId === org.id),
    commercialRequestsCount: ext.commercialRequests.filter((c) => c.organisationId === org.id || c.partnerOrgId === org.id).length,
    auditEntries: ops.audit.filter((a) => a.target === org.id || a.targetLabel === org.name),
  };
}

export interface TrustRegisterItem {
  id: string;
  titleEn: string;
  titleFr: string;
  status: 'open' | 'review' | 'resolved' | 'monitoring';
  ownerEn: string;
  ownerFr: string;
  contextEn: string;
  contextFr: string;
  ref?: string;
}

export const SYNTHETIC_REPORTED_RECORDS: TrustRegisterItem[] = [
  {
    id: 'TR-REC-001',
    titleEn: 'Disputed employment tenure dates (synthetic)',
    titleFr: 'Dates d’emploi contestées (synthétique)',
    status: 'review',
    ownerEn: 'Trust review queue',
    ownerFr: 'File de revue confiance',
    contextEn: 'Holder requested review of end-date discrepancy. Private record body stays hidden from operators.',
    contextFr: 'Le titulaire a demandé une revue d’écart de date de fin. Le détail privé reste masqué aux opérateurs.',
  },
  {
    id: 'TR-REC-002',
    titleEn: 'Duplicate work-entry report withdrawn (synthetic)',
    titleFr: 'Signalement de doublon retiré (synthétique)',
    status: 'resolved',
    ownerEn: 'Employer representative',
    ownerFr: 'Représentant employeur',
    contextEn: 'Resolved by the holder directly. Operator recorded oversight status only.',
    contextFr: 'Résolu directement par le titulaire. L’opérateur n’a consigné que le statut de supervision.',
  },
];

export const SYNTHETIC_QUALIFICATION_INTEGRITY: TrustRegisterItem[] = [
  {
    id: 'TR-QUAL-001',
    titleEn: 'Misdirected older seeded qualification request (K12)',
    titleFr: 'Ancienne demande de qualification mal orientée (K12)',
    status: 'open',
    ownerEn: 'Engineering / Operator review',
    ownerFr: 'Revue ingénierie / opérateur',
    contextEn: 'Two older seeded requests name other awarding bodies and can only be returned. Other workspaces may describe them as pending until returned.',
    contextFr: 'Deux anciennes demandes pré-remplies désignent d’autres organismes certificateurs et ne peuvent qu’être retournées.',
    ref: 'K12',
  },
  {
    id: 'TR-QUAL-002',
    titleEn: 'Awarding-body confirmation boundary check (synthetic)',
    titleFr: 'Vérification de frontière d’organisme certificateur (synthétique)',
    status: 'monitoring',
    ownerEn: 'Academic institution authority',
    ownerFr: 'Autorité de l’établissement académique',
    contextEn: 'Confirms only the awarding institution may officially verify its own qualifications. External verification systems are future engineering integrations.',
    contextFr: 'Confirme que seul l’établissement certificateur peut vérifier officiellement ses diplômes. Les systèmes externes relèvent d’une intégration future.',
  },
];

export const SYNTHETIC_DUPLICATE_IDENTITIES: TrustRegisterItem[] = [
  {
    id: 'TR-DUP-001',
    titleEn: 'Potential duplicate organisation registration (synthetic)',
    titleFr: 'Doublon potentiel d’inscription d’organisation (synthétique)',
    status: 'review',
    ownerEn: 'Operator review',
    ownerFr: 'Revue opérateur',
    contextEn: 'Two simulated directory submissions share similar trading names in different spellings. Verify single institutional identity before approval.',
    contextFr: 'Deux soumissions simulées partagent des noms proches avec orthographes différentes. Vérifier l’identité unique avant approbation.',
  },
];

export const SYNTHETIC_TRUST_INCIDENTS: TrustRegisterItem[] = [
  {
    id: 'TR-INC-001',
    titleEn: 'Unverified external check citation inquiry (synthetic)',
    titleFr: 'Demande sur mention de contrôle externe non vérifié (synthétique)',
    status: 'monitoring',
    ownerEn: 'Trust & Safety',
    ownerFr: 'Confiance et sécurité',
    contextEn: 'Simulated inquiry confirming external checks performed outside coVouched are clearly labelled and distinct from institutional confirmations.',
    contextFr: 'Enquête simulée confirmant que les contrôles externes hors coVouched sont clairement distingués des confirmations institutionnelles.',
  },
];

export interface ServiceHealthRow {
  serviceEn: string;
  serviceFr: string;
  status: 'operational' | 'degraded' | 'simulated_issue';
  detailEn: string;
  detailFr: string;
}

export const SYNTHETIC_SERVICE_HEALTH: ServiceHealthRow[] = [
  {
    serviceEn: 'Public discovery',
    serviceFr: 'Découverte publique',
    status: 'degraded',
    detailEn: 'Simulated local search latency under review (INC-003). No live monitoring attached.',
    detailFr: 'Latence de recherche locale simulée en revue (INC-003). Aucune surveillance réelle.',
  },
  {
    serviceEn: 'Passport registry',
    serviceFr: 'Registre des passeports',
    status: 'operational',
    detailEn: 'Synthetic local state healthy. Production SLA telemetry not connected.',
    detailFr: 'État synthétique local opérationnel. Télémétrie SLA de production non connectée.',
  },
  {
    serviceEn: 'Verification routing',
    serviceFr: 'Routage des vérifications',
    status: 'operational',
    detailEn: 'Simulated routing healthy. External institutional verification APIs not implemented.',
    detailFr: 'Routage simulé opérationnel. Les API externes de vérification ne sont pas implémentées.',
  },
  {
    serviceEn: 'Invitation notifications',
    serviceFr: 'Notifications d’invitation',
    status: 'simulated_issue',
    detailEn: 'Simulated queue delay (INC-001). Delivery service is a prototype stub.',
    detailFr: 'Retard simulé en file d’attente (INC-001). Le service d’envoi est un simulateur.',
  },
  {
    serviceEn: 'Document intake & extraction',
    serviceFr: 'Dépôt et extraction de documents',
    status: 'operational',
    detailEn: 'Bundled synthetic sample available (INC-002 resolved). No external extractor connected.',
    detailFr: 'Exemple synthétique disponible (INC-002 résolu). Aucun extracteur externe connecté.',
  },
];

export interface ServiceNoticeRow {
  id: string;
  titleEn: string;
  titleFr: string;
  status: 'draft' | 'published' | 'archived';
  audienceEn: string;
  audienceFr: string;
  updatedAt: string;
}

export const SYNTHETIC_SERVICE_NOTICES: ServiceNoticeRow[] = [
  {
    id: 'NOT-001',
    titleEn: 'Prototype environment — synthetic data only',
    titleFr: 'Environnement prototype — données synthétiques uniquement',
    status: 'published',
    audienceEn: 'All demo users',
    audienceFr: 'Tous les utilisateurs de démo',
    updatedAt: '2026-12-28',
  },
  {
    id: 'NOT-002',
    titleEn: 'Planned invitation queue review (simulated notice)',
    titleFr: 'Revue planifiée des files d’invitation (avis simulé)',
    status: 'draft',
    audienceEn: 'Organisations & agencies',
    audienceFr: 'Organisations et agences',
    updatedAt: '2026-12-19',
  },
];

export const ADVANCED_SERVICE_PLACEHOLDERS: { id: string; en: string; fr: string; descEn: string; descFr: string }[] = [
  {
    id: 'cv-extraction',
    en: 'CV extraction',
    fr: 'Extraction de CV',
    descEn: 'Candidate-assisted parsing concept. No pricing or billing rule approved.',
    descFr: 'Concept d’analyse assistée de CV. Aucun tarif ni règle de facturation approuvé.',
  },
  {
    id: 'matching',
    en: 'Matching',
    fr: 'Mise en correspondance',
    descEn: 'Structured requirement matching placeholder. Future commercial decision.',
    descFr: 'Espace réservé pour la mise en correspondance structurée. Décision commerciale future.',
  },
  {
    id: 'assisted-verification',
    en: 'Assisted verification',
    fr: 'Vérification assistée',
    descEn: 'Optional operational assistance. Ordinary institutional verification remains free.',
    descFr: 'Assistance opérationnelle facultative. La vérification ordinaire reste gratuite.',
  },
  {
    id: 'institutional-evaluation',
    en: 'Institutional evaluation',
    fr: 'Évaluation institutionnelle',
    descEn: 'Multi-reviewer evaluation workflows placeholder. No binding offer.',
    descFr: 'Espace réservé pour les flux d’évaluation multi-évaluateurs. Aucune offre ferme.',
  },
  {
    id: 'bulk-processing',
    en: 'Bulk processing',
    fr: 'Traitement par lots',
    descEn: 'High-volume batch onboarding placeholder for future engineering.',
    descFr: 'Espace réservé pour l’intégration en masse destinée à l’ingénierie future.',
  },
  {
    id: 'reporting',
    en: 'Reporting',
    fr: 'Rapports',
    descEn: 'Custom institutional reporting placeholder. No live pipeline.',
    descFr: 'Espace réservé pour les rapports institutionnels personnalisés. Aucun pipeline réel.',
  },
  {
    id: 'api-access',
    en: 'API access',
    fr: 'Accès API',
    descEn: 'External integration API concept. Subject to separate architecture and commercial review.',
    descFr: 'Concept d’API d’intégration externe. Soumis à une revue dédiée.',
  },
];

export function classifyAuditCategory(entry: OperatorAuditEntry): AuditCategory {
  const action = entry.action.toLowerCase();
  const scope = entry.scope.toLowerCase();
  if (
    action.startsWith('representative:') ||
    action.startsWith('organisation:') ||
    scope === 'organisation:authority' ||
    scope.startsWith('organisation:')
  ) {
    return 'authority';
  }
  if (
    action.startsWith('partner:access') ||
    scope === 'partner:access'
  ) {
    return 'operator';
  }
  if (action.startsWith('commercial:') || scope.startsWith('commercial')) {
    return 'commercial';
  }
  if (
    action.startsWith('evaluation:') ||
    action.startsWith('trust:') ||
    scope.startsWith('evaluation') ||
    scope.startsWith('trust')
  ) {
    return 'trust';
  }
  if (action.startsWith('account:') || scope.startsWith('account')) {
    return 'account';
  }
  return 'operator';
}
