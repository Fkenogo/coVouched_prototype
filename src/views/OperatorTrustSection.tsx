import { useState } from 'react';
import { canOperate } from '../domain';
import {
  SYNTHETIC_DUPLICATE_IDENTITIES,
  SYNTHETIC_QUALIFICATION_INTEGRITY,
  SYNTHETIC_REPORTED_RECORDS,
  SYNTHETIC_TRUST_INCIDENTS,
} from '../domain/operatorShell';
import type { TrustRegisterItem } from '../domain/operatorShell';
import { OperatorEvaluationPanel } from './OperatorEvaluationPanel';
import { L, mutedCls, Notice, panelCls, PanelProps, StatusBadge, tinyCls, titleCls } from './OperatorShared';

type TrustSubTab =
  | 'boundaries'
  | 'claims'
  | 'authority'
  | 'reported'
  | 'qualification'
  | 'duplicates'
  | 'incidents'
  | 'evaluations';

function RegisterList({ items, lang }: { items: TrustRegisterItem[]; lang: PanelProps['lang'] }) {
  return (
    <div className="mt-3 space-y-2">
      {items.map((item) => (
        <div key={item.id} className="rounded border border-[#D9E0E3] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong className="text-sm text-[#101820]">
              {item.id} · {L(lang, item.titleEn, item.titleFr)}
            </strong>
            <StatusBadge tone={item.status === 'resolved' ? 'ok' : item.status === 'open' ? 'danger' : 'warn'}>
              {item.status}
            </StatusBadge>
          </div>
          <p className="mt-1 text-sm text-[#52616B]">{L(lang, item.contextEn, item.contextFr)}</p>
          <p className={`mt-1 ${tinyCls}`}>
            {L(lang, 'Responsible', 'Responsable')}: {L(lang, item.ownerEn, item.ownerFr)}
            {item.ref ? ` · Ref: ${item.ref}` : ''}
          </p>
        </div>
      ))}
    </div>
  );
}

export function OperatorTrustSection(props: PanelProps) {
  const { state, lang, actor } = props;
  const canOrgs = canOperate(state, actor, 'organisations.view');
  const canPartners = canOperate(state, actor, 'partners.view');
  const canEvals = canOperate(state, actor, 'evaluations.view');

  const tabs: { id: TrustSubTab; en: string; fr: string; allowed: boolean }[] = ([
    { id: 'boundaries', en: 'Authority & K7/K12', fr: 'Autorité et K7/K12', allowed: true },
    { id: 'claims', en: 'Organisation claims', fr: 'Demandes d’organisation', allowed: canOrgs },
    { id: 'authority', en: 'Institutional authority', fr: 'Autorité institutionnelle', allowed: canOrgs },
    { id: 'reported', en: 'Reported records', fr: 'Expériences signalées', allowed: true },
    { id: 'qualification', en: 'Qualification integrity', fr: 'Intégrité des qualifications', allowed: true },
    { id: 'duplicates', en: 'Duplicate identities', fr: 'Identités en doublon', allowed: true },
    { id: 'incidents', en: 'Trust incidents', fr: 'Incidents de confiance', allowed: true },
    { id: 'evaluations', en: 'Evaluations (metadata)', fr: 'Évaluations (métadonnées)', allowed: canEvals },
  ] as const).filter((t) => t.allowed);

  const [subTab, setSubTab] = useState<TrustSubTab>('boundaries');
  const activeTab: TrustSubTab = tabs.some((t) => t.id === subTab) ? subTab : 'boundaries';

  const nonPartnerOrgs = state.organisations.filter((o) => !o.isPartnerWorkspace);
  const repRows = state.organisations
    .filter((org) => (org.isPartnerWorkspace ? canPartners : canOrgs))
    .flatMap((org) =>
      org.representatives.map((rep) => ({ orgName: org.name, orgId: org.id, rep }))
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={L(lang, 'Trust and verification sections', 'Sous-sections confiance et vérification')}>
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

      {activeTab === 'boundaries' && (
        <div className="space-y-4">
          <section className={panelCls}>
            <h2 className={titleCls}>{L(lang, 'Verification authority boundaries', 'Frontières d’autorité de vérification')}</h2>
            <p className={`mt-1 ${mutedCls}`}>
              {L(
                lang,
                'Administrative oversight does not confer institutional verification authority. Operators cannot automatically confirm customer records or academic qualifications.',
                'La supervision administrative ne confère pas d’autorité de vérification institutionnelle. Les opérateurs ne peuvent pas confirmer automatiquement des expériences ou diplômes.'
              )}
            </p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#D9E0E3] text-xs uppercase text-[#52616B]">
                    <th className="py-2 pr-3">{L(lang, 'Actor', 'Acteur')}</th>
                    <th className="py-2 pr-3">{L(lang, 'Authority scope', 'Portée d’autorité')}</th>
                    <th className="py-2">{L(lang, 'Prototype status', 'Statut prototype')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F4] text-[#52616B]">
                  <tr>
                    <td className="py-2.5 pr-3 font-medium text-[#101820]">{L(lang, 'Academic institutions', 'Établissements académiques')}</td>
                    <td className="py-2.5 pr-3">{L(lang, 'Officially confirm only qualifications they awarded.', 'Confirment officiellement uniquement leurs propres diplômes.')}</td>
                    <td className="py-2.5"><StatusBadge tone="ok">{L(lang, 'Approved direction', 'Direction approuvée')}</StatusBadge></td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-medium text-[#101820]">{L(lang, 'Organisations & authorised reps', 'Organisations et représentants')}</td>
                    <td className="py-2.5 pr-3">{L(lang, 'Confirm records within established representative authority.', 'Confirment les expériences selon leur autorité établie.')}</td>
                    <td className="py-2.5"><StatusBadge tone="ok">{L(lang, 'Approved direction', 'Direction approuvée')}</StatusBadge></td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-medium text-[#101820]">{L(lang, 'Individual confirmations', 'Confirmations individuelles')}</td>
                    <td className="py-2.5 pr-3">{L(lang, 'Remain distinct from institutional confirmations.', 'Restent distinctes des confirmations institutionnelles.')}</td>
                    <td className="py-2.5"><StatusBadge tone="neutral">{L(lang, 'Distinct tier', 'Niveau distinct')}</StatusBadge></td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-medium text-[#101820]">{L(lang, 'External verification systems', 'Systèmes externes de vérification')}</td>
                    <td className="py-2.5 pr-3">{L(lang, 'Potential future engineering integrations.', 'Intégrations d’ingénierie potentielles futures.')}</td>
                    <td className="py-2.5"><StatusBadge tone="warn">{L(lang, 'Not implemented', 'Non implémenté')}</StatusBadge></td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-medium text-[#101820]">{L(lang, 'Platform operators', 'Opérateurs plateforme')}</td>
                    <td className="py-2.5 pr-3">{L(lang, 'Oversight, claims review & escalation only — no automatic verification authority.', 'Supervision, revue des demandes et escalade uniquement.')}</td>
                    <td className="py-2.5"><StatusBadge tone="danger">{L(lang, 'Boundary enforced', 'Frontière stricte')}</StatusBadge></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className={panelCls}>
            <h2 className={titleCls}>{L(lang, 'Academic carry-forward review (K7 & K12)', 'Revue du report académique (K7 et K12)')}</h2>
            <div className="mt-3 space-y-2 text-sm text-[#52616B]">
              <div className="rounded border border-[#D9E0E3] p-3">
                <strong className="text-[#101820]">K7 — {L(lang, 'Shared institutional partnership records', 'Registres partagés de partenariats institutionnels')}</strong>
                <p className="mt-1">
                  {L(
                    lang,
                    'Destination: Operator experience review → Engineering. Shared partnership records span Academic, Recruitment Agency and Operator workspaces and require one canonical record model in engineering (not duplicated in this prototype).',
                    'Destination : Revue d’expérience opérateur → Ingénierie. Les partenariats partagés couvrent les espaces académique, agence et opérateur et exigent un modèle canonique unique.'
                  )}
                </p>
              </div>
              <div className="rounded border border-[#D9E0E3] p-3">
                <strong className="text-[#101820]">K12 — {L(lang, 'Misdirected older seeded qualification requests', 'Anciennes demandes pré-remplies mal orientées')}</strong>
                <p className="mt-1">
                  {L(
                    lang,
                    'Destination: Operator oversight / Engineering cleanup. Two older seeded requests name other awarding bodies and can only be returned; workspaces may display them as pending until returned. Tracked in Qualification Integrity.',
                    'Destination : Supervision opérateur / nettoyage ingénierie. Deux anciennes demandes nomment d’autres organismes et ne peuvent qu’être retournées. Suivies dans Intégrité des qualifications.'
                  )}
                </p>
              </div>
            </div>
          </section>
        </div>
      )}

      {activeTab === 'claims' && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Organisation claims register', 'Registre des demandes d’organisation')}</h2>
          <p className={`mt-1 ${mutedCls}`}>{L(lang, 'Derived from local synthetic organisations. Claim approval does not automatically grant representative authority.', 'Issu des organisations synthétiques locales. L’approbation n’accorde pas automatiquement d’autorité.')}</p>
          <div className="mt-3 space-y-2">
            {nonPartnerOrgs.map((org) => (
              <div key={org.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#D9E0E3] p-3 text-sm">
                <span>
                  <strong className="text-[#101820]">{org.name}</strong>
                  <span className="block text-xs text-[#52616B]">{org.country} · {L(lang, org.typeEn, org.typeFr)}</span>
                </span>
                <StatusBadge tone={org.claimStatus === 'approved' ? 'ok' : org.claimStatus === 'declined' ? 'danger' : 'warn'}>
                  {org.claimStatus}
                </StatusBadge>
              </div>
            ))}
          </div>
        </section>
      )}

      {activeTab === 'authority' && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Institutional authority register', 'Registre d’autorité institutionnelle')}</h2>
          <p className={`mt-1 ${mutedCls}`}>{L(lang, 'Authorised representatives and delegated scopes. Manage representative status under Users → Organisations.', 'Représentants autorisés et portées déléguées. Gérez le statut sous Utilisateurs → Organisations.')}</p>
          <div className="mt-3 space-y-2">
            {repRows.map(({ orgId, orgName, rep }) => (
              <div key={`${orgId}-${rep.personId}`} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#D9E0E3] p-3 text-sm">
                <span>
                  <strong className="text-[#101820]">{rep.personName}</strong> — {rep.roleTitle}
                  <span className="block text-xs text-[#52616B]">{orgName} · {rep.scopeNote}</span>
                </span>
                <StatusBadge tone={rep.authorityStatus === 'active' ? 'ok' : rep.authorityStatus === 'suspended' ? 'warn' : 'danger'}>
                  {rep.authorityStatus}
                </StatusBadge>
              </div>
            ))}
          </div>
        </section>
      )}

      {activeTab === 'reported' && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Reported Work Passport records', 'Expériences signalées')}</h2>
          <Notice tone="warn">{L(lang, 'Synthetic register only. Private record payloads remain hidden from operators.', 'Registre synthétique uniquement. Le contenu privé reste masqué aux opérateurs.')}</Notice>
          <RegisterList items={SYNTHETIC_REPORTED_RECORDS} lang={lang} />
        </section>
      )}

      {activeTab === 'qualification' && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Qualification integrity register', 'Registre d’intégrité des qualifications')}</h2>
          <Notice tone="info">{L(lang, 'Includes Academic carry-forward item K12. Operators cannot verify academic qualifications.', 'Inclut le point de report académique K12. Les opérateurs ne vérifient pas les diplômes.')}</Notice>
          <RegisterList items={SYNTHETIC_QUALIFICATION_INTEGRITY} lang={lang} />
        </section>
      )}

      {activeTab === 'duplicates' && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Potential duplicate identities', 'Identités potentiellement en doublon')}</h2>
          <RegisterList items={SYNTHETIC_DUPLICATE_IDENTITIES} lang={lang} />
        </section>
      )}

      {activeTab === 'incidents' && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Trust incidents register', 'Registre des incidents de confiance')}</h2>
          <RegisterList items={SYNTHETIC_TRUST_INCIDENTS} lang={lang} />
        </section>
      )}

      {activeTab === 'evaluations' && <OperatorEvaluationPanel {...props} />}
    </div>
  );
}
