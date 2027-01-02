// COU-OP-ADM-001: Five-tab Administration workspace (experience prototype).
// Follows the accepted Trust & Safety / Operations / Commercial design pattern and
// Founder-approved illustrative layout: compact heading, 5 tabs, 2x2 Summary indicators,
// genuine-risk Needs attention, contextual intentional states, and task-focused tabs.
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronRight,
  History,
  KeyRound,
  Settings,
  Shield,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { DemoState, Language, PersonaId } from '../../domain/types';
import { canOperate, getOperatorOperations, type OperatorCommand } from '../../domain/operator';
import { getExtendedOperations, ROLE_PERMISSIONS, type StaffRole } from '../../domain/operatorExtended';
import type { OperatorRoute } from '../../domain/operatorNavigation';
import {
  ADMIN_AUDIT_CATEGORY_LABELS,
  ADMIN_AUDIT_COMBINED_FILTER_LABEL,
  ADMIN_ROLE_LABELS,
  ADMIN_SUMMARY_TAB,
  ADMIN_TABS,
  DEFERRED_PLATFORM_POLICIES,
  getPermittedAdminTabs,
  getPermittedAdminViewTabs,
  matchesAdminAuditCategoryFilter,
  projectAdminAuditEntries,
  projectAdminIntentionalStates,
  projectAdminInvitations,
  projectAdminNeedsAttention,
  projectAdminOperators,
  projectAdminRoleComparison,
  projectAdminSummaryCards,
  type AdminAuditCategory,
  type AdminAuditCategoryFilter,
  type AdminAuditEntryDTO,
  type AdminSummaryCardId,
  type AdminViewTabId,
} from '../../domain/operatorAdmin';
import { NoticeConfig, OnboardingPauseConfig } from '../OperatorServicePanels';
import {
  L as tr,
  Notice,
  StatusBadge,
  btnCls,
  btnSecondaryCls,
  inputCls,
  mutedCls,
  panelCls,
  tinyCls,
} from '../OperatorShared';
import {
  AREA_LABELS,
  AdminInviteOperatorPanel,
  AdminInvitationDetail,
  AdminOperatorDetail,
  PERMISSION_LABELS,
} from './AdminTeamPanels';

function SummaryCardIcon({ id }: { id: AdminSummaryCardId }) {
  const cls = 'h-4 w-4 text-[#52616B]';
  switch (id) {
    case 'active_operators':
    case 'pending_invitations':
      return <Users className={cls} aria-hidden="true" />;
    case 'role_templates':
      return <Shield className={cls} aria-hidden="true" />;
    case 'delegated_exceptions':
      return <KeyRound className={cls} aria-hidden="true" />;
    case 'platform_settings':
      return <Settings className={cls} aria-hidden="true" />;
    case 'admin_activity':
      return <History className={cls} aria-hidden="true" />;
  }
}

export function OperatorAdminWorkspace({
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
  tab?: AdminViewTabId;
  selectedRef?: string;
  message: { text: string; tone: 'info' | 'warn' } | null;
  onSelect: (tab: AdminViewTabId, ref?: string) => void;
  onNavigate: (route: OperatorRoute) => void;
  onCommand: (command: OperatorCommand) => boolean;
}) {
  const [teamQuery, setTeamQuery] = useState('');
  const [teamRoleFilter, setTeamRoleFilter] = useState<'all' | StaffRole>('all');
  const [teamStatusFilter, setTeamStatusFilter] = useState<'all' | 'active' | 'suspended' | 'pending_invite' | 'exceptions'>('all');
  const [inviteOpen, setInviteOpen] = useState(false);

  const [roleLens, setRoleLens] = useState<'matrix' | 'exceptions'>('matrix');

  const [auditQuery, setAuditQuery] = useState('');
  const [auditScopeFilter, setAuditScopeFilter] = useState('all');
  const [auditActorFilter, setAuditActorFilter] = useState('all');
  const [auditCategoryFilter, setAuditCategoryFilter] = useState<AdminAuditCategoryFilter>('all');
  const [auditPage, setAuditPage] = useState(1);

  const permitted = useMemo(() => getPermittedAdminTabs(state, actor), [state, actor]);
  const viewTabs = useMemo(() => getPermittedAdminViewTabs(state, actor), [state, actor]);
  const activeTab: AdminViewTabId = tab && viewTabs.includes(tab) ? tab : viewTabs[0] ?? 'summary';

  const summaryCards = useMemo(() => projectAdminSummaryCards(state, actor), [state, actor]);
  const attentionItems = useMemo(() => projectAdminNeedsAttention(state, actor), [state, actor]);
  const intentionalStates = useMemo(() => projectAdminIntentionalStates(state, actor), [state, actor]);
  const operators = useMemo(() => projectAdminOperators(state, actor), [state, actor]);
  const invitations = useMemo(() => projectAdminInvitations(state, actor), [state, actor]);
  const roleComparison = useMemo(() => projectAdminRoleComparison(state, actor), [state, actor]);
  const auditEntries = useMemo(() => projectAdminAuditEntries(state, actor), [state, actor]);

  const canManageOperators = canOperate(state, actor, 'operators.manage');
  const canViewAudit = canOperate(state, actor, 'audit.view');
  const canViewCommercial = canOperate(state, actor, 'commercial.view');
  const canViewOpsNotices = canOperate(state, actor, 'configuration.view');

  const allTabDefs: { id: AdminViewTabId; label: { en: string; fr: string } }[] = [
    ADMIN_SUMMARY_TAB,
    ...ADMIN_TABS.filter((t) => permitted.includes(t.id)),
  ];

  const openTab = (next: AdminViewTabId, opts?: { ref?: string; teamFilter?: string; auditCategory?: AdminAuditCategoryFilter }) => {
    setInviteOpen(false);
    if (opts?.teamFilter) {
      setTeamStatusFilter(opts.teamFilter as typeof teamStatusFilter);
    } else if (next === 'team' && !opts?.ref) {
      setTeamStatusFilter('all');
    }
    if (opts?.auditCategory) {
      setAuditCategoryFilter(opts.auditCategory);
      setAuditPage(1);
    }
    onSelect(next, opts?.ref);
  };

  // Team filtering
  const teamQ = teamQuery.trim().toLowerCase();
  const filteredOperators = operators.filter((o) => {
    if (teamStatusFilter === 'pending_invite') return false;
    if (teamStatusFilter === 'active' && !o.enabled) return false;
    if (teamStatusFilter === 'suspended' && o.enabled) return false;
    if (teamStatusFilter === 'exceptions' && o.isTemplateMatch) return false;
    if (teamRoleFilter !== 'all' && o.role !== teamRoleFilter) return false;
    if (!teamQ) return true;
    return [o.id, o.displayName, o.headlineEn, o.headlineFr, o.role].join(' ').toLowerCase().includes(teamQ);
  });

  const filteredInvitations = invitations.filter((inv) => {
    if (teamStatusFilter === 'active' || teamStatusFilter === 'suspended' || teamStatusFilter === 'exceptions') {
      return false;
    }
    if (teamRoleFilter !== 'all' && inv.role !== teamRoleFilter) return false;
    if (!teamQ) return true;
    return [inv.id, inv.displayName, inv.syntheticEmail, inv.role].join(' ').toLowerCase().includes(teamQ);
  });

  const selectedOperator = activeTab === 'team' && selectedRef
    ? operators.find((o) => o.id === selectedRef) ?? null
    : null;
  const selectedInvitation = activeTab === 'team' && selectedRef
    ? invitations.find((i) => i.id === selectedRef) ?? null
    : null;

  // Audit filtering (strictly over already-redacted projected entries)
  const auditScopes = Array.from(new Set(auditEntries.map((a) => a.scope))).sort();
  const auditActors = Array.from(new Set(auditEntries.map((a) => a.actorName))).sort();
  const auditQ = auditQuery.trim().toLowerCase();
  const filteredAudit = auditEntries
    .filter((a) => auditScopeFilter === 'all' || a.scope === auditScopeFilter)
    .filter((a) => auditActorFilter === 'all' || a.actorName === auditActorFilter)
    .filter((a) => matchesAdminAuditCategoryFilter(a, auditCategoryFilter))
    .filter((a) => {
      if (!auditQ) return true;
      return [a.id, a.action, a.target, a.targetDisplay, a.scope, a.reason, a.detail ?? '', a.actorName, a.category]
        .join(' ')
        .toLowerCase()
        .includes(auditQ);
    });
  const auditPageSize = 10;
  const auditTotalPages = Math.max(1, Math.ceil(filteredAudit.length / auditPageSize));
  const auditSafePage = Math.min(auditPage, auditTotalPages);
  const auditPageItems = filteredAudit.slice((auditSafePage - 1) * auditPageSize, auditSafePage * auditPageSize);
  const selectedAudit: AdminAuditEntryDTO | null =
    activeTab === 'audit' && selectedRef ? auditEntries.find((a) => a.id === selectedRef) ?? null : null;

  const recentAdminActivity = canViewAudit
    ? auditEntries
        .filter((e) => matchesAdminAuditCategoryFilter(e, 'admin_platform'))
        .slice(0, 4)
    : [];

  const ext = getExtendedOperations(state);
  const ops = getOperatorOperations(state);
  const panelProps = { state, lang, actor, execute: onCommand };
  const roleKeys = Object.keys(ROLE_PERMISSIONS) as StaffRole[];

  return (
    <div className="space-y-4 rounded-xl border border-[#D9E0E3] bg-white p-4 sm:p-6" data-testid="operator-admin-workspace">
      {/* Compact heading matching reference layout */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#101820]" aria-hidden="true" />
            <h2 className="text-xl font-semibold text-[#101820]">
              {tr(lang, 'Administration', 'Administration')}
            </h2>
          </div>
          <p className="mt-1 text-sm text-[#52616B]">
            {tr(
              lang,
              'Manage the internal platform team, access and administrative controls.',
              'Gérez l’équipe interne de la plateforme, les accès et les contrôles administratifs.'
            )}
          </p>
        </div>
        <button
          type="button"
          className={btnSecondaryCls}
          onClick={() => onNavigate({ area: 'existing', legacyTab: permitted.includes('team') ? 'operators' : permitted.includes('settings') ? 'configuration' : 'audit' })}
        >
          {tr(lang, 'Open Existing tools', 'Ouvrir Outils existants')}
        </button>
      </div>

      {/* Five-tab horizontal navigation */}
      <nav
        aria-label={tr(lang, 'Administration tabs', 'Onglets d’administration')}
        className="flex gap-1 overflow-x-auto border-b border-[#E6ECEF] pb-2"
      >
        {allTabDefs.map((t) => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => openTab(t.id)}
              className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#F0F3F5] text-[#101820]'
                  : 'text-[#52616B] hover:bg-[#F8FAFB] hover:text-[#101820]'
              }`}
            >
              {tr(lang, t.label.en, t.label.fr)}
            </button>
          );
        })}
      </nav>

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

      {/* TAB 1: SUMMARY */}
      {activeTab === 'summary' && (
        <div className="space-y-6" data-testid="admin-tab-summary">
          <div className="grid gap-3 sm:grid-cols-2">
            {summaryCards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() =>
                  openTab(card.targetTab, {
                    teamFilter: card.targetTab === 'team' ? card.targetFilter : undefined,
                    auditCategory: card.targetTab === 'audit' && card.targetFilter ? (card.targetFilter as AdminAuditCategoryFilter) : undefined,
                  })
                }
                className="flex flex-col justify-between rounded-xl border border-[#D9E0E3] bg-white p-4 text-left transition-colors hover:border-[#176480] hover:bg-[#F8FBFC]"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm text-[#52616B]">
                    {tr(lang, card.label.en, card.label.fr)}
                  </span>
                  <SummaryCardIcon id={card.id} />
                </div>
                <strong className="mt-2 block text-3xl font-semibold tabular-nums text-[#101820]">
                  {card.value}
                </strong>
                <span className={`mt-1.5 block ${tinyCls}`}>
                  {tr(lang, card.hint.en, card.hint.fr)}
                </span>
              </button>
            ))}
          </div>

          {/* Needs attention — genuine risks & review items only (ADM-R01) */}
          {permitted.includes('team') && (
            <section className="space-y-2 border-t border-[#E6ECEF] pt-5" data-testid="admin-needs-attention">
              <h3 className="text-base font-semibold text-[#101820]">
                {tr(lang, 'Needs attention', 'À traiter')}
              </h3>
              {attentionItems.length === 0 ? (
                <p className={mutedCls}>
                  {tr(
                    lang,
                    'No unresolved administrative continuity risks or review items.',
                    'Aucun risque de continuité administrative ni élément de revue non résolu.'
                  )}
                </p>
              ) : (
                <div className="divide-y divide-[#E6ECEF]">
                  {attentionItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        openTab(item.targetTab, {
                          ref: item.targetRef,
                          teamFilter: item.targetFilter,
                        })
                      }
                      className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-[#F8FAFB]"
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <AlertTriangle
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            item.severity === 'risk'
                              ? 'text-[#B42318]'
                              : 'text-[#B54708]'
                          }`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#101820]">
                            {tr(lang, item.title.en, item.title.fr)}
                          </p>
                          <p className="mt-0.5 text-xs text-[#52616B]">
                            {tr(lang, item.summary.en, item.summary.fr)}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#52616B]" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Contextual intentional states (separate from Needs attention) */}
          {intentionalStates.length > 0 && (
            <section className="space-y-2 border-t border-[#E6ECEF] pt-5" data-testid="admin-intentional-states">
              <h3 className="text-sm font-semibold text-[#101820]">
                {tr(lang, 'Current administrative state', 'État administratif actuel')}
              </h3>
              <p className={tinyCls}>
                {tr(
                  lang,
                  'Intentional settings and deliberate restrictions are shown for context and are not automatically flagged as risks.',
                  'Les paramètres intentionnels et restrictions délibérées sont affichés à titre contextuel sans être signalés comme risques.'
                )}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {intentionalStates.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openTab(item.targetTab)}
                    className="rounded-lg border border-[#E6ECEF] bg-[#F8FAFB] p-3 text-left hover:border-[#176480]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#52616B]">
                        {tr(lang, item.label.en, item.label.fr)}
                      </span>
                      <StatusBadge tone="neutral">{tr(lang, item.value.en, item.value.fr)}</StatusBadge>
                    </div>
                    <p className={`mt-1 ${tinyCls}`}>{tr(lang, item.note.en, item.note.fr)}</p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Recent administrative activity */}
          {canViewAudit && (
            <section className="space-y-2 border-t border-[#E6ECEF] pt-5" data-testid="admin-recent-activity">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-[#101820]">
                  {tr(lang, 'Recent administrative activity', 'Activité administrative récente')}
                </h3>
                <button
                  type="button"
                  className="text-xs font-medium text-[#176480] hover:underline"
                  onClick={() => openTab('audit', { auditCategory: 'admin_platform' })}
                >
                  {tr(lang, 'View audit log →', 'Voir le journal d’audit →')}
                </button>
              </div>
              {recentAdminActivity.length === 0 ? (
                <div className="flex items-start gap-2.5 py-2 text-sm text-[#52616B]">
                  <History className="mt-0.5 h-4 w-4 shrink-0 text-[#52616B]" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-[#101820]">
                      {tr(lang, 'No administrative changes recorded yet', 'Aucune modification administrative enregistrée')}
                    </p>
                    <p className="mt-0.5 text-xs text-[#52616B]">
                      {tr(
                        lang,
                        'Changes made in Operator team or Platform settings will appear here with actor, reason and timestamp.',
                        'Les modifications apportées dans Équipe opérateur ou Paramètres apparaîtront ici avec acteur, motif et horodatage.'
                      )}
                    </p>
                  </div>
                </div>
              ) : (
                <ul className="divide-y divide-[#E6ECEF]">
                  {recentAdminActivity.map((entry) => (
                    <li key={entry.id}>
                      <button
                        type="button"
                        onClick={() => openTab('audit', { ref: entry.id })}
                        className="flex w-full items-start justify-between gap-3 py-2.5 text-left hover:bg-[#F8FAFB]"
                      >
                        <div className="flex items-start gap-2.5">
                          <History className="mt-0.5 h-4 w-4 shrink-0 text-[#52616B]" aria-hidden="true" />
                          <div>
                            <p className="text-sm font-medium text-[#101820]">{entry.action}</p>
                            <p className="text-xs text-[#52616B]">
                              {entry.actorName} · {entry.redacted ? tr(lang, 'Restricted record', 'Enregistrement restreint') : entry.targetDisplay} · {entry.date} {entry.time}
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-[#52616B]" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <p className={tinyCls}>
            {tr(
              lang,
              'Synthetic prototype experience — browser-local demo state, not live platform telemetry or production access control.',
              'Expérience prototype synthétique — état local de démo, sans télémétrie ni contrôle d’accès de production.'
            )}
          </p>
        </div>
      )}

      {/* TAB 2: OPERATOR TEAM */}
      {activeTab === 'team' && permitted.includes('team') && (
        <div className="space-y-4" data-testid="admin-tab-team">
          {inviteOpen && canManageOperators && (
            <AdminInviteOperatorPanel
              state={state}
              actor={actor}
              lang={lang}
              onCommand={onCommand}
              onClose={() => setInviteOpen(false)}
            />
          )}

          {selectedOperator ? (
            <AdminOperatorDetail
              key={`${selectedOperator.id}-${selectedOperator.role}-${selectedOperator.enabled}-${selectedOperator.permissions.join('|')}-${selectedOperator.updatedAt ?? ''}`}
              operator={selectedOperator}
              state={state}
              actor={actor}
              lang={lang}
              onCommand={onCommand}
              onBack={() => onSelect('team', undefined)}
            />
          ) : selectedInvitation ? (
            <AdminInvitationDetail
              invitation={selectedInvitation}
              state={state}
              lang={lang}
              onBack={() => onSelect('team', undefined)}
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-[#101820]">
                    {tr(lang, 'Operator team', 'Équipe opérateur')}
                  </h3>
                  <p className={tinyCls}>
                    {tr(
                      lang,
                      'Canonical internal operator directory. Pending invitations are isolated and do not grant access or count as active operators.',
                      'Annuaire canonique des opérateurs internes. Les invitations en attente sont isolées et n’accordent aucun accès.'
                    )}
                  </p>
                </div>
                {canManageOperators && !inviteOpen && (
                  <button
                    type="button"
                    className={btnCls}
                    onClick={() => setInviteOpen(true)}
                  >
                    {tr(lang, 'Invite internal operator', 'Inviter un opérateur interne')}
                  </button>
                )}
              </div>

              <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_170px_190px]">
                <input
                  className={`${inputCls} w-full`}
                  aria-label={tr(lang, 'Search operators', 'Rechercher des opérateurs')}
                  placeholder={tr(lang, 'Search name, email or ID…', 'Rechercher nom, e-mail ou identifiant…')}
                  value={teamQuery}
                  onChange={(e) => setTeamQuery(e.target.value)}
                />
                <select
                  className={`${inputCls} w-full`}
                  aria-label={tr(lang, 'Filter by role', 'Filtrer par rôle')}
                  value={teamRoleFilter}
                  onChange={(e) => setTeamRoleFilter(e.target.value as typeof teamRoleFilter)}
                >
                  <option value="all">{tr(lang, 'All roles', 'Tous les rôles')}</option>
                  {roleKeys.map((r) => (
                    <option key={r} value={r}>
                      {tr(lang, ADMIN_ROLE_LABELS[r].en, ADMIN_ROLE_LABELS[r].fr)}
                    </option>
                  ))}
                </select>
                <select
                  className={`${inputCls} w-full`}
                  aria-label={tr(lang, 'Filter by status', 'Filtrer par statut')}
                  value={teamStatusFilter}
                  onChange={(e) => setTeamStatusFilter(e.target.value as typeof teamStatusFilter)}
                >
                  <option value="all">{tr(lang, 'All statuses', 'Tous les statuts')}</option>
                  <option value="active">{tr(lang, 'Active', 'Actif')}</option>
                  <option value="suspended">{tr(lang, 'Suspended', 'Suspendu')}</option>
                  <option value="pending_invite">{tr(lang, 'Pending invitations', 'Invitations en attente')}</option>
                  <option value="exceptions">{tr(lang, 'Delegated exceptions', 'Exceptions déléguées')}</option>
                </select>
              </div>

              <div className="overflow-x-auto rounded-lg border border-[#D9E0E3]">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="border-b border-[#D9E0E3] bg-[#F8FAFB] text-xs font-semibold text-[#52616B]">
                    <tr>
                      <th className="px-3 py-2.5">{tr(lang, 'Operator', 'Opérateur')}</th>
                      <th className="px-3 py-2.5">{tr(lang, 'Role', 'Rôle')}</th>
                      <th className="px-3 py-2.5">{tr(lang, 'Status', 'Statut')}</th>
                      <th className="px-3 py-2.5">{tr(lang, 'Access profile', 'Profil d’accès')}</th>
                      <th className="px-3 py-2.5 text-right">{tr(lang, 'Action', 'Action')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6ECEF]">
                    {filteredOperators.map((op) => (
                      <tr key={op.id} className="hover:bg-[#F8FAFB]">
                        <td className="px-3 py-2.5">
                          <div className="font-medium text-[#101820]">
                            {op.displayName}{' '}
                            {op.isSelf && (
                              <span className="ml-1 text-[11px] font-normal text-[#52616B]">
                                ({tr(lang, 'You', 'Vous')})
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#52616B]">{op.id}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          {tr(lang, ADMIN_ROLE_LABELS[op.role].en, ADMIN_ROLE_LABELS[op.role].fr)}
                        </td>
                        <td className="px-3 py-2.5">
                          <StatusBadge tone={op.enabled ? 'ok' : 'danger'}>
                            {op.enabled ? tr(lang, 'Active', 'Actif') : tr(lang, 'Suspended', 'Suspendu')}
                          </StatusBadge>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="text-xs text-[#101820]">
                            {op.isTemplateMatch
                              ? tr(lang, 'Role template', 'Modèle de rôle')
                              : tr(lang, 'Delegated exception', 'Exception déléguée')}
                          </span>
                          <span className="block text-[11px] text-[#52616B]">
                            {op.permissions.length} {tr(lang, 'permissions', 'autorisations')}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            className={btnSecondaryCls}
                            onClick={() => onSelect('team', op.id)}
                          >
                            {tr(lang, 'Inspect', 'Examiner')}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredInvitations.map((inv) => (
                      <tr key={inv.id} className="bg-[#FDFBF7] hover:bg-[#FDF4E7]/60">
                        <td className="px-3 py-2.5">
                          <div className="font-medium text-[#101820]">{inv.displayName}</div>
                          <div className="text-xs text-[#52616B]">
                            {inv.syntheticEmail} · {inv.id}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          {tr(lang, ADMIN_ROLE_LABELS[inv.role].en, ADMIN_ROLE_LABELS[inv.role].fr)}
                        </td>
                        <td className="px-3 py-2.5">
                          <StatusBadge tone="warn">
                            {tr(lang, 'Pending invitation', 'Invitation en attente')}
                          </StatusBadge>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="text-xs text-[#8A4B00]">
                            {tr(lang, 'No active access (simulated)', 'Aucun accès actif (simulé)')}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            className={btnSecondaryCls}
                            onClick={() => onSelect('team', inv.id)}
                          >
                            {tr(lang, 'Inspect', 'Examiner')}
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredOperators.length === 0 && filteredInvitations.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-3 py-6 text-center text-sm text-[#52616B]">
                          {tr(
                            lang,
                            'No operators or invitations match the current filters.',
                            'Aucun opérateur ni aucune invitation ne correspond aux filtres.'
                          )}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 3: ROLES & PERMISSIONS (ADM-R04 dynamic templates) */}
      {activeTab === 'roles' && permitted.includes('roles') && roleComparison && (
        <div className="space-y-4" data-testid="admin-tab-roles">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#101820]">
                {tr(lang, 'Roles & permissions', 'Rôles et autorisations')}
              </h3>
              <p className={tinyCls}>
                {tr(
                  lang,
                  `Read-only reference derived from ${roleComparison.roles.length} canonical role templates, ${roleComparison.totalPermissionKeys} permission keys and ${roleComparison.totalGroups} groups. Individual access changes live in Operator team.`,
                  `Référence en lecture seule issue de ${roleComparison.roles.length} modèles de rôles canoniques, ${roleComparison.totalPermissionKeys} clés et ${roleComparison.totalGroups} groupes. Les modifications individuelles se font dans Équipe opérateur.`
                )}
              </p>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                className={roleLens === 'matrix' ? btnCls : btnSecondaryCls}
                onClick={() => setRoleLens('matrix')}
              >
                {tr(lang, 'Template matrix', 'Matrice des modèles')}
              </button>
              <button
                type="button"
                className={roleLens === 'exceptions' ? btnCls : btnSecondaryCls}
                onClick={() => setRoleLens('exceptions')}
              >
                {tr(lang, `Delegated exceptions (${roleComparison.exceptions.length})`, `Exceptions (${roleComparison.exceptions.length})`)}
              </button>
            </div>
          </div>

          <Notice tone="neutral">
            <strong>{tr(lang, 'Viewing vs performing actions:', 'Lecture vs action :')}</strong>{' '}
            {tr(
              lang,
              'Read permissions (*.view) allow inspecting records only. Action permissions allow audited changes. Customer workspace permissions are managed separately inside customer workspaces and Organisation 360.',
              'Les autorisations de lecture (*.view) permettent uniquement la consultation. Les autorisations d’action permettent des modifications auditées. Les droits d’espace client sont gérés séparément.'
            )}
          </Notice>

          {/* Dynamic responsive role template overview grid */}
          <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
            {roleComparison.roles.map((r) => (
              <div key={r.role} className="rounded-lg border border-[#D9E0E3] bg-[#F8FAFB] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-sm text-[#101820]">
                    {tr(lang, r.label.en, r.label.fr)}
                  </strong>
                  <StatusBadge tone="neutral">
                    {r.permissions.length} / {roleComparison.totalPermissionKeys}
                  </StatusBadge>
                </div>
                <p className={`mt-1.5 ${tinyCls}`}>{tr(lang, r.description.en, r.description.fr)}</p>
                <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] text-[#52616B]">
                  <span>
                    <strong className="text-[#176480]">{r.readCount}</strong> {tr(lang, 'read', 'lecture')}
                  </span>
                  <span>·</span>
                  <span>
                    <strong className="text-[#8A4B00]">{r.actionCount}</strong> {tr(lang, 'action', 'action')}
                  </span>
                  <span>·</span>
                  <span>
                    {r.assignedOperatorCount} {tr(lang, 'assigned', 'assigné(s)')}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {roleLens === 'matrix' ? (
            <div className="overflow-x-auto rounded-lg border border-[#D9E0E3]">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="border-b border-[#D9E0E3] bg-[#F8FAFB] font-semibold text-[#52616B]">
                  <tr>
                    <th className="px-3 py-2.5">{tr(lang, 'Area & permission', 'Domaine et autorisation')}</th>
                    <th className="px-3 py-2.5">{tr(lang, 'Kind', 'Type')}</th>
                    {roleComparison.roles.map((r) => (
                      <th key={r.role} className="px-3 py-2.5 text-center">
                        {tr(lang, r.label.en, r.label.fr)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6ECEF]">
                  {roleComparison.groups.map((group) =>
                    [...group.read.map((p) => ({ p, kind: 'read' as const })), ...group.action.map((p) => ({ p, kind: 'action' as const }))].map(
                      ({ p, kind }, idx) => (
                        <tr key={p} className="hover:bg-[#F8FAFB]">
                          <td className="px-3 py-2">
                            {idx === 0 && (
                              <span className="mr-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#52616B]">
                                {tr(lang, ...(AREA_LABELS[group.area] ?? [group.area, group.area]))}
                              </span>
                            )}
                            <span className="block text-[#101820]">
                              {tr(lang, ...PERMISSION_LABELS[p])}
                            </span>
                            <span className="font-mono text-[10px] text-[#52616B]">{p}</span>
                          </td>
                          <td className="px-3 py-2">
                            <span className={`font-medium ${kind === 'read' ? 'text-[#176480]' : 'text-[#8A4B00]'}`}>
                              {kind === 'read' ? tr(lang, 'Read', 'Lecture') : tr(lang, 'Action', 'Action')}
                            </span>
                          </td>
                          {roleComparison.roles.map((r) => {
                            const has = r.permissions.includes(p);
                            return (
                              <td key={r.role} className="px-3 py-2 text-center">
                                {has ? (
                                  <span className="inline-block rounded bg-[#EEF6FA] px-2 py-0.5 font-semibold text-[#176480]">
                                    ✓
                                  </span>
                                ) : (
                                  <span className="text-[#B8C4CA]">—</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      )
                    )
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <section className="rounded-lg border border-[#D9E0E3] p-4">
              <h4 className="text-sm font-semibold text-[#101820]">
                {tr(lang, 'Operators with delegated access exceptions', 'Opérateurs avec exceptions d’accès délégués')}
              </h4>
              {roleComparison.exceptions.length === 0 ? (
                <p className={`mt-2 ${mutedCls}`}>
                  {tr(
                    lang,
                    'All operators currently match their assigned role template exactly.',
                    'Tous les opérateurs correspondent exactement à leur modèle de rôle.'
                  )}
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-[#E6ECEF]">
                  {roleComparison.exceptions.map((op) => (
                    <li key={op.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                      <div>
                        <strong className="text-[#101820]">{op.displayName}</strong>{' '}
                        <span className="text-xs text-[#52616B]">
                          · {tr(lang, ADMIN_ROLE_LABELS[op.role].en, ADMIN_ROLE_LABELS[op.role].fr)} · +{op.addedPermissions.length} / -{op.removedPermissions.length}
                        </span>
                      </div>
                      <button
                        type="button"
                        className={btnSecondaryCls}
                        onClick={() => openTab('team', { ref: op.id })}
                      >
                        {tr(lang, 'Manage in Operator team', 'Gérer dans Équipe opérateur')}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <p className={tinyCls}>
            {tr(
              lang,
              'Sensitive action boundaries: no self-modification, no granting permissions you do not hold, and no disabling or demoting the last enabled administrator.',
              'Limites des actions sensibles : aucune auto-modification, aucun octroi d’autorisation non détenue et protection du dernier administrateur actif.'
            )}
          </p>
        </div>
      )}

      {/* TAB 4: PLATFORM SETTINGS (D-A04) */}
      {activeTab === 'settings' && permitted.includes('settings') && (
        <div className="space-y-4" data-testid="admin-tab-settings">
          <div>
            <h3 className="text-base font-semibold text-[#101820]">
              {tr(lang, 'Platform settings', 'Paramètres de la plateforme')}
            </h3>
            <p className={tinyCls}>
              {tr(
                lang,
                'Reuses the two existing canonical settings. All changes are prototype simulations requiring a reason and explicit confirmation.',
                'Réutilise les deux paramètres canoniques existants. Toute modification est une simulation exigeant un motif et une confirmation.'
              )}
            </p>
          </div>

          <section className={panelCls}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-semibold text-[#101820]">
                {tr(lang, 'Partner batch onboarding', 'Intégration des lots partenaires')}
              </h4>
              <StatusBadge tone="neutral">
                {ext.partnerOnboardingPaused ? tr(lang, 'Paused', 'En pause') : tr(lang, 'Enabled', 'Activée')}
              </StatusBadge>
            </div>
            <div className="mt-3">
              <OnboardingPauseConfig key={`adm-onboarding-${ext.partnerOnboardingPaused}`} {...panelProps} />
            </div>
          </section>

          <section className={panelCls}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-semibold text-[#101820]">
                {tr(lang, 'Platform maintenance notice', 'Avis de maintenance de la plateforme')}
              </h4>
              <StatusBadge tone="neutral">
                {ops.maintenanceNotice ? tr(lang, 'Visible', 'Visible') : tr(lang, 'Hidden', 'Masqué')}
              </StatusBadge>
            </div>
            <p className={`mt-1 ${tinyCls}`}>
              {tr(
                lang,
                'Distinct from simulated service notices managed under Operations → Service notices.',
                'Distinct des avis de service simulés gérés dans Opérations → Avis de service.'
              )}
            </p>
            <div className="mt-3">
              <NoticeConfig key={`adm-notice-${ops.maintenanceNotice}`} {...panelProps} />
            </div>
          </section>

          {/* Cross-area pointers */}
          <div className="flex flex-wrap gap-2">
            {canViewOpsNotices && (
              <button
                type="button"
                className={btnSecondaryCls}
                onClick={() => onNavigate({ area: 'operations', opsTab: 'notices' })}
              >
                {tr(lang, 'Open Operations → Service notices', 'Ouvrir Opérations → Avis de service')}
              </button>
            )}
            {canViewCommercial && (
              <button
                type="button"
                className={btnSecondaryCls}
                onClick={() => onNavigate({ area: 'commercial', commercialTab: 'destinations' })}
              >
                {tr(lang, 'Payment destinations (in Commercial)', 'Destinations de paiement (dans Commercial)')}
              </button>
            )}
          </div>

          {/* Read-only deferred platform policies */}
          <section className="space-y-2 border-t border-[#E6ECEF] pt-4" data-testid="admin-deferred-policies">
            <h4 className="text-sm font-semibold text-[#101820]">
              {tr(lang, 'Deferred platform policies (informational only)', 'Politiques plateforme reportées (informatif)')}
            </h4>
            <p className={tinyCls}>
              {tr(
                lang,
                'These policies belong to production engineering. No unapproved values or inactive controls are presented.',
                'Ces politiques relèvent de l’ingénierie de production. Aucune valeur non approuvée ni contrôle fictif n’est présenté.'
              )}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {DEFERRED_PLATFORM_POLICIES.map((policy) => (
                <div key={policy.id} className="rounded-lg border border-[#E6ECEF] bg-[#F8FAFB] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-xs text-[#101820]">
                      {tr(lang, policy.title.en, policy.title.fr)}
                    </strong>
                    <StatusBadge tone="neutral">
                      {tr(lang, policy.statusLabel.en, policy.statusLabel.fr)}
                    </StatusBadge>
                  </div>
                  <p className={`mt-1 ${tinyCls}`}>
                    {tr(lang, policy.description.en, policy.description.fr)}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: AUDIT & ACTIVITY (ADM-R03 privacy-safe) */}
      {activeTab === 'audit' && permitted.includes('audit') && (
        <div className="space-y-4" data-testid="admin-tab-audit">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-[#101820]">
                {tr(lang, 'Audit & activity', 'Audit et activité')}
              </h3>
              <p className={tinyCls}>
                {tr(
                  lang,
                  'Canonical operator console audit trail. Holding audit.view does not grant access to restricted target details from other workspaces. Denied commands are not comprehensively logged by the current prototype.',
                  'Journal canonique de la console opérateur. Détenir audit.view ne donne pas accès aux détails restreints d’autres espaces. Les commandes refusées ne sont pas journalisées de manière exhaustive.'
                )}
              </p>
            </div>
            {canViewCommercial && (
              <button
                type="button"
                className={btnSecondaryCls}
                onClick={() => onNavigate({ area: 'commercial', commercialTab: 'summary' })}
              >
                {tr(lang, 'Commercial history →', 'Historique Commercial →')}
              </button>
            )}
          </div>

          {selectedAudit ? (
            <section className={panelCls} data-testid="admin-audit-detail">
              <button
                type="button"
                className="text-xs font-medium text-[#176480] hover:underline"
                onClick={() => onSelect('audit', undefined)}
              >
                ← {tr(lang, 'Back to audit log', 'Retour au journal d’audit')}
              </button>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-lg font-semibold text-[#101820]">{selectedAudit.action}</h4>
                <div className="flex items-center gap-1.5">
                  {selectedAudit.redacted && (
                    <StatusBadge tone="warn">
                      {tr(lang, 'Restricted details', 'Détails restreints')}
                    </StatusBadge>
                  )}
                  <StatusBadge tone="ok">{tr(lang, 'Completed', 'Terminé')}</StatusBadge>
                </div>
              </div>
              <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-[#52616B]">{tr(lang, 'Actor', 'Acteur')}</dt>
                  <dd className="font-medium text-[#101820]">{selectedAudit.actorName}</dd>
                </div>
                <div>
                  <dt className="text-[#52616B]">{tr(lang, 'Target', 'Cible')}</dt>
                  <dd className="font-medium text-[#101820]">
                    {selectedAudit.redacted
                      ? tr(lang, 'Restricted record', 'Enregistrement restreint')
                      : selectedAudit.targetDisplay}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#52616B]">{tr(lang, 'Area', 'Domaine')}</dt>
                  <dd className="font-medium text-[#101820]">
                    {tr(
                      lang,
                      ADMIN_AUDIT_CATEGORY_LABELS[selectedAudit.category].en,
                      ADMIN_AUDIT_CATEGORY_LABELS[selectedAudit.category].fr
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#52616B]">{tr(lang, 'Timestamp', 'Horodatage')}</dt>
                  <dd className="font-medium text-[#101820]">
                    {selectedAudit.date} {selectedAudit.time}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#52616B]">{tr(lang, 'Scope', 'Portée')}</dt>
                  <dd className="font-mono text-[#101820]">{selectedAudit.scope}</dd>
                </div>
                <div>
                  <dt className="text-[#52616B]">{tr(lang, 'Outcome', 'Résultat')}</dt>
                  <dd className="font-medium text-[#101820]">{tr(lang, 'completed', 'terminé')}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-[#52616B]">{tr(lang, 'Reason', 'Motif')}</dt>
                  <dd className="font-medium text-[#101820]">
                    {selectedAudit.redacted
                      ? tr(
                          lang,
                          `Details require ${selectedAudit.requiredReadPermission} permission.`,
                          `Les détails requièrent l’autorisation ${selectedAudit.requiredReadPermission}.`
                        )
                      : selectedAudit.reason}
                  </dd>
                </div>
                {!selectedAudit.redacted && selectedAudit.detail && (
                  <div className="sm:col-span-2">
                    <dt className="text-[#52616B]">{tr(lang, 'Change details', 'Détails du changement')}</dt>
                    <dd className="text-[#52616B]">{selectedAudit.detail}</dd>
                  </div>
                )}
              </dl>
              {!selectedAudit.redacted && selectedAudit.destination && (
                <button
                  type="button"
                  className={`${btnSecondaryCls} mt-4`}
                  onClick={() => onNavigate(selectedAudit.destination!)}
                >
                  {tr(lang, 'Open related record →', 'Ouvrir l’enregistrement lié →')}
                </button>
              )}
            </section>
          ) : (
            <>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  className={`${inputCls} w-full`}
                  aria-label={tr(lang, 'Search audit entries', 'Rechercher dans l’audit')}
                  placeholder={tr(lang, 'Search action, actor, reason…', 'Rechercher action, acteur, motif…')}
                  value={auditQuery}
                  onChange={(e) => {
                    setAuditQuery(e.target.value);
                    setAuditPage(1);
                  }}
                />
                <select
                  className={`${inputCls} w-full`}
                  aria-label={tr(lang, 'Filter by area', 'Filtrer par domaine')}
                  value={auditCategoryFilter}
                  onChange={(e) => {
                    setAuditCategoryFilter(e.target.value as AdminAuditCategoryFilter);
                    setAuditPage(1);
                  }}
                >
                  <option value="all">{tr(lang, 'All areas', 'Tous les domaines')}</option>
                  <option value="admin_platform">
                    {tr(lang, ADMIN_AUDIT_COMBINED_FILTER_LABEL.en, ADMIN_AUDIT_COMBINED_FILTER_LABEL.fr)}
                  </option>
                  {(Object.keys(ADMIN_AUDIT_CATEGORY_LABELS) as AdminAuditCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {tr(lang, ADMIN_AUDIT_CATEGORY_LABELS[cat].en, ADMIN_AUDIT_CATEGORY_LABELS[cat].fr)}
                    </option>
                  ))}
                </select>
                <select
                  className={`${inputCls} w-full`}
                  aria-label={tr(lang, 'Filter by actor', 'Filtrer par acteur')}
                  value={auditActorFilter}
                  onChange={(e) => {
                    setAuditActorFilter(e.target.value);
                    setAuditPage(1);
                  }}
                >
                  <option value="all">{tr(lang, 'All actors', 'Tous les acteurs')}</option>
                  {auditActors.map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
                <select
                  className={`${inputCls} w-full`}
                  aria-label={tr(lang, 'Filter by scope', 'Filtrer par portée')}
                  value={auditScopeFilter}
                  onChange={(e) => {
                    setAuditScopeFilter(e.target.value);
                    setAuditPage(1);
                  }}
                >
                  <option value="all">{tr(lang, 'All scopes', 'Toutes les portées')}</option>
                  {auditScopes.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <p className={tinyCls}>
                {filteredAudit.length} {tr(lang, 'entries', 'entrées')}
              </p>

              {filteredAudit.length === 0 ? (
                <div className="rounded-lg border border-[#E6ECEF] p-6 text-center text-sm text-[#52616B]">
                  {auditEntries.length
                    ? tr(lang, 'No audit entries match the current filters.', 'Aucune entrée ne correspond aux filtres.')
                    : tr(lang, 'No operator actions recorded yet.', 'Aucune action opérateur enregistrée.')}
                </div>
              ) : (
                <div className="divide-y divide-[#E6ECEF] rounded-lg border border-[#D9E0E3]">
                  {auditPageItems.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => onSelect('audit', entry.id)}
                      className="flex w-full flex-wrap items-start justify-between gap-2 p-3 text-left text-sm hover:bg-[#F8FAFB]"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <strong className="text-[#101820]">{entry.action}</strong>
                          {entry.redacted && (
                            <StatusBadge tone="warn">
                              {tr(lang, 'Restricted', 'Restreint')}
                            </StatusBadge>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-[#52616B]">
                          {entry.actorName} ·{' '}
                          {entry.redacted
                            ? tr(lang, 'Restricted record', 'Enregistrement restreint')
                            : entry.targetDisplay}{' '}
                          · {entry.date} {entry.time}
                        </p>
                      </div>
                      <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[#52616B]" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              )}

              {filteredAudit.length > auditPageSize && (
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    className={btnSecondaryCls}
                    disabled={auditSafePage <= 1}
                    onClick={() => setAuditPage(auditSafePage - 1)}
                  >
                    {tr(lang, 'Previous', 'Précédent')}
                  </button>
                  <span className={tinyCls}>
                    {tr(lang, 'Page', 'Page')} {auditSafePage} / {auditTotalPages}
                  </span>
                  <button
                    type="button"
                    className={btnSecondaryCls}
                    disabled={auditSafePage >= auditTotalPages}
                    onClick={() => setAuditPage(auditSafePage + 1)}
                  >
                    {tr(lang, 'Next', 'Suivant')}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
