import type { DemoState, PersonaId } from './types';
import { applyExtendedCommand, isOperatorPersona, operatorRole } from './operatorExtended';
import type { ExtendedCommand, ExtendedOperations } from './operatorExtended';

export type OperatorTab = 'overview' | 'accounts' | 'organisations' | 'partners' | 'onboarding' | 'usage' | 'catalogue' | 'support' | 'health' | 'audit' | 'configuration';
export type IncidentStatus = 'open' | 'investigating' | 'resolved';
export interface OperatorIncident {
  id: string;
  titleEn: string;
  titleFr: string;
  service: 'discovery' | 'notifications' | 'extraction';
  status: IncidentStatus;
}
export interface CatalogueOffer {
  id: string;
  titleEn: string;
  titleFr: string;
  core: boolean;
  listed: boolean;
  price?: number;
  currency?: 'BIF' | 'UGX' | 'RWF' | 'KES' | 'USD';
}
export interface OperatorOperations {
  extended?: ExtendedOperations;
  suspended: Exclude<PersonaId, 'visitor'>[];
  incidents: OperatorIncident[];
  catalogue: CatalogueOffer[];
  maintenanceNotice: boolean;
  release: { version: string; status: 'staged' | 'released' };
  audit: { id: string; action: string; target: string; reason: string; date: string; actor?: PersonaId }[];
}

export function getOperatorOperations(state: DemoState): OperatorOperations {
  return state.operatorOps ?? {
    suspended: [],
    incidents: [
      { id: 'INC-001', titleEn: 'Delayed invitation notifications', titleFr: 'Notifications d’invitation retardées', service: 'notifications', status: 'open' },
      { id: 'INC-002', titleEn: 'Synthetic CV extraction recovered', titleFr: 'Extraction CV synthétique rétablie', service: 'extraction', status: 'resolved' },
    ],
    catalogue: [
      { id: 'core', titleEn: 'Core Work Passport', titleFr: 'Passeport de travail de base', core: true, listed: true },
      { id: 'assisted', titleEn: 'Assisted credential verification', titleFr: 'Vérification assistée des qualifications', core: false, listed: false },
      { id: 'enterprise', titleEn: 'Recruitment integration services', titleFr: 'Services d’intégration recrutement', core: false, listed: false },
    ],
    maintenanceNotice: false,
    release: { version: 'demo-2026.12.1', status: 'staged' },
    audit: [],
  };
}

export function isPlatformAccountActive(state: DemoState, id: PersonaId): boolean {
  if (id === 'visitor') return true;
  if (isOperatorPersona(id) && !operatorRole(state, id)) return false;
  return !(state.operatorOps?.suspended ?? []).includes(id);
}

export function canOperatePlatform(state: DemoState, actor: PersonaId): boolean {
  return isOperatorPersona(actor) && isPlatformAccountActive(state, actor);
}

export type OperatorCommand = ExtendedCommand
  | { kind: 'account'; personId: Exclude<PersonaId, 'visitor'>; suspended: boolean; reason: string }
  | { kind: 'incident'; id: string; status: IncidentStatus; reason: string }
  | { kind: 'release'; reason: string }
  | { kind: 'notice'; enabled: boolean; reason: string }
  | { kind: 'offer'; id: string; listed: boolean; price?: number; currency?: CatalogueOffer['currency']; reason: string };

export function applyOperatorCommand(state: DemoState, actor: PersonaId, command: OperatorCommand): { nextState: DemoState; error?: string } {
  if (!canOperatePlatform(state, actor)) return { nextState: state, error: 'denied' };
  if (!command.reason.trim()) return { nextState: state, error: 'reason' };
  const ops = getOperatorOperations(state);
  const extendedKinds = ['staff','case','commercial','configuration','organisation','representative'];
  if (extendedKinds.includes(command.kind)) {
    const result = applyExtendedCommand({ ...state, operatorOps: ops }, actor, command as ExtendedCommand);
    if (result.error) return { nextState: state, error: result.error };
    const updated = result.nextState.operatorOps!;
    return { nextState: { ...result.nextState, operatorOps: { ...updated, audit: [
      { id: 'audit-' + (ops.audit.length + 1), action: command.kind, target: result.target ?? '', reason: command.reason.trim(), date: state.currentReferenceDate, actor },
      ...ops.audit
    ] } } };
  }
  if (operatorRole(state, actor) !== 'admin' && !(operatorRole(state, actor) === 'commercial' && command.kind === 'offer')) return { nextState: state, error: 'denied' };
  // Remaining commands are restricted to platform administrators.
  const baseCommand = command as Exclude<OperatorCommand, ExtendedCommand>;
  let next = { ...ops };
  let target = '';
  if (baseCommand.kind === 'account') {
    if (isOperatorPersona(baseCommand.personId) || !state.people[baseCommand.personId]) return { nextState: state, error: 'target' };
    const already = ops.suspended.includes(baseCommand.personId);
    if (already === baseCommand.suspended) return { nextState: state, error: 'unchanged' };
    target = baseCommand.personId;
    next.suspended = baseCommand.suspended ? [...ops.suspended, baseCommand.personId] : ops.suspended.filter(id => id !== baseCommand.personId);
  } else if (baseCommand.kind === 'incident') {
    if (!ops.incidents.some(i => i.id === baseCommand.id)) return { nextState: state, error: 'target' };
    target = baseCommand.id;
    next.incidents = ops.incidents.map(i => i.id === baseCommand.id ? { ...i, status: baseCommand.status } : i);
  } else if (baseCommand.kind === 'release') {
    if (ops.release?.status !== 'staged') return { nextState: state, error: 'unchanged' };
    target = ops.release.version;
    next.release = { ...ops.release, status: 'released' };
  } else if (baseCommand.kind === 'notice') {
    target = 'platform-notice';
    next.maintenanceNotice = baseCommand.enabled;
  } else {
    const offer = ops.catalogue.find(o => o.id === baseCommand.id);
    if (!offer || offer.core) return { nextState: state, error: 'target' };
    if (baseCommand.price !== undefined && (!Number.isFinite(baseCommand.price) || baseCommand.price <= 0 || !baseCommand.currency)) return { nextState: state, error: 'price' };
    target = baseCommand.id;
    next.catalogue = ops.catalogue.map(o => o.id === baseCommand.id ? { ...o, listed: baseCommand.listed, price: baseCommand.price, currency: baseCommand.currency } : o);
  }
  next.audit = [{ id: 'audit-' + (ops.audit.length + 1), action: baseCommand.kind === 'account' ? (baseCommand.suspended ? 'account:suspended' : 'account:restored') : baseCommand.kind === 'incident' ? 'incident:' + baseCommand.status : baseCommand.kind === 'release' ? 'release:simulated' : baseCommand.kind === 'notice' ? (baseCommand.enabled ? 'notice:enabled' : 'notice:disabled') : (baseCommand.listed ? 'offer:listed' : 'offer:unlisted'), target, reason: baseCommand.reason.trim(), date: state.currentReferenceDate, actor }, ...ops.audit];
  return { nextState: { ...state, operatorOps: next } };
}
