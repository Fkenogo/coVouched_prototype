import React, { useState } from 'react';
import {
  SAMPLE_BID_CVS,
  EMPLOYER_SAMPLE_CVS,
  isEmployer,
  deleteCvDraft,
  extractTextFromBytes,
  findAssignment,
  firmCan,
  isRecruitmentAgency,
  getActiveRubric,
  isOpen,
  listBidderAssignments,
  listDrafts,
  listSaved,
  newCvEntryId,
  parseCv,
  saveCvDraft,
  saveWorkPassport,
  searchWorkPassports,
  sendClaimInvitation,
  shortlistCandidate,
  updateSaved,
  type Country,
  type CvDraft,
  type CvProfile,
} from '../../domain';
import { OrganisationPicker } from '../../components/OrganisationPicker';
import { CandidateCard } from './Discovery';
import { Badge, own, Field, Heading, audience, type Audience, L, card, input, message, muted, primary, secondary, useRun, type ScreenProps } from './ui';

interface Review {
  profile: CvProfile;
  sourceFile: string;
  notInterpreted: string[];
  draftId?: string;
}

/** The extracted fields, for a person to check and correct. Used by the firm and by the claimant. */
export const CvReviewFields: React.FC<{ lang: ScreenProps['lang']; organisations: ScreenProps['state']['organisations']; value: CvProfile; onChange: (p: CvProfile) => void }> = ({ lang, organisations, value, onChange }) => {
  const set = (patch: Partial<CvProfile>) => onChange({ ...value, ...patch });
  const text = (key: 'fullName' | 'email' | 'phone' | 'headline' | 'city', en: string, fr: string) => (
    <Field label={L(lang, en, fr)}>
      <input className={input} name={key} value={value[key]} onChange={(e) => set({ [key]: e.target.value })} />
    </Field>
  );
  const record = (i: number, patch: Partial<CvProfile['records'][number]>) => set({ records: value.records.map((r, n) => (n === i ? { ...r, ...patch } : r)) });
  const qualification = (i: number, patch: Partial<CvProfile['qualifications'][number]>) => set({ qualifications: value.qualifications.map((q, n) => (n === i ? { ...q, ...patch } : q)) });
  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        {text('fullName', 'Full name', 'Nom complet')}
        {text('email', 'Email', 'Adresse électronique')}
        {text('phone', 'Telephone', 'Téléphone')}
        {text('headline', 'Headline', 'Titre')}
        <Field label={L(lang, 'Country', 'Pays')}>
          <select className={input} name="country" value={value.country} onChange={(e) => set({ country: e.target.value as Country | '' })}>
            <option value="">{L(lang, 'Not stated', 'Non indiqué')}</option>
            {['Burundi', 'Rwanda', 'Kenya', 'Uganda', 'Tanzania'].map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        {text('city', 'City', 'Ville')}
        <Field label={L(lang, 'Languages (comma separated)', 'Langues (séparées par des virgules)')}>
          <input className={input} name="languages" value={value.languages.join(', ')} onChange={(e) => set({ languages: e.target.value.split(',').map((x) => x.trimStart()) })} />
        </Field>
        <Field label={L(lang, 'Skills (comma separated)', 'Compétences (séparées par des virgules)')}>
          <input className={input} name="skills" value={value.skills.join(', ')} onChange={(e) => set({ skills: e.target.value.split(',').map((x) => x.trimStart()) })} />
        </Field>
      </div>

      <h3 className="text-sm font-semibold">{L(lang, 'Work and projects', 'Expériences et projets')}</h3>
      {value.records.map((r, i) => (
        <fieldset key={r.tempId} className="grid min-w-0 gap-2 rounded border border-[#D9E0E3] p-3 sm:grid-cols-2">
          <legend className="px-1 text-[11px] text-[#52616B]">{r.sourceLine ? `${L(lang, 'From the CV', 'Dans le CV')}: ${r.sourceLine}` : L(lang, 'Added by hand', 'Ajouté à la main')}</legend>
          <Field label={L(lang, 'Role', 'Poste')}><input className={input} value={r.roleTitle} onChange={(e) => record(i, { roleTitle: e.target.value })} /></Field>
          <OrganisationPicker lang={lang} organisations={organisations} label={L(lang, 'Organisation', 'Organisation')} value={r.organisationName} selectedId={r.organisationId} inputClassName={input} compact onChange={(name, id) => record(i, { organisationName: name, organisationId: id })} />
          <Field label={L(lang, 'Start (YYYY-MM)', 'Début (AAAA-MM)')}><input className={input} value={r.startDate} onChange={(e) => record(i, { startDate: e.target.value })} /></Field>
          <Field label={L(lang, 'End (YYYY-MM)', 'Fin (AAAA-MM)')}><input className={input} value={r.endDate} disabled={r.isOngoing} onChange={(e) => record(i, { endDate: e.target.value })} /></Field>
          <label className="flex min-h-[32px] items-center gap-2 text-xs"><input type="checkbox" checked={r.isOngoing} onChange={(e) => record(i, { isOngoing: e.target.checked, endDate: '' })} /> {L(lang, 'Still in this role', 'Poste en cours')}</label>
          <Field label={L(lang, 'What they did', 'Ce qui a été fait')}><input className={input} value={r.description} onChange={(e) => record(i, { description: e.target.value })} /></Field>
          {!r.startDate && <p className="text-xs text-[#93370D] sm:col-span-2">{L(lang, 'No start date: not used for matching until one is entered.', 'Sans date de début : non utilisé pour la correspondance.')}</p>}
          <button type="button" className={`${secondary} justify-self-start`} onClick={() => set({ records: value.records.filter((_, n) => n !== i) })}>{L(lang, 'Remove', 'Retirer')}</button>
        </fieldset>
      ))}
      <button type="button" className={secondary} onClick={() => set({ records: [...value.records, { tempId: newCvEntryId('rec'), organisationName: '', roleTitle: '', startDate: '', endDate: '', isOngoing: false, location: '', description: '', sourceLine: '' }] })}>
        {L(lang, 'Add work record', 'Ajouter une expérience')}
      </button>

      <h3 className="text-sm font-semibold">{L(lang, 'Qualifications and registrations', 'Diplômes et inscriptions')}</h3>
      {value.qualifications.map((q, i) => (
        <fieldset key={q.tempId} className="grid min-w-0 gap-2 rounded border border-[#D9E0E3] p-3 sm:grid-cols-3">
          <legend className="px-1 text-[11px] text-[#52616B]">{q.sourceLine || L(lang, 'Added by hand', 'Ajouté à la main')}</legend>
          <Field label={L(lang, 'Title', 'Intitulé')}><input className={input} value={q.title} onChange={(e) => qualification(i, { title: e.target.value })} /></Field>
          <Field label={L(lang, 'Institution', 'Établissement')}><input className={input} value={q.institutionName} onChange={(e) => qualification(i, { institutionName: e.target.value })} /></Field>
          <Field label={L(lang, 'Year', 'Année')}><input className={input} value={q.year} onChange={(e) => qualification(i, { year: e.target.value })} /></Field>
          <button type="button" className={`${secondary} justify-self-start`} onClick={() => set({ qualifications: value.qualifications.filter((_, n) => n !== i) })}>{L(lang, 'Remove', 'Retirer')}</button>
        </fieldset>
      ))}
      <button type="button" className={secondary} onClick={() => set({ qualifications: [...value.qualifications, { tempId: newCvEntryId('qual'), kind: 'degree', title: '', institutionName: '', year: '', sourceLine: '' }] })}>
        {L(lang, 'Add qualification', 'Ajouter un diplôme')}
      </button>
    </div>
  );
};

export const CvIntake: React.FC<ScreenProps> = ({ state, lang, actor, orgId, update, notify }) => {
  const [review, setReview] = useState<Review | null>(null);
  const [note, setNote] = useState('');
  const [pasted, setPasted] = useState('');
  const [duplicate, setDuplicate] = useState<string | null>(null);
  const { run, alert, setError } = useRun(lang, update, notify);
  const drafts = listDrafts(state, actor, orgId);
  if (!firmCan(state, actor, orgId, 'passports.intake')) {
    return <p role="status" className={`${card} ${muted}`} data-testid="intake-not-permitted">{L(lang, 'Your access does not include adding candidates from CVs.', 'Vos accès ne comprennent pas l’ajout de candidats à partir de CV.')}</p>;
  }

  const read = (text: string, sourceFile: string) => {
    const { notInterpreted, ...profile } = parseCv(text);
    setError(null);
    setDuplicate(null);
    setReview({ profile, sourceFile, notInterpreted });
    setNote(profile.records.length || profile.qualifications.length
      ? ''
      : L(lang, 'No work or qualification entries were recognised. Nothing has been filled in for you: enter them by hand or use a CV with the usual headings.', 'Aucune expérience ni aucun diplôme reconnu. Rien n’a été rempli à votre place : saisissez-les ou utilisez un CV avec les rubriques habituelles.'));
  };
  const upload = async (file: File) => {
    const result = await extractTextFromBytes(file.name, new Uint8Array(await file.arrayBuffer()));
    if (!result.extractedText.trim()) {
      setReview(null);
      setNote(L(lang, result.noteEn, result.noteFr));
      return;
    }
    read(result.extractedText, file.name);
  };
  const save = (keepSeparate = false) => {
    const profile = { ...review!.profile, languages: review!.profile.languages.filter(Boolean), skills: review!.profile.skills.filter(Boolean) };
    const res = saveCvDraft(state, actor, orgId, { ...review!, profile, keepSeparate });
    if (res.error === 'possible_duplicate') {
      setDuplicate((res.data as { duplicate: { passportId: string } }).duplicate.passportId);
      return;
    }
    if (run(res, own(audience(state, orgId), L(lang, 'Private draft saved to your candidate pool.', 'Brouillon privé ajouté à votre vivier.')))) {
      setReview(null);
      setDuplicate(null);
    }
  };
  const match = duplicate ? state.passports.find((p) => p.id === duplicate) : undefined;

  return (
    <section className="space-y-3" data-testid="cv-intake">
      <div className={`${card} space-y-2`}>
        <h2 className="text-base font-semibold">{L(lang, 'Add a candidate from a CV', 'Ajouter un candidat à partir d’un CV')}</h2>
        <p className={muted}>
          {L(lang, 'Prototype reading only: text is taken from the file and matched to usual CV headings. It is not AI extraction, and nothing is filled in that the CV does not say. Use synthetic CVs.', 'Lecture de démonstration : le texte du fichier est rapproché des rubriques habituelles d’un CV. Ce n’est pas une extraction par IA et rien n’est ajouté qui ne figure pas dans le CV. Utilisez des CV fictifs.')}
        </p>
        <Field label={L(lang, 'Upload a CV (TXT, DOCX or PDF)', 'Téléverser un CV (TXT, DOCX ou PDF)')}>
          <input type="file" name="cv" accept=".txt,.md,.docx,.pdf" className="block w-full text-xs" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0]).finally(() => (e.target.value = ''))} />
        </Field>
        <div className="flex flex-wrap gap-2">
          {(isEmployer(state, orgId) ? EMPLOYER_SAMPLE_CVS : SAMPLE_BID_CVS).map((s) => (
            <button key={s.id} type="button" className={secondary} data-testid={`sample-cv-${s.id}`} onClick={() => read(s.text, s.fileName)}>{L(lang, s.en, s.fr)}</button>
          ))}
        </div>
        <details>
          <summary className="cursor-pointer text-xs font-medium text-[#176480]">{L(lang, 'Or paste the CV text', 'Ou coller le texte du CV')}</summary>
          <textarea className={`${input} mt-2 min-h-[100px]`} name="pasted" aria-label={L(lang, 'CV text', 'Texte du CV')} value={pasted} onChange={(e) => setPasted(e.target.value)} />
          <button type="button" className={`${secondary} mt-1`} disabled={!pasted.trim()} onClick={() => read(pasted, L(lang, 'Pasted text', 'Texte collé'))}>{L(lang, 'Read this text', 'Lire ce texte')}</button>
        </details>
        {note && <p role="status" className="text-xs text-[#93370D]">{note}</p>}
      </div>

      {review && (
        <div className={`${card} space-y-3`} data-testid="cv-review">
          <h2 className="text-base font-semibold">{L(lang, 'Review what was read', 'Vérifier les informations lues')}</h2>
          <p className={muted}>{L(lang, 'Source', 'Source')}: {review.sourceFile}</p>
          {review.notInterpreted.length > 0 && (
            <details open>
              <summary className="cursor-pointer text-xs font-medium">{L(lang, `${review.notInterpreted.length} line(s) not interpreted`, `${review.notInterpreted.length} ligne(s) non interprétée(s)`)}</summary>
              <ul className={muted}>{review.notInterpreted.map((l, i) => <li key={i} className="break-words">{l}</li>)}</ul>
            </details>
          )}
          <CvReviewFields lang={lang} organisations={state.organisations} value={review.profile} onChange={(profile) => setReview({ ...review, profile })} />
          {match && (
            <div role="alert" className="space-y-2 rounded border border-[#FEDF89] bg-[#FFFAEB] p-3 text-xs" data-testid="duplicate-warning">
              <p>{message(lang, 'possible_duplicate')} <strong>{state.people[match.ownerId].fullName}</strong>. {L(lang, 'A matching name does not prove it is the same person.', 'Un même nom ne prouve pas qu’il s’agit de la même personne.')}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={primary} onClick={() => run(saveWorkPassport(state, actor, orgId, match.ownerId, ''), L(lang, 'Published Work Passport saved instead. No draft was created.', 'Passeport publié enregistré. Aucun brouillon créé.')) && (setReview(null), setDuplicate(null))}>
                  {L(lang, 'Same person: save their published Work Passport', 'Même personne : enregistrer son Passeport publié')}
                </button>
                <button type="button" className={secondary} onClick={() => save(true)}>{L(lang, 'Different person: keep a separate private draft', 'Autre personne : garder un brouillon privé distinct')}</button>
              </div>
            </div>
          )}
          {alert}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primary} data-testid="save-draft" onClick={() => save()}>{L(lang, 'Save private draft', 'Enregistrer le brouillon privé')}</button>
            <button type="button" className={secondary} onClick={() => { setReview(null); setDuplicate(null); }}>{L(lang, 'Cancel', 'Annuler')}</button>
          </div>
        </div>
      )}
      {!review && alert}

      {drafts.length > 0 && (
        <div className={`${card} space-y-2`}>
          <h2 className="text-base font-semibold">{L(lang, 'CV-derived drafts', 'Brouillons issus de CV')}</h2>
          <ul className="divide-y divide-[#D9E0E3]">
            {drafts.map((d) => (
              <DraftRow key={d.id} agency={audience(state, orgId)} draft={d} lang={lang}
                onEdit={() => setReview({ draftId: d.id, sourceFile: d.sourceFile, notInterpreted: d.notInterpreted, profile: d })}
                onInvite={() => run(sendClaimInvitation(state, actor, orgId, d.id), L(lang, 'Claim invitation prepared (simulated: nothing is emailed).', 'Invitation préparée (simulation : aucun courriel envoyé).'))}
                onDelete={() => run(deleteCvDraft(state, actor, orgId, d.id), L(lang, 'Draft deleted.', 'Brouillon supprimé.'))}
              />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};

const DraftRow: React.FC<{ agency: Audience; draft: CvDraft; lang: ScreenProps['lang']; onEdit: () => void; onInvite: () => void; onDelete: () => void }> = ({ agency, draft, lang, onEdit, onInvite, onDelete }) => {
  const [confirming, setConfirming] = useState(false);
  const active = draft.status === 'draft' || draft.status === 'claim_sent';
  return (
    <li className="space-y-1 py-2 text-xs" data-testid="cv-draft">
      <div className="flex flex-wrap items-center gap-2">
        <strong className="text-sm">{draft.fullName || '—'}</strong>
        <Badge tone={draft.status === 'claimed' ? 'good' : draft.status === 'declined' ? 'bad' : 'warn'}>
          {{ draft: L(lang, 'Private, unclaimed', 'Privé, non revendiqué'), claim_sent: L(lang, 'Claim invitation sent', 'Invitation envoyée'), claimed: L(lang, 'Claimed by the individual', 'Revendiqué par la personne'), declined: L(lang, 'Declined: data removed', 'Refusé : données supprimées') }[draft.status]}
        </Badge>
      </div>
      {draft.status === 'claim_sent' && (
        <p className="break-all" data-testid="claim-reference">
          {L(lang, 'Simulated invitation to', 'Invitation simulée à')} {draft.email}: <code className="font-semibold">{draft.claimReference}</code>. {L(lang, 'The person opens it from the sign-in page.', 'La personne l’ouvre depuis la page de connexion.')}
        </p>
      )}
      {draft.status === 'claimed' && <p className={muted}>{own(agency, L(lang, 'The individual owns this Work Passport now. Your firm cannot edit it.', 'Ce Passeport appartient désormais à la personne. Votre cabinet ne peut pas le modifier.'))}</p>}
      {active && (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={secondary} onClick={onEdit}>{L(lang, 'Correct', 'Corriger')}</button>
          <button type="button" className={secondary} onClick={onInvite}>{draft.status === 'claim_sent' ? L(lang, 'Send again', 'Renvoyer') : L(lang, 'Invite to claim', 'Inviter à revendiquer')}</button>
          {confirming ? (
            <button type="button" className={secondary} onClick={onDelete}>{L(lang, 'Confirm: delete this draft', 'Confirmer la suppression')}</button>
          ) : (
            <button type="button" className={secondary} onClick={() => setConfirming(true)}>{L(lang, 'Delete', 'Supprimer')}</button>
          )}
        </div>
      )}
    </li>
  );
};

export const SavedPassports: React.FC<ScreenProps & { initialTab?: 'saved' | 'cv' }> = (props) => {
  const { state, lang, actor, orgId, update, notify } = props;
  const [tab, setTab] = useState<'saved' | 'cv'>(props.initialTab ?? 'saved');
  const [query, setQuery] = useState('');
  const [expertise, setExpertise] = useState('');
  const [target, setTarget] = useState('');
  const { run, alert } = useRun(lang, update, notify);
  const saved = listSaved(state, actor, orgId);
  const readable = new Map(searchWorkPassports(state, actor, orgId, { filters: { source: 'saved' } }).map((m) => [m.personId, m]));
  const tags = [...new Set(saved.map((s) => s.expertise).filter(Boolean))];
  const options = listBidderAssignments(state, actor, orgId).filter(isOpen).flatMap((a) => {
    const record = findAssignment(state, a.id)!;
    const rubric = getActiveRubric(record);
    return rubric?.status === 'approved' ? rubric.roles.map((r) => ({ value: `${a.id}|${r.id}`, label: `${record.titleEn} — ${r.titleEn}` })) : [];
  });
  const q = query.trim().toLowerCase();
  const shown = saved.filter((s) => {
    const m = readable.get(s.personId);
    return (!expertise || s.expertise === expertise) && (!q || [m?.name, m?.headline, s.expertise, ...(m?.skills ?? [])].join(' ').toLowerCase().includes(q));
  });

  return (
    <div className="space-y-3">
      <Heading title={L(lang, 'Saved Work Passports', 'Passeports de travail enregistrés')} note={own(audience(state, orgId), L(lang, 'Your firm’s reusable candidate pool. A saved entry is a reference: you see only what you are still permitted to read.', 'Le vivier réutilisable de votre cabinet. Une entrée est une référence : vous ne voyez que ce qui vous reste autorisé.'))} />
      <div className="flex gap-2 overflow-x-auto" role="tablist">
        {([['saved', 'Saved', 'Enregistrés'], ['cv', 'From CVs', 'À partir de CV']] as const).map(([id, en, fr]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? primary : secondary} onClick={() => setTab(id)}>{L(lang, en, fr)}</button>
        ))}
      </div>
      {tab === 'cv' ? (
        <CvIntake {...props} />
      ) : (
        <>
          <div className={`${card} grid gap-2 sm:grid-cols-3`}>
            <Field label={L(lang, 'Search saved', 'Rechercher')}><input className={input} name="savedQuery" value={query} onChange={(e) => setQuery(e.target.value)} /></Field>
            <Field label={L(lang, 'Expertise', 'Expertise')}>
              <select className={input} value={expertise} onChange={(e) => setExpertise(e.target.value)}>
                <option value="">{L(lang, 'All', 'Toutes')}</option>
                {tags.map((t) => <option key={t}>{t}</option>)}
              </select>
            </Field>
            <Field label={L(lang, 'Shortlist for', 'Présélectionner pour')}>
              <select className={input} name="target" value={target} onChange={(e) => setTarget(e.target.value)}>
                <option value="">{L(lang, 'Choose an assignment role', 'Choisir un rôle')}</option>
                {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </Field>
          </div>
          {alert}
          {saved.length === 0 && <p className={`${card} ${muted}`}>{L(lang, 'Nothing saved yet. Save people from Discover.', 'Rien d’enregistré. Enregistrez des personnes depuis Découvrir.')}</p>}
          <ul className="space-y-3">
            {shown.map((s) => {
              const match = readable.get(s.personId);
              const manage = firmCan(state, actor, orgId, 'shortlist.manage');
              const remove = manage && (
                <button type="button" className={secondary} onClick={() => run(updateSaved(state, actor, orgId, s.id, null), L(lang, 'Saved reference removed.', 'Référence retirée.'))}>{L(lang, 'Remove', 'Retirer')}</button>
              );
              if (!match) {
                return (
                  <li key={s.id} className={`${card} flex flex-wrap items-center justify-between gap-2`} data-testid="saved-unavailable">
                    <p className={muted}>{state.people[s.personId]?.fullName ?? s.personId}: {own(audience(state, orgId), L(lang, 'no longer available to your firm.', 'n’est plus accessible à votre cabinet.'))}</p>
                    {remove}
                  </li>
                );
              }
              return (
                <CandidateCard key={s.id} {...props} match={match}>
                  {manage && (
                    <>
                      <input className={`${input} sm:!w-48`} aria-label={L(lang, 'Expertise label', 'Étiquette d’expertise')} placeholder={L(lang, 'Expertise label', 'Étiquette d’expertise')} defaultValue={s.expertise} onBlur={(e) => e.target.value !== s.expertise && run(updateSaved(state, actor, orgId, s.id, e.target.value))} />
                      <button type="button" className={primary} disabled={!target} onClick={() => { const [a, r] = target.split('|'); run(shortlistCandidate(state, actor, a, r, s.personId), L(lang, 'Shortlisted.', 'Présélectionné.')); }}>
                        {L(lang, 'Add to shortlist', 'Présélectionner')}
                      </button>
                    </>
                  )}
                  {remove}
                </CandidateCard>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
};
