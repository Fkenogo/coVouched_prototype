import React from 'react';
import { Check, ExternalLink, Lightbulb, Users, X, Clock } from 'lucide-react';
import { DemoState, Language, connectionOverview } from '../domain';
import { CONNECTIONS_COPY } from '../i18n/connections';
import { formatFullDate } from '../i18n/dictionary';

interface ConnectionsViewProps {
  state: DemoState;
  lang: Language;
  t: (k: string) => string;
  onOpenPassport: (passportId: string) => void;
  onRespondRelationship: (relId: string, accept: boolean) => void;
}

const Card: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <li className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-[#D9E0E3] bg-white p-3.5">
    {children}
  </li>
);

export const ConnectionsView: React.FC<ConnectionsViewProps> = ({
  state,
  lang,
  t,
  onOpenPassport,
  onRespondRelationship,
}) => {
  const c = CONNECTIONS_COPY[lang];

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
  const head = (e: { headlineEn: string; headlineFr: string }) => (lang === 'fr' ? e.headlineFr : e.headlineEn);

  const ViewButton: React.FC<{ id?: string; primary?: boolean }> = ({ id, primary }) =>
    id ? (
      <button
        type="button"
        onClick={() => onOpenPassport(id)}
        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium ${
          primary
            ? 'bg-[#176480] text-white hover:bg-[#125066]'
            : 'border border-[#176480] bg-white text-[#176480] hover:bg-[#EEF6FA]'
        }`}
      >
        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        {c.viewPassport}
      </button>
    ) : (
      <span className="text-xs text-[#52616B]">{c.passportNotShared}</span>
    );

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-xl font-semibold text-[#101820]">{c.title}</h1>
        <p className="text-sm text-[#52616B]">{c.intro}</p>
        <p className="text-xs text-[#52616B]">{c.noScores}</p>
      </header>

      <section aria-labelledby="conn-connected" className="space-y-2.5">
        <h2 id="conn-connected" className="flex items-center gap-2 text-base font-semibold text-[#101820]">
          <Users className="h-4 w-4 text-[#35642B]" aria-hidden="true" />
          {c.connected}
        </h2>
        {connected.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#D9E0E3] bg-white p-4 text-sm text-[#52616B]" data-testid="connected-empty">
            {c.connectedEmpty}
          </p>
        ) : (
          <ul className="space-y-2" data-testid="connected-list">
            {connected.map((e) => {
              const rel = state.relationships.find((r) => r.id === e.relationshipId);
              return (
                <Card key={e.relationshipId}>
                  <div className="min-w-0 text-sm">
                    <p className="font-semibold text-[#101820]">{e.name}</p>
                    <p className="text-xs text-[#52616B]">{head(e)}</p>
                    <p className="mt-1 text-xs text-[#52616B]">
                      {c.relType[e.type] ?? e.type} · {e.sharedContext}
                      {rel && (
                        <>
                          {' · '}
                          {c.since} <span className="tabular-nums">{formatFullDate(rel.respondedAt ?? rel.createdAt, lang)}</span>
                        </>
                      )}
                    </p>
                  </div>
                  <ViewButton id={e.passportId} />
                </Card>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="conn-suggested" className="space-y-2.5">
        <h2 id="conn-suggested" className="flex items-center gap-2 text-base font-semibold text-[#101820]">
          <Lightbulb className="h-4 w-4 text-[#176480]" aria-hidden="true" />
          {c.suggested}
        </h2>
        <p className="text-xs text-[#52616B]">{c.suggestedIntro}</p>
        {suggested.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#D9E0E3] bg-white p-4 text-sm text-[#52616B]" data-testid="suggested-empty">
            {c.suggestedEmpty}
          </p>
        ) : (
          <ul className="space-y-2" data-testid="suggested-list">
            {suggested.map((e) => (
              <Card key={e.personId}>
                <div className="min-w-0 text-sm">
                  <p className="font-semibold text-[#101820]">{e.name}</p>
                  <p className="text-xs text-[#52616B]">{head(e)}</p>
                  <ul className="mt-1.5 space-y-0.5 text-xs text-[#3A4953]">
                    {e.reasons.map((r, i) => (
                      <li key={i}>
                        {r.kind === 'shared_organisation'
                          ? c.reasonOrg(r.organisation)
                          : r.kind === 'shared_sector'
                            ? c.reasonSector(lang === 'fr' ? r.sectorFr : r.sectorEn)
                            : r.text}
                      </li>
                    ))}
                  </ul>
                </div>
                <ViewButton id={e.passportId} primary />
              </Card>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="conn-pending" className="space-y-2.5">
        <h2 id="conn-pending" className="flex items-center gap-2 text-base font-semibold text-[#101820]">
          <Clock className="h-4 w-4 text-[#8A4B00]" aria-hidden="true" />
          {c.pending}
        </h2>
        {pending.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#D9E0E3] bg-white p-4 text-sm text-[#52616B]" data-testid="pending-empty">
            {c.pendingEmpty}
          </p>
        ) : (
          <ul className="space-y-2" data-testid="pending-list">
            {pending.map((e) => (
              <Card key={e.relationshipId}>
                <div className="min-w-0 text-sm">
                  <p className="font-semibold text-[#101820]">{e.name}</p>
                  <p className="text-xs text-[#52616B]">{head(e)}</p>
                  <p className="mt-1 text-xs text-[#52616B]">{e.sharedContext}</p>
                  <p className="mt-1 text-xs font-medium text-[#8A4B00]">
                    {e.direction === 'incoming' ? c.incoming : `${c.outgoing}. ${c.awaiting}`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {e.direction === 'incoming' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onRespondRelationship(e.relationshipId, true)}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded bg-[#35642B] px-3 py-1.5 text-xs font-medium text-white"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        {c.accept}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRespondRelationship(e.relationshipId, false)}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded border border-[#D9E0E3] bg-white px-3 py-1.5 text-xs font-medium text-[#B42318]"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        {c.decline}
                      </button>
                    </>
                  )}
                  <ViewButton id={e.passportId} />
                </div>
              </Card>
            ))}
          </ul>
        )}
      </section>
      <span className="sr-only">{t('rel.noPublicScores')}</span>
    </div>
  );
};
