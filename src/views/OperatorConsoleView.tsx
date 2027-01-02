import { useMemo, useState } from 'react';
import {
  DemoState,
  Language,
  OperatorCommand,
  OperatorTab,
  OperatorPermission,
  canOperate,
  getExtendedOperations,
  getOperatorOperations,
  hasPartnerRelationship,
  isPartnerOperationalAccessBlocked,
  operatorPermissions,
  operatorRole,
  isOperatorPersona,
} from '../domain';
import {
  getFirstPermittedArea,
  getFirstPermittedDirectorySegment,
  resolveOperatorRoute,
  type DirectorySegmentId,
  type OperatorAreaId,
  type OperatorRoute,
  type Organisation360TabId,
  type Partner360TabId,
} from '../domain/operatorNavigation';
import {
  projectOperatorOverview,
  projectOperatorShell,
  projectOrganisation360,
  projectOrganisationDirectory,
  projectPartner360,
  projectPartnerDirectory,
  type OperatorOrganisationDirectoryFilters,
  type OperatorPartnerDirectoryFilters,
} from '../domain/operatorProjections';
import { btnCls, btnSecondaryCls, inputCls, mutedCls, panelCls, tinyCls, L as tr, Notice, StatusBadge } from './OperatorShared';
import { OperatorAccountsPanel, OperatorOperatorsPanel } from './OperatorAccessPanels';
import { OperatorOrganisationsPanel, OperatorPartnersPanel } from './OperatorNetworkPanels';
import { OperatorAnalyticsPanel, OperatorOnboardingPanel } from './OperatorOnboardingPanels';
import { OperatorAuditPanel, OperatorCommercialPanel, OperatorConfigurationPanel, OperatorHealthPanel, OperatorSupportPanel } from './OperatorServicePanels';
import { OperatorEvaluationPanel } from './OperatorEvaluationPanel';
import { OperatorP1Shell } from './operator-p1/OperatorP1Shell';
import { OperatorP1Overview } from './operator-p1/OperatorP1Overview';
import { OperatorP1Directory } from './operator-p1/OperatorP1Directory';
import { OperatorP1Organisation360 } from './operator-p1/OperatorP1Organisation360';
import { OperatorP1Partner360 } from './operator-p1/OperatorP1Partner360';
import { P1DeferredAreaNotice, P1DeniedState } from './operator-p1/OperatorP1States';
import { OperatorTrustWorkspace, type TrustViewFilters } from './operator-trust/OperatorTrustWorkspace';
import { OperatorOpsWorkspace } from './operator-ops/OperatorOpsWorkspace';
import { OperatorCommercialWorkspace } from './operator-commercial/OperatorCommercialWorkspace';
import { OperatorAdminWorkspace } from './operator-admin/OperatorAdminWorkspace';

type TabDef = { id: OperatorTab; en: string; fr: string; permission: OperatorPermission };

const TAB_GROUPS: { en: string; fr: string; tabs: TabDef[] }[] = [
  {
    en: 'Operations',
    fr: 'Opérations',
    tabs: [
      { id: 'overview', en: 'Overview', fr: 'Vue générale', permission: 'overview.view' },
      { id: 'evaluations', en: 'Evaluations', fr: 'Évaluations', permission: 'evaluations.view' },
      { id: 'onboarding', en: 'Onboarding', fr: 'Intégration', permission: 'onboarding.view' },
      { id: 'usage', en: 'Analytics', fr: 'Analyses', permission: 'analytics.view' },
    ],
  },
  {
    en: 'Access',
    fr: 'Accès',
    tabs: [
      { id: 'accounts', en: 'Platform accounts', fr: 'Comptes plateforme', permission: 'accounts.view' },
      { id: 'operators', en: 'Operator directory', fr: 'Annuaire opérateurs', permission: 'operators.view' },
    ],
  },
  {
    en: 'Network',
    fr: 'Réseau',
    tabs: [
      { id: 'organisations', en: 'Organisations', fr: 'Organisations', permission: 'organisations.view' },
      { id: 'partners', en: 'Partners', fr: 'Partenaires', permission: 'partners.view' },
    ],
  },
  {
    en: 'Services',
    fr: 'Services',
    tabs: [
      { id: 'support', en: 'Support', fr: 'Assistance', permission: 'support.view' },
      { id: 'catalogue', en: 'Commercial', fr: 'Commercial', permission: 'commercial.view' },
    ],
  },
  {
    en: 'Platform',
    fr: 'Plateforme',
    tabs: [
      { id: 'health', en: 'Health & release', fr: 'Santé et version', permission: 'health.view' },
      { id: 'configuration', en: 'Configuration', fr: 'Configuration', permission: 'configuration.view' },
      { id: 'audit', en: 'Audit', fr: 'Audit', permission: 'audit.view' },
    ],
  },
];

const ERROR_MESSAGES: Record<string, [string, string]> = {
  reason: ['Enter a reason for the audit trail.', 'Saisissez un motif pour le journal d’audit.'],
  denied: ['Your operator permissions do not allow this action.', 'Vos autorisations opérateur ne permettent pas cette action.'],
  self: ['You cannot change your own operator access.', 'Vous ne pouvez pas modifier vos propres accès opérateur.'],
  escalation: ['You cannot grant a permission that you do not hold.', 'Vous ne pouvez pas accorder une autorisation que vous ne détenez pas.'],
  'last-admin': [
    'At least one enabled operator must keep permission-management access.',
    'Au moins un opérateur actif doit conserver la gestion des autorisations.',
  ],
  target: ['This target is unavailable or not eligible for this action.', 'Cette cible est indisponible ou non éligible pour cette action.'],
  unchanged: ['No change: the current value already matches.', 'Aucun changement : la valeur actuelle correspond déjà.'],
  price: ['Enter a positive price and currency, or leave the price blank.', 'Saisissez un prix positif et une devise, ou laissez le prix vide.'],
  confirm: ['Confirm the change before applying it.', 'Confirmez la modification avant de l’appliquer.'],
  note: ['Enter a support note.', 'Saisissez une note d’assistance.'],
  resolution: ['Enter a resolution note.', 'Saisissez une note de résolution.'],
  assignee: ['Select an enabled operator.', 'Sélectionnez un opérateur actif.'],
  assignment_not_found: ['Select a valid evaluation assignment.', 'Sélectionnez une mission d’évaluation valide.'],
  displayName: ['Enter a display name for the invitation.', 'Saisissez un nom affiché pour l’invitation.'],
  email: ['Enter a valid synthetic email address.', 'Saisissez une adresse e-mail synthétique valide.'],
  duplicate_invite: ['A pending invitation with this email already exists.', 'Une invitation en attente existe déjà pour cet e-mail.'],
};

export function OperatorConsoleView({
  state,
  lang,
  onCommand,
}: {
  state: DemoState;
  lang: Language;
  onCommand: (command: OperatorCommand) => string | null;
}) {
  const actor = state.activePersona;
  const [route, setRoute] = useState<OperatorRoute>(() => ({
    area: getFirstPermittedArea(state, actor) ?? 'overview',
    segment: getFirstPermittedDirectorySegment(state, actor) ?? 'organisations',
    orgTab: 'summary',
    partnerTab: 'summary',
    legacyTab: 'overview',
  }));
  const [dirFilters, setDirFilters] = useState<OperatorOrganisationDirectoryFilters>({
    query: '',
    classification: 'all',
    claimStatus: 'all',
    partnerFilter: 'all',
  });
  const [partnerFilters, setPartnerFilters] = useState<OperatorPartnerDirectoryFilters>({
    query: '',
    classification: 'all',
    accessStatus: 'all',
  });
  const [trustFilters, setTrustFilters] = useState<TrustViewFilters>({ status: 'all', priority: 'all', query: '' });
  const [tab, setTab] = useState<OperatorTab>('overview');
  const [message, setMessage] = useState<{ text: string; tone: 'info' | 'warn' } | null>(null);
  const role = operatorRole(state, actor);
  const perms = operatorPermissions(state, actor);
  const allowedTabs = TAB_GROUPS.flatMap((g) => g.tabs).filter((t) => canOperate(state, actor, t.permission));
  const activeTab: OperatorTab = allowedTabs.some((t) => t.id === tab) ? tab : allowedTabs[0]?.id ?? 'overview';

  const shellProjection = useMemo(() => projectOperatorShell(state, actor), [state, actor]);
  const resolvedRoute = useMemo(() => resolveOperatorRoute(state, actor, route), [state, actor, route]);
  const overviewProjection = useMemo(() => projectOperatorOverview(state, actor), [state, actor]);
  const directoryProjection = useMemo(
    () => projectOrganisationDirectory(state, actor, dirFilters),
    [state, actor, dirFilters]
  );
  const partnerDirectoryProjection = useMemo(
    () => projectPartnerDirectory(state, actor, partnerFilters),
    [state, actor, partnerFilters]
  );
  const org360Projection = useMemo(
    () => (route.orgId ? projectOrganisation360(state, actor, route.orgId) : null),
    [state, actor, route.orgId]
  );
  const partner360Projection = useMemo(
    () => (route.partnerOrgId ? projectPartner360(state, actor, route.partnerOrgId) : null),
    [state, actor, route.partnerOrgId]
  );

  const navigate = (next: OperatorRoute) => {
    setRoute((prev) => {
      // CORR-02: Evaluate retained Trust tab and open record separately. If the record closed
      // or disappeared elsewhere (e.g. representative authority restored), drop only trustRef
      // and keep the operator on the selected Trust tab if it is still permitted.
      const tabKept =
        next.area !== 'trust'
          ? true
          : prev.trustTab
            ? resolveOperatorRoute(state, actor, { area: 'trust', trustTab: prev.trustTab }).allowed
            : false;
      const refKept =
        next.area !== 'trust'
          ? true
          : tabKept && prev.trustRef
            ? resolveOperatorRoute(state, actor, { area: 'trust', trustTab: prev.trustTab, trustRef: prev.trustRef }).allowed
            : false;
      return {
      ...next,
      segment:
        next.segment ??
        (next.area === 'directory'
          ? prev.segment ?? getFirstPermittedDirectorySegment(state, actor) ?? 'organisations'
          : undefined),
      orgTab: next.orgId ? (next.orgTab ?? 'summary') : undefined,
      partnerTab: next.partnerOrgId ? (next.partnerTab ?? 'summary') : undefined,
      legacyTab: next.area === 'existing' ? (next.legacyTab ?? activeTab) : undefined,
      // The Trust tab and open record are kept independently so returning from a linked record resumes the review.
      // UX-06: If switching tabs without specifying trustRef, drop any prior trustRef to avoid stale references.
      trustTab: next.area === 'trust' && 'trustTab' in next ? next.trustTab : tabKept ? prev.trustTab : undefined,
      trustRef:
        next.area === 'trust' && 'trustRef' in next
          ? next.trustRef
          : next.area === 'trust' && 'trustTab' in next && next.trustTab !== prev.trustTab
            ? undefined
            : refKept
              ? prev.trustRef
              : undefined,
      opsTab: next.area === 'operations' && 'opsTab' in next ? next.opsTab : next.area === 'operations' ? prev.opsTab : undefined,
      opsRef:
        next.area === 'operations' && 'opsRef' in next
          ? next.opsRef
          : next.area === 'operations' && 'opsTab' in next && next.opsTab !== prev.opsTab
            ? undefined
            : next.area === 'operations'
              ? prev.opsRef
              : undefined,
      commercialTab:
        next.area === 'commercial' && 'commercialTab' in next
          ? next.commercialTab
          : next.area === 'commercial'
            ? prev.commercialTab
            : undefined,
      commercialRef:
        next.area === 'commercial' && 'commercialRef' in next
          ? next.commercialRef
          : next.area === 'commercial' && 'commercialTab' in next && next.commercialTab !== prev.commercialTab
            ? undefined
            : next.area === 'commercial'
              ? prev.commercialRef
              : undefined,
      adminTab:
        next.area === 'admin' && 'adminTab' in next
          ? next.adminTab
          : next.area === 'admin'
            ? prev.adminTab
            : undefined,
      adminRef:
        next.area === 'admin' && 'adminRef' in next
          ? next.adminRef
          : next.area === 'admin' && 'adminTab' in next && next.adminTab !== prev.adminTab
            ? undefined
            : next.area === 'admin'
              ? prev.adminRef
              : undefined,
      };
    });
    if (next.area === 'existing' && next.legacyTab && allowedTabs.some((t) => t.id === next.legacyTab)) {
      setTab(next.legacyTab);
    }
    setMessage(null);
  };

  const navigateArea = (area: OperatorAreaId) => {
    if (area === 'directory') {
      navigate({
        area: 'directory',
        segment: getFirstPermittedDirectorySegment(state, actor) ?? 'organisations',
      });
    } else if (area === 'existing') {
      navigate({ area: 'existing', legacyTab: activeTab });
    } else {
      navigate({ area });
    }
  };

  const execute = (command: OperatorCommand): boolean => {
    const error = onCommand(command);
    if (error) {
      const pair = ERROR_MESSAGES[error];
      setMessage({ text: pair ? tr(lang, pair[0], pair[1]) : tr(lang, 'This action is unavailable.', 'Cette action est indisponible.'), tone: 'warn' });
      return false;
    }
    setMessage({
      text: tr(lang, 'Change recorded with actor, scope, time, reason and outcome in the audit trail.', 'Modification enregistrée avec acteur, portée, heure, motif et résultat dans le journal d’audit.'),
      tone: 'info',
    });
    return true;
  };

  const go = (next: OperatorTab) => {
    if (!allowedTabs.some((t) => t.id === next)) return;
    setTab(next);
    setMessage(null);
  };

  const panelProps = { state, lang, actor, execute };
  const ops = getOperatorOperations(state);
  const ext = getExtendedOperations(state);
  const roleLabel =
    role === 'admin'
      ? tr(lang, 'Administrator', 'Administrateur')
      : role === 'support'
        ? tr(lang, 'Support', 'Assistance')
        : role === 'commercial'
          ? tr(lang, 'Commercial', 'Commercial')
          : tr(lang, 'No role', 'Aucun rôle');

  const nonPartnerOrgs = state.organisations.filter((o) => !hasPartnerRelationship(o));
  const partnerOrgs = state.organisations.filter((o) => hasPartnerRelationship(o));
  const suspendedPartnerCount = partnerOrgs.filter((o) => isPartnerOperationalAccessBlocked(state, o.id)).length;
  const openCases = ext.cases.filter((c) => c.status !== 'resolved');
  const pendingCommercial = ext.commercialRequests.filter((c) => c.status === 'pending');
  const openIncidents = ops.incidents.filter((i) => i.status !== 'resolved');
  const disabledOperators = ext.staff.filter((s) => !s.enabled).length;

  const overviewCards: {
    key: string;
    tab: OperatorTab;
    label: string;
    value: string | number;
    hint: string;
    tone: 'ok' | 'warn' | 'danger' | 'neutral';
  }[] = [
    {
      key: 'claims',
      tab: 'organisations',
      label: tr(lang, 'Organisation claims under review', 'Demandes d’organisation en examen'),
      value: nonPartnerOrgs.filter((o) => o.claimStatus === 'under_review').length,
      hint: tr(lang, 'Review claim evidence separately from representative authority.', 'Examinez les preuves séparément de l’autorité des représentants.'),
      tone: nonPartnerOrgs.some((o) => o.claimStatus === 'under_review') ? 'warn' : 'ok',
    },
    {
      key: 'support',
      tab: 'support',
      label: tr(lang, 'Open support cases', 'Dossiers d’assistance ouverts'),
      value: openCases.length,
      hint: tr(lang, 'Assign, note, escalate or resolve without changing account access.', 'Assignez, notez, escaladez ou résolvez sans modifier les accès.'),
      tone: openCases.some((c) => c.status === 'escalated') ? 'danger' : openCases.length ? 'warn' : 'ok',
    },
    {
      key: 'incidents',
      tab: 'health',
      label: tr(lang, 'Unresolved incidents', 'Incidents non résolus'),
      value: openIncidents.length,
      hint: tr(lang, 'Simulated incident register, not live monitoring.', 'Registre d’incidents simulés, pas de surveillance réelle.'),
      tone: openIncidents.length ? 'warn' : 'ok',
    },
    {
      key: 'paused',
      tab: 'configuration',
      label: tr(lang, 'New partner batch onboarding', 'Intégration de nouveaux lots partenaires'),
      value: ext.partnerOnboardingPaused ? tr(lang, 'Paused', 'Suspendue') : tr(lang, 'Enabled', 'Activée'),
      hint: tr(lang, 'Pausing preserves existing batches, drafts and invitations.', 'La suspension conserve les lots, brouillons et invitations existants.'),
      tone: ext.partnerOnboardingPaused ? 'warn' : 'ok',
    },
    {
      key: 'commercial',
      tab: 'catalogue',
      label: tr(lang, 'Pending commercial requests', 'Demandes commerciales en attente'),
      value: pendingCommercial.length,
      hint: tr(lang, 'Proposals only. Core access stays free; no payment is created.', 'Propositions seulement. L’accès de base reste gratuit ; aucun paiement.'),
      tone: pendingCommercial.length ? 'warn' : 'ok',
    },
    {
      key: 'accounts',
      tab: 'accounts',
      label: tr(lang, 'Suspended platform accounts', 'Comptes plateforme suspendus'),
      value: ops.suspended.filter((id) => !isOperatorPersona(id)).length,
      hint: tr(lang, 'Review account detail before suspension or restoration.', 'Consultez le détail du compte avant suspension ou rétablissement.'),
      tone: ops.suspended.length ? 'warn' : 'ok',
    },
    {
      key: 'operators',
      tab: 'operators',
      label: tr(lang, 'Disabled operator accounts', 'Comptes opérateurs désactivés'),
      value: disabledOperators,
      hint: tr(lang, 'Operator permissions stay separate from platform accounts.', 'Les autorisations opérateur restent distinctes des comptes plateforme.'),
      tone: disabledOperators ? 'warn' : 'neutral',
    },
    {
      key: 'partners',
      tab: 'partners',
      label: tr(lang, 'Partner workspaces', 'Espaces partenaires'),
      value: `${partnerOrgs.length} · ${tr(lang, 'suspended', 'suspendus')} ${suspendedPartnerCount}`,
      hint: tr(lang, 'Directory approval, representative authority and operational access are separate.', 'Approbation annuaire, autorité des représentants et accès opérationnel sont distincts.'),
      tone: suspendedPartnerCount ? 'warn' : 'neutral',
    },
  ];

  const legacyConsoleBody = (
    <div className="space-y-4" data-testid="operator-existing-tools">
      <section className={panelCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-[#176480]">
            {tr(lang, 'Transitional Existing tools · 13 preserved panels', 'Outils existants transitoires · 13 panneaux préservés')}
          </p>
          <button
            type="button"
            onClick={() => navigateArea(canOperate(state, actor, 'overview.view') ? 'overview' : 'directory')}
            className="min-h-[36px] rounded border border-[#176480] bg-white px-2.5 py-1 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
          >
            ← {tr(lang, 'Back to Operator Console', 'Retour à la console opérateur')}
          </button>
        </div>
        <h2 className="mt-1 text-2xl font-semibold text-[#101820]">{tr(lang, 'Operator Console (Existing tools)', 'Console opérateur (Outils existants)')}</h2>
        <p className="mt-2 text-sm text-[#52616B]">
          {tr(
            lang,
            'Manage platform accounts, operator permissions, organisations, partners, onboarding, support, audit and configuration. Private passport contents, private contact details and confidential evidence stay outside operator views.',
            'Gérez les comptes plateforme, les autorisations opérateur, les organisations, les partenaires, l’intégration, l’assistance, l’audit et la configuration. Le contenu privé des passeports, les coordonnées privées et les preuves confidentielles restent hors des vues opérateur.'
          )}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <StatusBadge tone="neutral">
            {state.people[actor as Exclude<typeof actor, 'visitor'>]?.fullName ?? actor} · {roleLabel}
          </StatusBadge>
          <StatusBadge tone="neutral">
            {tr(lang, 'Granted permissions', 'Autorisations accordées')}: {perms.length}
          </StatusBadge>
          <StatusBadge tone="warn">
            {tr(lang, 'Synthetic operations only · No live monitoring, payments or deployment', 'Opérations synthétiques · Aucune surveillance, paiement ou publication réelle')}
          </StatusBadge>
        </div>
      </section>

      {!allowedTabs.length && (
        <section className={panelCls}>
          <p className="text-sm text-[#B42318]">
            {tr(lang, 'Your operator account has no console permissions. Ask an administrator to review your delegated access.', 'Votre compte opérateur n’a aucune autorisation de console. Demandez à un administrateur de revoir vos accès délégués.')}
          </p>
        </section>
      )}

      {allowedTabs.length > 0 && (
        <div className="flex flex-col gap-4 md:flex-row md:items-start">
          <aside aria-label={tr(lang, 'Operator console navigation', 'Navigation de la console opérateur')} className="hidden w-56 shrink-0 md:block">
            <nav className={`${panelCls} space-y-4 p-3`}>
              {TAB_GROUPS.map((group) => {
                const visible = group.tabs.filter((t) => allowedTabs.some((a) => a.id === t.id));
                if (!visible.length) return null;
                return (
                  <div key={group.en}>
                    <p className="px-2 text-[11px] font-semibold uppercase tracking-wide text-[#52616B]">
                      {tr(lang, group.en, group.fr)}
                    </p>
                    <div className="mt-1.5 space-y-1">
                      {visible.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          aria-current={activeTab === t.id ? 'page' : undefined}
                          onClick={() => go(t.id)}
                          className={`min-h-[40px] w-full rounded px-2.5 py-1.5 text-left text-sm font-medium ${
                            activeTab === t.id
                              ? 'bg-[#EEF6FA] text-[#176480]'
                              : 'text-[#101820] hover:bg-[#F8F8F8]'
                          }`}
                        >
                          {tr(lang, t.en, t.fr)}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </nav>
          </aside>

          <div className="min-w-0 flex-1 space-y-4">
            <nav
              aria-label={tr(lang, 'Compact operator navigation', 'Navigation compacte opérateur')}
              className="flex gap-1.5 overflow-x-auto pb-1 md:hidden"
            >
              {allowedTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-current={activeTab === t.id ? 'page' : undefined}
                  onClick={() => go(t.id)}
                  className={`min-h-[40px] shrink-0 whitespace-nowrap rounded border px-3 py-1.5 text-xs font-medium ${
                    activeTab === t.id
                      ? 'border-[#176480] bg-[#176480] text-white'
                      : 'border-[#D9E0E3] bg-white text-[#101820]'
                  }`}
                >
                  {tr(lang, t.en, t.fr)}
                </button>
              ))}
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

            {activeTab === 'overview' && (
              <div className="space-y-4">
                <section className={panelCls}>
                  <h2 className="text-lg font-semibold text-[#101820]">{tr(lang, 'Outstanding work', 'Travail en attente')}</h2>
                  <p className={`mt-1 ${mutedCls}`}>
                    {tr(
                      lang,
                      'Actionable operations snapshot. Each card links to a permitted management view. Counts come from local synthetic records only.',
                      'Vue opérationnelle actionnable. Chaque carte mène à une vue de gestion autorisée. Les comptages viennent uniquement des données synthétiques locales.'
                    )}
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {overviewCards
                      .filter((card) => canOperate(state, actor, TAB_GROUPS.flatMap((g) => g.tabs).find((t) => t.id === card.tab)!.permission))
                      .map((card) => (
                        <button
                          key={card.key}
                          type="button"
                          onClick={() => go(card.tab)}
                          className="rounded border border-[#D9E0E3] bg-white p-3 text-left hover:border-[#176480] hover:bg-[#F8FBFC]"
                        >
                          <span className="flex items-start justify-between gap-2">
                            <span className="text-sm font-medium text-[#101820]">{card.label}</span>
                            <StatusBadge tone={card.tone}>{card.key === 'paused' || card.key === 'partners' ? '·' : card.tone === 'warn' ? '!' : '✓'}</StatusBadge>
                          </span>
                          <strong className="mt-2 block text-2xl tabular-nums text-[#101820]">{card.value}</strong>
                          <span className={`mt-1 block ${tinyCls}`}>{card.hint}</span>
                          <span className="mt-2 block text-xs font-medium text-[#176480]">
                            {tr(lang, 'Open management view →', 'Ouvrir la vue de gestion →')}
                          </span>
                        </button>
                      ))}
                  </div>
                </section>

                <div className="grid gap-4 lg:grid-cols-2">
                  {canOperate(state, actor, 'health.view') && (
                    <section className={panelCls}>
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-semibold text-[#101820]">{tr(lang, 'Simulated incidents', 'Incidents simulés')}</h2>
                        <button type="button" className={btnSecondaryCls} onClick={() => go('health')}>
                          {tr(lang, 'Open health', 'Ouvrir la santé')}
                        </button>
                      </div>
                      <div className="mt-2 space-y-2">
                        {ops.incidents.map((incident) => (
                          <div key={incident.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#D9E0E3] p-2.5 text-sm">
                            <span>
                              <strong>{lang === 'fr' ? incident.titleFr : incident.titleEn}</strong>
                              <span className="block text-xs text-[#52616B]">{incident.id} · {incident.service}</span>
                            </span>
                            <StatusBadge tone={incident.status === 'resolved' ? 'ok' : incident.status === 'investigating' ? 'warn' : 'danger'}>
                              {incident.status === 'resolved'
                                ? tr(lang, 'Resolved', 'Résolu')
                                : incident.status === 'investigating'
                                  ? tr(lang, 'Investigating', 'En cours')
                                  : tr(lang, 'Open', 'Ouvert')}
                            </StatusBadge>
                          </div>
                        ))}
                      </div>
                      <p className={`mt-2 ${tinyCls}`}>
                        {tr(lang, 'Incident records are simulated. They are not live telemetry.', 'Les incidents sont simulés. Ce ne sont pas des données de télémétrie réelles.')}
                      </p>
                    </section>
                  )}

                  <section className={panelCls}>
                    <h2 className="font-semibold text-[#101820]">{tr(lang, 'Access and boundaries', 'Accès et frontières')}</h2>
                    <ul className="mt-2 space-y-2 text-sm text-[#52616B]">
                      <li>
                        {tr(lang, 'Operator accounts are separate from platform accounts. Operator permissions are delegated per console function.', 'Les comptes opérateurs sont distincts des comptes plateforme. Les autorisations opérateur sont déléguées par fonction de console.')}
                      </li>
                      <li>
                        {tr(lang, 'Operators cannot impersonate candidates or representatives, publish private passports or alter verification evidence.', 'Les opérateurs ne peuvent pas usurper l’identité de candidats ou représentants, publier des passeports privés ni modifier les preuves de vérification.')}
                      </li>
                      <li>
                        {tr(lang, 'Organisation directory approval, representative authority and operational access stay separate.', 'L’approbation de l’annuaire, l’autorité des représentants et l’accès opérationnel restent distincts.')}
                      </li>
                      <li>
                        {tr(lang, 'Core passport access stays free. Commercial offers remain proposals without payment or entitlement.', 'L’accès de base au passeport reste gratuit. Les offres commerciales restent des propositions sans paiement ni droit.')}
                      </li>
                    </ul>
                    {canOperate(state, actor, 'configuration.view') && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded border border-[#D9E0E3] p-2.5">
                        <span className="text-sm">
                          {tr(lang, 'Platform notice', 'Avis de plateforme')}:{' '}
                          <strong>
                            {ops.maintenanceNotice
                              ? tr(lang, 'Visible', 'Visible')
                              : tr(lang, 'Not active', 'Inactif')}
                          </strong>
                        </span>
                        <button type="button" className={btnSecondaryCls} onClick={() => go('configuration')}>
                          {tr(lang, 'Open configuration', 'Ouvrir la configuration')}
                        </button>
                      </div>
                    )}
                  </section>
                </div>
              </div>
            )}

            {activeTab === 'accounts' && <OperatorAccountsPanel {...panelProps} />}
            {activeTab === 'operators' && <OperatorOperatorsPanel {...panelProps} />}
            {activeTab === 'organisations' && <OperatorOrganisationsPanel {...panelProps} />}
            {activeTab === 'partners' && <OperatorPartnersPanel {...panelProps} />}
            {activeTab === 'onboarding' && <OperatorOnboardingPanel {...panelProps} onOpenTab={go} />}
            {activeTab === 'evaluations' && <OperatorEvaluationPanel {...panelProps} />}
            {activeTab === 'usage' && <OperatorAnalyticsPanel {...panelProps} />}
            {activeTab === 'support' && (
              <OperatorSupportPanel
                key={resolvedRoute.route.legacyCaseId ?? 'default'}
                {...panelProps}
                initialCaseId={resolvedRoute.route.legacyCaseId}
              />
            )}
            {activeTab === 'catalogue' && <OperatorCommercialPanel {...panelProps} />}
            {activeTab === 'health' && <OperatorHealthPanel {...panelProps} />}
            {activeTab === 'configuration' && <OperatorConfigurationPanel {...panelProps} />}
            {activeTab === 'audit' && <OperatorAuditPanel {...panelProps} />}
          </div>
        </div>
      )}
    </div>
  );

  const areaContent = (() => {
    if (!shellProjection.hasAnyPermission || !shellProjection.isOperatorActive) {
      return (
        <P1DeniedState
          lang={lang}
          title={tr(lang, 'No console permissions granted', 'Aucune autorisation de console accordée')}
          message={tr(
            lang,
            'Your operator account is disabled or has no console permissions. Ask an administrator to review your delegated access.',
            'Votre compte opérateur est désactivé ou n’a aucune autorisation de console. Demandez à un administrateur de revoir vos accès délégués.'
          )}
        />
      );
    }

    if (route.area === 'trust' && (resolvedRoute.deniedReason === 'area_denied' || resolvedRoute.deniedReason === 'restricted_tab')) {
      return (
        <P1DeniedState
          lang={lang}
          title={tr(lang, 'Trust & Safety is restricted', 'Confiance et sécurité est restreint')}
          message={tr(
            lang,
            'This Trust & Safety view or record is not available with your delegated permissions.',
            'Cette vue ou ce dossier Confiance et sécurité n’est pas accessible avec vos autorisations.'
          )}
        />
      );
    }

    if (route.area === 'operations' && (resolvedRoute.deniedReason === 'area_denied' || resolvedRoute.deniedReason === 'restricted_tab')) {
      return (
        <P1DeniedState
          lang={lang}
          title={tr(lang, 'Operations is restricted', 'Opérations est restreint')}
          message={tr(
            lang,
            'This Operations view or record is not available with your delegated permissions.',
            'Cette vue ou ce dossier Opérations n’est pas accessible avec vos autorisations.'
          )}
        />
      );
    }

    if (resolvedRoute.deniedReason === 'deferred_area') {
      return (
        <P1DeferredAreaNotice
          lang={lang}
          title={tr(lang, resolvedRoute.areaDef.en, resolvedRoute.areaDef.fr)}
          description={tr(
            lang,
            resolvedRoute.areaDef.deferredNoteEn ?? 'Deferred beyond Phase 1.',
            resolvedRoute.areaDef.deferredNoteFr ?? 'Reporté après la phase 1.'
          )}
          canOpenExisting={shellProjection.allowedLegacyTabs.length > 0}
          onOpenExisting={() => navigateArea('existing')}
        />
      );
    }

    if (route.area === 'existing') {
      return legacyConsoleBody;
    }

    if (route.area === 'admin' && (resolvedRoute.deniedReason === 'area_denied' || resolvedRoute.deniedReason === 'restricted_tab' || resolvedRoute.deniedReason === 'unknown_record')) {
      const isUnknown = resolvedRoute.deniedReason === 'unknown_record';
      return (
        <P1DeniedState
          lang={lang}
          title={
            isUnknown
              ? tr(lang, 'Administration record not found', 'Enregistrement d’administration introuvable')
              : tr(lang, 'Administration is restricted', 'Administration est restreint')
          }
          message={
            isUnknown
              ? tr(
                  lang,
                  'The requested Administration record could not be found or is no longer available.',
                  'L’enregistrement d’administration demandé est introuvable ou n’est plus disponible.'
                )
              : tr(
                  lang,
                  'This Administration view or record is not available with your delegated permissions.',
                  'Cette vue ou ce dossier Administration n’est pas accessible avec vos autorisations déléguées.'
                )
          }
        />
      );
    }

    if (route.area === 'admin') {
      return (
        <OperatorAdminWorkspace
          state={state}
          actor={actor}
          lang={lang}
          tab={resolvedRoute.route.adminTab}
          selectedRef={resolvedRoute.route.adminRef}
          message={message}
          onSelect={(adminTab, adminRef) => navigate({ area: 'admin', adminTab, adminRef })}
          onNavigate={navigate}
          onCommand={execute}
        />
      );
    }

    if (route.area === 'commercial') {
      return (
        <OperatorCommercialWorkspace
          state={state}
          actor={actor}
          lang={lang}
          tab={resolvedRoute.route.commercialTab}
          selectedRef={resolvedRoute.route.commercialRef}
          message={message}
          onSelect={(commercialTab, commercialRef) =>
            navigate({ area: 'commercial', commercialTab, commercialRef })
          }
          onNavigate={navigate}
          onCommand={execute}
        />
      );
    }

    if (route.area === 'operations' || route.area === 'services') {
      return (
        <OperatorOpsWorkspace
          state={state}
          actor={actor}
          lang={lang}
          tab={resolvedRoute.route.opsTab}
          selectedRef={resolvedRoute.route.opsRef}
          message={message}
          onSelect={(opsTab, opsRef) => navigate({ area: 'operations', opsTab, opsRef })}
          onNavigate={navigate}
          onCommand={execute}
        />
      );
    }

    if (route.area === 'trust') {
      return (
        <OperatorTrustWorkspace
          state={state}
          actor={actor}
          lang={lang}
          tab={route.trustTab}
          selectedRef={route.trustRef}
          filters={trustFilters}
          message={message}
          onChangeFilters={setTrustFilters}
          onSelect={(trustTab, trustRef) => navigate({ area: 'trust', trustTab, trustRef })}
          onNavigate={navigate}
          onCommand={execute}
        />
      );
    }

    if (route.area === 'directory') {
      if (route.partnerOrgId && partner360Projection) {
        return (
          <OperatorP1Partner360
            key={route.partnerOrgId}
            projection={partner360Projection}
            activeTab={route.partnerTab ?? 'summary'}
            lang={lang}
            onChangeTab={(nextTab: Partner360TabId) =>
              navigate({ ...route, partnerTab: nextTab })
            }
            onBack={() =>
              navigate({ area: 'directory', segment: 'partners' })
            }
            onNavigate={navigate}
            onCommand={execute}
          />
        );
      }
      if (route.orgId && org360Projection) {
        return (
          <OperatorP1Organisation360
            projection={org360Projection}
            activeTab={route.orgTab ?? 'summary'}
            lang={lang}
            onChangeTab={(nextTab: Organisation360TabId) =>
              navigate({ ...route, orgTab: nextTab })
            }
            onBack={() =>
              navigate({ area: 'directory', segment: 'organisations' })
            }
            onNavigate={navigate}
          />
        );
      }
      return (
        <OperatorP1Directory
          state={state}
          actor={actor}
          projection={directoryProjection}
          partnerProjection={partnerDirectoryProjection}
          segment={(route.segment ?? 'organisations') as DirectorySegmentId}
          filters={dirFilters}
          partnerFilters={partnerFilters}
          selectedIndividualRef={route.individualAccountRef}
          lang={lang}
          onChangeSegment={(segment) => navigate({ area: 'directory', segment })}
          onChangeFilters={setDirFilters}
          onChangePartnerFilters={setPartnerFilters}
          onSelectOrganisation={(orgId) =>
            navigate({ area: 'directory', segment: 'organisations', orgId, orgTab: 'summary' })
          }
          onSelectPartner={(partnerOrgId) =>
            navigate({ area: 'directory', segment: 'partners', partnerOrgId, partnerTab: 'summary' })
          }
          onSelectIndividual={(individualAccountRef) =>
            navigate({ area: 'directory', segment: 'individuals', individualAccountRef })
          }
          onClearIndividual={() =>
            navigate({ area: 'directory', segment: 'individuals' })
          }
          onCommand={execute}
          onNavigate={navigate}
        />
      );
    }

    return (
      <OperatorP1Overview
        projection={overviewProjection}
        lang={lang}
        onNavigate={navigate}
      />
    );
  })();

  return (
    <OperatorP1Shell
      shell={shellProjection}
      activeArea={route.area}
      lang={lang}
      onNavigateArea={navigateArea}
    >
      {areaContent}
    </OperatorP1Shell>
  );
}
