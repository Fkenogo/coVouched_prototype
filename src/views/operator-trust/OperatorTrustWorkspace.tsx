// COU-OP-TRUST-001: Trust & Safety workspace (experience prototype).
import { useEffect, useMemo, useRef } from 'react';
import type { DemoState, Language, PersonaId } from '../../domain/types';
import { canOperate, type OperatorCommand } from '../../domain/operator';
import type { CasePriority } from '../../domain/operatorExtended';
import {
  TRUST_STATUSES,
  TRUST_SUMMARY_TAB,
  TRUST_TABS,
  countTrustCards,
  filterTrustRecords,
  getPermittedTrustTabs,
  getPermittedTrustViewTabs,
  projectTrustNeedsAttention,
  projectTrustRecords,
  type TrustRecord,
  type TrustStatusFilter,
  type TrustStatusId,
  type TrustTabId,
  type TrustViewTabId,
} from '../../domain/operatorTrust';
import type { OperatorRoute } from '../../domain/operatorNavigation';
import { L as tr, StatusBadge, inputCls, panelCls, tinyCls, mutedCls } from '../OperatorShared';
import { TrustRecordDetail } from './TrustRecordDetail';

export interface TrustViewFilters {
  status: TrustStatusFilter;
  priority: CasePriority | 'all';
  query: string;
}

export const PRIORITY_LABEL: Record<CasePriority, [string, string]> = {
  high: ['High', 'Élevée'],
  normal: ['Normal', 'Normale'],
  low: ['Low', 'Faible'],
};

export function TrustStatusBadge({ status, lang }: { status: TrustStatusId; lang: Language }) {
  const tone = TRUST_STATUSES[status].closed
    ? status === 'declined' || status === 'unsuccessful'
      ? 'neutral'
      : 'ok'
    : status === 'escalated' || status === 'disputed'
      ? 'danger'
      : 'warn';
  return <StatusBadge tone={tone}>{TRUST_STATUSES[status].label[lang]}</StatusBadge>;
}

const waiting = (record: TrustRecord, lang: Language) =>
  record.waitingDays === null ? '—' : tr(lang, `${record.waitingDays} d`, `${record.waitingDays} j`);

export function OperatorTrustWorkspace({
  state,
  actor,
  lang,
  tab,
  selectedRef,
  filters,
  message,
  onChangeFilters,
  onSelect,
  onNavigate,
  onCommand,
}: {
  state: DemoState;
  actor: PersonaId;
  lang: Language;
  tab?: TrustViewTabId;
  selectedRef?: string;
  filters: TrustViewFilters;
  message: { text: string; tone: 'info' | 'warn' } | null;
  onChangeFilters: (next: TrustViewFilters) => void;
  onSelect: (tab: TrustViewTabId, ref?: string) => void;
  onNavigate: (route: OperatorRoute) => void;
  onCommand: (command: OperatorCommand) => boolean;
}) {
  const records = useMemo(() => projectTrustRecords(state, actor), [state, actor]);
  const permitted = getPermittedTrustTabs(state, actor);
  const viewTabs = getPermittedTrustViewTabs(state, actor);
  const activeTab: TrustViewTabId = tab && viewTabs.includes(tab) ? tab : viewTabs[0];
  const isSummary = activeTab === 'summary';
  const operationalTab: TrustTabId | null = isSummary ? null : activeTab;
  const tabDef = operationalTab ? TRUST_TABS.find((t) => t.id === operationalTab)! : null;
  const cards = countTrustCards(records).filter((card) => permitted.includes(card.tab));
  const attention = projectTrustNeedsAttention(records);
  const tabRecords = operationalTab ? records.filter((r) => r.tabs.includes(operationalTab)) : [];
  const rows = operationalTab ? filterTrustRecords(records, operationalTab, { ...filters, lang }) : [];
  const selected = operationalTab
    ? records.find((r) => r.ref === selectedRef && r.tabs.includes(operationalTab))
    : undefined;
  const statusOptions = [...new Set(tabRecords.map((r) => r.status))];
  const worklistRef = useRef<HTMLElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selected) detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [selected?.ref]);

  const showTab = (next: TrustViewTabId, status: TrustStatusFilter = 'all', scroll = false) => {
    onChangeFilters({ status, priority: 'all', query: '' });
    onSelect(next, undefined);
    if (scroll) requestAnimationFrame(() => worklistRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const open = (record: TrustRecord) => {
    const home: TrustTabId =
      operationalTab && record.tabs.includes(operationalTab) ? operationalTab : record.tabs[0];
    if (home !== activeTab) onChangeFilters({ status: 'all', priority: 'all', query: '' });
    onSelect(home, record.ref);
  };

  // Verification activity by month, from the records listed in this tab.
  const byMonth = [...tabRecords.reduce((m, r) => m.set(r.raisedAt.slice(0, 7), (m.get(r.raisedAt.slice(0, 7)) ?? 0) + 1), new Map<string, number>())]
    .sort(([a], [b]) => a.localeCompare(b));

  const allTabDefs: { id: TrustViewTabId; label: { en: string; fr: string } }[] = [
    TRUST_SUMMARY_TAB,
    ...TRUST_TABS.filter((t) => permitted.includes(t.id)),
  ];

  return (
    <div className="space-y-4" data-testid="operator-trust">
      <section className={panelCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-semibold text-[#101820]">{tr(lang, 'Trust & Safety', 'Confiance et sécurité')}</h2>
          <StatusBadge tone="warn">{tr(lang, 'Experience prototype · synthetic data', 'Prototype d’expérience · données synthétiques')}</StatusBadge>
        </div>
        <p className={`mt-1 ${mutedCls}`}>
          {tr(lang, 'Monitor platform integrity and manage exceptions.', 'Suivez l’intégrité de la plateforme et gérez les exceptions.')}
        </p>
      </section>

      <div
        role="tablist"
        aria-label={tr(lang, 'Trust and safety areas', 'Espaces confiance et sécurité')}
        className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap"
      >
        {allTabDefs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={t.id === activeTab}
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
          className={`rounded border px-3 py-2 text-sm ${message.tone === 'warn' ? 'border-[#F2D3A8] bg-[#FDF4E7] text-[#8A4B00]' : 'border-[#C9DFE8] bg-[#EEF6FA] text-[#176480]'}`}
        >
          {message.text}
        </p>
      )}

      {isSummary ? (
        <div className="space-y-4" data-testid="trust-summary-tab">
          <section className={panelCls}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-semibold text-[#101820]">
                {tr(lang, 'Integrity indicators', 'Indicateurs d’intégrité')}
              </h3>
              <span className={tinyCls}>
                {tr(
                  lang,
                  'Select any indicator to open its operational workspace.',
                  'Sélectionnez un indicateur pour ouvrir son espace opérationnel.'
                )}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 xl:grid-cols-5" data-testid="trust-cards">
              {cards.map((card) => (
                <button
                  key={card.tab}
                  type="button"
                  data-testid={`trust-card-${card.tab}`}
                  onClick={() => showTab(card.tab, card.filter)}
                  className="rounded border border-[#D9E0E3] bg-white p-3 text-left transition-colors hover:border-[#176480] hover:bg-[#F8FBFC]"
                >
                  <span className="block text-xs text-[#52616B] sm:text-sm">{card.label[lang]}</span>
                  <span className="mt-1 flex items-end justify-between">
                    <strong className="text-2xl tabular-nums text-[#176480]">{card.count}</strong>
                    <span aria-hidden="true" className="text-[#52616B]">↗</span>
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className={panelCls} data-testid="trust-needs-attention">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-semibold text-[#101820]">{tr(lang, 'Needs attention', 'À traiter')}</h3>
              <span className={tinyCls}>
                {tr(lang, `${attention.items.length} of ${attention.total} unresolved priority matters`, `${attention.items.length} sur ${attention.total} dossiers prioritaires ouverts`)}
              </span>
            </div>
            {attention.items.length === 0 ? (
              <p className={`mt-2 ${mutedCls}`}>{tr(lang, 'Nothing needs your attention.', 'Rien à traiter.')}</p>
            ) : (
              <ul className="mt-2 divide-y divide-[#EEF1F3]">
                {attention.items.map((record) => (
                  <li key={record.ref}>
                    <button
                      type="button"
                      data-testid={`trust-attention-${record.ref}`}
                      onClick={() => open(record)}
                      className="flex min-h-[44px] w-full flex-wrap items-center gap-x-3 gap-y-1 px-1 py-2 text-left text-sm hover:bg-[#F8FBFC]"
                    >
                      <span className="font-medium text-[#176480]">{record.ref}</span>
                      <span className="min-w-0 flex-1 text-[#101820]">{record.subject[lang]}</span>
                      <span className={tinyCls}>{waiting(record, lang)}</span>
                      <TrustStatusBadge status={record.status} lang={lang} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : (
        <>
          {selected && (
            <div ref={detailRef}>
              <TrustRecordDetail
                key={selected.ref}
                state={state}
                actor={actor}
                lang={lang}
                record={selected}
                records={records}
                canRecord={canOperate(state, actor, 'support.manage')}
                onClose={() => onSelect(activeTab, undefined)}
                onOpenRecord={open}
                onNavigate={onNavigate}
                onCommand={onCommand}
              />
            </div>
          )}

          <section className={panelCls} ref={worklistRef} data-testid="trust-worklist">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-[#101820]">{tabDef!.label[lang]}</h3>
              <button
                type="button"
                data-testid="trust-back-to-summary"
                onClick={() => showTab('summary')}
                className="min-h-[32px] rounded border border-[#D9E0E3] bg-white px-2.5 py-1 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
              >
                {tr(lang, '← Summary', '← Résumé')}
              </button>
            </div>
            {operationalTab === 'verification' && (
              <p className={`mt-1 ${tinyCls}`} data-testid="trust-trend">
                {tr(lang, 'Operators oversee activity and do not verify records. Requests by month: ', 'Les opérateurs supervisent sans vérifier les dossiers. Demandes par mois : ')}
                {byMonth.map(([month, n]) => `${month} (${n})`).join(' · ')}
              </p>
            )}
            {operationalTab === 'credentials' && (
              <p className={`mt-1 ${tinyCls}`}>
                {tr(lang, 'Only the issuing institution can issue, change or withdraw a credential.', 'Seul l’établissement émetteur peut délivrer, modifier ou retirer un titre.')}
              </p>
            )}
            <div className="mt-2 flex flex-wrap gap-2">
              <input
                type="search"
                value={filters.query}
                onChange={(e) => onChangeFilters({ ...filters, query: e.target.value })}
                placeholder={tr(lang, 'Search by reference, subject or status', 'Rechercher par référence, objet ou statut')}
                aria-label={tr(lang, 'Search this worklist', 'Rechercher dans cette liste')}
                className={`${inputCls} min-w-0 flex-1 basis-56`}
              />
              <select
                value={filters.status}
                onChange={(e) => onChangeFilters({ ...filters, status: e.target.value as TrustStatusFilter })}
                aria-label={tr(lang, 'Filter by status', 'Filtrer par statut')}
                className={inputCls}
              >
                <option value="all">{tr(lang, 'All statuses', 'Tous les statuts')}</option>
                <option value="unresolved">{tr(lang, 'Unresolved', 'Non résolus')}</option>
                {[...new Set([...statusOptions, ...(filters.status === 'all' || filters.status === 'unresolved' ? [] : [filters.status])])].map((s) => (
                  <option key={s} value={s}>{TRUST_STATUSES[s].label[lang]}</option>
                ))}
              </select>
              <select
                value={filters.priority}
                onChange={(e) => onChangeFilters({ ...filters, priority: e.target.value as TrustViewFilters['priority'] })}
                aria-label={tr(lang, 'Filter by priority', 'Filtrer par priorité')}
                className={inputCls}
              >
                <option value="all">{tr(lang, 'All priorities', 'Toutes les priorités')}</option>
                {(['high', 'normal', 'low'] as const).map((p) => (
                  <option key={p} value={p}>{tr(lang, ...PRIORITY_LABEL[p])}</option>
                ))}
              </select>
            </div>
            <p className={`mt-2 ${tinyCls}`} data-testid="trust-result-count">
              {tr(lang, `${rows.length} of ${tabRecords.length} records`, `${rows.length} sur ${tabRecords.length} dossiers`)}
            </p>
            {rows.length === 0 ? (
              <p className={`py-3 ${mutedCls}`}>{tr(lang, 'No records match these filters.', 'Aucun dossier ne correspond à ces filtres.')}</p>
            ) : (
              <ul className="mt-1 divide-y divide-[#EEF1F3]">
                {rows.map((record) => (
                  <li key={record.ref}>
                    <button
                      type="button"
                      data-testid={`trust-row-${record.ref}`}
                      aria-current={selected?.ref === record.ref ? 'true' : undefined}
                      onClick={() => open(record)}
                      className={`grid min-h-[48px] w-full gap-1 px-1 py-2 text-left text-sm hover:bg-[#F8FBFC] sm:grid-cols-[minmax(7rem,11rem)_1fr_4rem_10rem] sm:items-center sm:gap-3 ${selected?.ref === record.ref ? 'bg-[#EEF6FA]' : ''}`}
                    >
                      <span className="break-all font-medium text-[#176480]">{record.ref}</span>
                      <span className="min-w-0 text-[#101820]">
                        {record.subject[lang]}
                        <span className={`block ${tinyCls}`}>
                          {record.category[lang]}
                          {record.priority === 'high' ? ` · ${tr(lang, 'High priority', 'Priorité élevée')}` : ''}
                        </span>
                      </span>
                      <span className={tinyCls}>{waiting(record, lang)}</span>
                      <span><TrustStatusBadge status={record.status} lang={lang} /></span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
