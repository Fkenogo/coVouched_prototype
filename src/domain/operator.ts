import type { DemoState, PersonaId } from './types';

export type OperatorTab = 'overview' | 'accounts' | 'health' | 'catalogue' | 'audit';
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
  suspended: Exclude<PersonaId, 'visitor'>[];
  incidents: OperatorIncident[];
  catalogue: CatalogueOffer[];
  maintenanceNotice: boolean;
  release: { version: string; status: 'staged' | 'released' };
  audit: { id: string; action: string; target: string; reason: string; date: string }[];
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
  return id === 'visitor' || !(state.operatorOps?.suspended ?? []).includes(id);
}

export function canOperatePlatform(state: DemoState, actor: PersonaId): boolean {
  return actor === 'operator' && isPlatformAccountActive(state, actor);
}

export type OperatorCommand =
  | { kind: 'account'; personId: Exclude<PersonaId, 'visitor'>; suspended: boolean; reason: string }
  | { kind: 'incident'; id: string; status: IncidentStatus; reason: string }
  | { kind: 'release'; reason: string }
  | { kind: 'notice'; enabled: boolean; reason: string }
  | { kind: 'offer'; id: string; listed: boolean; price?: number; currency?: CatalogueOffer['currency']; reason: string };

export function applyOperatorCommand(state: DemoState, actor: PersonaId, command: OperatorCommand): { nextState: DemoState; error?: string } {
  if (!canOperatePlatform(state, actor)) return { nextState: state, error: 'denied' };
  if (!command.reason.trim()) return { nextState: state, error: 'reason' };
  const ops = getOperatorOperations(state);
  let next = { ...ops };
  let target = '';
  if (command.kind === 'account') {
    if (command.personId === 'operator' || !state.people[command.personId]) return { nextState: state, error: 'target' };
    const already = ops.suspended.includes(command.personId);
    if (already === command.suspended) return { nextState: state, error: 'unchanged' };
    target = command.personId;
    next.suspended = command.suspended ? [...ops.suspended, command.personId] : ops.suspended.filter(id => id !== command.personId);
  } else if (command.kind === 'incident') {
    if (!ops.incidents.some(i => i.id === command.id)) return { nextState: state, error: 'target' };
    target = command.id;
    next.incidents = ops.incidents.map(i => i.id === command.id ? { ...i, status: command.status } : i);
  } else if (command.kind === 'release') {
    if (ops.release?.status !== 'staged') return { nextState: state, error: 'unchanged' };
    target = ops.release.version;
    next.release = { ...ops.release, status: 'released' };
  } else if (command.kind === 'notice') {
    target = 'platform-notice';
    next.maintenanceNotice = command.enabled;
  } else {
    const offer = ops.catalogue.find(o => o.id === command.id);
    if (!offer || offer.core) return { nextState: state, error: 'target' };
    if (command.price !== undefined && (!Number.isFinite(command.price) || command.price <= 0 || !command.currency)) return { nextState: state, error: 'price' };
    target = command.id;
    next.catalogue = ops.catalogue.map(o => o.id === command.id ? { ...o, listed: command.listed, price: command.price, currency: command.currency } : o);
  }
  next.audit = [{ id: 'audit-' + (ops.audit.length + 1), action: command.kind === 'account' ? (command.suspended ? 'account:suspended' : 'account:restored') : command.kind === 'incident' ? 'incident:' + command.status : command.kind === 'release' ? 'release:simulated' : command.kind === 'notice' ? (command.enabled ? 'notice:enabled' : 'notice:disabled') : (command.listed ? 'offer:listed' : 'offer:unlisted'), target, reason: command.reason.trim(), date: state.currentReferenceDate }, ...ops.audit];
  return { nextState: { ...state, operatorOps: next } };
}
