// COU-OP-ADM-001: Read-only domain projections for the five-tab Administration workspace.
// Reuses canonical operatorExtended, operator, and operatorOps state with zero parallel stores.
import type { DemoState, PersonaId } from './types';
import { canOperate, getOperatorOperations, type OperatorAuditEntry } from './operator';
import {
  ALL_OPERATOR_PERMISSIONS,
  OPERATOR_PERMISSION_GROUPS,
  ROLE_PERMISSIONS,
  getExtendedOperations,
  isLastAdministrator,
  type OperatorPermission,
  type StaffId,
  type StaffInvitation,
  type StaffRole,
} from './operatorExtended';
import type { OperatorRoute } from './operatorNavigation';

export type AdminTabId = 'team' | 'roles' | 'settings' | 'audit';
export type AdminViewTabId = 'summary' | AdminTabId;

export interface BilingualText {
  en: string;
  fr: string;
}

export interface AdminTabDef {
  id: AdminTabId;
  label: BilingualText;
  requiredPermission: OperatorPermission;
}

export const ADMIN_SUMMARY_TAB: { id: 'summary'; label: BilingualText } = {
  id: 'summary',
  label: { en: 'Summary', fr: 'Résumé' },
};

export const ADMIN_TABS: AdminTabDef[] = [
  {
    id: 'team',
    label: { en: 'Operator team', fr: 'Équipe opérateur' },
    requiredPermission: 'operators.view',
  },
  {
    id: 'roles',
    label: { en: 'Roles & permissions', fr: 'Rôles et autorisations' },
    requiredPermission: 'operators.view',
  },
  {
    id: 'settings',
    label: { en: 'Platform settings', fr: 'Paramètres de la plateforme' },
    requiredPermission: 'configuration.view',
  },
  {
    id: 'audit',
    label: { en: 'Audit & activity', fr: 'Audit et activité' },
    requiredPermission: 'audit.view',
  },
];

export function getPermittedAdminTabs(state: DemoState, actor: PersonaId): AdminTabId[] {
  return ADMIN_TABS.filter((t) => canOperate(state, actor, t.requiredPermission)).map((t) => t.id);
}

export function getPermittedAdminViewTabs(state: DemoState, actor: PersonaId): AdminViewTabId[] {
  const operational = getPermittedAdminTabs(state, actor);
  return operational.length > 0 ? ['summary', ...operational] : [];
}

export function canEnterAdmin(state: DemoState, actor: PersonaId): boolean {
  return getPermittedAdminTabs(state, actor).length > 0;
}

export const ADMIN_ROLE_LABELS: Record<StaffRole, BilingualText> = {
  admin: { en: 'Administrator', fr: 'Administrateur' },
  support: { en: 'Support', fr: 'Assistance' },
  commercial: { en: 'Commercial', fr: 'Commercial' },
};

export const ADMIN_ROLE_DESCRIPTIONS: Record<StaffRole, BilingualText> = {
  admin: {
    en: 'Full internal console stewardship, including operator access, platform configuration and oversight across operational areas.',
    fr: 'Pilotage complet de la console interne, incluant les accès opérateurs, la configuration plateforme et la supervision des domaines.',
  },
  support: {
    en: 'Read-only directory and operator visibility with operational case handling and onboarding assistance. Cannot alter operator access or platform settings.',
    fr: 'Lecture de l’annuaire et des opérateurs avec gestion des dossiers d’assistance et aide à l’intégration. Ne modifie ni les accès opérateurs ni les paramètres.',
  },
  commercial: {
    en: 'Commercial catalogue, proposal, request and payment workflow access alongside read-only network and audit visibility. No operator or configuration control.',
    fr: 'Accès au catalogue commercial, propositions, demandes et paiements avec lecture réseau et audit. Aucun contrôle opérateur ni configuration.',
  },
};

export type AdminSummaryCardId =
  | 'active_operators'
  | 'pending_invitations'
  | 'delegated_exceptions'
  | 'role_templates'
  | 'platform_settings'
  | 'admin_activity';

export interface AdminSummaryCardDTO {
  id: AdminSummaryCardId;
  label: BilingualText;
  value: number;
  hint: BilingualText;
  tone: 'neutral' | 'ok' | 'warn';
  targetTab: AdminViewTabId;
  targetFilter?: string;
}

export type AdminAttentionSeverity = 'risk' | 'review' | 'pending';

export interface AdminAttentionItemDTO {
  id: string;
  severity: AdminAttentionSeverity;
  title: BilingualText;
  summary: BilingualText;
  targetTab: AdminViewTabId;
  targetRef?: string;
  targetFilter?: string;
  actionLabel: BilingualText;
}

export interface AdminIntentionalStateDTO {
  id: string;
  label: BilingualText;
  value: BilingualText;
  note: BilingualText;
  targetTab: AdminViewTabId;
}

export interface AdminOperatorRowDTO {
  id: StaffId;
  displayName: string;
  headlineEn: string;
  headlineFr: string;
  role: StaffRole;
  enabled: boolean;
  permissions: OperatorPermission[];
  templatePermissions: OperatorPermission[];
  addedPermissions: OperatorPermission[];
  removedPermissions: OperatorPermission[];
  isTemplateMatch: boolean;
  isLastAdmin: boolean;
  isSelf: boolean;
  updatedAt?: string;
  recentAuditCount: number;
}

export type AdminAuditCategory =
  | 'admin'
  | 'accounts'
  | 'organisations'
  | 'partners'
  | 'trust'
  | 'operations'
  | 'commercial'
  | 'evaluations'
  | 'platform';

export type AdminAuditCategoryFilter = 'all' | 'admin_platform' | AdminAuditCategory;

export const ADMIN_PLATFORM_FILTER_CATEGORIES: readonly AdminAuditCategory[] = ['admin', 'platform'];

export const ADMIN_AUDIT_CATEGORY_LABELS: Record<AdminAuditCategory, BilingualText> = {
  admin: { en: 'Administration', fr: 'Administration' },
  accounts: { en: 'Platform accounts', fr: 'Comptes plateforme' },
  organisations: { en: 'Organisations', fr: 'Organisations' },
  partners: { en: 'Partners', fr: 'Partenaires' },
  trust: { en: 'Trust & Safety', fr: 'Confiance et sécurité' },
  operations: { en: 'Operations', fr: 'Opérations' },
  commercial: { en: 'Commercial', fr: 'Commercial' },
  evaluations: { en: 'Evaluations', fr: 'Évaluations' },
  platform: { en: 'Platform settings', fr: 'Paramètres plateforme' },
};

export const ADMIN_AUDIT_COMBINED_FILTER_LABEL: BilingualText = {
  en: 'Administration & platform settings',
  fr: 'Administration et paramètres plateforme',
};

export function matchesAdminAuditCategoryFilter(
  entry: Pick<AdminAuditEntryDTO, 'category'>,
  filter: AdminAuditCategoryFilter
): boolean {
  if (filter === 'all') return true;
  if (filter === 'admin_platform') {
    return ADMIN_PLATFORM_FILTER_CATEGORIES.includes(entry.category);
  }
  return entry.category === filter;
}

const REDACTED_ACTION_ALLOWLIST: Record<string, string[]> = {
  operator: ['permissions-updated', 'invitation-created', 'updated'],
  configuration: ['onboarding-paused', 'onboarding-resumed'],
  notice: ['enabled', 'disabled', 'updated', 'drafted'],
  account: ['suspended', 'restored'],
  organisation: ['approved', 'rejected', 'changes_requested', 'reviewed'],
  representative: ['granted', 'revoked', 'suspended', 'active'],
  partner: ['access-suspended', 'access-restored'],
  onboarding: ['assist-created'],
  case: ['open', 'in_progress', 'assigned', 'note', 'escalated', 'resolved'],
  trust: ['open', 'under_review', 'resolved', 'dismissed', 'escalated', 'actioned', 'no_action'],
  ops: [
    'delivery-investigating',
    'delivery-resolved',
    'onboarding-in_progress',
    'onboarding-resolved',
  ],
  commercial: [
    'payment-recorded',
    'payment-confirmed',
    'payment-rejected',
    'destination-enabled',
    'destination-disabled',
    'consumption-adjusted-demo',
    'approved',
    'rejected',
    'reviewed',
    'pending',
    'shortlisted',
  ],
  evaluation: ['flagged'],
  incident: ['open', 'investigating', 'resolved'],
  release: ['simulated'],
  offer: ['listed', 'unlisted'],
};

/**
 * CORR-01 / ADM-R03: Normalize redacted audit action strings using a strict
 * allowlist so embedded case/record identifiers (e.g. onboarding:assist-created:SUP-009)
 * can never leak through rendered labels, search indexes, filters, or details.
 */
export function sanitizeRedactedAuditAction(
  action: string,
  category: AdminAuditCategory
): string {
  const parts = action.trim().toLowerCase().split(':');
  const prefix = parts[0] ?? '';
  const verb = parts[1] ?? '';
  const allowed = REDACTED_ACTION_ALLOWLIST[prefix];
  if (allowed && allowed.includes(verb)) {
    return `${prefix}:${verb}`;
  }
  if (prefix === 'ops' && verb.startsWith('delivery-')) {
    return 'ops:delivery-updated';
  }
  if (prefix === 'ops' && verb.startsWith('onboarding-')) {
    return 'ops:onboarding-updated';
  }
  if (allowed) {
    return `${prefix}:restricted`;
  }
  return `${category}:restricted`;
}

export interface AdminAuditEntryDTO {
  id: string;
  action: string;
  category: AdminAuditCategory;
  requiredReadPermission: OperatorPermission | null;
  redacted: boolean;
  actorId?: PersonaId;
  actorName: string;
  target: string;
  targetDisplay: string;
  scope: string;
  date: string;
  time: string;
  reason: string;
  outcome: 'completed';
  detail?: string;
  destination: OperatorRoute | null;
}

export interface DeferredPolicyItemDTO {
  id: string;
  title: BilingualText;
  description: BilingualText;
  statusLabel: BilingualText;
}

export const DEFERRED_PLATFORM_POLICIES: DeferredPolicyItemDTO[] = [
  {
    id: 'identity-auth',
    title: { en: 'Identity and authentication', fr: 'Identité et authentification' },
    description: {
      en: 'SSO/OIDC identity provider integration, account provisioning and real operator sign-in are deferred to production engineering. Current personas are local demo records.',
      fr: 'L’intégration d’un fournisseur d’identité SSO/OIDC, le provisionnement des comptes et la connexion réelle sont reportés à l’ingénierie de production.',
    },
    statusLabel: { en: 'Deferred', fr: 'Reporté' },
  },
  {
    id: 'mfa-security',
    title: { en: 'MFA and security', fr: 'MFA et sécurité' },
    description: {
      en: 'Multi-factor authentication enforcement, recovery codes and hardware-key policies are not configured in this prototype.',
      fr: 'L’authentification multifacteur, les codes de récupération et les politiques de clés matérielles ne sont pas configurés dans ce prototype.',
    },
    statusLabel: { en: 'Deferred', fr: 'Reporté' },
  },
  {
    id: 'session-mgmt',
    title: { en: 'Session management', fr: 'Gestion des sessions' },
    description: {
      en: 'Session timeouts, device lists and server-side token revocation are deferred. No live session policy value is assumed.',
      fr: 'L’expiration des sessions, la liste des appareils et la révocation côté serveur sont reportées. Aucune valeur réelle n’est supposée.',
    },
    statusLabel: { en: 'Deferred', fr: 'Reporté' },
  },
  {
    id: 'data-retention',
    title: { en: 'Data retention', fr: 'Conservation des données' },
    description: {
      en: 'Retention schedules, archival rules and cryptographic audit tamper-evidence will be established during production governance design.',
      fr: 'Les durées de conservation, l’archivage et l’inviolabilité cryptographique de l’audit seront définis lors de la conception de production.',
    },
    statusLabel: { en: 'Deferred', fr: 'Reporté' },
  },
  {
    id: 'regional-defaults',
    title: { en: 'Regional defaults', fr: 'Paramètres régionaux par défaut' },
    description: {
      en: 'Default locale, timezone and jurisdictional compliance defaults are deferred. Prototype language switching remains per-browser.',
      fr: 'La langue, le fuseau horaire et les paramètres juridictionnels par défaut sont reportés. Le choix de langue reste local au navigateur.',
    },
    statusLabel: { en: 'Deferred', fr: 'Reporté' },
  },
];

export function diffRoleTemplate(role: StaffRole, permissions: OperatorPermission[]) {
  const template = ROLE_PERMISSIONS[role] ?? [];
  const added = ALL_OPERATOR_PERMISSIONS.filter((p) => permissions.includes(p) && !template.includes(p));
  const removed = ALL_OPERATOR_PERMISSIONS.filter((p) => template.includes(p) && !permissions.includes(p));
  return {
    templatePermissions: [...template],
    addedPermissions: added,
    removedPermissions: removed,
    isTemplateMatch: added.length === 0 && removed.length === 0,
  };
}

export function classifyAuditEntry(entry: Pick<OperatorAuditEntry, 'scope' | 'action'>): {
  category: AdminAuditCategory;
  requiredReadPermission: OperatorPermission | null;
} {
  const s = entry.scope.toLowerCase();
  const a = entry.action.toLowerCase();
  if (s.startsWith('operator:') || a.startsWith('operator:')) {
    return { category: 'admin', requiredReadPermission: 'operators.view' };
  }
  if (s.startsWith('configuration:') || s.startsWith('notice') || a.startsWith('configuration:') || a.startsWith('notice:')) {
    return { category: 'platform', requiredReadPermission: 'configuration.view' };
  }
  if (s.startsWith('account') || a.startsWith('account:')) {
    return { category: 'accounts', requiredReadPermission: 'accounts.view' };
  }
  if (s.startsWith('organisation:') || a.startsWith('organisation:') || a.startsWith('representative:')) {
    return { category: 'organisations', requiredReadPermission: 'organisations.view' };
  }
  if (s.startsWith('partner') || a.startsWith('partner:')) {
    return { category: 'partners', requiredReadPermission: 'partners.view' };
  }
  if (s.startsWith('trust:') || a.startsWith('trust:')) {
    return { category: 'trust', requiredReadPermission: 'support.view' };
  }
  if (s.startsWith('support:') || a.startsWith('case:')) {
    return { category: 'operations', requiredReadPermission: 'support.view' };
  }
  if (s.startsWith('onboarding:') || a.startsWith('onboarding:')) {
    return { category: 'operations', requiredReadPermission: 'onboarding.view' };
  }
  if (s.startsWith('operations:') || a.startsWith('ops:')) {
    if (s.includes('notice')) return { category: 'platform', requiredReadPermission: 'configuration.view' };
    if (s.includes('onboarding')) return { category: 'operations', requiredReadPermission: 'onboarding.view' };
    return { category: 'operations', requiredReadPermission: 'support.view' };
  }
  if (s.startsWith('commercial:') || a.startsWith('commercial:')) {
    return { category: 'commercial', requiredReadPermission: 'commercial.view' };
  }
  if (s.startsWith('evaluation') || a.startsWith('evaluation:')) {
    return { category: 'evaluations', requiredReadPermission: 'evaluations.view' };
  }
  if (s.startsWith('health') || s.startsWith('incident') || s.startsWith('release') || a.startsWith('incident:') || a.startsWith('release:')) {
    return { category: 'operations', requiredReadPermission: 'health.view' };
  }
  return { category: 'platform', requiredReadPermission: 'configuration.view' };
}

function buildAuditDestination(
  state: DemoState,
  actor: PersonaId,
  category: AdminAuditCategory,
  entry: OperatorAuditEntry
): OperatorRoute | null {
  if (category === 'admin' && canOperate(state, actor, 'operators.view')) {
    return { area: 'admin', adminTab: 'team', adminRef: entry.target || undefined };
  }
  if (category === 'platform' && canOperate(state, actor, 'configuration.view')) {
    return { area: 'admin', adminTab: 'settings' };
  }
  if (category === 'commercial' && canOperate(state, actor, 'commercial.view')) {
    return { area: 'commercial', commercialTab: 'summary' };
  }
  if (category === 'trust' && canOperate(state, actor, 'support.view')) {
    return { area: 'trust', trustTab: 'summary' };
  }
  if (category === 'operations' && canOperate(state, actor, 'support.view')) {
    return { area: 'operations', opsTab: 'summary' };
  }
  if (category === 'organisations' && canOperate(state, actor, 'organisations.view') && entry.target) {
    return { area: 'directory', segment: 'organisations', orgId: entry.target, orgTab: 'summary' };
  }
  if (category === 'partners' && canOperate(state, actor, 'partners.view') && entry.target) {
    return { area: 'directory', segment: 'partners', partnerOrgId: entry.target, partnerTab: 'summary' };
  }
  if (category === 'accounts' && canOperate(state, actor, 'accounts.view')) {
    return { area: 'directory', segment: 'individuals' };
  }
  return null;
}

/**
 * ADM-R03: Permission-aware audit projection.
 * Holding `audit.view` alone does NOT expose target labels, reasons, details, or
 * contextual links for scopes whose read permission the viewer does not hold.
 */
export function projectAdminAuditEntries(state: DemoState, actor: PersonaId): AdminAuditEntryDTO[] {
  if (!canOperate(state, actor, 'audit.view')) return [];
  const ops = getOperatorOperations(state);

  return ops.audit.map((entry) => {
    const { category, requiredReadPermission } = classifyAuditEntry(entry);
    const hasScopePermission =
      requiredReadPermission === null || canOperate(state, actor, requiredReadPermission);
    const actorName =
      entry.actor && entry.actor !== 'visitor'
        ? state.people[entry.actor]?.fullName ?? entry.actor
        : 'Operator';

    if (!hasScopePermission) {
      return {
        id: entry.id,
        // CORR-01 / ADM-R03: Strip/allowlist embedded identifiers so restricted IDs never leak via action.
        action: sanitizeRedactedAuditAction(entry.action, category),
        category,
        requiredReadPermission,
        redacted: true,
        actorId: entry.actor,
        actorName,
        target: '',
        targetDisplay: 'Restricted record',
        // ADM-R03 / R2-M1: Mask raw scope so case IDs (e.g. support:SUP-001) never leak via filters, search, or detail.
        scope: `${category}:restricted`,
        date: entry.date,
        time: entry.time,
        reason: `Details require ${requiredReadPermission} permission.`,
        outcome: entry.outcome,
        detail: undefined,
        destination: null,
      };
    }

    return {
      id: entry.id,
      action: entry.action,
      category,
      requiredReadPermission,
      redacted: false,
      actorId: entry.actor,
      actorName,
      target: entry.target,
      targetDisplay: entry.targetLabel ? `${entry.targetLabel} (${entry.target})` : entry.target || '—',
      scope: entry.scope,
      date: entry.date,
      time: entry.time,
      reason: entry.reason,
      outcome: entry.outcome,
      detail: entry.detail,
      destination: buildAuditDestination(state, actor, category, entry),
    };
  });
}

export function projectAdminOperators(state: DemoState, actor: PersonaId): AdminOperatorRowDTO[] {
  if (!canOperate(state, actor, 'operators.view')) return [];
  const ext = getExtendedOperations(state);
  const canViewAudit = canOperate(state, actor, 'audit.view');
  const ops = getOperatorOperations(state);

  return [...ext.staff]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((member) => {
      const person = state.people[member.id];
      const diff = diffRoleTemplate(member.role, member.permissions);
      return {
        id: member.id,
        displayName: person?.fullName ?? member.id,
        headlineEn: person?.headlineEn ?? '',
        headlineFr: person?.headlineFr ?? '',
        role: member.role,
        enabled: member.enabled,
        permissions: [...member.permissions],
        ...diff,
        isLastAdmin: isLastAdministrator(state, member.id),
        isSelf: member.id === actor,
        updatedAt: member.updatedAt,
        recentAuditCount: canViewAudit
          ? ops.audit.filter((a) => a.target === member.id || a.actor === member.id).length
          : 0,
      };
    });
}

export function projectAdminInvitations(state: DemoState, actor: PersonaId): StaffInvitation[] {
  if (!canOperate(state, actor, 'operators.view')) return [];
  return [...(getExtendedOperations(state).staffInvites ?? [])];
}

export interface AdminRoleTemplateDTO {
  role: StaffRole;
  label: BilingualText;
  description: BilingualText;
  permissions: OperatorPermission[];
  readCount: number;
  actionCount: number;
  assignedOperatorCount: number;
  delegatedExceptionCount: number;
}

export interface AdminRoleComparisonProjection {
  roles: AdminRoleTemplateDTO[];
  groups: typeof OPERATOR_PERMISSION_GROUPS;
  totalPermissionKeys: number;
  totalGroups: number;
  exceptions: AdminOperatorRowDTO[];
}

/**
 * ADM-R04: Dynamically derives role templates and columns from canonical ROLE_PERMISSIONS,
 * OPERATOR_PERMISSION_GROUPS, and ALL_OPERATOR_PERMISSIONS.
 */
export function projectAdminRoleComparison(
  state: DemoState,
  actor: PersonaId
): AdminRoleComparisonProjection | null {
  if (!canOperate(state, actor, 'operators.view')) return null;
  const operators = projectAdminOperators(state, actor);
  const roleKeys = Object.keys(ROLE_PERMISSIONS) as StaffRole[];

  const roles: AdminRoleTemplateDTO[] = roleKeys.map((role) => {
    const perms = ROLE_PERMISSIONS[role];
    const readCount = perms.filter((p) => p.endsWith('.view')).length;
    const actionCount = perms.length - readCount;
    const assigned = operators.filter((o) => o.role === role);
    return {
      role,
      label: ADMIN_ROLE_LABELS[role] ?? { en: role, fr: role },
      description: ADMIN_ROLE_DESCRIPTIONS[role] ?? { en: role, fr: role },
      permissions: [...perms],
      readCount,
      actionCount,
      assignedOperatorCount: assigned.length,
      delegatedExceptionCount: assigned.filter((o) => !o.isTemplateMatch).length,
    };
  });

  return {
    roles,
    groups: OPERATOR_PERMISSION_GROUPS,
    totalPermissionKeys: ALL_OPERATOR_PERMISSIONS.length,
    totalGroups: OPERATOR_PERMISSION_GROUPS.length,
    exceptions: operators.filter((o) => !o.isTemplateMatch),
  };
}

/**
 * Permission-aware Summary indicator cards.
 * Never exposes counts or concepts from unauthorised tabs.
 */
export function projectAdminSummaryCards(state: DemoState, actor: PersonaId): AdminSummaryCardDTO[] {
  const cards: AdminSummaryCardDTO[] = [];
  const canViewOperators = canOperate(state, actor, 'operators.view');
  const canViewConfig = canOperate(state, actor, 'configuration.view');
  const canViewAudit = canOperate(state, actor, 'audit.view');

  if (canViewOperators) {
    const ops = projectAdminOperators(state, actor);
    const activeCount = ops.filter((o) => o.enabled).length;
    const pendingInvites = projectAdminInvitations(state, actor).length;
    const exceptionsCount = ops.filter((o) => !o.isTemplateMatch).length;
    const roleTemplateCount = Object.keys(ROLE_PERMISSIONS).length;

    cards.push({
      id: 'active_operators',
      label: { en: 'Active operators', fr: 'Opérateurs actifs' },
      value: activeCount,
      hint: {
        en: 'Enabled internal console accounts (pending invitations excluded).',
        fr: 'Comptes de console internes actifs (invitations en attente exclues).',
      },
      tone: 'neutral',
      targetTab: 'team',
      targetFilter: 'active',
    });

    cards.push({
      id: 'role_templates',
      label: { en: 'Role templates', fr: 'Modèles de rôles' },
      value: roleTemplateCount,
      hint: {
        en: 'Read-only reference templates defined in canonical permissions.',
        fr: 'Modèles de référence en lecture seule issus des autorisations canoniques.',
      },
      tone: 'neutral',
      targetTab: 'roles',
    });

    cards.push({
      id: 'delegated_exceptions',
      label: { en: 'Delegated access exceptions', fr: 'Exceptions d’accès délégués' },
      value: exceptionsCount,
      hint: {
        en: 'Operators whose effective permissions differ from their role template.',
        fr: 'Opérateurs dont les autorisations effectives diffèrent du modèle de rôle.',
      },
      tone: exceptionsCount > 0 ? 'warn' : 'neutral',
      targetTab: 'team',
      targetFilter: 'exceptions',
    });

    if (pendingInvites > 0) {
      cards.push({
        id: 'pending_invitations',
        label: { en: 'Pending invitations', fr: 'Invitations en attente' },
        value: pendingInvites,
        hint: {
          en: 'Simulated invitations awaiting lifecycle action; grant no access.',
          fr: 'Invitations simulées en attente ; n’accordent aucun accès.',
        },
        tone: 'warn',
        targetTab: 'team',
        targetFilter: 'pending_invite',
      });
    }
  }

  if (canViewConfig) {
    cards.push({
      id: 'platform_settings',
      label: { en: 'Platform settings', fr: 'Paramètres de la plateforme' },
      value: 2,
      hint: {
        en: 'Existing canonical settings: partner onboarding pause and maintenance notice.',
        fr: 'Paramètres canoniques existants : pause d’intégration et avis de maintenance.',
      },
      tone: 'neutral',
      targetTab: 'settings',
    });
  }

  if (canViewAudit) {
    const entries = projectAdminAuditEntries(state, actor);
    const adminCount = entries.filter((e) =>
      matchesAdminAuditCategoryFilter(e, 'admin_platform')
    ).length;
    cards.push({
      id: 'admin_activity',
      label: { en: 'Administrative activity', fr: 'Activité administrative' },
      value: adminCount,
      hint: {
        en: 'Recorded Administration and platform setting audit events.',
        fr: 'Événements d’audit d’administration et de paramètres plateforme.',
      },
      tone: 'neutral',
      targetTab: 'audit',
      targetFilter: 'admin_platform',
    });
  }

  return cards;
}

/**
 * ADM-R01: Genuine administrative risk & review conditions only.
 * Intentional states (suspended operators, paused onboarding, maintenance notice)
 * are NOT automatically emitted here as unresolved risks.
 */
export function projectAdminNeedsAttention(state: DemoState, actor: PersonaId): AdminAttentionItemDTO[] {
  if (!canOperate(state, actor, 'operators.view')) return [];
  const items: AdminAttentionItemDTO[] = [];
  const operators = projectAdminOperators(state, actor);
  const invitations = projectAdminInvitations(state, actor);

  const enabledAdmins = operators.filter(
    (o) => o.enabled && o.permissions.includes('operators.manage')
  );
  if (enabledAdmins.length === 1) {
    items.push({
      id: 'single-admin-continuity',
      severity: 'risk',
      title: {
        en: 'Single administrator risk',
        fr: 'Risque d’administrateur unique',
      },
      summary: {
        en: `Review administrative access continuity. Only ${enabledAdmins[0].displayName} currently holds enabled operator-management access.`,
        fr: `Vérifiez la continuité d’accès administratif. Seul ${enabledAdmins[0].displayName} détient actuellement la gestion active des opérateurs.`,
      },
      targetTab: 'team',
      targetRef: enabledAdmins[0].id,
      actionLabel: { en: 'Review access', fr: 'Examiner l’accès' },
    });
  }

  for (const inv of invitations) {
    items.push({
      id: `pending-invite-${inv.id}`,
      severity: 'pending',
      title: {
        en: `Pending simulated invitation: ${inv.displayName}`,
        fr: `Invitation simulée en attente : ${inv.displayName}`,
      },
      summary: {
        en: `${inv.syntheticEmail} · ${ADMIN_ROLE_LABELS[inv.role].en}. Grants no access, does not count as active staff.`,
        fr: `${inv.syntheticEmail} · ${ADMIN_ROLE_LABELS[inv.role].fr}. N’accorde aucun accès et ne compte pas comme opérateur actif.`,
      },
      targetTab: 'team',
      targetRef: inv.id,
      targetFilter: 'pending_invite',
      actionLabel: { en: 'Inspect invitation', fr: 'Voir l’invitation' },
    });
  }

  for (const op of operators.filter((o) => !o.isTemplateMatch)) {
    items.push({
      id: `delegated-exception-${op.id}`,
      severity: 'review',
      title: {
        en: `Delegated access exception: ${op.displayName}`,
        fr: `Exception d’accès délégué : ${op.displayName}`,
      },
      summary: {
        en: `+${op.addedPermissions.length} added, -${op.removedPermissions.length} removed versus the ${ADMIN_ROLE_LABELS[op.role].en} template.`,
        fr: `+${op.addedPermissions.length} ajoutée(s), -${op.removedPermissions.length} retirée(s) par rapport au modèle ${ADMIN_ROLE_LABELS[op.role].fr}.`,
      },
      targetTab: 'team',
      targetRef: op.id,
      targetFilter: 'exceptions',
      actionLabel: { en: 'Review permissions', fr: 'Examiner les autorisations' },
    });
  }

  return items;
}

/**
 * Contextual summary for intentional administrative states (ADM-R01).
 * Displayed separately from Needs Attention so deliberate operational states
 * are not misclassified as unresolved risks.
 */
export function projectAdminIntentionalStates(
  state: DemoState,
  actor: PersonaId
): AdminIntentionalStateDTO[] {
  const items: AdminIntentionalStateDTO[] = [];
  if (canOperate(state, actor, 'operators.view')) {
    const suspendedCount = projectAdminOperators(state, actor).filter((o) => !o.enabled).length;
    if (suspendedCount > 0) {
      items.push({
        id: 'suspended-operators',
        label: { en: 'Suspended operator accounts', fr: 'Comptes opérateurs suspendus' },
        value: { en: String(suspendedCount), fr: String(suspendedCount) },
        note: {
          en: 'Intentional access restriction. Historical audit and case assignments remain intact.',
          fr: 'Restriction d’accès intentionnelle. L’audit historique et l’historique des dossiers sont conservés.',
        },
        targetTab: 'team',
      });
    }
  }
  if (canOperate(state, actor, 'configuration.view')) {
    const ext = getExtendedOperations(state);
    const ops = getOperatorOperations(state);
    items.push({
      id: 'partner-onboarding-state',
      label: { en: 'Partner batch onboarding', fr: 'Intégration de lots partenaires' },
      value: ext.partnerOnboardingPaused
        ? { en: 'Paused', fr: 'En pause' }
        : { en: 'Enabled', fr: 'Activée' },
      note: {
        en: ext.partnerOnboardingPaused
          ? 'Intentional setting: new batch staging is paused; existing drafts preserved.'
          : 'Active: partners may stage new onboarding batches.',
        fr: ext.partnerOnboardingPaused
          ? 'Paramètre intentionnel : la préparation de nouveaux lots est en pause.'
          : 'Actif : les partenaires peuvent préparer de nouveaux lots.',
      },
      targetTab: 'settings',
    });
    items.push({
      id: 'maintenance-notice-state',
      label: { en: 'Platform maintenance notice', fr: 'Avis de maintenance plateforme' },
      value: ops.maintenanceNotice
        ? { en: 'Visible', fr: 'Visible' }
        : { en: 'Hidden', fr: 'Masqué' },
      note: {
        en: 'Distinct from Operations service notices.',
        fr: 'Distinct des avis de service d’Opérations.',
      },
      targetTab: 'settings',
    });
  }
  return items;
}
