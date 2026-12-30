import React, { useState } from 'react';
import { DemoState, Language, connectionOverview, projectPublicSearch } from '../domain';
import { PassportSummaryCard } from '../components/PassportSummaryCard';

type Filter = 'all' | 'connected' | 'suggested' | 'pending';
import { CONNECTIONS_COPY } from '../i18n/connections';
import { formatFullDate } from '../i18n/dictionary';

interface ConnectionsViewProps {
  state: DemoState;
  lang: Language;
  t: (k: string) => string;
  onOpenPassport: (passportId: string) => void;
  onRespondRelationship: (relId: string, accept: boolean) => void;
}

export const ConnectionsView: React.FC<ConnectionsViewProps> = ({
  state,
  lang,
  t,
  onOpenPassport,
  onRespondRelationship,
}) => {
  const c = CONNECTIONS_COPY[lang];
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  if (state.activePersona === 'visitor') {
    return (
      <div className="rounded-lg border border-[#D9E0E3] bg-white p-6">
        <h1 className="text-lg font-semibold text-[#101820]">{c.title}</h1>
        <p className="mt-1 text-sm text-[#52616B]">{c.panel.signedOut}</p>
      </div>
    );
  }

  const me = state.activePersona;
  const { connected, pending, suggested } = connectionOverview(state, me);
  const cards = projectPublicSearch(state, '', { country: 'all', sector: 'all', skill: 'all', availability: 'all', evidenceSource: 'all' });
  const q = query.trim().toLowerCase();
  const matches = (e: { name: string; headlineEn: string; headlineFr: string }) =>
    !q || [e.name, lang === 'fr' ? e.headlineFr : e.headlineEn].some((x) => x.toLowerCase().includes(q));

  /** The same summary card as Discover, so a connection never reveals more than discovery does. */
  const person = (e: { personId: string; name: string; headlineEn: string; headlineFr: string }, key: string, context: React.ReactNode, actions?: React.ReactNode) => {
    const passport = state.passports.find((p) => p.ownerId === e.personId);
    const item = cards.find((x) => x.passportId === passport?.id);
    return (
      <li key={key}>
        {item ? (
          <PassportSummaryCard item={{ ...item, matchReasons: [] }} lang={lang} t={t} onOpen={onOpenPassport} context={context} actions={actions} />
        ) : (
          <article className="space-y-2 rounded-lg border border-[#D9E0E3] bg-white p-4 text-sm">
            <p className="font-semibold text-[#101820]">{e.name}</p>
            <p className="text-xs text-[#52616B]">{lang === 'fr' ? e.headlineFr : e.headlineEn}</p>
            {context}
            <p className="text-xs text-[#52616B]">{c.passportNotShared}</p>
            {actions}
          </article>
        )}
      </li>
    );
  };
  const show = (x: Filter) => filter === 'all' || filter === x;
  const grid = 'grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3';
  const emptyBox = 'rounded-lg border border-dashed border-[#D9E0E3] bg-white p-4 text-sm text-[#52616B]';
  const h2 = 'text-base font-semibold text-[#101820]';

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold text-[#101820]">{c.title}</h1>
        <p className="text-sm text-[#52616B]">{c.intro}</p>
        <p className="text-xs text-[#52616B]">{c.noScores}</p>
      </header>

      <div className="flex flex-wrap gap-2">
        <input type="search" data-testid="connections-search" aria-label={lang === 'fr' ? 'Rechercher une relation' : 'Search connections'} placeholder={lang === 'fr' ? 'Rechercher un nom ou un titre' : 'Search a name or headline'} value={query} onChange={(e) => setQuery(e.target.value)} className="min-h-[44px] min-w-0 flex-1 rounded border border-[#D9E0E3] bg-white px-3 text-sm" />
        <select data-testid="connections-filter" aria-label={lang === 'fr' ? 'Filtrer' : 'Filter'} value={filter} onChange={(e) => setFilter(e.target.value as Filter)} className="min-h-[44px] rounded border border-[#D9E0E3] bg-white px-2 text-sm">
          <option value="all">{lang === 'fr' ? 'Tout' : 'All'}</option>
          <option value="connected">{c.connected}</option>
          <option value="suggested">{c.suggested}</option>
          <option value="pending">{c.pending}</option>
        </select>
      </div>

      {show('connected') && (
        <section aria-labelledby="conn-connected" className="space-y-2.5">
          <h2 id="conn-connected" className={h2}>{c.connected}</h2>
          {connected.filter(matches).length === 0 ? (
            <p className={emptyBox} data-testid="connected-empty">{c.connectedEmpty}</p>
          ) : (
            <ul className={grid} data-testid="connected-list">
              {connected.filter(matches).map((e) => {
                const rel = state.relationships.find((r) => r.id === e.relationshipId);
                return person(e, e.relationshipId, (
                  <p className="text-xs font-medium text-[#3A4953]" data-testid="connection-context">
                    {c.relType[e.type] ?? e.type} · {e.sharedContext}
                    {rel && <> · {c.since} <span className="tabular-nums">{formatFullDate(rel.respondedAt ?? rel.createdAt, lang)}</span></>}
                  </p>
                ));
              })}
            </ul>
          )}
        </section>
      )}

      {show('suggested') && state.people[me].personalisationEnabled && (
        <section aria-labelledby="conn-suggested" className="space-y-2.5">
          <h2 id="conn-suggested" className={h2}>{c.suggested}</h2>
          <p className="text-xs text-[#52616B]">{c.suggestedIntro}</p>
          {suggested.filter(matches).length === 0 ? (
            <p className={emptyBox} data-testid="suggested-empty">{c.suggestedEmpty}</p>
          ) : (
            <ul className={grid} data-testid="suggested-list">
              {suggested.filter(matches).map((e) => person(e, e.personId, (
                <ul className="space-y-0.5 text-xs text-[#3A4953]">
                  {e.reasons.map((r, i) => (
                    <li key={i}>{r.kind === 'shared_organisation' ? c.reasonOrg(r.organisation) : r.kind === 'shared_sector' ? c.reasonSector(lang === 'fr' ? r.sectorFr : r.sectorEn) : r.text}</li>
                  ))}
                </ul>
              )))}
            </ul>
          )}
        </section>
      )}

      {show('pending') && (
        <section aria-labelledby="conn-pending" className="space-y-2.5">
          <h2 id="conn-pending" className={h2}>{c.pending}</h2>
          {pending.filter(matches).length === 0 ? (
            <p className={emptyBox} data-testid="pending-empty">{c.pendingEmpty}</p>
          ) : (
            <ul className={grid} data-testid="pending-list">
              {pending.filter(matches).map((e) => person(
                e,
                e.relationshipId,
                <>
                  <p className="text-xs text-[#52616B]">{e.sharedContext}</p>
                  <p className="text-xs font-medium text-[#8A4B00]">{e.direction === 'incoming' ? c.incoming : `${c.outgoing}. ${c.awaiting}`}</p>
                </>,
                e.direction === 'incoming' && (
                  <span className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => onRespondRelationship(e.relationshipId, true)} className="min-h-[40px] rounded bg-[#35642B] px-3 text-xs font-medium text-white">{c.accept}</button>
                    <button type="button" onClick={() => onRespondRelationship(e.relationshipId, false)} className="min-h-[40px] rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#B42318]">{c.decline}</button>
                  </span>
                )
              ))}
            </ul>
          )}
        </section>
      )}
      <span className="sr-only">{t('rel.noPublicScores')}</span>
    </div>
  );
};
