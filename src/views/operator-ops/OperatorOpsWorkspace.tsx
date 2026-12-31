// COU-OP-OPS-001: Seven-tab Operations workspace (experience prototype).
// Matches the accepted six-tab Trust & Safety design reference: Summary-first landing,
// clickable indicators, bounded Needs Attention worklist (never repeated in other tabs),
// compact searchable tables, contextual record details, and honest synthetic labels.
import { useMemo, useState } from 'react';
import type { DemoState, Language, PersonaId } from '../../domain/types';
import { canOperate, type OperatorCommand } from '../../domain/operator';
import type { OperatorRoute } from '../../domain/operatorNavigation';
import {
  OPS_SUMMARY_TAB,
  OPS_TABS,
  getOpsServiceOptions,
  getPermittedOpsTabs,
  getPermittedOpsViewTabs,
  projectOpsDeliveryExceptions,
  projectOpsIncidents,
  projectOpsNeedsAttention,
  projectOpsNotices,
  projectOpsOnboardingBlockers,
  projectOpsServiceHealth,
  projectOpsSummaryCards,
  type OpsTabId,
  type OpsViewTabId,
} from '../../domain/operatorOps';
import { OperatorSupportPanel } from '../OperatorServicePanels';
import { L as tr, StatusBadge, inputCls, mutedCls, panelCls, tinyCls } from '../OperatorShared';
import {
  DeliveryDetailPanel,
  IncidentDetailPanel,
  NewNoticeDraftForm,
  NoticeDetailPanel,
  OnboardingDetailPanel,
} from './OpsDetailPanels';

const SERVICE_STATUS_LABEL = {
  operational: ['Operational', 'Opérationnel'],
  degraded: ['Degraded', 'Dégradé'],
  unavailable: ['Unavailable', 'Indisponible'],
  unknown: ['Unknown', 'Inconnu'],
} as const;

const DELIVERY_STATUS_LABEL = {
  failed: ['Failed', 'Échec'],
  delayed: ['Delayed', 'Retardé'],
  incomplete: ['Incomplete', 'Incomplet'],
  investigating: ['Investigating', 'En cours d’enquête'],
  resolved: ['Resolved', 'Résolu'],
} as const;

const ONBOARDING_STATUS_LABEL = {
  blocked: ['Blocked', 'Bloqué'],
  pending: ['Pending', 'En attente'],
  in_progress: ['In progress', 'En cours'],
  resolved: ['Resolved', 'Résolu'],
} as const;

const NOTICE_STATUS_LABEL = {
  draft: ['Draft', 'Brouillon'],
  scheduled: ['Scheduled', 'Planifié'],
  published: ['Published', 'Publié'],
  withdrawn: ['Withdrawn', 'Retiré'],
} as const;

const ATTENTION_STATUS_LABEL: Record<string, [string, string]> = {
  open: ['Open', 'Ouvert'],
  investigating: ['Investigating', 'En cours d’enquête'],
  escalated: ['Escalated', 'Escaladé'],
  resolved: ['Resolved', 'Résolu'],
  failed: ['Failed', 'Échec'],
  delayed: ['Delayed', 'Retardé'],
  incomplete: ['Incomplete', 'Incomplet'],
  blocked: ['Blocked', 'Bloqué'],
  pending: ['Pending', 'En attente'],
  in_progress: ['In progress', 'En cours'],
};

const waitingLabel = (days: number | null, lang: Language) =>
  days === null ? '—' : tr(lang, `${days} d`, `${days} j`);

export function OperatorOpsWorkspace({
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
  tab?: OpsViewTabId;
  selectedRef?: string;
  message: { text: string; tone: 'info' | 'warn' } | null;
  onSelect: (tab: OpsViewTabId, ref?: string) => void;
  onNavigate: (route: OperatorRoute) => void;
  onCommand: (command: OperatorCommand) => boolean;
}) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const permitted = useMemo(() => getPermittedOpsTabs(state, actor), [state, actor]);
  const viewTabs = useMemo(() => getPermittedOpsViewTabs(state, actor), [state, actor]);
  const activeTab: OpsViewTabId = tab && viewTabs.includes(tab) ? tab : viewTabs[0];
  const isSummary = activeTab === 'summary';

  const serviceOptions = useMemo(() => getOpsServiceOptions(), []);
  const services = useMemo(() => projectOpsServiceHealth(state, actor), [state, actor]);
  const delivery = useMemo(() => projectOpsDeliveryExceptions(state, actor), [state, actor]);
  const onboarding = useMemo(() => projectOpsOnboardingBlockers(state, actor), [state, actor]);
  const incidents = useMemo(() => projectOpsIncidents(state, actor), [state, actor]);
  const notices = useMemo(() => projectOpsNotices(state, actor), [state, actor]);
  const cards = useMemo(() => projectOpsSummaryCards(state, actor), [state, actor]);
  const attention = useMemo(() => projectOpsNeedsAttention(state, actor), [state, actor]);

  const allTabDefs: { id: OpsViewTabId; label: { en: string; fr: string } }[] = [
    OPS_SUMMARY_TAB,
    ...OPS_TABS.filter((t) => permitted.includes(t.id)),
  ];

  const showTab = (next: OpsViewTabId, filter = 'all', ref?: string) => {
    setQuery('');
    setStatusFilter(filter);
    onSelect(next, ref);
  };

  const q = query.trim().toLowerCase();
  const filteredDelivery = delivery.filter((d) => {
    if (statusFilter === 'unresolved' && d.status === 'resolved') return false;
    if (statusFilter !== 'all' && statusFilter !== 'unresolved' && d.status !== statusFilter) return false;
    if (!q) return true;
    return [d.ref, d.subject.en, d.subject.fr, d.category.en, d.category.fr, d.orgName ?? '']
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const filteredOnboarding = onboarding.filter((o) => {
    if (statusFilter === 'unresolved' && o.status === 'resolved') return false;
    if (statusFilter !== 'all' && statusFilter !== 'unresolved' && o.status !== statusFilter) return false;
    if (!q) return true;
    return [o.ref, o.subject.en, o.subject.fr, o.segment, o.orgName ?? '', o.personLabel ?? '']
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const filteredIncidents = incidents.filter((i) => {
    if (statusFilter === 'active' && i.status === 'resolved') return false;
    if (statusFilter !== 'all' && statusFilter !== 'active' && i.status !== statusFilter) return false;
    if (!q) return true;
    return [i.id, i.titleEn, i.titleFr, i.service].join(' ').toLowerCase().includes(q);
  });

  const filteredNotices = notices.filter((n) => {
    if (statusFilter === 'active' && n.status !== 'published' && n.status !== 'scheduled') return false;
    if (statusFilter !== 'all' && statusFilter !== 'active' && n.status !== statusFilter) return false;
    if (!q) return true;
    return [n.ref, n.title.en, n.title.fr, n.type, n.audience.en, n.audience.fr].join(' ').toLowerCase().includes(q);
  });

  const selectedDelivery = activeTab === 'delivery' ? delivery.find((d) => d.ref === selectedRef) : undefined;
  const selectedOnboarding = activeTab === 'onboarding' ? onboarding.find((o) => o.ref === selectedRef) : undefined;
  const selectedIncident = activeTab === 'incidents' ? incidents.find((i) => i.id === selectedRef) : undefined;
  const selectedNotice = activeTab === 'notices' ? notices.find((n) => n.ref === selectedRef) : undefined;

  const backToSummary = (
    <button
      type="button"
      data-testid="ops-back-to-summary"
      onClick={() => showTab('summary')}
      className="min-h-[32px] rounded-full border border-[#D9E0E3] bg-white px-3 py-1 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
    >
      {tr(lang, '← Summary', '← Résumé')}
    </button>
  );

  return (
    <div className="space-y-4" data-testid="operator-ops">
      <section className={panelCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold text-[#101820]">{tr(lang, 'Operations', 'Opérations')}</h2>
          <StatusBadge tone="warn">
            {tr(lang, 'Experience prototype · synthetic data', 'Prototype d’expérience · données synthétiques')}
          </StatusBadge>
        </div>
        <p className={`mt-1 ${mutedCls}`}>
          {tr(lang, 'Daily platform management and customer service delivery', 'Gestion quotidienne de la plateforme et exécution des services')}
        </p>
      </section>

      <div
        role="tablist"
        aria-label={tr(lang, 'Operations workspace tabs', 'Onglets de l’espace Opérations')}
        className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap"
      >
        {allTabDefs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={t.id === activeTab}
            data-testid={`ops-tab-${t.id}`}
            onClick={() => showTab(t.id)}
            className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-medium ${
              t.id === activeTab ? 'border-[#101820] bg-[#101820] text-white' : 'border-[#D9E0E3] bg-white text-[#52616B]'
            }`}
          >
            {t.label[lang]}
          </button>
        ))}
      </div>

      {message && (
        <p
          role="status"
          aria-live="polite"
          className={`rounded border px-3 py-2 text-sm ${
            message.tone === 'warn'
              ? 'border-[#F2D3A8] bg-[#FDF4E7] text-[#8A4B00]'
              : 'border-[#C9DFE8] bg-[#EEF6FA] text-[#176480]'
          }`}
        >
          {message.text}
        </p>
      )}

      {isSummary && (
        <div className="space-y-4" data-testid="ops-summary-tab">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3" data-testid="ops-cards">
            {cards.map((card) => (
              <button
                key={card.id}
                type="button"
                data-testid={`ops-card-${card.id}`}
                onClick={() => showTab(card.id, card.filter ?? 'all')}
                className="rounded border border-[#D9E0E3] bg-white p-4 text-left transition-colors hover:border-[#176480] hover:bg-[#F8FBFC]"
              >
                <span className="block text-xs font-medium text-[#52616B] sm:text-sm">
                  {card.label[lang]}
                </span>
                <strong className="mt-1 block text-2xl tabular-nums text-[#176480]">
                  {card.value}
                </strong>
                <span className="mt-1 flex items-end justify-between text-xs text-[#52616B]">
                  <span>{card.sublabel[lang]}</span>
                  <span aria-hidden="true">↗</span>
                </span>
              </button>
            ))}
          </div>

          <section className={panelCls} data-testid="ops-needs-attention">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-semibold text-[#101820]">{tr(lang, 'Needs Attention', 'À traiter')}</h3>
              <span className={tinyCls}>
                {tr(
                  lang,
                  `${attention.items.length} of ${attention.total} actionable operational matters`,
                  `${attention.items.length} sur ${attention.total} points opérationnels à traiter`
                )}
              </span>
            </div>
            {attention.items.length === 0 ? (
              <p className={`mt-2 ${mutedCls}`}>{tr(lang, 'Nothing needs your attention.', 'Rien à traiter.')}</p>
            ) : (
              <ul className="mt-2 divide-y divide-[#EEF1F3]">
                {attention.items.map((item) => (
                  <li key={item.ref}>
                    <button
                      type="button"
                      data-testid={`ops-attention-${item.ref}`}
                      onClick={() => showTab(item.tab, 'all', item.ref)}
                      className="flex min-h-[48px] w-full flex-wrap items-center gap-x-3 gap-y-1 px-1 py-2 text-left text-sm hover:bg-[#F8FBFC]"
                    >
                      <span className="font-medium text-[#176480]">{item.ref}</span>
                      <span className="min-w-0 flex-1 text-[#101820]">{item.subject[lang]}</span>
                      <span className={tinyCls}>{waitingLabel(item.waitingDays, lang)}</span>
                      <StatusBadge tone={item.statusTone}>
                        {ATTENTION_STATUS_LABEL[item.status]
                          ? tr(lang, ATTENTION_STATUS_LABEL[item.status][0], ATTENTION_STATUS_LABEL[item.status][1])
                          : item.status}
                      </StatusBadge>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {activeTab === 'health' && (
        <section className={panelCls} data-testid="ops-health-tab">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-[#101820]">{tr(lang, 'Service health', 'État des services')}</h3>
            {backToSummary}
          </div>
          <p className={`mt-1 ${tinyCls}`}>
            {tr(
              lang,
              'Simulated service status overview only. No live uptime, latency or production monitoring telemetry is connected.',
              'Aperçu simulé de l’état des services uniquement. Aucune télémétrie réelle de disponibilité ou de latence n’est connectée.'
            )}
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E6ECEF] text-xs text-[#52616B]">
                  <th className="py-2 pr-3 font-medium">{tr(lang, 'Record / service', 'Service')}</th>
                  <th className="py-2 pr-3 font-medium">{tr(lang, 'Status', 'Statut')}</th>
                  <th className="py-2 pr-3 font-medium">{tr(lang, 'Last observed', 'Dernière observation')}</th>
                  <th className="py-2 font-medium">{tr(lang, 'Related', 'Lié')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F3]">
                {services.map((svc) => (
                  <tr key={svc.id} data-testid={`ops-service-${svc.id}`}>
                    <td className="py-2.5 pr-3">
                      <span className="font-medium text-[#101820]">{svc.name[lang]}</span>
                      <span className={`block ${tinyCls}`}>{svc.description[lang]}</span>
                    </td>
                    <td className="py-2.5 pr-3">
                      <StatusBadge
                        tone={
                          svc.status === 'operational'
                            ? 'ok'
                            : svc.status === 'unavailable'
                              ? 'danger'
                              : svc.status === 'degraded'
                                ? 'warn'
                                : 'neutral'
                        }
                      >
                        {tr(lang, SERVICE_STATUS_LABEL[svc.status][0], SERVICE_STATUS_LABEL[svc.status][1])}
                      </StatusBadge>
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-[#52616B]">
                      {svc.lastObserved ?? tr(lang, 'Unavailable', 'Indisponible')}
                    </td>
                    <td className="py-2.5 text-xs">
                      <div className="flex flex-wrap gap-1.5">
                        {svc.relatedIncidentIds.map((id) => (
                          <button
                            key={id}
                            type="button"
                            className="rounded border border-[#C9DFE8] bg-[#EEF6FA] px-2 py-0.5 font-medium text-[#176480] hover:bg-[#E1F0F6]"
                            onClick={() => showTab('incidents', 'all', id)}
                          >
                            {id}
                          </button>
                        ))}
                        {canOperate(state, actor, 'configuration.view') && svc.relatedNoticeRefs.map((ref) => (
                          <button
                            key={ref}
                            type="button"
                            className="rounded border border-[#D9E0E3] bg-white px-2 py-0.5 font-medium text-[#52616B] hover:bg-[#F8FBFC]"
                            onClick={() => showTab('notices', 'all', ref)}
                          >
                            {ref}
                          </button>
                        ))}
                        {svc.relatedIncidentIds.length === 0 && (!canOperate(state, actor, 'configuration.view') || svc.relatedNoticeRefs.length === 0) && (
                          <span className="text-[#52616B]">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={`mt-3 ${tinyCls}`}>
            {tr(lang, 'Illustrative synthetic data — not live production monitoring.', 'Données synthétiques illustratives — pas de surveillance réelle.')}
          </p>
        </section>
      )}

      {activeTab === 'delivery' && (
        <div className="space-y-4" data-testid="ops-delivery-tab">
          {selectedDelivery && (
            <DeliveryDetailPanel
              key={selectedDelivery.ref}
              item={selectedDelivery}
              state={state}
              actor={actor}
              lang={lang}
              onClose={() => onSelect('delivery', undefined)}
              onNavigate={onNavigate}
              onOpenOpsRef={(targetTab, ref) => showTab(targetTab, 'all', ref)}
              onCommand={onCommand}
            />
          )}
          <section className={panelCls}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-[#101820]">{tr(lang, 'Service delivery', 'Exécution des services')}</h3>
              {backToSummary}
            </div>
            <p className={`mt-1 ${tinyCls}`}>
              {tr(
                lang,
                'Exception-focused oversight only. Normal opportunities, applications and evaluations stay in customer workspaces and Directory.',
                'Suivi centré sur les exceptions uniquement. Les offres et évaluations normales restent dans les espaces clients et l’Annuaire.'
              )}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tr(lang, 'Search reference, subject or organisation', 'Rechercher référence, objet ou organisation')}
                aria-label={tr(lang, 'Search delivery exceptions', 'Rechercher des exceptions de livraison')}
                className={`${inputCls} min-w-0 flex-1 basis-56`}
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label={tr(lang, 'Filter delivery status', 'Filtrer par statut')}
                className={inputCls}
              >
                <option value="all">{tr(lang, 'All statuses', 'Tous les statuts')}</option>
                <option value="unresolved">{tr(lang, 'Unresolved', 'Non résolus')}</option>
                {(['failed', 'delayed', 'incomplete', 'investigating', 'resolved'] as const).map((s) => (
                  <option key={s} value={s}>{tr(lang, DELIVERY_STATUS_LABEL[s][0], DELIVERY_STATUS_LABEL[s][1])}</option>
                ))}
              </select>
            </div>
            <ul className="mt-2 divide-y divide-[#EEF1F3]">
              {filteredDelivery.length === 0 ? (
                <li className={`py-3 ${mutedCls}`}>{tr(lang, 'No delivery exceptions match.', 'Aucune exception ne correspond.')}</li>
              ) : (
                filteredDelivery.map((item) => (
                  <li key={item.ref}>
                    <button
                      type="button"
                      data-testid={`ops-delivery-row-${item.ref}`}
                      onClick={() => onSelect('delivery', item.ref)}
                      className={`flex min-h-[48px] w-full flex-wrap items-center justify-between gap-2 px-1 py-2.5 text-left text-sm hover:bg-[#F8FBFC] ${
                        selectedDelivery?.ref === item.ref ? 'bg-[#EEF6FA]' : ''
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="font-medium text-[#101820]">{item.ref} · {item.subject[lang]}</span>
                        <span className={`block ${tinyCls}`}>
                          {item.category[lang]}{item.orgName ? ` · ${item.orgName}` : ''}
                        </span>
                      </span>
                      <span className={tinyCls}>{waitingLabel(item.waitingDays, lang)}</span>
                      <StatusBadge tone={item.status === 'resolved' ? 'ok' : item.status === 'failed' ? 'danger' : 'warn'}>
                        {tr(lang, DELIVERY_STATUS_LABEL[item.status][0], DELIVERY_STATUS_LABEL[item.status][1])}
                      </StatusBadge>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </section>
        </div>
      )}

      {activeTab === 'support' && (
        <div className="space-y-4" data-testid="ops-support-tab">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#D9E0E3] bg-white px-4 py-3">
            <div>
              <h3 className="font-semibold text-[#101820]">{tr(lang, 'Customer support', 'Assistance client')}</h3>
              <p className={tinyCls}>
                {tr(
                  lang,
                  'Canonical support cases shared with Individuals and Trust & Safety. No duplicate case records.',
                  'Dossiers d’assistance canoniques partagés avec Personnes et Confiance et sécurité. Aucun doublon.'
                )}
              </p>
            </div>
            {backToSummary}
          </div>
          <OperatorSupportPanel
            key={`${selectedRef ?? 'ops-support-default'}-${statusFilter}`}
            state={state}
            lang={lang}
            actor={actor}
            execute={onCommand}
            initialCaseId={selectedRef}
            initialStatusFilter={statusFilter === 'unresolved' ? 'unresolved' : 'all'}
          />
        </div>
      )}

      {activeTab === 'onboarding' && (
        <div className="space-y-4" data-testid="ops-onboarding-tab">
          {selectedOnboarding && (
            <OnboardingDetailPanel
              key={selectedOnboarding.ref}
              item={selectedOnboarding}
              state={state}
              actor={actor}
              lang={lang}
              onClose={() => onSelect('onboarding', undefined)}
              onNavigate={onNavigate}
              onOpenOpsRef={(targetTab, ref) => showTab(targetTab, 'all', ref)}
              onCommand={onCommand}
            />
          )}
          <section className={panelCls}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-[#101820]">{tr(lang, 'Onboarding', 'Intégration')}</h3>
              {backToSummary}
            </div>
            <p className={`mt-1 ${tinyCls}`}>
              {tr(
                lang,
                'Activation blockers and explicit assistance requests only. Inactive individuals are not automatically flagged.',
                'Blocages d’activation et demandes d’aide explicites uniquement. Les personnes inactives ne sont pas signalées automatiquement.'
              )}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tr(lang, 'Search reference, segment or customer', 'Rechercher référence, segment ou client')}
                aria-label={tr(lang, 'Search onboarding blockers', 'Rechercher des blocages d’intégration')}
                className={`${inputCls} min-w-0 flex-1 basis-56`}
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label={tr(lang, 'Filter onboarding status', 'Filtrer par statut')}
                className={inputCls}
              >
                <option value="all">{tr(lang, 'All statuses', 'Tous les statuts')}</option>
                <option value="unresolved">{tr(lang, 'Unresolved', 'Non résolus')}</option>
                {(['blocked', 'pending', 'in_progress', 'resolved'] as const).map((s) => (
                  <option key={s} value={s}>{tr(lang, ONBOARDING_STATUS_LABEL[s][0], ONBOARDING_STATUS_LABEL[s][1])}</option>
                ))}
              </select>
            </div>
            <ul className="mt-2 divide-y divide-[#EEF1F3]">
              {filteredOnboarding.length === 0 ? (
                <li className={`py-3 ${mutedCls}`}>{tr(lang, 'No onboarding blockers match.', 'Aucun blocage ne correspond.')}</li>
              ) : (
                filteredOnboarding.map((item) => (
                  <li key={item.ref}>
                    <button
                      type="button"
                      data-testid={`ops-onboarding-row-${item.ref}`}
                      onClick={() => onSelect('onboarding', item.ref)}
                      className={`flex min-h-[48px] w-full flex-wrap items-center justify-between gap-2 px-1 py-2.5 text-left text-sm hover:bg-[#F8FBFC] ${
                        selectedOnboarding?.ref === item.ref ? 'bg-[#EEF6FA]' : ''
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="font-medium text-[#101820]">{item.ref} · {item.subject[lang]}</span>
                        <span className={`block ${tinyCls}`}>
                          {item.segment}{item.orgName ? ` · ${item.orgName}` : ''}{item.personLabel ? ` · ${item.personLabel}` : ''}
                        </span>
                      </span>
                      <span className={tinyCls}>{waitingLabel(item.waitingDays, lang)}</span>
                      <StatusBadge tone={item.status === 'resolved' ? 'ok' : item.status === 'blocked' ? 'danger' : 'warn'}>
                        {tr(lang, ONBOARDING_STATUS_LABEL[item.status][0], ONBOARDING_STATUS_LABEL[item.status][1])}
                      </StatusBadge>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </section>
        </div>
      )}

      {activeTab === 'incidents' && (
        <div className="space-y-4" data-testid="ops-incidents-tab">
          {selectedIncident && (
            <IncidentDetailPanel
              key={selectedIncident.id}
              item={selectedIncident}
              services={serviceOptions}
              state={state}
              actor={actor}
              lang={lang}
              onClose={() => onSelect('incidents', undefined)}
              onOpenOpsRef={(targetTab, ref) => showTab(targetTab, 'all', ref)}
              onCommand={onCommand}
            />
          )}
          <section className={panelCls}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-[#101820]">{tr(lang, 'Incidents', 'Incidents')}</h3>
              {backToSummary}
            </div>
            <p className={`mt-1 ${tinyCls}`}>
              {tr(
                lang,
                'Canonical simulated incident register. No production alerting or incident automation is connected.',
                'Registre canonique d’incidents simulés. Aucune alerte ni automatisation réelle n’est connectée.'
              )}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tr(lang, 'Search incident reference or title', 'Rechercher référence ou titre')}
                aria-label={tr(lang, 'Search incidents', 'Rechercher des incidents')}
                className={`${inputCls} min-w-0 flex-1 basis-56`}
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label={tr(lang, 'Filter incident status', 'Filtrer par statut')}
                className={inputCls}
              >
                <option value="all">{tr(lang, 'All statuses', 'Tous les statuts')}</option>
                <option value="active">{tr(lang, 'Active only', 'Actifs uniquement')}</option>
                <option value="open">{tr(lang, 'Open', 'Ouvert')}</option>
                <option value="investigating">{tr(lang, 'Investigating', 'En cours d’enquête')}</option>
                <option value="resolved">{tr(lang, 'Resolved', 'Résolu')}</option>
              </select>
            </div>
            <ul className="mt-2 divide-y divide-[#EEF1F3]">
              {filteredIncidents.length === 0 ? (
                <li className={`py-3 ${mutedCls}`}>{tr(lang, 'No incidents match.', 'Aucun incident ne correspond.')}</li>
              ) : (
                filteredIncidents.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      data-testid={`ops-incident-row-${item.id}`}
                      onClick={() => onSelect('incidents', item.id)}
                      className={`flex min-h-[48px] w-full flex-wrap items-center justify-between gap-2 px-1 py-2.5 text-left text-sm hover:bg-[#F8FBFC] ${
                        selectedIncident?.id === item.id ? 'bg-[#EEF6FA]' : ''
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="font-medium text-[#101820]">{item.id} · {lang === 'fr' ? item.titleFr : item.titleEn}</span>
                        <span className={`block ${tinyCls}`}>
                          {item.service} · {tr(lang, 'Opened', 'Ouvert')} {item.openedAt ?? '—'}
                        </span>
                      </span>
                      <StatusBadge tone={item.status === 'resolved' ? 'ok' : item.status === 'open' ? 'danger' : 'warn'}>
                        {item.status === 'resolved'
                          ? tr(lang, 'Resolved', 'Résolu')
                          : item.status === 'investigating'
                            ? tr(lang, 'Investigating', 'En cours d’enquête')
                            : tr(lang, 'Open', 'Ouvert')}
                      </StatusBadge>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </section>
        </div>
      )}

      {activeTab === 'notices' && (
        <div className="space-y-4" data-testid="ops-notices-tab">
          {selectedNotice && (
            <NoticeDetailPanel
              key={selectedNotice.ref}
              item={selectedNotice}
              services={serviceOptions}
              state={state}
              actor={actor}
              lang={lang}
              onClose={() => onSelect('notices', undefined)}
              onOpenOpsRef={(targetTab, ref) => showTab(targetTab, 'all', ref)}
              onCommand={onCommand}
            />
          )}
          <section className={panelCls}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-[#101820]">{tr(lang, 'Service notices', 'Avis de service')}</h3>
              {backToSummary}
            </div>
            <p className={`mt-1 ${tinyCls}`}>
              {tr(
                lang,
                'Simulated operational communications. No real emails, SMS or push notifications are sent by this prototype. Simulated notice states stay separate from the Configuration maintenance banner.',
                'Communications opérationnelles simulées. Aucun e-mail, SMS ni notification push réel n’est envoyé. Les états d’avis simulés restent indépendants de la bannière de maintenance.'
              )}
            </p>
            {canOperate(state, actor, 'configuration.manage') && (
              <div className="mt-2">
                <NewNoticeDraftForm
                  services={serviceOptions}
                  incidents={incidents}
                  lang={lang}
                  onCommand={onCommand}
                />
              </div>
            )}
            <div className="mt-2 flex flex-wrap gap-2">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={tr(lang, 'Search notice reference, title or audience', 'Rechercher référence, titre ou public')}
                aria-label={tr(lang, 'Search service notices', 'Rechercher des avis de service')}
                className={`${inputCls} min-w-0 flex-1 basis-56`}
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label={tr(lang, 'Filter notice status', 'Filtrer par statut')}
                className={inputCls}
              >
                <option value="all">{tr(lang, 'All statuses', 'Tous les statuts')}</option>
                <option value="active">{tr(lang, 'Active (published / scheduled)', 'Actifs (publiés / planifiés)')}</option>
                {(['draft', 'scheduled', 'published', 'withdrawn'] as const).map((s) => (
                  <option key={s} value={s}>{tr(lang, NOTICE_STATUS_LABEL[s][0], NOTICE_STATUS_LABEL[s][1])}</option>
                ))}
              </select>
            </div>
            <ul className="mt-2 divide-y divide-[#EEF1F3]">
              {filteredNotices.length === 0 ? (
                <li className={`py-3 ${mutedCls}`}>{tr(lang, 'No service notices match.', 'Aucun avis ne correspond.')}</li>
              ) : (
                filteredNotices.map((item) => (
                  <li key={item.ref}>
                    <button
                      type="button"
                      data-testid={`ops-notice-row-${item.ref}`}
                      onClick={() => onSelect('notices', item.ref)}
                      className={`flex min-h-[48px] w-full flex-wrap items-center justify-between gap-2 px-1 py-2.5 text-left text-sm hover:bg-[#F8FBFC] ${
                        selectedNotice?.ref === item.ref ? 'bg-[#EEF6FA]' : ''
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="font-medium text-[#101820]">{item.title[lang]}</span>
                        <span className={`block ${tinyCls}`}>
                          {item.ref} · {item.type} · {item.audience[lang]}
                        </span>
                      </span>
                      <StatusBadge tone={item.status === 'published' ? 'warn' : item.status === 'scheduled' ? 'neutral' : item.status === 'withdrawn' ? 'neutral' : 'ok'}>
                        {tr(lang, NOTICE_STATUS_LABEL[item.status][0], NOTICE_STATUS_LABEL[item.status][1])}
                      </StatusBadge>
                    </button>
                  </li>
                ))
              )}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
