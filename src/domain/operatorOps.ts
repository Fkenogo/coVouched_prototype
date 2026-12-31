// COU-OP-OPS-001: Operations workspace projections, permissions and prototype commands.
// Canonical records (support cases, incidents, onboarding paused, maintenance notice) are read
// directly from their single existing stores. Prototype-only state lives in `state.opsDemo`.
import { canOperate, getOperatorOperations, type IncidentStatus, type OperatorIncident } from './operator';
import {
  getExtendedOperations,
  type CasePriority,
  type OperatorPermission,
  type SupportCase,
} from './operatorExtended';
import {
  OPS_DELIVERY_EXCEPTIONS,
  OPS_INCIDENT_META,
  OPS_ONBOARDING_BLOCKERS,
  OPS_SERVICE_NOTICES,
  OPS_SERVICES,
} from './operatorOpsFixtures';
import { hasPartnerRelationship } from './organisationIdentity';
import type { DemoState, PersonaId } from './types';

export type OpsTabId =
  | 'health'
  | 'delivery'
  | 'support'
  | 'onboarding'
  | 'incidents'
  | 'notices';

export type OpsViewTabId = 'summary' | OpsTabId;

export interface OpsText {
  en: string;
  fr: string;
}

const t = (en: string, fr: string): OpsText => ({ en, fr });

export interface OpsHistoryEntry {
  date: string;
  text: OpsText;
}

export type ServiceHealthStatus = 'operational' | 'degraded' | 'unavailable' | 'unknown';

export interface ServiceHealthDef {
  id: string;
  name: OpsText;
  description: OpsText;
  baseStatus: ServiceHealthStatus;
  lastObserved: string | null;
  incidentServices: OperatorIncident['service'][];
  note: OpsText;
}

export interface ServiceHealthRow extends ServiceHealthDef {
  status: ServiceHealthStatus;
  relatedIncidentIds: string[];
  relatedNoticeRefs: string[];
}

export interface IncidentMeta {
  severity: CasePriority;
  affectedServiceIds: string[];
  impact: OpsText;
  relatedDeliveryRefs: string[];
  relatedNoticeRefs: string[];
  history: OpsHistoryEntry[];
}

export type DeliveryExceptionStatus = 'failed' | 'delayed' | 'incomplete' | 'investigating' | 'resolved';

export interface DeliveryExceptionFixture {
  ref: string;
  processType:
    | 'evaluation_handover'
    | 'verification_notification'
    | 'partner_import'
    | 'opportunity_publication'
    | 'service_request';
  serviceId: string;
  category: OpsText;
  subject: OpsText;
  status: DeliveryExceptionStatus;
  priority: CasePriority;
  raisedAt: string;
  orgId?: string;
  partnerOrgId?: string;
  personId?: Exclude<PersonaId, 'visitor'>;
  relatedIncidentId?: string;
  relatedCaseId?: string;
  summary: OpsText;
  history: OpsHistoryEntry[];
}

export interface DeliveryExceptionRow extends DeliveryExceptionFixture {
  orgName?: string;
  waitingDays: number | null;
}

export type OnboardingBlockerSegment = 'organisation' | 'employer' | 'agency' | 'partner' | 'individual';
export type OnboardingBlockerStatus = 'blocked' | 'pending' | 'in_progress' | 'resolved';

export interface OnboardingBlockerFixture {
  ref: string;
  segment: OnboardingBlockerSegment;
  subject: OpsText;
  status: OnboardingBlockerStatus;
  priority: CasePriority;
  raisedAt: string;
  orgId?: string;
  partnerOrgId?: string;
  personId?: Exclude<PersonaId, 'visitor'>;
  relatedCaseId?: string;
  summary: OpsText;
  nextAction: OpsText;
  history: OpsHistoryEntry[];
}

export interface OnboardingBlockerRow extends OnboardingBlockerFixture {
  source: 'prototype' | 'support_case';
  orgName?: string;
  personLabel?: string;
  waitingDays: number | null;
}

export type ServiceNoticeType = 'disruption' | 'maintenance' | 'restoration' | 'update';
export type ServiceNoticeStatus = 'draft' | 'scheduled' | 'published' | 'withdrawn';

export interface ServiceNoticeFixture {
  ref: string;
  type: ServiceNoticeType;
  title: OpsText;
  audience: OpsText;
  affectedServiceId: string;
  status: ServiceNoticeStatus;
  relatedIncidentId?: string;
  message: OpsText;
  updatedAt: string;
}

export interface OpsDemoState {
  deliveryOutcomes: Record<string, { status: DeliveryExceptionStatus; date: string; note: string }[]>;
  onboardingOutcomes: Record<string, { status: OnboardingBlockerStatus; date: string; note: string }[]>;
  noticeOverrides: Record<string, { status: ServiceNoticeStatus; updatedAt: string; note: string }>;
  customNotices: ServiceNoticeFixture[];
}

export const OPS_SUMMARY_TAB: { id: 'summary'; label: OpsText } = {
  id: 'summary',
  label: t('Summary', 'Résumé'),
};

export const OPS_TABS: { id: OpsTabId; label: OpsText; permission: OperatorPermission }[] = [
  { id: 'health', label: t('Service health', 'État des services'), permission: 'health.view' },
  { id: 'delivery', label: t('Service delivery', 'Exécution des services'), permission: 'support.view' },
  { id: 'support', label: t('Customer support', 'Assistance client'), permission: 'support.view' },
  { id: 'onboarding', label: t('Onboarding', 'Intégration'), permission: 'onboarding.view' },
  { id: 'incidents', label: t('Incidents', 'Incidents'), permission: 'health.view' },
  { id: 'notices', label: t('Service notices', 'Avis de service'), permission: 'configuration.view' },
];

export const OPS_NEEDS_ATTENTION_LIMIT = 8;

const daysBetween = (from: string, to: string) =>
  Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000));

export function getPermittedOpsTabs(state: DemoState, actor: PersonaId): OpsTabId[] {
  return OPS_TABS.filter((tab) => canOperate(state, actor, tab.permission)).map((tab) => tab.id);
}

export function getPermittedOpsViewTabs(state: DemoState, actor: PersonaId): OpsViewTabId[] {
  const operational = getPermittedOpsTabs(state, actor);
  if (!operational.length) return [];
  return ['summary', ...operational];
}

export function getOpsDemo(state: DemoState): OpsDemoState {
  return {
    deliveryOutcomes: state.opsDemo?.deliveryOutcomes ?? {},
    onboardingOutcomes: state.opsDemo?.onboardingOutcomes ?? {},
    noticeOverrides: state.opsDemo?.noticeOverrides ?? {},
    customNotices: state.opsDemo?.customNotices ?? [],
  };
}

function getAllNoticesInternal(state: DemoState): ServiceNoticeFixture[] {
  const demo = getOpsDemo(state);
  const all = [...OPS_SERVICE_NOTICES, ...demo.customNotices];
  return all.map((n) => {
    const override = demo.noticeOverrides[n.ref];
    if (!override) return n;
    return { ...n, status: override.status, updatedAt: override.updatedAt };
  });
}

export function getOpsServiceOptions(): { id: string; name: OpsText }[] {
  return OPS_SERVICES.map((s) => ({ id: s.id, name: s.name }));
}

export function projectOpsNotices(state: DemoState, actor: PersonaId): ServiceNoticeFixture[] {
  if (!canOperate(state, actor, 'configuration.view')) {
    return [];
  }
  return getAllNoticesInternal(state);
}

export interface OpsIncidentRow extends OperatorIncident {
  severity: CasePriority;
  affectedServiceIds: string[];
  impact: OpsText;
  relatedDeliveryRefs: string[];
  relatedNoticeRefs: string[];
  history: OpsHistoryEntry[];
  waitingDays: number | null;
}

export function projectOpsIncidents(state: DemoState, actor: PersonaId): OpsIncidentRow[] {
  if (!canOperate(state, actor, 'health.view')) return [];
  const ops = getOperatorOperations(state);
  const notices = getAllNoticesInternal(state);
  return ops.incidents.map((inc) => {
    const meta = OPS_INCIDENT_META[inc.id];
    const relatedNoticeRefs = notices
      .filter((n) => n.relatedIncidentId === inc.id)
      .map((n) => n.ref);
    const waitingDays =
      inc.status === 'resolved' || !inc.openedAt
        ? null
        : daysBetween(inc.openedAt, state.currentReferenceDate);
    const auditStatusFr: Record<string, string> = {
      'incident:open': 'Statut d’incident : ouvert',
      'incident:investigating': 'Statut d’incident : en cours d’enquête',
      'incident:resolved': 'Statut d’incident : résolu',
    };
    const auditStatusEn: Record<string, string> = {
      'incident:open': 'Incident status: open',
      'incident:investigating': 'Incident status: investigating',
      'incident:resolved': 'Incident status: resolved',
    };
    const auditHistory: OpsHistoryEntry[] = ops.audit
      .filter((e) => e.scope === 'health:incidents' && e.target === inc.id)
      .slice()
      .reverse()
      .map((e) => {
        const labelEn = auditStatusEn[e.action] ?? (e.detail ?? e.action);
        const labelFr = auditStatusFr[e.action] ?? (e.detail ?? e.action);
        const noteSuffix = e.reason ? ` — ${e.reason}` : '';
        return {
          date: e.date,
          text: t(`${e.time} · ${labelEn}${noteSuffix}`, `${e.time} · ${labelFr}${noteSuffix}`),
        };
      });
    return {
      ...inc,
      severity: meta?.severity ?? 'normal',
      affectedServiceIds: meta?.affectedServiceIds ?? [],
      impact: meta?.impact ?? t(inc.summaryEn ?? '', inc.summaryFr ?? ''),
      relatedDeliveryRefs: meta?.relatedDeliveryRefs ?? [],
      relatedNoticeRefs: [...new Set([...(meta?.relatedNoticeRefs ?? []), ...relatedNoticeRefs])],
      history: [...(meta?.history ?? []), ...auditHistory],
      waitingDays,
    };
  });
}

export function projectOpsServiceHealth(state: DemoState, actor: PersonaId): ServiceHealthRow[] {
  if (!canOperate(state, actor, 'health.view')) return [];
  const incidents = projectOpsIncidents(state, actor);
  const notices = getAllNoticesInternal(state);
  return OPS_SERVICES.map((svc) => {
    const relatedIncidents = incidents.filter(
      (i) => i.affectedServiceIds.includes(svc.id) || svc.incidentServices.includes(i.service)
    );
    const openIncidents = relatedIncidents.filter((i) => i.status !== 'resolved');
    const relatedNotices = notices.filter(
      (n) => n.affectedServiceId === svc.id && (n.status === 'published' || n.status === 'scheduled')
    );
    let status: ServiceHealthStatus = svc.baseStatus;
    if (svc.baseStatus !== 'unknown') {
      if (openIncidents.some((i) => i.severity === 'high' && i.status === 'open')) {
        status = 'degraded';
      } else if (openIncidents.length > 0) {
        status = 'degraded';
      } else if (svc.id === 'evaluations') {
        // Reconcile with delivery exceptions: if all evaluation exceptions are resolved, return operational.
        const evalOpen = getAllDeliveryInternal(state).some(
          (d) => d.serviceId === 'evaluations' && d.status !== 'resolved'
        );
        status = evalOpen ? 'degraded' : 'operational';
      } else {
        status = 'operational';
      }
    }
    return {
      ...svc,
      status,
      relatedIncidentIds: relatedIncidents.map((i) => i.id),
      relatedNoticeRefs: relatedNotices.map((n) => n.ref),
    };
  });
}

function getAllDeliveryInternal(state: DemoState): (DeliveryExceptionFixture & { status: DeliveryExceptionStatus })[] {
  const demo = getOpsDemo(state);
  return OPS_DELIVERY_EXCEPTIONS.map((item) => {
    const outcomes = demo.deliveryOutcomes[item.ref] ?? [];
    const status = outcomes.length ? outcomes[outcomes.length - 1].status : item.status;
    return {
      ...item,
      status,
      history: [
        ...item.history,
        ...outcomes.map((o) => ({
          date: o.date,
          text: t(`${o.status}: ${o.note}`, `${o.status} : ${o.note}`),
        })),
      ],
    };
  });
}

export function projectOpsDeliveryExceptions(state: DemoState, actor: PersonaId): DeliveryExceptionRow[] {
  if (!canOperate(state, actor, 'support.view')) {
    return [];
  }
  const canOrgs = canOperate(state, actor, 'organisations.view');
  return getAllDeliveryInternal(state).map((item) => {
    const org = item.orgId && canOrgs ? state.organisations.find((o) => o.id === item.orgId) : undefined;
    const waitingDays =
      item.status === 'resolved' ? null : daysBetween(item.raisedAt, state.currentReferenceDate);
    return {
      ...item,
      orgName: org?.name,
      partnerOrgId: org && hasPartnerRelationship(org) ? org.id : item.partnerOrgId,
      waitingDays,
    };
  });
}

export function projectOpsOnboardingBlockers(state: DemoState, actor: PersonaId): OnboardingBlockerRow[] {
  if (!canOperate(state, actor, 'onboarding.view')) return [];
  const canOrgs = canOperate(state, actor, 'organisations.view');
  const canAccounts = canOperate(state, actor, 'accounts.view');
  const canSupport = canOperate(state, actor, 'support.view');
  const demo = getOpsDemo(state);

  const protoRows: OnboardingBlockerRow[] = OPS_ONBOARDING_BLOCKERS.map((item) => {
    const outcomes = demo.onboardingOutcomes[item.ref] ?? [];
    const status = outcomes.length ? outcomes[outcomes.length - 1].status : item.status;
    const org = item.orgId && canOrgs ? state.organisations.find((o) => o.id === item.orgId) : undefined;
    const waitingDays =
      status === 'resolved' ? null : daysBetween(item.raisedAt, state.currentReferenceDate);
    return {
      ...item,
      source: 'prototype',
      status,
      orgName: org?.name,
      partnerOrgId: org && hasPartnerRelationship(org) ? org.id : item.partnerOrgId,
      relatedCaseId: canSupport ? item.relatedCaseId : undefined,
      waitingDays,
      history: [
        ...item.history,
        ...outcomes.map((o) => ({
          date: o.date,
          text: t(`${o.status}: ${o.note}`, `${o.status} : ${o.note}`),
        })),
      ],
    };
  });

  // Include canonical onboarding support cases ONLY when the operator holds support.view + accounts.view.
  // Never duplicate a case ID already surfaced, and never expose private support notes to Commercial.
  const caseRows: OnboardingBlockerRow[] = canSupport
    ? getExtendedOperations(state)
        .cases.filter((c) => c.category === 'onboarding')
        .map((c): OnboardingBlockerRow => {
          const status: OnboardingBlockerStatus =
            c.status === 'resolved'
              ? 'resolved'
              : c.status === 'investigating'
                ? 'in_progress'
                : 'pending';
          const org =
            c.organisationId && canOrgs
              ? state.organisations.find((o) => o.id === c.organisationId)
              : undefined;
          const personLabel =
            c.personId && canAccounts ? state.people[c.personId]?.fullName : undefined;
          return {
            ref: c.id,
            source: 'support_case',
            segment: 'individual',
            subject: t(c.titleEn, c.titleFr),
            status,
            priority: c.priority,
            raisedAt: c.createdAt,
            orgId: c.organisationId,
            partnerOrgId: c.partnerOrgId,
            personId: canAccounts ? c.personId : undefined,
            orgName: org?.name,
            personLabel,
            relatedCaseId: c.id,
            summary: t(c.descriptionEn, c.descriptionFr),
            nextAction: t(
              'Open canonical support case to coordinate assistance. Do not alter private Work Passport contents.',
              'Ouvrir le dossier d’assistance canonique. Ne pas modifier le contenu privé du passeport.'
            ),
            waitingDays:
              c.status === 'resolved' ? null : daysBetween(c.createdAt, state.currentReferenceDate),
            history: [],
          };
        })
    : [];

  return [...protoRows, ...caseRows];
}

export function projectOpsSupportCases(state: DemoState, actor: PersonaId): SupportCase[] {
  if (!canOperate(state, actor, 'support.view')) return [];
  return getExtendedOperations(state).cases;
}

export interface OpsSummaryCard {
  id: OpsTabId;
  label: OpsText;
  sublabel: OpsText;
  value: string | number;
  filter?: string;
}

export function projectOpsSummaryCards(state: DemoState, actor: PersonaId): OpsSummaryCard[] {
  const permitted = getPermittedOpsTabs(state, actor);
  const cards: OpsSummaryCard[] = [];
  if (permitted.includes('health')) {
    const services = projectOpsServiceHealth(state, actor);
    const opCount = services.filter((s) => s.status === 'operational').length;
    cards.push({
      id: 'health',
      label: t('Service health', 'État des services'),
      sublabel: t('Services operational', 'Services opérationnels'),
      value: `${opCount}/${services.length}`,
    });
  }
  if (permitted.includes('delivery')) {
    const openDel = projectOpsDeliveryExceptions(state, actor).filter((d) => d.status !== 'resolved');
    cards.push({
      id: 'delivery',
      label: t('Service delivery', 'Exécution des services'),
      sublabel: t('Delivery exceptions', 'Exceptions de livraison'),
      value: openDel.length,
      filter: 'unresolved',
    });
  }
  if (permitted.includes('support')) {
    const openSup = projectOpsSupportCases(state, actor).filter((c) => c.status !== 'resolved');
    cards.push({
      id: 'support',
      label: t('Customer support', 'Assistance client'),
      sublabel: t('Open support cases', 'Dossiers d’assistance ouverts'),
      value: openSup.length,
      filter: 'unresolved',
    });
  }
  if (permitted.includes('onboarding')) {
    const openOnb = projectOpsOnboardingBlockers(state, actor).filter((o) => o.status !== 'resolved');
    cards.push({
      id: 'onboarding',
      label: t('Onboarding', 'Intégration'),
      sublabel: t('Activation blockers', 'Blocages d’activation'),
      value: openOnb.length,
      filter: 'unresolved',
    });
  }
  if (permitted.includes('incidents')) {
    const activeInc = projectOpsIncidents(state, actor).filter((i) => i.status !== 'resolved');
    cards.push({
      id: 'incidents',
      label: t('Incidents', 'Incidents'),
      sublabel: t(
        activeInc.length === 1 ? 'Active incident' : 'Active incidents',
        activeInc.length === 1 ? 'Incident actif' : 'Incidents actifs'
      ),
      value: activeInc.length,
      filter: 'active',
    });
  }
  if (permitted.includes('notices')) {
    const activeNotices = projectOpsNotices(state, actor).filter(
      (n) => n.status === 'published' || n.status === 'scheduled'
    );
    cards.push({
      id: 'notices',
      label: t('Service notices', 'Avis de service'),
      sublabel: t(
        activeNotices.length === 1 ? 'Active notice' : 'Active notices',
        activeNotices.length === 1 ? 'Avis actif' : 'Avis actifs'
      ),
      value: activeNotices.length,
      filter: 'active',
    });
  }
  return cards;
}

export interface OpsAttentionItem {
  ref: string;
  tab: OpsTabId;
  subject: OpsText;
  status: string;
  statusTone: 'ok' | 'warn' | 'danger' | 'neutral';
  priority: CasePriority;
  waitingDays: number | null;
}

const PRIORITY_RANK: Record<CasePriority, number> = { high: 0, normal: 1, low: 2 };

export function projectOpsNeedsAttention(
  state: DemoState,
  actor: PersonaId
): { items: OpsAttentionItem[]; total: number } {
  const permitted = getPermittedOpsTabs(state, actor);
  const items: OpsAttentionItem[] = [];
  const seenRefs = new Set<string>();
  const add = (item: OpsAttentionItem) => {
    if (seenRefs.has(item.ref)) return;
    seenRefs.add(item.ref);
    items.push(item);
  };

  if (permitted.includes('incidents')) {
    for (const inc of projectOpsIncidents(state, actor)) {
      if (inc.status === 'resolved') continue;
      add({
        ref: inc.id,
        tab: 'incidents',
        subject: t(inc.titleEn, inc.titleFr),
        status: inc.status,
        statusTone: inc.status === 'open' ? 'danger' : 'warn',
        priority: inc.severity,
        waitingDays: inc.waitingDays,
      });
    }
  }
  if (permitted.includes('support')) {
    for (const c of projectOpsSupportCases(state, actor)) {
      if (c.status === 'resolved') continue;
      add({
        ref: c.id,
        tab: 'support',
        subject: t(c.titleEn, c.titleFr),
        status: c.status,
        statusTone: c.status === 'escalated' ? 'danger' : 'warn',
        priority: c.priority,
        waitingDays: daysBetween(c.createdAt, state.currentReferenceDate),
      });
    }
  }
  if (permitted.includes('onboarding')) {
    for (const o of projectOpsOnboardingBlockers(state, actor)) {
      if (o.status === 'resolved') continue;
      add({
        ref: o.ref,
        tab: 'onboarding',
        subject: o.subject,
        status: o.status,
        statusTone: o.status === 'blocked' ? 'danger' : 'warn',
        priority: o.priority,
        waitingDays: o.waitingDays,
      });
    }
  }
  if (permitted.includes('delivery')) {
    for (const d of projectOpsDeliveryExceptions(state, actor)) {
      if (d.status === 'resolved') continue;
      add({
        ref: d.ref,
        tab: 'delivery',
        subject: d.subject,
        status: d.status,
        statusTone: d.status === 'failed' ? 'danger' : 'warn',
        priority: d.priority,
        waitingDays: d.waitingDays,
      });
    }
  }

  items.sort((a, b) => {
    const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (pDiff !== 0) return pDiff;
    return (b.waitingDays ?? 0) - (a.waitingDays ?? 0);
  });

  return { items: items.slice(0, OPS_NEEDS_ATTENTION_LIMIT), total: items.length };
}

export function recordDeliveryOutcome(
  state: DemoState,
  actor: PersonaId,
  ref: string,
  status: 'investigating' | 'resolved',
  reason: string
): { nextState: DemoState; previous?: DeliveryExceptionStatus; error?: string } {
  if (!canOperate(state, actor, 'support.manage')) return { nextState: state, error: 'denied' };
  const target = OPS_DELIVERY_EXCEPTIONS.find((d) => d.ref === ref);
  if (!target) return { nextState: state, error: 'target' };
  const demo = getOpsDemo(state);
  const existing = demo.deliveryOutcomes[ref] ?? [];
  const previous = existing.length ? existing[existing.length - 1].status : target.status;
  if (previous === status) return { nextState: state, error: 'unchanged' };
  const nextDemo: OpsDemoState = {
    ...demo,
    deliveryOutcomes: {
      ...demo.deliveryOutcomes,
      [ref]: [...existing, { status, date: state.currentReferenceDate, note: reason.trim() }],
    },
  };
  return { nextState: { ...state, opsDemo: nextDemo }, previous };
}

export function recordOnboardingOutcome(
  state: DemoState,
  actor: PersonaId,
  ref: string,
  status: 'in_progress' | 'resolved',
  reason: string
): { nextState: DemoState; previous?: OnboardingBlockerStatus; error?: string } {
  if (!canOperate(state, actor, 'onboarding.assist')) return { nextState: state, error: 'denied' };
  const target = OPS_ONBOARDING_BLOCKERS.find((o) => o.ref === ref);
  if (!target) return { nextState: state, error: 'target' };
  const demo = getOpsDemo(state);
  const existing = demo.onboardingOutcomes[ref] ?? [];
  const previous = existing.length ? existing[existing.length - 1].status : target.status;
  if (previous === status) return { nextState: state, error: 'unchanged' };
  const nextDemo: OpsDemoState = {
    ...demo,
    onboardingOutcomes: {
      ...demo.onboardingOutcomes,
      [ref]: [...existing, { status, date: state.currentReferenceDate, note: reason.trim() }],
    },
  };
  return { nextState: { ...state, opsDemo: nextDemo }, previous };
}

export function updateServiceNotice(
  state: DemoState,
  actor: PersonaId,
  ref: string,
  status: ServiceNoticeStatus,
  reason: string
): { nextState: DemoState; previous?: ServiceNoticeStatus; error?: string } {
  if (!canOperate(state, actor, 'configuration.manage')) return { nextState: state, error: 'denied' };
  const demo = getOpsDemo(state);
  const all = [...OPS_SERVICE_NOTICES, ...demo.customNotices];
  const target = all.find((n) => n.ref === ref);
  if (!target) return { nextState: state, error: 'target' };
  const previous = demo.noticeOverrides[ref]?.status ?? target.status;
  if (previous === status) return { nextState: state, error: 'unchanged' };
  const nextDemo: OpsDemoState = {
    ...demo,
    noticeOverrides: {
      ...demo.noticeOverrides,
      [ref]: { status, updatedAt: state.currentReferenceDate, note: reason.trim() },
    },
  };
  return { nextState: { ...state, opsDemo: nextDemo }, previous };
}

export function createServiceNoticeDraft(
  state: DemoState,
  actor: PersonaId,
  input: {
    type: ServiceNoticeType;
    title: string;
    audience: string;
    affectedServiceId: string;
    message: string;
    relatedIncidentId?: string;
  }
): { nextState: DemoState; ref?: string; error?: string } {
  if (!canOperate(state, actor, 'configuration.manage')) return { nextState: state, error: 'denied' };
  if (!input.title.trim() || !input.message.trim() || !input.audience.trim()) {
    return { nextState: state, error: 'target' };
  }
  const demo = getOpsDemo(state);
  const nextNum = OPS_SERVICE_NOTICES.length + demo.customNotices.length + 1;
  const ref = `NTC-${String(nextNum).padStart(3, '0')}`;
  const notice: ServiceNoticeFixture = {
    ref,
    type: input.type,
    title: t(input.title.trim(), input.title.trim()),
    audience: t(input.audience.trim(), input.audience.trim()),
    affectedServiceId: input.affectedServiceId,
    status: 'draft',
    relatedIncidentId: input.relatedIncidentId || undefined,
    message: t(input.message.trim(), input.message.trim()),
    updatedAt: state.currentReferenceDate,
  };
  const nextDemo: OpsDemoState = {
    ...demo,
    customNotices: [...demo.customNotices, notice],
  };
  return { nextState: { ...state, opsDemo: nextDemo }, ref };
}
