/** A short client directory tied to assignments. Not a CRM. */
import React, { useState } from 'react';
import { agencyCan, findAssignment, listBidderAssignments, listClients, saveClient, type AgencyClient } from '../../domain';
import { STAGE_TEXT, type AssignmentTab } from '../bidder/AssignmentView';
import { Badge, Field, Heading, L, card, input, muted, primary, secondary, useRun, type ScreenProps } from '../bidder/ui';

const BLANK = { name: '', contactName: '', contactEmail: '', note: '' };

export const Clients: React.FC<ScreenProps & { openAssignment: (o: { id: string; tab: AssignmentTab }) => void }> = ({ state, lang, actor, orgId, update, notify, openAssignment }) => {
  const [form, setForm] = useState<Partial<AgencyClient> & typeof BLANK>(BLANK);
  const { run, alert } = useRun(lang, update, notify);
  const manage = agencyCan(state, actor, orgId, 'clients.manage');
  const clients = listClients(state, actor, orgId);
  const assignments = listBidderAssignments(state, actor, orgId);
  return (
    <div className="space-y-3" data-testid="clients">
      <Heading title={L(lang, 'Clients', 'Clients')} note={L(lang, 'Clients do not need a coVouched account.', 'Les clients n’ont pas besoin d’un compte coVouched.')} />
      {clients.length === 0 && <p className={`${card} ${muted}`}>{L(lang, 'No client recorded.', 'Aucun client enregistré.')}</p>}
      <ul className="space-y-2">
        {clients.map((c) => {
          const theirs = assignments.filter((a) => a.clientName.toLowerCase() === c.name.toLowerCase() || (c.clientOrgId && a.clientOrgId === c.clientOrgId));
          const list = (title: string, shown: typeof theirs) => (
            <div className="text-xs">
              <h3 className="font-semibold">{title} ({shown.length})</h3>
              <ul className="space-y-1">
                {shown.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-2">
                    <button type="button" className={secondary} onClick={() => openAssignment({ id: a.id, tab: 'details' })}>{lang === 'fr' ? findAssignment(state, a.id)?.titleFr : findAssignment(state, a.id)?.titleEn}</button>
                    <Badge>{L(lang, ...STAGE_TEXT[a.stage])}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          );
          return (
            <li key={c.id} className={`${card} space-y-2`} data-testid="client">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="break-words text-sm font-semibold">{c.name}</h2>
                  <p className={`${muted} break-words`}>{[c.contactName, c.contactEmail].filter(Boolean).join(' · ') || L(lang, 'No contact', 'Aucun contact')}</p>
                  {c.note && <p className={muted}>{c.note}</p>}
                </div>
                {manage && <button type="button" className={secondary} onClick={() => setForm({ ...c })}>{L(lang, 'Edit', 'Modifier')}</button>}
              </div>
              {list(L(lang, 'Active assignments', 'Missions actives'), theirs.filter((a) => a.stage === 'preparing'))}
              {list(L(lang, 'Previous assignments', 'Missions passées'), theirs.filter((a) => a.stage !== 'preparing'))}
            </li>
          );
        })}
      </ul>
      {manage ? (
        <section className={`${card} space-y-2`} data-testid="client-form">
          <h2 className="text-base font-semibold">{form.id ? L(lang, 'Edit client', 'Modifier le client') : L(lang, 'Add a client', 'Ajouter un client')}</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {([['name', 'Client organisation', 'Organisation cliente'], ['contactName', 'Contact name', 'Nom du contact'], ['contactEmail', 'Contact email', 'Courriel du contact'], ['note', 'Note', 'Note']] as const).map(([key, en, fr]) => (
              <Field key={key} label={L(lang, en, fr)}><input name={`client-${key}`} className={input} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} /></Field>
            ))}
          </div>
          {alert}
          <button type="button" className={primary} data-testid="save-client" onClick={() => run(saveClient(state, actor, orgId, form), L(lang, 'Client saved.', 'Client enregistré.')) && setForm(BLANK)}>{L(lang, 'Save client', 'Enregistrer')}</button>
        </section>
      ) : <p role="status" className={muted}>{L(lang, 'Your access does not include editing clients.', 'Vos accès ne comprennent pas la modification des clients.')}</p>}
    </div>
  );
};
