import type { DemoState, PersonaId } from './types';
import {
  applyExtendedCommand,
  EXTENDED_COMMAND_PERMISSION,
  getExtendedOperations,
  hasOperatorPermission,
  isOperatorPersona,
  operatorRole,
} from './operatorExtended';
import type { ExtendedCommand, ExtendedOperations, OperatorPermission } from './operatorExtended';
import { recordEvaluationOperatorFlag } from './evaluation';
import { recordTrustOutcome, type TrustOutcomeStatus } from './operatorTrust';
import {
  createServiceNoticeDraft,
  recordDeliveryOutcome,
  recordOnboardingOutcome,
  updateServiceNotice,
  type ServiceNoticeStatus,
  type ServiceNoticeType,
} from './operatorOps';

export type OperatorTab =
  | 'overview'
  | 'onboarding'
  | 'evaluations'
  | 'usage'
  | 'accounts'
  | 'operators'
  | 'organisations'
  | 'partners'
  | 'support'
  | 'catalogue'
  | 'health'
  | 'configuration'
  | 'audit';

export type IncidentStatus = 'open' | 'investigating' | 'resolved';

export interface OperatorIncident {
  id: string;
  titleEn: string;
  titleFr: string;
  service: 'discovery' | 'notifications' | 'extraction';
  status: IncidentStatus;
  summaryEn?: string;
  summaryFr?: string;
  openedAt?: string;
  updatedAt?: string;
}

export interface CatalogueOffer {
  id: string;
  titleEn: string;
  titleFr: string;
  core: boolean;
  listed: boolean;
  price?: number;
  currency?: 'BIF' | 'UGX' | 'RWF' | 'KES' | 'USD';
  descriptionEn?: string;
  descriptionFr?: string;
}

export interface OperatorAuditEntry {
  id: string;
  action: string;
  target: string;
  targetLabel?: string;
  scope: string;
  reason: string;
  date: string;
  time: string;
  actor?: PersonaId;
  outcome: 'completed';
  detail?: string;
}

export interface OperatorOperations {
  extended?: ExtendedOperations;
  suspended: Exclude<PersonaId, 'visitor'>[];
  incidents: OperatorIncident[];
  catalogue: CatalogueOffer[];
  maintenanceNotice: boolean;
  release: { version: string; status: 'staged' | 'released'; notesEn?: string; notesFr?: string };
  audit: OperatorAuditEntry[];
}

export function getOperatorOperations(state: DemoState): OperatorOperations {
  const defaults: OperatorOperations = {
    suspended: ['peter'],
    incidents: [
      {
        id: 'INC-001',
        titleEn: 'Delayed invitation notifications',
        titleFr: 'Notifications d’invitation retardées',
        service: 'notifications',
        status: 'open',
        summaryEn: 'Synthetic queued invitations show delayed delivery in the demo. No live notification service is monitored.',
        summaryFr: 'Les invitations synthétiques en file montrent un retard de livraison simulé. Aucun service de notification réel n’est surveillé.',
        openedAt: '2026-12-18',
        updatedAt: '2026-12-19',
      },
      {
        id: 'INC-002',
        titleEn: 'Synthetic CV extraction recovered',
        titleFr: 'Extraction CV synthétique rétablie',
        service: 'extraction',
        status: 'resolved',
        summaryEn: 'The bundled synthetic CV extraction sample was restored. No external service is connected.',
        summaryFr: 'L’exemple synthétique d’extraction CV a été rétabli. Aucun service externe n’est connecté.',
        openedAt: '2026-12-11',
        updatedAt: '2026-12-12',
      },
      {
        id: 'INC-003',
        titleEn: 'Slow public discovery search in demo',
        titleFr: 'Recherche de découverte publique lente en démo',
        service: 'discovery',
        status: 'investigating',
        summaryEn: 'Synthetic local search latency review. This is a simulated incident register entry, not live telemetry.',
        summaryFr: 'Revue synthétique de latence de la recherche locale. Il s’agit d’une entrée simulée du registre, pas de télémétrie réelle.',
        openedAt: '2026-12-17',
        updatedAt: '2026-12-18',
      },
    ],
    catalogue: [
      {
        id: 'core',
        titleEn: 'Core Work Passport',
        titleFr: 'Passeport professionnel de base',
        core: true,
        listed: true,
        descriptionEn: 'Passport creation, record maintenance, scoped verification and discovery remain free.',
        descriptionFr: 'Création du passeport, mise à jour des expériences, vérification ciblée et découverte restent gratuites.',
      },
      {
        id: 'assisted',
        titleEn: 'Assisted credential verification',
        titleFr: 'Vérification assistée des qualifications',
        core: false,
        listed: false,
        descriptionEn: 'Proposed optional service. No price, payment or entitlement is approved.',
        descriptionFr: 'Service facultatif proposé. Aucun prix, paiement ou droit n’est approuvé.',
      },
      {
        id: 'enterprise',
        titleEn: 'Recruitment integration services',
        titleFr: 'Services d’intégration recrutement',
        core: false,
        listed: false,
        descriptionEn: 'Proposed partner integration service. Core discovery and verification stay free.',
        descriptionFr: 'Service d’intégration partenaire proposé. La découverte et la vérification de base restent gratuites.',
      },
    ],
    maintenanceNotice: false,
    release: {
      version: 'demo-2026.12.1',
      status: 'staged',
      notesEn: 'Simulated release readiness packet for the synthetic prototype environment.',
      notesFr: 'Paquet simulé de préparation de version pour l’environnement prototype synthétique.',
    },
    audit: [],
  };
  if (!state.operatorOps) return defaults;
  const ops = state.operatorOps;
  return {
    suspended: ops.suspended ?? defaults.suspended,
    incidents: (ops.incidents ?? defaults.incidents).map((i, idx) => ({
      ...(defaults.incidents[idx] ?? {}),
      ...i,
    })),
    catalogue: ops.catalogue ?? defaults.catalogue,
    maintenanceNotice: Boolean(ops.maintenanceNotice),
    release: ops.release ?? defaults.release,
    audit: (ops.audit ?? []).map((entry) => ({
      ...entry,
      scope: entry.scope ?? entry.action.split(':')[0] ?? 'platform',
      time: entry.time ?? '09:00',
      outcome: entry.outcome ?? 'completed',
    })),
    extended: ops.extended,
  };
}

export function isPlatformAccountActive(state: DemoState, id: PersonaId): boolean {
  if (id === 'visitor') return true;
  if (isOperatorPersona(id)) return operatorRole(state, id) !== null;
  return !(state.operatorOps?.suspended ?? ['peter']).includes(id);
}

export function canOperatePlatform(state: DemoState, actor: PersonaId): boolean {
  return isOperatorPersona(actor) && isPlatformAccountActive(state, actor);
}

export function canOperate(state: DemoState, actor: PersonaId, permission: OperatorPermission): boolean {
  return canOperatePlatform(state, actor) && hasOperatorPermission(state, actor, permission);
}

export type OperatorCommand =
  | ExtendedCommand
  | { kind: 'account'; personId: Exclude<PersonaId, 'visitor'>; suspended: boolean; reason: string }
  | { kind: 'incident'; id: string; status: IncidentStatus; reason: string }
  | { kind: 'release'; reason: string }
  | { kind: 'notice'; enabled: boolean; reason: string }
  | { kind: 'offer'; id: string; listed: boolean; price?: number; currency?: CatalogueOffer['currency']; reason: string }
  | { kind: 'evaluationFlag'; assignmentId: string; reason: string }
  | { kind: 'trustOutcome'; ref: string; status: TrustOutcomeStatus; reason: string }
  | { kind: 'opsDeliveryOutcome'; ref: string; status: 'investigating' | 'resolved'; reason: string }
  | { kind: 'opsOnboardingOutcome'; ref: string; status: 'in_progress' | 'resolved'; reason: string }
  | { kind: 'opsNoticeUpdate'; ref: string; status: ServiceNoticeStatus; reason: string }
  | {
      kind: 'opsNoticeDraft';
      noticeType: ServiceNoticeType;
      title: string;
      audience: string;
      affectedServiceId: string;
      message: string;
      relatedIncidentId?: string;
      reason: string;
    };

const BASE_COMMAND_PERMISSION: Record<
  | 'account'
  | 'incident'
  | 'release'
  | 'notice'
  | 'offer'
  | 'evaluationFlag'
  | 'trustOutcome'
  | 'opsDeliveryOutcome'
  | 'opsOnboardingOutcome'
  | 'opsNoticeUpdate'
  | 'opsNoticeDraft',
  OperatorPermission
> = {
  account: 'accounts.suspend',
  incident: 'health.manage',
  release: 'health.manage',
  notice: 'configuration.manage',
  offer: 'commercial.propose',
  evaluationFlag: 'evaluations.flag',
  trustOutcome: 'support.manage',
  opsDeliveryOutcome: 'support.manage',
  opsOnboardingOutcome: 'onboarding.assist',
  opsNoticeUpdate: 'configuration.manage',
  opsNoticeDraft: 'configuration.manage',
};

export const EXTENDED_COMMAND_KINDS = Object.keys(EXTENDED_COMMAND_PERMISSION) as ExtendedCommand['kind'][];

function nextAuditMeta(state: DemoState, ops: OperatorOperations): { id: string; date: string; time: string } {
  const index = ops.audit.length;
  const totalMinutes = 9 * 60 + (index * 7) % (10 * 60);
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const mm = String(totalMinutes % 60).padStart(2, '0');
  return { id: `audit-${index + 1}`, date: state.currentReferenceDate, time: `${hh}:${mm}` };
}

function extendedAuditAction(actor: PersonaId, command: ExtendedCommand, state: DemoState): string {
  switch (command.kind) {
    case 'staff':
      return 'operator:permissions-updated';
    case 'case':
      return `case:${command.status}`;
    case 'caseAssign':
      return 'case:assigned';
    case 'caseNote':
      return 'case:note';
    case 'caseEscalate':
      return 'case:escalated';
    case 'caseResolve':
      return 'case:resolved';
    case 'commercial':
      return `commercial:${command.status}`;
    case 'configuration':
      return command.paused ? 'configuration:onboarding-paused' : 'configuration:onboarding-resumed';
    case 'representative':
      return 'representative:granted';
    case 'representativeStatus':
      return `representative:${command.status}`;
    case 'organisation':
      return `organisation:${command.decision}`;
    case 'partnerAccess':
      return command.suspended ? 'partner:access-suspended' : 'partner:access-restored';
    case 'assist': {
      const ext = getExtendedOperations(state);
      const latest = ext.cases[0]?.id ?? '';
      return `onboarding:assist-created${latest ? `:${latest}` : ''}`;
    }
    default:
      return 'operator:updated';
  }
}

export function applyOperatorCommand(
  state: DemoState,
  actor: PersonaId,
  command: OperatorCommand
): { nextState: DemoState; error?: string } {
  if (!canOperatePlatform(state, actor)) return { nextState: state, error: 'denied' };
  if (!command.reason.trim()) return { nextState: state, error: 'reason' };
  const ops = getOperatorOperations(state);
  const operationState: DemoState = { ...state, operatorOps: ops };

  if (EXTENDED_COMMAND_KINDS.includes(command.kind as ExtendedCommand['kind'])) {
    const extCommand = command as ExtendedCommand;
    const result = applyExtendedCommand(operationState, actor, extCommand);
    if (result.error) return { nextState: state, error: result.error };
    const updated = getExtendedOperations(result.nextState);
    const auditBase = nextAuditMeta(state, ops);
    const entry: OperatorAuditEntry = {
      ...auditBase,
      action: extendedAuditAction(actor, extCommand, result.nextState),
      target: result.target ?? '',
      targetLabel: result.targetLabel,
      scope: result.scope ?? extCommand.kind,
      reason: command.reason.trim(),
      actor,
      outcome: 'completed',
      detail: result.detail,
    };
    return {
      nextState: {
        ...result.nextState,
        operatorOps: {
          ...getOperatorOperations(result.nextState),
          extended: updated,
          audit: [entry, ...ops.audit],
        },
      },
    };
  }

  const baseCommand = command as Exclude<OperatorCommand, ExtendedCommand>;
  const permission = BASE_COMMAND_PERMISSION[baseCommand.kind];
  if (!hasOperatorPermission(state, actor, permission)) return { nextState: state, error: 'denied' };

  if (baseCommand.kind === 'evaluationFlag') {
    const flagResult = recordEvaluationOperatorFlag(state, actor, baseCommand.assignmentId, baseCommand.reason);
    if (flagResult.error) return { nextState: state, error: flagResult.error };
    const auditBase = nextAuditMeta(state, ops);
    const entry: OperatorAuditEntry = {
      ...auditBase,
      action: 'evaluation:flagged',
      target: flagResult.target ?? '',
      targetLabel: flagResult.targetLabel,
      scope: 'evaluations:support',
      reason: baseCommand.reason.trim(),
      actor,
      outcome: 'completed',
      detail: flagResult.detail,
    };
    return {
      nextState: {
        ...flagResult.nextState,
        operatorOps: {
          ...getOperatorOperations(flagResult.nextState),
          audit: [entry, ...ops.audit],
        },
      },
    };
  }

  if (baseCommand.kind === 'trustOutcome') {
    const outcome = recordTrustOutcome(state, actor, baseCommand.ref, baseCommand.status, baseCommand.reason);
    if (outcome.error) return { nextState: state, error: outcome.error };
    const entry: OperatorAuditEntry = {
      ...nextAuditMeta(state, ops),
      action: `trust:${baseCommand.status}`,
      target: baseCommand.ref,
      targetLabel: baseCommand.ref,
      scope: 'trust:prototype',
      // The note stays in the matter history (support.view); audit readers may not hold that permission.
      reason: 'Trust & Safety prototype outcome recorded; note held in the matter history.',
      actor,
      outcome: 'completed',
      detail: `prototype matter status ${outcome.previous} -> ${baseCommand.status}; no account, claim or credential changed`,
    };
    return { nextState: { ...outcome.nextState, operatorOps: { ...ops, audit: [entry, ...ops.audit] } } };
  }

  if (baseCommand.kind === 'opsDeliveryOutcome') {
    const outcome = recordDeliveryOutcome(state, actor, baseCommand.ref, baseCommand.status, baseCommand.reason);
    if (outcome.error) return { nextState: state, error: outcome.error };
    const entry: OperatorAuditEntry = {
      ...nextAuditMeta(state, ops),
      action: `ops:delivery-${baseCommand.status}`,
      target: baseCommand.ref,
      targetLabel: baseCommand.ref,
      scope: 'operations:delivery',
      reason: baseCommand.reason.trim(),
      actor,
      outcome: 'completed',
      detail: `simulated delivery exception ${outcome.previous} -> ${baseCommand.status}`,
    };
    return { nextState: { ...outcome.nextState, operatorOps: { ...ops, audit: [entry, ...ops.audit] } } };
  }

  if (baseCommand.kind === 'opsOnboardingOutcome') {
    const outcome = recordOnboardingOutcome(state, actor, baseCommand.ref, baseCommand.status, baseCommand.reason);
    if (outcome.error) return { nextState: state, error: outcome.error };
    const entry: OperatorAuditEntry = {
      ...nextAuditMeta(state, ops),
      action: `ops:onboarding-${baseCommand.status}`,
      target: baseCommand.ref,
      targetLabel: baseCommand.ref,
      scope: 'operations:onboarding',
      reason: baseCommand.reason.trim(),
      actor,
      outcome: 'completed',
      detail: `simulated onboarding blocker ${outcome.previous} -> ${baseCommand.status}`,
    };
    return { nextState: { ...outcome.nextState, operatorOps: { ...ops, audit: [entry, ...ops.audit] } } };
  }

  if (baseCommand.kind === 'opsNoticeUpdate') {
    const outcome = updateServiceNotice(state, actor, baseCommand.ref, baseCommand.status, baseCommand.reason);
    if (outcome.error) return { nextState: state, error: outcome.error };
    const maintenanceNotice = baseCommand.status === 'published' ? true : baseCommand.status === 'withdrawn' ? false : ops.maintenanceNotice;
    const entry: OperatorAuditEntry = {
      ...nextAuditMeta(state, ops),
      action: `ops:notice-${baseCommand.status}`,
      target: baseCommand.ref,
      targetLabel: baseCommand.ref,
      scope: 'operations:notices',
      reason: baseCommand.reason.trim(),
      actor,
      outcome: 'completed',
      detail: `simulated service notice ${outcome.previous} -> ${baseCommand.status}; no external communication sent`,
    };
    return {
      nextState: {
        ...outcome.nextState,
        operatorOps: { ...ops, maintenanceNotice, audit: [entry, ...ops.audit] },
      },
    };
  }

  if (baseCommand.kind === 'opsNoticeDraft') {
    const outcome = createServiceNoticeDraft(state, actor, {
      type: baseCommand.noticeType,
      title: baseCommand.title,
      audience: baseCommand.audience,
      affectedServiceId: baseCommand.affectedServiceId,
      message: baseCommand.message,
      relatedIncidentId: baseCommand.relatedIncidentId,
    });
    if (outcome.error) return { nextState: state, error: outcome.error };
    const entry: OperatorAuditEntry = {
      ...nextAuditMeta(state, ops),
      action: 'ops:notice-draft-created',
      target: outcome.ref ?? 'notice',
      targetLabel: baseCommand.title.trim(),
      scope: 'operations:notices',
      reason: baseCommand.reason.trim(),
      actor,
      outcome: 'completed',
      detail: 'simulated draft service notice created; no external communication sent',
    };
    return {
      nextState: {
        ...outcome.nextState,
        operatorOps: { ...ops, audit: [entry, ...ops.audit] },
      },
    };
  }

  const next: OperatorOperations = {
    ...ops,
    suspended: [...ops.suspended],
    incidents: ops.incidents.map((i) => ({ ...i })),
    catalogue: ops.catalogue.map((o) => ({ ...o })),
    audit: [...ops.audit],
  };
  let target = '';
  let targetLabel: string | undefined;
  let scope = '';
  let detail = '';
  let action = '';
  if (baseCommand.kind === 'account') {
    if (isOperatorPersona(baseCommand.personId) || !state.people[baseCommand.personId]) return { nextState: state, error: 'target' };
    const already = next.suspended.includes(baseCommand.personId);
    if (already === baseCommand.suspended) return { nextState: state, error: 'unchanged' };
    target = baseCommand.personId;
    targetLabel = state.people[baseCommand.personId].fullName;
    scope = 'account:access';
    action = baseCommand.suspended ? 'account:suspended' : 'account:restored';
    detail = `platform account active ${!already} -> ${!baseCommand.suspended}`;
    next.suspended = baseCommand.suspended
      ? [...next.suspended, baseCommand.personId]
      : next.suspended.filter((id) => id !== baseCommand.personId);
  } else if (baseCommand.kind === 'incident') {
    const incident = next.incidents.find((i) => i.id === baseCommand.id);
    if (!incident || !['open', 'investigating', 'resolved'].includes(baseCommand.status)) return { nextState: state, error: 'target' };
    if (incident.status === baseCommand.status) return { nextState: state, error: 'unchanged' };
    target = baseCommand.id;
    targetLabel = incident.titleEn;
    scope = 'health:incidents';
    action = `incident:${baseCommand.status}`;
    detail = `incident ${incident.id} status ${incident.status} -> ${baseCommand.status}; simulated register only`;
    next.incidents = next.incidents.map((i) =>
      i.id === baseCommand.id
        ? { ...i, status: baseCommand.status, updatedAt: state.currentReferenceDate }
        : i
    );
  } else if (baseCommand.kind === 'release') {
    if (next.release?.status !== 'staged') return { nextState: state, error: 'unchanged' };
    target = next.release.version;
    targetLabel = next.release.version;
    scope = 'health:release';
    action = 'release:simulated';
    detail = 'release readiness marked simulated complete; no deployment occurred';
    next.release = { ...next.release, status: 'released' };
  } else if (baseCommand.kind === 'notice') {
    if (next.maintenanceNotice === baseCommand.enabled) return { nextState: state, error: 'unchanged' };
    target = 'platform-notice';
    targetLabel = 'Platform notice';
    scope = 'configuration:notice';
    action = baseCommand.enabled ? 'notice:enabled' : 'notice:disabled';
    detail = `maintenance notice ${next.maintenanceNotice} -> ${baseCommand.enabled}`;
    next.maintenanceNotice = baseCommand.enabled;
  } else {
    const offer = next.catalogue.find((o) => o.id === baseCommand.id);
    if (!offer || offer.core) return { nextState: state, error: 'target' };
    if (
      baseCommand.price !== undefined &&
      (!Number.isFinite(baseCommand.price) || baseCommand.price <= 0 || !baseCommand.currency)
    ) {
      return { nextState: state, error: 'price' };
    }
    if (
      offer.listed === baseCommand.listed &&
      offer.price === baseCommand.price &&
      offer.currency === baseCommand.currency
    ) {
      return { nextState: state, error: 'unchanged' };
    }
    target = baseCommand.id;
    targetLabel = offer.titleEn;
    scope = 'commercial:proposal';
    action = baseCommand.listed ? 'offer:listed' : 'offer:unlisted';
    detail = `proposal listed ${offer.listed} -> ${baseCommand.listed}; core remains free; no payment or entitlement`;
    next.catalogue = next.catalogue.map((o) =>
      o.id === baseCommand.id
        ? { ...o, listed: baseCommand.listed, price: baseCommand.price, currency: baseCommand.currency }
        : o
    );
  }
  const auditBase = nextAuditMeta(state, ops);
  next.audit = [
    {
      ...auditBase,
      action,
      target,
      targetLabel,
      scope,
      reason: baseCommand.reason.trim(),
      actor,
      outcome: 'completed',
      detail,
    },
    ...ops.audit,
  ];
  return { nextState: { ...state, operatorOps: next } };
}
