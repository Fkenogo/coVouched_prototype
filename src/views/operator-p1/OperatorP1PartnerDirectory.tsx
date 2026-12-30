import type { Language, OrganisationClassification } from '../../domain/types';
import type {
  OperatorPartnerDirectoryFilters,
  OperatorPartnerDirectoryProjection,
} from '../../domain/operatorProjections';
import { getOrganisationClassificationLabel } from '../../domain/organisationIdentity';
import { L as tr, StatusBadge } from '../OperatorShared';
import {
  ClassificationBadge,
  P1DeniedState,
  P1EmptyState,
  PartnerRelationshipBadge,
  SeverityBadge,
} from './OperatorP1States';

const CLASSIFICATIONS: OrganisationClassification[] = [
  'recruitment',
  'employer',
  'academic',
  'procurement',
  'bidder',
];

export function OperatorP1PartnerDirectory({
  projection,
  filters,
  lang,
  onChangeFilters,
  onSelectPartner,
  onSelectOrganisation,
}: {
  projection: OperatorPartnerDirectoryProjection;
  filters: OperatorPartnerDirectoryFilters;
  lang: Language;
  onChangeFilters: (next: OperatorPartnerDirectoryFilters) => void;
  onSelectPartner: (partnerOrgId: string) => void;
  onSelectOrganisation: (orgId: string) => void;
}) {
  if (!projection.permitted) {
    return (
      <P1DeniedState
        lang={lang}
        message={tr(
          lang,
          'Partners Directory requires the partners.view permission.',
          'L’annuaire des partenaires requiert l’autorisation partners.view.'
        )}
      />
    );
  }

  const hasActiveFilters = Boolean(
    filters.query ||
      (filters.classification && filters.classification !== 'all') ||
      (filters.accessStatus && filters.accessStatus !== 'all')
  );

  return (
    <div className="mt-4 space-y-4" data-testid="operator-p1-partner-directory">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52616B]">
        <p className="max-w-2xl">
          {tr(
            lang,
            'Derived strictly from genuine active partner relationships. Organisation classification and partner operational access remain separate.',
            'Dérivé strictement des relations partenaires actives réelles. La classification de l’organisation et l’accès opérationnel partenaire restent distincts.'
          )}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge tone="ok">
            {projection.activeAccessCount} {tr(lang, 'active access', 'accès actif')}
          </StatusBadge>
          {projection.suspendedAccessCount > 0 && (
            <StatusBadge tone="danger">
              {projection.suspendedAccessCount} {tr(lang, 'suspended', 'suspendu(s)')}
            </StatusBadge>
          )}
          <StatusBadge tone="neutral">
            {projection.totalBatches} {tr(lang, 'batches', 'lots')} · {projection.totalActiveDrafts}{' '}
            {tr(lang, 'drafts', 'brouillons')}
          </StatusBadge>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-3">
        <label className="block text-xs font-medium text-[#52616B]">
          <span>{tr(lang, 'Search partners', 'Rechercher un partenaire')}</span>
          <input
            type="search"
            value={filters.query ?? ''}
            onChange={(e) => onChangeFilters({ ...filters, query: e.target.value })}
            placeholder={tr(lang, 'Name, ID, city, country…', 'Nom, ID, ville, pays…')}
            className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-sm text-[#101820] focus:border-[#176480] focus:outline-none"
          />
        </label>
        <label className="block text-xs font-medium text-[#52616B]">
          <span>{tr(lang, 'Organisation classification', 'Classification organisation')}</span>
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
                {getOrganisationClassificationLabel(c, lang)}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs font-medium text-[#52616B]">
          <span>{tr(lang, 'Operational access', 'Accès opérationnel')}</span>
          <select
            value={filters.accessStatus ?? 'all'}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                accessStatus: e.target.value as NonNullable<OperatorPartnerDirectoryFilters['accessStatus']>,
              })
            }
            className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 py-1.5 text-sm text-[#101820]"
          >
            <option value="all">{tr(lang, 'All access states', 'Tous les états d’accès')}</option>
            <option value="active">{tr(lang, 'Access active', 'Accès actif')}</option>
            <option value="suspended">{tr(lang, 'Access suspended', 'Accès suspendu')}</option>
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52616B]">
        <span>
          {tr(
            lang,
            `Showing ${projection.totalFiltered} of ${projection.totalUnfiltered} active partner relationships`,
            `Affichage de ${projection.totalFiltered} sur ${projection.totalUnfiltered} relations partenaires actives`
          )}
        </span>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={() =>
              onChangeFilters({
                query: '',
                classification: 'all',
                accessStatus: 'all',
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
          title={tr(lang, 'No partners match these filters', 'Aucun partenaire ne correspond à ces filtres')}
          description={tr(
            lang,
            'Only organisations with an active partner relationship appear in this segment. Clear search or filter criteria to see all permitted partners.',
            'Seules les organisations disposant d’une relation partenaire active apparaissent ici. Effacez les filtres pour afficher tous les partenaires autorisés.'
          )}
        />
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded border border-[#D9E0E3] lg:block">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-[#F4F7F9] text-[#52616B]">
                <tr>
                  <th className="px-2.5 py-2 font-semibold">{tr(lang, 'Partner', 'Partenaire')}</th>
                  <th className="px-2 py-2 font-semibold">{tr(lang, 'Classification', 'Classification')}</th>
                  <th className="px-2 py-2 font-semibold">{tr(lang, 'Location', 'Lieu')}</th>
                  <th className="px-2 py-2 font-semibold">{tr(lang, 'Relationship & access', 'Relation et accès')}</th>
                  <th className="px-2 py-2 font-semibold">{tr(lang, 'Onboarding', 'Intégration')}</th>
                  <th className="px-2 py-2 font-semibold">{tr(lang, 'Attention', 'À traiter')}</th>
                  <th className="px-2.5 py-2 text-right font-semibold">{tr(lang, 'Actions', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6ECEF] bg-white">
                {projection.items.map((row) => (
                  <tr key={row.id} data-partner-org-id={row.id} className="hover:bg-[#F8FBFC]">
                    <td className="px-2.5 py-2.5">
                      <button
                        type="button"
                        onClick={() => onSelectPartner(row.id)}
                        className="text-left font-semibold text-[#176480] hover:underline"
                      >
                        {row.name}
                      </button>
                      <div className="font-mono text-[10px] text-[#52616B]">{row.id}</div>
                    </td>
                    <td className="px-2 py-2.5">
                      <ClassificationBadge
                        classification={row.classification}
                        label={tr(lang, row.classificationLabelEn, row.classificationLabelFr)}
                      />
                    </td>
                    <td className="px-2 py-2.5 text-[#101820]">
                      {row.city}, {row.country}
                    </td>
                    <td className="px-2 py-2.5">
                      <PartnerRelationshipBadge
                        relationshipStatus={row.relationshipStatus}
                        accessStatus={row.accessStatus}
                        lang={lang}
                      />
                      {row.establishedAt && (
                        <div className="mt-0.5 text-[10px] text-[#52616B]">
                          {tr(lang, 'Since', 'Depuis')} {row.establishedAt}
                        </div>
                      )}
                    </td>
                    <td className="px-2 py-2.5 text-[#52616B]">
                      <div className="whitespace-nowrap">
                        {row.batchCount} {tr(lang, 'batch(es)', 'lot(s)')} · {row.activeDraftCount}{' '}
                        {tr(lang, 'draft(s)', 'br.')}
                      </div>
                      {row.unresolvedDuplicateCount > 0 && (
                        <div className="text-[10px] text-[#8A4B00]">
                          {row.unresolvedDuplicateCount} {tr(lang, 'dup. open', 'doubl.')}
                        </div>
                      )}
                    </td>
                    <td className="px-2 py-2.5">
                      {row.attentionCount > 0 && row.highestSeverity ? (
                        <SeverityBadge severity={row.highestSeverity} lang={lang} />
                      ) : (
                        <span className="text-[#52616B]">—</span>
                      )}
                    </td>
                    <td className="px-2.5 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex flex-col items-stretch gap-1">
                        <button
                          type="button"
                          onClick={() => onSelectPartner(row.id)}
                          className="min-h-[30px] whitespace-nowrap rounded border border-[#176480] bg-[#176480] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#124F66]"
                        >
                          {tr(lang, 'Partner 360', 'Partenaire 360')}
                        </button>
                        {row.canViewOrganisation && (
                          <button
                            type="button"
                            onClick={() => onSelectOrganisation(row.id)}
                            className="min-h-[30px] whitespace-nowrap rounded border border-[#D9E0E3] bg-white px-2.5 py-1 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
                          >
                            {tr(lang, 'Org 360', 'Org 360')}
                          </button>
                        )}
                      </div>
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
                data-partner-card-id={row.id}
                className="rounded border border-[#D9E0E3] bg-white p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#101820]">{row.name}</h3>
                    <p className="text-xs text-[#52616B]">
                      {row.city}, {row.country} · <span className="font-mono text-[11px]">{row.id}</span>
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
                  <PartnerRelationshipBadge
                    relationshipStatus={row.relationshipStatus}
                    accessStatus={row.accessStatus}
                    lang={lang}
                  />
                </div>
                <p className="mt-2 text-xs text-[#52616B]">
                  {row.batchCount} {tr(lang, 'batch(es)', 'lot(s)')} · {row.activeDraftCount}{' '}
                  {tr(lang, 'draft(s)', 'brouillon(s)')}
                  {row.unresolvedDuplicateCount > 0
                    ? ` · ${row.unresolvedDuplicateCount} ${tr(lang, 'dup.', 'doubl.')}`
                    : ''}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center justify-end gap-2 border-t border-[#E6ECEF] pt-2.5">
                  {row.canViewOrganisation && (
                    <button
                      type="button"
                      onClick={() => onSelectOrganisation(row.id)}
                      className="min-h-[40px] rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
                    >
                      {tr(lang, 'Org 360', 'Org 360')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectPartner(row.id)}
                    className="min-h-[40px] rounded border border-[#176480] bg-[#176480] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#124F66]"
                  >
                    {tr(lang, 'Open Partner 360', 'Ouvrir Partenaire 360')}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
