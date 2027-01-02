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
import {
  SUPPORTED_COMMERCIAL_CURRENCIES,
  evaluatePaymentApprovalEligibility,
  projectBillingDocuments,
  projectConsumptionEvents,
  projectPaymentDestinations,
  projectPayments,
  type CommercialCurrency,
  type CommercialCustomerRef,
  type CommercialDemoState,
  type PaymentMethod,
} from './operatorCommercial';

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
    }
  | {
      kind: 'comPaymentRecord';
      customer: CommercialCustomerRef | null;
      method: PaymentMethod;
      amountMinor: number;
      currency: CommercialCurrency;
      submittedReference: string;
      billingDocumentId?: string | null;
      reason: string;
    }
  | {
      kind: 'comPaymentConfirm';
      paymentId: string;
      decision: 'confirm' | 'reject';
      reason: string;
    }
  | {
      kind: 'comDestinationToggle';
      destinationId: string;
      enabled: boolean;
      reason: string;
    }
  | {
      kind: 'comConsumptionAdjust';
      eventId: string;
      deltaUnits: number;
      adjustKind: 'correction' | 'reversal' | 'goodwill_credit';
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
  | 'opsNoticeDraft'
  | 'comPaymentRecord'
  | 'comPaymentConfirm'
  | 'comDestinationToggle'
  | 'comConsumptionAdjust',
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
  comPaymentRecord: 'commercial.propose',
  comPaymentConfirm: 'commercial.decide',
  comDestinationToggle: 'commercial.decide',
  comConsumptionAdjust: 'commercial.propose',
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
    case 'staffInvite':
      return 'operator:invitation-created';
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
    const entry: OperatorAuditEntry = {
      ...nextAuditMeta(state, ops),
      action: `ops:notice-${baseCommand.status}`,
      target: baseCommand.ref,
      targetLabel: baseCommand.ref,
      scope: 'operations:notices',
      reason: baseCommand.reason.trim(),
      actor,
      outcome: 'completed',
      detail: `simulated service notice ${outcome.previous} -> ${baseCommand.status}; no external communication sent; Configuration maintenance banner unchanged`,
    };
    return {
      nextState: {
        ...outcome.nextState,
        operatorOps: { ...ops, audit: [entry, ...ops.audit] },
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

  if (baseCommand.kind === 'comPaymentRecord') {
    if (
      !Number.isSafeInteger(baseCommand.amountMinor) ||
      baseCommand.amountMinor <= 0 ||
      !SUPPORTED_COMMERCIAL_CURRENCIES.includes(baseCommand.currency)
    ) {
      return { nextState: state, error: 'price' };
    }
    if (!baseCommand.submittedReference.trim()) return { nextState: state, error: 'note' };
    // CORR-02: Validate canonical customer identity & optional billing document match/currency.
    if (baseCommand.customer) {
      if (baseCommand.customer.kind === 'individual') {
        if (!Object.prototype.hasOwnProperty.call(state.people, baseCommand.customer.id)) {
          return { nextState: state, error: 'target' };
        }
      } else if (!state.organisations.some((o) => o.id === baseCommand.customer!.id)) {
        return { nextState: state, error: 'target' };
      }
    }
    if (baseCommand.billingDocumentId) {
      if (!baseCommand.customer) return { nextState: state, error: 'target' };
      const bill = projectBillingDocuments(state, actor, 'en').find((b) => b.id === baseCommand.billingDocumentId);
      if (!bill) return { nextState: state, error: 'target' };
      if (bill.customer.id !== baseCommand.customer.id) return { nextState: state, error: 'target' };
      if (bill.currency !== baseCommand.currency) return { nextState: state, error: 'price' };
      if (bill.status === 'draft' || bill.status === 'void_demo' || bill.status === 'paid_demo' || bill.outstandingMinor <= 0) {
        return { nextState: state, error: 'target' };
      }
      // INT-01: Fail closed when allocation exceeds remaining balance (excess-payment policy deferred).
      if (baseCommand.amountMinor > bill.outstandingMinor) {
        return { nextState: state, error: 'price' };
      }
    }
    const prevDemo: CommercialDemoState = state.commercialDemo ?? {};
    const seq = (prevDemo.addedPayments?.length ?? 0) + 101;
    const payId = `PAY-SIM-${seq}`;
    const ref = `DEMO-PAY-SIM-${seq}`;
    const now = state.currentReferenceDate;
    const newPay = {
      id: payId,
      reference: ref,
      customer: baseCommand.customer,
      method: baseCommand.method,
      amount: { amountMinor: baseCommand.amountMinor, currency: baseCommand.currency },
      submittedReference: baseCommand.submittedReference.trim(),
      paidOn: now,
      status: baseCommand.customer ? ('awaiting_confirmation' as const) : ('unmatched' as const),
      unmatchedReason: baseCommand.customer
        ? null
        : {
            en: 'Recorded without a matched customer or billing document (demo).',
            fr: 'Enregistré sans client ni document de facturation rapproché (démo).',
          },
      recordedBy: actor,
      recordedAt: now,
      confirmedBy: null,
      confirmedAt: null,
      confirmationReason: null,
      history: [
        {
          date: now,
          actor,
          text: {
            en: 'Simulated manual transfer recorded (awaiting separate confirmation).',
            fr: 'Transfert manuel simulé enregistré (en attente de confirmation distincte).',
          },
        },
      ],
      syntheticOnly: true as const,
    };
    const addedAllocations = [...(prevDemo.addedAllocations ?? [])];
    if (baseCommand.billingDocumentId && baseCommand.customer) {
      addedAllocations.push({
        id: `ALLOC-SIM-${seq}`,
        paymentId: payId,
        billingDocumentId: baseCommand.billingDocumentId,
        allocatedAmount: { amountMinor: baseCommand.amountMinor, currency: baseCommand.currency },
        allocatedAt: now,
        note: { en: 'Simulated pending allocation.', fr: 'Affectation simulée en attente.' },
      });
    }
    const nextDemo: CommercialDemoState = {
      ...prevDemo,
      addedPayments: [...(prevDemo.addedPayments ?? []), newPay],
      addedAllocations,
      audit: [
        {
          id: `CAUD-SIM-${seq}`,
          at: now,
          actor,
          action: 'payment.recorded_demo',
          targetTab: 'payments',
          targetRef: payId,
          detail: {
            en: `Simulated transfer ${ref} recorded; no real funds received.`,
            fr: `Transfert simulé ${ref} enregistré ; aucun fonds réel reçu.`,
          },
        },
        ...(prevDemo.audit ?? []),
      ],
    };
    const entry: OperatorAuditEntry = {
      ...nextAuditMeta(state, ops),
      action: 'commercial:payment-recorded-demo',
      target: payId,
      targetLabel: ref,
      scope: 'commercial:payments',
      reason: baseCommand.reason.trim(),
      actor,
      outcome: 'completed',
      detail: `simulated payment ${ref} (${baseCommand.amountMinor} minor ${baseCommand.currency}) recorded; no real transfer`,
    };
    return {
      nextState: {
        ...state,
        commercialDemo: nextDemo,
        operatorOps: { ...ops, audit: [entry, ...ops.audit] },
      },
    };
  }

  if (baseCommand.kind === 'comPaymentConfirm') {
    const payments = projectPayments(state, actor, 'en');
    const targetPay = payments.find((p) => p.id === baseCommand.paymentId);
    if (!targetPay) return { nextState: state, error: 'target' };
    const elig = evaluatePaymentApprovalEligibility(state, actor, targetPay);
    if (!elig.canConfirm) return { nextState: state, error: elig.restriction === 'separate_approver' ? 'self' : 'denied' };
    const prevDemo: CommercialDemoState = state.commercialDemo ?? {};
    const now = state.currentReferenceDate;
    const nextStatus = baseCommand.decision === 'confirm' ? ('confirmed_demo' as const) : ('rejected_demo' as const);
    const seq = (prevDemo.addedReceipts?.length ?? 0) + 101;
    const addedReceipts = [...(prevDemo.addedReceipts ?? [])];
    if (baseCommand.decision === 'confirm' && targetPay.customer) {
      addedReceipts.push({
        id: `RCT-SIM-${seq}`,
        reference: `DEMO-RCT-SIM-${seq}`,
        paymentId: targetPay.id,
        billingDocumentId: targetPay.allocations[0]?.billingDocumentId ?? null,
        customer: targetPay.customer,
        amount: targetPay.amount,
        method: targetPay.method,
        issuedAt: now,
        confirmedBy: actor,
        evidenceNote: {
          en: 'DEMO RECEIPT — Simulated independent confirmation only. Not a tax receipt.',
          fr: 'REÇU DÉMO — Confirmation indépendante simulée uniquement. Pas un reçu fiscal.',
        },
        syntheticOnly: true as const,
      });
    }
    const nextDemo: CommercialDemoState = {
      ...prevDemo,
      paymentUpdates: {
        ...(prevDemo.paymentUpdates ?? {}),
        [targetPay.id]: {
          status: nextStatus,
          confirmedBy: actor,
          confirmedAt: now,
          confirmationReason: baseCommand.reason.trim(),
          historyEntry: {
            date: now,
            actor,
            text: {
              en: baseCommand.decision === 'confirm' ? 'Confirmed independently in simulation.' : 'Rejected in simulation.',
              fr: baseCommand.decision === 'confirm' ? 'Confirmé indépendamment en simulation.' : 'Rejeté en simulation.',
            },
          },
        },
      },
      addedReceipts,
      audit: [
        {
          id: `CAUD-CONF-${seq}-${targetPay.id}`,
          at: now,
          actor,
          action: baseCommand.decision === 'confirm' ? 'payment.confirmed_demo' : 'payment.rejected_demo',
          targetTab: 'payments',
          targetRef: targetPay.id,
          detail: {
            en: `${targetPay.reference} ${baseCommand.decision === 'confirm' ? 'confirmed' : 'rejected'} in simulation.`,
            fr: `${targetPay.reference} ${baseCommand.decision === 'confirm' ? 'confirmé' : 'rejeté'} en simulation.`,
          },
        },
        ...(prevDemo.audit ?? []),
      ],
    };
    const entry: OperatorAuditEntry = {
      ...nextAuditMeta(state, ops),
      action: baseCommand.decision === 'confirm' ? 'commercial:payment-confirmed-demo' : 'commercial:payment-rejected-demo',
      target: targetPay.id,
      targetLabel: targetPay.reference,
      scope: 'commercial:payments',
      reason: baseCommand.reason.trim(),
      actor,
      outcome: 'completed',
      detail: `simulated ${baseCommand.decision} on ${targetPay.reference}; separate approver verified`,
    };
    return {
      nextState: {
        ...state,
        commercialDemo: nextDemo,
        operatorOps: { ...ops, audit: [entry, ...ops.audit] },
      },
    };
  }

  if (baseCommand.kind === 'comDestinationToggle') {
    const dest = projectPaymentDestinations(state).find((d) => d.id === baseCommand.destinationId);
    if (!dest) return { nextState: state, error: 'target' };
    if (dest.enabled === baseCommand.enabled) return { nextState: state, error: 'unchanged' };
    const prevDemo: CommercialDemoState = state.commercialDemo ?? {};
    const now = state.currentReferenceDate;
    const prevDestHistory = prevDemo.destinationHistory?.[dest.id] ?? [];
    const nextVersionEntry = {
      versionNumber: dest.currentVersionNumber,
      providerName: dest.providerName,
      accountName: dest.accountName,
      accountNumber: dest.accountNumber,
      transferDetails: `${dest.transferDetails} [${baseCommand.enabled ? 'enabled' : 'disabled'}]`,
      instructionsEn: dest.instructionsEn,
      instructionsFr: dest.instructionsFr,
      changedBy: actor,
      changedAt: now,
      reason: baseCommand.reason.trim(),
    };
    const nextDemo: CommercialDemoState = {
      ...prevDemo,
      destinationEnabledOverrides: {
        ...(prevDemo.destinationEnabledOverrides ?? {}),
        [dest.id]: {
          enabled: baseCommand.enabled,
          changedBy: actor,
          changedAt: now,
          reason: baseCommand.reason.trim(),
        },
      },
      destinationHistory: {
        ...(prevDemo.destinationHistory ?? {}),
        [dest.id]: [nextVersionEntry, ...prevDestHistory],
      },
      audit: [
        {
          id: `CAUD-DEST-${dest.id}-${(prevDemo.audit?.length ?? 0) + 1}`,
          at: now,
          actor,
          action: baseCommand.enabled ? 'destination.enabled_demo' : 'destination.disabled_demo',
          targetTab: 'destinations',
          targetRef: dest.id,
          detail: {
            en: `${dest.country} ${dest.currency} ${dest.method} ${baseCommand.enabled ? 'enabled' : 'disabled'} (historical snapshots unchanged).`,
            fr: `${dest.country} ${dest.currency} ${dest.method} ${baseCommand.enabled ? 'activée' : 'désactivée'} (instantanés historiques inchangés).`,
          },
        },
        ...(prevDemo.audit ?? []),
      ],
    };
    const entry: OperatorAuditEntry = {
      ...nextAuditMeta(state, ops),
      action: baseCommand.enabled ? 'commercial:destination-enabled' : 'commercial:destination-disabled',
      target: dest.id,
      targetLabel: `${dest.country} ${dest.currency} ${dest.method}`,
      scope: 'commercial:destinations',
      reason: baseCommand.reason.trim(),
      actor,
      outcome: 'completed',
      detail: `demo destination enabled ${dest.enabled} -> ${baseCommand.enabled}; historical billing instructions unchanged`,
    };
    return {
      nextState: {
        ...state,
        commercialDemo: nextDemo,
        operatorOps: { ...ops, audit: [entry, ...ops.audit] },
      },
    };
  }

  if (baseCommand.kind === 'comConsumptionAdjust') {
    const ev = projectConsumptionEvents(state, 'en').find((e) => e.id === baseCommand.eventId);
    if (!ev) return { nextState: state, error: 'target' };
    if (!Number.isSafeInteger(baseCommand.deltaUnits) || baseCommand.deltaUnits === 0) {
      return { nextState: state, error: 'unchanged' };
    }
    const prevDemo: CommercialDemoState = state.commercialDemo ?? {};
    const seq = (prevDemo.addedAdjustments?.length ?? 0) + 101;
    const now = state.currentReferenceDate;
    const adj = {
      id: `ADJ-SIM-${seq}`,
      eventId: ev.id,
      reference: `DEMO-ADJ-SIM-${seq}`,
      deltaUnits: baseCommand.deltaUnits,
      reason: baseCommand.reason.trim(),
      actor,
      recordedAt: now,
      kind: baseCommand.adjustKind,
      syntheticOnly: true as const,
    };
    const nextDemo: CommercialDemoState = {
      ...prevDemo,
      addedAdjustments: [...(prevDemo.addedAdjustments ?? []), adj],
      audit: [
        {
          id: `CAUD-ADJ-${seq}`,
          at: now,
          actor,
          action: 'consumption.adjusted_demo',
          targetTab: 'consumption',
          targetRef: ev.id,
          detail: {
            en: `Adjustment ${adj.reference} (${baseCommand.deltaUnits}) recorded on ${ev.reference}; original event preserved.`,
            fr: `Ajustement ${adj.reference} (${baseCommand.deltaUnits}) enregistré sur ${ev.reference} ; événement d’origine conservé.`,
          },
        },
        ...(prevDemo.audit ?? []),
      ],
    };
    const entry: OperatorAuditEntry = {
      ...nextAuditMeta(state, ops),
      action: 'commercial:consumption-adjusted-demo',
      target: ev.id,
      targetLabel: ev.reference,
      scope: 'commercial:consumption',
      reason: baseCommand.reason.trim(),
      actor,
      outcome: 'completed',
      detail: `traceable adjustment ${adj.reference} (${baseCommand.deltaUnits}) on ${ev.reference}; original record preserved`,
    };
    return {
      nextState: {
        ...state,
        commercialDemo: nextDemo,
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
