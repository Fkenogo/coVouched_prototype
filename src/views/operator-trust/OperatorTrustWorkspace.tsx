// COU-OP-TRUST-001: Trust & Safety workspace (experience prototype).
import { useEffect, useMemo, useRef } from 'react';
import type { DemoState, Language, PersonaId } from '../../domain/types';
import { canOperate, type OperatorCommand } from '../../domain/operator';
import type { CasePriority } from '../../domain/operatorExtended';
import {
  TRUST_STATUSES,
  TRUST_TABS,
  countTrustCards,
  filterTrustRecords,
  getPermittedTrustTabs,
  projectTrustNeedsAttention,
  projectTrustRecords,
  type TrustRecord,
  type TrustStatusFilter,
  type TrustStatusId,
  type TrustTabId,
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
  tab?: TrustTabId;
  selectedRef?: string;
  filters: TrustViewFilters;
  message: { text: string; tone: 'info' | 'warn' } | null;
  onChangeFilters: (next: TrustViewFilters) => void;
  onSelect: (tab: TrustTabId, ref?: string) => void;
  onNavigate: (route: OperatorRoute) => void;
  onCommand: (command: OperatorCommand) => boolean;
}) {
  const records = useMemo(() => projectTrustRecords(state, actor), [state, actor]);
  const permitted = getPermittedTrustTabs(state, actor);
  const activeTab: TrustTabId = tab && permitted.includes(tab) ? tab : permitted[0];
  const tabDef = TRUST_TABS.find((t) => t.id === activeTab)!;
  const cards = countTrustCards(records).filter((card) => permitted.includes(card.tab));
  const attention = projectTrustNeedsAttention(records);
  const tabRecords = records.filter((r) => r.tabs.includes(activeTab));
  const rows = filterTrustRecords(records, activeTab, { ...filters, lang });
  const selected = records.find((r) => r.ref === selectedRef && r.tabs.includes(activeTab));
  const statusOptions = [...new Set(tabRecords.map((r) => r.status))];
  const worklistRef = useRef<HTMLElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (selected) detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [selected?.ref]);

  const showTab = (next: TrustTabId, status: TrustStatusFilter = 'all', scroll = false) => {
    onChangeFilters({ status, priority: 'all', query: '' });
    onSelect(next, undefined);
    if (scroll) requestAnimationFrame(() => worklistRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const open = (record: TrustRecord) => {
    const home = record.tabs.includes(activeTab) ? activeTab : record.tabs[0];
    if (home !== activeTab) onChangeFilters({ status: 'all', priority: 'all', query: '' });
    onSelect(home, record.ref);
  };

  // Verification activity by month, from the records listed in this tab.
  const byMonth = [...tabRecords.reduce((m, r) => m.set(r.raisedAt.slice(0, 7), (m.get(r.raisedAt.slice(0, 7)) ?? 0) + 1), new Map<string, number>())]
    .sort(([a], [b]) => a.localeCompare(b));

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
        <div className="mt-3 grid grid-cols-2 gap-2 xl:grid-cols-5" data-testid="trust-cards">
          {cards.map((card) => {
            const active = card.tab === activeTab && filters.status === card.filter;
            return (
              <button
                key={card.tab}
                type="button"
                data-testid={`trust-card-${card.tab}`}
                aria-pressed={active}
                onClick={() => showTab(card.tab, card.filter, true)}
                className={`rounded border p-3 text-left hover:border-[#176480] ${active ? 'border-[#176480] bg-[#F8FBFC]' : 'border-[#D9E0E3] bg-white'}`}
              >
                <span className="block text-xs text-[#52616B] sm:text-sm">{card.label[lang]}</span>
                <span className="mt-1 flex items-end justify-between">
                  <strong className="text-2xl tabular-nums text-[#176480]">{card.count}</strong>
                  <span aria-hidden="true" className="text-[#52616B]">↗</span>
                </span>
              </button>
            );
          })}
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

      <div
        role="tablist"
        aria-label={tr(lang, 'Trust and safety areas', 'Espaces confiance et sécurité')}
        className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap"
      >
        {TRUST_TABS.filter((t) => permitted.includes(t.id)).map((t) => (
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
        <h3 className="font-semibold text-[#101820]">{tabDef.label[lang]}</h3>
        {activeTab === 'verification' && (
          <p className={`mt-1 ${tinyCls}`} data-testid="trust-trend">
            {tr(lang, 'Operators oversee activity and do not verify records. Requests by month: ', 'Les opérateurs supervisent sans vérifier les dossiers. Demandes par mois : ')}
            {byMonth.map(([month, n]) => `${month} (${n})`).join(' · ')}
          </p>
        )}
        {activeTab === 'credentials' && (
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
    </div>
  );
}
