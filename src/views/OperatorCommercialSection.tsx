import { useState } from 'react';
import { getExtendedOperations } from '../domain';
import { ADVANCED_SERVICE_PLACEHOLDERS } from '../domain/operatorShell';
import type { CommercialSubsection } from '../domain/operatorShell';
import { OperatorCommercialPanel } from './OperatorServicePanels';
import { L, mutedCls, Notice, panelCls, PanelProps, StatusBadge, titleCls } from './OperatorShared';

export function OperatorCommercialSection(props: PanelProps) {
  const { state, lang } = props;
  const ext = getExtendedOperations(state);

  const tabs: { id: CommercialSubsection; en: string; fr: string }[] = [
    { id: 'overview', en: 'Commercial overview', fr: 'Vue commerciale' },
    { id: 'products', en: 'Products & services', fr: 'Produits et services' },
    { id: 'usage', en: 'Usage', fr: 'Utilisation' },
    { id: 'subscriptions', en: 'Subscriptions & entitlements', fr: 'Abonnements et droits' },
    { id: 'payments', en: 'Payments & receipts', fr: 'Paiements et reçus' },
    { id: 'follow_ups', en: 'Commercial follow-ups', fr: 'Suivis commerciaux' },
  ];

  const [subTab, setSubTab] = useState<CommercialSubsection>('overview');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={L(lang, 'Commercial sections', 'Sous-sections commerciales')}>
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={subTab === t.id}
            onClick={() => setSubTab(t.id)}
            className={`min-h-[38px] rounded border px-3 py-1.5 text-xs font-medium ${
              subTab === t.id
                ? 'border-[#176480] bg-[#176480] text-white'
                : 'border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
            }`}
          >
            {L(lang, t.en, t.fr)}
          </button>
        ))}
      </div>

      <Notice tone="warn">
        {L(
          lang,
          'Core Work Passport participation and ordinary verification remain free. No binding prices, charging rules, payment processing, billing enforcement or new commercial commitments exist in this prototype.',
          'La participation au Passeport professionnel de base et la vérification ordinaire restent gratuites. Aucun tarif ferme, règle de facturation, paiement ou droit n’est actif.'
        )}
      </Notice>

      {subTab === 'overview' && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Commercial overview (placeholder)', 'Vue commerciale (espace réservé)')}</h2>
          <p className={`mt-1 ${mutedCls}`}>
            {L(
              lang,
              'Illustrates future commercial oversight alongside the free core Work Passport principle.',
              'Illustre la supervision commerciale future aux côtés du principe de gratuité du passeport de base.'
            )}
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div className="rounded border border-[#D9E0E3] p-3">
              <span className="text-xs text-[#52616B]">{L(lang, 'Core Work Passport', 'Passeport de base')}</span>
              <strong className="mt-1 block text-lg text-[#35642B]">{L(lang, 'Free', 'Gratuit')}</strong>
            </div>
            <div className="rounded border border-[#D9E0E3] p-3">
              <span className="text-xs text-[#52616B]">{L(lang, 'Pending proposal requests', 'Demandes de proposition')}</span>
              <strong className="mt-1 block text-2xl tabular-nums text-[#101820]">
                {ext.commercialRequests.filter((r) => r.status === 'pending').length}
              </strong>
            </div>
            <div className="rounded border border-[#D9E0E3] p-3">
              <span className="text-xs text-[#52616B]">{L(lang, 'Potential advanced services', 'Services avancés potentiels')}</span>
              <strong className="mt-1 block text-2xl tabular-nums text-[#101820]">{ADVANCED_SERVICE_PLACEHOLDERS.length}</strong>
            </div>
          </div>

          <h3 className="mt-4 text-sm font-semibold text-[#101820]">{L(lang, 'Potential advanced services (not approved offers)', 'Services avancés potentiels (non approuvés)')}</h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {ADVANCED_SERVICE_PLACEHOLDERS.map((svc) => (
              <div key={svc.id} className="rounded border border-[#D9E0E3] p-3">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-sm text-[#101820]">{L(lang, svc.en, svc.fr)}</strong>
                  <StatusBadge tone="neutral">{L(lang, 'Concept', 'Concept')}</StatusBadge>
                </div>
                <p className="mt-1 text-xs text-[#52616B]">{L(lang, svc.descEn, svc.descFr)}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {subTab === 'products' && <OperatorCommercialPanel {...props} />}

      {subTab === 'usage' && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Usage (placeholder)', 'Utilisation (espace réservé)')}</h2>
          <p className={`mt-1 ${mutedCls}`}>
            {L(
              lang,
              'Future metered usage summaries for optional advanced services. No charging calculation or billing enforcement is implemented.',
              'Futurs résumés d’usage pour les services avancés facultatifs. Aucun calcul de facturation n’est implémenté.'
            )}
          </p>
          <div className="mt-3 rounded border border-dashed border-[#BFCBD0] p-4 text-sm text-[#52616B]">
            {L(lang, 'Synthetic placeholder: CV extraction batches, bulk onboarding runs, API calls and custom reports will appear here only after commercial ratification and engineering.', 'Espace réservé synthétique : lots d’extraction, intégrations en masse, appels API et rapports apparaîtront ici après ratification commerciale.')}
          </div>
        </section>
      )}

      {subTab === 'subscriptions' && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Subscriptions & entitlements (placeholder)', 'Abonnements et droits (espace réservé)')}</h2>
          <p className={`mt-1 ${mutedCls}`}>
            {L(
              lang,
              'Reference pattern informed by Klockit commercial projection (trial / paid continuation states). No entitlements are enforced in this prototype.',
              'Modèle de référence inspiré de la projection commerciale Klockit. Aucun droit n’est appliqué dans ce prototype.'
            )}
          </p>
          <div className="mt-3 rounded border border-dashed border-[#BFCBD0] p-4 text-sm text-[#52616B]">
            {L(lang, 'No active subscriptions or binding entitlement tiers. Core Work Passport remains free.', 'Aucun abonnement actif ni niveau de droit contraignant. Le passeport de base reste gratuit.')}
          </div>
        </section>
      )}

      {subTab === 'payments' && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Payments & receipts (placeholder)', 'Paiements et reçus (espace réservé)')}</h2>
          <div className="mt-3 rounded border border-dashed border-[#BFCBD0] p-4 text-sm text-[#52616B]">
            {L(lang, 'Payment processing is excluded from this prototype. No payment provider, invoice generation or receipt ledger is connected.', 'Le traitement des paiements est exclu de ce prototype. Aucun prestataire ni facturation n’est connecté.')}
          </div>
        </section>
      )}

      {subTab === 'follow_ups' && (
        <section className={panelCls}>
          <h2 className={titleCls}>{L(lang, 'Commercial follow-ups', 'Suivis commerciaux')}</h2>
          <p className={`mt-1 ${mutedCls}`}>{L(lang, 'Derived from synthetic commercial proposal requests. Use Products & services to review or decide.', 'Issus des demandes synthétiques de proposition commerciale.')}</p>
          <div className="mt-3 space-y-2">
            {ext.commercialRequests.map((req) => (
              <div key={req.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#D9E0E3] p-3 text-sm">
                <span>
                  <strong className="text-[#101820]">
                    {req.id} · {state.organisations.find((o) => o.id === req.organisationId)?.name ?? req.organisationId}
                  </strong>
                  <span className="block text-xs text-[#52616B]">{req.offerId} · {req.requestedAt}</span>
                </span>
                <StatusBadge tone={req.status === 'approved' ? 'ok' : req.status === 'declined' ? 'danger' : 'warn'}>{req.status}</StatusBadge>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
