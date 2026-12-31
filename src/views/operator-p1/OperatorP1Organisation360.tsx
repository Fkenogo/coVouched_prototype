import type { Language } from '../../domain/types';
import type { OperatorRoute, Organisation360TabId } from '../../domain/operatorNavigation';
import type {
  OperatorAttentionItem,
  OperatorOrganisation360Projection,
} from '../../domain/operatorProjections';
import { L as tr, StatusBadge } from '../OperatorShared';
import {
  ClaimStatusBadge,
  ClassificationBadge,
  P1DeniedState,
  P1EmptyState,
  PartnerRelationshipBadge,
  SeverityBadge,
} from './OperatorP1States';

function resolveAttentionDestination(
  item: OperatorAttentionItem,
  isTabPermitted: (tab: Organisation360TabId) => boolean,
  hasPartnerToolDestination: OperatorRoute | null
):
  | { kind: 'tab'; tab: Organisation360TabId; labelEn: string; labelFr: string }
  | { kind: 'route'; route: OperatorRoute; labelEn: string; labelFr: string }
  | null {
  switch (item.category) {
    case 'rep_authority':
      return isTabPermitted('people')
        ? { kind: 'tab', tab: 'people', labelEn: 'View people & access', labelFr: 'Voir personnes et accès' }
        : null;
    case 'org_claim':
    case 'onboarding_blocker':
      return isTabPermitted('profile')
        ? { kind: 'tab', tab: 'profile', labelEn: 'View profile', labelFr: 'Voir le profil' }
        : null;
    case 'commercial_request':
      return isTabPermitted('commercial')
        ? { kind: 'tab', tab: 'commercial', labelEn: 'View commercial', labelFr: 'Voir commercial' }
        : null;
    case 'support_case':
    case 'incident':
      return isTabPermitted('history')
        ? { kind: 'tab', tab: 'history', labelEn: 'View history', labelFr: 'Voir l’historique' }
        : null;
    case 'partner_access':
      if (hasPartnerToolDestination) {
        return {
          kind: 'route',
          route: hasPartnerToolDestination,
          labelEn: 'Open Partner tools',
          labelFr: 'Ouvrir outils partenaires',
        };
      }
      return isTabPermitted('profile')
        ? { kind: 'tab', tab: 'profile', labelEn: 'View profile', labelFr: 'Voir le profil' }
        : null;
    default:
      return null;
  }
}

export function OperatorP1Organisation360({
  projection,
  activeTab,
  lang,
  onChangeTab,
  onBack,
  onNavigate,
}: {
  projection: OperatorOrganisation360Projection;
  activeTab: Organisation360TabId;
  lang: Language;
  onChangeTab: (tab: Organisation360TabId) => void;
  onBack: () => void;
  onNavigate: (route: OperatorRoute) => void;
}) {
  if (!projection.permitted) {
    return (
      <P1DeniedState
        lang={lang}
        message={tr(
          lang,
          'Organisation 360 requires the organisations.view permission.',
          'La vue Organisation 360 requiert l’autorisation organisations.view.'
        )}
      />
    );
  }

  if (!projection.found || !projection.header) {
    return (
      <P1DeniedState
        lang={lang}
        title={tr(lang, 'Organisation not found', 'Organisation introuvable')}
        message={tr(
          lang,
          'The requested organisation identifier does not match an accessible record.',
          'L’identifiant d’organisation demandé ne correspond à aucune fiche accessible.'
        )}
        action={
          <button
            type="button"
            onClick={onBack}
            className="min-h-[40px] rounded border border-[#176480] bg-white px-3 py-1.5 text-xs font-medium text-[#176480]"
          >
            {tr(lang, 'Back to Directory', 'Retour à l’annuaire')}
          </button>
        }
      />
    );
  }

  const h = projection.header;
  const activeTabMeta = projection.tabs.find((t) => t.id === activeTab) ?? projection.tabs[0];
  const isTabPermitted = (tabId: Organisation360TabId) =>
    projection.tabs.some((t) => t.id === tabId && t.permitted);
  const partnerToolAction = projection.contextualActions.find(
    (a) => a.id === 'act-open-partner' && a.destination !== null
  );
  const partnerToolDestination = partnerToolAction?.destination ?? null;
  const authorityToolAction = projection.contextualActions.find(
    (a) => a.id === 'act-open-org-legacy' && a.destination !== null
  );

  return (
    <div className="space-y-3" data-testid="operator-p1-org-360" data-org-id={h.id}>
      {/* Compact Organisation 360 Header */}
      <section className="rounded border border-[#D9E0E3] bg-white px-4 pt-3 pb-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[34px] items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
          >
            ← {tr(lang, 'Back to Directory', 'Retour à l’annuaire')}
          </button>
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge tone="neutral">
              {tr(lang, h.roleLabelEn, h.roleLabelFr)}
            </StatusBadge>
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
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <ClassificationBadge
              classification={h.classification}
              label={tr(lang, h.classificationLabelEn, h.classificationLabelFr)}
            />
            <ClaimStatusBadge status={h.claimStatus} lang={lang} />
            <PartnerRelationshipBadge
              relationshipStatus={h.partnerRelationshipStatus}
              accessStatus={h.partnerAccessStatus}
              lang={lang}
            />
          </div>
        </div>

        {/* Compact underline tab strip */}
        <div
          role="tablist"
          aria-label={tr(lang, 'Organisation 360 sections', 'Sections Organisation 360')}
          className="mt-3 -mb-px flex gap-1 overflow-x-auto border-t border-[#E6ECEF]"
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
                className={`min-h-[40px] shrink-0 whitespace-nowrap border-b-2 px-3 py-2 text-xs font-medium transition-colors ${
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
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#101820]">
                  {tr(lang, 'Summary', 'Résumé')}
                </h3>
                <p className="text-xs text-[#52616B]">
                  {tr(lang, projection.summary.statusSummaryEn, projection.summary.statusSummaryFr)}
                </p>
              </div>

              {/* Clickable summary cards linking to safe permitted tabs */}
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {isTabPermitted('people') ? (
                  <button
                    type="button"
                    data-testid="org360-summary-memberships"
                    onClick={() => onChangeTab('people')}
                    className="group rounded border border-[#E6ECEF] bg-[#F8FBFC] p-3 text-left transition-colors hover:border-[#176480] hover:bg-[#EEF6FA]"
                  >
                    <p className="text-[11px] font-medium text-[#52616B]">
                      {tr(lang, 'Memberships', 'Adhésions')}
                    </p>
                    <p className="mt-0.5 text-base font-semibold text-[#101820]">
                      {projection.summary.activeMemberCount} {tr(lang, 'active', 'actifs')}
                    </p>
                    <p className="mt-0.5 flex items-center justify-between text-[11px] text-[#52616B]">
                      <span>{projection.summary.suspendedMemberCount} {tr(lang, 'suspended', 'suspendus')}</span>
                      <span className="font-medium text-[#176480] group-hover:underline">
                        {tr(lang, 'People →', 'Personnes →')}
                      </span>
                    </p>
                  </button>
                ) : (
                  <div className="rounded border border-[#E6ECEF] bg-[#F8FBFC] p-3">
                    <p className="text-[11px] font-medium text-[#52616B]">
                      {tr(lang, 'Memberships', 'Adhésions')}
                    </p>
                    <p className="mt-0.5 text-base font-semibold text-[#101820]">
                      {projection.summary.activeMemberCount} {tr(lang, 'active', 'actifs')}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#52616B]">
                      {projection.summary.suspendedMemberCount} {tr(lang, 'suspended', 'suspendus')}
                    </p>
                  </div>
                )}

                {isTabPermitted('people') ? (
                  <button
                    type="button"
                    data-testid="org360-summary-representatives"
                    onClick={() => onChangeTab('people')}
                    className="group rounded border border-[#E6ECEF] bg-[#F8FBFC] p-3 text-left transition-colors hover:border-[#176480] hover:bg-[#EEF6FA]"
                  >
                    <p className="text-[11px] font-medium text-[#52616B]">
                      {tr(lang, 'Representatives', 'Représentants')}
                    </p>
                    <p className="mt-0.5 text-base font-semibold text-[#101820]">
                      {projection.summary.activeRepCount} {tr(lang, 'active', 'actifs')}
                    </p>
                    <p className="mt-0.5 flex items-center justify-between text-[11px] text-[#52616B]">
                      <span>
                        {projection.summary.suspendedRepCount} {tr(lang, 'susp.', 'susp.')} · {projection.summary.revokedRepCount} {tr(lang, 'rev.', 'rév.')}
                      </span>
                      <span className="font-medium text-[#176480] group-hover:underline">
                        {tr(lang, 'Authority →', 'Autorité →')}
                      </span>
                    </p>
                  </button>
                ) : (
                  <div className="rounded border border-[#E6ECEF] bg-[#F8FBFC] p-3">
                    <p className="text-[11px] font-medium text-[#52616B]">
                      {tr(lang, 'Representatives', 'Représentants')}
                    </p>
                    <p className="mt-0.5 text-base font-semibold text-[#101820]">
                      {projection.summary.activeRepCount} {tr(lang, 'active', 'actifs')}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#52616B]">
                      {projection.summary.suspendedRepCount} {tr(lang, 'suspended', 'suspendus')} · {projection.summary.revokedRepCount} {tr(lang, 'revoked', 'révoqués')}
                    </p>
                  </div>
                )}

                {projection.summary.openSupportCaseCount !== null && isTabPermitted('history') ? (
                  <button
                    type="button"
                    data-testid="org360-summary-support"
                    onClick={() => onChangeTab('history')}
                    className="group rounded border border-[#E6ECEF] bg-[#F8FBFC] p-3 text-left transition-colors hover:border-[#176480] hover:bg-[#EEF6FA]"
                  >
                    <p className="text-[11px] font-medium text-[#52616B]">
                      {tr(lang, 'Open support cases', 'Dossiers ouverts')}
                    </p>
                    <p className="mt-0.5 text-base font-semibold text-[#101820]">
                      {projection.summary.openSupportCaseCount}
                    </p>
                    <p className="mt-0.5 flex items-center justify-between text-[11px] text-[#52616B]">
                      <span>{tr(lang, 'Metadata only', 'Métadonnées')}</span>
                      <span className="font-medium text-[#176480] group-hover:underline">
                        {tr(lang, 'History →', 'Historique →')}
                      </span>
                    </p>
                  </button>
                ) : (
                  <div className="rounded border border-[#E6ECEF] bg-[#F8FBFC] p-3">
                    <p className="text-[11px] font-medium text-[#52616B]">
                      {tr(lang, 'Open support cases', 'Dossiers ouverts')}
                    </p>
                    <p className="mt-0.5 text-base font-semibold text-[#101820]">
                      {projection.summary.openSupportCaseCount === null
                        ? tr(lang, 'Restricted', 'Restreint')
                        : projection.summary.openSupportCaseCount}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#52616B]">
                      {tr(lang, 'Linked metadata only', 'Métadonnées liées uniquement')}
                    </p>
                  </div>
                )}
              </div>

              {/* Compact drill-down row for commercial proposals when permitted */}
              {isTabPermitted('commercial') && projection.commercial && (
                <button
                  type="button"
                  data-testid="org360-summary-commercial"
                  onClick={() => onChangeTab('commercial')}
                  className="flex w-full flex-wrap items-center justify-between gap-2 rounded border border-[#E6ECEF] bg-white px-3 py-2 text-left text-xs transition-colors hover:border-[#176480] hover:bg-[#EEF6FA]"
                >
                  <span className="text-[#52616B]">
                    <span className="font-medium text-[#101820]">
                      {tr(lang, 'Commercial proposals', 'Propositions commerciales')}:
                    </span>{' '}
                    {projection.commercial.pendingProposalCount ?? 0} {tr(lang, 'pending', 'en attente')} ·{' '}
                    {projection.commercial.totalProposalCount ?? 0} {tr(lang, 'total', 'total')}
                  </span>
                  <span className="font-medium text-[#176480]">
                    {tr(lang, 'View commercial →', 'Voir commercial →')}
                  </span>
                </button>
              )}

              <p className="rounded border border-[#E6ECEF] bg-[#F8F8F8] px-3 py-2 text-xs text-[#52616B]">
                {tr(lang, projection.summary.partnerNoteEn, projection.summary.partnerNoteFr)}
              </p>
            </section>
          ) : activeTab === 'profile' && projection.profile ? (
            <section className="rounded border border-[#D9E0E3] bg-white p-4 space-y-3">
              <h3 className="text-sm font-semibold text-[#101820]">
                {tr(lang, 'Profile & registration', 'Profil et enregistrement')}
              </h3>
              {/* Structured label-and-value rows */}
              <div className="divide-y divide-[#E6ECEF] rounded border border-[#E6ECEF]">
                {[
                  {
                    label: tr(lang, 'Directory type label', 'Libellé d’annuaire'),
                    value: tr(lang, projection.profile.typeLabelEn, projection.profile.typeLabelFr),
                  },
                  {
                    label: tr(lang, 'Display name', 'Nom affiché'),
                    value: projection.profile.displayName,
                  },
                  {
                    label: tr(lang, 'Country / City', 'Pays / Ville'),
                    value: `${projection.profile.country} · ${projection.profile.city}`,
                  },
                  {
                    label: tr(lang, 'Canonical ID', 'ID canonique'),
                    value: <span className="font-mono text-[11px]">{projection.profile.canonicalId}</span>,
                  },
                ].map((row) => (
                  <div key={row.label} className="grid grid-cols-1 gap-0.5 px-3 py-2 text-xs sm:grid-cols-3 sm:gap-3">
                    <span className="font-medium text-[#52616B]">{row.label}</span>
                    <span className="text-[#101820] sm:col-span-2">{row.value}</span>
                  </div>
                ))}
              </div>

              <details open={projection.profile.claimHistory.length <= 4} className="rounded border border-[#E6ECEF]">
                <summary className="cursor-pointer select-none px-3 py-2 text-xs font-semibold text-[#101820] hover:bg-[#F8FBFC]">
                  {tr(lang, 'Claim history (metadata only)', 'Historique de la demande (métadonnées uniquement)')} ({projection.profile.claimHistory.length})
                </summary>
                <div className="border-t border-[#E6ECEF]">
                  {projection.profile.claimHistory.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-[#52616B]">
                      {tr(lang, 'No claim history entries recorded.', 'Aucune entrée d’historique enregistrée.')}
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#E6ECEF]">
                      {projection.profile.claimHistory.map((entry) => (
                        <li key={entry.id} className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs">
                          <span className="font-medium text-[#101820]">{entry.action}</span>
                          <span className="shrink-0 text-[#52616B]">{entry.date}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </details>

              <details className="rounded border border-[#C9DFE8] bg-[#EEF6FA]">
                <summary className="cursor-pointer select-none px-3 py-2 text-xs font-medium text-[#176480]">
                  {tr(lang, 'Provenance & privacy note', 'Note de provenance et confidentialité')}
                </summary>
                <p className="border-t border-[#C9DFE8] px-3 py-2 text-xs text-[#176480]">
                  {tr(lang, projection.profile.provenanceNoteEn, projection.profile.provenanceNoteFr)}
                </p>
              </details>
            </section>
          ) : activeTab === 'people' && projection.people ? (
            <section className="rounded border border-[#D9E0E3] bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#101820]">
                  {tr(lang, 'People & access', 'Personnes et accès')}
                </h3>
                {authorityToolAction?.destination && (
                  <button
                    type="button"
                    onClick={() => onNavigate(authorityToolAction.destination!)}
                    className="text-xs font-medium text-[#176480] hover:underline"
                  >
                    {tr(lang, 'Guarded authority tools →', 'Outils d’autorité encadrés →')}
                  </button>
                )}
              </div>

              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wide text-[#52616B]">
                  {tr(lang, 'Membership roles', 'Rôles d’adhésion')} ({projection.people.activeMemberCount}{' '}
                  {tr(lang, 'active', 'actifs')}, {projection.people.suspendedMemberCount}{' '}
                  {tr(lang, 'suspended', 'suspendus')})
                </h4>
                {projection.people.memberRoles.length === 0 ? (
                  <p className="mt-1.5 text-xs text-[#52616B]">
                    {tr(lang, 'No institutional memberships recorded in this fixture.', 'Aucune adhésion institutionnelle enregistrée dans ce jeu de données.')}
                  </p>
                ) : (
                  <div className="mt-1.5 overflow-x-auto rounded border border-[#E6ECEF]">
                    <table className="w-full min-w-[280px] text-left text-xs">
                      <thead className="bg-[#F8FBFC] text-[11px] font-medium text-[#52616B]">
                        <tr>
                          <th className="px-3 py-1.5">{tr(lang, 'Role', 'Rôle')}</th>
                          <th className="px-3 py-1.5 text-right">{tr(lang, 'Status', 'Statut')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E6ECEF]">
                        {projection.people.memberRoles.map((m, i) => (
                          <tr key={i}>
                            <td className="px-3 py-1.5 font-medium text-[#101820]">
                              {tr(lang, m.roleTitleEn, m.roleTitleFr)}
                            </td>
                            <td className="px-3 py-1.5 text-right">
                              <StatusBadge tone={m.authorityStatus === 'active' ? 'ok' : 'warn'}>
                                {m.authorityStatus}
                              </StatusBadge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wide text-[#52616B]">
                  {tr(lang, 'Representatives', 'Représentants')} ({projection.people.representatives.length})
                </h4>
                {projection.people.representatives.length === 0 ? (
                  <p className="mt-1.5 text-xs text-[#52616B]">
                    {tr(lang, 'No representatives recorded.', 'Aucun représentant enregistré.')}
                  </p>
                ) : (
                  <div className="mt-1.5 overflow-x-auto rounded border border-[#E6ECEF]">
                    <table className="w-full min-w-[460px] text-left text-xs">
                      <thead className="bg-[#F8FBFC] text-[11px] font-medium text-[#52616B]">
                        <tr>
                          <th className="px-3 py-1.5">{tr(lang, 'Role', 'Rôle')}</th>
                          <th className="px-2 py-1.5">{tr(lang, 'Status', 'Statut')}</th>
                          <th className="px-2 py-1.5">{tr(lang, 'Verify', 'Vérifier')}</th>
                          <th className="px-2 py-1.5">{tr(lang, 'Offers', 'Offres')}</th>
                          <th className="px-2 py-1.5">{tr(lang, 'Manage', 'Gérer')}</th>
                          <th className="px-3 py-1.5 text-right">{tr(lang, 'Updated', 'Mis à jour')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E6ECEF]">
                        {projection.people.representatives.map((rep, idx) => (
                          <tr key={idx}>
                            <td className="px-3 py-2 font-medium text-[#101820]">{rep.roleTitle}</td>
                            <td className="px-2 py-2">
                              <StatusBadge
                                tone={
                                  rep.authorityStatus === 'active'
                                    ? 'ok'
                                    : rep.authorityStatus === 'suspended'
                                      ? 'warn'
                                      : 'danger'
                                }
                              >
                                {rep.authorityStatus}
                              </StatusBadge>
                            </td>
                            <td className="px-2 py-2 text-[#52616B]">
                              {rep.canVerifyRecords ? tr(lang, 'Yes', 'Oui') : tr(lang, 'No', 'Non')}
                            </td>
                            <td className="px-2 py-2 text-[#52616B]">
                              {rep.canIssueOffers ? tr(lang, 'Yes', 'Oui') : tr(lang, 'No', 'Non')}
                            </td>
                            <td className="px-2 py-2 text-[#52616B]">
                              {rep.canManageRepresentatives ? tr(lang, 'Yes', 'Oui') : tr(lang, 'No', 'Non')}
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
                  {tr(lang, 'Privacy & contact redaction note', 'Note de confidentialité')}
                </summary>
                <p className="border-t border-[#C9DFE8] px-3 py-2 text-xs text-[#176480]">
                  {tr(lang, projection.people.privacyNoteEn, projection.people.privacyNoteFr)}
                </p>
              </details>
            </section>
          ) : activeTab === 'activity' && projection.activity ? (
            <section className="rounded border border-[#D9E0E3] bg-white p-4 space-y-3">
              <h3 className="text-sm font-semibold text-[#101820]">
                {tr(lang, projection.activity.headingEn, projection.activity.headingFr)}
              </h3>
              <div className="overflow-x-auto rounded border border-[#E6ECEF]">
                <table className="w-full min-w-[360px] text-left text-xs">
                  <thead className="bg-[#F8FBFC] text-[11px] font-medium text-[#52616B]">
                    <tr>
                      <th className="px-3 py-1.5">{tr(lang, 'Metric', 'Indicateur')}</th>
                      <th className="px-3 py-1.5 text-right">{tr(lang, 'Value', 'Valeur')}</th>
                      <th className="px-3 py-1.5">{tr(lang, 'Scope note', 'Portée')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6ECEF]">
                    {projection.activity.metrics.map((metric) => (
                      <tr key={metric.id}>
                        <td className="px-3 py-2 font-medium text-[#101820]">
                          {tr(lang, metric.labelEn, metric.labelFr)}
                        </td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums text-[#101820]">
                          {metric.value}
                        </td>
                        <td className="px-3 py-2 text-[#52616B]">
                          {tr(lang, metric.noteEn, metric.noteFr)}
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
                  {tr(lang, projection.activity.privacyNoteEn, projection.activity.privacyNoteFr)}
                </p>
              </details>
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
                    'No claim, support, or audit metadata entries exist for this organisation in your current view.',
                    'Aucune entrée de demande, d’assistance ou d’audit n’existe pour cette organisation dans votre vue actuelle.'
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
                  {tr(lang, 'Audit scope note', 'Note sur la portée d’audit')}
                </summary>
                <p className="border-t border-[#E6ECEF] px-3 py-2 text-xs text-[#52616B]">
                  {tr(lang, projection.history.noteEn, projection.history.noteFr)}
                </p>
              </details>
            </section>
          ) : activeTab === 'commercial' && projection.commercial ? (
            <section className="rounded border border-[#D9E0E3] bg-white p-4 space-y-3">
              <h3 className="text-sm font-semibold text-[#101820]">
                {tr(lang, 'Commercial (read-only)', 'Commercial (lecture seule)')}
              </h3>
              <div className="divide-y divide-[#E6ECEF] rounded border border-[#E6ECEF]">
                <div className="grid grid-cols-1 gap-0.5 px-3 py-2 text-xs sm:grid-cols-3 sm:gap-3">
                  <span className="font-medium text-[#52616B]">{tr(lang, 'Status', 'Statut')}</span>
                  <span className="text-[#101820] sm:col-span-2">
                    {tr(lang, projection.commercial.statusLabelEn, projection.commercial.statusLabelFr)}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-0.5 px-3 py-2 text-xs sm:grid-cols-3 sm:gap-3">
                  <span className="font-medium text-[#52616B]">
                    {tr(lang, 'Pending proposals', 'Propositions en attente')}
                  </span>
                  <span className="font-semibold tabular-nums text-[#101820] sm:col-span-2">
                    {projection.commercial.pendingProposalCount ?? 0}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-0.5 px-3 py-2 text-xs sm:grid-cols-3 sm:gap-3">
                  <span className="font-medium text-[#52616B]">
                    {tr(lang, 'Total proposals', 'Total des propositions')}
                  </span>
                  <span className="font-semibold tabular-nums text-[#101820] sm:col-span-2">
                    {projection.commercial.totalProposalCount ?? 0}
                  </span>
                </div>
              </div>
              <p className="rounded border border-[#F2D3A8] bg-[#FDF4E7] px-3 py-2 text-xs text-[#8A4B00]">
                {tr(lang, projection.commercial.noteEn, projection.commercial.noteFr)}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  data-testid="org360-open-commercial-workspace"
                  onClick={() => onNavigate({ area: 'commercial', commercialTab: 'requests' })}
                  className="rounded border border-[#006B5E] bg-white px-3 py-1.5 text-xs font-medium text-[#006B5E] hover:bg-[#F0FAF8]"
                >
                  {tr(lang, 'Open Commercial requests →', 'Ouvrir demandes commerciales →')}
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
                  onClick={() => onNavigate({ area: 'commercial', commercialTab: 'billing' })}
                  className="rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-xs font-medium text-[#101820] hover:bg-[#F4F7F8]"
                >
                  {tr(lang, 'Billing →', 'Facturation →')}
                </button>
              </div>
            </section>
          ) : null}
        </div>

        {/* Compact right rail: Organisation attention + Related destinations */}
        <aside className="space-y-3">
          <section className="rounded border border-[#D9E0E3] bg-white p-3.5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[#52616B]">
              {tr(lang, 'Organisation attention', 'Points d’attention')} ({projection.attentionItems.length})
            </h3>
            <div className="mt-2 divide-y divide-[#E6ECEF]">
              {projection.attentionItems.length === 0 ? (
                <p className="py-1.5 text-xs text-[#52616B]">
                  {tr(lang, 'No open attention items linked to this organisation.', 'Aucun point d’attention ouvert lié à cette organisation.')}
                </p>
              ) : (
                projection.attentionItems.map((item) => {
                  const dest = resolveAttentionDestination(item, isTabPermitted, partnerToolDestination);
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
                          onClick={() =>
                            dest.kind === 'tab' ? onChangeTab(dest.tab) : onNavigate(dest.route)
                          }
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
