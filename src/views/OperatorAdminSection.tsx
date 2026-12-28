import { useState } from 'react';
import { ROLE_PERMISSIONS, canOperate } from '../domain';
import type { AdminSubsection } from '../domain/operatorShell';
import { OperatorOperatorsPanel } from './OperatorAccessPanels';
import { OperatorConfigurationPanel } from './OperatorServicePanels';
import { L, mutedCls, Notice, panelCls, PanelProps, StatusBadge, titleCls } from './OperatorShared';

export function OperatorAdminSection(props: PanelProps) {
  const { state, lang, actor } = props;
  const canOperators = canOperate(state, actor, 'operators.view');
  const canConfig = canOperate(state, actor, 'configuration.view');

  const tabs: { id: AdminSubsection; en: string; fr: string; allowed: boolean }[] = ([
    { id: 'accounts', en: 'Operator accounts', fr: 'Comptes opérateurs', allowed: canOperators },
    { id: 'roles', en: 'Roles & permissions', fr: 'Rôles et autorisations', allowed: canOperators },
    { id: 'settings', en: 'Platform settings', fr: 'Paramètres plateforme', allowed: canConfig },
    { id: 'access', en: 'Access management', fr: 'Gestion des accès', allowed: true },
  ] as const).filter((t) => t.allowed);

  const [subTab, setSubTab] = useState<AdminSubsection>(tabs[0]?.id ?? 'access');
  const activeTab: AdminSubsection = tabs.some((t) => t.id === subTab) ? subTab : tabs[0]?.id ?? 'access';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={L(lang, 'Administration sections', 'Sous-sections administration')}>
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

      {activeTab === 'accounts' && canOperators && <OperatorOperatorsPanel {...props} />}

      {activeTab === 'roles' && canOperators && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Operator role templates & permissions', 'Modèles de rôles et autorisations opérateur')}</h2>
          <p className={`mt-1 ${mutedCls}`}>
            {L(
              lang,
              'Prototype role templates only. Production identity, SSO/MFA and server-side policy enforcement must follow Miledge identity and Operator access direction.',
              'Modèles de rôles prototype uniquement. L’identité de production, SSO/MFA et les politiques serveur devront suivre la direction Miledge.'
            )}
          </p>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {(['admin', 'support', 'commercial'] as const).map((role) => (
              <div key={role} className="rounded border border-[#D9E0E3] p-3">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-sm capitalize text-[#101820]">{role}</strong>
                  <StatusBadge tone="neutral">{ROLE_PERMISSIONS[role].length} {L(lang, 'perms', 'droits')}</StatusBadge>
                </div>
                <ul className="mt-2 max-h-40 space-y-0.5 overflow-y-auto text-xs text-[#52616B]">
                  {ROLE_PERMISSIONS[role].map((perm) => (
                    <li key={perm}>{perm}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {activeTab === 'settings' && canConfig && <OperatorConfigurationPanel {...props} />}

      {activeTab === 'access' && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Access management & authority separation', 'Gestion des accès et séparation des autorités')}</h2>
          <Notice tone="info">
            {L(
              lang,
              'No separate identity, authentication or permission engine is built in this prototype. Eventual production implementation must be informed by Miledge identity and Operator access direction.',
              'Aucun nouveau moteur d’identité, d’authentification ou d’autorisation n’est créé dans ce prototype. L’implémentation de production devra suivre la direction Miledge.'
            )}
          </Notice>
          <ul className="mt-3 space-y-2 text-sm text-[#52616B]">
            <li><strong className="text-[#101820]">{L(lang, 'Customer vs Operator separation', 'Séparation client / opérateur')}:</strong> {L(lang, 'Customer workspace administrators manage only their own organisation. Platform operators operate in a separate privileged console.', 'Les administrateurs clients gèrent uniquement leur organisation. Les opérateurs agissent dans une console distincte.')}</li>
            <li><strong className="text-[#101820]">{L(lang, 'Host isolation reference', 'Référence d’isolation d’hôte')}:</strong> {L(lang, 'Klockit separates Operator and customer hostnames with distinct Cloudflare Access audiences. Recorded as a future engineering reference — no Cloudflare config is created here.', 'Klockit sépare les hôtes opérateur et client via des audiences Cloudflare Access distinctes. Référence future — aucune config Cloudflare ici.')}</li>
            <li><strong className="text-[#101820]">{L(lang, 'Cross-project dependency', 'Dépendance inter-projets')}:</strong> {L(lang, 'Miledge technical-lead alignment and MILEDGE-ECCL-005 were not locally available during this prototype review; flagged in the handover reuse inventory.', 'L’alignement technique Miledge et MILEDGE-ECCL-005 n’étaient pas accessibles localement ; signalé dans l’inventaire de réutilisation.')}</li>
          </ul>
        </section>
      )}
    </div>
  );
}
