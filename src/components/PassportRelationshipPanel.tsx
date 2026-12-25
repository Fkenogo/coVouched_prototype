import React, { useState } from 'react';
import { DemoState, Language, PersonaId, RelationshipType, VisibilityLevel, relationshipBetween, sameSkill } from '../domain';
import { REFINE_COPY } from '../i18n/passportRefine';
import { SkillCombobox } from './SkillCombobox';
import { CONNECTIONS_COPY } from '../i18n/connections';

type Real = Exclude<PersonaId, 'visitor'>;

const TYPES: RelationshipType[] = ['collaborator', 'supervisor_to_report', 'report_to_supervisor', 'client_to_consultant'];

/**
 * Actions on a viewed Work Passport: connect, endorse a skill, write a recommendation.
 * Connection, endorsement, recommendation and verification stay separate things.
 */
export const PassportRelationshipPanel: React.FC<{
  state: DemoState;
  lang: Language;
  ownerId: Real;
  ownerSkills: string[];
  onRequest: (to: Real, type: RelationshipType, context: string) => void;
  onRespond: (relId: string, accept: boolean) => void;
  onEndorseOrRecommend: (
    kind: 'endorsement' | 'recommendation',
    p: { recipientId: Real; skillOrTitle: string; context: string; body?: string; visibility: VisibilityLevel }
  ) => void;
}> = ({ state, lang, ownerId, ownerSkills, onRequest, onRespond, onEndorseOrRecommend }) => {
  const c = CONNECTIONS_COPY[lang].panel;
  const types = CONNECTIONS_COPY[lang].relType;
  const me = state.activePersona;
  const [open, setOpen] = useState<'connect' | 'endorse' | 'recommend' | null>(null);
  const [type, setType] = useState<RelationshipType>('collaborator');
  const [context, setContext] = useState('');
  const [skill, setSkill] = useState('');
  const [observed, setObserved] = useState('');
  const [recBody, setRecBody] = useState('');
  const [recContext, setRecContext] = useState('');
  const [vis, setVis] = useState<VisibilityLevel>('public');
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  if (me === 'visitor') {
    return (
      <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-sm text-[#52616B]">{c.signedOut}</section>
    );
  }
  if (me === ownerId) return null;

  const rel = relationshipBetween(state, me, ownerId);
  const incoming = rel?.status === 'pending' && rel.toPersonId === me;
  const outgoing = rel?.status === 'pending' && rel.fromPersonId === me;
  const connected = rel?.status === 'accepted';
  const already = state.endorsements.some(
    (e) => e.endorserPersonId === me && e.recipientPersonId === ownerId && sameSkill(e.skill, skill)
  );

  const input = 'mt-1 min-h-[44px] w-full rounded border border-[#D9E0E3] bg-white px-3 py-2 text-sm text-[#101820]';
  const btn = 'min-h-[44px] rounded bg-[#176480] px-4 py-2 text-sm font-medium text-white hover:bg-[#125066]';
  const toggle = (k: 'connect' | 'endorse' | 'recommend') => {
    setErr(null);
    setOk(null);
    setOpen((prev) => (prev === k ? null : k));
  };

  return (
    <section className="space-y-3 rounded-lg border border-[#D9E0E3] bg-white p-4 md:p-5" aria-labelledby="rel-panel-title">
      <div>
        <h2 id="rel-panel-title" className="text-base font-semibold text-[#101820]">{c.title}</h2>
        <p className="text-xs text-[#52616B]">{c.intro}</p>
      </div>

      {ok && (
        <p role="status" className="rounded border border-[#C5DEC0] bg-[#EEF5EC] px-3 py-2 text-xs font-medium text-[#35642B]">{ok}</p>
      )}

      <div className="flex flex-wrap gap-2">
        {connected ? (
          <span className="inline-flex min-h-[44px] items-center rounded border border-[#C5DEC0] bg-[#EEF5EC] px-3 text-sm font-medium text-[#35642B]">{c.alreadyConnected}</span>
        ) : outgoing ? (
          <span className="inline-flex min-h-[44px] items-center rounded border border-[#F2D3A8] bg-[#FDF4E7] px-3 text-sm font-medium text-[#8A4B00]">{c.alreadyPending}</span>
        ) : incoming ? (
          <div className="flex flex-wrap items-center gap-2 rounded border border-[#F2D3A8] bg-[#FDF4E7] px-3 py-2 text-sm text-[#8A4B00]">
            <span>{c.respondIncoming}</span>
            <button type="button" onClick={() => rel && onRespond(rel.id, true)} className="min-h-[40px] rounded bg-[#35642B] px-3 text-xs font-medium text-white">{CONNECTIONS_COPY[lang].accept}</button>
            <button type="button" onClick={() => rel && onRespond(rel.id, false)} className="min-h-[40px] rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#B42318]">{CONNECTIONS_COPY[lang].decline}</button>
          </div>
        ) : (
          <button type="button" aria-expanded={open === 'connect'} onClick={() => toggle('connect')} className={btn}>{c.connectTitle}</button>
        )}
        <button type="button" aria-expanded={open === 'endorse'} onClick={() => toggle('endorse')} className="min-h-[44px] rounded border border-[#176480] bg-white px-4 py-2 text-sm font-medium text-[#176480] hover:bg-[#EEF6FA]">{c.endorseTitle}</button>
        <button type="button" aria-expanded={open === 'recommend'} onClick={() => toggle('recommend')} className="min-h-[44px] rounded border border-[#176480] bg-white px-4 py-2 text-sm font-medium text-[#176480] hover:bg-[#EEF6FA]">{c.recommendTitle}</button>
      </div>

      {err && <p role="alert" className="rounded border border-[#F5C2C0] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B42318]">{err}</p>}

      {open === 'connect' && !connected && !outgoing && !incoming && (
        <form
          className="space-y-3 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!context.trim()) return setErr(c.contextRequired);
            onRequest(ownerId, type, context);
            setErr(null);
            setOk(c.sent);
            setOpen(null);
            setContext('');
          }}
        >
          <p className="text-xs text-[#52616B]">{c.connectHelp}</p>
          <label className="block text-sm"><span className="font-medium text-[#101820]">{c.typeLabel}</span>
            <select value={type} onChange={(e) => setType(e.target.value as RelationshipType)} className={input}>
              {TYPES.map((t) => <option key={t} value={t}>{types[t]}</option>)}
            </select>
          </label>
          <label className="block text-sm"><span className="font-medium text-[#101820]">{c.contextLabel}</span>
            <input value={context} onChange={(e) => setContext(e.target.value)} className={input} />
          </label>
          <button type="submit" className={btn}>{c.send}</button>
        </form>
      )}

      {open === 'endorse' && (
        <form
          className="space-y-3 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!skill.trim() || !observed.trim()) return setErr(c.endorseRequired);
            if (already) return setErr(c.endorseDuplicate);
            onEndorseOrRecommend('endorsement', { recipientId: ownerId, skillOrTitle: skill.trim(), context: observed, visibility: vis });
            setErr(null);
            setOk(c.endorseDone);
            setOpen(null);
            setObserved('');
          }}
        >
          <p className="text-xs text-[#52616B]">{c.endorseHelp}</p>
          <SkillCombobox
            id="rel-skill"
            single
            lang={lang}
            label={c.skillLabel}
            selected={skill ? [skill] : []}
            onAdd={(sk) => {
              setSkill(sk);
              setErr(null);
            }}
            onRemove={() => setSkill('')}
            extra={ownerSkills}
            suggestions={ownerSkills.map((label) => ({ label, source: '' }))}
            suggestionsTitle={REFINE_COPY[lang].skills.endorseSuggestions}
          />
          <label className="block text-sm"><span className="font-medium text-[#101820]">{c.observedLabel}</span>
            <input value={observed} onChange={(e) => setObserved(e.target.value)} className={input} />
          </label>
          <label className="block text-sm"><span className="font-medium text-[#101820]">{c.visibilityLabel}</span>
            <select value={vis} onChange={(e) => setVis(e.target.value as VisibilityLevel)} className={input}>
              <option value="public">{c.public}</option>
              <option value="private">{c.private}</option>
            </select>
          </label>
          <button type="submit" className={btn}>{c.endorseSubmit}</button>
        </form>
      )}

      {open === 'recommend' && (
        <form
          className="space-y-3 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!recBody.trim() || !recContext.trim()) return setErr(c.recommendRequired);
            onEndorseOrRecommend('recommendation', { recipientId: ownerId, skillOrTitle: recContext.trim(), context: recContext, body: recBody, visibility: vis });
            setErr(null);
            setOk(c.recommendDone);
            setOpen(null);
            setRecBody('');
            setRecContext('');
          }}
        >
          <p className="text-xs text-[#52616B]">{c.recommendHelp}</p>
          <label className="block text-sm"><span className="font-medium text-[#101820]">{c.bodyLabel}</span>
            <textarea value={recBody} onChange={(e) => setRecBody(e.target.value)} rows={4} className={input} />
          </label>
          <label className="block text-sm"><span className="font-medium text-[#101820]">{c.recContextLabel}</span>
            <input value={recContext} onChange={(e) => setRecContext(e.target.value)} className={input} />
          </label>
          <label className="block text-sm"><span className="font-medium text-[#101820]">{c.visibilityLabel}</span>
            <select value={vis} onChange={(e) => setVis(e.target.value as VisibilityLevel)} className={input}>
              <option value="public">{c.public}</option>
              <option value="private">{c.private}</option>
            </select>
          </label>
          <button type="submit" className={btn}>{c.recommendSubmit}</button>
        </form>
      )}
      <p className="text-[11px] text-[#52616B]">{c.distinct}</p>
    </section>
  );
};
