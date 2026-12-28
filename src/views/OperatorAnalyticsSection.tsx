import { useState } from 'react';
import { canOperate, getExtendedOperations } from '../domain';
import { WORKSPACE_CAPABILITY_LABELS, deriveInstitutionalCapabilities } from '../domain/operatorShell';
import type { AnalyticsSubsection, WorkspaceCapability } from '../domain/operatorShell';
import { OperatorAnalyticsPanel } from './OperatorOnboardingPanels';
import { L, mutedCls, Notice, panelCls, PanelProps, StatusBadge, titleCls } from './OperatorShared';

export function OperatorAnalyticsSection(props: PanelProps) {
  const { state, lang, actor } = props;
  const ext = getExtendedOperations(state);
  const canCommercial = canOperate(state, actor, 'commercial.view');

  const tabs: { id: AnalyticsSubsection; en: string; fr: string; allowed: boolean }[] = ([
    { id: 'growth', en: 'Growth & adoption', fr: 'Croissance et adoption', allowed: true },
    { id: 'trust', en: 'Trust & verification', fr: 'Confiance et vérification', allowed: true },
    { id: 'engagement', en: 'Engagement', fr: 'Engagement', allowed: true },
    { id: 'institutional', en: 'Institutional participation', fr: 'Participation institutionnelle', allowed: true },
    { id: 'commercial', en: 'Commercial performance', fr: 'Performance commerciale', allowed: canCommercial },
  ] as const).filter((t) => t.allowed);

  const [subTab, setSubTab] = useState<AnalyticsSubsection>('growth');
  const activeTab: AnalyticsSubsection = tabs.some((t) => t.id === subTab) ? subTab : tabs[0]?.id ?? 'growth';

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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={L(lang, 'Analytics sections', 'Sous-sections analyses')}>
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

      <Notice tone="info">
        {L(
          lang,
          'Synthetic analytics prototype only. No event collection, behavioural tracking, reporting pipelines or production analytics are active.',
          'Prototype d’analyses synthétiques uniquement. Aucune collecte d’événements, suivi comportemental ou pipeline de production.'
        )}
      </Notice>

      {activeTab === 'growth' && <OperatorAnalyticsPanel {...props} />}

      {activeTab === 'trust' && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Trust & verification metrics (synthetic)', 'Indicateurs de confiance (synthétique)')}</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div className="rounded border border-[#D9E0E3] p-3">
              <span className="text-xs text-[#52616B]">{L(lang, 'Work records (total)', 'Expériences (total)')}</span>
              <strong className="mt-1 block text-2xl tabular-nums text-[#101820]">{state.workRecords.length}</strong>
            </div>
            <div className="rounded border border-[#D9E0E3] p-3">
              <span className="text-xs text-[#52616B]">{L(lang, 'Confirmed records', 'Expériences confirmées')}</span>
              <strong className="mt-1 block text-2xl tabular-nums text-[#35642B]">
                {new Set(state.attestations.filter((a) => a.status === 'confirmed' && !a.revokedAt && !a.authorityLostAt).map((a) => a.recordId)).size}
              </strong>
            </div>
            <div className="rounded border border-[#D9E0E3] p-3">
              <span className="text-xs text-[#52616B]">{L(lang, 'Credentials in demo', 'Qualifications en démo')}</span>
              <strong className="mt-1 block text-2xl tabular-nums text-[#101820]">{state.credentials.length}</strong>
            </div>
          </div>
          <p className={`mt-3 ${mutedCls}`}>
            {L(lang, 'External verification turnaround and fraud rates are unavailable until production engineering.', 'Les délais de vérification externe et taux de fraude ne sont pas disponibles avant la production.')}
          </p>
        </section>
      )}

      {activeTab === 'engagement' && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Engagement (synthetic placeholder)', 'Engagement (espace réservé synthétique)')}</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="rounded border border-[#D9E0E3] p-3">
              <span className="text-xs text-[#52616B]">{L(lang, 'Active enquiries (demo)', 'Demandes actives (démo)')}</span>
              <strong className="mt-1 block text-2xl tabular-nums text-[#101820]">{state.enquiries.length}</strong>
            </div>
            <div className="rounded border border-[#D9E0E3] p-3">
              <span className="text-xs text-[#52616B]">{L(lang, 'Invitations (demo)', 'Invitations (démo)')}</span>
              <strong className="mt-1 block text-2xl tabular-nums text-[#101820]">{state.invitations.length}</strong>
            </div>
          </div>
          <p className={`mt-3 ${mutedCls}`}>{L(lang, 'No behavioural tracking or session analytics are collected.', 'Aucun suivi comportemental ni analytique de session n’est collecté.')}</p>
        </section>
      )}

      {activeTab === 'institutional' && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Institutional participation by capability', 'Participation institutionnelle par capacité')}</h2>
          <p className={`mt-1 ${mutedCls}`}>
            {L(
              lang,
              'Single organisations may hold multiple capabilities. Totals below count capabilities, not duplicate institutional identities.',
              'Une organisation peut détenir plusieurs capacités. Les totaux comptent les capacités, sans dupliquer l’identité.'
            )}
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {(Object.keys(WORKSPACE_CAPABILITY_LABELS) as WorkspaceCapability[]).map((cap) => (
              <div key={cap} className="rounded border border-[#D9E0E3] p-3">
                <span className="text-xs text-[#52616B]">
                  {L(lang, WORKSPACE_CAPABILITY_LABELS[cap].en, WORKSPACE_CAPABILITY_LABELS[cap].fr)}
                </span>
                <strong className="mt-1 block text-2xl tabular-nums text-[#101820]">{capabilityCounts[cap]}</strong>
              </div>
            ))}
          </div>
        </section>
      )}

      {activeTab === 'commercial' && canCommercial && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Commercial performance (proposal-stage only)', 'Performance commerciale (propositions seulement)')}</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div className="rounded border border-[#D9E0E3] p-3">
              <span className="text-xs text-[#52616B]">{L(lang, 'Proposals recorded', 'Propositions enregistrées')}</span>
              <strong className="mt-1 block text-2xl tabular-nums text-[#101820]">{ext.commercialRequests.length}</strong>
            </div>
            <div className="rounded border border-[#D9E0E3] p-3">
              <span className="text-xs text-[#52616B]">{L(lang, 'Pending review', 'En attente de revue')}</span>
              <strong className="mt-1 block text-2xl tabular-nums text-[#101820]">
                {ext.commercialRequests.filter((r) => r.status === 'pending').length}
              </strong>
            </div>
            <div className="rounded border border-[#D9E0E3] p-3">
              <span className="text-xs text-[#52616B]">{L(lang, 'Revenue telemetry', 'Télémétrie de revenus')}</span>
              <div className="mt-1"><StatusBadge tone="neutral">{L(lang, 'Unavailable', 'Indisponible')}</StatusBadge></div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
