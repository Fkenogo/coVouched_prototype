import { withAuthorityLost } from './orgAuthority';
import { hasPartnerRelationship } from './organisationIdentity';
import type { DemoState, OrgRepresentative, PersonaId, RepAuthorityStatus } from './types';

export type StaffRole = 'admin' | 'support' | 'commercial';
export type StaffId = 'operator' | 'operator-support' | 'operator-commercial';

export type OperatorPermission =
  | 'overview.view'
  | 'accounts.view'
  | 'operators.view'
  | 'organisations.view'
  | 'partners.view'
  | 'onboarding.view'
  | 'analytics.view'
  | 'support.view'
  | 'commercial.view'
  | 'health.view'
  | 'audit.view'
  | 'configuration.view'
  | 'evaluations.view'
  | 'evaluations.flag'
  | 'accounts.suspend'
  | 'operators.manage'
  | 'organisations.review'
  | 'organisations.authority'
  | 'partners.access'
  | 'onboarding.assist'
  | 'support.manage'
  | 'commercial.propose'
  | 'commercial.decide'
  | 'health.manage'
  | 'configuration.manage';

export const ALL_OPERATOR_PERMISSIONS: OperatorPermission[] = [
  'overview.view',
  'accounts.view',
  'operators.view',
  'organisations.view',
  'partners.view',
  'onboarding.view',
  'analytics.view',
  'support.view',
  'commercial.view',
  'health.view',
  'audit.view',
  'configuration.view',
  'evaluations.view',
  'evaluations.flag',
  'accounts.suspend',
  'operators.manage',
  'organisations.review',
  'organisations.authority',
  'partners.access',
  'onboarding.assist',
  'support.manage',
  'commercial.propose',
  'commercial.decide',
  'health.manage',
  'configuration.manage',
];

export const OPERATOR_PERMISSION_GROUPS: { area: string; read: OperatorPermission[]; action: OperatorPermission[] }[] = [
  { area: 'overview', read: ['overview.view'], action: [] },
  { area: 'accounts', read: ['accounts.view'], action: ['accounts.suspend'] },
  { area: 'operators', read: ['operators.view'], action: ['operators.manage'] },
  { area: 'organisations', read: ['organisations.view'], action: ['organisations.review', 'organisations.authority'] },
  { area: 'partners', read: ['partners.view'], action: ['partners.access'] },
  { area: 'onboarding', read: ['onboarding.view'], action: ['onboarding.assist'] },
  { area: 'analytics', read: ['analytics.view'], action: [] },
  { area: 'evaluations', read: ['evaluations.view'], action: ['evaluations.flag'] },
  { area: 'support', read: ['support.view'], action: ['support.manage'] },
  { area: 'commercial', read: ['commercial.view'], action: ['commercial.propose', 'commercial.decide'] },
  { area: 'health', read: ['health.view'], action: ['health.manage'] },
  { area: 'audit', read: ['audit.view'], action: [] },
  { area: 'configuration', read: ['configuration.view'], action: ['configuration.manage'] },
];

export const ROLE_PERMISSIONS: Record<StaffRole, OperatorPermission[]> = {
  admin: [...ALL_OPERATOR_PERMISSIONS],
  support: [
    'overview.view',
    'accounts.view',
    'operators.view',
    'organisations.view',
    'partners.view',
    'onboarding.view',
    'analytics.view',
    'support.view',
    'audit.view',
    'onboarding.assist',
    'support.manage',
  ],
  commercial: [
    'overview.view',
    'organisations.view',
    'partners.view',
    'onboarding.view',
    'analytics.view',
    'commercial.view',
    'commercial.propose',
    'commercial.decide',
    'audit.view',
  ],
};

export function isOperatorPermission(value: string): value is OperatorPermission {
  return (ALL_OPERATOR_PERMISSIONS as string[]).includes(value);
}

const isStaffRole = (value: unknown): value is StaffRole =>
  value === 'admin' || value === 'support' || value === 'commercial';

function migrateStoredPermissions(storedPermissions: unknown, role: StaffRole): OperatorPermission[] {
  if (storedPermissions === undefined) {
    // Legacy records from an older stored schema had no permission list: use the role template.
    return [...ROLE_PERMISSIONS[role]];
  }
  if (!Array.isArray(storedPermissions)) return [];
  // Explicit stored lists, including an empty list, are authoritative.
  // Unknown values are dropped and never grant access.
  return storedPermissions.filter(
    (permission): permission is OperatorPermission =>
      typeof permission === 'string' && isOperatorPermission(permission)
  );
}

export function isReadPermission(permission: OperatorPermission): boolean {
  return permission.endsWith('.view');
}

export type CaseStatus = 'open' | 'investigating' | 'escalated' | 'resolved';
export type CasePriority = 'low' | 'normal' | 'high';
export type CaseCategory = 'account' | 'verification' | 'organisation' | 'partner' | 'onboarding' | 'commercial';

export interface SupportCaseNote {
  id: string;
  at: string;
  actor?: PersonaId;
  actorName: string;
  kind: 'note' | 'assignment' | 'escalation' | 'resolution' | 'status';
  body: string;
}

export interface SupportCase {
  id: string;
  titleEn: string;
  titleFr: string;
  descriptionEn: string;
  descriptionFr: string;
  status: CaseStatus;
  priority: CasePriority;
  category: CaseCategory;
  personId?: Exclude<PersonaId, 'visitor'>;
  organisationId?: string;
  partnerOrgId?: string;
  assignedTo?: StaffId | null;
  createdAt: string;
  updatedAt?: string;
  resolutionNote?: string;
  notes: SupportCaseNote[];
}

export interface CommercialRequest {
  id: string;
  offerId: string;
  organisationId: string;
  partnerOrgId?: string;
  status: 'pending' | 'approved' | 'declined';
  requestedAt: string;
  noteEn?: string;
  noteFr?: string;
  decidedAt?: string;
  decidedBy?: PersonaId;
  decisionReason?: string;
}

export interface OperatorStaffMember {
  id: StaffId;
  role: StaffRole;
  enabled: boolean;
  permissions: OperatorPermission[];
  updatedAt?: string;
}

export interface StaffInvitation {
  id: string;
  displayName: string;
  syntheticEmail: string;
  role: StaffRole;
  permissions: OperatorPermission[];
  status: 'pending_invite';
  invitedBy: StaffId;
  invitedAt: string;
  reason: string;
  syntheticOnly: true;
}

export interface ExtendedOperations {
  staff: OperatorStaffMember[];
  staffInvites?: StaffInvitation[];
  cases: SupportCase[];
  commercialRequests: CommercialRequest[];
  partnerOnboardingPaused: boolean;
  partnerAccessSuspended: string[];
}

export const isOperatorPersona = (id: PersonaId): id is StaffId =>
  id === 'operator' || id === 'operator-support' || id === 'operator-commercial';

export const STAFF_SORT_ORDER: StaffId[] = ['operator', 'operator-support', 'operator-commercial'];

export function getDefaultExtendedOperations(): ExtendedOperations {
  return {
    staff: [
      { id: 'operator', role: 'admin', enabled: true, permissions: [...ROLE_PERMISSIONS.admin], updatedAt: '2026-12-01' },
      { id: 'operator-support', role: 'support', enabled: true, permissions: [...ROLE_PERMISSIONS.support], updatedAt: '2026-12-01' },
      { id: 'operator-commercial', role: 'commercial', enabled: true, permissions: [...ROLE_PERMISSIONS.commercial], updatedAt: '2026-12-01' },
    ],
    staffInvites: [],
    cases: [
      {
        id: 'SUP-001',
        titleEn: 'Account access recovery request',
        titleFr: 'Demande de récupération de compte',
        descriptionEn: 'Synthetic request to review a locked workspace sign-in. Identity is not re-verified through support.',
        descriptionFr: 'Demande synthétique pour examiner une connexion d’espace bloquée. L’identité n’est pas revérifiée par l’assistance.',
        status: 'open',
        priority: 'normal',
        category: 'account',
        personId: 'grace',
        assignedTo: 'operator-support',
        createdAt: '2026-12-14',
        notes: [
          {
            id: 'note-sup-001-1',
            at: '2026-12-14',
            actor: 'operator-support',
            actorName: 'Maya Niyonzima',
            kind: 'assignment',
            body: 'Assigned to platform support for triage.',
          },
        ],
      },
      {
        id: 'SUP-002',
        titleEn: 'Verification clarification dispute',
        titleFr: 'Contestation d’une clarification',
        descriptionEn: 'Synthetic question about a pending clarification request. Support cannot alter attestations or verification evidence.',
        descriptionFr: 'Question synthétique sur une demande de précision en attente. L’assistance ne modifie ni les attestations ni les preuves de vérification.',
        status: 'investigating',
        priority: 'high',
        category: 'verification',
        personId: 'aline',
        assignedTo: 'operator-support',
        createdAt: '2026-12-10',
        notes: [
          {
            id: 'note-sup-002-1',
            at: '2026-12-11',
            actor: 'operator-support',
            actorName: 'Maya Niyonzima',
            kind: 'note',
            body: 'Explained that only the intended verifier can respond to the scoped invitation.',
          },
        ],
      },
      {
        id: 'SUP-003',
        titleEn: 'Lakeview claim evidence question',
        titleFr: 'Question sur les preuves de demande Lakeview',
        descriptionEn: 'Synthetic question about the supporting information required for an organisation claim.',
        descriptionFr: 'Question synthétique sur les informations justificatives requises pour une demande d’organisation.',
        status: 'open',
        priority: 'normal',
        category: 'organisation',
        organisationId: 'org-lakeview',
        assignedTo: null,
        createdAt: '2026-12-15',
        notes: [],
      },
      {
        id: 'SUP-004',
        titleEn: 'Northfield duplicate draft guidance',
        titleFr: 'Conseils sur le brouillon en doublon Northfield',
        descriptionEn: 'Synthetic partner request for duplicate-resolution guidance. Operational access and claim authority stay separate.',
        descriptionFr: 'Demande partenaire synthétique sur la résolution des doublons. L’accès opérationnel et l’autorité de demande restent distincts.',
        status: 'open',
        priority: 'normal',
        category: 'partner',
        partnerOrgId: 'org-northfield',
        assignedTo: 'operator-support',
        createdAt: '2026-12-12',
        notes: [],
      },
      {
        id: 'SUP-005',
        titleEn: 'Onboarding assistance for partner invitation',
        titleFr: 'Aide à l’intégration pour une invitation partenaire',
        descriptionEn: 'Synthetic onboarding assistance case. Candidate consent and visibility choices remain with the individual.',
        descriptionFr: 'Dossier synthétique d’aide à l’intégration. Le consentement et les choix de visibilité restent à la personne.',
        status: 'open',
        priority: 'low',
        category: 'onboarding',
        personId: 'jeanne',
        partnerOrgId: 'org-northfield',
        assignedTo: null,
        createdAt: '2026-12-16',
        notes: [],
      },
      {
        id: 'SUP-006',
        titleEn: 'Public visibility question',
        titleFr: 'Question sur la visibilité publique',
        descriptionEn: 'Synthetic question about public discovery visibility, resolved without changing account access or evidence.',
        descriptionFr: 'Question synthétique sur la visibilité dans la découverte publique, résolue sans modifier les accès ni les preuves.',
        status: 'resolved',
        priority: 'low',
        category: 'account',
        personId: 'kevin',
        assignedTo: 'operator-support',
        createdAt: '2026-11-20',
        updatedAt: '2026-11-24',
        resolutionNote: 'Shared public visibility guidance. No passport or evidence was changed by support.',
        notes: [
          {
            id: 'note-sup-006-1',
            at: '2026-11-24',
            actor: 'operator-support',
            actorName: 'Maya Niyonzima',
            kind: 'resolution',
            body: 'Shared public visibility guidance. No passport or evidence was changed by support.',
          },
        ],
      },
      {
        id: 'SUP-007',
        titleEn: 'Account restoration request',
        titleFr: 'Demande de rétablissement de compte',
        descriptionEn: 'Synthetic escalated request asking to review a suspended individual account. Restoration requires authorised admin review and audit reason.',
        descriptionFr: 'Demande synthétique escaladée pour examiner un compte individuel suspendu. Le rétablissement requiert une revue administrateur autorisée avec motif.',
        status: 'escalated',
        priority: 'high',
        category: 'account',
        personId: 'peter',
        assignedTo: 'operator-support',
        createdAt: '2026-12-11',
        notes: [
          {
            id: 'note-sup-007-1',
            at: '2026-12-13',
            actor: 'operator-support',
            actorName: 'Maya Niyonzima',
            kind: 'escalation',
            body: 'Escalated to Administrator because Support cannot restore suspended platform accounts.',
          },
        ],
      },
      {
        id: 'SUP-008',
        titleEn: 'Work Passport setup assistance',
        titleFr: 'Aide à la configuration du passeport professionnel',
        descriptionEn: 'Synthetic request for guidance completing initial Work Passport setup. Routine maintenance stays in the personal workspace.',
        descriptionFr: 'Demande synthétique d’aide à la mise en place initiale du passeport professionnel. L’entretien courant reste dans l’espace personnel.',
        status: 'open',
        priority: 'normal',
        category: 'onboarding',
        personId: 'esther',
        assignedTo: null,
        createdAt: '2026-12-15',
        notes: [],
      },
    ],
    commercialRequests: [
      {
        id: 'COM-001',
        offerId: 'enterprise',
        organisationId: 'org-northfield',
        partnerOrgId: 'org-northfield',
        status: 'pending',
        requestedAt: '2026-12-13',
        noteEn: 'Synthetic request to discuss a recruitment integration proposal. No payment or entitlement is approved.',
        noteFr: 'Demande synthétique pour discuter une proposition d’intégration recrutement. Aucun paiement ni droit n’est approuvé.',
      },
      {
        id: 'COM-002',
        offerId: 'assisted',
        organisationId: 'org-cedar',
        status: 'declined',
        requestedAt: '2026-11-05',
        decidedAt: '2026-11-12',
        decidedBy: 'operator-commercial',
        decisionReason: 'Synthetic request declined: core verification remains free and no assisted pricing is approved.',
        noteEn: 'Synthetic request to explore assisted credential verification.',
        noteFr: 'Demande synthétique pour explorer la vérification assistée des qualifications.',
      },
    ],
    partnerOnboardingPaused: false,
    partnerAccessSuspended: [],
  };
}

export function getExtendedOperations(state: DemoState): ExtendedOperations {
  const defaults = getDefaultExtendedOperations();
  const stored = state.operatorOps?.extended;
  if (!stored) return defaults;
  const storedStaff = stored.staff ?? [];
  const staff: OperatorStaffMember[] = defaults.staff.map((entry) => {
    const match = storedStaff.find((s) => s.id === entry.id);
    if (!match) return entry;
    const role = isStaffRole(match.role) ? match.role : entry.role;
    const permissions = migrateStoredPermissions(
      (match as { permissions?: unknown }).permissions,
      role
    );
    return { ...entry, ...match, role, permissions };
  });
  const cases: SupportCase[] = (stored.cases ?? defaults.cases).map((c) => ({
    ...c,
    descriptionEn: c.descriptionEn ?? '',
    descriptionFr: c.descriptionFr ?? '',
    priority: c.priority ?? 'normal',
    category: c.category ?? 'account',
    notes: c.notes ?? [],
  }));
  const staffInvites: StaffInvitation[] = (stored.staffInvites ?? []).map((inv) => {
    const role = isStaffRole(inv.role) ? inv.role : 'support';
    return {
      ...inv,
      role,
      permissions: migrateStoredPermissions(inv.permissions, role),
      status: 'pending_invite',
      syntheticOnly: true,
    };
  });
  return {
    staff,
    staffInvites,
    cases,
    commercialRequests: (stored.commercialRequests ?? defaults.commercialRequests).map((c) => ({
      ...c,
      requestedAt: c.requestedAt ?? state.currentReferenceDate,
    })),
    partnerOnboardingPaused: Boolean(stored.partnerOnboardingPaused),
    partnerAccessSuspended: stored.partnerAccessSuspended ?? [],
  };
}

export function operatorRole(state: DemoState, actor: PersonaId): StaffRole | null {
  if (!isOperatorPersona(actor)) return null;
  const staff = getExtendedOperations(state).staff.find((s) => s.id === actor);
  if (!staff || !staff.enabled) return null;
  return staff.role;
}

export function operatorPermissions(state: DemoState, actor: PersonaId): OperatorPermission[] {
  if (!isOperatorPersona(actor) || !operatorRole(state, actor)) return [];
  return getExtendedOperations(state).staff.find((s) => s.id === actor)?.permissions ?? [];
}

export function hasOperatorPermission(
  state: DemoState,
  actor: PersonaId,
  permission: OperatorPermission
): boolean {
  return operatorPermissions(state, actor).includes(permission);
}

export function getOperatorStaffMember(state: DemoState, id: StaffId): OperatorStaffMember | undefined {
  return getExtendedOperations(state).staff.find((s) => s.id === id);
}

export function isLastAdministrator(state: DemoState, targetId: StaffId): boolean {
  const staff = getExtendedOperations(state).staff;
  const target = staff.find((s) => s.id === targetId);
  if (!target || !target.enabled || !target.permissions.includes('operators.manage')) return false;
  return !staff.some(
    (s) => s.id !== targetId && s.enabled && s.permissions.includes('operators.manage')
  );
}

export function isPartnerAccessSuspended(state: DemoState, partnerOrgId: string): boolean {
  return getExtendedOperations(state).partnerAccessSuspended.includes(partnerOrgId);
}

export type ExtendedCommand =
  | { kind: 'staff'; id: StaffId; role: StaffRole; enabled: boolean; permissions?: OperatorPermission[]; reason: string }
  | { kind: 'staffInvite'; displayName: string; syntheticEmail: string; role: StaffRole; permissions?: OperatorPermission[]; reason: string }
  | { kind: 'case'; id: string; status: CaseStatus; reason: string }
  | { kind: 'caseAssign'; id: string; assignee: StaffId | null; reason: string }
  | { kind: 'caseNote'; id: string; note: string; reason: string }
  | { kind: 'caseEscalate'; id: string; reason: string }
  | { kind: 'caseResolve'; id: string; resolution: string; reason: string }
  | { kind: 'commercial'; id: string; status: 'approved' | 'declined'; reason: string }
  | { kind: 'configuration'; paused: boolean; reason: string; confirmed?: boolean }
  | { kind: 'representative'; id: string; verify: boolean; issue: boolean; reason: string }
  | { kind: 'representativeStatus'; id: string; personId: Exclude<PersonaId, 'visitor'>; status: RepAuthorityStatus; reason: string }
  | { kind: 'organisation'; id: string; decision: 'approved' | 'declined'; reason: string }
  | { kind: 'partnerAccess'; id: string; suspended: boolean; reason: string }
  | { kind: 'assist'; targetType: 'person' | 'organisation' | 'partner'; targetId: string; reason: string };

export const EXTENDED_COMMAND_PERMISSION: Record<ExtendedCommand['kind'], OperatorPermission> = {
  staff: 'operators.manage',
  staffInvite: 'operators.manage',
  case: 'support.manage',
  caseAssign: 'support.manage',
  caseNote: 'support.manage',
  caseEscalate: 'support.manage',
  caseResolve: 'support.manage',
  commercial: 'commercial.decide',
  configuration: 'configuration.manage',
  representative: 'organisations.authority',
  representativeStatus: 'organisations.authority',
  organisation: 'organisations.review',
  partnerAccess: 'partners.access',
  assist: 'onboarding.assist',
};

export interface ExtendedCommandResult {
  nextState: DemoState;
  error?: string;
  target?: string;
  targetLabel?: string;
  scope?: string;
  detail?: string;
}

export function applyExtendedCommand(
  state: DemoState,
  actor: PersonaId,
  command: ExtendedCommand
): ExtendedCommandResult {
  if (!isOperatorPersona(actor) || !operatorRole(state, actor) || !hasOperatorPermission(state, actor, EXTENDED_COMMAND_PERMISSION[command.kind])) {
    return { nextState: state, error: 'denied' };
  }
  if (!command.reason.trim()) return { nextState: state, error: 'reason' };
  const ext = getExtendedOperations(state);
  let next: ExtendedOperations = {
    ...ext,
    staff: ext.staff.map((s) => ({ ...s, permissions: [...s.permissions] })),
    staffInvites: (ext.staffInvites ?? []).map((inv) => ({ ...inv, permissions: [...inv.permissions] })),
    cases: ext.cases.map((c) => ({ ...c, notes: [...c.notes] })),
    commercialRequests: [...ext.commercialRequests],
    partnerAccessSuspended: [...ext.partnerAccessSuspended],
  };
  let updated = state;
  let target = '';
  let targetLabel: string | undefined;
  let scope: string | undefined;
  let detail: string | undefined;
  const actorName = state.people[actor]?.fullName ?? 'Operator';
  const nextNoteId = (caseId: string) =>
    `note-${caseId.toLowerCase()}-${(next.cases.find((c) => c.id === caseId)?.notes.length ?? 0) + 1}`;

  if (command.kind === 'staff') {
    const member = next.staff.find((s) => s.id === command.id);
    if (!member || !['admin', 'support', 'commercial'].includes(command.role)) {
      return { nextState: state, error: 'target' };
    }
    if (command.id === actor) return { nextState: state, error: 'self' };
    if (!next.staff.some((s) => s.id === command.id)) return { nextState: state, error: 'target' };
    let nextPermissions: OperatorPermission[];
    if (command.permissions !== undefined) {
      const invalid = command.permissions.some((p) => !isOperatorPermission(p));
      if (invalid) return { nextState: state, error: 'target' };
      nextPermissions = ALL_OPERATOR_PERMISSIONS.filter((p) => command.permissions!.includes(p));
    } else if (command.role !== member.role) {
      nextPermissions = [...ROLE_PERMISSIONS[command.role]];
    } else {
      nextPermissions = [...member.permissions];
    }
    const actorPermissions = operatorPermissions(state, actor);
    if (nextPermissions.some((p) => !actorPermissions.includes(p))) {
      return { nextState: state, error: 'escalation' };
    }
    const currentlyAdmin = member.enabled && member.permissions.includes('operators.manage');
    const nextAdmin = command.enabled && nextPermissions.includes('operators.manage');
    if (currentlyAdmin && !nextAdmin && isLastAdministrator(state, command.id)) {
      return { nextState: state, error: 'last-admin' };
    }
    const unchanged =
      member.role === command.role &&
      member.enabled === command.enabled &&
      member.permissions.length === nextPermissions.length &&
      member.permissions.every((p) => nextPermissions.includes(p));
    if (unchanged) return { nextState: state, error: 'unchanged' };
    target = command.id;
    targetLabel = state.people[command.id]?.fullName ?? command.id;
    scope = 'operator:permissions';
    detail = `role ${member.role} -> ${command.role}; enabled ${member.enabled} -> ${command.enabled}; ${nextPermissions.length} permissions`;
    next.staff = next.staff.map((s) =>
      s.id === command.id
        ? { ...s, role: command.role, enabled: command.enabled, permissions: nextPermissions, updatedAt: state.currentReferenceDate }
        : s
    );
  } else if (command.kind === 'staffInvite') {
    const displayName = command.displayName.trim();
    const syntheticEmail = command.syntheticEmail.trim().toLowerCase();
    if (!displayName) return { nextState: state, error: 'displayName' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(syntheticEmail)) {
      return { nextState: state, error: 'email' };
    }
    if (!isStaffRole(command.role)) {
      return { nextState: state, error: 'target' };
    }
    const existingInvites = next.staffInvites ?? [];
    if (existingInvites.some((inv) => inv.syntheticEmail.toLowerCase() === syntheticEmail)) {
      return { nextState: state, error: 'duplicate_invite' };
    }
    let nextPermissions: OperatorPermission[];
    if (command.permissions !== undefined) {
      if (command.permissions.some((p) => !isOperatorPermission(p))) {
        return { nextState: state, error: 'target' };
      }
      nextPermissions = ALL_OPERATOR_PERMISSIONS.filter((p) => command.permissions!.includes(p));
    } else {
      nextPermissions = [...ROLE_PERMISSIONS[command.role]];
    }
    const actorPermissions = operatorPermissions(state, actor);
    if (nextPermissions.some((p) => !actorPermissions.includes(p))) {
      return { nextState: state, error: 'escalation' };
    }
    const inviteId = `INV-OP-${String(existingInvites.length + 1).padStart(3, '0')}`;
    const newInvite: StaffInvitation = {
      id: inviteId,
      displayName,
      syntheticEmail,
      role: command.role,
      permissions: nextPermissions,
      status: 'pending_invite',
      invitedBy: actor,
      invitedAt: state.currentReferenceDate,
      reason: command.reason.trim(),
      syntheticOnly: true,
    };
    next.staffInvites = [newInvite, ...existingInvites];
    target = inviteId;
    targetLabel = displayName;
    scope = 'operator:invitation';
    detail = `simulated pending invitation ${inviteId} (${command.role}, ${nextPermissions.length} permissions); no email sent, no credentials or access granted`;
  } else if (command.kind === 'case' || command.kind === 'caseAssign' || command.kind === 'caseNote' || command.kind === 'caseEscalate' || command.kind === 'caseResolve') {
    const current = next.cases.find((c) => c.id === command.id);
    if (!current) return { nextState: state, error: 'target' };
    target = current.id;
    targetLabel = current.titleEn;
    scope = `support:${current.id}`;
    if (command.kind === 'case') {
      if (!['open', 'investigating', 'escalated', 'resolved'].includes(command.status)) return { nextState: state, error: 'target' };
      if (current.status === command.status) return { nextState: state, error: 'unchanged' };
      next.cases = next.cases.map((c) =>
        c.id === current.id
          ? {
              ...c,
              status: command.status,
              updatedAt: state.currentReferenceDate,
              notes: [
                ...c.notes,
                {
                  id: nextNoteId(current.id),
                  at: state.currentReferenceDate,
                  actor,
                  actorName,
                  kind: 'status',
                  body: `Status changed ${current.status} -> ${command.status}. Reason: ${command.reason.trim()}`,
                },
              ],
            }
          : c
      );
      detail = `status ${current.status} -> ${command.status}`;
    } else if (command.kind === 'caseAssign') {
      if (command.assignee !== null) {
        const assignee = next.staff.find((s) => s.id === command.assignee && s.enabled);
        if (!assignee) return { nextState: state, error: 'assignee' };
      }
      if ((current.assignedTo ?? null) === command.assignee) return { nextState: state, error: 'unchanged' };
      const assigneeName = command.assignee ? state.people[command.assignee]?.fullName ?? command.assignee : 'Unassigned';
      next.cases = next.cases.map((c) =>
        c.id === current.id
          ? {
              ...c,
              assignedTo: command.assignee,
              updatedAt: state.currentReferenceDate,
              notes: [
                ...c.notes,
                {
                  id: nextNoteId(current.id),
                  at: state.currentReferenceDate,
                  actor,
                  actorName,
                  kind: 'assignment',
                  body: `Assigned to ${assigneeName}. Reason: ${command.reason.trim()}`,
                },
              ],
            }
          : c
      );
      detail = `assignee ${current.assignedTo ?? 'unassigned'} -> ${command.assignee ?? 'unassigned'}`;
    } else if (command.kind === 'caseNote') {
      if (!command.note.trim()) return { nextState: state, error: 'note' };
      next.cases = next.cases.map((c) =>
        c.id === current.id
          ? {
              ...c,
              updatedAt: state.currentReferenceDate,
              notes: [
                ...c.notes,
                { id: nextNoteId(current.id), at: state.currentReferenceDate, actor, actorName, kind: 'note', body: command.note.trim() },
              ],
            }
          : c
      );
      detail = 'note added';
    } else if (command.kind === 'caseEscalate') {
      if (current.status === 'resolved') return { nextState: state, error: 'unchanged' };
      if (current.status === 'escalated' && current.priority === 'high') return { nextState: state, error: 'unchanged' };
      next.cases = next.cases.map((c) =>
        c.id === current.id
          ? {
              ...c,
              status: 'escalated',
              priority: 'high',
              updatedAt: state.currentReferenceDate,
              notes: [
                ...c.notes,
                {
                  id: nextNoteId(current.id),
                  at: state.currentReferenceDate,
                  actor,
                  actorName,
                  kind: 'escalation',
                  body: `Escalated. Reason: ${command.reason.trim()}`,
                },
              ],
            }
          : c
      );
      detail = `status ${current.status} -> escalated; priority ${current.priority} -> high`;
    } else {
      if (!command.resolution.trim()) return { nextState: state, error: 'resolution' };
      if (current.status === 'resolved') return { nextState: state, error: 'unchanged' };
      next.cases = next.cases.map((c) =>
        c.id === current.id
          ? {
              ...c,
              status: 'resolved',
              resolutionNote: command.resolution.trim(),
              updatedAt: state.currentReferenceDate,
              notes: [
                ...c.notes,
                {
                  id: nextNoteId(current.id),
                  at: state.currentReferenceDate,
                  actor,
                  actorName,
                  kind: 'resolution',
                  body: `Resolved: ${command.resolution.trim()}. Reason: ${command.reason.trim()}`,
                },
              ],
            }
          : c
      );
      detail = `status ${current.status} -> resolved; no verification evidence or account access changed`;
    }
  } else if (command.kind === 'commercial') {
    if (!next.commercialRequests.some((c) => c.id === command.id && c.status === 'pending') || !['approved', 'declined'].includes(command.status)) {
      return { nextState: state, error: 'target' };
    }
    const request = next.commercialRequests.find((c) => c.id === command.id)!;
    target = command.id;
    targetLabel = request.id;
    scope = 'commercial:proposal';
    detail = `status pending -> ${command.status}; no payment or entitlement created`;
    next.commercialRequests = next.commercialRequests.map((c) =>
      c.id === command.id
        ? {
            ...c,
            status: command.status,
            decidedAt: state.currentReferenceDate,
            decidedBy: actor,
            decisionReason: command.reason.trim(),
          }
        : c
    );
  } else if (command.kind === 'configuration') {
    if (command.confirmed === false) return { nextState: state, error: 'confirm' };
    if (next.partnerOnboardingPaused === command.paused) return { nextState: state, error: 'unchanged' };
    target = 'partner-onboarding';
    targetLabel = 'partner-onboarding';
    scope = 'configuration:partner-onboarding';
    detail = `partnerOnboardingPaused ${next.partnerOnboardingPaused} -> ${command.paused}; existing batches, drafts and invitations preserved`;
    next.partnerOnboardingPaused = command.paused;
  } else if (command.kind === 'representative') {
    const org = state.organisations.find((o) => o.id === command.id && o.claimStatus === 'approved' && !hasPartnerRelationship(o));
    const person = org?.claimSubmittedBy && state.people[org.claimSubmittedBy];
    if (
      !org ||
      !person ||
      isOperatorPersona(person.id) ||
      !org.claimEvidenceNote?.trim() ||
      org.representatives.some((r) => r.personId === person.id) ||
      (!command.verify && !command.issue)
    ) {
      return { nextState: state, error: 'target' };
    }
    target = org.id;
    targetLabel = org.name;
    scope = 'organisation:authority';
    detail = `delegated representative ${person.id}; verify=${command.verify}; issue=${command.issue}`;
    updated = {
      ...state,
      organisations: state.organisations.map((o) =>
        o.id === org.id
          ? {
              ...o,
              representatives: [
                ...o.representatives,
                {
                  personId: person.id,
                  personName: person.fullName,
                  roleTitle: 'Delegated representative',
                  authorityStatus: 'active' as const,
                  canVerifyRecords: command.verify,
                  canIssueOffers: command.issue,
                  canManageRepresentatives: false,
                  scopeNote: 'Synthetic operator-reviewed delegation',
                  updatedAt: state.currentReferenceDate,
                },
              ],
            }
          : o
      ),
    };
  } else if (command.kind === 'representativeStatus') {
    const org = state.organisations.find((o) => o.id === command.id && !hasPartnerRelationship(o));
    const rep = org?.representatives.find((r) => r.personId === command.personId);
    if (!org || !rep || !['active', 'suspended', 'revoked'].includes(command.status)) {
      return { nextState: state, error: 'target' };
    }
    // Repeating a status is still a decision when it replaces one that came from a membership suspension.
    if (rep.authorityStatus === command.status && !rep.suspendedWithMembership) return { nextState: state, error: 'unchanged' };
    target = org.id;
    targetLabel = org.name;
    scope = 'organisation:authority';
    detail = `representative ${rep.personId} authority ${rep.authorityStatus} -> ${command.status}`;
    updated = {
      ...state,
      organisations: state.organisations.map((o) =>
        o.id === org.id
          ? {
              ...o,
              representatives: o.representatives.map((r) =>
                r.personId === command.personId
                  ? { ...r, authorityStatus: command.status, suspendedWithMembership: false, updatedAt: state.currentReferenceDate }
                  : r
              ),
            }
          : o
      ),
    };
    if (command.status !== 'active') updated = withAuthorityLost(updated, org.id, command.personId);
  } else if (command.kind === 'organisation') {
    const org = state.organisations.find((o) => o.id === command.id && o.claimStatus === 'under_review' && !hasPartnerRelationship(o));
    if (!org || !org.claimEvidenceNote?.trim() || !['approved', 'declined'].includes(command.decision)) {
      return { nextState: state, error: 'target' };
    }
    target = org.id;
    targetLabel = org.name;
    scope = 'organisation:claim';
    detail = `claim under_review -> ${command.decision}; directory status only, no representative authority granted`;
    const historyEntry = {
      id: `claim-${org.id}-${(org.claimHistory?.length ?? 0) + 1}`,
      date: state.currentReferenceDate,
      action: command.decision === 'approved' ? ('approved' as const) : ('declined' as const),
      actorName,
      note: command.reason.trim(),
    };
    // Claim approval establishes the directory status only. Representatives retain separate authority.
    updated = {
      ...state,
      organisations: state.organisations.map((o) =>
        o.id === org.id
          ? {
              ...o,
              claimStatus: command.decision,
              claimDeclineReason: command.decision === 'declined' ? command.reason.trim() : undefined,
              claimHistory: [...(o.claimHistory ?? []), historyEntry],
            }
          : o
      ),
    };
  } else if (command.kind === 'partnerAccess') {
    const org = state.organisations.find((o) => o.id === command.id && hasPartnerRelationship(o));
    if (!org) return { nextState: state, error: 'target' };
    const already = next.partnerAccessSuspended.includes(org.id);
    if (already === command.suspended) return { nextState: state, error: 'unchanged' };
    target = org.id;
    targetLabel = org.name;
    scope = 'partner:access';
    detail = `partner relationship operational access suspended ${already} -> ${command.suspended}; directory approval and representative authority unchanged`;
    next.partnerAccessSuspended = command.suspended
      ? [...next.partnerAccessSuspended, org.id]
      : next.partnerAccessSuspended.filter((id) => id !== org.id);
  } else {
    // Assisted onboarding case creation.
    let label = '';
    if (command.targetType === 'person') {
      const person = state.people[command.targetId as Exclude<PersonaId, 'visitor'>];
      if (!person || isOperatorPersona(person.id)) return { nextState: state, error: 'target' };
      label = person.fullName;
    } else if (command.targetType === 'organisation') {
      const org = state.organisations.find((o) => o.id === command.targetId);
      if (!org) return { nextState: state, error: 'target' };
      label = org.name;
    } else {
      const org = state.organisations.find((o) => o.id === command.targetId && hasPartnerRelationship(o));
      if (!org) return { nextState: state, error: 'target' };
      label = org.name;
    }
    const nextNumber = next.cases.length + 1;
    const caseId = `SUP-${String(nextNumber).padStart(3, '0')}`;
    const newCase: SupportCase = {
      id: caseId,
      titleEn: `Assisted onboarding: ${label}`,
      titleFr: `Intégration assistée : ${label}`,
      descriptionEn: `Synthetic assisted onboarding case created by an operator. Consent, claim review and visibility choices remain with the responsible party.`,
      descriptionFr: `Dossier synthétique d’intégration assistée créé par un opérateur. Le consentement, l’examen de la demande et les choix de visibilité restent à la partie responsable.`,
      status: 'open',
      priority: 'normal',
      category: 'onboarding',
      personId: command.targetType === 'person' ? (command.targetId as Exclude<PersonaId, 'visitor'>) : undefined,
      organisationId: command.targetType === 'organisation' ? command.targetId : undefined,
      partnerOrgId: command.targetType === 'partner' ? command.targetId : undefined,
      assignedTo: 'operator-support',
      createdAt: state.currentReferenceDate,
      notes: [
        {
          id: `note-${caseId.toLowerCase()}-1`,
          at: state.currentReferenceDate,
          actor,
          actorName,
          kind: 'note',
          body: `Assistance requested: ${command.reason.trim()}`,
        },
      ],
    };
    next.cases = [newCase, ...next.cases];
    target = `${command.targetType}:${command.targetId}`;
    targetLabel = label;
    scope = 'onboarding:assist';
    detail = `assisted case ${caseId} created; no consent, claim or visibility decision changed`;
  }
  return {
    nextState: { ...updated, operatorOps: { ...state.operatorOps!, extended: next } },
    target,
    targetLabel,
    scope,
    detail,
  };
}

export function getOrganisationHistory(org: { claimHistory?: import('./types').ClaimHistoryEntry[] }, orgId: string) {
  return (org.claimHistory ?? []).map((entry) => ({ ...entry, orgId }));
}

export type { OrgRepresentative };
