import React, { useState } from 'react';
import { DemoState, Language, PublicPassportSummary, accessRequestsOf } from '../domain';
import { PERSONAL_COPY } from '../i18n/personal';
import { Avatar } from './PassportSummaryCard';
import { formatLocation } from './PublicSummary';

/** What a viewer without permission sees: the summary, and the request journey if the holder allows one. */
export const PrivateAccess: React.FC<{
  state: DemoState;
  item: PublicPassportSummary;
  lang: Language;
  t: (k: string) => string;
  onRequest?: (passportId: string, purpose: string) => string | undefined;
  onCancel?: (requestId: string) => void;
}> = ({ state, item, lang, t, onRequest, onCancel }) => {
  const c = PERSONAL_COPY[lang].access;
  const card = PERSONAL_COPY[lang].card;
  const [purpose, setPurpose] = useState('');
  const [error, setError] = useState('');
  const mine = accessRequestsOf(state).filter((r) => r.passportId === item.passportId && r.requesterId === state.activePersona);
  const latest = mine[mine.length - 1];
  const summary = lang === 'fr' ? item.summaryFr : item.summaryEn;
  return (
    <section data-testid="private-passport" className="space-y-4 rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-6">
      <div className="flex items-start gap-3">
        <Avatar name={item.fullName} photo={item.photo} testId="private" />
        <div className="min-w-0">
          <h1 className="break-words text-lg font-semibold text-[#101820]">{item.fullName}</h1>
          <p className="text-sm text-[#52616B]">{lang === 'fr' ? item.headlineFr : item.headlineEn}</p>
          <p className="text-xs text-[#52616B]">{formatLocation(item.city, item.country)}</p>
        </div>
      </div>
      {summary && <p className="text-sm text-[#3A4953]">{summary}</p>}
      {item.availability?.startsWith('open_to') && <p className="text-xs font-medium text-[#176480]">{t(`availability.${item.availability}`)}</p>}
      {item.skills.length > 0 && <p className="text-xs text-[#3A4953]">{item.skills.join(' · ')}</p>}
      {item.work && <p className="text-xs text-[#3A4953]">{card.work}: {item.work.roleTitle} · {item.work.organisationName}</p>}
      {item.qualification && <p className="text-xs text-[#3A4953]">{card.study}: {item.qualification.title} · {item.qualification.institutionName}</p>}
      {item.representedBy.length > 0 && <p className="text-xs text-[#3A4953]">{card.representedBy(item.representedBy.join(', '))}</p>}

      <div className="space-y-2 border-t border-[#D9E0E3] pt-4">
        <h2 className="text-sm font-semibold text-[#101820]">{c.title}</h2>
        <p className="text-sm text-[#52616B]">{c.body}</p>
        <p className="text-xs text-[#52616B]">{c.notPermission}</p>
        {state.activePersona === 'visitor' ? (
          <p className="text-sm text-[#52616B]">{c.signIn}</p>
        ) : latest?.status === 'approved' ? (
          <p role="status" className="text-sm font-medium text-[#35642B]" data-testid="access-approved">
            {lang === 'fr' ? 'Accès approuvé. Ouvrez ce passeport depuis Découvrir dans votre espace personnel.' : 'Access approved. Open this passport from Discover in your Personal workspace.'}
          </p>
        ) : latest?.status === 'pending' ? (
          <>
            <p role="status" data-testid="access-pending" className="text-sm font-medium text-[#8A4B00]">{c.sent}</p>
            {onCancel && <button type="button" onClick={() => onCancel(latest.id)} className="min-h-[44px] rounded border border-[#D9E0E3] bg-white px-4 text-xs font-medium text-[#176480]">{c.cancel}</button>}
          </>
        ) : !item.acceptsRequests ? (
          <p className="text-sm text-[#52616B]">{c.closed}</p>
        ) : (
          onRequest && (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                const key = onRequest(item.passportId, purpose);
                const word = key?.split('.')[1] as keyof typeof c | undefined;
                setError(word ? c[word] : '');
                if (!key) setPurpose('');
              }}
            >
              {latest?.status === 'declined' && <p className="text-sm text-[#52616B]">{c.declined}</p>}
              <label className="block text-xs font-medium text-[#52616B]">
                {c.purpose}
                <input data-testid="access-purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)} className="mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] px-3 text-sm text-[#101820]" />
              </label>
              {error && <p role="alert" className="text-xs text-[#B42318]">{error}</p>}
              <button type="submit" data-testid="access-send" className="min-h-[44px] rounded bg-[#176480] px-4 text-sm font-medium text-white">{c.send}</button>
            </form>
          )
        )}
      </div>
    </section>
  );
};
