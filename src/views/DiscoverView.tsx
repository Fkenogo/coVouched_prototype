import React, { useMemo, useState } from 'react';
import { ArrowRight, Filter, Search, ShieldCheck, X } from 'lucide-react';
import {
  AvailabilityStatus,
  Country,
  DemoState,
  EffectiveEvidenceCategory,
  Language,
  PublicSearchFilters,
  projectPublicSearch,
  publicQualifications,
  publicSkills,
  publicPerson,
  getActiveVersion,
  uniqueSkills,
} from '../domain';
import { REFINE_COPY, experienceText } from '../i18n/passportRefine';
import { formatLocation, formatMatchReason, TrustSummaryLine } from '../components/PublicSummary';

interface DiscoverViewProps {
  state: DemoState;
  lang: Language;
  t: (k: string) => string;
  onOpenPassport: (passportId: string) => void;
  onStartCreatePassport: () => void;
}

const DEFAULT_FILTERS: PublicSearchFilters = {
  country: 'all',
  sector: 'all',
  skill: 'all',
  availability: 'all',
  evidenceSource: 'all',
};

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  state,
  lang,
  t,
  onOpenPassport,
  onStartCreatePassport,
}) => {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<PublicSearchFilters>(DEFAULT_FILTERS);
  const [showFilters, setShowFilters] = useState(false);

  const availableOptions = useMemo(() => {
    const sectors = new Set<string>();
    const skills = new Set<string>();
    for (const p of state.passports) {
      if (p.status !== 'active' || p.visibility !== 'public') continue;
      const person = publicPerson(state, state.people[p.ownerId]);
      const sector = lang === 'fr' ? person.sectorFr : person.sectorEn;
      if (sector) sectors.add(sector);
      for (const s of publicSkills(state, person)) skills.add(s);
      for (const r of state.workRecords) {
        if (r.ownerId === p.ownerId && r.visibility === 'public') getActiveVersion(r).skills.forEach((s) => skills.add(s));
      }
      for (const q of publicQualifications(state, p.ownerId)) q.skills.forEach((s) => skills.add(s));
    }
    return {
      sectors: Array.from(sectors),
      skills: uniqueSkills(Array.from(skills)),
    };
  }, [state, lang]);

  const results = useMemo(
    () => projectPublicSearch(state, query, filters),
    [state, query, filters]
  );

  const hasActiveFilters =
    query.trim() !== '' ||
    filters.country !== 'all' ||
    filters.sector !== 'all' ||
    filters.skill !== 'all' ||
    filters.availability !== 'all' ||
    filters.evidenceSource !== 'all';

  const clearAll = () => {
    setQuery('');
    setFilters(DEFAULT_FILTERS);
  };

  return (
    <div className="space-y-6">
      {/* Compact high-utility discovery hero */}
      <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <h1 className="text-xl font-semibold tracking-tight text-[#101820] md:text-2xl">
              {t('discover.heroTitle')}
            </h1>
            <p className="text-sm leading-relaxed text-[#52616B]">
              {t('discover.heroSubtitle')}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={onStartCreatePassport}
              className="inline-flex min-h-[44px] items-center gap-2 rounded bg-[#176480] px-4 py-2 text-sm font-medium text-white hover:bg-[#125066]"
            >
              <span>{t('term.createPassport')}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Search + Filter toggle */}
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52616B]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('discover.searchPlaceholder')}
              aria-label={t('discover.searchPlaceholder')}
              className="min-h-[44px] w-full rounded border border-[#D9E0E3] bg-[#F8F8F8] pl-9 pr-3 text-sm text-[#101820] placeholder:text-[#52616B]"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded border border-[#D9E0E3] bg-white px-4 py-2 text-sm font-medium text-[#101820] hover:bg-[#F8F8F8]"
          >
            <Filter className="h-4 w-4 text-[#176480]" aria-hidden="true" />
            <span>{t('discover.filtersTitle')}</span>
          </button>
        </div>

        {/* Faceted filters */}
        {showFilters && (
          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-[#D9E0E3] pt-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="text-xs">
              <span className="font-medium text-[#52616B]">{t('discover.filterCountry')}</span>
              <select
                value={filters.country}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, country: e.target.value as Country | 'all' }))
                }
                className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs text-[#101820]"
              >
                <option value="all">{t('discover.all')}</option>
                <option value="Uganda">Uganda</option>
                <option value="Kenya">Kenya</option>
                <option value="Rwanda">Rwanda</option>
                <option value="Burundi">Burundi</option>
              </select>
            </label>

            <label className="text-xs">
              <span className="font-medium text-[#52616B]">{t('discover.filterSector')}</span>
              <select
                value={filters.sector}
                onChange={(e) => setFilters((f) => ({ ...f, sector: e.target.value }))}
                className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs text-[#101820]"
              >
                <option value="all">{t('discover.all')}</option>
                {availableOptions.sectors.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs">
              <span className="font-medium text-[#52616B]">{t('discover.filterSkill')}</span>
              <select
                value={filters.skill}
                onChange={(e) => setFilters((f) => ({ ...f, skill: e.target.value }))}
                className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs text-[#101820]"
              >
                <option value="all">{t('discover.all')}</option>
                {availableOptions.skills.map((sk) => (
                  <option key={sk} value={sk}>
                    {sk}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs">
              <span className="font-medium text-[#52616B]">{t('discover.filterAvailability')}</span>
              <select
                value={filters.availability}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    availability: e.target.value as AvailabilityStatus | 'all',
                  }))
                }
                className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs text-[#101820]"
              >
                <option value="all">{t('discover.all')}</option>
                <option value="open_to_consultancy">{t('availability.open_to_consultancy')}</option>
                <option value="open_to_collaboration">{t('availability.open_to_collaboration')}</option>
                <option value="open_to_roles">{t('availability.open_to_roles')}</option>
              </select>
            </label>

            <label className="text-xs">
              <span className="font-medium text-[#52616B]">{t('discover.filterEvidence')}</span>
              <select
                value={filters.evidenceSource}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    evidenceSource: e.target.value as EffectiveEvidenceCategory | 'all',
                  }))
                }
                className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs text-[#101820]"
              >
                <option value="all">{t('discover.all')}</option>
                <option value="organisation_confirmed">{t('term.orgConfirmed')}</option>
                <option value="supervisor_confirmed">{t('term.supervisorConfirmed')}</option>
                <option value="peer_confirmed">{t('term.peerConfirmed')}</option>
                <option value="self_declared">{t('term.selfDeclared')}</option>
              </select>
            </label>
          </div>
        )}
      </section>

      {/* Result header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-[#52616B]">
          <ShieldCheck className="h-4 w-4 text-[#487838]" aria-hidden="true" />
          <span>
            <strong className="tabular-nums text-[#101820]">{results.length}</strong>{' '}
            {t('discover.resultsCount')}
          </span>
          <span aria-hidden="true">·</span>
          <span>{t('evidence.notEveryClaimVerified')}</span>
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex min-h-[36px] items-center gap-1 rounded border border-[#D9E0E3] bg-white px-3 py-1 text-xs font-medium text-[#176480] hover:bg-[#F8F8F8]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('discover.clearFilters')}</span>
          </button>
        )}
      </div>

      {/* Results list */}
      {results.length === 0 ? (
        <div className="rounded-lg border border-[#D9E0E3] bg-white p-6 text-center">
          <h2 className="text-base font-semibold text-[#101820]">{t('discover.emptyTitle')}</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#52616B]">{t('discover.emptyBody')}</p>
          <button
            type="button"
            onClick={clearAll}
            className="mt-4 min-h-[44px] rounded bg-[#176480] px-4 py-2 text-sm font-medium text-white hover:bg-[#125066]"
          >
            {t('discover.clearFilters')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {results.map((item) => {
            const k = REFINE_COPY[lang].card;
            const headline = lang === 'fr' ? item.headlineFr : item.headlineEn;
            const location = formatLocation(item.city, item.country);
            const sector = lang === 'fr' ? item.sectorFr : item.sectorEn;
            const tags = uniqueSkills([...item.skills.slice(0, 4), ...(sector ? [sector] : [])]);
            const facts = [
              item.publicRecordCount > 0 ? k.records(item.publicRecordCount) : '',
              item.uniqueMonths > 0 || item.monthsIncomplete ? experienceText(item.uniqueMonths, item.monthsIncomplete, lang).total : '',
            ].filter(Boolean);
            return (
              <article key={item.passportId} data-testid="discover-card" className="flex h-full flex-col rounded-lg border border-[#D9E0E3] bg-white p-4">
                <div className="flex items-start gap-3">
                  {item.photo ? (
                    <img src={item.photo} alt="" data-testid="discover-photo" className="h-12 w-12 shrink-0 rounded-full object-cover" />
                  ) : (
                    <span aria-hidden="true" data-testid="discover-initials" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E4EAED] text-sm font-semibold text-[#52616B]">
                      {item.fullName.split(' ').filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <h2 className="break-words text-base font-semibold text-[#101820]">{item.fullName}</h2>
                    {headline && <p className="line-clamp-2 text-sm text-[#52616B]">{headline}</p>}
                    {location && <p className="mt-0.5 text-xs text-[#52616B]">{location}</p>}
                    {item.availability?.startsWith('open_to') && (
                      <p className="mt-0.5 text-xs font-medium text-[#176480]" data-testid="discover-availability">{t(`availability.${item.availability}`)}</p>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-1 flex-col gap-2">
                  {tags.length > 0 && (
                    <ul aria-label={k.tags} data-testid="discover-tags" className="flex flex-wrap gap-1.5">
                      {tags.map((tag) => (
                        <li key={tag} className="rounded-full bg-[#EEF6FA] px-2.5 py-1 text-xs font-medium text-[#125066]">{tag}</li>
                      ))}
                    </ul>
                  )}
                  {(item.work || item.qualification) && (
                    <dl className="space-y-1 text-xs text-[#3A4953]">
                      {item.work && (
                        <div>
                          <dt className="inline font-semibold text-[#101820]">{k.work}: </dt>
                          <dd className="inline">{[item.work.roleTitle, item.work.organisationName].filter(Boolean).join(' · ')}</dd>
                        </div>
                      )}
                      {item.qualification && (
                        <div>
                          <dt className="inline font-semibold text-[#101820]">{k.study}: </dt>
                          <dd className="inline">{[item.qualification.title, item.qualification.institutionName].filter(Boolean).join(' · ')}</dd>
                        </div>
                      )}
                    </dl>
                  )}
                  {facts.length > 0 && <p className="text-xs tabular-nums text-[#52616B]" data-testid="discover-facts">{facts.join(' · ')}</p>}
                  {item.matchReasons.length > 0 && (
                    <p className="text-xs text-[#52616B]">
                      <span className="font-medium text-[#101820]">{t('discover.whyMatched')}:</span>{' '}
                      {item.matchReasons.map((m) => formatMatchReason(m, lang)).join(' · ')}
                    </p>
                  )}
                  <div className="mt-auto pt-1">
                    <TrustSummaryLine lang={lang} trust={item.trust} hasPublicClaims={item.hasPublicClaims} />
                  </div>
                </div>

                <div className="mt-3 flex border-t border-[#D9E0E3] pt-3">
                  <button
                    type="button"
                    onClick={() => onOpenPassport(item.passportId)}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded bg-[#176480] px-4 py-2 text-xs font-medium text-white hover:bg-[#125066]"
                  >
                    <span>{t('discover.viewPassport')}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
