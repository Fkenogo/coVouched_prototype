import React, { useState } from 'react';
import { Award, Check, UserCheck, Users, X } from 'lucide-react';
import {
  DemoState,
  Language,
  PersonaId,
  RelationshipType,
  VisibilityLevel,
} from '../domain';
import { formatFullDate } from '../i18n/dictionary';

interface ConnectionsViewProps {
  state: DemoState;
  lang: Language;
  t: (k: string) => string;
  onRequestRelationship: (
    toPersonId: Exclude<PersonaId, 'visitor'>,
    type: RelationshipType,
    sharedContext: string
  ) => void;
  onRespondRelationship: (relId: string, accept: boolean) => void;
  onAddEndorsementOrRecommendation: (
    kind: 'endorsement' | 'recommendation',
    params: {
      recipientId: Exclude<PersonaId, 'visitor'>;
      skillOrTitle: string;
      context: string;
      body?: string;
      visibility: VisibilityLevel;
    }
  ) => void;
}

export const ConnectionsView: React.FC<ConnectionsViewProps> = ({
  state,
  lang,
  t,
  onRequestRelationship,
  onRespondRelationship,
  onAddEndorsementOrRecommendation,
}) => {
  const [targetId, setTargetId] = useState<Exclude<PersonaId, 'visitor'>>('aline');
  const [relType, setRelType] = useState<RelationshipType>('collaborator');
  const [relContext, setRelContext] = useState('Regional public health delivery (2024)');
  const [endorseSkill, setEndorseSkill] = useState('Stakeholder Communications');
  const [endorseContext, setEndorseContext] = useState('Observed during joint Kigali workshop');
  const [recBody, setRecBody] = useState('');
  const [recVisibility, setRecVisibility] = useState<VisibilityLevel>('public');

  if (state.activePersona === 'visitor') {
    return (
      <div className="rounded-lg border border-[#D9E0E3] bg-white p-6">
        <h1 className="text-lg font-semibold text-[#101820]">{t('rel.title')}</h1>
        <p className="mt-1 text-sm text-[#52616B]">
          {lang === 'fr'
            ? 'Connectez-vous (ex. Grace Mutesi ou Aline Ndayizeye) pour gérer vos relations et recommandations.'
            : 'Switch to a signed-in persona (such as Grace Mutesi or Aline Ndayizeye) to manage connections and recommendations.'}
        </p>
      </div>
    );
  }

  const me = state.activePersona;
  const suggestions = state.relationships.filter(
    (r) => r.status === 'suggested' && (r.fromPersonId === me || r.toPersonId === me)
  );
  const pending = state.relationships.filter(
    (r) => r.status === 'pending' && (r.fromPersonId === me || r.toPersonId === me)
  );
  const accepted = state.relationships.filter(
    (r) => r.status === 'accepted' && (r.fromPersonId === me || r.toPersonId === me)
  );

  const otherPeople = (Object.keys(state.people) as Exclude<PersonaId, 'visitor'>[]).filter(
    (id) => id !== me
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold text-[#101820]">{t('rel.title')}</h1>
        <span className="text-xs text-[#52616B]">{t('rel.noPublicScores')}</span>
      </div>

      {/* Suggested relationships */}
      {suggestions.length > 0 && (
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
          <h2 className="text-sm font-semibold text-[#101820]">{t('rel.suggestions')}</h2>
          {suggestions.map((rel) => {
            const otherId = rel.fromPersonId === me ? rel.toPersonId : rel.fromPersonId;
            return (
              <div
                key={rel.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#101820]">{state.people[otherId].fullName}</p>
                  <p className="text-[#52616B]">{rel.sharedContext}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onRequestRelationship(otherId, rel.type, rel.sharedContext)}
                  className="min-h-[40px] rounded bg-[#176480] px-3 py-1.5 font-medium text-white"
                >
                  {t('rel.sendRequest')}
                </button>
              </div>
            );
          })}
        </section>
      )}

      {/* Pending & Accepted Relationships */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[#101820]">
            <Users className="h-4 w-4 text-[#176480]" aria-hidden="true" />
            <span>{t('rel.pending')}</span>
          </h2>
          {pending.length === 0 ? (
            <p className="text-xs text-[#52616B]">—</p>
          ) : (
            pending.map((rel) => {
              const incoming = rel.toPersonId === me;
              const otherId = incoming ? rel.fromPersonId : rel.toPersonId;
              return (
                <div
                  key={rel.id}
                  className="space-y-2 border-t border-[#D9E0E3] pt-2.5 text-xs"
                >
                  <p className="font-semibold text-[#101820]">
                    {state.people[otherId].fullName} · {rel.type}
                  </p>
                  <p className="text-[#52616B]">{rel.sharedContext}</p>
                  {incoming ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => onRespondRelationship(rel.id, true)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded bg-[#35642B] px-3 py-1 font-medium text-white"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('requests.accept')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onRespondRelationship(rel.id, false)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded border border-[#F5C2C0] px-3 py-1 font-medium text-[#B42318]"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('requests.decline')}</span>
                      </button>
                    </div>
                  ) : (
                    <p className="text-[#8A4B00]">Awaiting recipient acceptance</p>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[#101820]">
            <UserCheck className="h-4 w-4 text-[#35642B]" aria-hidden="true" />
            <span>{t('rel.accepted')}</span>
          </h2>
          {accepted.length === 0 ? (
            <p className="text-xs text-[#52616B]">—</p>
          ) : (
            accepted.map((rel) => {
              const otherId = rel.fromPersonId === me ? rel.toPersonId : rel.fromPersonId;
              return (
                <div key={rel.id} className="border-t border-[#D9E0E3] pt-2.5 text-xs">
                  <p className="font-semibold text-[#101820]">
                    {state.people[otherId].fullName} · {rel.type}
                  </p>
                  <p className="text-[#52616B]">
                    {rel.sharedContext} ·{' '}
                    <span className="tabular-nums">
                      {formatFullDate(rel.respondedAt ?? rel.createdAt, lang)}
                    </span>
                  </p>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* New directional request + Endorsement + Recommendation */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onRequestRelationship(targetId, relType, relContext);
          }}
          className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3"
        >
          <h2 className="text-sm font-semibold text-[#101820]">{t('rel.sendRequest')}</h2>
          <label className="block text-xs">
            <span className="font-medium text-[#101820]">Person</span>
            <select
              value={targetId}
              onChange={(e) => setTargetId(e.target.value as Exclude<PersonaId, 'visitor'>)}
              className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
            >
              {otherPeople.map((id) => (
                <option key={id} value={id}>
                  {state.people[id].fullName}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs">
            <span className="font-medium text-[#101820]">Directional role</span>
            <select
              value={relType}
              onChange={(e) => setRelType(e.target.value as RelationshipType)}
              className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
            >
              <option value="collaborator">Peer collaborator</option>
              <option value="supervisor_to_report">I supervised this person</option>
              <option value="report_to_supervisor">I reported to this person</option>
              <option value="client_to_consultant">Client to consultant</option>
            </select>
          </label>
          <label className="block text-xs">
            <span className="font-medium text-[#101820]">Shared context</span>
            <input
              type="text"
              required
              value={relContext}
              onChange={(e) => setRelContext(e.target.value)}
              className="mt-1 min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
            />
          </label>
          <button
            type="submit"
            className="min-h-[40px] rounded bg-[#176480] px-4 py-1.5 text-xs font-medium text-white"
          >
            {t('rel.sendRequest')}
          </button>
        </form>

        <div className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-4">
          <div className="space-y-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#101820]">
              <Award className="h-4 w-4 text-[#487838]" aria-hidden="true" />
              <span>{t('rel.endorseTitle')}</span>
            </h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={endorseSkill}
                onChange={(e) => setEndorseSkill(e.target.value)}
                aria-label="Skill"
                className="min-h-[40px] rounded border border-[#D9E0E3] px-2.5 text-xs"
              />
              <input
                type="text"
                value={endorseContext}
                onChange={(e) => setEndorseContext(e.target.value)}
                aria-label="Observed context"
                className="min-h-[40px] rounded border border-[#D9E0E3] px-2.5 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() =>
                onAddEndorsementOrRecommendation('endorsement', {
                  recipientId: targetId,
                  skillOrTitle: endorseSkill,
                  context: endorseContext,
                  visibility: recVisibility,
                })
              }
              className="min-h-[40px] rounded border border-[#176480] px-3 py-1.5 text-xs font-medium text-[#176480]"
            >
              {t('rel.endorseTitle')} ({state.people[targetId].fullName})
            </button>
          </div>

          <div className="space-y-2 border-t border-[#D9E0E3] pt-3">
            <h2 className="text-sm font-semibold text-[#101820]">{t('rel.recommendTitle')}</h2>
            <textarea
              rows={2}
              value={recBody}
              onChange={(e) => setRecBody(e.target.value)}
              placeholder="Write a voluntary recommendation grounded in observed work..."
              className="w-full rounded border border-[#D9E0E3] px-2.5 py-2 text-xs"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <select
                value={recVisibility}
                onChange={(e) => setRecVisibility(e.target.value as VisibilityLevel)}
                className="min-h-[36px] rounded border border-[#D9E0E3] bg-white px-2 text-xs"
              >
                <option value="public">{t('term.public')}</option>
                <option value="private">{t('term.private')}</option>
              </select>
              <button
                type="button"
                disabled={!recBody.trim()}
                onClick={() => {
                  onAddEndorsementOrRecommendation('recommendation', {
                    recipientId: targetId,
                    skillOrTitle: '',
                    context: relContext,
                    body: recBody,
                    visibility: recVisibility,
                  });
                  setRecBody('');
                }}
                className="min-h-[40px] rounded bg-[#176480] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
              >
                {t('rel.recommendTitle')}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
