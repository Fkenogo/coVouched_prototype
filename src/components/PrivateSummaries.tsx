/**
 * Private Work Passports inside an institutional discovery screen: the minimum summary only. They are
 * never matched, filtered on hidden details, shortlisted or counted in results. Access is asked in the
 * signed-in person's own name.
 */
import React, { useState } from 'react';
import { DemoState, Language, cancelAccessRequest, projectPublicSearch, requestAccess } from '../domain';
import { PassportSummaryCard } from './PassportSummaryCard';
import { PrivateAccess } from './PrivateAccess';

export const PrivateSummaries: React.FC<{
  state: DemoState;
  lang: Language;
  t: (k: string) => string;
  update: (s: DemoState) => void;
}> = ({ state, lang, t, update }) => {
  const [openId, setOpenId] = useState('');
  const items = projectPublicSearch(state, '', { country: 'all', sector: 'all', skill: 'all', availability: 'all', evidenceSource: 'all' }).filter((x) => x.visibility === 'private');
  const me = state.activePersona;
  if (!items.length) return null;
  return (
    <details className="rounded-lg border border-[#D9E0E3] bg-white p-3" data-testid="private-summaries">
      <summary className="min-h-[36px] cursor-pointer text-sm font-semibold text-[#101820]">
        {lang === 'fr' ? 'Passeports privés (résumé seulement, non évalués)' : 'Private Work Passports (summary only, not matched)'}
      </summary>
      <ul className="mt-2 grid gap-3 md:grid-cols-2">
        {items.map((item) => (
          <li key={item.passportId} className="space-y-2">
            {openId === item.passportId ? (
              <PrivateAccess
                state={state}
                item={item}
                lang={lang}
                t={t}
                onRequest={(passportId, purpose) => {
                  const res = requestAccess(state, me, passportId, purpose);
                  if (!res.errorKey) update(res.nextState);
                  return res.errorKey;
                }}
                onCancel={(id) => { if (me !== 'visitor') update(cancelAccessRequest(state, me, id)); }}
              />
            ) : (
              <PassportSummaryCard item={item} lang={lang} t={t} onOpen={setOpenId} />
            )}
          </li>
        ))}
      </ul>
    </details>
  );
};
