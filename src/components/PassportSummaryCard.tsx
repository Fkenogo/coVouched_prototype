import React from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { Language, PublicPassportSummary, initialsOf, uniqueSkills } from '../domain';
import { PERSONAL_COPY } from '../i18n/personal';
import { REFINE_COPY, experienceText } from '../i18n/passportRefine';
import { formatLocation, formatMatchReason, TrustSummaryLine } from './PublicSummary';

export const Avatar: React.FC<{ name: string; photo?: string; testId?: string }> = ({ name, photo, testId = 'discover' }) =>
  photo ? (
    <img src={photo} alt="" data-testid={`${testId}-photo`} className="h-12 w-12 shrink-0 rounded-full object-cover" />
  ) : (
    <span aria-hidden="true" data-testid={`${testId}-initials`} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E4EAED] text-sm font-semibold text-[#52616B]">
      {initialsOf(name)}
    </span>
  );

/** The one summary card for a Work Passport. It renders only what the projection already released. */
export const PassportSummaryCard: React.FC<{
  item: PublicPassportSummary;
  lang: Language;
  t: (k: string) => string;
  onOpen: (passportId: string) => void;
  /** Extra line such as a relationship or shared context. */
  context?: React.ReactNode;
  actions?: React.ReactNode;
}> = ({ item, lang, t, onOpen, context, actions }) => {
  const copy = PERSONAL_COPY[lang].card;
  const isPrivate = item.visibility === 'private';
  const headline = lang === 'fr' ? item.headlineFr : item.headlineEn;
  const summary = lang === 'fr' ? item.summaryFr : item.summaryEn;
  const location = formatLocation(item.city, item.country);
  const sector = lang === 'fr' ? item.sectorFr : item.sectorEn;
  const tags = uniqueSkills([...item.skills.slice(0, 4), ...(sector ? [sector] : [])]);
  const facts = [
    item.publicRecordCount > 0 ? REFINE_COPY[lang].card.records(item.publicRecordCount) : '',
    item.uniqueMonths > 0 || item.monthsIncomplete ? experienceText(item.uniqueMonths, item.monthsIncomplete, lang).total : '',
  ].filter(Boolean);
  return (
    <article data-testid="discover-card" data-visibility={item.visibility} className="flex h-full flex-col rounded-lg border border-[#D9E0E3] bg-white p-4">
      <div className="flex items-start gap-3">
        <Avatar name={item.fullName} photo={item.photo} />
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
        {context}
        {summary && <p className="line-clamp-3 text-xs text-[#3A4953]">{summary}</p>}
        {tags.length > 0 && (
          <ul aria-label={REFINE_COPY[lang].card.tags} data-testid="discover-tags" className="flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <li key={tag} className="rounded-full bg-[#EEF6FA] px-2.5 py-1 text-xs font-medium text-[#125066]">{tag}</li>
            ))}
          </ul>
        )}
        {(item.work || item.qualification) && (
          <dl className="space-y-1 text-xs text-[#3A4953]">
            {item.work && (
              <div>
                <dt className="inline font-semibold text-[#101820]">{copy.work}: </dt>
                <dd className="inline">{[item.work.roleTitle, item.work.organisationName].filter(Boolean).join(' · ')}</dd>
              </div>
            )}
            {item.qualification && (
              <div>
                <dt className="inline font-semibold text-[#101820]">{copy.study}: </dt>
                <dd className="inline">{[item.qualification.title, item.qualification.institutionName].filter(Boolean).join(' · ')}</dd>
              </div>
            )}
          </dl>
        )}
        {item.representedBy.length > 0 && <p className="text-xs text-[#3A4953]" data-testid="card-representation">{copy.representedBy(item.representedBy.join(', '))}</p>}
        {facts.length > 0 && <p className="text-xs tabular-nums text-[#52616B]" data-testid="discover-facts">{facts.join(' · ')}</p>}
        {item.matchReasons.length > 0 && (
          <p className="text-xs text-[#52616B]">
            <span className="font-medium text-[#101820]">{t('discover.whyMatched')}:</span>{' '}
            {item.matchReasons.map((m) => formatMatchReason(m, lang)).join(' · ')}
          </p>
        )}
        {item.trust.confirmed + item.trust.selfDeclared > 0 && (
          <div className="mt-auto pt-1">
            <TrustSummaryLine lang={lang} trust={item.trust} hasPublicClaims={item.hasPublicClaims} />
          </div>
        )}
      </div>

      <div className="mt-3 space-y-2 border-t border-[#D9E0E3] pt-3">
        {isPrivate ? (
          <>
            <button type="button" data-testid="card-open" onClick={() => onOpen(item.passportId)} className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded border border-[#176480] bg-white px-4 py-2 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.private}</span>
              {item.acceptsRequests && <span aria-hidden="true">· {copy.request}</span>}
            </button>
            <p className="text-xs text-[#52616B]">{copy.controlled}</p>
          </>
        ) : (
          <button type="button" data-testid="card-open" onClick={() => onOpen(item.passportId)} className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded bg-[#176480] px-4 py-2 text-xs font-medium text-white hover:bg-[#125066]">
            <span>{copy.open}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
        {actions}
      </div>
    </article>
  );
};
