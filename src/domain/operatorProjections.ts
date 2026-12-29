import type {
  ClaimHistoryEntry,
  DemoState,
  Language,
  Organisation,
  OrganisationClassification,
  OrgClaimStatus,
  PersonaId,
  RepAuthorityStatus,
} from './types';
import {
  canOperate,
  getOperatorOperations,
  type OperatorTab,
} from './operator';
import {
  getExtendedOperations,
  isOperatorPersona,
  operatorPermissions,
  operatorRole,
  type StaffRole,
} from './operatorExtended';
import {
  getOrganisationClassification,
  getOrganisationClassificationLabel,
  getPartnerOperationalAccessStatus,
  hasPartnerRelationship,
  isPartnerOperationalAccessBlocked,
  type PartnerOperationalAccessStatus,
} from './organisationIdentity';
import {
  ALTERNATIVE_B_AREAS,
  getAllowedLegacyTabs,
  ORGANISATION_360_TABS,
  type OperatorAreaId,
  type Organisation360TabId,
  type OperatorRoute,
} from './operatorNavigation';

export type ProjectedPartnerOperationalAccessStatus =
  | PartnerOperationalAccessStatus
  | 'restricted';

function projectPartnerAccessStatus(
  state: DemoState,
  org: Organisation,
  canViewPartners: boolean
): ProjectedPartnerOperationalAccessStatus {
  if (!hasPartnerRelationship(org)) return 'not_applicable';
  if (!canViewPartners) return 'restricted';
  return getPartnerOperationalAccessStatus(state, org.id);
}

export function formatPartnerAccessStatusLabel(
  status: ProjectedPartnerOperationalAccessStatus,
  lang: Language
): string {
  const map: Record<ProjectedPartnerOperationalAccessStatus, [string, string]> = {
    not_applicable: ['Not applicable', 'Non applicable'],
    active: ['Active', 'Actif'],
    suspended: ['Suspended', 'Suspendu'],
    restricted: ['Access restricted (requires partners.view)', 'Accès restreint (requiert partners.view)'],
  };
  const pair = map[status] ?? [status, status];
  return lang === 'fr' ? pair[1] : pair[0];
}

export type AttentionSeverity = 'action_required' | 'warning' | 'info';
export type AttentionCategory =
  | 'org_claim'
  | 'onboarding_blocker'
  | 'rep_authority'
  | 'partner_access'
  | 'support_case'
  | 'commercial_request'
  | 'incident';

export type AttentionPermissionState = 'allowed' | 'read_only' | 'denied';

/**
 * Privacy-safe Needs Attention item DTO.
 * Never carries private contacts, Work Passport contents, evidence, bids,
 * evaluation scores/rubrics, or confidential client identities.
 */
export interface OperatorAttentionItem {
  id: string;
  dedupeKey: string;
  severity: AttentionSeverity;
  category: AttentionCategory;
  titleEn: string;
  titleFr: string;
  summaryEn: string;
  summaryFr: string;
  recordType: 'organisation' | 'partner_relationship' | 'support_case' | 'commercial_request' | 'incident';
  recordId: string;
  recordLabel: string;
  destination: OperatorRoute | null;
  destinationLabelEn: string;
  destinationLabelFr: string;
  permissionState: AttentionPermissionState;
  permissionNoteEn?: string;
  permissionNoteFr?: string;
  syntheticSource: string;
}

export interface OperatorShellAreaDTO {
  id: OperatorAreaId;
  labelEn: string;
  labelFr: string;
  phase1Active: boolean;
  transitional: boolean;
  permitted: boolean;
  deferredNoteEn?: string;
  deferredNoteFr?: string;
}

export interface OperatorShellProjection {
  actorId: PersonaId;
  displayName: string;
  role: StaffRole | 'none';
  roleLabelEn: string;
  roleLabelFr: string;
  permissionCount: number;
  hasAnyPermission: boolean;
  isOperatorActive: boolean;
  areas: OperatorShellAreaDTO[];
  allowedLegacyTabs: OperatorTab[];
  syntheticNoticeEn: string;
  syntheticNoticeFr: string;
}

export interface OperatorSummaryCardDTO {
  id: string;
  labelEn: string;
  labelFr: string;
  value: string | number;
  hintEn: string;
  hintFr: string;
  tone: 'ok' | 'warn' | 'danger' | 'neutral';
  destination: OperatorRoute | null;
}

export interface OperatorOverviewProjection {
  permitted: boolean;
  role: StaffRole | 'none';
  permissionCount: number;
  summaryCards: OperatorSummaryCardDTO[];
  attentionItems: OperatorAttentionItem[];
  attentionCounts: {
    total: number;
    action_required: number;
    warning: number;
    info: number;
  };
  platformPosition: {
    totalOrganisations: number;
    withPartnerRelationship: number;
    suspendedPartnerRelationships: number;
    openSupportCases: number | null;
    pendingCommercialRequests: number | null;
    openIncidents: number | null;
    partnerOnboardingPaused: boolean | null;
  };
  syntheticDisclosureEn: string;
  syntheticDisclosureFr: string;
}

export interface OperatorOrganisationRowDTO {
  id: string;
  name: string;
  classification: OrganisationClassification;
  classificationLabelEn: string;
  classificationLabelFr: string;
  country: string;
  city: string;
  claimStatus: OrgClaimStatus;
  partnerRelationshipStatus: 'active' | 'none';
  partnerAccessStatus: ProjectedPartnerOperationalAccessStatus;
  activeMemberCount: number;
  suspendedMemberCount: number;
  activeRepCount: number;
  suspendedRepCount: number;
  revokedRepCount: number;
  attentionCount: number;
  highestSeverity: AttentionSeverity | null;
}

export interface OperatorOrganisationDirectoryFilters {
  query?: string;
  classification?: OrganisationClassification | 'all';
  claimStatus?: OrgClaimStatus | 'all';
  partnerFilter?: 'all' | 'partner_active' | 'partner_suspended' | 'non_partner';
}

export interface OperatorOrganisationDirectoryProjection {
  permitted: boolean;
  items: OperatorOrganisationRowDTO[];
  totalUnfiltered: number;
  totalFiltered: number;
  partnerRelationshipCount: number;
  suspendedPartnerCount: number;
  attentionTotal: number;
  classificationCounts: Record<OrganisationClassification, number>;
  canViewPartners: boolean;
  canViewAccounts: boolean;
  canReviewClaims: boolean;
  canManageAuthority: boolean;
  canAssistOnboarding: boolean;
}

export interface OperatorSafeRepresentativeDTO {
  roleTitle: string;
  authorityStatus: RepAuthorityStatus;
  canVerifyRecords: boolean;
  canIssueOffers: boolean;
  canManageRepresentatives: boolean;
  updatedAt: string;
}

export interface OperatorSafeClaimHistoryDTO {
  id: string;
  action: ClaimHistoryEntry['action'];
  date: string;
}

export interface OperatorSafeHistoryEntryDTO {
  id: string;
  kind: 'claim' | 'support' | 'audit';
  date: string;
  labelEn: string;
  labelFr: string;
  status?: string;
  reference: string;
}

export interface OperatorContextualActionDTO {
  id: string;
  labelEn: string;
  labelFr: string;
  descriptionEn: string;
  descriptionFr: string;
  destination: OperatorRoute | null;
  enabled: boolean;
  permissionNoteEn?: string;
  permissionNoteFr?: string;
}

export interface OperatorActivityMetricDTO {
  id: string;
  labelEn: string;
  labelFr: string;
  value: string | number;
  noteEn: string;
  noteFr: string;
}

export interface OperatorOrganisation360Projection {
  permitted: boolean;
  found: boolean;
  header: {
    id: string;
    name: string;
    classification: OrganisationClassification;
    classificationLabelEn: string;
    classificationLabelFr: string;
    claimStatus: OrgClaimStatus;
    country: string;
    city: string;
    partnerRelationshipStatus: 'active' | 'none';
    partnerAccessStatus: ProjectedPartnerOperationalAccessStatus;
    readOnly: boolean;
    roleLabelEn: string;
    roleLabelFr: string;
  } | null;
  tabs: {
    id: Organisation360TabId;
    labelEn: string;
    labelFr: string;
    permitted: boolean;
    permissionNoteEn?: string;
    permissionNoteFr?: string;
  }[];
  summary: {
    statusSummaryEn: string;
    statusSummaryFr: string;
    activeMemberCount: number;
    suspendedMemberCount: number;
    activeRepCount: number;
    suspendedRepCount: number;
    revokedRepCount: number;
    openSupportCaseCount: number | null;
    partnerNoteEn: string;
    partnerNoteFr: string;
  } | null;
  profile: {
    canonicalId: string;
    displayName: string;
    classificationLabelEn: string;
    classificationLabelFr: string;
    typeLabelEn: string;
    typeLabelFr: string;
    country: string;
    city: string;
    claimStatus: OrgClaimStatus;
    partnerRelationshipStatus: 'active' | 'none';
    partnerAccessStatus: ProjectedPartnerOperationalAccessStatus;
    claimHistory: OperatorSafeClaimHistoryDTO[];
    provenanceNoteEn: string;
    provenanceNoteFr: string;
  } | null;
  people: {
    activeMemberCount: number;
    suspendedMemberCount: number;
    memberRoles: { roleTitleEn: string; roleTitleFr: string; authorityStatus: RepAuthorityStatus }[];
    representatives: OperatorSafeRepresentativeDTO[];
    privacyNoteEn: string;
    privacyNoteFr: string;
  } | null;
  activity: {
    classification: OrganisationClassification;
    headingEn: string;
    headingFr: string;
    metrics: OperatorActivityMetricDTO[];
    privacyNoteEn: string;
    privacyNoteFr: string;
  } | null;
  history: {
    entries: OperatorSafeHistoryEntryDTO[];
    noteEn: string;
    noteFr: string;
  } | null;
  commercial: {
    available: boolean;
    statusLabelEn: string;
    statusLabelFr: string;
    pendingProposalCount: number | null;
    totalProposalCount: number | null;
    noteEn: string;
    noteFr: string;
  } | null;
  attentionItems: OperatorAttentionItem[];
  contextualActions: OperatorContextualActionDTO[];
  permissions: {
    canReviewClaim: boolean;
    canManageAuthority: boolean;
    canManagePartnerAccess: boolean;
    canAssistOnboarding: boolean;
    canViewSupport: boolean;
    canViewCommercial: boolean;
    canViewEvaluations: boolean;
  };
}

function roleLabelPair(role: StaffRole | null): [string, string] {
  if (role === 'admin') return ['Administrator', 'Administrateur'];
  if (role === 'support') return ['Support', 'Assistance'];
  if (role === 'commercial') return ['Commercial', 'Commercial'];
  return ['No operator role', 'Aucun rôle opérateur'];
}

function severityRank(s: AttentionSeverity): number {
  if (s === 'action_required') return 0;
  if (s === 'warning') return 1;
  return 2;
}

function getOrgMemberCounts(state: DemoState, orgId: string): {
  active: number;
  suspended: number;
  roles: { roleTitleEn: string; roleTitleFr: string; authorityStatus: RepAuthorityStatus }[];
} {
  const memberships = (state.institutional?.memberships ?? []).filter((m) => m.orgId === orgId);
  let active = 0;
  let suspended = 0;
  const roles: { roleTitleEn: string; roleTitleFr: string; authorityStatus: RepAuthorityStatus }[] = [];
  for (const m of memberships) {
    if (m.authorityStatus === 'active') active += 1;
    else suspended += 1;
    roles.push({
      roleTitleEn: m.roleTitleEn,
      roleTitleFr: m.roleTitleFr,
      authorityStatus: m.authorityStatus,
    });
  }
  return { active, suspended, roles };
}

function getOrgRepCounts(org: Organisation): { active: number; suspended: number; revoked: number } {
  let active = 0;
  let suspended = 0;
  let revoked = 0;
  for (const r of org.representatives) {
    if (r.authorityStatus === 'active') active += 1;
    else if (r.authorityStatus === 'suspended') suspended += 1;
    else revoked += 1;
  }
  return { active, suspended, revoked };
}

function deduplicateAttention(items: OperatorAttentionItem[]): OperatorAttentionItem[] {
  const seen = new Map<string, OperatorAttentionItem>();
  for (const item of items) {
    const existing = seen.get(item.dedupeKey);
    if (!existing || severityRank(item.severity) < severityRank(existing.severity)) {
      seen.set(item.dedupeKey, item);
    }
  }
  return Array.from(seen.values()).sort((a, b) => {
    const diff = severityRank(a.severity) - severityRank(b.severity);
    if (diff !== 0) return diff;
    return a.id.localeCompare(b.id);
  });
}

function buildAttentionItemsForState(state: DemoState, actor: PersonaId): OperatorAttentionItem[] {
  const items: OperatorAttentionItem[] = [];
  const canViewOrgs = canOperate(state, actor, 'organisations.view');
  const canReviewOrgs = canOperate(state, actor, 'organisations.review');
  const canManageAuth = canOperate(state, actor, 'organisations.authority');
  const canViewPartners = canOperate(state, actor, 'partners.view');
  const canManagePartners = canOperate(state, actor, 'partners.access');
  const canAssist = canOperate(state, actor, 'onboarding.assist');
  const canViewSupport = canOperate(state, actor, 'support.view');
  const canManageSupport = canOperate(state, actor, 'support.manage');
  const canViewCommercial = canOperate(state, actor, 'commercial.view');
  const canDecideCommercial = canOperate(state, actor, 'commercial.decide');
  const canViewHealth = canOperate(state, actor, 'health.view');
  const canManageHealth = canOperate(state, actor, 'health.manage');

  const ops = getOperatorOperations(state);
  const ext = getExtendedOperations(state);

  if (canViewOrgs) {
    for (const org of state.organisations) {
      const isPartner = hasPartnerRelationship(org);
      const classification = getOrganisationClassification(org);
      const [clsEn, clsFr] = [
        getOrganisationClassificationLabel(classification, 'en'),
        getOrganisationClassificationLabel(classification, 'fr'),
      ];

      // 1. Claims awaiting review (non-partner orgs only, matching domain rule).
      if (!isPartner && org.claimStatus === 'under_review') {
        items.push({
          id: `att-claim-${org.id}`,
          dedupeKey: `org:${org.id}:claim_under_review`,
          severity: 'action_required',
          category: 'org_claim',
          titleEn: `${org.name} — claim awaiting review`,
          titleFr: `${org.name} — demande en attente d’examen`,
          summaryEn: `${clsEn} claim is under review. Review evidence in Existing tools without altering customer records.`,
          summaryFr: `La demande (${clsFr}) est en examen. Examinez le dossier dans Outils existants sans modifier les données client.`,
          recordType: 'organisation',
          recordId: org.id,
          recordLabel: org.name,
          destination: { area: 'directory', segment: 'organisations', orgId: org.id, orgTab: 'profile' },
          destinationLabelEn: 'Open Organisation 360',
          destinationLabelFr: 'Ouvrir Organisation 360',
          permissionState: canReviewOrgs ? 'allowed' : 'read_only',
          permissionNoteEn: canReviewOrgs ? undefined : 'Read-only: requires organisations.review to decide.',
          permissionNoteFr: canReviewOrgs ? undefined : 'Lecture seule : requiert organisations.review pour décider.',
          syntheticSource: 'organisations.claimStatus',
        });
      }

      // 2. Onboarding/activation blocker: non-partner org whose claim is not approved or under review.
      const repCounts = getOrgRepCounts(org);
      const memCounts = getOrgMemberCounts(state, org.id);
      if (!isPartner && org.claimStatus !== 'approved' && org.claimStatus !== 'under_review') {
        items.push({
          id: `att-onboard-${org.id}`,
          dedupeKey: `org:${org.id}:onboarding_blocker`,
          severity: 'warning',
          category: 'onboarding_blocker',
          titleEn: `${org.name} — registration not active`,
          titleFr: `${org.name} — enregistrement non actif`,
          summaryEn: `${clsEn} claim status is ${org.claimStatus}. Onboarding assistance may be required.`,
          summaryFr: `Le statut de la demande (${clsFr}) est ${org.claimStatus}. Une aide à l’intégration peut être nécessaire.`,
          recordType: 'organisation',
          recordId: org.id,
          recordLabel: org.name,
          destination: { area: 'directory', segment: 'organisations', orgId: org.id, orgTab: 'summary' },
          destinationLabelEn: 'Open Organisation 360',
          destinationLabelFr: 'Ouvrir Organisation 360',
          permissionState: canAssist ? 'allowed' : 'read_only',
          permissionNoteEn: canAssist ? undefined : 'Read-only: requires onboarding.assist to open a support case.',
          permissionNoteFr: canAssist ? undefined : 'Lecture seule : requiert onboarding.assist pour ouvrir un dossier.',
          syntheticSource: 'organisations.claimStatus',
        });
      }

      // 2b. C01: Approved organisation with zero active authorised representatives (matches Onboarding canonical rule).
      if (org.claimStatus === 'approved' && repCounts.active === 0) {
        const hasSuspendedOnly = repCounts.suspended > 0 && repCounts.revoked === 0;
        const hasRevoked = repCounts.revoked > 0;
        const detailEn = hasSuspendedOnly
          ? `Approved ${clsEn.toLowerCase()} has no active representative (${repCounts.suspended} suspended).`
          : hasRevoked
            ? `Approved ${clsEn.toLowerCase()} has no active representative (${repCounts.revoked} revoked, ${repCounts.suspended} suspended).`
            : `Approved ${clsEn.toLowerCase()} has no delegated representative authority yet.`;
        const detailFr = hasSuspendedOnly
          ? `Cette organisation approuvée (${clsFr}) n’a aucun représentant actif (${repCounts.suspended} suspendu(s)).`
          : hasRevoked
            ? `Cette organisation approuvée (${clsFr}) n’a aucun représentant actif (${repCounts.revoked} révoqué(s), ${repCounts.suspended} suspendu(s)).`
            : `Cette organisation approuvée (${clsFr}) n’a aucune autorité de représentant déléguée.`;
        items.push({
          id: `att-no-rep-${org.id}`,
          dedupeKey: `org:${org.id}:authority_missing`,
          severity: 'warning',
          category: 'rep_authority',
          titleEn: `${org.name} — no active representative authority`,
          titleFr: `${org.name} — aucune autorité de représentant active`,
          summaryEn: detailEn,
          summaryFr: detailFr,
          recordType: 'organisation',
          recordId: org.id,
          recordLabel: org.name,
          destination: { area: 'directory', segment: 'organisations', orgId: org.id, orgTab: 'people' },
          destinationLabelEn: 'Inspect people & access',
          destinationLabelFr: 'Consulter personnes et accès',
          permissionState: isPartner ? 'read_only' : canManageAuth ? 'allowed' : 'read_only',
          permissionNoteEn: isPartner
            ? 'Partner-linked authority is managed outside Organisations claim/authority actions.'
            : canManageAuth
              ? undefined
              : 'Read-only: requires organisations.authority to delegate or restore.',
          permissionNoteFr: isPartner
            ? 'L’autorité liée à un partenaire est gérée hors des actions de demande/autorité Organisations.'
            : canManageAuth
              ? undefined
              : 'Lecture seule : requiert organisations.authority pour déléguer ou rétablir.',
          syntheticSource: 'organisations.claimStatus / organisations.representatives',
        });
      }

      // 3. Representative authority / membership suspensions when not already captured only by authority_missing.
      if ((repCounts.suspended > 0 && repCounts.active > 0) || memCounts.suspended > 0) {
        items.push({
          id: `att-auth-${org.id}`,
          dedupeKey: `org:${org.id}:authority_suspended`,
          severity: 'warning',
          category: 'rep_authority',
          titleEn: `${org.name} — suspended authority or membership`,
          titleFr: `${org.name} — autorité ou adhésion suspendue`,
          summaryEn: `${repCounts.suspended} suspended representative(s) and ${memCounts.suspended} suspended membership(s).`,
          summaryFr: `${repCounts.suspended} représentant(s) suspendu(s) et ${memCounts.suspended} adhésion(s) suspendue(s).`,
          recordType: 'organisation',
          recordId: org.id,
          recordLabel: org.name,
          destination: { area: 'directory', segment: 'organisations', orgId: org.id, orgTab: 'people' },
          destinationLabelEn: 'Inspect people & access',
          destinationLabelFr: 'Consulter personnes et accès',
          permissionState: isPartner ? 'read_only' : canManageAuth ? 'allowed' : 'read_only',
          permissionNoteEn: isPartner
            ? 'Partner-linked authority is managed from Existing tools → Partners.'
            : canManageAuth
              ? undefined
              : 'Read-only: requires organisations.authority to modify.',
          permissionNoteFr: isPartner
            ? 'L’autorité liée à un partenaire est gérée depuis Outils existants → Partenaires.'
            : canManageAuth
              ? undefined
              : 'Lecture seule : requiert organisations.authority pour modifier.',
          syntheticSource: 'organisations.representatives / institutional.memberships',
        });
      }

      // 4. Permitted partner access indicator (attached to canonical orgId, never duplicated).
      if (isPartner && canViewPartners && isPartnerOperationalAccessBlocked(state, org.id)) {
        items.push({
          id: `att-partner-${org.id}`,
          dedupeKey: `org:${org.id}:partner_suspended`,
          severity: 'action_required',
          category: 'partner_access',
          titleEn: `${org.name} — partner access suspended`,
          titleFr: `${org.name} — accès partenaire suspendu`,
          summaryEn: `Operational partner access is suspended for this ${clsEn.toLowerCase()}. Directory claim status remains ${org.claimStatus}.`,
          summaryFr: `L’accès opérationnel partenaire est suspendu pour cette organisation (${clsFr}). Le statut annuaire reste ${org.claimStatus}.`,
          recordType: 'partner_relationship',
          recordId: org.id,
          recordLabel: org.name,
          destination: { area: 'directory', segment: 'organisations', orgId: org.id, orgTab: 'summary' },
          destinationLabelEn: 'Open Organisation 360',
          destinationLabelFr: 'Ouvrir Organisation 360',
          permissionState: canManagePartners ? 'allowed' : 'read_only',
          permissionNoteEn: canManagePartners ? undefined : 'Read-only: requires partners.access to restore.',
          permissionNoteFr: canManagePartners ? undefined : 'Lecture seule : requiert partners.access pour rétablir.',
          syntheticSource: 'operatorOps.extended.partnerAccessSuspended',
        });
      }
    }
  }

  // 5. Related support matters (metadata only — no private note bodies).
  if (canViewSupport) {
    for (const c of ext.cases) {
      if (c.status === 'resolved') continue;
      const linkedOrgId = c.organisationId ?? c.partnerOrgId;
      const linkedOrg = linkedOrgId ? state.organisations.find((o) => o.id === linkedOrgId) : undefined;
      const dest: OperatorRoute =
        linkedOrg && canViewOrgs
          ? { area: 'directory', segment: 'organisations', orgId: linkedOrg.id, orgTab: 'history' }
          : { area: 'existing', legacyTab: 'support' };
      items.push({
        id: `att-case-${c.id}`,
        dedupeKey: `case:${c.id}:open`,
        severity: c.status === 'escalated' ? 'action_required' : 'warning',
        category: 'support_case',
        titleEn: `${c.id} — ${c.titleEn}`,
        titleFr: `${c.id} — ${c.titleFr}`,
        summaryEn: `Status: ${c.status} · Priority: ${c.priority} · Category: ${c.category}.`,
        summaryFr: `Statut : ${c.status} · Priorité : ${c.priority} · Catégorie : ${c.category}.`,
        recordType: 'support_case',
        recordId: c.id,
        recordLabel: linkedOrg ? `${c.id} · ${linkedOrg.name}` : c.id,
        destination: dest,
        destinationLabelEn: linkedOrg && canViewOrgs ? 'Open linked Organisation 360' : 'Open Support tool',
        destinationLabelFr: linkedOrg && canViewOrgs ? 'Ouvrir Organisation 360 lié' : 'Ouvrir Outil d’assistance',
        permissionState: canManageSupport ? 'allowed' : 'read_only',
        permissionNoteEn: canManageSupport ? undefined : 'Read-only: requires support.manage to update.',
        permissionNoteFr: canManageSupport ? undefined : 'Lecture seule : requiert support.manage pour modifier.',
        syntheticSource: 'operatorOps.extended.cases',
      });
    }
  }

  // 6. Pending commercial proposals (metadata only, proposals only).
  if (canViewCommercial) {
    for (const req of ext.commercialRequests) {
      if (req.status !== 'pending') continue;
      const org = state.organisations.find((o) => o.id === req.organisationId);
      items.push({
        id: `att-com-${req.id}`,
        dedupeKey: `commercial:${req.id}:pending`,
        severity: 'info',
        category: 'commercial_request',
        titleEn: `${req.id} — pending proposal${org ? ` (${org.name})` : ''}`,
        titleFr: `${req.id} — proposition en attente${org ? ` (${org.name})` : ''}`,
        summaryEn: 'Proposal only. Core access stays free; no payment or invoice is created.',
        summaryFr: 'Proposition uniquement. L’accès de base reste gratuit ; aucun paiement ni facture.',
        recordType: 'commercial_request',
        recordId: req.id,
        recordLabel: org ? `${req.id} · ${org.name}` : req.id,
        destination: { area: 'existing', legacyTab: 'catalogue' },
        destinationLabelEn: 'Open Commercial tool',
        destinationLabelFr: 'Ouvrir outil Commercial',
        permissionState: canDecideCommercial ? 'allowed' : 'read_only',
        permissionNoteEn: canDecideCommercial ? undefined : 'Read-only: requires commercial.decide to respond.',
        permissionNoteFr: canDecideCommercial ? undefined : 'Lecture seule : requiert commercial.decide pour répondre.',
        syntheticSource: 'operatorOps.extended.commercialRequests',
      });
    }
  }

  // 7. Simulated unresolved incidents (clearly labelled synthetic).
  if (canViewHealth) {
    for (const inc of ops.incidents) {
      if (inc.status === 'resolved') continue;
      items.push({
        id: `att-inc-${inc.id}`,
        dedupeKey: `incident:${inc.id}:unresolved`,
        severity: 'info',
        category: 'incident',
        titleEn: `${inc.id} — ${inc.titleEn}`,
        titleFr: `${inc.id} — ${inc.titleFr}`,
        summaryEn: `Simulated incident register (${inc.status}). Not live monitoring.`,
        summaryFr: `Registre d’incidents simulés (${inc.status}). Aucune surveillance réelle.`,
        recordType: 'incident',
        recordId: inc.id,
        recordLabel: inc.id,
        destination: { area: 'existing', legacyTab: 'health' },
        destinationLabelEn: 'Open Health & release tool',
        destinationLabelFr: 'Ouvrir outil Santé et version',
        permissionState: canManageHealth ? 'allowed' : 'read_only',
        permissionNoteEn: canManageHealth ? undefined : 'Read-only: requires health.manage to update.',
        permissionNoteFr: canManageHealth ? undefined : 'Lecture seule : requiert health.manage pour modifier.',
        syntheticSource: 'operatorOps.incidents',
      });
    }
  }

  return deduplicateAttention(items);
}

export function projectOperatorShell(state: DemoState, actor: PersonaId): OperatorShellProjection {
  const role = operatorRole(state, actor);
  const perms = operatorPermissions(state, actor);
  const allowedLegacyTabs = getAllowedLegacyTabs(state, actor);
  const [roleLabelEn, roleLabelFr] = roleLabelPair(role);
  const person = actor !== 'visitor' ? state.people[actor] : undefined;
  const isOperatorActive = isOperatorPersona(actor) && role !== null;

  const areas: OperatorShellAreaDTO[] = ALTERNATIVE_B_AREAS.map((area) => {
    const permitted = !isOperatorActive
      ? false
      : area.transitional
        ? allowedLegacyTabs.length > 0
        : area.phase1Active
          ? !area.requiredPermission || canOperate(state, actor, area.requiredPermission)
          : false;
    return {
      id: area.id,
      labelEn: area.en,
      labelFr: area.fr,
      phase1Active: area.phase1Active,
      transitional: Boolean(area.transitional),
      permitted,
      deferredNoteEn: area.deferredNoteEn,
      deferredNoteFr: area.deferredNoteFr,
    };
  });

  return {
    actorId: actor,
    displayName: person?.fullName ?? actor,
    role: role ?? 'none',
    roleLabelEn,
    roleLabelFr,
    permissionCount: perms.length,
    hasAnyPermission: allowedLegacyTabs.length > 0,
    isOperatorActive,
    areas,
    allowedLegacyTabs,
    syntheticNoticeEn: 'Synthetic prototype · Browser-local demo personas · Not production authentication or security enforcement.',
    syntheticNoticeFr: 'Prototype synthétique · Personas de démo locaux · Aucune authentification ni sécurité de production.',
  };
}

export function projectOperatorOverview(state: DemoState, actor: PersonaId): OperatorOverviewProjection {
  const role = operatorRole(state, actor);
  const perms = operatorPermissions(state, actor);
  const canViewOverview = canOperate(state, actor, 'overview.view');
  const syntheticDisclosureEn =
    'All figures and alerts come from local synthetic prototype state only. No live telemetry, billing, or customer data is connected.';
  const syntheticDisclosureFr =
    'Tous les chiffres et alertes proviennent uniquement de l’état synthétique local du prototype. Aucune télémétrie, facturation ni donnée client réelle n’est connectée.';

  if (!canViewOverview) {
    return {
      permitted: false,
      role: role ?? 'none',
      permissionCount: perms.length,
      summaryCards: [],
      attentionItems: [],
      attentionCounts: { total: 0, action_required: 0, warning: 0, info: 0 },
      platformPosition: {
        totalOrganisations: 0,
        withPartnerRelationship: 0,
        suspendedPartnerRelationships: 0,
        openSupportCases: null,
        pendingCommercialRequests: null,
        openIncidents: null,
        partnerOnboardingPaused: null,
      },
      syntheticDisclosureEn,
      syntheticDisclosureFr,
    };
  }

  const canViewOrgs = canOperate(state, actor, 'organisations.view');
  const canViewPartners = canOperate(state, actor, 'partners.view');
  const canViewSupport = canOperate(state, actor, 'support.view');
  const canViewCommercial = canOperate(state, actor, 'commercial.view');
  const canViewHealth = canOperate(state, actor, 'health.view');
  const canViewConfig = canOperate(state, actor, 'configuration.view');

  const ops = getOperatorOperations(state);
  const ext = getExtendedOperations(state);

  // Deduplicated canonical organisation counts — a partner org is counted ONCE in totalOrganisations.
  const totalOrgs = canViewOrgs ? state.organisations.length : 0;
  const partnerOrgs = canViewOrgs ? state.organisations.filter(hasPartnerRelationship) : [];
  const suspendedPartnerCount =
    canViewOrgs && canViewPartners
      ? partnerOrgs.filter((o) => isPartnerOperationalAccessBlocked(state, o.id)).length
      : 0;
  const openSupportCases = canViewSupport ? ext.cases.filter((c) => c.status !== 'resolved').length : null;
  const pendingCommercial = canViewCommercial
    ? ext.commercialRequests.filter((r) => r.status === 'pending').length
    : null;
  const openIncidents = canViewHealth ? ops.incidents.filter((i) => i.status !== 'resolved').length : null;
  const partnerOnboardingPaused = canViewConfig ? ext.partnerOnboardingPaused : null;

  const attentionItems = buildAttentionItemsForState(state, actor);
  const attentionCounts = {
    total: attentionItems.length,
    action_required: attentionItems.filter((i) => i.severity === 'action_required').length,
    warning: attentionItems.filter((i) => i.severity === 'warning').length,
    info: attentionItems.filter((i) => i.severity === 'info').length,
  };

  const summaryCards: OperatorSummaryCardDTO[] = [];

  if (canViewOrgs) {
    summaryCards.push({
      id: 'card-organisations',
      labelEn: 'Canonical organisations',
      labelFr: 'Organisations canoniques',
      value: totalOrgs,
      hintEn: `${partnerOrgs.length} also hold a partner relationship (not double-counted).`,
      hintFr: `${partnerOrgs.length} détiennent aussi une relation partenaire (non comptées en double).`,
      tone: 'neutral',
      destination: { area: 'directory', segment: 'organisations' },
    });
    const underReview = state.organisations.filter(
      (o) => !hasPartnerRelationship(o) && o.claimStatus === 'under_review'
    ).length;
    summaryCards.push({
      id: 'card-claims',
      labelEn: 'Claims awaiting review',
      labelFr: 'Demandes en attente d’examen',
      value: underReview,
      hintEn: 'Non-partner directory claims requiring operator review.',
      hintFr: 'Demandes d’annuaire hors partenaires nécessitant un examen.',
      tone: underReview > 0 ? 'warn' : 'ok',
      destination: { area: 'directory', segment: 'organisations' },
    });
  }

  if (canViewPartners && canViewOrgs) {
    summaryCards.push({
      id: 'card-partners',
      labelEn: 'Active partner relationships',
      labelFr: 'Relations partenaires actives',
      value: `${partnerOrgs.length} · ${suspendedPartnerCount} suspended`,
      hintEn: 'Attached to canonical organisation records.',
      hintFr: 'Rattachées aux fiches d’organisations canoniques.',
      tone: suspendedPartnerCount > 0 ? 'warn' : 'neutral',
      destination: { area: 'existing', legacyTab: 'partners' },
    });
  }

  if (openSupportCases !== null) {
    summaryCards.push({
      id: 'card-support',
      labelEn: 'Open support cases',
      labelFr: 'Dossiers d’assistance ouverts',
      value: openSupportCases,
      hintEn: 'Metadata only; managed in Existing tools → Support.',
      hintFr: 'Métadonnées uniquement ; gérés dans Outils existants → Assistance.',
      tone: ext.cases.some((c) => c.status === 'escalated')
        ? 'danger'
        : openSupportCases > 0
          ? 'warn'
          : 'ok',
      destination: { area: 'existing', legacyTab: 'support' },
    });
  }

  if (pendingCommercial !== null) {
    summaryCards.push({
      id: 'card-commercial',
      labelEn: 'Pending proposals',
      labelFr: 'Propositions en attente',
      value: pendingCommercial,
      hintEn: 'Proposals only. No billing, payments, or entitlements.',
      hintFr: 'Propositions uniquement. Aucune facturation, paiement ni droit.',
      tone: pendingCommercial > 0 ? 'warn' : 'ok',
      destination: { area: 'existing', legacyTab: 'catalogue' },
    });
  }

  if (openIncidents !== null) {
    summaryCards.push({
      id: 'card-incidents',
      labelEn: 'Simulated incidents',
      labelFr: 'Incidents simulés',
      value: openIncidents,
      hintEn: 'Synthetic register only — not live monitoring.',
      hintFr: 'Registre synthétique uniquement — aucune surveillance réelle.',
      tone: openIncidents > 0 ? 'warn' : 'ok',
      destination: { area: 'existing', legacyTab: 'health' },
    });
  }

  return {
    permitted: true,
    role: role ?? 'none',
    permissionCount: perms.length,
    summaryCards,
    attentionItems,
    attentionCounts,
    platformPosition: {
      totalOrganisations: totalOrgs,
      withPartnerRelationship: partnerOrgs.length,
      suspendedPartnerRelationships: suspendedPartnerCount,
      openSupportCases,
      pendingCommercialRequests: pendingCommercial,
      openIncidents,
      partnerOnboardingPaused,
    },
    syntheticDisclosureEn,
    syntheticDisclosureFr,
  };
}

export function projectOrganisationDirectory(
  state: DemoState,
  actor: PersonaId,
  filters: OperatorOrganisationDirectoryFilters = {}
): OperatorOrganisationDirectoryProjection {
  const canViewOrgs = canOperate(state, actor, 'organisations.view');
  const emptyCounts: Record<OrganisationClassification, number> = {
    employer: 0,
    academic: 0,
    procurement: 0,
    bidder: 0,
    recruitment: 0,
  };
  if (!canViewOrgs) {
    return {
      permitted: false,
      items: [],
      totalUnfiltered: 0,
      totalFiltered: 0,
      partnerRelationshipCount: 0,
      suspendedPartnerCount: 0,
      attentionTotal: 0,
      classificationCounts: emptyCounts,
      canViewPartners: false,
      canViewAccounts: false,
      canReviewClaims: false,
      canManageAuthority: false,
      canAssistOnboarding: false,
    };
  }

  const allAttention = buildAttentionItemsForState(state, actor);
  const canViewPartners = canOperate(state, actor, 'partners.view');
  const classificationCounts: Record<OrganisationClassification, number> = { ...emptyCounts };

  const allRows: OperatorOrganisationRowDTO[] = state.organisations.map((org) => {
    const classification = getOrganisationClassification(org);
    classificationCounts[classification] += 1;
    const isPartner = hasPartnerRelationship(org);
    const mem = getOrgMemberCounts(state, org.id);
    const rep = getOrgRepCounts(org);
    const orgAttention = allAttention.filter(
      (i) => (i.recordType === 'organisation' || i.recordType === 'partner_relationship') && i.recordId === org.id
    );
    const highestSeverity = orgAttention.length > 0 ? orgAttention[0].severity : null;
    return {
      id: org.id,
      name: org.name,
      classification,
      classificationLabelEn: getOrganisationClassificationLabel(classification, 'en'),
      classificationLabelFr: getOrganisationClassificationLabel(classification, 'fr'),
      country: org.country,
      city: org.city,
      claimStatus: org.claimStatus,
      partnerRelationshipStatus: isPartner ? 'active' : 'none',
      partnerAccessStatus: projectPartnerAccessStatus(state, org, canViewPartners),
      activeMemberCount: mem.active,
      suspendedMemberCount: mem.suspended,
      activeRepCount: rep.active,
      suspendedRepCount: rep.suspended,
      revokedRepCount: rep.revoked,
      attentionCount: orgAttention.length,
      highestSeverity,
    };
  });

  const q = (filters.query ?? '').trim().toLowerCase();
  const clsFilter = filters.classification ?? 'all';
  const claimFilter = filters.claimStatus ?? 'all';
  const partnerFilter = filters.partnerFilter ?? 'all';

  const filtered = allRows.filter((row) => {
    if (clsFilter !== 'all' && row.classification !== clsFilter) return false;
    if (claimFilter !== 'all' && row.claimStatus !== claimFilter) return false;
    if (partnerFilter === 'partner_active' && row.partnerRelationshipStatus !== 'active') return false;
    if (partnerFilter === 'partner_suspended' && (!canViewPartners || row.partnerAccessStatus !== 'suspended')) return false;
    if (partnerFilter === 'non_partner' && row.partnerRelationshipStatus !== 'none') return false;
    if (q) {
      const hay = `${row.name} ${row.id} ${row.city} ${row.country} ${row.classificationLabelEn} ${row.classificationLabelFr}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return {
    permitted: true,
    items: filtered.sort((a, b) => a.name.localeCompare(b.name)),
    totalUnfiltered: allRows.length,
    totalFiltered: filtered.length,
    partnerRelationshipCount: allRows.filter((r) => r.partnerRelationshipStatus === 'active').length,
    suspendedPartnerCount: allRows.filter((r) => r.partnerAccessStatus === 'suspended').length,
    attentionTotal: allRows.reduce((sum, r) => sum + r.attentionCount, 0),
    classificationCounts,
    canViewPartners,
    canViewAccounts: canOperate(state, actor, 'accounts.view'),
    canReviewClaims: canOperate(state, actor, 'organisations.review'),
    canManageAuthority: canOperate(state, actor, 'organisations.authority'),
    canAssistOnboarding: canOperate(state, actor, 'onboarding.assist'),
  };
}

function buildOrgActivityMetrics(
  state: DemoState,
  org: Organisation,
  classification: OrganisationClassification,
  canViewEvaluations: boolean
): { headingEn: string; headingFr: string; metrics: OperatorActivityMetricDTO[] } {
  const postings = (state.opportunityHub?.postings ?? []).filter((p) => p.orgId === org.id);
  const published = postings.filter((p) => p.status === 'published').length;
  const draft = postings.filter((p) => p.status === 'draft').length;
  const closed = postings.filter((p) => p.status === 'closed').length;
  const postingIds = new Set(postings.map((p) => p.id));
  const applicationCount = (state.opportunityHub?.applications ?? []).filter((a) =>
    postingIds.has(a.postingId)
  ).length;
  const partnerBatches = hasPartnerRelationship(org)
    ? state.partnerBatches.filter((b) => b.partnerOrgId === org.id).length
    : 0;
  const partnerDrafts = hasPartnerRelationship(org)
    ? state.partnerDrafts.filter((d) => d.partnerOrgId === org.id).length
    : 0;

  if (classification === 'academic') {
    const reqs = (state.institutional?.credentialRequests ?? []).filter((r) => r.institutionOrgId === org.id);
    const pendingReqs = reqs.filter((r) => r.status === 'pending').length;
    const confirmedReqs = reqs.filter((r) => r.status === 'verified').length;
    return {
      headingEn: 'Academic activity (aggregates only)',
      headingFr: 'Activité académique (agrégats uniquement)',
      metrics: [
        {
          id: 'cred-reqs-total',
          labelEn: 'Verification requests',
          labelFr: 'Demandes de vérification',
          value: reqs.length,
          noteEn: 'Aggregate count only; no holder identities or documents.',
          noteFr: 'Comptage agrégé uniquement ; aucune identité ni document.',
        },
        {
          id: 'cred-reqs-pending',
          labelEn: 'Pending requests',
          labelFr: 'Demandes en attente',
          value: pendingReqs,
          noteEn: 'Managed by the institution inside its academic workspace.',
          noteFr: 'Gérées par l’établissement dans son espace académique.',
        },
        {
          id: 'cred-reqs-confirmed',
          labelEn: 'Confirmed requests',
          labelFr: 'Demandes confirmées',
          value: confirmedReqs,
          noteEn: 'Operators cannot edit credential standing or evidence.',
          noteFr: 'Les opérateurs ne modifient pas le statut ni les preuves.',
        },
      ],
    };
  }

  if (classification === 'procurement') {
    const evalAssignments = canViewEvaluations
      ? (state.evaluation?.assignments ?? []).filter((a) => a.buyerOrgId === org.id).length
      : null;
    return {
      headingEn: 'Procurement participation (metadata aggregates only)',
      headingFr: 'Participation achats (métadonnées agrégées uniquement)',
      metrics: [
        {
          id: 'proc-evals',
          labelEn: 'Evaluation assignments',
          labelFr: 'Missions d’évaluation',
          value: evalAssignments === null ? 'Restricted' : evalAssignments,
          noteEn:
            evalAssignments === null
              ? 'Requires evaluations.view for metadata counts. No bids, rubrics or scores shown.'
              : 'Count only. No bid contents, scores, rankings or rubrics exposed.',
          noteFr:
            evalAssignments === null
              ? 'Requiert evaluations.view pour les comptages. Aucune offre, grille ni note affichée.'
              : 'Comptage uniquement. Aucun contenu d’offre, score, classement ni grille.',
        },
        {
          id: 'proc-postings',
          labelEn: 'Published opportunities',
          labelFr: 'Opportunités publiées',
          value: published,
          noteEn: `${draft} draft · ${closed} closed.`,
          noteFr: `${draft} brouillon(s) · ${closed} clôturée(s).`,
        },
      ],
    };
  }

  if (classification === 'bidder') {
    return {
      headingEn: 'Bidder participation (safe metadata only)',
      headingFr: 'Participation soumissionnaire (métadonnées sûres uniquement)',
      metrics: [
        {
          id: 'bid-postings',
          labelEn: 'Opportunity postings',
          labelFr: 'Annonces d’opportunité',
          value: postings.length,
          noteEn: 'Bidder organisations typically participate without publishing open calls.',
          noteFr: 'Les soumissionnaires participent généralement sans publier d’appels ouverts.',
        },
        {
          id: 'bid-partner-rel',
          labelEn: 'Partner relationship',
          labelFr: 'Relation partenaire',
          value: hasPartnerRelationship(org) ? 'Active' : 'None',
          noteEn: 'Bid strategies, nominees, documents, scores and reports are never visible to operators.',
          noteFr: 'Les stratégies, candidats, documents, scores et rapports ne sont jamais visibles.',
        },
      ],
    };
  }

  if (classification === 'recruitment') {
    const metrics: OperatorActivityMetricDTO[] = [
      {
        id: 'rec-published',
        labelEn: 'Published opportunities',
        labelFr: 'Opportunités publiées',
        value: published,
        noteEn: `${draft} draft · ${closed} closed.`,
        noteFr: `${draft} brouillon(s) · ${closed} clôturée(s).`,
      },
      {
        id: 'rec-apps',
        labelEn: 'Received applications (aggregate)',
        labelFr: 'Candidatures reçues (agrégat)',
        value: applicationCount,
        noteEn: 'Count only; no candidate lists or confidential client identities.',
        noteFr: 'Comptage uniquement ; aucune liste de candidats ni identité client confidentielle.',
      },
    ];
    if (hasPartnerRelationship(org)) {
      metrics.push({
        id: 'rec-partner-batches',
        labelEn: 'Partner dataset batches',
        labelFr: 'Lots partenaires',
        value: partnerBatches,
        noteEn: `${partnerDrafts} aggregate draft(s). Candidate draft contents remain hidden.`,
        noteFr: `${partnerDrafts} brouillon(s) agrégé(s). Le contenu des brouillons reste masqué.`,
      });
    }
    return {
      headingEn: 'Recruitment agency activity (aggregates only)',
      headingFr: 'Activité d’agence de recrutement (agrégats uniquement)',
      metrics,
    };
  }

  // Employer default
  return {
    headingEn: 'Employer activity (aggregates only)',
    headingFr: 'Activité employeur (agrégats uniquement)',
    metrics: [
      {
        id: 'emp-published',
        labelEn: 'Published opportunities',
        labelFr: 'Opportunités publiées',
        value: published,
        noteEn: `${draft} draft · ${closed} closed.`,
        noteFr: `${draft} brouillon(s) · ${closed} clôturée(s).`,
      },
      {
        id: 'emp-apps',
        labelEn: 'Received applications (aggregate)',
        labelFr: 'Candidatures reçues (agrégat)',
        value: applicationCount,
        noteEn: 'Count only; individual applicant records remain customer-owned.',
        noteFr: 'Comptage uniquement ; les dossiers candidats restent gérés par le client.',
      },
    ],
  };
}

export function projectOrganisation360(
  state: DemoState,
  actor: PersonaId,
  orgId: string
): OperatorOrganisation360Projection {
  const canViewOrgs = canOperate(state, actor, 'organisations.view');
  const permissions = {
    canReviewClaim: canOperate(state, actor, 'organisations.review'),
    canManageAuthority: canOperate(state, actor, 'organisations.authority'),
    canManagePartnerAccess: canOperate(state, actor, 'partners.access'),
    canAssistOnboarding: canOperate(state, actor, 'onboarding.assist'),
    canViewSupport: canOperate(state, actor, 'support.view'),
    canViewCommercial: canOperate(state, actor, 'commercial.view'),
    canViewEvaluations: canOperate(state, actor, 'evaluations.view'),
  };

  if (!canViewOrgs) {
    return {
      permitted: false,
      found: false,
      header: null,
      tabs: [],
      summary: null,
      profile: null,
      people: null,
      activity: null,
      history: null,
      commercial: null,
      attentionItems: [],
      contextualActions: [],
      permissions,
    };
  }

  const org = state.organisations.find((o) => o.id === orgId);
  if (!org) {
    return {
      permitted: true,
      found: false,
      header: null,
      tabs: [],
      summary: null,
      profile: null,
      people: null,
      activity: null,
      history: null,
      commercial: null,
      attentionItems: [],
      contextualActions: [],
      permissions,
    };
  }

  const role = operatorRole(state, actor);
  const [roleLabelEn, roleLabelFr] = roleLabelPair(role);
  const classification = getOrganisationClassification(org);
  const classificationLabelEn = getOrganisationClassificationLabel(classification, 'en');
  const classificationLabelFr = getOrganisationClassificationLabel(classification, 'fr');
  const isPartner = hasPartnerRelationship(org);
  const canViewPartners = canOperate(state, actor, 'partners.view');
  const canViewAudit = canOperate(state, actor, 'audit.view');
  const partnerAccessStatus = projectPartnerAccessStatus(state, org, canViewPartners);
  const mem = getOrgMemberCounts(state, org.id);
  const rep = getOrgRepCounts(org);
  const ops = getOperatorOperations(state);
  const ext = getExtendedOperations(state);
  const readOnly =
    isPartner
      ? !permissions.canManagePartnerAccess && !permissions.canAssistOnboarding
      : !permissions.canReviewClaim && !permissions.canManageAuthority && !permissions.canAssistOnboarding;

  const tabs = ORGANISATION_360_TABS.map((t) => {
    const permitted = !t.requiredPermission || canOperate(state, actor, t.requiredPermission);
    return {
      id: t.id,
      labelEn: t.en,
      labelFr: t.fr,
      permitted,
      permissionNoteEn: permitted ? undefined : `Requires ${t.requiredPermission}.`,
      permissionNoteFr: permitted ? undefined : `Requiert ${t.requiredPermission}.`,
    };
  });

  const attentionItems = buildAttentionItemsForState(state, actor).filter(
    (item) =>
      ((item.recordType === 'organisation' || item.recordType === 'partner_relationship') &&
        item.recordId === org.id) ||
      (item.recordType === 'support_case' &&
        ext.cases.some((c) => c.id === item.recordId && (c.organisationId === org.id || c.partnerOrgId === org.id))) ||
      (item.recordType === 'commercial_request' &&
        ext.commercialRequests.some((r) => r.id === item.recordId && r.organisationId === org.id))
  );

  const openSupportCases = permissions.canViewSupport
    ? ext.cases.filter((c) => c.status !== 'resolved' && (c.organisationId === org.id || c.partnerOrgId === org.id))
    : null;

  // Safe claim history (no claimEvidenceNote, no appealNote, no claimDeclineReason raw strings).
  const claimHistory: OperatorSafeClaimHistoryDTO[] = (org.claimHistory ?? []).map((h) => ({
    id: h.id,
    action: h.action,
    date: h.date,
  }));

  const historyEntries: OperatorSafeHistoryEntryDTO[] = [
    ...claimHistory.map((h) => ({
      id: `claim-${h.id}`,
      kind: 'claim' as const,
      date: h.date,
      labelEn: `Directory claim: ${h.action}`,
      labelFr: `Demande d’annuaire : ${h.action}`,
      status: h.action,
      reference: org.id,
    })),
    ...(permissions.canViewSupport
      ? ext.cases
          .filter((c) => c.organisationId === org.id || c.partnerOrgId === org.id)
          .map((c) => ({
            id: `case-${c.id}`,
            kind: 'support' as const,
            date: c.createdAt,
            labelEn: `${c.id} · ${c.titleEn}`,
            labelFr: `${c.id} · ${c.titleFr}`,
            status: c.status,
            reference: c.id,
          }))
      : []),
    ...(canViewAudit
      ? ops.audit
          .filter((a) => a.target === org.id || a.target.includes(org.id))
          .map((a) => ({
            id: `audit-${a.id}`,
            kind: 'audit' as const,
            date: a.date,
            labelEn: `Operator audit: ${a.action}`,
            labelFr: `Audit opérateur : ${a.action}`,
            status: a.outcome,
            reference: a.id,
          }))
      : []),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const activityMeta = buildOrgActivityMetrics(state, org, classification, permissions.canViewEvaluations);

  const orgCommercialRequests = permissions.canViewCommercial
    ? ext.commercialRequests.filter((r) => r.organisationId === org.id)
    : null;

  const contextualActions: OperatorContextualActionDTO[] = [];
  if (isPartner) {
    contextualActions.push({
      id: 'act-open-partner',
      labelEn: 'Open Partner tools',
      labelFr: 'Ouvrir les outils partenaires',
      descriptionEn: 'Manage partner operational access in the preserved Existing tools view.',
      descriptionFr: 'Gérez l’accès opérationnel partenaire dans Outils existants.',
      destination: canOperate(state, actor, 'partners.view') ? { area: 'existing', legacyTab: 'partners' } : null,
      enabled: canOperate(state, actor, 'partners.view'),
      permissionNoteEn: canOperate(state, actor, 'partners.view')
        ? undefined
        : 'Requires partners.view.',
      permissionNoteFr: canOperate(state, actor, 'partners.view')
        ? undefined
        : 'Requiert partners.view.',
    });
  } else {
    contextualActions.push({
      id: 'act-open-org-legacy',
      labelEn: 'Open Organisation & authority tools',
      labelFr: 'Ouvrir les outils organisation et autorité',
      descriptionEn: 'Review claims or representative authority using existing guarded commands.',
      descriptionFr: 'Examinez les demandes ou l’autorité des représentants via les commandes existantes.',
      destination: { area: 'existing', legacyTab: 'organisations' },
      enabled: permissions.canReviewClaim || permissions.canManageAuthority,
      permissionNoteEn:
        permissions.canReviewClaim || permissions.canManageAuthority
          ? undefined
          : 'Read-only: requires organisations.review or organisations.authority to act.',
      permissionNoteFr:
        permissions.canReviewClaim || permissions.canManageAuthority
          ? undefined
          : 'Lecture seule : requiert organisations.review ou organisations.authority pour agir.',
    });
  }

  contextualActions.push({
    id: 'act-open-onboarding',
    labelEn: 'Open Onboarding tools',
    labelFr: 'Ouvrir les outils d’intégration',
    descriptionEn: 'View onboarding stages or open an assisted support case.',
    descriptionFr: 'Consultez les étapes d’intégration ou ouvrez un dossier d’assistance.',
    destination: canOperate(state, actor, 'onboarding.view') ? { area: 'existing', legacyTab: 'onboarding' } : null,
    enabled: canOperate(state, actor, 'onboarding.view'),
    permissionNoteEn: canOperate(state, actor, 'onboarding.view')
      ? undefined
      : 'Requires onboarding.view.',
    permissionNoteFr: canOperate(state, actor, 'onboarding.view')
      ? undefined
      : 'Requiert onboarding.view.',
  });

  if (permissions.canViewSupport) {
    contextualActions.push({
      id: 'act-open-support',
      labelEn: 'Open Support tools',
      labelFr: 'Ouvrir les outils d’assistance',
      descriptionEn: 'Inspect or update permitted support cases linked to platform operations.',
      descriptionFr: 'Consultez ou mettez à jour les dossiers d’assistance autorisés.',
      destination: { area: 'existing', legacyTab: 'support' },
      enabled: true,
    });
  }

  return {
    permitted: true,
    found: true,
    header: {
      id: org.id,
      name: org.name,
      classification,
      classificationLabelEn,
      classificationLabelFr,
      claimStatus: org.claimStatus,
      country: org.country,
      city: org.city,
      partnerRelationshipStatus: isPartner ? 'active' : 'none',
      partnerAccessStatus,
      readOnly,
      roleLabelEn,
      roleLabelFr,
    },
    tabs,
    summary: {
      statusSummaryEn: `${classificationLabelEn} · Directory claim ${org.claimStatus}${isPartner ? ` · Partner relationship active (${formatPartnerAccessStatusLabel(partnerAccessStatus, 'en')})` : ' · No partner relationship'}.`,
      statusSummaryFr: `${classificationLabelFr} · Demande d’annuaire : ${org.claimStatus}${isPartner ? ` · Relation partenaire active (${formatPartnerAccessStatusLabel(partnerAccessStatus, 'fr')})` : ' · Aucune relation partenaire'}.`,
      activeMemberCount: mem.active,
      suspendedMemberCount: mem.suspended,
      activeRepCount: rep.active,
      suspendedRepCount: rep.suspended,
      revokedRepCount: rep.revoked,
      openSupportCaseCount: openSupportCases ? openSupportCases.length : null,
      partnerNoteEn: isPartner
        ? 'Canonical organisation record with an active partner relationship. Operational access is managed separately from directory identity.'
        : 'Canonical organisation record with no partner relationship.',
      partnerNoteFr: isPartner
        ? 'Fiche d’organisation canonique disposant d’une relation partenaire active. L’accès opérationnel est géré séparément de l’identité annuaire.'
        : 'Fiche d’organisation canonique sans relation partenaire.',
    },
    profile: {
      canonicalId: org.id,
      displayName: org.name,
      classificationLabelEn,
      classificationLabelFr,
      typeLabelEn: org.typeEn,
      typeLabelFr: org.typeFr,
      country: org.country,
      city: org.city,
      claimStatus: org.claimStatus,
      partnerRelationshipStatus: isPartner ? 'active' : 'none',
      partnerAccessStatus,
      claimHistory,
      provenanceNoteEn:
        'Only safe directory metadata and claim action timestamps are shown. Confidential registration evidence, appeal notes and supporting documents are excluded from this projection.',
      provenanceNoteFr:
        'Seules les métadonnées d’annuaire sûres et les dates d’action de demande sont affichées. Les preuves confidentielles, notes d’appel et documents justificatifs sont exclus.',
    },
    people: {
      activeMemberCount: mem.active,
      suspendedMemberCount: mem.suspended,
      memberRoles: mem.roles,
      representatives: org.representatives.map((r) => ({
        roleTitle: r.roleTitle,
        authorityStatus: r.authorityStatus,
        canVerifyRecords: r.canVerifyRecords,
        canIssueOffers: r.canIssueOffers,
        canManageRepresentatives: r.canManageRepresentatives,
        updatedAt: r.updatedAt,
      })),
      privacyNoteEn:
        'Role titles and authority statuses only. Private emails, phone numbers, credentials and unrelated account details are excluded.',
      privacyNoteFr:
        'Intitulés de rôle et statuts d’autorité uniquement. Les e-mails privés, téléphones, identifiants et données de compte non liées sont exclus.',
    },
    activity: {
      classification,
      headingEn: activityMeta.headingEn,
      headingFr: activityMeta.headingFr,
      metrics: activityMeta.metrics,
      privacyNoteEn:
        'Aggregated service metadata only. No applicant lists, candidate content, bids, rankings, scores, rubrics or confidential client identities are included.',
      privacyNoteFr:
        'Métadonnées de service agrégées uniquement. Aucune liste de candidats, contenu de candidature, offre, classement, score, grille ni identité client confidentielle.',
    },
    history: {
      entries: historyEntries,
      noteEn:
        'Read-only synthetic metadata timeline. No new notes, audit or case-management workflow is introduced in Phase 1.',
      noteFr:
        'Chronologie de métadonnées synthétiques en lecture seule. Aucun nouveau flux de notes, d’audit ou de gestion de dossier n’est introduit en phase 1.',
    },
    commercial: permissions.canViewCommercial
      ? {
          available: true,
          statusLabelEn:
            orgCommercialRequests && orgCommercialRequests.length > 0
              ? 'Proposal metadata available (read-only)'
              : 'No commercial proposals recorded',
          statusLabelFr:
            orgCommercialRequests && orgCommercialRequests.length > 0
              ? 'Métadonnées de propositions disponibles (lecture seule)'
              : 'Aucune proposition commerciale enregistrée',
          pendingProposalCount: orgCommercialRequests
            ? orgCommercialRequests.filter((r) => r.status === 'pending').length
            : 0,
          totalProposalCount: orgCommercialRequests ? orgCommercialRequests.length : 0,
          noteEn:
            'Proposals only. No approved charges, balances, entitlements, prices, billing or payments exist in this prototype.',
          noteFr:
            'Propositions uniquement. Aucuns frais, soldes, droits, prix, factures ou paiements approuvés n’existent dans ce prototype.',
        }
      : null,
    attentionItems,
    contextualActions,
    permissions,
  };
}

export function formatOrgClaimLabel(status: OrgClaimStatus, lang: Language): string {
  const map: Record<OrgClaimStatus, [string, string]> = {
    unclaimed: ['Unclaimed', 'Non revendiquée'],
    requested: ['Requested', 'Demandée'],
    under_review: ['Under review', 'En examen'],
    approved: ['Approved', 'Approuvée'],
    declined: ['Declined', 'Refusée'],
  };
  const pair = map[status] ?? [status, status];
  return lang === 'fr' ? pair[1] : pair[0];
}
