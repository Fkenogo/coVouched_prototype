import { useState } from 'react';
import { OperatorTab, canOperate, getExtendedOperations, getOperatorOperations } from '../domain';
import {
  SYNTHETIC_SERVICE_HEALTH,
  SYNTHETIC_SERVICE_NOTICES,
} from '../domain/operatorShell';
import type { OperationsSubsection } from '../domain/operatorShell';
import { OperatorOnboardingPanel } from './OperatorOnboardingPanels';
import { OperatorHealthPanel, OperatorSupportPanel } from './OperatorServicePanels';
import {
  btnSecondaryCls,
  L,
  mutedCls,
  Notice,
  panelCls,
  PanelProps,
  StatusBadge,
  tinyCls,
  titleCls,
} from './OperatorShared';

export function OperatorOperationsSection(
  props: PanelProps & { onOpenLegacyTab?: (tab: OperatorTab) => void }
) {
  const { state, lang, actor, onOpenLegacyTab } = props;
  const canHealth = canOperate(state, actor, 'health.view');
  const canSupport = canOperate(state, actor, 'support.view');
  const canOnboarding = canOperate(state, actor, 'onboarding.view');
  const canConfig = canOperate(state, actor, 'configuration.view');

  const tabs: { id: OperationsSubsection; en: string; fr: string; allowed: boolean }[] = ([
    { id: 'summary', en: 'Summary', fr: 'Résumé', allowed: true },
    { id: 'service_health', en: 'Service health', fr: 'Santé du service', allowed: canHealth },
    { id: 'incidents', en: 'Incidents', fr: 'Incidents', allowed: canHealth },
    { id: 'support', en: 'Customer support', fr: 'Assistance client', allowed: canSupport },
    { id: 'onboarding', en: 'Onboarding', fr: 'Intégration', allowed: canOnboarding },
    { id: 'service_notices', en: 'Service notices', fr: 'Avis de service', allowed: true },
  ] as const).filter((t) => t.allowed);

  const [subTab, setSubTab] = useState<OperationsSubsection>('summary');
  const activeTab: OperationsSubsection = tabs.some((t) => t.id === subTab) ? subTab : 'summary';

  const ops = getOperatorOperations(state);
  const ext = getExtendedOperations(state);
  const openIncidents = ops.incidents.filter((i) => i.status !== 'resolved');
  const openCases = ext.cases.filter((c) => c.status !== 'resolved');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={L(lang, 'Operations sections', 'Sous-sections opérations')}>
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={activeTab === t.id}
            onClick={() => setSubTab(t.id)}
            className={`min-h-[38px] rounded border px-3 py-1.5 text-xs font-medium ${
              activeTab === t.id
                ? 'border-[#176480] bg-[#176480] text-white'
                : 'border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
            }`}
          >
            {L(lang, t.en, t.fr)}
          </button>
        ))}
      </div>

      {activeTab === 'summary' && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Operations summary', 'Résumé des opérations')}</h2>
          <p className={`mt-1 ${mutedCls}`}>
            {L(
              lang,
              'Aligned with Klockit Operations structure. All statuses, incidents, cases and notices below are simulated — no monitoring, ticketing or notification engines are connected.',
              'Aligné sur la structure Opérations de Klockit. Tous les statuts, incidents, dossiers et avis sont simulés — aucun moteur de surveillance ni de ticket connecté.'
            )}
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {canHealth && (
              <button type="button" onClick={() => setSubTab('service_health')} className="rounded border border-[#D9E0E3] p-3 text-left hover:border-[#176480]">
                <span className={tinyCls}>{L(lang, 'Service components', 'Composants de service')}</span>
                <strong className="mt-1 block text-2xl tabular-nums text-[#101820]">{SYNTHETIC_SERVICE_HEALTH.length}</strong>
                <span className={tinyCls}>{L(lang, 'Simulated status', 'Statut simulé')}</span>
              </button>
            )}
            {canHealth && (
              <button type="button" onClick={() => setSubTab('incidents')} className="rounded border border-[#D9E0E3] p-3 text-left hover:border-[#176480]">
                <span className={tinyCls}>{L(lang, 'Open incidents', 'Incidents ouverts')}</span>
                <strong className="mt-1 block text-2xl tabular-nums text-[#101820]">{openIncidents.length}</strong>
                <span className={tinyCls}>{L(lang, 'Simulated register', 'Registre simulé')}</span>
              </button>
            )}
            {canSupport && (
              <button type="button" onClick={() => setSubTab('support')} className="rounded border border-[#D9E0E3] p-3 text-left hover:border-[#176480]">
                <span className={tinyCls}>{L(lang, 'Open support cases', 'Dossiers ouverts')}</span>
                <strong className="mt-1 block text-2xl tabular-nums text-[#101820]">{openCases.length}</strong>
                <span className={tinyCls}>{L(lang, 'Local prototype queue', 'File locale prototype')}</span>
              </button>
            )}
            <button type="button" onClick={() => setSubTab('service_notices')} className="rounded border border-[#D9E0E3] p-3 text-left hover:border-[#176480]">
              <span className={tinyCls}>{L(lang, 'Service notices', 'Avis de service')}</span>
              <strong className="mt-1 block text-2xl tabular-nums text-[#101820]">{SYNTHETIC_SERVICE_NOTICES.length}</strong>
              <span className={tinyCls}>{L(lang, 'Manual drafts only', 'Brouillons manuels')}</span>
            </button>
          </div>
        </section>
      )}

      {activeTab === 'service_health' && canHealth && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Service health (simulated)', 'Santé du service (simulé)')}</h2>
          <Notice tone="warn">
            {L(
              lang,
              'Simulated service health summary. No live monitoring, uptime probes or observability pipelines are connected.',
              'Résumé simulé de santé du service. Aucune surveillance réelle ni sonde de disponibilité connectée.'
            )}
          </Notice>
          <div className="mt-3 space-y-2">
            {SYNTHETIC_SERVICE_HEALTH.map((row) => (
              <div key={row.serviceEn} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#D9E0E3] p-3">
                <div>
                  <strong className="text-sm text-[#101820]">{L(lang, row.serviceEn, row.serviceFr)}</strong>
                  <p className="text-xs text-[#52616B]">{L(lang, row.detailEn, row.detailFr)}</p>
                </div>
                <StatusBadge tone={row.status === 'operational' ? 'ok' : row.status === 'degraded' ? 'warn' : 'danger'}>
                  {row.status === 'operational'
                    ? L(lang, 'Operational (sim)', 'Opérationnel (sim)')
                    : row.status === 'degraded'
                      ? L(lang, 'Degraded (sim)', 'Dégradé (sim)')
                      : L(lang, 'Issue (sim)', 'Incident (sim)')}
                </StatusBadge>
              </div>
            ))}
          </div>
        </section>
      )}

      {activeTab === 'incidents' && canHealth && <OperatorHealthPanel {...props} />}

      {activeTab === 'support' && canSupport && <OperatorSupportPanel {...props} />}

      {activeTab === 'onboarding' && canOnboarding && (
        <OperatorOnboardingPanel
          {...props}
          onOpenTab={(tab) => {
            if (onOpenLegacyTab) onOpenLegacyTab(tab);
          }}
        />
      )}

      {activeTab === 'service_notices' && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Service notices', 'Avis de service')}</h2>
          <p className={`mt-1 ${mutedCls}`}>
            {L(
              lang,
              'Simulated operator notices. No automated email, SMS or push notifications are sent.',
              'Avis opérateur simulés. Aucune notification automatisée par e-mail, SMS ou push n’est envoyée.'
            )}
          </p>
          <div className="mt-3 space-y-2">
            {SYNTHETIC_SERVICE_NOTICES.map((notice) => (
              <div key={notice.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#D9E0E3] p-3">
                <div>
                  <strong className="text-sm text-[#101820]">{notice.id} · {L(lang, notice.titleEn, notice.titleFr)}</strong>
                  <p className="text-xs text-[#52616B]">
                    {L(lang, 'Audience', 'Public')}: {L(lang, notice.audienceEn, notice.audienceFr)} · {notice.updatedAt}
                  </p>
                </div>
                <StatusBadge tone={notice.status === 'published' ? 'ok' : 'neutral'}>{notice.status}</StatusBadge>
              </div>
            ))}
          </div>
          {canConfig && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 text-sm">
              <span>
                {L(lang, 'Banner notice state', 'État de la bannière d’avis')}:{' '}
                <strong>{ops.maintenanceNotice ? L(lang, 'Visible', 'Visible') : L(lang, 'Inactive', 'Inactive')}</strong>
              </span>
              {onOpenLegacyTab && (
                <button type="button" className={btnSecondaryCls} onClick={() => onOpenLegacyTab('configuration')}>
                  {L(lang, 'Open Platform settings', 'Ouvrir les paramètres')}
                </button>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
