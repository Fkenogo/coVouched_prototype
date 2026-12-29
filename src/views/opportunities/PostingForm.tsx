/** Creating and amending an opportunity, the same for employers and agencies. */
import React, { useState } from 'react';
import {
  ARRANGEMENTS, OPPORTUNITY_TYPES, QUALIFICATION_LEVELS, REQUIREMENT_KINDS, SAMPLE_OPPORTUNITY_JD,
  extractRequirements, extractTextFromBytes, isRecruitmentAgency, listBidderAssignments, listClients, findAssignment, assignmentFitsClient, publisherCan, savePosting,
  type Country, type Posting, type PostingInput, type Requirement, type RequirementKind,
} from '../../domain';
import { Field, L, card, input, muted, primary, secondary, useRun, type ScreenProps } from '../bidder/ui';
import { pick } from './shared';

const BLANK: PostingInput = { title: '', description: '', type: 'employment', country: 'Burundi', city: '', arrangement: 'onsite', requirements: [], closingDate: '', network: true };
const AVAILABILITY = ['open_to_work', 'open_to_consultancy', 'open_to_collaboration'];

export const PostingForm: React.FC<ScreenProps & { posting?: Posting; onSaved: (id: string) => void; onCancel: () => void; onAddClient: () => void }> = (props) => {
  const { state, lang, actor, orgId, update, notify, posting, onSaved, onCancel, onAddClient } = props;
  const agency = isRecruitmentAgency(state, orgId);
  const [form, setForm] = useState<PostingInput>(posting ?? BLANK);
  const [jd, setJd] = useState('');
  const { run, alert } = useRun(lang, update, notify);
  const set = (patch: Partial<PostingInput>) => setForm((f) => ({ ...f, ...patch }));
  const row = (i: number, patch: Partial<Requirement>) => set({ requirements: form.requirements.map((r, n) => (n === i ? { ...r, ...patch } : r)) });
  const clients = agency ? listClients(state, actor, orgId) : [];
  const assignments = listBidderAssignments(state, actor, orgId).filter((a) => a.stage === 'preparing' && (!agency || assignmentFitsClient(state, orgId, form.clientId, a.id)));

  const read = () => {
    const found = extractRequirements(jd);
    set({ title: form.title || found.title, description: form.description || found.title, requirements: [...form.requirements, ...found.requirements] });
    notify(L(lang, `${found.requirements.length} requirements read (synthetic extraction). Check each before publishing.`, `${found.requirements.length} exigences lues (extraction simulée). Vérifiez-les avant de publier.`));
  };
  const file = async (f: File) => setJd((await extractTextFromBytes(f.name, new Uint8Array(await f.arrayBuffer()))).extractedText);

  const save = () => {
    const res = savePosting(state, actor, orgId, form, posting?.id);
    if (run(res, L(lang, 'Saved. Manual creation is free.', 'Enregistré. La création manuelle est gratuite.'))) onSaved((res.data as { postingId: string }).postingId);
  };

  return (
    <div className="space-y-3" data-testid="posting-form">
      <section className={`${card} space-y-2`}>
        <h2 className="text-base font-semibold">{L(lang, 'Start from a job description (optional)', 'Partir d’une description de poste (facultatif)')}</h2>
        <p className={muted}>{L(lang, 'Synthetic extraction in your browser. No document is sent anywhere. You review and amend everything before publication.', 'Extraction simulée dans votre navigateur. Aucun document n’est envoyé. Vous vérifiez et corrigez tout avant publication.')}</p>
        <input type="file" accept=".txt,.md,.docx,.pdf" className="block w-full text-xs" aria-label={L(lang, 'Upload a job description', 'Téléverser une description de poste')} onChange={(e) => e.target.files?.[0] && void file(e.target.files[0])} />
        <textarea name="jd" aria-label={L(lang, 'Job description text', 'Texte de la description')} className={`${input} min-h-[80px] py-2`} value={jd} onChange={(e) => setJd(e.target.value)} />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={secondary} data-testid="jd-sample" onClick={() => setJd(SAMPLE_OPPORTUNITY_JD)}>{L(lang, 'Use a synthetic sample', 'Utiliser un exemple fictif')}</button>
          <button type="button" className={secondary} data-testid="jd-read" disabled={!jd.trim()} onClick={read}>{L(lang, 'Read requirements', 'Lire les exigences')}</button>
        </div>
      </section>

      <section className={`${card} grid gap-2 sm:grid-cols-2`}>
        <Field label={L(lang, 'Opportunity title', 'Intitulé')}><input name="title" className={input} value={form.title} onChange={(e) => set({ title: e.target.value })} /></Field>
        <Field label={L(lang, 'Type', 'Type')}><select name="type" className={input} value={form.type} onChange={(e) => set({ type: e.target.value as PostingInput['type'] })}>{OPPORTUNITY_TYPES.map(([id]) => <option key={id} value={id}>{pick(lang, OPPORTUNITY_TYPES, id)}</option>)}</select></Field>
        <div className="sm:col-span-2"><Field label={L(lang, 'Description', 'Description')}><textarea name="description" className={`${input} min-h-[72px] py-2`} value={form.description} onChange={(e) => set({ description: e.target.value })} /></Field></div>
        <Field label={L(lang, 'Country', 'Pays')}><select name="country" className={input} value={form.country} onChange={(e) => set({ country: e.target.value as Country | '' })}>{['', 'Burundi', 'Rwanda', 'Uganda', 'Kenya'].map((c) => <option key={c} value={c}>{c || '—'}</option>)}</select></Field>
        <Field label={L(lang, 'City', 'Ville')}><input name="city" className={input} value={form.city} onChange={(e) => set({ city: e.target.value })} /></Field>
        <Field label={L(lang, 'Arrangement', 'Modalité')}><select name="arrangement" className={input} value={form.arrangement} onChange={(e) => set({ arrangement: e.target.value as PostingInput['arrangement'] })}>{ARRANGEMENTS.map(([id]) => <option key={id} value={id}>{pick(lang, ARRANGEMENTS, id)}</option>)}</select></Field>
        <Field label={L(lang, 'Application closing date', 'Date limite de candidature')}><input type="date" name="closingDate" className={input} value={form.closingDate} onChange={(e) => set({ closingDate: e.target.value })} /></Field>
        <Field label={L(lang, 'Expected start date', 'Date de début prévue')}><input type="date" name="startDate" className={input} value={form.startDate ?? ''} onChange={(e) => set({ startDate: e.target.value })} /></Field>
        <Field label={L(lang, 'Duration, where it applies', 'Durée, le cas échéant')}><input name="duration" className={input} value={form.duration ?? ''} onChange={(e) => set({ duration: e.target.value })} /></Field>
        <Field label={L(lang, 'Remuneration (optional)', 'Rémunération (facultatif)')}><input name="remuneration" className={input} value={form.remuneration ?? ''} onChange={(e) => set({ remuneration: e.target.value })} /></Field>
      </section>

      <section className={`${card} space-y-2`} data-testid="requirement-editor">
        <h2 className="text-base font-semibold">{L(lang, 'Requirements', 'Exigences')}</h2>
        {form.requirements.map((r, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2 border-t border-[#D9E0E3] pt-2" data-testid="requirement-row">
            <select aria-label={L(lang, 'Kind', 'Nature')} className={`${input} sm:!w-52`} value={r.kind} onChange={(e) => { const kind = e.target.value as RequirementKind; row(i, { kind, value: kind === 'qualification' ? 'bachelor' : kind === 'availability' ? 'open_to_work' : '' }); }}>{REQUIREMENT_KINDS.map(([id]) => <option key={id} value={id}>{pick(lang, REQUIREMENT_KINDS, id)}</option>)}</select>
            {r.kind === 'qualification' ? (
              <select aria-label={L(lang, 'Level', 'Niveau')} className={`${input} sm:!w-52`} value={r.value} onChange={(e) => row(i, { value: e.target.value })}>{QUALIFICATION_LEVELS.map(([id]) => <option key={id} value={id}>{pick(lang, QUALIFICATION_LEVELS, id)}</option>)}</select>
            ) : r.kind === 'availability' ? (
              <select aria-label={L(lang, 'Availability', 'Disponibilité')} className={`${input} sm:!w-52`} value={r.value} onChange={(e) => row(i, { value: e.target.value })}>{AVAILABILITY.map((a) => <option key={a} value={a}>{a.replace(/_/g, ' ')}</option>)}</select>
            ) : (
              <input aria-label={L(lang, 'Requirement', 'Exigence')} name="requirementValue" type={r.kind === 'experience' ? 'number' : 'text'} min={0} className={`${input} sm:!w-64`} value={r.value} onChange={(e) => row(i, { value: e.target.value })} />
            )}
            {r.kind === 'language' && <input aria-label={L(lang, 'Proficiency', 'Niveau de maîtrise')} placeholder={L(lang, 'Proficiency', 'Maîtrise')} className={`${input} sm:!w-40`} value={r.level ?? ''} onChange={(e) => row(i, { level: e.target.value })} />}
            <label className="flex min-h-[40px] items-center gap-1 text-xs"><input type="checkbox" checked={r.mandatory} onChange={(e) => row(i, { mandatory: e.target.checked })} />{L(lang, 'Mandatory', 'Obligatoire')}</label>
            <button type="button" className={secondary} onClick={() => set({ requirements: form.requirements.filter((_, n) => n !== i) })}>{L(lang, 'Remove', 'Retirer')}</button>
          </div>
        ))}
        <button type="button" className={secondary} data-testid="add-requirement" onClick={() => set({ requirements: [...form.requirements, { id: '', kind: 'skill', value: '', mandatory: true }] })}>{L(lang, 'Add a requirement', 'Ajouter une exigence')}</button>
      </section>

      <section className={`${card} space-y-2`}>
        <h2 className="text-base font-semibold">{L(lang, 'Distribution and ownership', 'Diffusion et responsabilité')}</h2>
        {agency ? (
          <>
            <div className="flex flex-wrap items-end gap-2">
              <Field label={L(lang, 'Hiring client', 'Client recruteur')}><select name="client" className={`${input} sm:!w-72`} value={form.clientId ?? ''} onChange={(e) => set({ clientId: e.target.value || undefined, clientAuthorised: false })}><option value="">—</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
              <button type="button" className={secondary} onClick={onAddClient}>{L(lang, 'Add a client', 'Ajouter un client')}</button>
            </div>
            {!publisherCan(state, actor, orgId, 'clients.manage') && <p className={muted}>{L(lang, 'Attaching a client needs the “Manage clients” access.', 'Associer un client exige l’accès « Gérer les clients ».')}</p>}
            <label className="flex items-start gap-2 text-xs"><input type="checkbox" name="confidential" checked={Boolean(form.confidential)} onChange={(e) => set({ confidential: e.target.checked })} />{L(lang, 'Confidential client: applicants see your agency only.', 'Client confidentiel : les candidats voient uniquement votre agence.')}</label>
            <label className="flex items-start gap-2 text-xs"><input type="checkbox" name="clientAuthorised" checked={Boolean(form.clientAuthorised)} onChange={(e) => set({ clientAuthorised: e.target.checked })} />{L(lang, 'The client has authorised this opportunity (demonstration only: nothing checks it).', 'Le client a autorisé cette opportunité (démonstration : aucun contrôle).')}</label>
          </>
        ) : (
          <p className={muted}>{L(lang, 'Published for your own organisation.', 'Publiée pour votre propre organisation.')}</p>
        )}
        <label className="flex items-start gap-2 text-xs"><input type="checkbox" name="network" checked={form.network} onChange={(e) => set({ network: e.target.checked })} />{L(lang, 'Publish to the coVouched network (recommendations and browsing). Unticked: only people you send it to.', 'Publier sur le réseau coVouched (recommandations et consultation). Décoché : seules les personnes à qui vous l’envoyez.')}</label>
        <Field label={L(lang, 'Recruitment assignment (optional)', 'Mission de recrutement (facultatif)')}><select name="assignment" className={input} value={form.assignmentId ?? ''} onChange={(e) => set({ assignmentId: e.target.value || undefined })}><option value="">{L(lang, 'None yet', 'Aucune pour le moment')}</option>{assignments.map((a) => <option key={a.id} value={a.id}>{lang === 'fr' ? findAssignment(state, a.id)?.titleFr : findAssignment(state, a.id)?.titleEn}</option>)}</select></Field>
      </section>
      {alert}
      <div className="flex gap-2">
        <button type="button" className={primary} data-testid="save-posting" onClick={save}>{posting?.status === 'published' ? L(lang, 'Save changes', 'Enregistrer les modifications') : L(lang, 'Save draft', 'Enregistrer le brouillon')}</button>
        <button type="button" className={secondary} onClick={onCancel}>{L(lang, 'Cancel', 'Annuler')}</button>
      </div>
    </div>
  );
};
