// COU-OP-COM-001-P1: Detail, preview and keyed confirmation panels for the Commercial workspace.
// Every confirmation panel carries an explicit `key` (Klockit commercial-confirmation-isolation pattern)
// so stale reasons or validation errors never carry across different target records.
import { useState } from 'react';
import type { DemoState, Language, PersonaId } from '../../domain/types';
import { canOperate, type OperatorCommand } from '../../domain/operator';
import {
  SUPPORTED_COMMERCIAL_CURRENCIES,
  formatMinorMoney,
  parseStrictPositiveInteger,
  projectBillingDocuments,
  resolveDefaultPaymentCurrency,
  type CommercialCurrency,
  type CommercialCustomerRef,
  type PaymentDestination,
  type PaymentMethod,
  type ProjectedBillingDocument,
  type ProjectedCommercialRequest,
  type ProjectedEntitlement,
  type ProjectedPayment,
  type ServiceDefinition,
} from '../../domain/operatorCommercial';
import { L as tr, StatusBadge, btnCls, btnSecondaryCls, inputCls, mutedCls, panelCls, tinyCls } from '../OperatorShared';

const tx = (lang: Language, t: { en: string; fr: string }) => (lang === 'fr' ? t.fr : t.en);

export function CommercialServiceDetail({
  service,
  pricingVersions,
  lang,
  onClose,
}: {
  service: ServiceDefinition;
  pricingVersions: {
    id: string;
    serviceId: string;
    versionNumber: number;
    status: string;
    chargingModel: string;
    label: { en: string; fr: string };
    unitLabel: { en: string; fr: string };
    price: { amountMinor: number; currency: CommercialCurrency } | null;
    effectiveFrom: string;
    effectiveTo: string | null;
    termsNote: { en: string; fr: string };
  }[];
  lang: Language;
  onClose: () => void;
}) {
  const versions = pricingVersions.filter((pv) => pv.serviceId === service.id);
  return (
    <div className={`${panelCls} space-y-3 border-emerald-200 bg-emerald-50/20`} data-testid="com-service-detail">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className={tinyCls}>{service.code} · {service.isCoreFree ? tr(lang, 'Protected free core (D-C06)', 'Socle gratuit protégé (D-C06)') : tr(lang, 'Service definition', 'Définition du service')}</p>
          <h3 className="text-base font-semibold text-[#101820]">{tx(lang, service.name)}</h3>
        </div>
        <button type="button" className={btnSecondaryCls} onClick={onClose}>
          {tr(lang, 'Close detail', 'Fermer le détail')}
        </button>
      </div>
      <p className="text-sm text-[#334155]">{tx(lang, service.description)}</p>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded border border-[#D9E0E3] bg-white p-3">
          <p className={tinyCls}>{tr(lang, 'Customer eligibility', 'Éligibilité client')}</p>
          <p className="mt-1 text-sm font-medium text-[#101820]">{service.eligibility.categories.join(', ')}</p>
          <p className={`mt-1 ${mutedCls}`}>{tx(lang, service.eligibility.note)}</p>
        </div>
        <div className="rounded border border-[#D9E0E3] bg-white p-3">
          <p className={tinyCls}>{tr(lang, 'Supported charging models', 'Modèles tarifaires pris en charge')}</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {service.chargingModels.map((m) => (
              <StatusBadge key={m} tone={m === 'free' ? 'ok' : m === 'unpriced' ? 'neutral' : 'warn'}>{m.replace(/_/g, ' ')}</StatusBadge>
            ))}
          </div>
        </div>
      </div>
      <div>
        <p className={`${tinyCls} mb-1.5`}>{tr(lang, 'Pricing version history (illustrative only)', 'Historique des versions tarifaires (illustratif)')}</p>
        {versions.length === 0 ? (
          <p className={mutedCls}>{tr(lang, 'No pricing versions exist. Services may exist in the catalogue without an approved price.', 'Aucune version tarifaire. Un service peut exister sans tarif approuvé.')}</p>
        ) : (
          <div className="overflow-x-auto rounded border border-[#D9E0E3] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#D9E0E3] bg-[#F4F7F8] text-xs uppercase text-[#475569]">
                <tr>
                  <th className="px-3 py-2">{tr(lang, 'Version', 'Version')}</th>
                  <th className="px-3 py-2">{tr(lang, 'Status', 'Statut')}</th>
                  <th className="px-3 py-2">{tr(lang, 'Illustrative rate', 'Tarif illustratif')}</th>
                  <th className="px-3 py-2">{tr(lang, 'Effective', 'Validité')}</th>
                </tr>
              </thead>
              <tbody>
                {versions.map((v) => (
                  <tr key={v.id} className="border-b border-[#EDF1F3] last:border-0">
                    <td className="px-3 py-2 font-medium text-[#101820]">{tx(lang, v.label)}</td>
                    <td className="px-3 py-2"><StatusBadge tone={v.status === 'illustrative_active' ? 'ok' : v.status === 'historical' ? 'neutral' : 'warn'}>{v.status.replace(/_/g, ' ')}</StatusBadge></td>
                    <td className="px-3 py-2 tabular-nums">{v.price ? formatMinorMoney(v.price.amountMinor, v.price.currency, lang) : tr(lang, 'Unpriced', 'Non tarifé')}</td>
                    <td className="px-3 py-2 text-xs text-[#475569]">{v.effectiveFrom} → {v.effectiveTo ?? tr(lang, 'present', 'en cours')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function CommercialRequestDetail({
  request,
  lang,
  isPartner,
  onOpenCustomer,
  onClose,
}: {
  request: ProjectedCommercialRequest;
  lang: Language;
  isPartner: boolean;
  onOpenCustomer: (orgId: string, partner: boolean) => void;
  onClose: () => void;
}) {
  return (
    <div className={`${panelCls} space-y-3 border-emerald-200 bg-emerald-50/20`} data-testid="com-request-detail">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className={tinyCls}>{request.id} · {request.source === 'canonical' ? tr(lang, 'Canonical record', 'Dossier canonique') : tr(lang, 'Synthetic demo record', 'Dossier démo synthétique')}</p>
          <h3 className="text-base font-semibold text-[#101820]">{tx(lang, request.serviceName)}</h3>
          <p className={mutedCls}>{request.customerName} · {request.requestedAt}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {request.customer.kind !== 'individual' && (
            <button
              type="button"
              className={btnSecondaryCls}
              data-testid="com-request-open-customer"
              onClick={() => onOpenCustomer(request.customer.id, isPartner)}
            >
              {isPartner ? tr(lang, 'Open Partner 360 →', 'Ouvrir Partenaire 360 →') : tr(lang, 'Open Organisation 360 →', 'Ouvrir Organisation 360 →')}
            </button>
          )}
          <button type="button" className={btnSecondaryCls} onClick={onClose}>
            {tr(lang, 'Close', 'Fermer')}
          </button>
        </div>
      </div>
      <p className="text-sm text-[#334155]">{tx(lang, request.note)}</p>
      <div className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
        {tr(
          lang,
          'Lifecycle boundary: accepting a proposal does NOT automatically activate entitlements, issue billing documents, or change customer permissions.',
          'Limite de cycle de vie : accepter une proposition n’active PAS automatiquement les droits, la facturation ou les accès.'
        )}
      </div>
      {request.decisionReason && (
        <div className="rounded border border-[#D9E0E3] bg-white p-3 text-sm">
          <p className={tinyCls}>{tr(lang, 'Decision history', 'Historique de décision')}</p>
          <p className="mt-1 font-medium text-[#101820]">{request.status.toUpperCase()} · {request.decidedAt ?? ''} · {request.decidedBy ?? ''}</p>
          <p className={`mt-1 ${mutedCls}`}>{request.decisionReason}</p>
        </div>
      )}
      <div>
        <p className={`${tinyCls} mb-1.5`}>{tr(lang, 'Proposals', 'Propositions')}</p>
        {request.proposals.length === 0 ? (
          <p className={mutedCls}>{tr(lang, 'No proposal prepared yet. Proposal creation remains a scaffold in P1.', 'Aucune proposition préparée.')}</p>
        ) : (
          <div className="space-y-2">
            {request.proposals.map((prop) => (
              <div key={prop.id} className="rounded border border-[#D9E0E3] bg-white p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#101820]">{prop.id} · v{prop.versionNumber}</span>
                  <StatusBadge tone={prop.status === 'accepted' ? 'ok' : prop.status === 'declined' ? 'danger' : 'warn'}>{prop.status}</StatusBadge>
                </div>
                <p className="mt-1 text-[#334155]">{tx(lang, prop.summary)}</p>
                <p className={`mt-1 text-xs ${mutedCls}`}>
                  {prop.proposedTotal ? formatMinorMoney(prop.proposedTotal.amountMinor, prop.proposedTotal.currency, lang) : tr(lang, 'Unpriced', 'Non tarifé')} · {tx(lang, prop.termsNote)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
      {request.agreement && (
        <div className="rounded border border-[#D9E0E3] bg-white p-3 text-sm">
          <p className={tinyCls}>{tr(lang, 'Linked commercial arrangement', 'Accord commercial associé')}</p>
          <p className="mt-1 font-semibold text-[#101820]">{request.agreement.reference} — {tx(lang, request.agreement.title)}</p>
          <p className={`mt-1 ${mutedCls}`}>{tx(lang, request.agreement.termsSnapshot)}</p>
          <p className="mt-1 text-xs text-[#475569]">{tr(lang, 'Entitlements:', 'Droits :')} {request.agreement.entitlementIds.join(', ')}</p>
        </div>
      )}
    </div>
  );
}

export function EntitlementDetail({
  entitlement,
  lang,
  onOpenConsumption,
  onClose,
}: {
  entitlement: ProjectedEntitlement;
  lang: Language;
  onOpenConsumption: (eventId: string) => void;
  onClose: () => void;
}) {
  return (
    <div className={`${panelCls} space-y-3 border-emerald-200 bg-emerald-50/20`} data-testid="com-entitlement-detail">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className={tinyCls}>{entitlement.reference} · {entitlement.entitlementType.replace(/_/g, ' ')}</p>
          <h3 className="text-base font-semibold text-[#101820]">{tx(lang, entitlement.serviceName)}</h3>
          <p className={mutedCls}>{entitlement.customerName}</p>
        </div>
        <button type="button" className={btnSecondaryCls} onClick={onClose}>
          {tr(lang, 'Close', 'Fermer')}
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded border border-[#D9E0E3] bg-white p-3">
          <p className={tinyCls}>{tr(lang, 'Validity', 'Validité')}</p>
          <p className="mt-1 text-sm font-medium text-[#101820]">{entitlement.validFrom} → {entitlement.validTo ?? tr(lang, 'No expiry', 'Sans expiration')}</p>
        </div>
        <div className="rounded border border-[#D9E0E3] bg-white p-3">
          <p className={tinyCls}>{tr(lang, 'Allocated / consumed / remaining', 'Alloué / consommé / restant')}</p>
          <p className="mt-1 text-sm font-medium tabular-nums text-[#101820]">
            {entitlement.allocatedUnits !== null
              ? `${entitlement.allocatedUnits} / ${entitlement.consumedUnits ?? 0} / ${entitlement.remainingUnits ?? 0}`
              : tr(lang, 'Not unit-based', 'Non basé sur unités')}
          </p>
        </div>
        <div className="rounded border border-[#D9E0E3] bg-white p-3">
          <p className={tinyCls}>{tr(lang, 'Originating arrangement', 'Accord d’origine')}</p>
          <p className="mt-1 text-sm font-medium text-[#101820]">{entitlement.agreementId ?? tr(lang, 'Free core / direct', 'Socle gratuit / direct')}</p>
        </div>
      </div>
      {entitlement.relatedConsumptionIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className={tinyCls}>{tr(lang, 'Related consumption:', 'Consommation liée :')}</span>
          {entitlement.relatedConsumptionIds.map((id) => (
            <button key={id} type="button" className={btnSecondaryCls} onClick={() => onOpenConsumption(id)}>
              {id} →
            </button>
          ))}
        </div>
      )}
      <div className="rounded border border-[#D9E0E3] bg-white p-3">
        <p className={`${tinyCls} mb-1`}>{tr(lang, 'Lifecycle history', 'Historique du cycle de vie')}</p>
        <ul className="space-y-1 text-xs text-[#334155]">
          {entitlement.lifecycleHistory.map((h, i) => (
            <li key={`${h.date}-${i}`}><strong>{h.date}</strong> · {h.actor} — {tx(lang, h.text)}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function BillingDocumentPreview({
  doc,
  lang,
  onOpenPayment,
  onClose,
}: {
  doc: ProjectedBillingDocument;
  lang: Language;
  onOpenPayment: (paymentId: string) => void;
  onClose: () => void;
}) {
  return (
    <div className={`${panelCls} space-y-3 border-emerald-200 bg-emerald-50/20`} data-testid="com-billing-detail">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className={tinyCls}>{tr(lang, 'ILLUSTRATIVE DOCUMENT — NOT A REAL INVOICE OR TAX DOCUMENT', 'DOCUMENT ILLUSTRATIF — PAS UNE FACTURE RÉELLE NI UN DOCUMENT FISCAL')}</p>
          <h3 className="text-base font-semibold text-[#101820]">{doc.reference} · {doc.customerName}</h3>
          <p className={mutedCls}>{tr(lang, 'Issued', 'Émis le')} {doc.issuedAt} · {tr(lang, 'Currency', 'Devise')}: {doc.currency}</p>
        </div>
        <button type="button" className={btnSecondaryCls} onClick={onClose}>
          {tr(lang, 'Close preview', 'Fermer l’aperçu')}
        </button>
      </div>
      <div className="overflow-x-auto rounded border border-[#D9E0E3] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#D9E0E3] bg-[#F4F7F8] text-xs uppercase text-[#475569]">
            <tr>
              <th className="px-3 py-2">{tr(lang, 'Line item', 'Ligne')}</th>
              <th className="px-3 py-2">{tr(lang, 'Pricing snapshot', 'Version tarifaire')}</th>
              <th className="px-3 py-2 text-right">{tr(lang, 'Qty', 'Qté')}</th>
              <th className="px-3 py-2 text-right">{tr(lang, 'Unit', 'Unitaire')}</th>
              <th className="px-3 py-2 text-right">{tr(lang, 'Total', 'Total')}</th>
            </tr>
          </thead>
          <tbody>
            {doc.lineItems.map((line) => (
              <tr key={line.id} className="border-b border-[#EDF1F3] last:border-0">
                <td className="px-3 py-2 text-[#101820]">{tx(lang, line.description)}</td>
                <td className="px-3 py-2 text-xs text-[#475569]">{line.pricingVersionLabel}</td>
                <td className="px-3 py-2 text-right tabular-nums">{line.quantity}</td>
                <td className="px-3 py-2 text-right tabular-nums">{formatMinorMoney(line.unitPriceMinor, line.currency, lang)}</td>
                <td className="px-3 py-2 text-right font-medium tabular-nums">{formatMinorMoney(line.lineTotalMinor, line.currency, lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#D9E0E3] bg-white p-3 text-sm">
        <span className="text-[#475569]">{tr(lang, 'Document total', 'Total du document')}</span>
        <span className="text-base font-semibold tabular-nums text-[#101820]">{formatMinorMoney(doc.totalMinor, doc.currency, lang)}</span>
      </div>
      <div className="rounded border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
        <p className="font-semibold">{tr(lang, 'Historical payment instruction snapshot (immutable)', 'Instantané historique d’instruction de paiement (immuable)')} — v{doc.paymentInstructionSnapshot.versionNumber}</p>
        <p className="mt-1">{doc.paymentInstructionSnapshot.providerName} · {doc.paymentInstructionSnapshot.accountName} · <code>{doc.paymentInstructionSnapshot.accountNumber}</code></p>
        <p className="mt-1">{lang === 'fr' ? doc.paymentInstructionSnapshot.instructionsFr : doc.paymentInstructionSnapshot.instructionsEn}</p>
      </div>
      <p className={`text-xs ${mutedCls}`}>{tx(lang, doc.historicalTermsNote)}</p>
      {doc.relatedPayments.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className={tinyCls}>{tr(lang, 'Related payments:', 'Paiements liés :')}</span>
          {doc.relatedPayments.map((rp) => (
            <button key={rp.paymentId} type="button" className={btnSecondaryCls} onClick={() => onOpenPayment(rp.paymentId)}>
              {rp.paymentRef} ({formatMinorMoney(rp.allocatedMinor, doc.currency, lang)}) →
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ManualPaymentRecordForm({
  state,
  actor,
  lang,
  onCommand,
  onCancel,
  onClearNotice,
}: {
  state: DemoState;
  actor: PersonaId;
  lang: Language;
  onCommand: (cmd: OperatorCommand) => boolean;
  onCancel: () => void;
  onClearNotice: () => void;
}) {
  const canPropose = canOperate(state, actor, 'commercial.propose');
  const initialOrgId = state.organisations.some((o) => o.id === 'org-glpa')
    ? 'org-glpa'
    : (state.organisations[0]?.id ?? '');
  const [orgId, setOrgId] = useState<string>(initialOrgId);
  const [billingDocumentId, setBillingDocumentId] = useState<string>('');
  const [currency, setCurrency] = useState<CommercialCurrency>(() =>
    initialOrgId ? resolveDefaultPaymentCurrency(state, actor, initialOrgId, 'BIF') : 'BIF'
  );
  const [method, setMethod] = useState<PaymentMethod>('bank_transfer');
  const [amountMinor, setAmountMinor] = useState<string>('50000');
  const [ref, setRef] = useState<string>('DEMO-TRANSFER-REF');
  const [reason, setReason] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const openBillsForOrg = orgId
    ? projectBillingDocuments(state, actor, lang).filter(
        (b) => b.customer.id === orgId && (b.status === 'issued_demo' || b.status === 'partially_paid_demo')
      )
    : [];

  if (!canPropose) {
    return (
      <div className={panelCls}>
        <p className={mutedCls}>{tr(lang, 'Recording simulated payments requires commercial.propose.', 'L’enregistrement simulé exige commercial.propose.')}</p>
      </div>
    );
  }

  const submit = () => {
    onClearNotice();
    const parsed = parseStrictPositiveInteger(amountMinor);
    if (parsed === null) {
      setError(
        tr(
          lang,
          'Enter a valid positive whole-number minor-unit amount (no decimals or extra characters).',
          'Saisissez un montant entier positif valide en unités mineures (sans décimales ni caractères supplémentaires).'
        )
      );
      return;
    }
    if (!ref.trim() || !reason.trim()) {
      setError(tr(lang, 'Reference and audit reason are required.', 'La référence et le motif d’audit sont requis.'));
      return;
    }
    if (billingDocumentId) {
      const match = openBillsForOrg.find((b) => b.id === billingDocumentId);
      if (!orgId || !match) {
        setError(tr(lang, 'Selected billing document does not match this customer.', 'Le document sélectionné ne correspond pas à ce client.'));
        return;
      }
      if (match.currency !== currency) {
        setError(
          tr(
            lang,
            `Currency mismatch: ${match.reference} is denominated in ${match.currency}.`,
            `Devise incompatible : ${match.reference} est libellé en ${match.currency}.`
          )
        );
        return;
      }
      if (match.status === 'paid_demo' || match.outstandingMinor <= 0) {
        setError(
          tr(
            lang,
            `Document already settled: ${match.reference} has no remaining balance.`,
            `Document déjà réglé : ${match.reference} n’a aucun solde restant.`
          )
        );
        return;
      }
      if (parsed > match.outstandingMinor) {
        setError(
          tr(
            lang,
            `Amount exceeds remaining balance (${formatMinorMoney(match.outstandingMinor, match.currency, lang)}) for ${match.reference}. Excess-payment allocation is deferred.`,
            `Le montant dépasse le solde restant (${formatMinorMoney(match.outstandingMinor, match.currency, lang)}) pour ${match.reference}. La gestion des trop-perçus est différée.`
          )
        );
        return;
      }
    }
    const customer: CommercialCustomerRef | null = orgId
      ? { kind: 'organisation', id: orgId, category: 'organisation' }
      : null;
    const ok = onCommand({
      kind: 'comPaymentRecord',
      customer,
      method,
      amountMinor: parsed,
      currency,
      submittedReference: ref.trim(),
      billingDocumentId: orgId && billingDocumentId ? billingDocumentId : null,
      reason: reason.trim(),
    });
    if (ok) {
      setError(null);
      onCancel();
    }
  };

  return (
    <div className={`${panelCls} space-y-3 border-amber-200 bg-amber-50/30`} data-testid="com-payment-record-form">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[#101820]">{tr(lang, 'Record simulated manual transfer (NO REAL FUNDS)', 'Enregistrer un transfert manuel simulé (AUCUN FONDS RÉEL)')}</h3>
        <button type="button" className={btnSecondaryCls} onClick={onCancel}>{tr(lang, 'Cancel', 'Annuler')}</button>
      </div>
      {error && <p className="text-xs font-medium text-red-700" data-testid="com-payment-form-error">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs font-medium text-[#334155]">
          {tr(lang, 'Customer (leave blank for unmatched)', 'Client (vide = non rapproché)')}
          <select
            data-testid="com-payment-customer-select"
            className={`${inputCls} mt-1 w-full`}
            value={orgId}
            onChange={(e) => {
              const nextOrg = e.target.value;
              setOrgId(nextOrg);
              setBillingDocumentId('');
              setError(null);
              if (nextOrg) setCurrency(resolveDefaultPaymentCurrency(state, actor, nextOrg, currency));
            }}
          >
            <option value="">{tr(lang, 'Unmatched transfer', 'Transfert non rapproché')}</option>
            {state.organisations.map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-[#334155]">
          {tr(lang, 'Billing document (optional)', 'Document de facturation (optionnel)')}
          <select
            data-testid="com-payment-bill-select"
            className={`${inputCls} mt-1 w-full`}
            value={billingDocumentId}
            disabled={!orgId || openBillsForOrg.length === 0}
            onChange={(e) => {
              const nextBillId = e.target.value;
              setBillingDocumentId(nextBillId);
              setError(null);
              const bill = openBillsForOrg.find((b) => b.id === nextBillId);
              if (bill) setCurrency(bill.currency);
            }}
          >
            <option value="">{tr(lang, 'None / unallocated', 'Aucun / non affecté')}</option>
            {openBillsForOrg.map((b) => (
              <option key={b.id} value={b.id}>
                {b.reference} ({formatMinorMoney(b.outstandingMinor, b.currency, lang)})
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs font-medium text-[#334155]">
          {tr(lang, 'Currency', 'Devise')}
          <select className={`${inputCls} mt-1 w-full`} value={currency} onChange={(e) => setCurrency(e.target.value as CommercialCurrency)}>
            {SUPPORTED_COMMERCIAL_CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="text-xs font-medium text-[#334155]">
          {tr(lang, 'Method', 'Méthode')}
          <select className={`${inputCls} mt-1 w-full`} value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
            <option value="bank_transfer">{tr(lang, 'Bank transfer', 'Virement bancaire')}</option>
            <option value="mobile_money">{tr(lang, 'Mobile money', 'Mobile money')}</option>
          </select>
        </label>
        <label className="text-xs font-medium text-[#334155]">
          {tr(lang, 'Amount (minor units)', 'Montant (unités mineures)')}
          <input className={`${inputCls} mt-1 w-full tabular-nums`} value={amountMinor} onChange={(e) => setAmountMinor(e.target.value)} />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-medium text-[#334155]">
          {tr(lang, 'Submitted reference', 'Référence soumise')}
          <input className={`${inputCls} mt-1 w-full`} value={ref} onChange={(e) => setRef(e.target.value)} />
        </label>
        <label className="text-xs font-medium text-[#334155]">
          {tr(lang, 'Audit reason (required)', 'Motif d’audit (requis)')}
          <input className={`${inputCls} mt-1 w-full`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={tr(lang, 'Demo transfer entry reason', 'Motif de saisie démo')} />
        </label>
      </div>
      <button type="button" className={btnCls} onClick={submit}>
        {tr(lang, 'Save simulated record', 'Enregistrer la simulation')}
      </button>
    </div>
  );
}

export function PaymentDetailPanel({
  payment,
  lang,
  onConfirm,
  onOpenBilling,
  onClose,
}: {
  payment: ProjectedPayment;
  lang: Language;
  onConfirm: (paymentId: string, decision: 'confirm' | 'reject', reason: string) => void;
  onOpenBilling: (billingId: string) => void;
  onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handle = (decision: 'confirm' | 'reject') => {
    if (!reason.trim()) {
      setError(tr(lang, 'Enter an audit reason before confirming or rejecting.', 'Saisissez un motif d’audit avant de confirmer ou rejeter.'));
      return;
    }
    setError(null);
    onConfirm(payment.id, decision, reason.trim());
  };

  return (
    <div className={`${panelCls} space-y-3 border-emerald-200 bg-emerald-50/20`} data-testid="com-payment-detail">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className={tinyCls}>{payment.reference} · {payment.method.replace(/_/g, ' ')}</p>
          <h3 className="text-base font-semibold text-[#101820]">{payment.customerName} — {formatMinorMoney(payment.amount.amountMinor, payment.amount.currency, lang)}</h3>
          <p className={mutedCls}>{tr(lang, 'Recorded by', 'Enregistré par')} <strong>{payment.recordedBy}</strong> · {payment.recordedAt}</p>
        </div>
        <button type="button" className={btnSecondaryCls} onClick={onClose}>{tr(lang, 'Close', 'Fermer')}</button>
      </div>
      {payment.unmatchedReason && (
        <div className="rounded border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          {tx(lang, payment.unmatchedReason)}
        </div>
      )}
      {payment.allocations.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className={tinyCls}>{tr(lang, 'Allocated to billing documents:', 'Affecté aux documents :')}</span>
          {payment.allocations.map((a) => (
            <button key={a.id} type="button" className={btnSecondaryCls} onClick={() => onOpenBilling(a.billingDocumentId)}>
              {a.billingDocumentId} ({formatMinorMoney(a.allocatedAmount.amountMinor, a.allocatedAmount.currency, lang)}) →
            </button>
          ))}
        </div>
      )}
      {payment.receipt && (
        <div className="rounded border border-emerald-200 bg-white p-3 text-sm" data-testid="com-receipt-preview">
          <p className={tinyCls}>{tr(lang, 'Simulated receipt evidence', 'Preuve de reçu simulé')}</p>
          <p className="mt-1 font-semibold text-[#101820]">{payment.receipt.reference} · {formatMinorMoney(payment.receipt.amount.amountMinor, payment.receipt.amount.currency, lang)}</p>
          <p className={`mt-1 text-xs ${mutedCls}`}>{tx(lang, payment.receipt.evidenceNote)}</p>
        </div>
      )}
      {payment.status === 'awaiting_confirmation' || payment.status === 'recorded_pending' ? (
        payment.canConfirm ? (
          <div className="space-y-2 rounded border border-[#D9E0E3] bg-white p-3">
            <p className="text-xs font-semibold text-[#101820]">{tr(lang, 'Independent confirmation (simulated)', 'Confirmation indépendante (simulée)')}</p>
            {error && <p className="text-xs font-medium text-red-700">{error}</p>}
            <input
              className={`${inputCls} w-full`}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={tr(lang, 'Audit reason for simulated decision', 'Motif d’audit pour la décision simulée')}
            />
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btnCls} onClick={() => handle('confirm')}>
                {tr(lang, 'Confirm (demo receipt)', 'Confirmer (reçu démo)')}
              </button>
              <button type="button" className={btnSecondaryCls} onClick={() => handle('reject')}>
                {tr(lang, 'Reject (demo)', 'Rejeter (démo)')}
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900" data-testid="com-approval-restricted">
            {payment.approvalRestriction === 'separate_approver'
              ? tr(lang, 'Independent approval required: the operator who recorded this payment cannot confirm it.', 'Approbation indépendante requise : l’opérateur ayant enregistré ce paiement ne peut pas le confirmer.')
              : tr(lang, 'Confirmation requires commercial.decide permission.', 'La confirmation exige l’autorisation commercial.decide.')}
          </div>
        )
      ) : null}
    </div>
  );
}

export function DestinationToggleConfirm({
  destination,
  lang,
  onConfirm,
  onCancel,
}: {
  destination: PaymentDestination;
  lang: Language;
  onConfirm: (id: string, nextEnabled: boolean, reason: string) => void;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const nextEnabled = !destination.enabled;

  return (
    <div className={`${panelCls} space-y-2 border-amber-200 bg-amber-50/40`} data-testid="com-dest-confirm">
      <p className="text-sm font-semibold text-[#101820]">
        {nextEnabled
          ? tr(lang, `Enable demo destination ${destination.country} · ${destination.currency} · ${destination.method}?`, `Activer la destination démo ${destination.country} · ${destination.currency} · ${destination.method} ?`)
          : tr(lang, `Disable demo destination ${destination.country} · ${destination.currency} · ${destination.method}?`, `Désactiver la destination démo ${destination.country} · ${destination.currency} · ${destination.method} ?`)}
      </p>
      <p className="text-xs text-amber-900">{tr(lang, 'Historical billing document instruction snapshots remain unchanged.', 'Les instantanés historiques des documents de facturation restent inchangés.')}</p>
      {error && <p className="text-xs font-medium text-red-700">{error}</p>}
      <input
        className={`${inputCls} w-full`}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder={tr(lang, 'Audit reason (required)', 'Motif d’audit (requis)')}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={btnCls}
          onClick={() => {
            if (!reason.trim()) {
              setError(tr(lang, 'Enter a reason for the audit trail.', 'Saisissez un motif pour le journal d’audit.'));
              return;
            }
            onConfirm(destination.id, nextEnabled, reason.trim());
          }}
        >
          {tr(lang, 'Confirm change', 'Confirmer')}
        </button>
        <button type="button" className={btnSecondaryCls} onClick={onCancel}>{tr(lang, 'Cancel', 'Annuler')}</button>
      </div>
    </div>
  );
}
