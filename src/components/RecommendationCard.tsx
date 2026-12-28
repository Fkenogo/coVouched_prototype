import React from 'react';
import { Lock } from 'lucide-react';
import type { Language, ForYouPick } from '../domain';
import { PERSONAL_COPY } from '../i18n/personal';
import { Avatar } from './PassportSummaryCard';
import { formatLocation } from './PublicSummary';

/** Compact For You card: who, why, and the one action their access allows. */
export const RecommendationCard: React.FC<{ rec: ForYouPick; lang: Language; onOpen: (passportId: string) => void }> = ({ rec, lang, onOpen }) => {
  const { item } = rec;
  const headline = lang === 'fr' ? item.headlineFr : item.headlineEn;
  return (
    <article data-testid="recommendation" data-visibility={item.visibility} className="flex h-full flex-col gap-3 rounded-lg border border-[#D9E0E3] bg-white p-4">
      <div className="flex items-start gap-3">
        <Avatar name={item.fullName} photo={item.photo} testId="recommendation" />
        <div className="min-w-0">
          <h3 className="break-words text-sm font-semibold text-[#101820]">{item.fullName}</h3>
          {headline && <p className="text-xs text-[#101820]">{headline}</p>}
          <p className="text-xs text-[#52616B]">{formatLocation(item.city, item.country)}</p>
        </div>
      </div>
      <p className="flex-1 text-xs text-[#52616B]" data-testid="recommendation-reason">{lang === 'fr' ? rec.reasonFr : rec.reasonEn}</p>
      <CardAction item={item} lang={lang} onOpen={onOpen} />
    </article>
  );
};

/** Shared with the Discover card so a private passport reads the same everywhere. */
export const CardAction: React.FC<{ item: ForYouPick['item']; lang: Language; onOpen: (passportId: string) => void }> = ({ item, lang, onOpen }) => {
  const c = PERSONAL_COPY[lang].card;
  const restricted = item.visibility === 'private' && item.access !== 'approved';
  const label = !restricted ? c.open : item.access === 'pending' ? c.pending : item.acceptsRequests ? `${c.private} · ${c.request}` : c.private;
  return (
    <button type="button" data-testid="card-open" data-access={item.visibility === 'private' ? item.access : 'public'} onClick={() => onOpen(item.passportId)}
      className={`inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded px-4 py-2 text-xs font-medium ${restricted ? 'border border-[#176480] bg-white text-[#176480] hover:bg-[#EEF6FA]' : 'bg-[#176480] text-white hover:bg-[#125066]'}`}>
      {restricted && <Lock className="h-3.5 w-3.5" aria-hidden="true" />}
      <span>{label}</span>
    </button>
  );
};
