// COU-OP-COM-001-P1: Shared service-based Commercial domain model, monetary helpers,
// projections and guarded prototype commands.
// Authority: Founder-approved decisions D-C01–D-C07 (G3 experience prototype only).
// No production charging, invoicing, tax documents, payment gateways, or live entitlement enforcement.
import { canOperate } from './operator';
import { getExtendedOperations, type OperatorPermission } from './operatorExtended';
import { hasPartnerRelationship } from './organisationIdentity';
import type { DemoState, Language, PersonaId } from './types';
import {
  COMMERCIAL_AGREEMENTS,
  COMMERCIAL_AUDIT_EVENTS,
  COMMERCIAL_BILLING_DOCUMENTS,
  COMMERCIAL_CONSUMPTION_ADJUSTMENTS,
  COMMERCIAL_CONSUMPTION_EVENTS,
  COMMERCIAL_ENTITLEMENTS,
  COMMERCIAL_PACKAGES,
  COMMERCIAL_PAYMENT_ALLOCATIONS,
  COMMERCIAL_PAYMENT_DESTINATIONS,
  COMMERCIAL_PAYMENT_RECORDS,
  COMMERCIAL_PRICING_VERSIONS,
  COMMERCIAL_PROPOSALS,
  COMMERCIAL_RECEIPTS,
  COMMERCIAL_SERVICES,
} from './operatorCommercialFixtures';

export type CommercialTabId =
  | 'summary'
  | 'catalogue'
  | 'requests'
  | 'entitlements'
  | 'consumption'
  | 'billing'
  | 'payments'
  | 'destinations';

export type CommercialCurrency = 'BIF' | 'KES' | 'UGX' | 'RWF' | 'USD';

export const SUPPORTED_COMMERCIAL_CURRENCIES: CommercialCurrency[] = ['BIF', 'KES', 'UGX', 'RWF', 'USD'];

/** Zero-decimal East African currencies vs two-decimal currencies. All storage uses integer minor units. */
export const CURRENCY_MINOR_DIGITS: Record<CommercialCurrency, number> = {
  BIF: 0,
  RWF: 0,
  UGX: 0,
  KES: 2,
  USD: 2,
};

export interface ComText {
  en: string;
  fr: string;
}

export const comText = (en: string, fr: string): ComText => ({ en, fr });

export interface MoneyAmount {
  /** Exact integer minor units (e.g. 40000 for 40,000 BIF; 12000 for 120.00 USD). */
  amountMinor: number;
  currency: CommercialCurrency;
}

export function isValidMoney(value: MoneyAmount): boolean {
  return (
    Number.isSafeInteger(value.amountMinor) &&
    value.amountMinor >= 0 &&
    SUPPORTED_COMMERCIAL_CURRENCIES.includes(value.currency)
  );
}

/** Sums monetary amounts strictly within one currency. Throws if currencies are mixed. */
export function sumMoneyInCurrency(items: MoneyAmount[], currency: CommercialCurrency): MoneyAmount {
  let total = 0;
  for (const item of items) {
    if (item.currency !== currency) {
      throw new Error(`Cannot aggregate unlike currencies: expected ${currency}, received ${item.currency}`);
    }
    if (!Number.isSafeInteger(item.amountMinor)) {
      throw new Error(`Non-integer minor unit amount encountered for ${currency}`);
    }
    total += item.amountMinor;
  }
  return { amountMinor: total, currency };
}

/** Exact integer multiplication for quantity * unit price minor units. */
export function multiplyMinorUnits(unitMinor: number, quantity: number): number {
  if (!Number.isSafeInteger(unitMinor) || !Number.isSafeInteger(quantity) || unitMinor < 0 || quantity < 0) {
    throw new Error('Monetary line calculations require non-negative safe integers');
  }
  const result = unitMinor * quantity;
  if (!Number.isSafeInteger(result)) {
    throw new Error('Monetary calculation exceeded safe integer range');
  }
  return result;
}

/**
 * Strictly parses a positive base-10 integer string with NO trailing characters,
 * decimals, signs, or prefix truncation (CORR-01).
 */
export function parseStrictPositiveInteger(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) return null;
  return parsed;
}

/**
 * Strictly parses a non-zero signed base-10 integer string with NO trailing characters,
 * decimals, or prefix truncation (CORR-01).
 */
export function parseStrictNonZeroInteger(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^-?\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed === 0) return null;
  return parsed;
}

/** Formats integer minor units without floating-point division drift. */
export function formatMinorMoney(amountMinor: number, currency: CommercialCurrency, lang: Language): string {
  const digits = CURRENCY_MINOR_DIGITS[currency];
  const sign = amountMinor < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(amountMinor));
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB';
  if (digits === 0) {
    return `${sign}${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(abs)} ${currency}`;
  }
  const factor = 10 ** digits;
  const whole = Math.floor(abs / factor);
  const frac = String(abs % factor).padStart(digits, '0');
  const decimalSep = lang === 'fr' ? ',' : '.';
  return `${sign}${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(whole)}${decimalSep}${frac} ${currency}`;
}

export type CustomerCategory =
  | 'organisation'
  | 'employer'
  | 'agency'
  | 'buyer'
  | 'academic'
  | 'partner'
  | 'individual';

export interface CommercialCustomerRef {
  kind: 'organisation' | 'partner' | 'individual';
  /** Canonical ID in `state.organisations` or `state.people` (never a parallel directory). */
  id: string;
  category: CustomerCategory;
}

export type ChargingModel =
  | 'free'
  | 'one_off'
  | 'prepaid_units'
  | 'recurring_subscription'
  | 'package'
  | 'negotiated'
  | 'unpriced';

export type ServiceReadiness = 'free_core' | 'pilot_illustrative' | 'unpriced_draft' | 'concept';

export interface ServiceEligibility {
  categories: CustomerCategory[];
  note: ComText;
}

export interface ServiceDefinition {
  id: string;
  code: string;
  name: ComText;
  description: ComText;
  chargingModels: ChargingModel[];
  readiness: ServiceReadiness;
  isCoreFree: boolean;
  eligibility: ServiceEligibility;
  activePricingVersionId: string | null;
}

export interface PricingVersion {
  id: string;
  serviceId: string;
  versionNumber: number;
  status: 'illustrative_active' | 'historical' | 'draft';
  chargingModel: ChargingModel;
  label: ComText;
  unitLabel: ComText;
  price: MoneyAmount | null;
  effectiveFrom: string;
  effectiveTo: string | null;
  termsNote: ComText;
  syntheticOnly: true;
}

export interface ServicePackage {
  id: string;
  code: string;
  name: ComText;
  description: ComText;
  includedServiceIds: string[];
  allowanceNote: ComText;
  eligibleCategories: CustomerCategory[];
  illustrativePrice: MoneyAmount | null;
  status: 'illustrative_offer' | 'draft' | 'archived';
  syntheticOnly: true;
}

export type CommercialRequestStatus = 'pending' | 'reviewed' | 'accepted' | 'declined';

export interface CommercialProposal {
  id: string;
  requestId: string;
  versionNumber: number;
  status: 'draft' | 'shared' | 'accepted' | 'declined';
  preparedBy: PersonaId;
  preparedAt: string;
  summary: ComText;
  serviceIds: string[];
  pricingVersionIds: string[];
  proposedTotal: MoneyAmount | null;
  termsNote: ComText;
}

export interface CommercialAgreement {
  id: string;
  reference: string;
  customer: CommercialCustomerRef;
  requestId: string;
  proposalId: string;
  status: 'recorded_demo' | 'pending_activation' | 'expired';
  title: ComText;
  acceptedAt: string;
  entitlementIds: string[];
  termsSnapshot: ComText;
  syntheticOnly: true;
}

export type EntitlementType =
  | 'free_core'
  | 'prepaid_units'
  | 'recurring_subscription'
  | 'package_access'
  | 'negotiated_arrangement';

export type EntitlementStatus = 'active_demo' | 'low_units' | 'pending_demo' | 'expired_demo' | 'suspended_demo';

export interface CommercialHistoryEntry {
  date: string;
  actor: string;
  text: ComText;
}

export interface CommercialEntitlement {
  id: string;
  reference: string;
  customer: CommercialCustomerRef;
  serviceId: string;
  entitlementType: EntitlementType;
  status: EntitlementStatus;
  agreementId: string | null;
  validFrom: string;
  validTo: string | null;
  allocatedUnits: number | null;
  unitLabel: ComText | null;
  lifecycleHistory: CommercialHistoryEntry[];
  syntheticOnly: true;
}

export type ConsumptionClassification = 'ordinary_activity' | 'illustrative_chargeable';
export type ConsumptionStatus = 'recorded' | 'exception_open' | 'adjusted';

export interface ConsumptionEvent {
  id: string;
  reference: string;
  customer: CommercialCustomerRef;
  serviceId: string;
  entitlementId: string | null;
  classification: ConsumptionClassification;
  quantity: number;
  unitLabel: ComText;
  occurredAt: string;
  sourceEventRef: string;
  status: ConsumptionStatus;
  exceptionNote: ComText | null;
  syntheticOnly: true;
}

export interface ConsumptionAdjustment {
  id: string;
  eventId: string;
  reference: string;
  deltaUnits: number;
  reason: string;
  actor: PersonaId;
  recordedAt: string;
  kind: 'correction' | 'reversal' | 'goodwill_credit';
  syntheticOnly: true;
}

export interface BillingLineItem {
  id: string;
  serviceId: string;
  description: ComText;
  quantity: number;
  unitPriceMinor: number;
  currency: CommercialCurrency;
  lineTotalMinor: number;
  pricingVersionId: string;
  pricingVersionLabel: string;
}

export type BillingDocumentStatus = 'draft' | 'issued_demo' | 'partially_paid_demo' | 'paid_demo' | 'void_demo';

export interface BillingDestinationSnapshot {
  destinationId: string;
  versionNumber: number;
  country: string;
  currency: CommercialCurrency;
  method: 'bank_transfer' | 'mobile_money';
  providerName: string;
  accountName: string;
  accountNumber: string;
  instructionsEn: string;
  instructionsFr: string;
}

export interface BillingDocument {
  id: string;
  reference: string;
  customer: CommercialCustomerRef;
  agreementId: string | null;
  status: BillingDocumentStatus;
  issuedAt: string;
  dueDate: string | null;
  currency: CommercialCurrency;
  lineItems: BillingLineItem[];
  totalMinor: number;
  historicalTermsNote: ComText;
  paymentInstructionSnapshot: BillingDestinationSnapshot;
  syntheticOnly: true;
}

export type PaymentMethod = 'bank_transfer' | 'mobile_money';
export type PaymentStatus =
  | 'recorded_pending'
  | 'awaiting_confirmation'
  | 'confirmed_demo'
  | 'unmatched'
  | 'rejected_demo';

export interface PaymentRecord {
  id: string;
  reference: string;
  customer: CommercialCustomerRef | null;
  method: PaymentMethod;
  amount: MoneyAmount;
  submittedReference: string;
  paidOn: string;
  status: PaymentStatus;
  unmatchedReason: ComText | null;
  recordedBy: PersonaId;
  recordedAt: string;
  confirmedBy: PersonaId | null;
  confirmedAt: string | null;
  confirmationReason: string | null;
  history: CommercialHistoryEntry[];
  syntheticOnly: true;
}

export interface PaymentAllocation {
  id: string;
  paymentId: string;
  billingDocumentId: string;
  allocatedAmount: MoneyAmount;
  allocatedAt: string;
  note: ComText;
}

export interface CommercialReceipt {
  id: string;
  reference: string;
  paymentId: string;
  billingDocumentId: string | null;
  customer: CommercialCustomerRef;
  amount: MoneyAmount;
  method: PaymentMethod;
  issuedAt: string;
  confirmedBy: PersonaId;
  evidenceNote: ComText;
  syntheticOnly: true;
}

export interface PaymentDestinationVersion {
  versionNumber: number;
  providerName: string;
  accountName: string;
  accountNumber: string;
  transferDetails: string;
  instructionsEn: string;
  instructionsFr: string;
  changedBy: string;
  changedAt: string;
  reason: string;
}

export interface PaymentDestination {
  id: string;
  country: string;
  currency: CommercialCurrency;
  method: PaymentMethod;
  enabled: boolean;
  currentVersionNumber: number;
  providerName: string;
  accountName: string;
  accountNumber: string;
  transferDetails: string;
  instructionsEn: string;
  instructionsFr: string;
  changedBy: string;
  changedAt: string;
  history: PaymentDestinationVersion[];
  demoNotice: 'DEMO — DO NOT PAY';
}

export interface CommercialAuditEvent {
  id: string;
  at: string;
  actor: string;
  action: string;
  targetTab: CommercialTabId;
  targetRef: string;
  detail: ComText;
}

export interface CommercialDemoState {
  /** Simulated payment records added during the session (appended to fixture records). */
  addedPayments?: PaymentRecord[];
  /** Simulated payment confirmations/rejections keyed by payment ID. */
  paymentUpdates?: Record<
    string,
    {
      status: PaymentStatus;
      confirmedBy: PersonaId;
      confirmedAt: string;
      confirmationReason: string;
      historyEntry: CommercialHistoryEntry;
    }
  >;
  /** Simulated payment allocations created on confirmation or manual recording. */
  addedAllocations?: PaymentAllocation[];
  /** Simulated receipts created on confirmation. */
  addedReceipts?: CommercialReceipt[];
  /** Simulated destination enabled/disabled toggles keyed by destination ID (latest state). */
  destinationEnabledOverrides?: Record<
    string,
    {
      enabled: boolean;
      changedBy: PersonaId;
      changedAt: string;
      reason: string;
    }
  >;
  /** Full per-destination toggle history preserved across multiple session transitions (CORR-06). */
  destinationHistory?: Record<string, PaymentDestinationVersion[]>;
  /** Simulated consumption adjustments added during the session. */
  addedAdjustments?: ConsumptionAdjustment[];
  /** Simulated proposal drafts created during the session. */
  addedProposals?: CommercialProposal[];
  /** Simulated commercial audit events prepended to fixture events. */
  audit?: CommercialAuditEvent[];
}

export const COMMERCIAL_TABS: { id: CommercialTabId; label: ComText; permission: OperatorPermission }[] = [
  { id: 'summary', label: comText('Summary', 'Résumé'), permission: 'commercial.view' },
  { id: 'catalogue', label: comText('Catalogue & pricing', 'Catalogue et tarification'), permission: 'commercial.view' },
  { id: 'requests', label: comText('Commercial requests', 'Demandes commerciales'), permission: 'commercial.view' },
  { id: 'entitlements', label: comText('Entitlements', 'Droits d’accès'), permission: 'commercial.view' },
  { id: 'consumption', label: comText('Consumption', 'Consommation'), permission: 'commercial.view' },
  { id: 'billing', label: comText('Billing', 'Facturation'), permission: 'commercial.view' },
  { id: 'payments', label: comText('Payments', 'Paiements'), permission: 'commercial.view' },
  { id: 'destinations', label: comText('Payment destinations', 'Destinations de paiement'), permission: 'commercial.view' },
];

export function canViewCommercial(state: DemoState, actor: PersonaId): boolean {
  return canOperate(state, actor, 'commercial.view');
}

export function getPermittedCommercialTabs(state: DemoState, actor: PersonaId): CommercialTabId[] {
  if (!canViewCommercial(state, actor)) return [];
  return COMMERCIAL_TABS.map((t) => t.id);
}

/** Resolves a canonical customer display name without exposing Work Passport or private personal details. */
export function resolveCommercialCustomerLabel(
  state: DemoState,
  customer: CommercialCustomerRef | null,
  lang: Language
): string {
  if (!customer) return lang === 'fr' ? 'Client non identifié' : 'Unmatched customer';
  if (customer.kind === 'individual') {
    const person = state.people[customer.id as Exclude<PersonaId, 'visitor'>];
    return person ? `${person.fullName} (${lang === 'fr' ? 'Compte individuel' : 'Individual account'})` : customer.id;
  }
  const org = state.organisations.find((o) => o.id === customer.id);
  return org ? org.name : customer.id;
}

export function customerMatchesOrg(customer: CommercialCustomerRef | null, orgId: string): boolean {
  return Boolean(customer && (customer.kind === 'organisation' || customer.kind === 'partner') && customer.id === orgId);
}

export function customerIsPartner(state: DemoState, customer: CommercialCustomerRef | null): boolean {
  if (!customer || customer.kind === 'individual') return false;
  const org = state.organisations.find((o) => o.id === customer.id);
  return Boolean(org && hasPartnerRelationship(org));
}

export function getCommercialServices(): ServiceDefinition[] {
  return COMMERCIAL_SERVICES;
}

export function getCommercialPricingVersions(): PricingVersion[] {
  return COMMERCIAL_PRICING_VERSIONS;
}

export function getCommercialPackages(): ServicePackage[] {
  return COMMERCIAL_PACKAGES;
}

export interface ProjectedCommercialRequest {
  id: string;
  customer: CommercialCustomerRef;
  customerName: string;
  serviceId: string | null;
  serviceName: ComText;
  status: CommercialRequestStatus;
  requestedAt: string;
  decidedAt?: string;
  decidedBy?: string;
  decisionReason?: string;
  note: ComText;
  source: 'canonical' | 'synthetic_demo';
  proposals: CommercialProposal[];
  agreement: CommercialAgreement | null;
}

/** Combines canonical `COM-001` & `COM-002` with connected synthetic proposals & agreements. */
export function projectCommercialRequests(state: DemoState, lang: Language): ProjectedCommercialRequest[] {
  const ext = getExtendedOperations(state);
  const proposals = [...COMMERCIAL_PROPOSALS, ...(state.commercialDemo?.addedProposals ?? [])];
  const serviceMap = new Map(COMMERCIAL_SERVICES.map((s) => [s.id, s]));

  const offerToService: Record<string, string> = {
    enterprise: 'svc-recruitment-tools',
    assisted: 'svc-assisted-verification',
    core: 'svc-core-passport',
  };

  const canonical: ProjectedCommercialRequest[] = ext.commercialRequests.map((req) => {
    const isPartner = Boolean(req.partnerOrgId);
    const customer: CommercialCustomerRef = {
      kind: isPartner ? 'partner' : 'organisation',
      id: req.organisationId ?? req.partnerOrgId ?? 'org-cedar',
      category: isPartner ? 'partner' : 'employer',
    };
    const svcId = offerToService[req.offerId] ?? null;
    const svc = svcId ? serviceMap.get(svcId) : null;
    const status: CommercialRequestStatus =
      req.status === 'approved' ? 'accepted' : req.status === 'declined' ? 'declined' : 'pending';
    return {
      id: req.id,
      customer,
      customerName: resolveCommercialCustomerLabel(state, customer, lang),
      serviceId: svcId,
      serviceName: svc ? svc.name : comText('Platform service request', 'Demande de service plateforme'),
      status,
      requestedAt: req.requestedAt,
      decidedAt: req.decidedAt,
      decidedBy: req.decidedBy,
      decisionReason: req.decisionReason,
      note: comText(req.noteEn ?? '', req.noteFr ?? ''),
      source: 'canonical',
      proposals: proposals.filter((p) => p.requestId === req.id),
      agreement: COMMERCIAL_AGREEMENTS.find((a) => a.requestId === req.id) ?? null,
    };
  });

  const extraDemoRequests: ProjectedCommercialRequest[] = [
    {
      id: 'DEMO-COM-003',
      customer: { kind: 'organisation', id: 'org-glpa', category: 'buyer' },
      customerName: resolveCommercialCustomerLabel(state, { kind: 'organisation', id: 'org-glpa', category: 'buyer' }, lang),
      serviceId: 'svc-evaluation',
      serviceName: serviceMap.get('svc-evaluation')!.name,
      status: 'accepted',
      requestedAt: '2026-11-28',
      decidedAt: '2026-12-02',
      decidedBy: 'operator-commercial',
      decisionReason: 'Illustrative accepted evaluation unit arrangement (no real charge).',
      note: comText(
        'Synthetic buyer organisation request for prepaid evaluation units.',
        'Demande synthétique d’organisation acheteuse pour des unités d’évaluation prépayées.'
      ),
      source: 'synthetic_demo',
      proposals: proposals.filter((p) => p.requestId === 'DEMO-COM-003'),
      agreement: COMMERCIAL_AGREEMENTS.find((a) => a.requestId === 'DEMO-COM-003') ?? null,
    },
    {
      id: 'DEMO-COM-004',
      customer: { kind: 'partner', id: 'org-riftvalley', category: 'partner' },
      customerName: resolveCommercialCustomerLabel(state, { kind: 'partner', id: 'org-riftvalley', category: 'partner' }, lang),
      serviceId: 'svc-partner-services',
      serviceName: serviceMap.get('svc-partner-services')!.name,
      status: 'reviewed',
      requestedAt: '2026-12-10',
      note: comText(
        'Synthetic partner request under commercial review for negotiated dataset coordination.',
        'Demande partenaire synthétique en cours d’examen pour la coordination négociée des jeux de données.'
      ),
      source: 'synthetic_demo',
      proposals: proposals.filter((p) => p.requestId === 'DEMO-COM-004'),
      agreement: COMMERCIAL_AGREEMENTS.find((a) => a.requestId === 'DEMO-COM-004') ?? null,
    },
  ];

  return [...canonical, ...extraDemoRequests];
}

export function getCommercialAgreements(): CommercialAgreement[] {
  return COMMERCIAL_AGREEMENTS;
}

export interface ProjectedEntitlement extends CommercialEntitlement {
  customerName: string;
  serviceName: ComText;
  consumedUnits: number | null;
  remainingUnits: number | null;
  relatedConsumptionIds: string[];
}

export function getConsumptionAdjustments(state: DemoState): ConsumptionAdjustment[] {
  return [...COMMERCIAL_CONSUMPTION_ADJUSTMENTS, ...(state.commercialDemo?.addedAdjustments ?? [])];
}

export function projectConsumptionEvents(state: DemoState, lang: Language) {
  const adjustments = getConsumptionAdjustments(state);
  const serviceMap = new Map(COMMERCIAL_SERVICES.map((s) => [s.id, s]));
  return COMMERCIAL_CONSUMPTION_EVENTS.map((ev) => {
    const evAdjustments = adjustments.filter((a) => a.eventId === ev.id);
    const delta = evAdjustments.reduce((sum, a) => sum + a.deltaUnits, 0);
    return {
      ...ev,
      customerName: resolveCommercialCustomerLabel(state, ev.customer, lang),
      serviceName: serviceMap.get(ev.serviceId)?.name ?? comText(ev.serviceId, ev.serviceId),
      adjustments: evAdjustments,
      effectiveUnits: Math.max(0, ev.quantity + delta),
      hasAdjustments: evAdjustments.length > 0,
    };
  });
}

export function projectEntitlements(state: DemoState, lang: Language): ProjectedEntitlement[] {
  const serviceMap = new Map(COMMERCIAL_SERVICES.map((s) => [s.id, s]));
  const events = projectConsumptionEvents(state, lang);
  return COMMERCIAL_ENTITLEMENTS.map((ent) => {
    const related = events.filter((ev) => ev.entitlementId === ent.id && ev.classification === 'illustrative_chargeable');
    const consumedUnits =
      ent.allocatedUnits !== null ? related.reduce((sum, ev) => sum + ev.effectiveUnits, 0) : null;
    const remainingUnits =
      ent.allocatedUnits !== null && consumedUnits !== null
        ? Math.max(0, ent.allocatedUnits - consumedUnits)
        : null;
    return {
      ...ent,
      customerName: resolveCommercialCustomerLabel(state, ent.customer, lang),
      serviceName: serviceMap.get(ent.serviceId)?.name ?? comText(ent.serviceId, ent.serviceId),
      consumedUnits,
      remainingUnits,
      relatedConsumptionIds: related.map((r) => r.id),
    };
  });
}

export function getPaymentAllocations(state: DemoState): PaymentAllocation[] {
  return [...COMMERCIAL_PAYMENT_ALLOCATIONS, ...(state.commercialDemo?.addedAllocations ?? [])];
}

export function getPaymentReceipts(state: DemoState): CommercialReceipt[] {
  return [...COMMERCIAL_RECEIPTS, ...(state.commercialDemo?.addedReceipts ?? [])];
}

export type ApprovalRestrictionReason =
  | 'separate_approver'
  | 'permission_required'
  | 'not_pending'
  | 'eligibility_unavailable'
  | null;

/**
 * Adapted from Klockit PR #283 `evaluatePaymentApprovalPresentation`:
 * Fails closed; uses immutable operator PersonaId (never display names) for separation of duties.
 */
export function evaluatePaymentApprovalEligibility(
  state: DemoState,
  actor: PersonaId,
  payment: Pick<PaymentRecord, 'status' | 'recordedBy'>
): { canConfirm: boolean; restriction: ApprovalRestrictionReason } {
  if (payment.status !== 'recorded_pending' && payment.status !== 'awaiting_confirmation') {
    return { canConfirm: false, restriction: 'not_pending' };
  }
  if (!actor || !payment.recordedBy) {
    return { canConfirm: false, restriction: 'eligibility_unavailable' };
  }
  if (!canOperate(state, actor, 'commercial.decide')) {
    return { canConfirm: false, restriction: 'permission_required' };
  }
  if (payment.recordedBy === actor) {
    return { canConfirm: false, restriction: 'separate_approver' };
  }
  return { canConfirm: true, restriction: null };
}

export interface ProjectedPayment extends PaymentRecord {
  customerName: string;
  allocations: PaymentAllocation[];
  receipt: CommercialReceipt | null;
  canConfirm: boolean;
  approvalRestriction: ApprovalRestrictionReason;
}

export function projectPayments(state: DemoState, actor: PersonaId, lang: Language): ProjectedPayment[] {
  const updates = state.commercialDemo?.paymentUpdates ?? {};
  const allocations = getPaymentAllocations(state);
  const receipts = getPaymentReceipts(state);
  const base = [...COMMERCIAL_PAYMENT_RECORDS, ...(state.commercialDemo?.addedPayments ?? [])];

  return base.map((pay) => {
    const upd = updates[pay.id];
    const effective: PaymentRecord = upd
      ? {
          ...pay,
          status: upd.status,
          confirmedBy: upd.confirmedBy,
          confirmedAt: upd.confirmedAt,
          confirmationReason: upd.confirmationReason,
          history: [...pay.history, upd.historyEntry],
        }
      : pay;
    const elig = evaluatePaymentApprovalEligibility(state, actor, effective);
    return {
      ...effective,
      customerName: resolveCommercialCustomerLabel(state, effective.customer, lang),
      allocations: allocations.filter((a) => a.paymentId === effective.id),
      receipt: receipts.find((r) => r.paymentId === effective.id) ?? null,
      canConfirm: elig.canConfirm,
      approvalRestriction: elig.restriction,
    };
  });
}

export interface ProjectedBillingDocument extends BillingDocument {
  customerName: string;
  allocatedTotalMinor: number;
  outstandingMinor: number;
  relatedPayments: { paymentId: string; paymentRef: string; allocatedMinor: number; status: PaymentStatus }[];
}

export function projectBillingDocuments(state: DemoState, actor: PersonaId, lang: Language): ProjectedBillingDocument[] {
  const allocations = getPaymentAllocations(state);
  const payments = projectPayments(state, actor, lang);
  const paymentById = new Map(payments.map((p) => [p.id, p]));

  return COMMERCIAL_BILLING_DOCUMENTS.map((doc) => {
    const docAllocs = allocations.filter((a) => a.billingDocumentId === doc.id && a.allocatedAmount.currency === doc.currency);
    const confirmedAllocs = docAllocs.filter((a) => paymentById.get(a.paymentId)?.status === 'confirmed_demo');
    const allocatedTotalMinor = confirmedAllocs.reduce((sum, a) => sum + a.allocatedAmount.amountMinor, 0);
    const outstandingMinor = Math.max(0, doc.totalMinor - allocatedTotalMinor);
    const relatedPayments = docAllocs.map((a) => {
      const p = paymentById.get(a.paymentId);
      return {
        paymentId: a.paymentId,
        paymentRef: p?.reference ?? a.paymentId,
        allocatedMinor: a.allocatedAmount.amountMinor,
        status: p?.status ?? 'recorded_pending',
      };
    });
    const derivedStatus: BillingDocumentStatus =
      doc.status === 'draft' || doc.status === 'void_demo'
        ? doc.status
        : allocatedTotalMinor >= doc.totalMinor && doc.totalMinor > 0
          ? 'paid_demo'
          : allocatedTotalMinor > 0
            ? 'partially_paid_demo'
            : 'issued_demo';
    return {
      ...doc,
      status: derivedStatus,
      customerName: resolveCommercialCustomerLabel(state, doc.customer, lang),
      allocatedTotalMinor,
      outstandingMinor,
      relatedPayments,
    };
  });
}

/** Resolves default recording currency from the customer's first open billing document (Klockit pattern). */
export function resolveDefaultPaymentCurrency(
  state: DemoState,
  actor: PersonaId,
  customerId: string,
  fallback: CommercialCurrency = 'BIF'
): CommercialCurrency {
  const bills = projectBillingDocuments(state, actor, 'en');
  const open = bills.find(
    (b) => b.customer.id === customerId && (b.status === 'issued_demo' || b.status === 'partially_paid_demo')
  );
  return open ? open.currency : fallback;
}

export function projectPaymentDestinations(state: DemoState): PaymentDestination[] {
  const overrides = state.commercialDemo?.destinationEnabledOverrides ?? {};
  const sessionHistories = state.commercialDemo?.destinationHistory ?? {};
  return COMMERCIAL_PAYMENT_DESTINATIONS.map((dest) => {
    const ov = overrides[dest.id];
    const recordedHistory = sessionHistories[dest.id];
    if (!ov && (!recordedHistory || recordedHistory.length === 0)) return dest;
    const extraHistory: PaymentDestinationVersion[] =
      recordedHistory && recordedHistory.length > 0
        ? recordedHistory
        : ov
          ? [
              {
                versionNumber: dest.currentVersionNumber,
                providerName: dest.providerName,
                accountName: dest.accountName,
                accountNumber: dest.accountNumber,
                transferDetails: dest.transferDetails,
                instructionsEn: dest.instructionsEn,
                instructionsFr: dest.instructionsFr,
                changedBy: ov.changedBy,
                changedAt: ov.changedAt,
                reason: ov.reason,
              },
            ]
          : [];
    return {
      ...dest,
      enabled: ov ? ov.enabled : dest.enabled,
      changedBy: ov ? ov.changedBy : dest.changedBy,
      changedAt: ov ? ov.changedAt : dest.changedAt,
      history: [...extraHistory, ...dest.history],
    };
  });
}

export function getCommercialAuditTrail(state: DemoState): CommercialAuditEvent[] {
  return [...(state.commercialDemo?.audit ?? []), ...COMMERCIAL_AUDIT_EVENTS];
}

export interface CommercialSummaryMetrics {
  currency: CommercialCurrency;
  pendingRequests: number;
  activeEntitlements: number;
  consumptionExceptions: number;
  paymentsToConfirm: number;
  unmatchedPayments: number;
  outstandingBills: number;
  outstandingAmountMinor: number;
  confirmedPaymentsAmountMinor: number;
}

/** Currency-specific commercial metrics. Never combines unlike currencies. */
export function computeCommercialSummaryMetrics(
  state: DemoState,
  actor: PersonaId,
  currency: CommercialCurrency,
  lang: Language
): CommercialSummaryMetrics {
  const requests = projectCommercialRequests(state, lang);
  const entitlements = projectEntitlements(state, lang);
  const consumption = projectConsumptionEvents(state, lang);
  const bills = projectBillingDocuments(state, actor, lang);
  const payments = projectPayments(state, actor, lang);

  const pendingRequests = requests.filter((r) => r.status === 'pending' || r.status === 'reviewed').length;
  const activeEntitlements = entitlements.filter(
    (e) => e.status === 'active_demo' || e.status === 'low_units'
  ).length;
  const consumptionExceptions = consumption.filter((c) => c.status === 'exception_open').length;

  const currencyPayments = payments.filter((p) => p.amount.currency === currency);
  const paymentsToConfirm = currencyPayments.filter(
    (p) => p.status === 'recorded_pending' || p.status === 'awaiting_confirmation'
  ).length;
  const unmatchedPayments = currencyPayments.filter((p) => p.status === 'unmatched').length;
  const confirmedPaymentsAmountMinor = sumMoneyInCurrency(
    currencyPayments.filter((p) => p.status === 'confirmed_demo').map((p) => p.amount),
    currency
  ).amountMinor;

  const openCurrencyBills = bills.filter(
    (b) => b.currency === currency && (b.status === 'issued_demo' || b.status === 'partially_paid_demo')
  );
  const outstandingAmountMinor = openCurrencyBills.reduce((sum, b) => sum + b.outstandingMinor, 0);

  return {
    currency,
    pendingRequests,
    activeEntitlements,
    consumptionExceptions,
    paymentsToConfirm,
    unmatchedPayments,
    outstandingBills: openCurrencyBills.length,
    outstandingAmountMinor,
    confirmedPaymentsAmountMinor,
  };
}

export interface CommercialAttentionItem {
  key: string;
  targetTab: CommercialTabId;
  targetRef: string;
  severity: 'action_required' | 'warning';
  title: ComText;
  detail: string;
  actionLabel: ComText;
}

/** Bounded, deduplicated Needs Attention worklist matching Summary indicators. */
export function deriveCommercialAttentionItems(
  state: DemoState,
  actor: PersonaId,
  currency: CommercialCurrency,
  lang: Language
): CommercialAttentionItem[] {
  const seen = new Set<string>();
  const items: CommercialAttentionItem[] = [];
  const push = (item: CommercialAttentionItem) => {
    if (seen.has(item.key)) return;
    seen.add(item.key);
    items.push(item);
  };

  for (const r of projectCommercialRequests(state, lang)) {
    if (r.status === 'pending' || r.status === 'reviewed') {
      push({
        key: `request:${r.id}`,
        targetTab: 'requests',
        targetRef: r.id,
        severity: 'action_required',
        title: comText(
          r.status === 'pending' ? 'Commercial request awaiting review' : 'Commercial request under review',
          r.status === 'pending' ? 'Demande commerciale en attente' : 'Demande commerciale en cours d’examen'
        ),
        detail: `${r.customerName} · ${r.id}`,
        actionLabel: comText('Review request', 'Examiner'),
      });
    }
  }

  for (const e of projectEntitlements(state, lang)) {
    if (e.status === 'low_units') {
      push({
        key: `entitlement:${e.id}`,
        targetTab: 'entitlements',
        targetRef: e.id,
        severity: 'warning',
        title: comText('Service units running low', 'Unités de service bientôt épuisées'),
        detail: `${e.customerName} · ${e.reference} (${e.remainingUnits ?? 0}/${e.allocatedUnits ?? 0})`,
        actionLabel: comText('View entitlement', 'Voir le droit'),
      });
    }
  }

  for (const c of projectConsumptionEvents(state, lang)) {
    if (c.status === 'exception_open') {
      push({
        key: `consumption:${c.id}`,
        targetTab: 'consumption',
        targetRef: c.id,
        severity: 'warning',
        title: comText('Consumption exception open', 'Exception de consommation ouverte'),
        detail: `${c.customerName} · ${c.reference}`,
        actionLabel: comText('Inspect event', 'Examiner'),
      });
    }
  }

  for (const p of projectPayments(state, actor, lang)) {
    if (p.amount.currency !== currency) continue;
    if (p.status === 'recorded_pending' || p.status === 'awaiting_confirmation') {
      push({
        key: `payment:${p.id}`,
        targetTab: 'payments',
        targetRef: p.id,
        severity: 'action_required',
        title: comText('Payment awaiting confirmation', 'Paiement en attente de confirmation'),
        detail: `${p.customerName} · ${p.reference} · ${formatMinorMoney(p.amount.amountMinor, p.amount.currency, lang)}`,
        actionLabel: comText('Review payment', 'Examiner'),
      });
    } else if (p.status === 'unmatched') {
      push({
        key: `payment:${p.id}`,
        targetTab: 'payments',
        targetRef: p.id,
        severity: 'warning',
        title: comText('Unmatched payment record', 'Paiement non rapproché'),
        detail: `${p.reference} · ${formatMinorMoney(p.amount.amountMinor, p.amount.currency, lang)}`,
        actionLabel: comText('Review transfer', 'Examiner'),
      });
    }
  }

  return items.slice(0, 8);
}

/** Contextual commercial summary for Organisation 360 and Partner 360 (read-only projection). */
export function projectCustomerCommercialContext(
  state: DemoState,
  actor: PersonaId,
  orgId: string,
  lang: Language
) {
  if (!canViewCommercial(state, actor)) return null;
  const requests = projectCommercialRequests(state, lang).filter((r) => customerMatchesOrg(r.customer, orgId));
  const entitlements = projectEntitlements(state, lang).filter((e) => customerMatchesOrg(e.customer, orgId));
  const bills = projectBillingDocuments(state, actor, lang).filter((b) => customerMatchesOrg(b.customer, orgId));
  const payments = projectPayments(state, actor, lang).filter((p) => customerMatchesOrg(p.customer, orgId));
  return {
    requests,
    entitlements,
    bills,
    payments,
    openRequestsCount: requests.filter((r) => r.status === 'pending' || r.status === 'reviewed').length,
    activeEntitlementsCount: entitlements.filter((e) => e.status === 'active_demo' || e.status === 'low_units').length,
    openBillsCount: bills.filter((b) => b.status === 'issued_demo' || b.status === 'partially_paid_demo').length,
    pendingPaymentsCount: payments.filter((p) => p.status === 'recorded_pending' || p.status === 'awaiting_confirmation').length,
  };
}
