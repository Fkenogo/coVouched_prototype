import { useMemo, useRef, useState } from 'react';
import type { DemoState, Language, PersonaId } from '../../domain/types';
import type { OperatorCommand } from '../../domain/operator';
import { canOperate } from '../../domain/operator';
import type { CaseCategory, CaseStatus } from '../../domain/operatorExtended';
import type { OperatorRoute } from '../../domain/operatorNavigation';
import {
  DEFAULT_INDIVIDUAL_SEARCH_LIMIT,
  MAX_INDIVIDUAL_SEARCH_LIMIT,
  projectIndividualAccountSummary,
  projectIndividualNeedsAttention,
  projectIndividualPopulationSummary,
  searchIndividualAccounts,
  type IndividualPopulationMetricKey,
  type IndividualSearchMatchField,
} from '../../domain/operatorIndividuals';
import {
  btnCls,
  btnDangerCls,
  btnSecondaryCls,
  ConfirmCheckbox,
  L as tr,
  Notice,
  StatusBadge,
} from '../OperatorShared';
import { P1DeniedState, P1EmptyState } from './OperatorP1States';

const METRIC_LABEL: Record<IndividualPopulationMetricKey, [string, string]> = {
  registered_individuals: ['Registered individuals', 'Personnes inscrites'],
  active_individuals_30d: ['Active individuals (30d)', 'Personnes actives (30 j)'],
  individuals_with_work_passport: ['With a Work Passport', 'Avec passeport professionnel'],
  new_registrations_30d: ['New registrations (30d)', 'Nouvelles inscriptions (30 j)'],
};

const MATCH_LABEL: Record<IndividualSearchMatchField, [string, string]> = {
  name: ['Name match', 'Nom'],
  account_ref: ['Account ref', 'Réf. compte'],
  email_exact: ['Exact email', 'E-mail exact'],
  phone_exact: ['Exact phone', 'Téléphone exact'],
};

const PASSPORT_STATUS_LABEL: Record<string, [string, string]> = {
  active: ['Created · Active', 'Créé · Actif'],
  inactive: ['Created · Inactive', 'Créé · Inactif'],
  unclaimed_draft: ['Unclaimed draft', 'Brouillon non réclamé'],
  none: ['Not created', 'Non créé'],
};

const CASE_CATEGORY_LABEL: Record<CaseCategory, [string, string]> = {
  account: ['Account', 'Compte'],
  verification: ['Verification', 'Vérification'],
  onboarding: ['Onboarding', 'Intégration'],
  organisation: ['Organisation', 'Organisation'],
  partner: ['Partner', 'Partenaire'],
  commercial: ['Commercial', 'Commercial'],
};

const CASE_STATUS_LABEL: Record<CaseStatus, [string, string]> = {
  open: ['Open', 'Ouvert'],
  investigating: ['Investigating', 'En cours'],
  escalated: ['Escalated', 'Escaladé'],
  resolved: ['Resolved', 'Résolu'],
};

const PRIORITY_LABEL: Record<'high' | 'normal' | 'low', [string, string]> = {
  high: ['High', 'Haute'],
  normal: ['Normal', 'Normale'],
  low: ['Low', 'Basse'],
};

export function OperatorP1Individuals({
  state,
  actor,
  lang,
  selectedAccountRef,
  onSelectAccount,
  onClearAccount,
  onCommand,
  onNavigate,
}: {
  state: DemoState;
  actor: PersonaId;
  lang: Language;
  selectedAccountRef?: string;
  onSelectAccount: (accountRef: string) => void;
  onClearAccount: () => void;
  onCommand: (command: OperatorCommand) => boolean;
  onNavigate: (route: OperatorRoute) => void;
}) {
  const [queryInput, setQueryInput] = useState('');
  const [pageSize, setPageSize] = useState<number>(DEFAULT_INDIVIDUAL_SEARCH_LIMIT);
  const [cursorStack, setCursorStack] = useState<Array<string | null>>([null]);
  const [expandedMetricKey, setExpandedMetricKey] = useState<IndividualPopulationMetricKey | null>(null);
  const [caseCategory, setCaseCategory] = useState<CaseCategory | 'all'>('all');
  const [caseStatus, setCaseStatus] = useState<CaseStatus | 'unresolved' | 'all'>('unresolved');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const searchSectionRef = useRef<HTMLElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const jumpToSearch = () => {
    searchSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    searchInputRef.current?.focus({ preventScroll: true });
  };

  const canViewAccounts = canOperate(state, actor, 'accounts.view');
  const canViewAnalytics = canOperate(state, actor, 'analytics.view');
  const canViewSupport = canOperate(state, actor, 'support.view');

  const population = useMemo(
    () => projectIndividualPopulationSummary(state, actor),
    [state, actor]
  );

  const needsAttention = useMemo(
    () =>
      projectIndividualNeedsAttention(state, actor, {
        category: caseCategory,
        status: caseStatus,
        limit: 10,
      }),
    [state, actor, caseCategory, caseStatus]
  );

  const currentCursor = cursorStack[cursorStack.length - 1] ?? null;

  // Live bounded search: updates immediately as the operator types (CORR-01),
  // matching Organisations and Partners directory behaviour while still blocking
  // empty, wildcard-only, and single-character enumeration queries.
  const searchResult = useMemo(
    () =>
      searchIndividualAccounts(state, actor, {
        query: queryInput,
        limit: pageSize,
        cursor: currentCursor,
      }),
    [state, actor, queryInput, pageSize, currentCursor]
  );

  const summary = useMemo(() => {
    if (!selectedAccountRef) return null;
    return projectIndividualAccountSummary(state, actor, selectedAccountRef);
  }, [state, actor, selectedAccountRef]);

  if (!canViewAccounts && !canViewAnalytics) {
    return (
      <div className="mt-4">
        <P1DeniedState
          lang={lang}
          message={tr(
            lang,
            'Individuals requires accounts.view (for account lookup) or analytics.view (for aggregate population indicators).',
            'La section Personnes requiert accounts.view (recherche de compte) ou analytics.view (indicateurs agrégés).'
          )}
        />
      </div>
    );
  }

  const expandedMetric = expandedMetricKey
    ? population.metrics.find((m) => m.key === expandedMetricKey) ?? null
    : null;

  const handleQueryChange = (value: string) => {
    setQueryInput(value);
    setCursorStack([null]);
    if (!value.trim()) {
      setConfirmOpen(false);
      setReason('');
      setConfirmed(false);
    }
  };

  const runSearch = (e?: { preventDefault: () => void }) => {
    e?.preventDefault();
    setCursorStack([null]);
    setConfirmOpen(false);
    setReason('');
    setConfirmed(false);
  };

  const resetSearch = () => {
    setQueryInput('');
    setCursorStack([null]);
    onClearAccount();
    setConfirmOpen(false);
    setReason('');
    setConfirmed(false);
  };

  const openAccount = (ref: string) => {
    onSelectAccount(ref);
    setConfirmOpen(false);
    setReason('');
    setConfirmed(false);
  };

  const applyAccountStatus = () => {
    if (!summary || !summary.found || !summary.accountStatus) return;
    const nextSuspended = summary.accountStatus === 'active';
    const ok = onCommand({
      kind: 'account',
      personId: summary.accountRef as Exclude<PersonaId, 'visitor'>,
      suspended: nextSuspended,
      reason,
    });
    if (ok) {
      setConfirmOpen(false);
      setReason('');
      setConfirmed(false);
    }
  };

  const openSupportCase = (caseId?: string) => {
    onNavigate({
      area: 'existing',
      legacyTab: 'support',
      legacyCaseId: caseId,
    });
  };

  return (
    <div className="mt-4 space-y-5" data-testid="operator-p3-individuals">
      {/* 1. Population overview (Interactive aggregate cards — CORR-02, CORR-03, CORR-04) */}
      <section
        aria-label={tr(lang, 'Population overview', 'Aperçu de la population')}
        className="space-y-3"
        data-testid="individuals-population-indicators"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#101820]">
              {tr(lang, 'Population overview', 'Aperçu de la population')}
            </h3>
            <p className="text-xs text-[#52616B]">
              {tr(
                lang,
                'Select any card to inspect aggregate breakdowns. No individual records are exposed here.',
                'Cliquez sur une carte pour voir la répartition agrégée. Aucun compte individuel n’est exposé.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded border border-[#D9E0E3] bg-[#F8FBFC] px-2 py-0.5 text-[11px] text-[#52616B]">
              {tr(lang, 'Synthetic demo data', 'Données synthétiques')} · {population.referenceDate}
            </span>
            {canViewAccounts && (
              <button
                type="button"
                data-testid="individuals-jump-to-search-top"
                onClick={jumpToSearch}
                className="min-h-[30px] rounded border border-[#176480]/40 bg-white px-2.5 py-0.5 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
              >
                {tr(lang, 'Find an individual ↓', 'Trouver une personne ↓')}
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {population.metrics.map((metric) => {
            const label = tr(lang, ...METRIC_LABEL[metric.key]);
            const isOpen = expandedMetricKey === metric.key;
            return (
              <button
                key={metric.key}
                type="button"
                data-metric-key={metric.key}
                data-testid={`population-card-${metric.key}`}
                aria-expanded={isOpen}
                onClick={() => setExpandedMetricKey(isOpen ? null : metric.key)}
                className={`rounded border p-3 text-left transition-colors ${
                  isOpen
                    ? 'border-[#176480] bg-[#EEF6FA]'
                    : 'border-[#D9E0E3] bg-[#F8FBFC] hover:border-[#176480] hover:bg-white'
                }`}
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="text-xs font-medium text-[#52616B]">{label}</span>
                  <span className="text-[11px] font-medium text-[#176480]" aria-hidden="true">
                    {isOpen ? '−' : '+'}
                  </span>
                </span>
                {metric.available && metric.value !== null ? (
                  <>
                    <span className="mt-1.5 block text-2xl font-semibold tabular-nums text-[#101820]">
                      {metric.value}
                    </span>
                    <span className="mt-1 block text-[11px] text-[#52616B]">
                      {tr(lang, metric.detailEn, metric.detailFr)}
                    </span>
                  </>
                ) : (
                  <span className="mt-1.5 block text-sm font-semibold text-[#52616B]">
                    {tr(lang, 'Unavailable', 'Indisponible')}
                  </span>
                )}
                <span className="mt-2 block text-[11px] font-medium text-[#176480]">
                  {isOpen
                    ? tr(lang, 'Hide breakdown', 'Masquer le détail')
                    : tr(lang, 'View breakdown →', 'Voir la répartition →')}
                </span>
              </button>
            );
          })}
        </div>

        {/* Expanded aggregate breakdown panel */}
        {expandedMetric && (
          <div
            data-testid="population-breakdown-panel"
            className="rounded border border-[#176480]/30 bg-white p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6ECEF] pb-2.5">
              <div>
                <h4 className="text-sm font-semibold text-[#101820]">
                  {tr(lang, ...METRIC_LABEL[expandedMetric.key])} —{' '}
                  {tr(lang, 'aggregate breakdown', 'répartition agrégée')}
                </h4>
                <p className="text-[11px] text-[#52616B]">
                  {tr(lang, population.noteEn, population.noteFr)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpandedMetricKey(null)}
                className="min-h-[34px] rounded border border-[#D9E0E3] bg-white px-2.5 py-1 text-xs font-medium text-[#52616B] hover:bg-[#F8F8F8]"
              >
                {tr(lang, 'Close', 'Fermer')}
              </button>
            </div>

            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {expandedMetric.breakdowns.map((group) => {
                const maxCount = Math.max(1, ...group.rows.map((r) => r.count));
                return (
                  <div key={group.groupKey} className="space-y-2">
                    <h5 className="text-xs font-semibold text-[#101820]">
                      {tr(lang, group.titleEn, group.titleFr)}
                    </h5>
                    <ul className="space-y-1.5 text-xs">
                      {group.rows.map((row) => (
                        <li key={row.key} className="space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#52616B]">{tr(lang, row.labelEn, row.labelFr)}</span>
                            <span className="font-semibold tabular-nums text-[#101820]">{row.count}</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded bg-[#E6ECEF]">
                            <div
                              className="h-full rounded bg-[#176480]"
                              style={{ width: `${Math.round((row.count / maxCount) * 100)}%` }}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* 2. Needs Attention (Case-driven worklist — CORR-05, CORR-06) */}
      <section
        aria-label={tr(lang, 'Needs Attention', 'À traiter')}
        className="space-y-3 rounded border border-[#D9E0E3] bg-white p-4"
        data-testid="individuals-needs-attention"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-[#101820]">
                {tr(lang, 'Needs Attention', 'À traiter')}
              </h3>
              {canViewSupport && (
                <StatusBadge tone={needsAttention.totalUnresolvedAll > 0 ? 'warn' : 'ok'}>
                  {needsAttention.totalUnresolvedAll}{' '}
                  {tr(lang, 'unresolved case(s)', 'dossier(s) non résolu(s)')}
                </StatusBadge>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[#52616B]">
              {tr(
                lang,
                'Individuals seeking operational assistance through existing support cases. Inactive accounts without cases do not appear here.',
                'Personnes demandant une assistance opérationnelle via des dossiers existants. Les comptes inactifs sans dossier n’apparaissent pas ici.'
              )}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {canViewAccounts && (
              <button
                type="button"
                data-testid="individuals-jump-to-search-cases"
                onClick={jumpToSearch}
                className="min-h-[34px] rounded border border-[#D9E0E3] bg-white px-2.5 py-1 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
              >
                {tr(lang, 'Find an individual ↓', 'Trouver une personne ↓')}
              </button>
            )}
            {canViewSupport && (
              <button
                type="button"
                onClick={() => openSupportCase()}
                className="min-h-[34px] shrink-0 rounded border border-[#176480] bg-white px-2.5 py-1 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
              >
                {tr(lang, 'Open Support tool →', 'Ouvrir Assistance →')}
              </button>
            )}
          </div>
        </div>

        {!canViewSupport ? (
          <Notice tone="neutral">
            {tr(
              lang,
              'Support cases are restricted. Viewing Needs Attention requires support.view permission.',
              'Les dossiers d’assistance sont restreints. La liste À traiter requiert support.view.'
            )}
          </Notice>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs text-[#52616B]">
                <span className="sr-only">{tr(lang, 'Filter by category', 'Filtrer par catégorie')}</span>
                <select
                  aria-label={tr(lang, 'Filter by category', 'Filtrer par catégorie')}
                  data-testid="needs-attention-category"
                  value={caseCategory}
                  onChange={(e) => setCaseCategory(e.target.value as CaseCategory | 'all')}
                  className="min-h-[36px] rounded border border-[#D9E0E3] bg-white px-2.5 py-1 text-xs text-[#101820]"
                >
                  <option value="all">{tr(lang, 'All categories', 'Toutes catégories')}</option>
                  <option value="account">{tr(lang, 'Account', 'Compte')}</option>
                  <option value="verification">{tr(lang, 'Verification', 'Vérification')}</option>
                  <option value="onboarding">{tr(lang, 'Onboarding', 'Intégration')}</option>
                </select>
              </label>

              <label className="text-xs text-[#52616B]">
                <span className="sr-only">{tr(lang, 'Filter by status', 'Filtrer par statut')}</span>
                <select
                  aria-label={tr(lang, 'Filter by status', 'Filtrer par statut')}
                  data-testid="needs-attention-status"
                  value={caseStatus}
                  onChange={(e) =>
                    setCaseStatus(e.target.value as CaseStatus | 'unresolved' | 'all')
                  }
                  className="min-h-[36px] rounded border border-[#D9E0E3] bg-white px-2.5 py-1 text-xs text-[#101820]"
                >
                  <option value="unresolved">{tr(lang, 'Unresolved only', 'Non résolus uniquement')}</option>
                  <option value="escalated">{tr(lang, 'Escalated', 'Escaladés')}</option>
                  <option value="investigating">{tr(lang, 'Investigating', 'En cours')}</option>
                  <option value="open">{tr(lang, 'Open', 'Ouverts')}</option>
                  <option value="all">{tr(lang, 'All (incl. resolved)', 'Tous (incl. résolus)')}</option>
                </select>
              </label>
            </div>

            {needsAttention.items.length === 0 ? (
              <P1EmptyState
                title={tr(lang, 'No cases need attention', 'Aucun dossier à traiter')}
                description={tr(
                  lang,
                  'No individual support cases match the selected filters.',
                  'Aucun dossier d’assistance individuel ne correspond aux filtres choisis.'
                )}
              />
            ) : (
              <div
                data-testid="needs-attention-list"
                className="max-h-[420px] divide-y divide-[#E6ECEF] overflow-y-auto rounded border border-[#E6ECEF]"
              >
                {needsAttention.items.map((item) => (
                  <article
                    key={item.caseId}
                    data-testid={`needs-attention-item-${item.caseId}`}
                    className="flex flex-col gap-2.5 p-3 hover:bg-[#F8FBFC] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[11px] font-semibold text-[#176480]">
                          {item.caseId}
                        </span>
                        <strong className="text-xs font-semibold text-[#101820]">
                          {item.fullName}
                        </strong>
                        <span className="font-mono text-[11px] text-[#52616B]">
                          ({item.personId})
                        </span>
                        <StatusBadge
                          tone={
                            item.status === 'resolved'
                              ? 'ok'
                              : item.status === 'escalated'
                                ? 'danger'
                                : 'warn'
                          }
                        >
                          {tr(lang, ...CASE_STATUS_LABEL[item.status])}
                        </StatusBadge>
                        <StatusBadge tone={item.priority === 'high' ? 'danger' : 'neutral'}>
                          {tr(lang, ...PRIORITY_LABEL[item.priority])}
                        </StatusBadge>
                      </div>
                      <p className="text-xs text-[#101820]">
                        {tr(lang, item.reasonEn, item.reasonFr)}
                      </p>
                      <p className="text-[11px] text-[#52616B]">
                        {tr(lang, ...CASE_CATEGORY_LABEL[item.category])} ·{' '}
                        {item.daysWaiting} {tr(lang, 'day(s) waiting', 'j d’attente')} ·{' '}
                        {tr(lang, 'opened', 'ouvert le')} {item.createdAt}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {canViewAccounts && (
                        <button
                          type="button"
                          onClick={() => openAccount(item.personId)}
                          className="min-h-[34px] rounded border border-[#176480] bg-white px-2.5 py-1 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
                        >
                          {tr(lang, 'Open summary', 'Voir résumé')}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openSupportCase(item.caseId)}
                        className="min-h-[34px] rounded border border-[#D9E0E3] bg-white px-2.5 py-1 text-xs font-medium text-[#101820] hover:bg-[#F8F8F8]"
                      >
                        {tr(lang, 'Open case →', 'Ouvrir dossier →')}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {/* 3. Find an individual (Live bounded search + Compact Account Summary — CORR-01, CORR-02) */}
      {!canViewAccounts ? (
        <section data-testid="individuals-search-restricted">
          <P1DeniedState
            lang={lang}
            title={tr(
              lang,
              'Individual account lookup is restricted',
              'La recherche de comptes individuels est restreinte'
            )}
            message={tr(
              lang,
              'Your role may view aggregate population indicators only. Accessing individual account search or Account Summary requires accounts.view permission.',
              'Votre rôle autorise uniquement les indicateurs agrégés. La recherche de comptes et le résumé individuel requièrent l’autorisation accounts.view.'
            )}
          />
        </section>
      ) : (
        <div
          className={`grid gap-4 ${
            selectedAccountRef ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]' : ''
          }`}
        >
          {/* Search & bounded results */}
          <section
            id="individuals-find-section"
            ref={searchSectionRef}
            className="min-w-0 scroll-mt-4 space-y-3 rounded border border-[#D9E0E3] bg-white p-4"
          >
            <div>
              <h3 className="text-sm font-semibold text-[#101820]">
                {tr(lang, 'Find an individual', 'Trouver une personne')}
              </h3>
              <p className="mt-1 text-xs text-[#52616B]">
                {tr(
                  lang,
                  'Type a name, account reference, or exact email/phone number. Results update as you type; contact details stay hidden.',
                  'Saisissez un nom, une référence de compte ou un e-mail/téléphone exact. Les résultats s’affichent en direct ; les coordonnées restent masquées.'
                )}
              </p>
            </div>

            <form onSubmit={runSearch} className="space-y-2.5">
              <label className="block text-xs font-medium text-[#52616B]">
                <span className="sr-only">
                  {tr(lang, 'Search individual account', 'Rechercher un compte individuel')}
                </span>
                <input
                  ref={searchInputRef}
                  type="search"
                  data-testid="individuals-search-input"
                  value={queryInput}
                  onChange={(e) => handleQueryChange(e.target.value)}
                  placeholder={tr(
                    lang,
                    'e.g. Aline, grace, or aline.ndayizeye@example.com',
                    'ex. Aline, grace, ou aline.ndayizeye@example.com'
                  )}
                  className="min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-sm text-[#101820] focus:border-[#176480] focus:outline-none"
                />
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <label className="block text-xs font-medium text-[#52616B]">
                  <span className="sr-only">{tr(lang, 'Results per page', 'Résultats par page')}</span>
                  <select
                    aria-label={tr(lang, 'Results per page', 'Résultats par page')}
                    value={pageSize}
                    onChange={(e) => {
                      const next = Math.min(MAX_INDIVIDUAL_SEARCH_LIMIT, Math.max(1, Number(e.target.value)));
                      setPageSize(next);
                      setCursorStack([null]);
                    }}
                    className="min-h-[40px] rounded border border-[#D9E0E3] bg-white px-2.5 py-1.5 text-xs text-[#101820]"
                  >
                    <option value={5}>5 / {tr(lang, 'page', 'page')}</option>
                    <option value={10}>10 / {tr(lang, 'page', 'page')}</option>
                    <option value={25}>25 / {tr(lang, 'page', 'page')}</option>
                  </select>
                </label>

                <button
                  type="submit"
                  data-testid="individuals-search-submit"
                  className={`${btnCls} min-h-[40px]`}
                >
                  {tr(lang, 'Search', 'Rechercher')}
                </button>

                {queryInput && (
                  <button
                    type="button"
                    onClick={resetSearch}
                    className={`${btnSecondaryCls} min-h-[40px]`}
                  >
                    {tr(lang, 'Clear', 'Effacer')}
                  </button>
                )}
              </div>
            </form>

            {/* Search states */}
            {searchResult.status === 'empty_query' && (
              <div data-testid="individuals-initial-state">
                <P1EmptyState
                  title={tr(
                    lang,
                    'Enter a name, reference, or exact contact identifier',
                    'Saisissez un nom, une référence ou un identifiant exact'
                  )}
                  description={tr(
                    lang,
                    'The full population is not listed here for privacy and scale. Start typing to locate a specific account.',
                    'La population complète n’est pas affichée ici par souci de confidentialité et d’échelle. Commencez à saisir pour trouver un compte.'
                  )}
                />
              </div>
            )}

            {searchResult.status === 'invalid_query' && (
              <Notice tone="warn">
                {searchResult.normalizedQueryType === 'wildcard_blocked'
                  ? tr(
                      lang,
                      'Generic symbols alone are not allowed. Enter a real name, account reference, or exact email/phone.',
                      'Les symboles génériques seuls sont refusés. Saisissez un nom, une référence ou un identifiant exact.'
                    )
                  : tr(
                      lang,
                      'Enter at least 2 characters (or a complete email/phone number) to search.',
                      'Saisissez au moins 2 caractères (ou une adresse e-mail/téléphone complet).'
                    )}
              </Notice>
            )}

            {searchResult.status === 'no_results' && (
              <div data-testid="individuals-no-results">
                <P1EmptyState
                  title={tr(lang, 'No matching individual accounts', 'Aucun compte individuel correspondant')}
                  description={
                    searchResult.normalizedQueryType === 'phone'
                      ? tr(
                          lang,
                          'Phone lookup requires an exact match including country code (e.g. +257 79 000 112).',
                          'La recherche par téléphone exige une correspondance exacte avec indicatif pays (ex. +257 79 000 112).'
                        )
                      : tr(
                          lang,
                          'Check the spelling, account reference, or exact email/phone. Operator accounts are listed in Operator directory.',
                          'Vérifiez l’orthographe, la référence ou l’identifiant exact. Les opérateurs figurent dans l’annuaire opérateurs.'
                        )
                  }
                />
              </div>
            )}

            {searchResult.status === 'ok' && (
              <div className="space-y-2.5" data-testid="individuals-search-results">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52616B]">
                  <span>
                    {tr(
                      lang,
                      `Showing ${searchResult.returnedCount} match(es) (max ${searchResult.limit} per page)`,
                      `${searchResult.returnedCount} résultat(s) (max ${searchResult.limit} par page)`
                    )}
                    {searchResult.hasMore ? ` · ${tr(lang, 'more available', 'suite disponible')}` : ''}
                  </span>
                  {searchResult.ambiguousMatch && (
                    <StatusBadge tone="warn">
                      {searchResult.duplicateNameInPage
                        ? tr(lang, 'Duplicate names on page — check account ref', 'Homonymes sur la page — vérifier la réf.')
                        : tr(lang, 'Multiple matches — narrow query', 'Plusieurs résultats — affiner')}
                    </StatusBadge>
                  )}
                </div>

                {/* Desktop table (full width when Account Summary is closed) */}
                {!selectedAccountRef && (
                  <div className="hidden overflow-x-auto rounded border border-[#D9E0E3] sm:block">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="bg-[#F4F7F9] text-[#52616B]">
                        <tr>
                          <th className="px-3 py-2 font-semibold">{tr(lang, 'Name', 'Nom')}</th>
                          <th className="px-3 py-2 font-semibold">{tr(lang, 'Account ref', 'Réf. compte')}</th>
                          <th className="px-3 py-2 font-semibold">{tr(lang, 'Country', 'Pays')}</th>
                          <th className="px-3 py-2 font-semibold">{tr(lang, 'Status', 'État')}</th>
                          <th className="px-3 py-2 font-semibold">{tr(lang, 'Match', 'Corresp.')}</th>
                          <th className="px-3 py-2 text-right font-semibold">{tr(lang, 'Action', 'Action')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E6ECEF] bg-white">
                        {searchResult.items.map((row) => (
                          <tr
                            key={row.accountRef}
                            data-individual-ref={row.accountRef}
                            className="hover:bg-[#F8FBFC]"
                          >
                            <td className="px-3 py-2.5 font-medium text-[#101820]">{row.fullName}</td>
                            <td className="px-3 py-2.5 font-mono text-[11px] text-[#52616B]">{row.accountRef}</td>
                            <td className="px-3 py-2.5 text-[#52616B]">{row.country}</td>
                            <td className="px-3 py-2.5">
                              <StatusBadge tone={row.accountStatus === 'active' ? 'ok' : 'danger'}>
                                {row.accountStatus === 'active'
                                  ? tr(lang, 'Active', 'Actif')
                                  : tr(lang, 'Suspended', 'Suspendu')}
                              </StatusBadge>
                            </td>
                            <td className="px-3 py-2.5 text-[11px] text-[#52616B]">
                              {tr(lang, ...MATCH_LABEL[row.matchedBy])}
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => openAccount(row.accountRef)}
                                className="min-h-[34px] rounded border border-[#176480] bg-white px-2.5 py-1 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
                              >
                                {tr(lang, 'Open summary', 'Voir résumé')}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Compact cards (mobile + desktop split view when Account Summary is open) */}
                <div className={selectedAccountRef ? 'space-y-2' : 'space-y-2 sm:hidden'}>
                  {searchResult.items.map((row) => {
                    const selected = selectedAccountRef === row.accountRef;
                    return (
                      <article
                        key={row.accountRef}
                        data-individual-card-ref={row.accountRef}
                        className={`rounded border p-3 ${
                          selected ? 'border-[#176480] bg-[#EEF6FA]' : 'border-[#D9E0E3] bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#101820]">{row.fullName}</p>
                            <p className="font-mono text-[11px] text-[#52616B]">
                              {row.accountRef} · {row.country}
                            </p>
                          </div>
                          <StatusBadge tone={row.accountStatus === 'active' ? 'ok' : 'danger'}>
                            {row.accountStatus === 'active'
                              ? tr(lang, 'Active', 'Actif')
                              : tr(lang, 'Suspended', 'Suspendu')}
                          </StatusBadge>
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#E6ECEF] pt-2">
                          <span className="text-[11px] text-[#52616B]">
                            {tr(lang, ...MATCH_LABEL[row.matchedBy])}
                          </span>
                          <button
                            type="button"
                            onClick={() => openAccount(row.accountRef)}
                            className="min-h-[36px] rounded border border-[#176480] bg-white px-2.5 py-1 text-xs font-medium text-[#176480]"
                          >
                            {tr(lang, 'Open summary', 'Voir résumé')}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {/* Cursor pagination */}
                {(cursorStack.length > 1 || searchResult.hasMore) && (
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      className={btnSecondaryCls}
                      disabled={cursorStack.length <= 1}
                      onClick={() => setCursorStack((prev) => prev.slice(0, -1))}
                    >
                      {tr(lang, 'Previous page', 'Page précédente')}
                    </button>
                    <span className="text-xs text-[#52616B]">
                      {tr(lang, 'Page', 'Page')} {cursorStack.length}
                    </span>
                    <button
                      type="button"
                      className={btnSecondaryCls}
                      disabled={!searchResult.hasMore || !searchResult.nextCursor}
                      onClick={() => {
                        if (searchResult.nextCursor) {
                          setCursorStack((prev) => [...prev, searchResult.nextCursor]);
                        }
                      }}
                    >
                      {tr(lang, 'Next page', 'Page suivante')}
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Compact Account Summary (D02 — no multi-tab Individual 360) */}
          {selectedAccountRef && (
            <section
              data-testid="individual-account-summary"
              aria-label={tr(lang, 'Compact Account Summary', 'Résumé compact du compte')}
              className="min-w-0 space-y-4 rounded border border-[#D9E0E3] bg-white p-4"
            >
              <div className="flex items-start justify-between gap-2 border-b border-[#E6ECEF] pb-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#176480]">
                    {tr(lang, 'Compact Account Summary', 'Résumé compact du compte')}
                  </p>
                  {summary?.found ? (
                    <h3 className="mt-0.5 text-lg font-semibold text-[#101820]">{summary.fullName}</h3>
                  ) : (
                    <h3 className="mt-0.5 text-base font-semibold text-[#7A271A]">
                      {tr(lang, 'Account unavailable', 'Compte indisponible')}
                    </h3>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClearAccount}
                  className="min-h-[36px] shrink-0 rounded border border-[#D9E0E3] bg-white px-2.5 py-1 text-xs font-medium text-[#52616B] hover:bg-[#F8F8F8]"
                >
                  {tr(lang, 'Close', 'Fermer')}
                </button>
              </div>

              {!summary?.permitted && (
                <P1DeniedState
                  lang={lang}
                  message={tr(
                    lang,
                    'Viewing Account Summary requires accounts.view permission.',
                    'Le résumé de compte requiert l’autorisation accounts.view.'
                  )}
                />
              )}

              {summary?.permitted && !summary.found && (
                <Notice tone="warn">
                  {summary.deniedReason === 'operator_account'
                    ? tr(
                        lang,
                        'Operator accounts are managed in Operator directory, not Individuals.',
                        'Les comptes opérateurs sont gérés dans l’annuaire opérateurs, pas dans Personnes.'
                      )
                    : tr(
                        lang,
                        'No individual account matches this reference.',
                        'Aucun compte individuel ne correspond à cette référence.'
                      )}
                </Notice>
              )}

              {summary?.permitted && summary.found && (
                <>
                  <dl className="divide-y divide-[#E6ECEF] text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <dt className="text-[#52616B]">{tr(lang, 'Unique account reference', 'Référence unique')}</dt>
                      <dd className="font-mono font-medium text-[#101820]">{summary.accountRef}</dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <dt className="text-[#52616B]">{tr(lang, 'Country', 'Pays')}</dt>
                      <dd className="font-medium text-[#101820]">{summary.country}</dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <dt className="text-[#52616B]">
                        {tr(lang, 'Registration date', 'Date d’inscription')}
                      </dt>
                      <dd className="font-medium text-[#101820]">
                        {summary.registeredAt ?? tr(lang, 'Unavailable', 'Indisponible')}
                        {summary.datesSource === 'synthetic_fixture_projection' && (
                          <span className="ml-1 text-[10px] font-normal text-[#52616B]">
                            ({tr(lang, 'synthetic', 'synth.')})
                          </span>
                        )}
                      </dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <dt className="text-[#52616B]">{tr(lang, 'Account status', 'État du compte')}</dt>
                      <dd>
                        <StatusBadge tone={summary.accountStatus === 'active' ? 'ok' : 'danger'}>
                          {summary.accountStatus === 'active'
                            ? tr(lang, 'Active', 'Actif')
                            : tr(lang, 'Suspended', 'Suspendu')}
                        </StatusBadge>
                      </dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <dt className="text-[#52616B]">{tr(lang, 'Work Passport status', 'Statut du passeport')}</dt>
                      <dd className="font-medium text-[#101820]">
                        {tr(lang, ...PASSPORT_STATUS_LABEL[summary.passportStatus ?? 'none'])}
                      </dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <dt className="text-[#52616B]">{tr(lang, 'Work Passport visibility', 'Visibilité du passeport')}</dt>
                      <dd className="font-medium text-[#101820]">
                        {summary.passportVisibility === 'public'
                          ? tr(lang, 'Public', 'Public')
                          : summary.passportVisibility === 'private'
                            ? tr(lang, 'Private', 'Privé')
                            : tr(lang, 'None', 'Aucun')}
                      </dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <dt className="text-[#52616B]">{tr(lang, 'Last active date', 'Dernière activité')}</dt>
                      <dd className="font-medium text-[#101820]">
                        {summary.lastActiveAt ?? tr(lang, 'Unavailable', 'Indisponible')}
                        {summary.datesSource === 'synthetic_fixture_projection' && (
                          <span className="ml-1 text-[10px] font-normal text-[#52616B]">
                            ({tr(lang, 'synthetic', 'synth.')})
                          </span>
                        )}
                      </dd>
                    </div>
                  </dl>

                  <p className="rounded border border-[#E6ECEF] bg-[#F8FBFC] p-2.5 text-[11px] text-[#52616B]">
                    {tr(
                      lang,
                      'Minimum-necessary view: Work Passport contents, employment, education, skills, documents, applications, and private contact details are excluded.',
                      'Vue minimale nécessaire : contenu du passeport, expériences, diplômes, compétences, documents, candidatures et coordonnées privées sont exclus.'
                    )}
                  </p>

                  {/* Contextual operational support cases */}
                  <div className="space-y-2 border-t border-[#E6ECEF] pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-[#101820]">
                        {tr(lang, 'Support cases', 'Dossiers d’assistance')}
                      </h4>
                      {summary.permissions.canViewSupport && (
                        <StatusBadge tone={(summary.openSupportCaseCount ?? 0) > 0 ? 'warn' : 'neutral'}>
                          {summary.openSupportCaseCount ?? 0} {tr(lang, 'open', 'ouvert(s)')}
                        </StatusBadge>
                      )}
                    </div>
                    {!summary.permissions.canViewSupport ? (
                      <p className="text-xs text-[#52616B]">
                        {tr(lang, 'Requires support.view permission.', 'Requiert l’autorisation support.view.')}
                      </p>
                    ) : summary.supportCases.length === 0 ? (
                      <p className="text-xs text-[#52616B]">
                        {tr(lang, 'No linked support cases.', 'Aucun dossier lié.')}
                      </p>
                    ) : (
                      <ul className="divide-y divide-[#E6ECEF] rounded border border-[#E6ECEF] text-xs">
                        {summary.supportCases.map((c) => (
                          <li key={c.id} className="space-y-1 px-2.5 py-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono font-semibold text-[#176480]">{c.id}</span>
                              <StatusBadge tone={c.status === 'resolved' ? 'ok' : c.status === 'escalated' ? 'danger' : 'warn'}>
                                {tr(lang, ...CASE_STATUS_LABEL[c.status])}
                              </StatusBadge>
                            </div>
                            <p className="text-[#101820]">{tr(lang, c.titleEn, c.titleFr)}</p>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#52616B]">
                              <span>
                                {tr(lang, ...CASE_CATEGORY_LABEL[c.category])} · {c.daysWaiting} {tr(lang, 'd waiting', 'j d’attente')}
                              </span>
                              <button
                                type="button"
                                onClick={() => openSupportCase(c.id)}
                                className="font-medium text-[#176480] hover:underline"
                              >
                                {tr(lang, `Open ${c.id} in Support →`, `Ouvrir ${c.id} →`)}
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Account administration history */}
                  <div className="space-y-2 border-t border-[#E6ECEF] pt-3">
                    <h4 className="text-xs font-semibold text-[#101820]">
                      {tr(lang, 'Account administration history', 'Historique d’administration')}
                    </h4>
                    {!summary.permissions.canViewAudit ? (
                      <p className="text-xs text-[#52616B]">
                        {tr(lang, 'Requires audit.view permission.', 'Requiert l’autorisation audit.view.')}
                      </p>
                    ) : summary.adminHistory.length === 0 ? (
                      <p className="text-xs text-[#52616B]">
                        {tr(lang, 'No recorded account administration actions.', 'Aucune action d’administration enregistrée.')}
                      </p>
                    ) : (
                      <ul className="divide-y divide-[#E6ECEF] rounded border border-[#E6ECEF] text-xs">
                        {summary.adminHistory.map((h) => (
                          <li key={h.id} className="px-2.5 py-2">
                            <span className="font-semibold text-[#101820]">{h.action}</span>{' '}
                            <span className="text-[#52616B]">· {h.date} {h.time}</span>
                            <p className="mt-0.5 text-[#52616B]">{h.reason}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Existing authorised account administration controls */}
                  <div className="space-y-2 border-t border-[#E6ECEF] pt-3">
                    <h4 className="text-xs font-semibold text-[#101820]">
                      {tr(lang, 'Account administration', 'Administration du compte')}
                    </h4>
                    {!summary.permissions.canSuspend ? (
                      <Notice tone="neutral">
                        {tr(
                          lang,
                          'Read-only access. Suspending or restoring this account requires accounts.suspend permission.',
                          'Accès en lecture seule. La suspension ou le rétablissement requiert l’autorisation accounts.suspend.'
                        )}
                      </Notice>
                    ) : !confirmOpen ? (
                      <>
                        <p className="text-xs text-[#52616B]">
                          {summary.accountStatus === 'suspended'
                            ? tr(
                                lang,
                                'Restoring re-enables public discovery, share links and workspace access in this prototype. Verification evidence is unchanged.',
                                'Le rétablissement réactive la découverte publique, les liens et les accès dans ce prototype. Les preuves restent inchangées.'
                              )
                            : tr(
                                lang,
                                'Suspending removes public discovery, share links and workspace access in this prototype. Records and verification evidence are preserved.',
                                'La suspension retire la découverte publique, les liens et les accès dans ce prototype. Les dossiers et preuves sont conservés.'
                              )}
                        </p>
                        <button
                          type="button"
                          data-testid="individual-admin-action-open"
                          className={summary.accountStatus === 'suspended' ? btnCls : btnDangerCls}
                          onClick={() => setConfirmOpen(true)}
                        >
                          {summary.accountStatus === 'suspended'
                            ? tr(lang, 'Restore account access…', 'Rétablir l’accès au compte…')
                            : tr(lang, 'Suspend account access…', 'Suspendre l’accès au compte…')}
                        </button>
                      </>
                    ) : (
                      <div className="space-y-2 rounded border border-[#F2D3A8] bg-[#FDF4E7] p-3">
                        <p className="text-xs font-semibold text-[#8A4B00]">
                          {summary.accountStatus === 'suspended'
                            ? tr(lang, `Confirm restoration of ${summary.fullName}`, `Confirmer le rétablissement de ${summary.fullName}`)
                            : tr(lang, `Confirm suspension of ${summary.fullName}`, `Confirmer la suspension de ${summary.fullName}`)}
                        </p>
                        <label className="block text-xs text-[#52616B]">
                          <span>{tr(lang, 'Reason (recorded in audit trail)', 'Motif (enregistré dans le journal d’audit)')}</span>
                          <input
                            type="text"
                            data-testid="individual-admin-reason"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder={tr(lang, 'Operational or support reason…', 'Motif opérationnel ou d’assistance…')}
                            className="mt-1 min-h-[38px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 py-1 text-xs text-[#101820]"
                          />
                        </label>
                        <ConfirmCheckbox
                          checked={confirmed}
                          onChange={setConfirmed}
                          label={tr(
                            lang,
                            'I confirm this action affects only this account and preserves verification evidence.',
                            'Je confirme que cette action concerne uniquement ce compte et préserve les preuves.'
                          )}
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            data-testid="individual-admin-confirm"
                            disabled={!confirmed || !reason.trim()}
                            onClick={applyAccountStatus}
                            className={summary.accountStatus === 'suspended' ? btnCls : btnDangerCls}
                          >
                            {summary.accountStatus === 'suspended'
                              ? tr(lang, 'Confirm restore', 'Confirmer le rétablissement')
                              : tr(lang, 'Confirm suspend', 'Confirmer la suspension')}
                          </button>
                          <button
                            type="button"
                            className={btnSecondaryCls}
                            onClick={() => {
                              setConfirmOpen(false);
                              setReason('');
                              setConfirmed(false);
                            }}
                          >
                            {tr(lang, 'Cancel', 'Annuler')}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
