import { useMemo, useState } from 'react';
import type { DemoState, Language, PersonaId } from '../../domain/types';
import type { OperatorCommand } from '../../domain/operator';
import { canOperate } from '../../domain/operator';
import type { OperatorRoute } from '../../domain/operatorNavigation';
import {
  DEFAULT_INDIVIDUAL_SEARCH_LIMIT,
  MAX_INDIVIDUAL_SEARCH_LIMIT,
  projectIndividualAccountSummary,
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
  name: ['Name match', 'Correspondance nom'],
  account_ref: ['Account ref', 'Référence compte'],
  email_exact: ['Exact email match', 'E-mail exact'],
  phone_exact: ['Exact phone match', 'Téléphone exact'],
};

const PASSPORT_STATUS_LABEL: Record<string, [string, string]> = {
  active: ['Created · Active', 'Créé · Actif'],
  inactive: ['Created · Inactive', 'Créé · Inactif'],
  unclaimed_draft: ['Unclaimed draft', 'Brouillon non réclamé'],
  none: ['Not created', 'Non créé'],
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
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [pageSize, setPageSize] = useState<number>(DEFAULT_INDIVIDUAL_SEARCH_LIMIT);
  const [cursorStack, setCursorStack] = useState<Array<string | null>>([null]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const canViewAccounts = canOperate(state, actor, 'accounts.view');
  const canViewAnalytics = canOperate(state, actor, 'analytics.view');

  const population = useMemo(
    () => projectIndividualPopulationSummary(state, actor),
    [state, actor]
  );

  const currentCursor = cursorStack[cursorStack.length - 1] ?? null;

  const searchResult = useMemo(() => {
    if (!submittedQuery.trim()) {
      return searchIndividualAccounts(state, actor, { query: '', limit: pageSize, cursor: null });
    }
    return searchIndividualAccounts(state, actor, {
      query: submittedQuery,
      limit: pageSize,
      cursor: currentCursor,
    });
  }, [state, actor, submittedQuery, pageSize, currentCursor]);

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

  const runSearch = (e?: { preventDefault: () => void }) => {
    e?.preventDefault();
    setSubmittedQuery(queryInput);
    setCursorStack([null]);
    onClearAccount();
    setConfirmOpen(false);
    setReason('');
    setConfirmed(false);
  };

  const resetSearch = () => {
    setQueryInput('');
    setSubmittedQuery('');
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

  return (
    <div className="mt-4 space-y-4" data-testid="operator-p3-individuals">
      {/* Headline population indicators (D05) */}
      <section
        aria-label={tr(lang, 'Headline population indicators', 'Indicateurs clés de la population')}
        className="space-y-2.5"
        data-testid="individuals-population-indicators"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#101820]">
              {tr(lang, 'Network population indicators', 'Indicateurs agrégés du réseau')}
            </h3>
            <p className="text-xs text-[#52616B]">
              {tr(lang, population.noteEn, population.noteFr)}
            </p>
          </div>
          <StatusBadge tone="neutral">
            {tr(lang, 'Synthetic fixture', 'Données synthétiques')} · {population.referenceDate}
          </StatusBadge>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {population.metrics.map((metric) => {
            const label = tr(lang, ...METRIC_LABEL[metric.key]);
            return (
              <article
                key={metric.key}
                data-metric-key={metric.key}
                className="rounded border border-[#D9E0E3] bg-[#F8FBFC] p-3"
              >
                <p className="text-xs font-medium text-[#52616B]">{label}</p>
                {metric.available && metric.value !== null ? (
                  <>
                    <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#101820]">
                      {metric.value}
                    </p>
                    <p className="mt-1 text-[11px] text-[#52616B]">
                      {tr(lang, metric.detailEn, metric.detailFr)}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="mt-1.5 text-sm font-semibold text-[#52616B]">
                      {tr(lang, 'Unavailable', 'Indisponible')}
                    </p>
                    <p className="mt-1 text-[11px] text-[#52616B]">
                      {tr(
                        lang,
                        metric.unavailableReasonEn ?? metric.detailEn,
                        metric.unavailableReasonFr ?? metric.detailFr
                      )}
                    </p>
                  </>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Search-first lookup vs restricted (Commercial) */}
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
          {/* Lookup & bounded results */}
          <section className="min-w-0 space-y-3 rounded border border-[#D9E0E3] bg-white p-4">
            <div>
              <h3 className="text-sm font-semibold text-[#101820]">
                {tr(lang, 'Targeted individual account lookup', 'Recherche ciblée de compte individuel')}
              </h3>
              <p className="mt-1 text-xs text-[#52616B]">
                {tr(
                  lang,
                  'Search by name (min. 2 characters), unique coVouched account reference, or exact email/phone. Wildcard browsing and bulk export are disabled. Contact details are never shown in results.',
                  'Recherchez par nom (2 caractères min.), référence de compte unique, ou e-mail/téléphone exact. L’énumération générique et l’export groupé sont désactivés. Les coordonnées ne sont jamais affichées.'
                )}
              </p>
            </div>

            <form onSubmit={runSearch} className="space-y-2.5">
              <label className="block text-xs font-medium text-[#52616B]">
                <span className="sr-only">
                  {tr(lang, 'Search individual account', 'Rechercher un compte individuel')}
                </span>
                <input
                  type="search"
                  data-testid="individuals-search-input"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder={tr(
                    lang,
                    'Name, account ref (e.g. aline), or exact email/phone…',
                    'Nom, réf. compte (ex. aline), ou e-mail/téléphone exact…'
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

                {(submittedQuery || queryInput) && (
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
                    'Search to locate a specific individual account',
                    'Recherchez pour trouver un compte individuel précis'
                  )}
                  description={tr(
                    lang,
                    'For privacy and scale, the full individual population is not loaded by default. Enter a name, unique account reference, or exact contact identifier to begin.',
                    'Par souci de confidentialité et d’échelle, toute la population n’est pas chargée par défaut. Saisissez un nom, une référence unique ou un identifiant exact.'
                  )}
                />
              </div>
            )}

            {searchResult.status === 'invalid_query' && (
              <Notice tone="warn">
                {searchResult.normalizedQueryType === 'wildcard_blocked'
                  ? tr(
                      lang,
                      'Wildcard or punctuation-only searches are blocked to prevent bulk account enumeration.',
                      'Les recherches génériques ou par ponctuation sont bloquées pour empêcher l’énumération.'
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
                  description={tr(
                    lang,
                    'Verify the spelling, account reference, or exact email/phone identifier. Operator accounts are managed separately in Operator directory.',
                    'Vérifiez l’orthographe, la référence du compte ou l’identifiant exact. Les comptes opérateurs sont gérés dans l’annuaire opérateurs.'
                  )}
                />
              </div>
            )}

            {searchResult.status === 'ok' && (
              <div className="space-y-2.5" data-testid="individuals-search-results">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52616B]">
                  <span>
                    {tr(
                      lang,
                      `Showing ${searchResult.returnedCount} result(s) (bounded max ${searchResult.limit})`,
                      `Affichage de ${searchResult.returnedCount} résultat(s) (limite ${searchResult.limit})`
                    )}
                    {searchResult.hasMore ? ` · ${tr(lang, 'more available', 'suite disponible')}` : ''}
                  </span>
                  {searchResult.ambiguousMatch && (
                    <StatusBadge tone="warn">
                      {searchResult.duplicateNameInPage
                        ? tr(lang, 'Duplicate names — check account ref', 'Homonymes — vérifier la référence')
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
                  {/* Approved minimum-necessary fields */}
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
                      <dt className="text-[#52616B]">{tr(lang, 'Registration date', 'Date d’inscription')}</dt>
                      <dd className="text-[#52616B]">
                        {summary.registeredAt ?? tr(lang, 'Unavailable in prototype', 'Indisponible dans le prototype')}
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
                      <dd className="text-[#52616B]">
                        {summary.lastActiveAt ?? tr(lang, 'Unavailable in prototype', 'Indisponible dans le prototype')}
                      </dd>
                    </div>
                  </dl>

                  <p className="rounded border border-[#E6ECEF] bg-[#F8FBFC] p-2.5 text-[11px] text-[#52616B]">
                    {tr(
                      lang,
                      'Minimum-necessary view: Work Passport contents, employment, education, skills, documents, applications, and private contact details are intentionally excluded. Routine maintenance stays in the individual’s personal workspace.',
                      'Vue minimale nécessaire : le contenu du passeport, les expériences, diplômes, compétences, documents, candidatures et coordonnées privées sont exclus. L’entretien courant reste dans l’espace personnel.'
                    )}
                  </p>

                  {/* Contextual operational support cases */}
                  <div className="space-y-2 border-t border-[#E6ECEF] pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-[#101820]">
                        {tr(lang, 'Operational support cases', 'Dossiers d’assistance')}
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
                        {tr(lang, 'No linked support cases in synthetic fixture.', 'Aucun dossier lié dans les données synthétiques.')}
                      </p>
                    ) : (
                      <ul className="divide-y divide-[#E6ECEF] rounded border border-[#E6ECEF] text-xs">
                        {summary.supportCases.map((c) => (
                          <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2">
                            <span className="font-mono text-[#101820]">
                              {c.id} <span className="font-sans text-[#52616B]">· {c.category} · {c.createdAt}</span>
                            </span>
                            <StatusBadge tone={c.status === 'resolved' ? 'ok' : c.status === 'escalated' ? 'danger' : 'warn'}>
                              {c.status}
                            </StatusBadge>
                          </li>
                        ))}
                      </ul>
                    )}
                    {summary.permissions.canViewSupport && (
                      <button
                        type="button"
                        onClick={() => onNavigate({ area: 'existing', legacyTab: 'support' })}
                        className="text-xs font-medium text-[#176480] hover:underline"
                      >
                        {tr(
                          lang,
                          'Open Support cases tool (entity-scoped deep link deferred) →',
                          'Ouvrir l’outil Assistance (lien direct par compte reporté) →'
                        )}
                      </button>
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
