import React, { useState } from 'react';
import { agencyCan, listPostings, offerOpportunity, offerPosting, postingStanding, publisherCan, type PersonaId } from '../../domain';
import { Field, L, card, input, muted, primary, secondary, useRun, type ScreenProps } from '../bidder/ui';

/** Offers a role to represented people. It is separate from representation and from evidence consent. */
export const OfferForm: React.FC<ScreenProps & { personIds: Exclude<PersonaId, 'visitor'>[]; title?: string; clientName?: string; assignmentId?: string; onDone: () => void }> = (props) => {
  const { state, lang, actor, orgId, update, notify, personIds, assignmentId, onDone } = props;
  const [form, setForm] = useState({ title: props.title ?? '', clientName: props.clientName ?? '', message: '' });
  const [postingId, setPostingId] = useState('');
  const { run, alert } = useRun(lang, update, notify);
  // An existing open opportunity can be offered instead of retyping it.
  const open = !assignmentId && publisherCan(state, actor, orgId, 'opportunities.manage') ? listPostings(state, actor, orgId).filter((p) => postingStanding(state, p) === 'open') : [];
  const send = () => postingId
    ? offerPosting(state, actor, postingId, personIds, form.message)
    : offerOpportunity(state, actor, orgId, personIds, { ...form, assignmentId });
  if (!agencyCan(state, actor, orgId, 'clarification.request')) return <p role="status" className={muted}>{L(lang, 'Your access does not include writing to candidates.', 'Vos accès ne comprennent pas les échanges avec les candidats.')}</p>;
  return (
    <div className={`${card} w-full space-y-2`} data-testid="offer-form">
      <h3 className="text-sm font-semibold">{L(lang, 'Offer an opportunity', 'Proposer une opportunité')}: {personIds.map((id) => state.people[id]?.fullName).join(', ')}</h3>
      {open.length > 0 && (
        <Field label={L(lang, 'Existing opportunity (optional)', 'Opportunité existante (facultatif)')}>
          <select name="offerPosting" className={input} value={postingId} onChange={(e) => setPostingId(e.target.value)}>
            <option value="">{L(lang, 'Describe a role instead', 'Décrire un poste à la place')}</option>
            {open.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </Field>
      )}
      {!postingId && <div className="grid gap-2 sm:grid-cols-2">
        <Field label={L(lang, 'Role', 'Poste')}><input name="offerTitle" className={input} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
        <Field label={L(lang, 'Client', 'Client')}><input name="offerClient" className={input} value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} /></Field>
      </div>}
      <Field label={L(lang, 'Message', 'Message')}><textarea name="offerMessage" className={`${input} min-h-[64px]`} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></Field>
      {alert}
      <div className="flex gap-2">
        <button type="button" className={primary} data-testid="send-offer" onClick={() => run(send(), L(lang, 'Opportunity sent (simulated).', 'Opportunité envoyée (simulation).')) && onDone()}>{L(lang, 'Send', 'Envoyer')}</button>
        <button type="button" className={secondary} onClick={onDone}>{L(lang, 'Cancel', 'Annuler')}</button>
      </div>
    </div>
  );
};
