import type { Language, OrganisationClassification, OrgClaimStatus } from '../../domain/types';
import type { DirectorySegmentId, OperatorRoute } from '../../domain/operatorNavigation';
import {
  formatOrgClaimLabel,
  type OperatorOrganisationDirectoryFilters,
  type OperatorOrganisationDirectoryProjection,
  type OperatorPartnerDirectoryFilters,
  type OperatorPartnerDirectoryProjection,
} from '../../domain/operatorProjections';
import { getOrganisationClassificationLabel } from '../../domain/organisationIdentity';
import { L as tr, StatusBadge } from '../OperatorShared';
import { OperatorP1PartnerDirectory } from './OperatorP1PartnerDirectory';
import {
  ClaimStatusBadge,
  ClassificationBadge,
  P1DeniedState,
  P1EmptyState,
  PartnerRelationshipBadge,
  SeverityBadge,
} from './OperatorP1States';

const CLASSIFICATIONS: OrganisationClassification[] = [
  'employer',
  'academic',
  'procurement',
  'bidder',
  'recruitment',
];

const CLAIM_STATUSES: OrgClaimStatus[] = [
  'approved',
  'under_review',
  'requested',
  'declined',
  'unclaimed',
];

export function OperatorP1Directory({
  projection,
  partnerProjection,
  segment,
  filters,
  partnerFilters,
  lang,
  onChangeSegment,
  onChangeFilters,
  onChangePartnerFilters,
  onSelectOrganisation,
  onSelectPartner,
  onNavigate,
}: {
  projection: OperatorOrganisationDirectoryProjection;
  partnerProjection: OperatorPartnerDirectoryProjection;
  segment: DirectorySegmentId;
  filters: OperatorOrganisationDirectoryFilters;
  partnerFilters: OperatorPartnerDirectoryFilters;
  lang: Language;
  onChangeSegment: (segment: DirectorySegmentId) => void;
  onChangeFilters: (next: OperatorOrganisationDirectoryFilters) => void;
  onChangePartnerFilters: (next: OperatorPartnerDirectoryFilters) => void;
  onSelectOrganisation: (orgId: string) => void;
  onSelectPartner: (partnerOrgId: string) => void;
  onNavigate: (route: OperatorRoute) => void;
}) {
  if (!projection.permitted && !partnerProjection.permitted) {
    return (
      <P1DeniedState
        lang={lang}
        message={tr(
          lang,
          'Directory requires organisations.view or partners.view permission.',
          'L’annuaire requiert l’autorisation organisations.view ou partners.view.'
        )}
      />
    );
  }

  return (
    <div className="space-y-4" data-testid="operator-p1-directory">
      <section className="rounded border border-[#D9E0E3] bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#101820]">
              {tr(lang, 'Unified Directory', 'Annuaire unifié')}
            </h2>
            <p className="mt-1 text-xs text-[#52616B] sm:text-sm">
              {tr(
                lang,
                'One canonical record per organisation. Partner relationships appear alongside the organisation classification without duplicating records.',
                'Une seule fiche canonique par organisation. Les relations partenaires apparaissent à côté de la classification sans dupliquer les fiches.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#52616B]">
            {projection.permitted && (
              <>
                <StatusBadge tone="neutral">
                  {projection.totalUnfiltered} {tr(lang, 'organisations', 'organisations')}
                </StatusBadge>
                <StatusBadge tone={projection.suspendedPartnerCount > 0 ? 'warn' : 'neutral'}>
                  {projection.partnerRelationshipCount} {tr(lang, 'with partner relationship', 'avec relation partenaire')}
                </StatusBadge>
              </>
            )}
            {!projection.permitted && partnerProjection.permitted && (
              <StatusBadge tone={partnerProjection.suspendedAccessCount > 0 ? 'warn' : 'neutral'}>
                {partnerProjection.totalUnfiltered} {tr(lang, 'active partner relationship(s)', 'relation(s) partenaire(s) active(s)')}
              </StatusBadge>
            )}
          </div>
        </div>

        <div
          role="tablist"
          aria-label={tr(lang, 'Directory segments', 'Segments de l’annuaire')}
          className="mt-4 flex gap-1.5 overflow-x-auto border-b border-[#E6ECEF] pb-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={segment === 'organisations'}
            onClick={() => onChangeSegment('organisations')}
            className={`min-h-[40px] shrink-0 whitespace-nowrap rounded px-3.5 py-2 text-xs font-medium ${
              segment === 'organisations'
                ? 'bg-[#176480] text-white'
                : projection.permitted
                  ? 'border border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
                  : 'border border-[#D9E0E3] bg-[#F8F8F8] text-[#7B8790] hover:bg-[#EEF2F5]'
            }`}
          >
            {tr(lang, 'Organisations', 'Organisations')}
            {projection.permitted ? ` (${projection.totalUnfiltered})` : ` (${tr(lang, 'Restricted', 'Restreint')})`}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={segment === 'partners'}
            onClick={() => onChangeSegment('partners')}
            className={`min-h-[40px] shrink-0 whitespace-nowrap rounded px-3.5 py-2 text-xs font-medium ${
              segment === 'partners'
                ? 'bg-[#176480] text-white'
                : partnerProjection.permitted
                  ? 'border border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
                  : 'border border-[#D9E0E3] bg-[#F8F8F8] text-[#7B8790] hover:bg-[#EEF2F5]'
            }`}
          >
            {tr(lang, 'Partners', 'Partenaires')}
            {partnerProjection.permitted ? ` (${partnerProjection.totalUnfiltered})` : ` (${tr(lang, 'Restricted', 'Restreint')})`}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={segment === 'individuals'}
            onClick={() => onChangeSegment('individuals')}
            className={`min-h-[40px] shrink-0 whitespace-nowrap rounded px-3.5 py-2 text-xs font-medium ${
              segment === 'individuals'
                ? 'bg-[#176480] text-white'
                : 'border border-[#D9E0E3] bg-[#F8F8F8] text-[#52616B] hover:bg-[#EEF2F5]'
            }`}
          >
            {tr(lang, 'Individuals (Phase 2+)', 'Personnes (Phase 2+)')}
          </button>
        </div>

        {segment === 'partners' && (
          <OperatorP1PartnerDirectory
            projection={partnerProjection}
            filters={partnerFilters}
            lang={lang}
            onChangeFilters={onChangePartnerFilters}
            onSelectPartner={onSelectPartner}
            onSelectOrganisation={onSelectOrganisation}
          />
        )}

        {segment === 'individuals' && (
          <div className="mt-4 rounded border border-[#D9E0E3] bg-[#F8FBFC] p-5">
            <h3 className="text-sm font-semibold text-[#101820]">
              {tr(lang, 'Full Individual Account 360 is deferred', 'La vue Compte individuel 360 complète est reportée')}
            </h3>
            <p className="mt-1 text-xs text-[#52616B]">
              {tr(
                lang,
                'Existing authorised platform account tools remain available in Existing tools → Platform accounts.',
                'Les outils autorisés de gestion des comptes plateforme restent disponibles dans Outils existants → Comptes plateforme.'
              )}
            </p>
            {projection.canViewAccounts ? (
              <button
                type="button"
                onClick={() => onNavigate({ area: 'existing', legacyTab: 'accounts' })}
                className="mt-3 min-h-[40px] rounded border border-[#176480] bg-white px-3 py-1.5 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
              >
                {tr(lang, 'Open Existing tools → Platform accounts', 'Ouvrir Outils existants → Comptes plateforme')}
              </button>
            ) : (
              <p className="mt-2 text-xs text-[#8A4B00]">
                {tr(lang, 'Requires accounts.view permission.', 'Requiert l’autorisation accounts.view.')}
              </p>
            )}
          </div>
        )}

        {segment === 'organisations' && !projection.permitted && (
          <div className="mt-4">
            <P1DeniedState
              lang={lang}
              message={tr(
                lang,
                'Organisation Directory requires the organisations.view permission.',
                'L’annuaire des organisations requiert l’autorisation organisations.view.'
              )}
            />
          </div>
        )}

        {segment === 'organisations' && projection.permitted && (
          <div className="mt-4 space-y-4">
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <label className="block text-xs font-medium text-[#52616B]">
                <span>{tr(lang, 'Search organisations', 'Rechercher une organisation')}</span>
                <input
                  type="search"
                  value={filters.query ?? ''}
                  onChange={(e) => onChangeFilters({ ...filters, query: e.target.value })}
                  placeholder={tr(lang, 'Name, ID, city, type…', 'Nom, ID, ville, type…')}
                  className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-sm text-[#101820] focus:border-[#176480] focus:outline-none"
                />
              </label>
              <label className="block text-xs font-medium text-[#52616B]">
                <span>{tr(lang, 'Classification', 'Classification')}</span>
                <select
                  value={filters.classification ?? 'all'}
                  onChange={(e) =>
                    onChangeFilters({
                      ...filters,
                      classification: e.target.value as OrganisationClassification | 'all',
                    })
                  }
                  className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 py-1.5 text-sm text-[#101820]"
                >
                  <option value="all">{tr(lang, 'All classifications', 'Toutes les classifications')}</option>
                  {CLASSIFICATIONS.map((c) => (
                    <option key={c} value={c}>
                      {getOrganisationClassificationLabel(c, lang)} ({projection.classificationCounts[c]})
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-medium text-[#52616B]">
                <span>{tr(lang, 'Claim status', 'Statut de la demande')}</span>
                <select
                  value={filters.claimStatus ?? 'all'}
                  onChange={(e) =>
                    onChangeFilters({
                      ...filters,
                      claimStatus: e.target.value as OrgClaimStatus | 'all',
                    })
                  }
                  className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 py-1.5 text-sm text-[#101820]"
                >
                  <option value="all">{tr(lang, 'All statuses', 'Tous les statuts')}</option>
                  {CLAIM_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {formatOrgClaimLabel(s, lang)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-medium text-[#52616B]">
                <span>{tr(lang, 'Partner relationship', 'Relation partenaire')}</span>
                <select
                  value={filters.partnerFilter ?? 'all'}
                  onChange={(e) =>
                    onChangeFilters({
                      ...filters,
                      partnerFilter: e.target.value as NonNullable<OperatorOrganisationDirectoryFilters['partnerFilter']>,
                    })
                  }
                  className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 py-1.5 text-sm text-[#101820]"
                >
                  <option value="all">{tr(lang, 'All organisations', 'Toutes les organisations')}</option>
                  <option value="partner_active">{tr(lang, 'With partner relationship', 'Avec relation partenaire')}</option>
                  {projection.canViewPartners && (
                    <option value="partner_suspended">{tr(lang, 'Partner access suspended', 'Accès partenaire suspendu')}</option>
                  )}
                  <option value="non_partner">{tr(lang, 'No partner relationship', 'Sans relation partenaire')}</option>
                </select>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52616B]">
              <span>
                {tr(
                  lang,
                  `Showing ${projection.totalFiltered} of ${projection.totalUnfiltered} canonical organisations`,
                  `Affichage de ${projection.totalFiltered} sur ${projection.totalUnfiltered} organisations canoniques`
                )}
              </span>
              {(filters.query ||
                (filters.classification && filters.classification !== 'all') ||
                (filters.claimStatus && filters.claimStatus !== 'all') ||
                (filters.partnerFilter && filters.partnerFilter !== 'all')) && (
                <button
                  type="button"
                  onClick={() =>
                    onChangeFilters({
                      query: '',
                      classification: 'all',
                      claimStatus: 'all',
                      partnerFilter: 'all',
                    })
                  }
                  className="text-xs font-medium text-[#176480] underline"
                >
                  {tr(lang, 'Reset filters', 'Réinitialiser les filtres')}
                </button>
              )}
            </div>

            {projection.items.length === 0 ? (
              <P1EmptyState
                title={tr(lang, 'No organisations match these filters', 'Aucune organisation ne correspond à ces filtres')}
                description={tr(
                  lang,
                  'Clear search or filter criteria to view all authorised organisations.',
                  'Effacez la recherche ou les filtres pour afficher toutes les organisations autorisées.'
                )}
              />
            ) : (
              <>
                {/* Desktop table */}
                <div className="hidden overflow-x-auto rounded border border-[#D9E0E3] lg:block">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="bg-[#F4F7F9] text-[#52616B]">
                      <tr>
                        <th className="px-3 py-2.5 font-semibold">{tr(lang, 'Organisation', 'Organisation')}</th>
                        <th className="px-3 py-2.5 font-semibold">{tr(lang, 'Classification', 'Classification')}</th>
                        <th className="px-3 py-2.5 font-semibold">{tr(lang, 'Location', 'Localisation')}</th>
                        <th className="px-3 py-2.5 font-semibold">{tr(lang, 'Claim', 'Demande')}</th>
                        <th className="px-3 py-2.5 font-semibold">{tr(lang, 'Partner relationship', 'Relation partenaire')}</th>
                        <th className="px-3 py-2.5 font-semibold">{tr(lang, 'People', 'Personnes')}</th>
                        <th className="px-3 py-2.5 font-semibold">{tr(lang, 'Attention', 'À traiter')}</th>
                        <th className="px-3 py-2.5 text-right font-semibold">{tr(lang, 'Action', 'Action')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6ECEF] bg-white">
                      {projection.items.map((row) => (
                        <tr
                          key={row.id}
                          data-org-id={row.id}
                          className="hover:bg-[#F8FBFC]"
                        >
                          <td className="px-3 py-3">
                            <button
                              type="button"
                              onClick={() => onSelectOrganisation(row.id)}
                              className="text-left font-semibold text-[#176480] hover:underline"
                            >
                              {row.name}
                            </button>
                            <div className="text-[11px] text-[#52616B]">{row.id}</div>
                          </td>
                          <td className="px-3 py-3">
                            <ClassificationBadge
                              classification={row.classification}
                              label={tr(lang, row.classificationLabelEn, row.classificationLabelFr)}
                            />
                          </td>
                          <td className="px-3 py-3 text-[#101820]">
                            {row.city}, {row.country}
                          </td>
                          <td className="px-3 py-3">
                            <ClaimStatusBadge status={row.claimStatus} lang={lang} />
                          </td>
                          <td className="px-3 py-3">
                            <PartnerRelationshipBadge
                              relationshipStatus={row.partnerRelationshipStatus}
                              accessStatus={row.partnerAccessStatus}
                              lang={lang}
                            />
                          </td>
                          <td className="px-3 py-3 text-[#52616B]">
                            <div>
                              {row.activeMemberCount} {tr(lang, 'members', 'membres')}
                              {row.suspendedMemberCount > 0 ? ` (${row.suspendedMemberCount} susp.)` : ''}
                            </div>
                            <div>
                              {row.activeRepCount} {tr(lang, 'reps', 'rép.')}
                              {row.suspendedRepCount > 0 ? ` (${row.suspendedRepCount} susp.)` : ''}
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            {row.attentionCount > 0 && row.highestSeverity ? (
                              <SeverityBadge severity={row.highestSeverity} lang={lang} />
                            ) : (
                              <span className="text-[#52616B]">—</span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => onSelectOrganisation(row.id)}
                              className="min-h-[36px] rounded border border-[#176480] bg-white px-2.5 py-1 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
                            >
                              {tr(lang, 'Open 360', 'Ouvrir 360')}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile & tablet cards */}
                <div className="space-y-2.5 lg:hidden">
                  {projection.items.map((row) => (
                    <article
                      key={row.id}
                      data-org-card-id={row.id}
                      className="rounded border border-[#D9E0E3] bg-white p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-[#101820]">{row.name}</h3>
                          <p className="text-xs text-[#52616B]">
                            {row.city}, {row.country} · {row.id}
                          </p>
                        </div>
                        {row.attentionCount > 0 && row.highestSeverity && (
                          <SeverityBadge severity={row.highestSeverity} lang={lang} />
                        )}
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        <ClassificationBadge
                          classification={row.classification}
                          label={tr(lang, row.classificationLabelEn, row.classificationLabelFr)}
                        />
                        <ClaimStatusBadge status={row.claimStatus} lang={lang} />
                        <PartnerRelationshipBadge
                          relationshipStatus={row.partnerRelationshipStatus}
                          accessStatus={row.partnerAccessStatus}
                          lang={lang}
                        />
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#E6ECEF] pt-2.5">
                        <span className="text-xs text-[#52616B]">
                          {row.activeMemberCount} {tr(lang, 'members', 'membres')} · {row.activeRepCount} {tr(lang, 'reps', 'rép.')}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSelectOrganisation(row.id)}
                          className="min-h-[40px] rounded border border-[#176480] bg-white px-3 py-1.5 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
                        >
                          {tr(lang, 'Open 360', 'Ouvrir 360')}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
