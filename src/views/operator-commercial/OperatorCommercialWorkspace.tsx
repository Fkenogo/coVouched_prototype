// COU-OP-COM-001-P1: Eight-tab Commercial workspace (experience prototype).
// Implements Founder-approved decisions D-C01–D-C07:
// Summary | Catalogue & pricing | Commercial requests | Entitlements | Consumption | Billing | Payments | Payment destinations
// Reuses Klockit PR #283 experience patterns adapted to coVouched's service-based architecture.
import { useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import type { DemoState, Language, PersonaId } from '../../domain/types';
import { canOperate, type OperatorCommand } from '../../domain/operator';
import type { OperatorRoute } from '../../domain/operatorNavigation';
import {
  COMMERCIAL_TABS,
  SUPPORTED_COMMERCIAL_CURRENCIES,
  computeCommercialSummaryMetrics,
  customerIsPartner,
  deriveCommercialAttentionItems,
  formatMinorMoney,
  getCommercialAuditTrail,
  getCommercialPackages,
  getCommercialPricingVersions,
  getCommercialServices,
  parseStrictNonZeroInteger,
  projectBillingDocuments,
  projectCommercialRequests,
  projectConsumptionEvents,
  projectEntitlements,
  projectPaymentDestinations,
  projectPayments,
  type CommercialCurrency,
  type CommercialTabId,
} from '../../domain/operatorCommercial';
import { L as tr, StatusBadge, btnSecondaryCls, inputCls, mutedCls, panelCls, tinyCls } from '../OperatorShared';
import {
  BillingDocumentPreview,
  CommercialRequestDetail,
  CommercialServiceDetail,
  DestinationToggleConfirm,
  EntitlementDetail,
  ManualPaymentRecordForm,
  PaymentDetailPanel,
} from './CommercialDetailPanels';

const tx = (lang: Language, t: { en: string; fr: string }) => (lang === 'fr' ? t.fr : t.en);

const REQUEST_STATUS_TONE = {
  pending: 'warn',
  reviewed: 'warn',
  accepted: 'ok',
  declined: 'danger',
} as const;

const ENTITLEMENT_STATUS_TONE = {
  active_demo: 'ok',
  low_units: 'warn',
  pending_demo: 'neutral',
  expired_demo: 'danger',
  suspended_demo: 'danger',
} as const;

const BILL_STATUS_TONE = {
  draft: 'neutral',
  issued_demo: 'warn',
  partially_paid_demo: 'warn',
  paid_demo: 'ok',
  void_demo: 'danger',
} as const;

const PAYMENT_STATUS_TONE = {
  recorded_pending: 'warn',
  awaiting_confirmation: 'warn',
  confirmed_demo: 'ok',
  unmatched: 'danger',
  rejected_demo: 'danger',
} as const;

export function OperatorCommercialWorkspace({
  state,
  actor,
  lang,
  tab,
  selectedRef,
  message,
  onSelect,
  onNavigate,
  onCommand,
}: {
  state: DemoState;
  actor: PersonaId;
  lang: Language;
  tab?: CommercialTabId;
  selectedRef?: string;
  message: { text: string; tone: 'info' | 'warn' } | null;
  onSelect: (tab: CommercialTabId, ref?: string) => void;
  onNavigate: (route: OperatorRoute) => void;
  onCommand: (command: OperatorCommand) => boolean;
}) {
  const activeTab: CommercialTabId = tab && COMMERCIAL_TABS.some((t) => t.id === tab) ? tab : 'summary';
  const [currency, setCurrency] = useState<CommercialCurrency>('BIF');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentsSubtab, setPaymentsSubtab] = useState<'records' | 'receipts'>('records');
  const [recordFormOpen, setRecordFormOpen] = useState(false);
  const [destConfirmId, setDestConfirmId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [localNotice, setLocalNotice] = useState<{ text: string; tone: 'info' | 'warn' } | null>(null);
  const [adjustTargetId, setAdjustTargetId] = useState<string | null>(null);
  const [adjustDelta, setAdjustDelta] = useState('-1');
  const [adjustReason, setAdjustReason] = useState('');

  const services = useMemo(() => getCommercialServices(), []);
  const pricingVersions = useMemo(() => getCommercialPricingVersions(), []);
  const packages = useMemo(() => getCommercialPackages(), []);
  const requests = useMemo(() => projectCommercialRequests(state, lang), [state, lang]);
  const entitlements = useMemo(() => projectEntitlements(state, lang), [state, lang]);
  const consumption = useMemo(() => projectConsumptionEvents(state, lang), [state, lang]);
  const bills = useMemo(() => projectBillingDocuments(state, actor, lang), [state, actor, lang]);
  const payments = useMemo(() => projectPayments(state, actor, lang), [state, actor, lang]);
  const destinations = useMemo(() => projectPaymentDestinations(state), [state]);
  const auditTrail = useMemo(() => getCommercialAuditTrail(state), [state]);
  const summary = useMemo(
    () => computeCommercialSummaryMetrics(state, actor, currency, lang),
    [state, actor, currency, lang]
  );
  const attention = useMemo(
    () => deriveCommercialAttentionItems(state, actor, currency, lang),
    [state, actor, currency, lang]
  );

  const canPropose = canOperate(state, actor, 'commercial.propose');
  const canDecide = canOperate(state, actor, 'commercial.decide');
  const q = query.trim().toLowerCase();

  const changeTab = (next: CommercialTabId, ref?: string) => {
    setQuery('');
    setStatusFilter('all');
    setRecordFormOpen(false);
    setDestConfirmId(null);
    setAdjustTargetId(null);
    setLocalNotice(null);
    onSelect(next, ref);
  };

  const openCustomer360 = (orgId: string, partner: boolean) => {
    if (partner) {
      onNavigate({ area: 'directory', segment: 'partners', partnerOrgId: orgId, partnerTab: 'commercial' });
    } else {
      onNavigate({ area: 'directory', segment: 'organisations', orgId, orgTab: 'commercial' });
    }
  };

  const effectiveNotice = localNotice ?? message;

  return (
    <div className="space-y-4" data-testid="operator-commercial-workspace">
      {/* Header matching approved concept */}
      <div className="space-y-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold text-[#101820]">{tr(lang, 'Commercial', 'Commercial')}</h2>
            <p className={mutedCls}>
              {tr(
                lang,
                'Manage services, commercial relationships, usage and payments.',
                'Gérer les services, les relations commerciales, la consommation et les paiements.'
              )}
            </p>
          </div>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-900">
            {tr(lang, 'Illustrative data · USD 0 prototype', 'Données illustratives · Prototype 0 USD')}
          </span>
        </div>

        {/* Eight-tab navigation (D-C01) */}
        <nav
          className="flex flex-wrap gap-1.5 border-b border-[#D9E0E3] pb-3 pt-2"
          role="tablist"
          aria-label={tr(lang, 'Commercial workspace sections', 'Sections de l’espace Commercial')}
        >
          {COMMERCIAL_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`com-tab-${t.id}`}
                onClick={() => changeTab(t.id)}
                className={`rounded-md border px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#006B5E] focus:ring-offset-1 ${
                  active
                    ? 'border-[#006B5E] bg-white text-[#101820] shadow-xs'
                    : 'border-transparent bg-transparent text-[#334155] hover:bg-[#EDF2F3] hover:text-[#101820]'
                }`}
              >
                {tx(lang, t.label)}
              </button>
            );
          })}
        </nav>
      </div>

      {effectiveNotice && (
        <div
          role="status"
          className={`rounded-md border px-3 py-2 text-sm ${
            effectiveNotice.tone === 'warn'
              ? 'border-amber-200 bg-amber-50 text-amber-900'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          {effectiveNotice.text}
        </div>
      )}

      {/* 6.1 SUMMARY */}
      {activeTab === 'summary' && (
        <div className="space-y-4" data-testid="com-panel-summary">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-[#101820]">
              {tr(lang, 'Commercial summary', 'Résumé commercial')}
            </h3>
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-[#475569]">
                {tr(lang, 'Currency', 'Devise')}:
                <select
                  data-testid="com-summary-currency"
                  className={`${inputCls} ml-1.5 py-1 text-xs`}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CommercialCurrency)}
                >
                  {SUPPORTED_COMMERCIAL_CURRENCIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
              <span className={tinyCls}>{tr(lang, 'Illustrative data', 'Données illustratives')}</span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              data-testid="com-card-requests"
              onClick={() => changeTab('requests')}
              className="flex items-center justify-between rounded-lg border border-[#D9E0E3] bg-white p-4 text-left transition hover:border-[#006B5E] focus:outline-none focus:ring-2 focus:ring-[#006B5E]"
            >
              <div>
                <p className="text-xs font-medium text-[#475569]">{tr(lang, 'Commercial requests', 'Demandes commerciales')}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-[#101820]">{summary.pendingRequests}</p>
              </div>
              <ChevronRight className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
            </button>

            <button
              type="button"
              data-testid="com-card-entitlements"
              onClick={() => changeTab('entitlements')}
              className="flex items-center justify-between rounded-lg border border-[#D9E0E3] bg-white p-4 text-left transition hover:border-[#006B5E] focus:outline-none focus:ring-2 focus:ring-[#006B5E]"
            >
              <div>
                <p className="text-xs font-medium text-[#475569]">{tr(lang, 'Active entitlements', 'Droits actifs')}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-[#101820]">{summary.activeEntitlements}</p>
              </div>
              <ChevronRight className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
            </button>

            <button
              type="button"
              data-testid="com-card-consumption"
              onClick={() => changeTab('consumption')}
              className="flex items-center justify-between rounded-lg border border-[#D9E0E3] bg-white p-4 text-left transition hover:border-[#006B5E] focus:outline-none focus:ring-2 focus:ring-[#006B5E]"
            >
              <div>
                <p className="text-xs font-medium text-[#475569]">{tr(lang, 'Consumption exceptions', 'Exceptions de consommation')}</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-[#101820]">{summary.consumptionExceptions}</p>
              </div>
              <ChevronRight className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
            </button>

            <button
              type="button"
              data-testid="com-card-payments"
              onClick={() => changeTab('payments')}
              className="flex items-center justify-between rounded-lg border border-[#D9E0E3] bg-white p-4 text-left transition hover:border-[#006B5E] focus:outline-none focus:ring-2 focus:ring-[#006B5E]"
            >
              <div>
                <p className="text-xs font-medium text-[#475569]">{tr(lang, 'Payments to confirm', 'Paiements à confirmer')} ({currency})</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-[#101820]">{summary.paymentsToConfirm}</p>
              </div>
              <ChevronRight className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
            </button>
          </div>

          {/* Currency-specific financial strip */}
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => changeTab('billing')}
              className="flex items-center justify-between rounded-lg border border-[#D9E0E3] bg-white p-4 text-left transition hover:border-[#006B5E]"
            >
              <div>
                <p className="text-xs font-medium text-[#475569]">{tr(lang, 'Outstanding billing', 'Facturation en attente')} ({currency})</p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-[#101820]" data-testid="com-outstanding-amount">
                  {formatMinorMoney(summary.outstandingAmountMinor, currency, lang)}
                </p>
                <p className={tinyCls}>
                  {summary.outstandingBills}{' '}
                  {summary.outstandingBills === 1
                    ? tr(lang, 'open demo document', 'document démo ouvert')
                    : tr(lang, 'open demo documents', 'documents démo ouverts')}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setPaymentsSubtab('receipts');
                changeTab('payments');
              }}
              className="flex items-center justify-between rounded-lg border border-[#D9E0E3] bg-white p-4 text-left transition hover:border-[#006B5E]"
            >
              <div>
                <p className="text-xs font-medium text-[#475569]">{tr(lang, 'Confirmed simulated payments', 'Paiements simulés confirmés')} ({currency})</p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-[#101820]" data-testid="com-confirmed-amount">
                  {formatMinorMoney(summary.confirmedPaymentsAmountMinor, currency, lang)}
                </p>
                <p className={tinyCls}>{tr(lang, 'Never aggregated across currencies', 'Jamais agrégé entre devises')}</p>
              </div>
              <ChevronRight className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
            </button>
          </div>

          {/* Bounded Needs Attention worklist */}
          <div className={`${panelCls} space-y-2.5`} data-testid="com-needs-attention">
            <h4 className="text-sm font-semibold text-[#101820]">{tr(lang, 'Needs attention', 'À traiter')}</h4>
            {attention.length === 0 ? (
              <p className={mutedCls}>{tr(lang, 'No open commercial items require attention in this currency.', 'Aucun élément commercial en attente dans cette devise.')}</p>
            ) : (
              <div className="space-y-2">
                {attention.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    data-testid={`com-attention-${item.targetRef}`}
                    onClick={() => changeTab(item.targetTab, item.targetRef)}
                    className="flex w-full items-center justify-between rounded-md border border-[#E6ECEF] bg-[#F8FAFB] px-3 py-2.5 text-left transition hover:border-[#006B5E] hover:bg-white focus:outline-none focus:ring-2 focus:ring-[#006B5E]"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate text-sm font-medium text-[#101820]">{tx(lang, item.title)}</p>
                      <p className={`truncate ${tinyCls}`}>{item.detail}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#64748B]" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quick actions */}
          <div className={`${panelCls} space-y-2.5`}>
            <h4 className="text-sm font-semibold text-[#101820]">{tr(lang, 'Quick actions', 'Actions rapides')}</h4>
            <div className="grid gap-2 sm:grid-cols-2">
              <button type="button" className={btnSecondaryCls} onClick={() => changeTab('catalogue')}>
                {tr(lang, 'Browse catalogue & pricing', 'Parcourir catalogue et tarifs')}
              </button>
              <button type="button" className={btnSecondaryCls} onClick={() => changeTab('requests')}>
                {tr(lang, 'Review requests', 'Examiner les demandes')}
              </button>
              <button type="button" className={btnSecondaryCls} onClick={() => changeTab('billing')}>
                {tr(lang, 'Inspect billing documents', 'Consulter la facturation')}
              </button>
              <button
                type="button"
                className={btnSecondaryCls}
                onClick={() => {
                  changeTab('payments');
                  if (canPropose) setRecordFormOpen(true);
                }}
              >
                {tr(lang, 'Record simulated payment', 'Enregistrer un paiement simulé')}
              </button>
            </div>
          </div>

          {/* Recent commercial activity */}
          <div className={`${panelCls} space-y-2`}>
            <h4 className="text-sm font-semibold text-[#101820]">{tr(lang, 'Recent commercial activity', 'Activité commerciale récente')}</h4>
            <div className="divide-y divide-[#EDF1F3]">
              {auditTrail.slice(0, 5).map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => changeTab(ev.targetTab, ev.targetRef)}
                  className="flex w-full items-center justify-between gap-2 py-2 text-left text-sm hover:text-[#006B5E]"
                >
                  <span className="min-w-0 truncate">{tx(lang, ev.detail)}</span>
                  <span className={`${tinyCls} shrink-0`}>{ev.at}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6.2 CATALOGUE & PRICING */}
      {activeTab === 'catalogue' && (
        <div className="space-y-4" data-testid="com-panel-catalogue">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#101820]">{tr(lang, 'Catalogue & pricing', 'Catalogue et tarification')}</h3>
              <p className={tinyCls}>{tr(lang, 'Service definitions · Pricing versions · Packages & offers (illustrative only)', 'Définitions de services · Versions tarifaires · Forfaits et offres (illustratif)')}</p>
            </div>
            <input
              type="search"
              className={`${inputCls} w-full sm:w-64`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr(lang, 'Search services…', 'Rechercher un service…')}
            />
          </div>

          {selectedRef && services.find((s) => s.id === selectedRef) && (
            <CommercialServiceDetail
              service={services.find((s) => s.id === selectedRef)!}
              pricingVersions={pricingVersions}
              lang={lang}
              onClose={() => changeTab('catalogue')}
            />
          )}

          <div className="overflow-x-auto rounded-lg border border-[#D9E0E3] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#D9E0E3] bg-[#F4F7F8] text-xs uppercase text-[#475569]">
                <tr>
                  <th className="px-3 py-2">{tr(lang, 'Service', 'Service')}</th>
                  <th className="px-3 py-2">{tr(lang, 'Potential charging basis', 'Base tarifaire potentielle')}</th>
                  <th className="px-3 py-2">{tr(lang, 'Readiness', 'Statut')}</th>
                  <th className="px-3 py-2">{tr(lang, 'Illustrative rate', 'Tarif illustratif')}</th>
                </tr>
              </thead>
              <tbody>
                {services
                  .filter((s) => !q || tx(lang, s.name).toLowerCase().includes(q) || s.code.toLowerCase().includes(q))
                  .map((svc) => {
                    const activePv = pricingVersions.find((pv) => pv.id === svc.activePricingVersionId);
                    return (
                      <tr
                        key={svc.id}
                        onClick={() => onSelect('catalogue', svc.id)}
                        className="cursor-pointer border-b border-[#EDF1F3] last:border-0 hover:bg-[#F8FAFB]"
                      >
                        <td className="px-3 py-2.5">
                          <p className="font-medium text-[#101820]">{tx(lang, svc.name)}</p>
                          <p className={tinyCls}>{svc.code}</p>
                        </td>
                        <td className="px-3 py-2.5 text-[#334155]">
                          {svc.chargingModels.map((m) => m.replace(/_/g, ' ')).join(' / ')}
                        </td>
                        <td className="px-3 py-2.5">
                          <StatusBadge tone={svc.isCoreFree ? 'ok' : svc.readiness === 'unpriced_draft' ? 'neutral' : 'warn'}>{svc.isCoreFree ? tr(lang, 'Free core', 'Socle gratuit') : svc.readiness.replace(/_/g, ' ')}</StatusBadge>
                        </td>
                        <td className="px-3 py-2.5 tabular-nums text-[#334155]">
                          {activePv?.price
                            ? formatMinorMoney(activePv.price.amountMinor, activePv.price.currency, lang)
                            : tr(lang, 'Unpriced', 'Non tarifé')}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          <div className={`${panelCls} space-y-2.5`}>
            <h4 className="text-sm font-semibold text-[#101820]">{tr(lang, 'Packages & illustrative offers', 'Forfaits et offres illustratives')}</h4>
            <div className="grid gap-3 md:grid-cols-2">
              {packages.map((pkg) => (
                <div key={pkg.id} className="rounded-md border border-[#E6ECEF] bg-[#F8FAFB] p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#101820]">{tx(lang, pkg.name)}</span>
                    <StatusBadge tone={pkg.illustrativePrice ? 'warn' : 'neutral'}>{pkg.status.replace(/_/g, ' ')}</StatusBadge>
                  </div>
                  <p className={`mt-1 text-xs ${mutedCls}`}>{tx(lang, pkg.allowanceNote)}</p>
                  <p className="mt-1.5 text-xs font-medium tabular-nums text-[#101820]">
                    {pkg.illustrativePrice
                      ? formatMinorMoney(pkg.illustrativePrice.amountMinor, pkg.illustrativePrice.currency, lang)
                      : tr(lang, 'Unpriced draft', 'Brouillon non tarifé')}
                  </p>
                </div>
              ))}
            </div>
          </div>
          <button type="button" className={btnSecondaryCls} onClick={() => changeTab('summary')}>
            {tr(lang, 'Return to summary', 'Retour au résumé')}
          </button>
        </div>
      )}

      {/* 6.3 COMMERCIAL REQUESTS */}
      {activeTab === 'requests' && (
        <div className="space-y-4" data-testid="com-panel-requests">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#101820]">{tr(lang, 'Commercial requests', 'Demandes commerciales')}</h3>
              <p className={tinyCls}>{tr(lang, 'Requests · Proposals · Decisions', 'Demandes · Propositions · Décisions')}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <select className={inputCls} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">{tr(lang, 'All statuses', 'Tous les statuts')}</option>
                <option value="pending">{tr(lang, 'Pending', 'En attente')}</option>
                <option value="reviewed">{tr(lang, 'Reviewed', 'En examen')}</option>
                <option value="accepted">{tr(lang, 'Accepted', 'Acceptée')}</option>
                <option value="declined">{tr(lang, 'Declined', 'Refusée')}</option>
              </select>
              <input
                type="search"
                className={`${inputCls} w-full sm:w-56`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tr(lang, 'Search requests…', 'Rechercher…')}
              />
            </div>
          </div>

          {selectedRef && requests.find((r) => r.id === selectedRef) && (
            <CommercialRequestDetail
              request={requests.find((r) => r.id === selectedRef)!}
              lang={lang}
              isPartner={customerIsPartner(state, requests.find((r) => r.id === selectedRef)!.customer)}
              onOpenCustomer={openCustomer360}
              onClose={() => changeTab('requests')}
            />
          )}

          <div className="space-y-2">
            {requests
              .filter((r) => (statusFilter === 'all' || r.status === statusFilter) && (!q || `${r.id} ${r.customerName} ${tx(lang, r.serviceName)}`.toLowerCase().includes(q)))
              .map((req) => (
                <button
                  key={req.id}
                  type="button"
                  data-testid={`com-request-row-${req.id}`}
                  onClick={() => onSelect('requests', req.id)}
                  className="flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D9E0E3] bg-white p-3.5 text-left transition hover:border-[#006B5E]"
                >
                  <div>
                    <p className="font-medium text-[#101820]">{req.id} — {tx(lang, req.serviceName)}</p>
                    <p className={tinyCls}>{req.customerName} · {req.requestedAt} · {req.source === 'canonical' ? tr(lang, 'Canonical', 'Canonique') : tr(lang, 'Illustrative', 'Illustratif')}</p>
                  </div>
                  <StatusBadge tone={REQUEST_STATUS_TONE[req.status]}>{req.status}</StatusBadge>
                </button>
              ))}
          </div>
          <button type="button" className={btnSecondaryCls} onClick={() => changeTab('summary')}>
            {tr(lang, 'Return to summary', 'Retour au résumé')}
          </button>
        </div>
      )}

      {/* 6.4 ENTITLEMENTS */}
      {activeTab === 'entitlements' && (
        <div className="space-y-4" data-testid="com-panel-entitlements">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#101820]">{tr(lang, 'Entitlements', 'Droits d’accès')}</h3>
              <p className={tinyCls}>{tr(lang, 'Service access · Allocations · Validity (illustrative only; no live access changes)', 'Accès aux services · Allocations · Validité (illustratif ; aucun changement d’accès réel)')}</p>
            </div>
            <input
              type="search"
              className={`${inputCls} w-full sm:w-64`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr(lang, 'Search customer or service…', 'Rechercher client ou service…')}
            />
          </div>

          {selectedRef && entitlements.find((e) => e.id === selectedRef) && (
            <EntitlementDetail
              entitlement={entitlements.find((e) => e.id === selectedRef)!}
              lang={lang}
              onOpenConsumption={(evId) => changeTab('consumption', evId)}
              onClose={() => changeTab('entitlements')}
            />
          )}

          <div className="overflow-x-auto rounded-lg border border-[#D9E0E3] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#D9E0E3] bg-[#F4F7F8] text-xs uppercase text-[#475569]">
                <tr>
                  <th className="px-3 py-2">{tr(lang, 'Service allocation', 'Allocation de service')}</th>
                  <th className="px-3 py-2">{tr(lang, 'Customer', 'Client')}</th>
                  <th className="px-3 py-2">{tr(lang, 'Model', 'Modèle')}</th>
                  <th className="px-3 py-2">{tr(lang, 'Status / Units', 'Statut / Unités')}</th>
                </tr>
              </thead>
              <tbody>
                {entitlements
                  .filter((e) => !q || `${e.reference} ${e.customerName} ${tx(lang, e.serviceName)}`.toLowerCase().includes(q))
                  .map((ent) => (
                    <tr
                      key={ent.id}
                      onClick={() => onSelect('entitlements', ent.id)}
                      className="cursor-pointer border-b border-[#EDF1F3] last:border-0 hover:bg-[#F8FAFB]"
                    >
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-[#101820]">{tx(lang, ent.serviceName)}</p>
                        <p className={tinyCls}>{ent.reference}</p>
                      </td>
                      <td className="px-3 py-2.5 text-[#334155]">{ent.customerName}</td>
                      <td className="px-3 py-2.5 text-xs text-[#475569]">{ent.entitlementType.replace(/_/g, ' ')}</td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge tone={ENTITLEMENT_STATUS_TONE[ent.status]}>{ent.status.replace(/_/g, ' ')}</StatusBadge>
                          {ent.allocatedUnits !== null && (
                            <span className="text-xs font-medium tabular-nums text-[#334155]">
                              {ent.remainingUnits} / {ent.allocatedUnits} {tr(lang, 'remaining', 'restant')}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <button type="button" className={btnSecondaryCls} onClick={() => changeTab('summary')}>
            {tr(lang, 'Return to summary', 'Retour au résumé')}
          </button>
        </div>
      )}

      {/* 6.5 CONSUMPTION */}
      {activeTab === 'consumption' && (
        <div className="space-y-4" data-testid="com-panel-consumption">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#101820]">{tr(lang, 'Consumption', 'Consommation')}</h3>
              <p className={tinyCls}>{tr(lang, 'Usage ledger · Exceptions · Adjustments (live platform events are NOT charged)', 'Journal d’usage · Exceptions · Ajustements (les événements réels ne sont PAS facturés)')}</p>
            </div>
            <input
              type="search"
              className={`${inputCls} w-full sm:w-64`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr(lang, 'Search events…', 'Rechercher…')}
            />
          </div>

          <div className="overflow-x-auto rounded-lg border border-[#D9E0E3] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#D9E0E3] bg-[#F4F7F8] text-xs uppercase text-[#475569]">
                <tr>
                  <th className="px-3 py-2">{tr(lang, 'Service event', 'Événement de service')}</th>
                  <th className="px-3 py-2">{tr(lang, 'Classification', 'Classification')}</th>
                  <th className="px-3 py-2 text-right">{tr(lang, 'Units', 'Unités')}</th>
                  <th className="px-3 py-2">{tr(lang, 'Status', 'Statut')}</th>
                </tr>
              </thead>
              <tbody>
                {consumption
                  .filter((ev) => !q || `${ev.reference} ${ev.customerName} ${ev.sourceEventRef}`.toLowerCase().includes(q))
                  .map((ev) => (
                    <tr
                      key={ev.id}
                      onClick={() => onSelect('consumption', ev.id)}
                      className={`cursor-pointer border-b border-[#EDF1F3] last:border-0 hover:bg-[#F8FAFB] ${selectedRef === ev.id ? 'bg-emerald-50/40' : ''}`}
                    >
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-[#101820]">{ev.reference} · {tx(lang, ev.serviceName)}</p>
                        <p className={tinyCls}>{ev.customerName} · {ev.sourceEventRef} · {ev.occurredAt}</p>
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge tone={ev.classification === 'ordinary_activity' ? 'neutral' : 'warn'}>{ev.classification === 'ordinary_activity' ? tr(lang, 'Ordinary activity', 'Activité ordinaire') : tr(lang, 'Illustrative chargeable', 'Facturable illustratif')}</StatusBadge>
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {ev.effectiveUnits} {ev.hasAdjustments ? <span className="text-xs text-[#64748B]">({tr(lang, 'orig', 'orig')} {ev.quantity})</span> : null}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge tone={ev.status === 'exception_open' ? 'danger' : ev.status === 'adjusted' ? 'warn' : 'ok'}>{ev.status.replace(/_/g, ' ')}</StatusBadge>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          {selectedRef && consumption.find((c) => c.id === selectedRef) && (() => {
            const ev = consumption.find((c) => c.id === selectedRef)!;
            return (
              <div className={`${panelCls} space-y-2 border-emerald-200 bg-emerald-50/20`} data-testid="com-consumption-detail">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className={tinyCls}>{ev.reference} · {ev.sourceEventRef}</p>
                    <h4 className="text-sm font-semibold text-[#101820]">{tx(lang, ev.serviceName)} — {ev.customerName}</h4>
                  </div>
                  <div className="flex gap-2">
                    {canPropose && (
                      <button type="button" className={btnSecondaryCls} onClick={() => setAdjustTargetId(ev.id)}>
                        {tr(lang, 'Record demo adjustment', 'Enregistrer ajustement démo')}
                      </button>
                    )}
                    <button type="button" className={btnSecondaryCls} onClick={() => changeTab('consumption')}>
                      {tr(lang, 'Close', 'Fermer')}
                    </button>
                  </div>
                </div>
                {ev.exceptionNote && (
                  <p className="rounded border border-amber-200 bg-amber-50 p-2 text-xs text-amber-900">{tx(lang, ev.exceptionNote)}</p>
                )}
                {ev.adjustments.length > 0 && (
                  <div className="rounded border border-[#D9E0E3] bg-white p-2.5 text-xs">
                    <p className="font-semibold text-[#101820]">{tr(lang, 'Adjustment history (original preserved)', 'Historique des ajustements (original conservé)')}</p>
                    <ul className="mt-1 space-y-1 text-[#334155]">
                      {ev.adjustments.map((a) => (
                        <li key={a.id}><strong>{a.reference}</strong> ({a.deltaUnits}) · {a.recordedAt} · {a.actor} — {a.reason}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {adjustTargetId === ev.id && (
                  <div key={`adj-${ev.id}-${attempt}`} className="flex flex-wrap items-end gap-2 rounded border border-amber-200 bg-amber-50/40 p-2.5">
                    <label className="text-xs">{tr(lang, 'Delta units', 'Écart unités')}<input className={`${inputCls} ml-1 w-20 tabular-nums`} value={adjustDelta} onChange={(e) => setAdjustDelta(e.target.value)} /></label>
                    <label className="min-w-[180px] flex-1 text-xs">{tr(lang, 'Audit reason', 'Motif d’audit')}<input className={`${inputCls} mt-0.5 w-full`} value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} /></label>
                    <button
                      type="button"
                      className={btnSecondaryCls}
                      onClick={() => {
                        const delta = parseStrictNonZeroInteger(adjustDelta);
                        if (delta === null || !adjustReason.trim()) {
                          setLocalNotice({
                            text: tr(
                              lang,
                              'Enter a valid non-zero whole-number delta (no decimals or extra characters) and an audit reason.',
                              'Saisissez un écart entier non nul valide (sans décimales ni caractères supplémentaires) et un motif.'
                            ),
                            tone: 'warn',
                          });
                          return;
                        }
                        const ok = onCommand({ kind: 'comConsumptionAdjust', eventId: ev.id, deltaUnits: delta, adjustKind: 'correction', reason: adjustReason.trim() });
                        if (ok) {
                          setAdjustReason('');
                          setAdjustTargetId(null);
                          setAttempt((n) => n + 1);
                          setLocalNotice(null);
                        }
                      }}
                    >
                      {tr(lang, 'Save adjustment', 'Enregistrer')}
                    </button>
                  </div>
                )}
              </div>
            );
          })()}

          <button type="button" className={btnSecondaryCls} onClick={() => changeTab('summary')}>
            {tr(lang, 'Return to summary', 'Retour au résumé')}
          </button>
        </div>
      )}

      {/* 6.6 BILLING */}
      {activeTab === 'billing' && (
        <div className="space-y-4" data-testid="com-panel-billing">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#101820]">{tr(lang, 'Billing', 'Facturation')}</h3>
              <p className={tinyCls}>{tr(lang, 'Invoices · Payment instructions · Document history (simulation only — no real tax documents)', 'Factures · Instructions de paiement · Historique (simulation uniquement — aucun document fiscal)')}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <select className={inputCls} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="all">{tr(lang, 'All currencies', 'Toutes devises')}</option>
                <option value="BIF">BIF</option>
                <option value="USD">USD</option>
              </select>
            </div>
          </div>

          {selectedRef && bills.find((b) => b.id === selectedRef) && (
            <BillingDocumentPreview
              doc={bills.find((b) => b.id === selectedRef)!}
              lang={lang}
              onOpenPayment={(pid) => changeTab('payments', pid)}
              onClose={() => changeTab('billing')}
            />
          )}

          <div className="space-y-2">
            {bills
              .filter((b) => statusFilter === 'all' || b.currency === statusFilter)
              .map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  data-testid={`com-bill-row-${doc.id}`}
                  onClick={() => onSelect('billing', doc.id)}
                  className="flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D9E0E3] bg-white p-3.5 text-left transition hover:border-[#006B5E]"
                >
                  <div>
                    <p className="font-medium text-[#101820]">{doc.reference} — {doc.customerName}</p>
                    <p className={tinyCls}>{doc.issuedAt} · {doc.lineItems.length} {tr(lang, 'line items', 'lignes')} · {tr(lang, 'Simulation only', 'Simulation uniquement')}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold tabular-nums text-[#101820]">{formatMinorMoney(doc.totalMinor, doc.currency, lang)}</span>
                    <StatusBadge tone={BILL_STATUS_TONE[doc.status]}>{doc.status.replace(/_/g, ' ')}</StatusBadge>
                  </div>
                </button>
              ))}
          </div>
          <button type="button" className={btnSecondaryCls} onClick={() => changeTab('summary')}>
            {tr(lang, 'Return to summary', 'Retour au résumé')}
          </button>
        </div>
      )}

      {/* 6.7 PAYMENTS */}
      {activeTab === 'payments' && (
        <div className="space-y-4" data-testid="com-panel-payments">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#101820]">{tr(lang, 'Payments', 'Paiements')}</h3>
              <p className={tinyCls}>{tr(lang, 'Payment records · Reconciliation · Receipts (no gateway or real transfers)', 'Enregistrements · Rapprochement · Reçus (aucun prestataire ni transfert réel)')}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btnSecondaryCls} onClick={() => setPaymentsSubtab('records')}>
                {tr(lang, 'Payment records', 'Paiements')} ({payments.length})
              </button>
              <button type="button" className={btnSecondaryCls} onClick={() => setPaymentsSubtab('receipts')}>
                {tr(lang, 'Receipts', 'Reçus')} ({payments.filter((p) => p.receipt).length})
              </button>
              {canPropose && (
                <button
                  type="button"
                  data-testid="com-record-payment-btn"
                  className={btnSecondaryCls}
                  onClick={() => {
                    setLocalNotice(null);
                    setRecordFormOpen((o) => !o);
                  }}
                >
                  {tr(lang, 'Record manual transfer', 'Enregistrer transfert')}
                </button>
              )}
            </div>
          </div>

          {recordFormOpen && (
            <ManualPaymentRecordForm
              state={state}
              actor={actor}
              lang={lang}
              onCommand={(cmd) => {
                const ok = onCommand(cmd);
                if (ok) setLocalNotice(null);
                return ok;
              }}
              onCancel={() => setRecordFormOpen(false)}
              onClearNotice={() => setLocalNotice(null)}
            />
          )}

          {selectedRef && payments.find((p) => p.id === selectedRef) && (
            <PaymentDetailPanel
              key={`${selectedRef}-${attempt}`}
              payment={payments.find((p) => p.id === selectedRef)!}
              lang={lang}
              onConfirm={(paymentId, decision, reason) => {
                setLocalNotice(null);
                const ok = onCommand({ kind: 'comPaymentConfirm', paymentId, decision, reason });
                if (ok) setAttempt((n) => n + 1);
              }}
              onOpenBilling={(bid) => changeTab('billing', bid)}
              onClose={() => {
                setAttempt((n) => n + 1);
                changeTab('payments');
              }}
            />
          )}

          {paymentsSubtab === 'records' ? (
            <div className="space-y-2">
              {payments.map((pay) => (
                <button
                  key={pay.id}
                  type="button"
                  data-testid={`com-payment-row-${pay.id}`}
                  onClick={() => onSelect('payments', pay.id)}
                  className="flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D9E0E3] bg-white p-3.5 text-left transition hover:border-[#006B5E]"
                >
                  <div>
                    <p className="font-medium text-[#101820]">{pay.reference} — {pay.method.replace(/_/g, ' ')}</p>
                    <p className={tinyCls}>{pay.customerName} · {pay.submittedReference} · {pay.paidOn}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold tabular-nums text-[#101820]">{formatMinorMoney(pay.amount.amountMinor, pay.amount.currency, lang)}</span>
                    <StatusBadge tone={PAYMENT_STATUS_TONE[pay.status]}>{pay.status.replace(/_/g, ' ')}</StatusBadge>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {payments.filter((p) => p.receipt).map((p) => (
                <div key={p.receipt!.id} className="rounded-lg border border-[#D9E0E3] bg-white p-3.5 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#101820]">{p.receipt!.reference} — {p.customerName}</span>
                    <span className="font-semibold tabular-nums">{formatMinorMoney(p.receipt!.amount.amountMinor, p.receipt!.amount.currency, lang)}</span>
                  </div>
                  <p className={`mt-1 text-xs ${mutedCls}`}>{tx(lang, p.receipt!.evidenceNote)}</p>
                </div>
              ))}
            </div>
          )}

          <button type="button" className={btnSecondaryCls} onClick={() => changeTab('summary')}>
            {tr(lang, 'Return to summary', 'Retour au résumé')}
          </button>
        </div>
      )}

      {/* 6.8 PAYMENT DESTINATIONS */}
      {activeTab === 'destinations' && (
        <div className="space-y-4" data-testid="com-panel-destinations">
          <div>
            <h3 className="text-base font-semibold text-[#101820]">{tr(lang, 'Payment destinations', 'Destinations de paiement')}</h3>
            <p className={tinyCls}>{tr(lang, 'Country · Currency · Payment method — DEMO destinations only (DO NOT PAY)', 'Pays · Devise · Méthode — Destinations DÉMO uniquement (NE PAS PAYER)')}</p>
          </div>

          {destConfirmId && destinations.find((d) => d.id === destConfirmId) && (
            <DestinationToggleConfirm
              key={`${destConfirmId}-${!destinations.find((d) => d.id === destConfirmId)!.enabled}-${attempt}`}
              destination={destinations.find((d) => d.id === destConfirmId)!}
              lang={lang}
              onConfirm={(destinationId, enabled, reason) => {
                setLocalNotice(null);
                const ok = onCommand({ kind: 'comDestinationToggle', destinationId, enabled, reason });
                if (ok) {
                  setDestConfirmId(null);
                  setAttempt((n) => n + 1);
                }
              }}
              onCancel={() => {
                setDestConfirmId(null);
                setAttempt((n) => n + 1);
              }}
            />
          )}

          <div className="space-y-3">
            {destinations.map((dest) => (
              <div key={dest.id} className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-2" data-testid={`com-dest-${dest.id}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#101820]">{dest.country} · {dest.currency} · {dest.method.replace(/_/g, ' ')}</p>
                    <p className="text-xs font-medium text-amber-800">{dest.demoNotice} — v{dest.currentVersionNumber}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge tone={dest.enabled ? 'ok' : 'neutral'}>{dest.enabled ? tr(lang, 'Enabled', 'Activée') : tr(lang, 'Disabled', 'Désactivée')}</StatusBadge>
                    {canDecide && (
                      <button
                        type="button"
                        className={btnSecondaryCls}
                        onClick={() => {
                          setDestConfirmId(dest.id);
                          setAttempt((n) => n + 1);
                        }}
                      >
                        {dest.enabled ? tr(lang, 'Disable', 'Désactiver') : tr(lang, 'Enable', 'Activer')}
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-sm text-[#334155]">{dest.providerName} · {dest.accountName} · <code>{dest.accountNumber}</code></p>
                <p className={`text-xs ${mutedCls}`}>{lang === 'fr' ? dest.instructionsFr : dest.instructionsEn}</p>
                {dest.history.length > 0 && (
                  <p className={tinyCls}>
                    {tr(lang, 'Historical versions preserved:', 'Versions historiques conservées :')} {dest.history.map((h) => `v${h.versionNumber} (${h.changedAt})`).join(', ')}
                  </p>
                )}
              </div>
            ))}
          </div>
          <button type="button" className={btnSecondaryCls} onClick={() => changeTab('summary')}>
            {tr(lang, 'Return to summary', 'Retour au résumé')}
          </button>
        </div>
      )}
    </div>
  );
}
