import type { Language } from '../../domain/types';
import type { OperatorRoute, Organisation360TabId } from '../../domain/operatorNavigation';
import type { OperatorOrganisation360Projection } from '../../domain/operatorProjections';
import { L as tr, StatusBadge } from '../OperatorShared';
import {
  ClaimStatusBadge,
  ClassificationBadge,
  P1DeniedState,
  P1EmptyState,
  PartnerRelationshipBadge,
  SeverityBadge,
} from './OperatorP1States';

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

  return (
    <div className="space-y-4" data-testid="operator-p1-org-360" data-org-id={h.id}>
      {/* Persistent Organisation 360 Header */}
      <section className="rounded border border-[#D9E0E3] bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[36px] items-center gap-1 rounded px-2 py-1 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
          >
            ← {tr(lang, 'Back to Directory', 'Retour à l’annuaire')}
          </button>
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge tone="neutral">
              {tr(lang, h.roleLabelEn, h.roleLabelFr)}
            </StatusBadge>
            <StatusBadge tone={h.readOnly ? 'warn' : 'ok'}>
              {h.readOnly
                ? tr(lang, 'Read-only context', 'Contexte lecture seule')
                : tr(lang, 'Authorised actions in Existing tools', 'Actions autorisées dans Outils existants')}
            </StatusBadge>
          </div>
        </div>

        <div className="mt-3">
          <p className="text-[11px] font-medium text-[#52616B]">
            {tr(lang, 'Canonical ID', 'ID canonique')}: <span className="font-mono">{h.id}</span>
          </p>
          <h2 className="mt-0.5 text-xl font-semibold text-[#101820]">{h.name}</h2>
          <p className="mt-1 text-xs text-[#52616B]">
            {h.city}, {h.country}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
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

        {/* Tab strip */}
        <div
          role="tablist"
          aria-label={tr(lang, 'Organisation 360 sections', 'Sections Organisation 360')}
          className="mt-4 flex gap-1.5 overflow-x-auto border-t border-[#E6ECEF] pt-3"
        >
          {projection.tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => onChangeTab(tab.id)}
              className={`min-h-[40px] shrink-0 whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium ${
                activeTab === tab.id
                  ? 'bg-[#176480] text-white'
                  : tab.permitted
                    ? 'border border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
                    : 'border border-[#E6ECEF] bg-[#F8F8F8] text-[#52616B]'
              }`}
            >
              {tr(lang, tab.labelEn, tab.labelFr)}
              {!tab.permitted ? ` (${tr(lang, 'Restricted', 'Restreint')})` : ''}
            </button>
          ))}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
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
            <section className="rounded border border-[#D9E0E3] bg-white p-4 sm:p-5 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-[#101820]">
                  {tr(lang, 'Summary', 'Résumé')}
                </h3>
                <p className="mt-1 text-sm text-[#52616B]">
                  {tr(lang, projection.summary.statusSummaryEn, projection.summary.statusSummaryFr)}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded border border-[#E6ECEF] bg-[#F8FBFC] p-3">
                  <p className="text-[11px] font-medium text-[#52616B]">
                    {tr(lang, 'Memberships', 'Adhésions')}
                  </p>
                  <p className="mt-1 text-lg font-semibold text-[#101820]">
                    {projection.summary.activeMemberCount} {tr(lang, 'active', 'actifs')}
                  </p>
                  <p className="text-[11px] text-[#52616B]">
                    {projection.summary.suspendedMemberCount} {tr(lang, 'suspended', 'suspendus')}
                  </p>
                </div>
                <div className="rounded border border-[#E6ECEF] bg-[#F8FBFC] p-3">
                  <p className="text-[11px] font-medium text-[#52616B]">
                    {tr(lang, 'Representatives', 'Représentants')}
                  </p>
                  <p className="mt-1 text-lg font-semibold text-[#101820]">
                    {projection.summary.activeRepCount} {tr(lang, 'active', 'actifs')}
                  </p>
                  <p className="text-[11px] text-[#52616B]">
                    {projection.summary.suspendedRepCount} {tr(lang, 'suspended', 'suspendus')} · {projection.summary.revokedRepCount} {tr(lang, 'revoked', 'révoqués')}
                  </p>
                </div>
                <div className="rounded border border-[#E6ECEF] bg-[#F8FBFC] p-3">
                  <p className="text-[11px] font-medium text-[#52616B]">
                    {tr(lang, 'Open support cases', 'Dossiers ouverts')}
                  </p>
                  <p className="mt-1 text-lg font-semibold text-[#101820]">
                    {projection.summary.openSupportCaseCount === null
                      ? tr(lang, 'Restricted', 'Restreint')
                      : projection.summary.openSupportCaseCount}
                  </p>
                  <p className="text-[11px] text-[#52616B]">
                    {tr(lang, 'Linked metadata only', 'Métadonnées liées uniquement')}
                  </p>
                </div>
              </div>
              <p className="rounded border border-[#E6ECEF] bg-[#F8F8F8] p-3 text-xs text-[#52616B]">
                {tr(lang, projection.summary.partnerNoteEn, projection.summary.partnerNoteFr)}
              </p>
            </section>
          ) : activeTab === 'profile' && projection.profile ? (
            <section className="rounded border border-[#D9E0E3] bg-white p-4 sm:p-5 space-y-4">
              <h3 className="text-base font-semibold text-[#101820]">
                {tr(lang, 'Profile & registration', 'Profil et enregistrement')}
              </h3>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-[#52616B]">{tr(lang, 'Canonical ID', 'ID canonique')}</dt>
                  <dd className="font-mono text-xs text-[#101820]">{projection.profile.canonicalId}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#52616B]">{tr(lang, 'Display name', 'Nom affiché')}</dt>
                  <dd className="font-medium text-[#101820]">{projection.profile.displayName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#52616B]">{tr(lang, 'Classification', 'Classification')}</dt>
                  <dd className="text-[#101820]">
                    {tr(lang, projection.profile.classificationLabelEn, projection.profile.classificationLabelFr)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#52616B]">{tr(lang, 'Directory type label', 'Libellé d’annuaire')}</dt>
                  <dd className="text-[#101820]">
                    {tr(lang, projection.profile.typeLabelEn, projection.profile.typeLabelFr)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#52616B]">{tr(lang, 'Country / City', 'Pays / Ville')}</dt>
                  <dd className="text-[#101820]">
                    {projection.profile.country} · {projection.profile.city}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#52616B]">{tr(lang, 'Partner relationship', 'Relation partenaire')}</dt>
                  <dd className="mt-0.5">
                    <PartnerRelationshipBadge
                      relationshipStatus={projection.profile.partnerRelationshipStatus}
                      accessStatus={projection.profile.partnerAccessStatus}
                      lang={lang}
                    />
                  </dd>
                </div>
              </dl>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[#52616B]">
                  {tr(lang, 'Claim history (metadata only)', 'Historique de la demande (métadonnées uniquement)')}
                </h4>
                {projection.profile.claimHistory.length === 0 ? (
                  <p className="mt-2 text-xs text-[#52616B]">
                    {tr(lang, 'No claim history entries recorded.', 'Aucune entrée d’historique enregistrée.')}
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-[#E6ECEF] rounded border border-[#E6ECEF]">
                    {projection.profile.claimHistory.map((entry) => (
                      <li key={entry.id} className="flex items-center justify-between px-3 py-2 text-xs">
                        <span className="font-medium text-[#101820]">{entry.action}</span>
                        <span className="text-[#52616B]">{entry.date}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <p className="rounded border border-[#C9DFE8] bg-[#EEF6FA] p-3 text-xs text-[#176480]">
                {tr(lang, projection.profile.provenanceNoteEn, projection.profile.provenanceNoteFr)}
              </p>
            </section>
          ) : activeTab === 'people' && projection.people ? (
            <section className="rounded border border-[#D9E0E3] bg-white p-4 sm:p-5 space-y-4">
              <h3 className="text-base font-semibold text-[#101820]">
                {tr(lang, 'People & access', 'Personnes et accès')}
              </h3>
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[#52616B]">
                  {tr(lang, 'Membership roles', 'Rôles d’adhésion')} ({projection.people.activeMemberCount}{' '}
                  {tr(lang, 'active', 'actifs')}, {projection.people.suspendedMemberCount}{' '}
                  {tr(lang, 'suspended', 'suspendus')})
                </h4>
                {projection.people.memberRoles.length === 0 ? (
                  <p className="mt-2 text-xs text-[#52616B]">
                    {tr(lang, 'No institutional memberships recorded in this fixture.', 'Aucune adhésion institutionnelle enregistrée dans ce jeu de données.')}
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-[#E6ECEF] rounded border border-[#E6ECEF]">
                    {projection.people.memberRoles.map((m, i) => (
                      <li key={i} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                        <span className="font-medium text-[#101820]">
                          {tr(lang, m.roleTitleEn, m.roleTitleFr)}
                        </span>
                        <StatusBadge tone={m.authorityStatus === 'active' ? 'ok' : 'warn'}>
                          {m.authorityStatus}
                        </StatusBadge>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-[#52616B]">
                  {tr(lang, 'Representatives', 'Représentants')}
                </h4>
                {projection.people.representatives.length === 0 ? (
                  <p className="mt-2 text-xs text-[#52616B]">
                    {tr(lang, 'No representatives recorded.', 'Aucun représentant enregistré.')}
                  </p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {projection.people.representatives.map((rep, idx) => (
                      <div key={idx} className="rounded border border-[#E6ECEF] bg-[#FCFDFE] p-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-[#101820]">{rep.roleTitle}</span>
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
                        </div>
                        <p className="mt-1 text-[#52616B]">
                          {tr(lang, 'Verify records', 'Vérifier dossiers')}:{' '}
                          {rep.canVerifyRecords ? tr(lang, 'Yes', 'Oui') : tr(lang, 'No', 'Non')} ·{' '}
                          {tr(lang, 'Issue offers', 'Émettre offres')}:{' '}
                          {rep.canIssueOffers ? tr(lang, 'Yes', 'Oui') : tr(lang, 'No', 'Non')} ·{' '}
                          {tr(lang, 'Manage reps', 'Gérer rép.')}:{' '}
                          {rep.canManageRepresentatives ? tr(lang, 'Yes', 'Oui') : tr(lang, 'No', 'Non')}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#52616B]">
                          {tr(lang, 'Updated', 'Mis à jour')}: {rep.updatedAt}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <p className="rounded border border-[#C9DFE8] bg-[#EEF6FA] p-3 text-xs text-[#176480]">
                {tr(lang, projection.people.privacyNoteEn, projection.people.privacyNoteFr)}
              </p>
            </section>
          ) : activeTab === 'activity' && projection.activity ? (
            <section className="rounded border border-[#D9E0E3] bg-white p-4 sm:p-5 space-y-4">
              <h3 className="text-base font-semibold text-[#101820]">
                {tr(lang, projection.activity.headingEn, projection.activity.headingFr)}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {projection.activity.metrics.map((metric) => (
                  <div key={metric.id} className="rounded border border-[#E6ECEF] bg-[#F8FBFC] p-3.5">
                    <p className="text-xs font-medium text-[#52616B]">
                      {tr(lang, metric.labelEn, metric.labelFr)}
                    </p>
                    <p className="mt-1 text-xl font-semibold text-[#101820]">{metric.value}</p>
                    <p className="mt-1 text-xs text-[#52616B]">
                      {tr(lang, metric.noteEn, metric.noteFr)}
                    </p>
                  </div>
                ))}
              </div>
              <p className="rounded border border-[#C9DFE8] bg-[#EEF6FA] p-3 text-xs text-[#176480]">
                {tr(lang, projection.activity.privacyNoteEn, projection.activity.privacyNoteFr)}
              </p>
            </section>
          ) : activeTab === 'history' && projection.history ? (
            <section className="rounded border border-[#D9E0E3] bg-white p-4 sm:p-5 space-y-4">
              <h3 className="text-base font-semibold text-[#101820]">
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
                <ul className="divide-y divide-[#E6ECEF] rounded border border-[#E6ECEF]">
                  {projection.history.entries.map((entry) => (
                    <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs">
                      <div className="min-w-0">
                        <span className="font-medium text-[#101820]">
                          {tr(lang, entry.labelEn, entry.labelFr)}
                        </span>
                        <span className="ml-2 text-[#52616B]">{entry.reference}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {entry.status && <StatusBadge tone="neutral">{entry.status}</StatusBadge>}
                        <span className="text-[#52616B]">{entry.date}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <p className="rounded border border-[#E6ECEF] bg-[#F8F8F8] p-3 text-xs text-[#52616B]">
                {tr(lang, projection.history.noteEn, projection.history.noteFr)}
              </p>
            </section>
          ) : activeTab === 'commercial' && projection.commercial ? (
            <section className="rounded border border-[#D9E0E3] bg-white p-4 sm:p-5 space-y-3">
              <h3 className="text-base font-semibold text-[#101820]">
                {tr(lang, 'Commercial (read-only)', 'Commercial (lecture seule)')}
              </h3>
              <p className="text-sm text-[#101820]">
                {tr(lang, projection.commercial.statusLabelEn, projection.commercial.statusLabelFr)}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded border border-[#E6ECEF] bg-[#F8FBFC] p-3">
                  <p className="text-xs text-[#52616B]">{tr(lang, 'Pending proposals', 'Propositions en attente')}</p>
                  <p className="mt-1 text-xl font-semibold text-[#101820]">
                    {projection.commercial.pendingProposalCount ?? 0}
                  </p>
                </div>
                <div className="rounded border border-[#E6ECEF] bg-[#F8FBFC] p-3">
                  <p className="text-xs text-[#52616B]">{tr(lang, 'Total proposals', 'Total des propositions')}</p>
                  <p className="mt-1 text-xl font-semibold text-[#101820]">
                    {projection.commercial.totalProposalCount ?? 0}
                  </p>
                </div>
              </div>
              <p className="rounded border border-[#F2D3A8] bg-[#FDF4E7] p-3 text-xs text-[#8A4B00]">
                {tr(lang, projection.commercial.noteEn, projection.commercial.noteFr)}
              </p>
            </section>
          ) : null}
        </div>

        {/* Right rail: Contextual Actions + Needs Attention */}
        <aside className="space-y-4">
          <section className="rounded border border-[#D9E0E3] bg-white p-4">
            <h3 className="text-sm font-semibold text-[#101820]">
              {tr(lang, 'Contextual actions', 'Actions contextuelles')}
            </h3>
            <p className="mt-1 text-xs text-[#52616B]">
              {tr(
                lang,
                'Organisation 360 is read-first. Sensitive actions remain inside preserved Existing tools.',
                'Organisation 360 est en lecture d’abord. Les actions sensibles restent dans Outils existants.'
              )}
            </p>
            <div className="mt-3 space-y-2">
              {projection.contextualActions.map((act) => (
                <div key={act.id} className="rounded border border-[#E6ECEF] bg-[#FCFDFE] p-2.5">
                  <button
                    type="button"
                    disabled={!act.destination}
                    onClick={() => act.destination && onNavigate(act.destination)}
                    className="min-h-[38px] w-full rounded border border-[#176480] bg-white px-2.5 py-1.5 text-left text-xs font-medium text-[#176480] hover:bg-[#EEF6FA] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {tr(lang, act.labelEn, act.labelFr)}
                  </button>
                  <p className="mt-1 text-[11px] text-[#52616B]">
                    {tr(lang, act.descriptionEn, act.descriptionFr)}
                  </p>
                  {act.permissionNoteEn && (
                    <p className="mt-0.5 text-[11px] text-[#8A4B00]">
                      {tr(lang, act.permissionNoteEn, act.permissionNoteFr ?? act.permissionNoteEn)}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="rounded border border-[#D9E0E3] bg-white p-4">
            <h3 className="text-sm font-semibold text-[#101820]">
              {tr(lang, 'Organisation attention', 'Points d’attention')} ({projection.attentionItems.length})
            </h3>
            <div className="mt-3 space-y-2">
              {projection.attentionItems.length === 0 ? (
                <p className="text-xs text-[#52616B]">
                  {tr(lang, 'No open attention items linked to this organisation.', 'Aucun point d’attention ouvert lié à cette organisation.')}
                </p>
              ) : (
                projection.attentionItems.map((item) => (
                  <div key={item.id} className="rounded border border-[#E6ECEF] bg-[#FCFDFE] p-2.5 text-xs">
                    <SeverityBadge severity={item.severity} lang={lang} />
                    <p className="mt-1 font-semibold text-[#101820]">
                      {tr(lang, item.titleEn, item.titleFr)}
                    </p>
                    <p className="mt-0.5 text-[#52616B]">
                      {tr(lang, item.summaryEn, item.summaryFr)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
