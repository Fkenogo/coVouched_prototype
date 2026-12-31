import { useState } from 'react';
import type { Language } from '../../domain/types';
import type { OperatorCommand } from '../../domain/operator';
import type { OperatorRoute, Partner360TabId } from '../../domain/operatorNavigation';
import type {
  OperatorAttentionItem,
  OperatorPartner360Projection,
} from '../../domain/operatorProjections';
import {
  btnCls,
  btnDangerCls,
  btnSecondaryCls,
  ConfirmCheckbox,
  inputCls,
  L as tr,
  StatusBadge,
} from '../OperatorShared';
import {
  ClaimStatusBadge,
  ClassificationBadge,
  P1DeniedState,
  P1EmptyState,
  PartnerRelationshipBadge,
  SeverityBadge,
} from './OperatorP1States';

function resolvePartnerAttentionDestination(
  item: OperatorAttentionItem,
  isTabPermitted: (tab: Partner360TabId) => boolean
): { tab: Partner360TabId; labelEn: string; labelFr: string } | null {
  switch (item.category) {
    case 'partner_access':
    case 'onboarding_blocker':
      return isTabPermitted('datasets')
        ? { tab: 'datasets', labelEn: 'View datasets & onboarding', labelFr: 'Voir jeux de données' }
        : null;
    case 'rep_authority':
    case 'org_claim':
      return isTabPermitted('relationship')
        ? { tab: 'relationship', labelEn: 'View relationship & contacts', labelFr: 'Voir relation et contacts' }
        : null;
    case 'commercial_request':
      return isTabPermitted('commercial')
        ? { tab: 'commercial', labelEn: 'View commercial proposals', labelFr: 'Voir propositions' }
        : null;
    case 'support_case':
    case 'incident':
      return isTabPermitted('history')
        ? { tab: 'history', labelEn: 'View history', labelFr: 'Voir l’historique' }
        : null;
    default:
      return null;
  }
}

export function OperatorP1Partner360({
  projection,
  activeTab,
  lang,
  onChangeTab,
  onBack,
  onNavigate,
  onCommand,
}: {
  projection: OperatorPartner360Projection;
  activeTab: Partner360TabId;
  lang: Language;
  onChangeTab: (tab: Partner360TabId) => void;
  onBack: () => void;
  onNavigate: (route: OperatorRoute) => void;
  onCommand: (command: OperatorCommand) => boolean;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{ text: string; tone: 'info' | 'warn' } | null>(null);

  if (!projection.permitted) {
    return (
      <P1DeniedState
        lang={lang}
        message={tr(
          lang,
          'Partner 360 requires the partners.view permission.',
          'La vue Partenaire 360 requiert l’autorisation partners.view.'
        )}
      />
    );
  }

  if (!projection.found) {
    return (
      <P1DeniedState
        lang={lang}
        title={tr(lang, 'Partner not found', 'Partenaire introuvable')}
        message={tr(
          lang,
          'The requested partner identifier does not match an accessible organisation record.',
          'L’identifiant partenaire demandé ne correspond à aucune organisation accessible.'
        )}
        action={
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] rounded border border-[#176480] bg-white px-3 py-1.5 text-xs font-medium text-[#176480]"
          >
            {tr(lang, 'Back to Partners', 'Retour aux partenaires')}
          </button>
        }
      />
    );
  }

  if (projection.notAPartner || !projection.header) {
    return (
      <P1DeniedState
        lang={lang}
        title={tr(lang, 'No partner relationship', 'Aucune relation partenaire')}
        message={tr(
          lang,
          'This organisation does not have an active partner relationship, so no Partner 360 workspace exists for it.',
          'Cette organisation ne dispose d’aucune relation partenaire active ; aucun espace Partenaire 360 n’existe pour elle.'
        )}
        action={
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] rounded border border-[#176480] bg-white px-3 py-1.5 text-xs font-medium text-[#176480]"
          >
            {tr(lang, 'Back to Partners', 'Retour aux partenaires')}
          </button>
        }
      />
    );
  }

  const h = projection.header;
  const activeTabMeta = projection.tabs.find((t) => t.id === activeTab) ?? projection.tabs[0];
  const isTabPermitted = (tabId: Partner360TabId) =>
    projection.tabs.some((t) => t.id === tabId && t.permitted);
  const accessControl = projection.accessControl;

  return (
    <div className="space-y-3" data-testid="operator-p1-partner-360" data-partner-org-id={h.id}>
      {/* Compact Partner 360 Header */}
      <section className="rounded border border-[#D9E0E3] bg-white px-4 pt-3 pb-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[34px] items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
            >
              ← {tr(lang, 'Back to Partners', 'Retour aux partenaires')}
            </button>
            {h.canViewOrganisation && (
              <button
                type="button"
                data-testid="partner360-open-org360"
                onClick={() =>
                  onNavigate({
                    area: 'directory',
                    segment: 'organisations',
                    orgId: h.id,
                    orgTab: 'summary',
                  })
                }
                className="inline-flex min-h-[34px] items-center gap-1 rounded border border-[#D9E0E3] px-2.5 py-0.5 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
              >
                {tr(lang, 'Organisation 360 →', 'Organisation 360 →')}
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge tone="neutral">{tr(lang, h.roleLabelEn, h.roleLabelFr)}</StatusBadge>
            <StatusBadge tone={h.readOnly ? 'warn' : 'ok'}>
              {h.readOnly
                ? tr(lang, 'Read-only', 'Lecture seule')
                : tr(lang, 'Guarded tools available', 'Outils encadrés disponibles')}
            </StatusBadge>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h2 className="text-lg font-semibold leading-tight text-[#101820]">{h.name}</h2>
              <span className="font-mono text-[11px] text-[#52616B]">{h.id}</span>
            </div>
            <p className="mt-0.5 text-xs text-[#52616B]">
              {h.city}, {h.country}
              {h.establishedAt ? ` · ${tr(lang, 'Partner since', 'Partenaire depuis')} ${h.establishedAt}` : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <ClassificationBadge
              classification={h.classification}
              label={tr(lang, h.classificationLabelEn, h.classificationLabelFr)}
            />
            <ClaimStatusBadge status={h.claimStatus} lang={lang} />
            <PartnerRelationshipBadge
              relationshipStatus={h.relationshipStatus}
              accessStatus={h.accessStatus}
              lang={lang}
            />
          </div>
        </div>

        {/* Underline tab strip */}
        <div
          role="tablist"
          aria-label={tr(lang, 'Partner 360 sections', 'Sections Partenaire 360')}
          className="mt-3 -mb-px flex gap-1 overflow-x-auto border-t border-[#E6ECEF] sm:flex-wrap sm:overflow-x-visible"
        >
          {projection.tabs.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onChangeTab(tab.id)}
                className={`min-h-[38px] shrink-0 whitespace-nowrap border-b-2 px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? 'border-[#176480] text-[#176480]'
                    : tab.permitted
                      ? 'border-transparent text-[#52616B] hover:border-[#C9DFE8] hover:text-[#101820]'
                      : 'border-transparent text-[#7B8790] hover:text-[#52616B]'
                }`}
              >
                {tr(lang, tab.labelEn, tab.labelFr)}
                {!tab.permitted ? ` (${tr(lang, 'Restricted', 'Restreint')})` : ''}
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid gap-3 xl:grid-cols-3">
        <div className="min-w-0 space-y-3 xl:col-span-2">
          {!activeTabMeta.permitted ? (
            <P1DeniedState
              lang={lang}
              message={tr(
                lang,
                activeTabMeta.permissionNoteEn ?? 'You do not have permission to view this tab.',
                activeTabMeta.permissionNoteFr ?? 'Vous n’avez pas l’autorisation de consulter cet onglet.'
              )}
            />
          ) : activeTab === 'summary' && projection.summary ? (
            <section className="rounded border border-[#D9E0E3] bg-white p-4 space-y-3">
              <h3 className="text-sm font-semibold text-[#101820]">
                {tr(lang, 'Summary', 'Résumé')}
              </h3>

              {/* Distinct relationship vs operational access representation */}
              <div className="divide-y divide-[#E6ECEF] rounded border border-[#E6ECEF]">
                <div className="grid grid-cols-1 gap-0.5 px-3 py-2 text-xs sm:grid-cols-3 sm:gap-3">
                  <span className="font-medium text-[#52616B]">{tr(lang, 'Canonical ID', 'ID canonique')}</span>
                  <span className="font-mono text-[11px] text-[#101820] sm:col-span-2">{h.id}</span>
                </div>
                <div className="grid grid-cols-1 gap-0.5 px-3 py-2 text-xs sm:grid-cols-3 sm:gap-3">
                  <span className="font-medium text-[#52616B]">{tr(lang, 'Relationship status', 'Statut de la relation')}</span>
                  <span className="sm:col-span-2">
                    <StatusBadge tone="ok">{tr(lang, 'Active partner relationship', 'Relation partenaire active')}</StatusBadge>
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-0.5 px-3 py-2 text-xs sm:grid-cols-3 sm:gap-3">
                  <span className="font-medium text-[#52616B]">{tr(lang, 'Operational access', 'Accès opérationnel')}</span>
                  <span className="sm:col-span-2">
                    <StatusBadge tone={projection.summary.accessStatus === 'suspended' ? 'danger' : 'ok'}>
                      {projection.summary.accessStatus === 'suspended'
                        ? tr(lang, 'Suspended (capability-scoped)', 'Suspendu (portée ciblée)')
                        : tr(lang, 'Active', 'Actif')}
                    </StatusBadge>
                  </span>
                </div>
              </div>

              {/* Actionable summary cards */}
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                <button
                  type="button"
                  data-testid="partner360-summary-onboarding"
                  onClick={() => onChangeTab('datasets')}
                  className="group rounded border border-[#E6ECEF] bg-[#F8FBFC] p-3 text-left transition-colors hover:border-[#176480] hover:bg-[#EEF6FA]"
                >
                  <p className="text-[11px] font-medium text-[#52616B]">
                    {tr(lang, 'Onboarding readiness', 'Préparation à l’intégration')}
                  </p>
                  <p className="mt-0.5 text-base font-semibold text-[#101820]">
                    {projection.summary.readyStageCount} / {projection.summary.totalStageCount}{' '}
                    {tr(lang, 'ready', 'prêt(s)')}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#52616B]">
                    {projection.summary.blockerCount} {tr(lang, 'blocker(s)', 'blocage(s)')}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-[#176480] group-hover:underline">
                    {tr(lang, 'Datasets →', 'Données →')}
                  </p>
                </button>

                <button
                  type="button"
                  data-testid="partner360-summary-datasets"
                  onClick={() => onChangeTab('datasets')}
                  className="group rounded border border-[#E6ECEF] bg-[#F8FBFC] p-3 text-left transition-colors hover:border-[#176480] hover:bg-[#EEF6FA]"
                >
                  <p className="text-[11px] font-medium text-[#52616B]">
                    {tr(lang, 'Batches & drafts', 'Lots et brouillons')}
                  </p>
                  <p className="mt-0.5 text-base font-semibold text-[#101820]">
                    {projection.summary.batchCount} / {projection.summary.activeDraftCount}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#52616B]">
                    {projection.summary.unresolvedDuplicateCount} {tr(lang, 'unresolved dup.', 'doubl. non rés.')}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-[#176480] group-hover:underline">
                    {tr(lang, 'Inspect →', 'Voir →')}
                  </p>
                </button>

                <button
                  type="button"
                  data-testid="partner360-summary-usage"
                  onClick={() => onChangeTab('usage')}
                  className="group rounded border border-[#E6ECEF] bg-[#F8FBFC] p-3 text-left transition-colors hover:border-[#176480] hover:bg-[#EEF6FA]"
                >
                  <p className="text-[11px] font-medium text-[#52616B]">
                    {tr(lang, 'Published opportunities', 'Opportunités publiées')}
                  </p>
                  <p className="mt-0.5 text-base font-semibold text-[#101820]">
                    {projection.summary.publishedOpportunityCount}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#52616B]">
                    {projection.summary.activeRepCount} {tr(lang, 'active rep(s)', 'rép. actif(s)')}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-[#176480] group-hover:underline">
                    {tr(lang, 'Usage →', 'Usage →')}
                  </p>
                </button>
              </div>

              {/* Compact commercial proposal row when permitted */}
              {isTabPermitted('commercial') && projection.summary.pendingProposalCount !== null && (
                <button
                  type="button"
                  data-testid="partner360-summary-commercial"
                  onClick={() => onChangeTab('commercial')}
                  className="flex w-full flex-wrap items-center justify-between gap-2 rounded border border-[#E6ECEF] bg-white px-3 py-2 text-left text-xs transition-colors hover:border-[#176480] hover:bg-[#EEF6FA]"
                >
                  <span className="text-[#52616B]">
                    <span className="font-medium text-[#101820]">
                      {tr(lang, 'Commercial proposals', 'Propositions commerciales')}:
                    </span>{' '}
                    {projection.summary.pendingProposalCount} {tr(lang, 'pending', 'en attente')}
                  </span>
                  <span className="font-medium text-[#176480]">
                    {tr(lang, 'View commercial →', 'Voir commercial →')}
                  </span>
                </button>
              )}

              <p className="rounded border border-[#E6ECEF] bg-[#F8F8F8] px-3 py-2 text-xs text-[#52616B]">
                {tr(lang, projection.summary.relationshipNoteEn, projection.summary.relationshipNoteFr)}
              </p>

              {/* Guarded Operational Access Control (reuses existing partnerAccess command) */}
              {accessControl && (
                <div className="rounded border border-[#D9E0E3] bg-[#F8FBFC] p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-[#52616B]">
                      {tr(lang, 'Operational access control', 'Contrôle d’accès opérationnel')}
                    </h4>
                    <StatusBadge tone={accessControl.suspended ? 'danger' : 'ok'}>
                      {accessControl.suspended
                        ? tr(lang, 'Suspended', 'Suspendu')
                        : tr(lang, 'Active', 'Actif')}
                    </StatusBadge>
                  </div>
                  <p className="text-xs text-[#52616B]">
                    {tr(
                      lang,
                      'Suspending operational access blocks partner workspace actions for this relationship only. Canonical organisation classification, claim approval, representative authority and existing batches/drafts remain unchanged.',
                      'Suspendre l’accès opérationnel bloque uniquement les actions de l’espace partenaire pour cette relation. La classification canonique, l’approbation d’annuaire, l’autorité des représentants et les lots/brouillons existants restent inchangés.'
                    )}
                  </p>
                  {statusNotice && (
                    <p
                      role="status"
                      aria-live="polite"
                      className={`rounded border px-2.5 py-1.5 text-xs ${
                        statusNotice.tone === 'warn'
                          ? 'border-[#F2D3A8] bg-[#FDF4E7] text-[#8A4B00]'
                          : 'border-[#C9DFE8] bg-[#EEF6FA] text-[#176480]'
                      }`}
                    >
                      {statusNotice.text}
                    </p>
                  )}
                  {!accessControl.canManage ? (
                    <p className="text-xs font-medium text-[#8A4B00]" data-testid="partner360-access-readonly">
                      {tr(
                        lang,
                        accessControl.permissionNoteEn ?? 'Read-only: requires partners.access.',
                        accessControl.permissionNoteFr ?? 'Lecture seule : requiert partners.access.'
                      )}
                    </p>
                  ) : !confirmOpen ? (
                    <button
                      type="button"
                      data-testid="partner360-toggle-access-btn"
                      className={accessControl.suspended ? btnCls : btnDangerCls}
                      onClick={() => setConfirmOpen(true)}
                    >
                      {accessControl.suspended
                        ? tr(lang, 'Restore partner access…', 'Rétablir l’accès partenaire…')
                        : tr(lang, 'Suspend partner access…', 'Suspendre l’accès partenaire…')}
                    </button>
                  ) : (
                    <div className="space-y-2 rounded border border-[#F2D3A8] bg-[#FDF4E7] p-3">
                      <p className="text-xs font-medium text-[#8A4B00]">
                        {accessControl.suspended
                          ? tr(lang, `Confirm restoration of operational access for ${h.name}.`, `Confirmer le rétablissement de l’accès opérationnel pour ${h.name}.`)
                          : tr(lang, `Confirm suspension of operational access for ${h.name}.`, `Confirmer la suspension de l’accès opérationnel pour ${h.name}.`)}
                      </p>
                      <label className="block text-xs font-medium text-[#101820]">
                        {tr(lang, 'Reason (required)', 'Motif (requis)')}
                        <input
                          className={`${inputCls} mt-1 block w-full`}
                          data-testid="partner360-access-reason"
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                        />
                      </label>
                      <ConfirmCheckbox
                        checked={confirmed}
                        onChange={setConfirmed}
                        label={tr(
                          lang,
                          'I confirm this capability-scoped partner operational access change.',
                          'Je confirme cette modification ciblée de l’accès opérationnel partenaire.'
                        )}
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          data-testid="partner360-access-confirm"
                          className={accessControl.suspended ? btnCls : btnDangerCls}
                          disabled={!reason.trim() || !confirmed}
                          onClick={() => {
                            const ok = onCommand({
                              kind: 'partnerAccess',
                              id: h.id,
                              suspended: !accessControl.suspended,
                              reason,
                            });
                            if (ok) {
                              setConfirmOpen(false);
                              setReason('');
                              setConfirmed(false);
                              setStatusNotice({
                                text: tr(
                                  lang,
                                  'Operational access change recorded in the audit trail. Organisation classification and claim approval are unchanged.',
                                  'Modification de l’accès opérationnel enregistrée dans le journal d’audit. La classification et l’approbation d’annuaire restent inchangées.'
                                ),
                                tone: 'info',
                              });
                            } else {
                              setStatusNotice({
                                text: tr(
                                  lang,
                                  'Unable to update operational access. Verify your permissions and reason.',
                                  'Impossible de modifier l’accès opérationnel. Vérifiez vos autorisations et le motif.'
                                ),
                                tone: 'warn',
                              });
                            }
                          }}
                        >
                          {accessControl.suspended
                            ? tr(lang, 'Confirm restoration', 'Confirmer le rétablissement')
                            : tr(lang, 'Confirm suspension', 'Confirmer la suspension')}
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
              )}
            </section>
          ) : activeTab === 'relationship' && projection.relationship ? (
            <section className="rounded border border-[#D9E0E3] bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#101820]">
                  {tr(lang, 'Relationship & contacts', 'Relation et contacts')}
                </h3>
                {projection.relationship.canViewOrganisation && (
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({
                        area: 'directory',
                        segment: 'organisations',
                        orgId: h.id,
                        orgTab: 'profile',
                      })
                    }
                    className="text-xs font-medium text-[#176480] hover:underline"
                  >
                    {tr(lang, 'Open Organisation 360 →', 'Ouvrir Organisation 360 →')}
                  </button>
                )}
              </div>

              <div className="divide-y divide-[#E6ECEF] rounded border border-[#E6ECEF]">
                {[
                  {
                    label: tr(lang, 'Canonical ID', 'ID canonique'),
                    value: <span className="font-mono text-[11px]">{projection.relationship.canonicalId}</span>,
                  },
                  {
                    label: tr(lang, 'Classification', 'Classification'),
                    value: tr(lang, projection.relationship.classificationLabelEn, projection.relationship.classificationLabelFr),
                  },
                  {
                    label: tr(lang, 'Relationship status', 'Statut de la relation'),
                    value: tr(lang, 'Active', 'Active'),
                  },
                  {
                    label: tr(lang, 'Scope', 'Portée'),
                    value: <span className="font-mono text-[11px]">{projection.relationship.scope}</span>,
                  },
                  {
                    label: tr(lang, 'Established date', 'Date de début'),
                    value: projection.relationship.establishedAt ?? tr(lang, 'Unavailable', 'Indisponible'),
                  },
                  {
                    label: tr(lang, 'Relationship owner', 'Responsable de relation'),
                    value: (
                      <span className="text-[#52616B]">
                        {tr(lang, projection.relationship.relationshipOwnerEn, projection.relationship.relationshipOwnerFr)}
                      </span>
                    ),
                  },
                  {
                    label: tr(lang, 'Agreement reference', 'Référence d’accord'),
                    value: (
                      <span className="text-[#52616B]">
                        {tr(lang, projection.relationship.agreementReferenceEn, projection.relationship.agreementReferenceFr)}
                      </span>
                    ),
                  },
                  {
                    label: tr(lang, 'Relationship note', 'Note de relation'),
                    value: tr(lang, projection.relationship.noteEn, projection.relationship.noteFr),
                  },
                ].map((row) => (
                  <div key={row.label} className="grid grid-cols-1 gap-0.5 px-3 py-2 text-xs sm:grid-cols-3 sm:gap-3">
                    <span className="font-medium text-[#52616B]">{row.label}</span>
                    <span className="text-[#101820] sm:col-span-2">{row.value}</span>
                  </div>
                ))}
              </div>

              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wide text-[#52616B]">
                  {tr(lang, 'Permitted organisation contact roles', 'Rôles de contact autorisés')} (
                  {projection.relationship.permittedContacts.length})
                </h4>
                {projection.relationship.permittedContacts.length === 0 ? (
                  <p className="mt-1.5 text-xs text-[#52616B]">
                    {tr(lang, 'No representative roles recorded for this partner.', 'Aucun rôle de représentant enregistré pour ce partenaire.')}
                  </p>
                ) : (
                  <div className="mt-1.5 overflow-x-auto rounded border border-[#E6ECEF]">
                    <table className="w-full min-w-[360px] text-left text-xs">
                      <thead className="bg-[#F8FBFC] text-[11px] font-medium text-[#52616B]">
                        <tr>
                          <th className="px-3 py-1.5">{tr(lang, 'Role', 'Rôle')}</th>
                          <th className="px-2 py-1.5">{tr(lang, 'Authority status', 'Statut d’autorité')}</th>
                          <th className="px-3 py-1.5 text-right">{tr(lang, 'Updated', 'Mis à jour')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E6ECEF]">
                        {projection.relationship.permittedContacts.map((rep) => (
                          <tr key={`${rep.roleTitle}-${rep.updatedAt}-${rep.authorityStatus}`}>
                            <td className="px-3 py-2 font-medium text-[#101820]">{rep.roleTitle}</td>
                            <td className="px-2 py-2">
                              <StatusBadge tone={rep.authorityStatus === 'active' ? 'ok' : rep.authorityStatus === 'suspended' ? 'warn' : 'danger'}>
                                {rep.authorityStatus}
                              </StatusBadge>
                            </td>
                            <td className="px-3 py-2 text-right whitespace-nowrap text-[#52616B]">
                              {rep.updatedAt}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <details className="rounded border border-[#C9DFE8] bg-[#EEF6FA]">
                <summary className="cursor-pointer select-none px-3 py-2 text-xs font-medium text-[#176480]">
                  {tr(lang, 'Provenance & contact privacy note', 'Note de provenance et confidentialité')}
                </summary>
                <div className="space-y-1.5 border-t border-[#C9DFE8] px-3 py-2 text-xs text-[#176480]">
                  <p>{tr(lang, projection.relationship.provenanceNoteEn, projection.relationship.provenanceNoteFr)}</p>
                  <p>{tr(lang, projection.relationship.contactPrivacyNoteEn, projection.relationship.contactPrivacyNoteFr)}</p>
                </div>
              </details>
            </section>
          ) : activeTab === 'datasets' && projection.datasets ? (
            <section className="rounded border border-[#D9E0E3] bg-white p-4 space-y-3">
              <h3 className="text-sm font-semibold text-[#101820]">
                {tr(lang, 'Datasets & onboarding (aggregates only)', 'Jeux de données et intégration (agrégats uniquement)')}
              </h3>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { label: tr(lang, 'Batches', 'Lots'), value: projection.datasets.batchCount },
                  { label: tr(lang, 'Missing consent', 'Sans consentement'), value: projection.datasets.consentMissingBatchCount },
                  { label: tr(lang, 'Active drafts', 'Brouillons actifs'), value: projection.datasets.activeDraftCount },
                  { label: tr(lang, 'Unresolved dup.', 'Doubl. non rés.'), value: projection.datasets.unresolvedDuplicateCount },
                  { label: tr(lang, 'Invites not sent', 'Non envoyées'), value: projection.datasets.invitationCounts.not_sent },
                  { label: tr(lang, 'Invites sent', 'Envoyées'), value: projection.datasets.invitationCounts.sent },
                  { label: tr(lang, 'Invites claimed', 'Réclamées'), value: projection.datasets.invitationCounts.claimed },
                  {
                    label: tr(lang, 'Declined / expired', 'Refusées / expirées'),
                    value: `${projection.datasets.invitationCounts.declined} / ${projection.datasets.invitationCounts.expired}`,
                  },
                ].map((stat) => (
                  <div key={stat.label} className="rounded border border-[#E6ECEF] bg-[#F8FBFC] p-2.5">
                    <span className="block text-[11px] text-[#52616B]">{stat.label}</span>
                    <strong className="mt-0.5 block text-base tabular-nums text-[#101820]">
                      {stat.value}
                    </strong>
                  </div>
                ))}
              </div>

              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wide text-[#52616B]">
                  {tr(lang, 'Onboarding stages & readiness', 'Étapes et préparation à l’intégration')}
                </h4>
                <div className="mt-1.5 overflow-x-auto rounded border border-[#E6ECEF]">
                  <table className="w-full min-w-[420px] text-left text-xs">
                    <thead className="bg-[#F8FBFC] text-[11px] font-medium text-[#52616B]">
                      <tr>
                        <th className="px-3 py-1.5">{tr(lang, 'Stage', 'Étape')}</th>
                        <th className="px-2 py-1.5">{tr(lang, 'Status', 'Statut')}</th>
                        <th className="px-3 py-1.5">{tr(lang, 'Detail', 'Détail')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6ECEF]">
                      {projection.datasets.stages.map((st) => (
                        <tr key={st.key}>
                          <td className="px-3 py-2 font-medium text-[#101820]">
                            {tr(lang, st.labelEn, st.labelFr)}
                          </td>
                          <td className="px-2 py-2">
                            <StatusBadge tone={st.status === 'done' ? 'ok' : st.status === 'blocked' ? 'danger' : 'warn'}>
                              {st.status === 'done'
                                ? tr(lang, 'Ready', 'Prêt')
                                : st.status === 'blocked'
                                  ? tr(lang, 'Blocked', 'Bloqué')
                                  : tr(lang, 'Pending', 'En attente')}
                            </StatusBadge>
                          </td>
                          <td className="px-3 py-2 text-[#52616B]">
                            {tr(lang, st.detailEn, st.detailFr)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <p className="rounded border border-[#E6ECEF] bg-[#F8F8F8] px-3 py-2 text-xs text-[#52616B]">
                {tr(lang, projection.datasets.importErrorsNoteEn, projection.datasets.importErrorsNoteFr)}
              </p>

              <details className="rounded border border-[#C9DFE8] bg-[#EEF6FA]">
                <summary className="cursor-pointer select-none px-3 py-2 text-xs font-medium text-[#176480]">
                  {tr(lang, 'Privacy & redaction boundary', 'Confidentialité et exclusion des données privées')}
                </summary>
                <p className="border-t border-[#C9DFE8] px-3 py-2 text-xs text-[#176480]">
                  {tr(lang, projection.datasets.privacyNoteEn, projection.datasets.privacyNoteFr)}
                </p>
              </details>
            </section>
          ) : activeTab === 'usage' && projection.usage ? (
            <section className="rounded border border-[#D9E0E3] bg-white p-4 space-y-3">
              <h3 className="text-sm font-semibold text-[#101820]">
                {tr(lang, 'Usage & adoption (aggregates only)', 'Utilisation et adoption (agrégats uniquement)')}
              </h3>
              <div className="overflow-x-auto rounded border border-[#E6ECEF]">
                <table className="w-full min-w-[440px] text-left text-xs">
                  <thead className="bg-[#F8FBFC] text-[11px] font-medium text-[#52616B]">
                    <tr>
                      <th className="px-3 py-1.5">{tr(lang, 'Metric', 'Indicateur')}</th>
                      <th className="px-2 py-1.5 text-right">{tr(lang, 'Value', 'Valeur')}</th>
                      <th className="px-2 py-1.5">{tr(lang, 'Denominator / Basis', 'Dénominateur / Base')}</th>
                      <th className="px-3 py-1.5">{tr(lang, 'Period', 'Période')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6ECEF]">
                    {projection.usage.metrics.map((m) => (
                      <tr key={m.id}>
                        <td className="px-3 py-2">
                          <span className="font-medium text-[#101820]">{tr(lang, m.labelEn, m.labelFr)}</span>
                          <span className="block text-[11px] text-[#52616B]">{tr(lang, m.noteEn, m.noteFr)}</span>
                        </td>
                        <td className="px-2 py-2 text-right font-semibold tabular-nums text-[#101820]">
                          {m.available ? m.value : tr(lang, 'Unavailable', 'Indisponible')}
                        </td>
                        <td className="px-2 py-2 text-[#52616B]">
                          {m.denominatorEn ? tr(lang, m.denominatorEn, m.denominatorFr ?? m.denominatorEn) : '—'}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap text-[#52616B]">
                          {tr(lang, m.periodEn, m.periodFr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <details className="rounded border border-[#C9DFE8] bg-[#EEF6FA]">
                <summary className="cursor-pointer select-none px-3 py-2 text-xs font-medium text-[#176480]">
                  {tr(lang, 'Privacy & aggregation note', 'Note de confidentialité et d’agrégation')}
                </summary>
                <p className="border-t border-[#C9DFE8] px-3 py-2 text-xs text-[#176480]">
                  {tr(lang, projection.usage.privacyNoteEn, projection.usage.privacyNoteFr)}
                </p>
              </details>
            </section>
          ) : activeTab === 'outcomes' && projection.outcomes ? (
            <section className="rounded border border-[#D9E0E3] bg-white p-4 space-y-3">
              <h3 className="text-sm font-semibold text-[#101820]">
                {tr(lang, 'Outcomes & value', 'Résultats et valeur')}
              </h3>
              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wide text-[#52616B]">
                  {tr(lang, 'Supported aggregate measures', 'Mesures agrégées disponibles')}
                </h4>
                <div className="mt-1.5 overflow-x-auto rounded border border-[#E6ECEF]">
                  <table className="w-full min-w-[400px] text-left text-xs">
                    <thead className="bg-[#F8FBFC] text-[11px] font-medium text-[#52616B]">
                      <tr>
                        <th className="px-3 py-1.5">{tr(lang, 'Measure', 'Mesure')}</th>
                        <th className="px-2 py-1.5 text-right">{tr(lang, 'Value', 'Valeur')}</th>
                        <th className="px-3 py-1.5">{tr(lang, 'Basis', 'Base')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6ECEF]">
                      {projection.outcomes.supportedMetrics.map((m) => (
                        <tr key={m.id}>
                          <td className="px-3 py-2">
                            <span className="font-medium text-[#101820]">{tr(lang, m.labelEn, m.labelFr)}</span>
                            <span className="block text-[11px] text-[#52616B]">{tr(lang, m.noteEn, m.noteFr)}</span>
                          </td>
                          <td className="px-2 py-2 text-right font-semibold tabular-nums text-[#101820]">
                            {m.value}
                          </td>
                          <td className="px-3 py-2 text-[#52616B]">
                            {m.denominatorEn ? tr(lang, m.denominatorEn, m.denominatorFr ?? m.denominatorEn) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wide text-[#52616B]">
                  {tr(lang, 'Unavailable / deferred measures', 'Mesures indisponibles / reportées')}
                </h4>
                <div className="mt-1.5 divide-y divide-[#E6ECEF] rounded border border-dashed border-[#D9E0E3] bg-[#F8FBFC]">
                  {projection.outcomes.unavailableMetrics.map((m) => (
                    <div key={m.id} className="flex flex-wrap items-start justify-between gap-2 px-3 py-2 text-xs">
                      <div>
                        <span className="font-medium text-[#101820]">{tr(lang, m.labelEn, m.labelFr)}</span>
                        <span className="block text-[11px] text-[#52616B]">{tr(lang, m.noteEn, m.noteFr)}</span>
                      </div>
                      <StatusBadge tone="neutral">{tr(lang, 'Unavailable', 'Indisponible')}</StatusBadge>
                    </div>
                  ))}
                </div>
              </div>

              <p className="rounded border border-[#E6ECEF] bg-[#F8F8F8] px-3 py-2 text-xs text-[#52616B]">
                {tr(lang, projection.outcomes.deferredNoteEn, projection.outcomes.deferredNoteFr)}
              </p>
            </section>
          ) : activeTab === 'commercial' && projection.commercial ? (
            <section className="rounded border border-[#D9E0E3] bg-white p-4 space-y-3">
              <h3 className="text-sm font-semibold text-[#101820]">
                {tr(lang, 'Commercial relationship (proposals only)', 'Relation commerciale (propositions uniquement)')}
              </h3>
              {projection.commercial.proposals.length === 0 ? (
                <P1EmptyState
                  title={tr(lang, 'No commercial proposals recorded', 'Aucune proposition commerciale enregistrée')}
                  description={tr(
                    lang,
                    'No commercial proposal metadata exists for this partner in the synthetic fixture.',
                    'Aucune métadonnée de proposition commerciale n’existe pour ce partenaire dans ce jeu synthétique.'
                  )}
                />
              ) : (
                <div className="overflow-x-auto rounded border border-[#E6ECEF]">
                  <table className="w-full min-w-[400px] text-left text-xs">
                    <thead className="bg-[#F8FBFC] text-[11px] font-medium text-[#52616B]">
                      <tr>
                        <th className="px-3 py-1.5">{tr(lang, 'Ref', 'Réf.')}</th>
                        <th className="px-2 py-1.5">{tr(lang, 'Proposal', 'Proposition')}</th>
                        <th className="px-2 py-1.5">{tr(lang, 'Status', 'Statut')}</th>
                        <th className="px-3 py-1.5 text-right">{tr(lang, 'Requested', 'Demandée')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6ECEF]">
                      {projection.commercial.proposals.map((p) => (
                        <tr key={p.id}>
                          <td className="px-3 py-2 font-mono text-[11px] font-medium text-[#101820]">{p.id}</td>
                          <td className="px-2 py-2">
                            <span className="font-medium text-[#101820]">{p.offerId}</span>
                            {(p.noteEn || p.noteFr) && (
                              <span className="block text-[11px] text-[#52616B]">{tr(lang, p.noteEn, p.noteFr)}</span>
                            )}
                          </td>
                          <td className="px-2 py-2">
                            <StatusBadge tone={p.status === 'approved' ? 'ok' : p.status === 'pending' ? 'warn' : 'neutral'}>
                              {p.status}
                            </StatusBadge>
                          </td>
                          <td className="px-3 py-2 text-right whitespace-nowrap text-[#52616B]">{p.requestedAt}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="rounded border border-[#F2D3A8] bg-[#FDF4E7] px-3 py-2 text-xs text-[#8A4B00]">
                {tr(lang, projection.commercial.noteEn, projection.commercial.noteFr)}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  data-testid="partner360-open-commercial-workspace"
                  // Note: `projection.commercial.proposals` projects canonical `ext.commercialRequests`, so `.id` is the canonical request ID (e.g. COM-001).
                  onClick={() => onNavigate({ area: 'commercial', commercialTab: 'requests', commercialRef: projection.commercial?.proposals[0]?.id })}
                  className="rounded border border-[#006B5E] bg-white px-3 py-1.5 text-xs font-medium text-[#006B5E] hover:bg-[#F0FAF8]"
                >
                  {tr(lang, 'Open in Commercial →', 'Ouvrir dans Commercial →')}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ area: 'commercial', commercialTab: 'entitlements' })}
                  className="rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-xs font-medium text-[#101820] hover:bg-[#F4F7F8]"
                >
                  {tr(lang, 'Entitlements →', 'Droits d’accès →')}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ area: 'commercial', commercialTab: 'payments' })}
                  className="rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-xs font-medium text-[#101820] hover:bg-[#F4F7F8]"
                >
                  {tr(lang, 'Payments →', 'Paiements →')}
                </button>
              </div>
            </section>
          ) : activeTab === 'history' && projection.history ? (
            <section className="rounded border border-[#D9E0E3] bg-white p-4 space-y-3">
              <h3 className="text-sm font-semibold text-[#101820]">
                {tr(lang, 'History & notes', 'Historique et notes')}
              </h3>
              {projection.history.entries.length === 0 ? (
                <P1EmptyState
                  title={tr(lang, 'No history entries available', 'Aucune entrée d’historique disponible')}
                  description={tr(
                    lang,
                    'No relationship, support, commercial or audit metadata entries exist for this partner in your current view.',
                    'Aucune entrée de relation, d’assistance, commerciale ou d’audit n’existe pour ce partenaire dans votre vue actuelle.'
                  )}
                />
              ) : (
                <div className="overflow-x-auto rounded border border-[#E6ECEF]">
                  <table className="w-full min-w-[360px] text-left text-xs">
                    <thead className="bg-[#F8FBFC] text-[11px] font-medium text-[#52616B]">
                      <tr>
                        <th className="px-3 py-1.5">{tr(lang, 'Event', 'Événement')}</th>
                        <th className="px-2 py-1.5">{tr(lang, 'Ref', 'Réf.')}</th>
                        <th className="px-2 py-1.5">{tr(lang, 'Status', 'Statut')}</th>
                        <th className="px-3 py-1.5 text-right">{tr(lang, 'Date', 'Date')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6ECEF]">
                      {projection.history.entries.map((entry) => (
                        <tr key={entry.id}>
                          <td className="px-3 py-2 font-medium text-[#101820]">
                            {tr(lang, entry.labelEn, entry.labelFr)}
                          </td>
                          <td className="px-2 py-2 font-mono text-[11px] text-[#52616B]">
                            {entry.reference}
                          </td>
                          <td className="px-2 py-2">
                            {entry.status ? <StatusBadge tone="neutral">{entry.status}</StatusBadge> : '—'}
                          </td>
                          <td className="px-3 py-2 text-right whitespace-nowrap text-[#52616B]">
                            {entry.date}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <details className="rounded border border-[#E6ECEF] bg-[#F8F8F8]">
                <summary className="cursor-pointer select-none px-3 py-2 text-xs font-medium text-[#52616B]">
                  {tr(lang, 'Audit & notes scope', 'Portée d’audit et notes')}
                </summary>
                <p className="border-t border-[#E6ECEF] px-3 py-2 text-xs text-[#52616B]">
                  {tr(lang, projection.history.noteEn, projection.history.noteFr)}
                </p>
              </details>
            </section>
          ) : null}
        </div>

        {/* Right rail: Partner attention + Related destinations */}
        <aside className="min-w-0 space-y-3">
          <section className="rounded border border-[#D9E0E3] bg-white p-3.5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#52616B]">
              {tr(lang, 'Partner attention', 'Points d’attention')} ({projection.attentionItems.length})
            </h3>
            <div className="mt-2 divide-y divide-[#E6ECEF]">
              {projection.attentionItems.length === 0 ? (
                <p className="py-1.5 text-xs text-[#52616B]">
                  {tr(lang, 'No open attention items linked to this partner.', 'Aucun point d’attention ouvert lié à ce partenaire.')}
                </p>
              ) : (
                projection.attentionItems.map((item) => {
                  const dest = resolvePartnerAttentionDestination(item, isTabPermitted);
                  return (
                    <div
                      key={item.id}
                      data-dedupe-key={item.dedupeKey}
                      className="py-2 first:pt-1 last:pb-0 text-xs"
                    >
                      <SeverityBadge severity={item.severity} lang={lang} />
                      <p className="mt-1 font-medium text-[#101820]">
                        {tr(lang, item.titleEn, item.titleFr)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#52616B]">
                        {tr(lang, item.summaryEn, item.summaryFr)}
                      </p>
                      {dest && (
                        <button
                          type="button"
                          onClick={() => onChangeTab(dest.tab)}
                          className="mt-1 text-[11px] font-medium text-[#176480] hover:underline"
                        >
                          {tr(lang, dest.labelEn, dest.labelFr)} →
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>

          <section className="rounded border border-[#D9E0E3] bg-white p-3.5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#52616B]">
              {tr(lang, 'Related destinations', 'Destinations liées')}
            </h3>
            <ul className="mt-2 divide-y divide-[#E6ECEF]">
              {projection.contextualActions.map((act) => (
                <li key={act.id} className="py-1.5 first:pt-0.5 last:pb-0">
                  <button
                    type="button"
                    disabled={!act.destination}
                    onClick={() => act.destination && onNavigate(act.destination)}
                    className="flex min-h-[34px] w-full items-center justify-between gap-2 text-left text-xs font-medium text-[#176480] hover:underline disabled:cursor-not-allowed disabled:text-[#7B8790] disabled:no-underline"
                  >
                    <span>{tr(lang, act.labelEn, act.labelFr)}</span>
                    <span aria-hidden="true">{act.destination ? '→' : '—'}</span>
                  </button>
                  <p className="text-[11px] text-[#52616B]">
                    {tr(lang, act.descriptionEn, act.descriptionFr)}
                  </p>
                  {act.permissionNoteEn && (
                    <p className="text-[11px] text-[#8A4B00]">
                      {tr(lang, act.permissionNoteEn, act.permissionNoteFr ?? act.permissionNoteEn)}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
