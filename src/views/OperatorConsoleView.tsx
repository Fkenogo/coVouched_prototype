import { useState } from 'react';
import {
  DemoState,
  Language,
  OperatorCommand,
  OperatorTab,
  canOperate,
  getExtendedOperations,
  getOperatorOperations,
  isOperatorPersona,
  operatorPermissions,
  operatorRole,
} from '../domain';
import {
  OPERATOR_SECTIONS,
  SYNTHETIC_SERVICE_HEALTH,
  WORKSPACE_CAPABILITY_LABELS,
  classifyAuditCategory,
  deriveInstitutionalCapabilities,
} from '../domain/operatorShell';
import type { AuditCategory, OperatorSection, WorkspaceCapability } from '../domain/operatorShell';
import { OperatorAdminSection } from './OperatorAdminSection';
import { OperatorAnalyticsSection } from './OperatorAnalyticsSection';
import { OperatorCommercialSection } from './OperatorCommercialSection';
import { OperatorOperationsSection } from './OperatorOperationsSection';
import { OperatorAuditPanel } from './OperatorServicePanels';
import { btnSecondaryCls, mutedCls, panelCls, tinyCls, L as tr, Notice, StatusBadge } from './OperatorShared';
import { OperatorTrustSection } from './OperatorTrustSection';
import { OperatorUsersSection } from './OperatorUsersSection';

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
};

function mapLegacyTabToSection(tab: OperatorTab): OperatorSection {
  switch (tab) {
    case 'overview':
      return 'overview';
    case 'accounts':
    case 'organisations':
    case 'partners':
      return 'users';
    case 'evaluations':
      return 'trust';
    case 'onboarding':
    case 'support':
    case 'health':
      return 'operations';
    case 'catalogue':
      return 'commercial';
    case 'usage':
      return 'analytics';
    case 'audit':
      return 'audit';
    case 'operators':
    case 'configuration':
      return 'administration';
  }
}

const AUDIT_CATEGORY_LABELS: Record<AuditCategory, [string, string]> = {
  operator: ['Operator actions', 'Actions opérateur'],
  account: ['Account status changes', 'Changements de statut de compte'],
  authority: ['Institutional authority changes', 'Changements d’autorité institutionnelle'],
  commercial: ['Commercial interventions', 'Interventions commerciales'],
  trust: ['Trust-related interventions', 'Interventions de confiance'],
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
  const [section, setSection] = useState<OperatorSection>('overview');
  const [message, setMessage] = useState<{ text: string; tone: 'info' | 'warn' } | null>(null);
  const actor = state.activePersona;
  const role = operatorRole(state, actor);
  const perms = operatorPermissions(state, actor);
  const allowedSections = OPERATOR_SECTIONS.filter((s) =>
    s.anyPermission.some((perm) => canOperate(state, actor, perm))
  );
  const activeSection: OperatorSection = allowedSections.some((s) => s.id === section)
    ? section
    : allowedSections[0]?.id ?? 'overview';

  const execute = (command: OperatorCommand): boolean => {
    const error = onCommand(command);
    if (error) {
      const pair = ERROR_MESSAGES[error];
      setMessage({
        text: pair ? tr(lang, pair[0], pair[1]) : tr(lang, 'This action is unavailable.', 'Cette action est indisponible.'),
        tone: 'warn',
      });
      return false;
    }
    setMessage({
      text: tr(
        lang,
        'Change recorded with actor, scope, time, reason and outcome in the synthetic audit trail.',
        'Modification enregistrée avec acteur, portée, heure, motif et résultat dans le journal d’audit synthétique.'
      ),
      tone: 'info',
    });
    return true;
  };

  const go = (next: OperatorSection) => {
    if (!allowedSections.some((s) => s.id === next)) return;
    setSection(next);
    setMessage(null);
  };

  const goLegacyTab = (tab: OperatorTab) => {
    go(mapLegacyTabToSection(tab));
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

  const nonPartnerOrgs = state.organisations.filter((o) => !o.isPartnerWorkspace);
  const activePassports = state.passports.filter((p) => p.status === 'active').length;
  const confirmedRecords = new Set(
    state.attestations
      .filter((a) => a.status === 'confirmed' && !a.revokedAt && !a.authorityLostAt)
      .map((a) => a.recordId)
  ).size;
  const openCases = ext.cases.filter((c) => c.status !== 'resolved');
  const pendingCommercial = ext.commercialRequests.filter((c) => c.status === 'pending');
  const openIncidents = ops.incidents.filter((i) => i.status !== 'resolved');
  const claimsUnderReview = nonPartnerOrgs.filter((o) => o.claimStatus === 'under_review').length;
  const suspendedAccounts = ops.suspended.filter((id) => !isOperatorPersona(id)).length;

  const capabilityCounts: Record<WorkspaceCapability, number> = {
    employer: 0,
    bidder: 0,
    procurement: 0,
    academic: 0,
    recruitment_agency: 0,
  };
  for (const org of state.organisations) {
    for (const cap of deriveInstitutionalCapabilities(org, state)) {
      capabilityCounts[cap] += 1;
    }
  }

  const auditCounts: Record<AuditCategory, number> = {
    operator: 0,
    account: 0,
    authority: 0,
    commercial: 0,
    trust: 0,
  };
  for (const entry of ops.audit) {
    auditCounts[classifyAuditCategory(entry)] += 1;
  }

  const canAccounts = canOperate(state, actor, 'accounts.view');
  const canOrgs = canOperate(state, actor, 'organisations.view');
  const canPartners = canOperate(state, actor, 'partners.view');
  const canHealth = canOperate(state, actor, 'health.view');
  const canSupport = canOperate(state, actor, 'support.view');
  const canCommercial = canOperate(state, actor, 'commercial.view');
  const canAudit = canOperate(state, actor, 'audit.view');
  const canEvals = canOperate(state, actor, 'evaluations.view');
  const canAnalytics = canOperate(state, actor, 'analytics.view');

  type OverviewCard = {
    key: string;
    section: OperatorSection;
    allowed: boolean;
    label: string;
    value: string | number;
    hint: string;
    tone: 'ok' | 'warn' | 'danger' | 'neutral';
  };
  const overviewCards: OverviewCard[] = ([
    {
      key: 'passports',
      section: 'users',
      allowed: canAccounts,
      label: tr(lang, 'Work Passport participation', 'Participation au Passeport'),
      value: `${activePassports} / ${state.passports.length}`,
      hint: tr(lang, 'Active synthetic passports in demo registry.', 'Passeports synthétiques actifs dans le registre démo.'),
      tone: 'ok',
    },
    {
      key: 'institutions',
      section: 'users',
      allowed: canOrgs || canPartners,
      label: tr(lang, 'Registered institutions', 'Institutions enregistrées'),
      value: state.organisations.length,
      hint: tr(lang, 'Single institutional identity across capabilities.', 'Identité institutionnelle unique multi-capacités.'),
      tone: 'neutral',
    },
    {
      key: 'confirmations',
      section: 'trust',
      allowed: canEvals || canOrgs,
      label: tr(lang, 'Record confirmation activity', 'Confirmations d’expériences'),
      value: `${confirmedRecords} / ${state.workRecords.length}`,
      hint: tr(lang, 'Confirmed records (synthetic). Operators do not verify.', 'Expériences confirmées (synthétique).'),
      tone: 'ok',
    },
    {
      key: 'commercial',
      section: 'commercial',
      allowed: canCommercial,
      label: tr(lang, 'Commercial activity (proposals)', 'Activité commerciale (propositions)'),
      value: pendingCommercial.length,
      hint: tr(lang, 'Core access stays free; no billing or payment active.', 'Accès de base gratuit ; aucune facturation active.'),
      tone: pendingCommercial.length ? 'warn' : 'ok',
    },
  ] satisfies OverviewCard[]).filter((c) => c.allowed);

  type AttentionItem = {
    key: string;
    section: OperatorSection;
    allowed: boolean;
    label: string;
    count: number | string;
    tone: 'ok' | 'warn' | 'danger';
  };
  const attentionItems: AttentionItem[] = ([
    {
      key: 'claims',
      section: 'trust',
      allowed: canOrgs,
      label: tr(lang, 'Organisation claims under review', 'Demandes d’organisation en examen'),
      count: claimsUnderReview,
      tone: claimsUnderReview ? 'warn' : 'ok',
    },
    {
      key: 'support',
      section: 'operations',
      allowed: canSupport,
      label: tr(lang, 'Open support cases', 'Dossiers d’assistance ouverts'),
      count: openCases.length,
      tone: openCases.some((c) => c.status === 'escalated') ? 'danger' : openCases.length ? 'warn' : 'ok',
    },
    {
      key: 'incidents',
      section: 'operations',
      allowed: canHealth,
      label: tr(lang, 'Unresolved incidents (simulated)', 'Incidents non résolus (simulés)'),
      count: openIncidents.length,
      tone: openIncidents.length ? 'warn' : 'ok',
    },
    {
      key: 'suspended',
      section: 'users',
      allowed: canAccounts,
      label: tr(lang, 'Suspended platform accounts', 'Comptes plateforme suspendus'),
      count: suspendedAccounts,
      tone: suspendedAccounts ? 'warn' : 'ok',
    },
  ] satisfies AttentionItem[]).filter((i) => i.allowed);

  return (
    <div className="space-y-4">
      <section className={panelCls}>
        <p className="text-xs font-semibold text-[#176480]">
          {tr(lang, 'Platform operations · Consolidated shell prototype', 'Opérations plateforme · Prototype de console consolidée')}
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-[#101820]">{tr(lang, 'Operator Console', 'Console opérateur')}</h1>
        <p className="mt-2 text-sm text-[#52616B]">
          {tr(
            lang,
            'Eight management areas aligned for engineering adoption. Private Work Passport contents, private contact details and confidential evidence remain outside operator views.',
            'Huit domaines de gestion alignés pour l’adoption ingénierie. Le contenu privé des passeports, coordonnées privées et preuves confidentielles restent hors des vues opérateur.'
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
            {tr(
              lang,
              'Synthetic prototype only · No live monitoring, payments, auth or deployment',
              'Prototype synthétique · Aucune surveillance, paiement, auth ou déploiement réel'
            )}
          </StatusBadge>
        </div>
      </section>

      {!allowedSections.length && (
        <section className={panelCls}>
          <p className="text-sm text-[#B42318]">
            {tr(
              lang,
              'Your operator account has no console permissions. Ask an administrator to review your delegated access.',
              'Votre compte opérateur n’a aucune autorisation de console. Demandez à un administrateur de revoir vos accès délégués.'
            )}
          </p>
        </section>
      )}

      {allowedSections.length > 0 && (
        <div className="flex flex-col gap-4 md:flex-row md:items-start">
          <aside aria-label={tr(lang, 'Operator console navigation', 'Navigation de la console opérateur')} className="hidden w-56 shrink-0 md:block">
            <nav className={`${panelCls} space-y-1 p-3`}>
              <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-[#52616B]">
                {tr(lang, 'Management areas', 'Domaines de gestion')}
              </p>
              {allowedSections.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-current={activeSection === s.id ? 'page' : undefined}
                  onClick={() => go(s.id)}
                  className={`min-h-[40px] w-full rounded px-2.5 py-1.5 text-left text-sm font-medium ${
                    activeSection === s.id
                      ? 'bg-[#EEF6FA] text-[#176480]'
                      : 'text-[#101820] hover:bg-[#F8F8F8]'
                  }`}
                >
                  {tr(lang, s.en, s.fr)}
                </button>
              ))}
            </nav>
          </aside>

          <div className="min-w-0 flex-1 space-y-4">
            <nav
              aria-label={tr(lang, 'Compact operator navigation', 'Navigation compacte opérateur')}
              className="flex gap-1.5 overflow-x-auto pb-1 md:hidden"
            >
              {allowedSections.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-current={activeSection === s.id ? 'page' : undefined}
                  onClick={() => go(s.id)}
                  className={`min-h-[40px] shrink-0 whitespace-nowrap rounded border px-3 py-1.5 text-xs font-medium ${
                    activeSection === s.id
                      ? 'border-[#176480] bg-[#176480] text-white'
                      : 'border-[#D9E0E3] bg-white text-[#101820]'
                  }`}
                >
                  {tr(lang, s.en, s.fr)}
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

            {activeSection === 'overview' && (
              <div className="space-y-4">
                <section className={panelCls}>
                  <h2 className="text-lg font-semibold text-[#101820]">
                    {tr(lang, 'Platform overview (synthetic snapshot)', 'Vue générale de la plateforme (aperçu synthétique)')}
                  </h2>
                  <p className={`mt-1 ${mutedCls}`}>
                    {tr(
                      lang,
                      'Illustrative figures from local synthetic records. Each card routes to its management section.',
                      'Chiffres illustratifs issus des données synthétiques locales. Chaque carte mène à sa section.'
                    )}
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {overviewCards.map((card) => (
                      <button
                        key={card.key}
                        type="button"
                        onClick={() => go(card.section)}
                        className="rounded border border-[#D9E0E3] bg-white p-3 text-left hover:border-[#176480] hover:bg-[#F8FBFC]"
                      >
                        <span className="text-xs font-medium text-[#52616B]">{card.label}</span>
                        <strong className="mt-1 block text-2xl tabular-nums text-[#101820]">{card.value}</strong>
                        <span className={`mt-1 block ${tinyCls}`}>{card.hint}</span>
                      </button>
                    ))}
                  </div>
                </section>

                <div className="grid gap-4 lg:grid-cols-2">
                  <section className={panelCls}>
                    <h2 className="font-semibold text-[#101820]">{tr(lang, 'Matters requiring attention', 'Points demandant attention')}</h2>
                    <div className="mt-2 space-y-2">
                      {attentionItems.map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => go(item.section)}
                          className="flex w-full items-center justify-between gap-2 rounded border border-[#D9E0E3] p-2.5 text-left text-sm hover:border-[#176480]"
                        >
                          <span className="text-[#101820]">{item.label}</span>
                          <StatusBadge tone={item.tone}>{item.count}</StatusBadge>
                        </button>
                      ))}
                    </div>
                  </section>

                  {canHealth && (
                    <section className={panelCls}>
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-semibold text-[#101820]">{tr(lang, 'Service health summary (simulated)', 'Résumé santé du service (simulé)')}</h2>
                        <button type="button" className={btnSecondaryCls} onClick={() => go('operations')}>
                          {tr(lang, 'Open operations', 'Ouvrir opérations')}
                        </button>
                      </div>
                      <div className="mt-2 space-y-2">
                        {SYNTHETIC_SERVICE_HEALTH.slice(0, 4).map((row) => (
                          <div key={row.serviceEn} className="flex items-center justify-between gap-2 rounded border border-[#D9E0E3] p-2 text-sm">
                            <span className="text-[#101820]">{tr(lang, row.serviceEn, row.serviceFr)}</span>
                            <StatusBadge tone={row.status === 'operational' ? 'ok' : row.status === 'degraded' ? 'warn' : 'danger'}>
                              {row.status === 'operational'
                                ? tr(lang, 'Operational (sim)', 'Opérationnel (sim)')
                                : row.status === 'degraded'
                                  ? tr(lang, 'Degraded (sim)', 'Dégradé (sim)')
                                  : tr(lang, 'Issue (sim)', 'Incident (sim)')}
                            </StatusBadge>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  {(canOrgs || canPartners) && (
                    <section className={panelCls}>
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-semibold text-[#101820]">
                          {tr(lang, 'Institutional participation by capability', 'Participation par capacité')}
                        </h2>
                        {canAnalytics && (
                          <button type="button" className={btnSecondaryCls} onClick={() => go('analytics')}>
                            {tr(lang, 'Open analytics', 'Ouvrir analyses')}
                          </button>
                        )}
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {(Object.keys(WORKSPACE_CAPABILITY_LABELS) as WorkspaceCapability[]).map((cap) => (
                          <div key={cap} className="rounded border border-[#D9E0E3] p-2">
                            <span className={tinyCls}>{tr(lang, WORKSPACE_CAPABILITY_LABELS[cap].en, WORKSPACE_CAPABILITY_LABELS[cap].fr)}</span>
                            <strong className="block text-lg tabular-nums text-[#101820]">{capabilityCounts[cap]}</strong>
                          </div>
                        ))}
                      </div>
                      <p className={`mt-2 ${tinyCls}`}>
                        {tr(lang, 'Counts active capabilities; multi-capability institutions are not duplicated.', 'Compte les capacités actives sans dupliquer les institutions.')}
                      </p>
                    </section>
                  )}

                  {canAudit && (
                    <section className={panelCls}>
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-semibold text-[#101820]">{tr(lang, 'Recent operational activity', 'Activité opérationnelle récente')}</h2>
                        <button type="button" className={btnSecondaryCls} onClick={() => go('audit')}>
                          {tr(lang, 'Open audit', 'Ouvrir audit')}
                        </button>
                      </div>
                      {ops.audit.length ? (
                        <ul className="mt-2 space-y-1.5 text-sm text-[#52616B]">
                          {ops.audit.slice(0, 4).map((entry) => (
                            <li key={entry.id} className="rounded border border-[#D9E0E3] p-2">
                              <strong className="text-[#101820]">{entry.action}</strong> — {entry.targetLabel ?? entry.target}
                              <span className="block text-xs text-[#52616B]">{entry.date} {entry.time} · {entry.scope}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className={`mt-2 ${mutedCls}`}>
                          {tr(
                            lang,
                            'No sensitive actions recorded in this browser session yet. Synthetic audit entries appear here once actions are executed.',
                            'Aucune action sensible enregistrée dans cette session. Les entrées synthétiques apparaîtront ici.'
                          )}
                        </p>
                      )}
                    </section>
                  )}
                </div>
              </div>
            )}

            {activeSection === 'users' && <OperatorUsersSection {...panelProps} />}
            {activeSection === 'trust' && <OperatorTrustSection {...panelProps} />}
            {activeSection === 'operations' && <OperatorOperationsSection {...panelProps} onOpenLegacyTab={goLegacyTab} />}
            {activeSection === 'commercial' && <OperatorCommercialSection {...panelProps} />}
            {activeSection === 'analytics' && <OperatorAnalyticsSection {...panelProps} />}

            {activeSection === 'audit' && (
              <div className="space-y-4">
                <Notice tone="warn">
                  {tr(
                    lang,
                    'Synthetic audit register: entries shown here are stored in browser localStorage and are NOT authoritative production audit evidence.',
                    'Registre d’audit synthétique : les entrées sont stockées dans le navigateur et ne constituent PAS une preuve d’audit de production.'
                  )}
                </Notice>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                  {(Object.keys(AUDIT_CATEGORY_LABELS) as AuditCategory[]).map((cat) => (
                    <div key={cat} className="rounded border border-[#D9E0E3] bg-white p-2.5">
                      <span className={tinyCls}>{tr(lang, AUDIT_CATEGORY_LABELS[cat][0], AUDIT_CATEGORY_LABELS[cat][1])}</span>
                      <strong className="block text-lg tabular-nums text-[#101820]">{auditCounts[cat]}</strong>
                    </div>
                  ))}
                </div>
                <OperatorAuditPanel {...panelProps} />
              </div>
            )}

            {activeSection === 'administration' && <OperatorAdminSection {...panelProps} />}
          </div>
        </div>
      )}
    </div>
  );
}
