/** Creating and amending an opportunity: one shared structured experience for employers and agencies. */
import React, { useMemo, useState } from 'react';
import {
  ARRANGEMENTS, AVAILABILITY_OPTIONS, CONTRIBUTION_ROLE_OPTIONS, ENGAGEMENT_OPTIONS, EVIDENCE_OPTIONS, FIELD_SUGGESTIONS,
  LANGUAGE_OPTIONS, OPPORTUNITY_TYPES, PROFICIENCIES, PROJECT_SUGGESTIONS, QUALIFICATION_LEVELS, REQUIREMENT_GROUPS,
  REQUIREMENT_KINDS, ROLE_SUGGESTIONS, SAMPLE_OPPORTUNITY_JD, SECTOR_SUGGESTIONS, VERIFICATION_OPTIONS,
  assignmentFitsClient, extractRequirements, extractTextFromBytes, findAssignment, groupOf, isRecruitmentAgency,
  isRestrictedKind, listBidderAssignments, listClients, needOf, optionLabel, publisherCan, publishPosting, savePosting, searchSkills,
  type Country, type Language, type NeedLevel, type Posting, type PostingInput, type Requirement, type RequirementGroupId, type RequirementKind,
} from '../../domain';
import { Badge, Field, L, card, input, muted, primary, secondary, useRun, type ScreenProps } from '../bidder/ui';
import { pick, requirementText } from './shared';

const BLANK: PostingInput = {
  title: '', description: '', type: 'employment', country: '', city: '', arrangement: 'onsite', requirements: [], closingDate: '', network: true,
};

const GROUP_KIND: Record<RequirementGroupId, RequirementKind> = {
  experience: 'experience', projects: 'project', education: 'qualification', skills_languages: 'skill',
  evidence: 'evidence', verification: 'verification', availability: 'availability', restricted_eligibility: 'age',
};

const COMMON_SKILLS = ['Community Outreach', 'Stakeholder Communications', 'Grant Reporting', 'Field Operations', 'Bilingual Editorial (FR/EN)', 'Procurement Design', 'Cross-border Logistics', 'Workshop Facilitation', 'Mobile UI Design', 'Monitoring and Evaluation'];

const defaultValue = (kind: RequirementKind) => {
  switch (kind) {
    case 'qualification': return 'bachelor';
    case 'availability': return 'open_to_consultancy';
    case 'engagement': return 'consultancy';
    case 'contribution_role': return 'specialist';
    case 'evidence': return 'certificate';
    case 'verification': return 'confirmed_record';
    case 'language': return 'English';
    case 'experience': return '3';
    default: return '';
  }
};

const needOptions: NeedLevel[] = ['not_specified', 'mandatory', 'desirable'];

export const PostingForm: React.FC<ScreenProps & { posting?: Posting; onSaved: (id: string) => void; onCancel: () => void; onAddClient: () => void }> = (props) => {
  const { state, lang, actor, orgId, update, notify, posting, onSaved, onCancel, onAddClient } = props;
  const agency = isRecruitmentAgency(state, orgId);
  const [form, setForm] = useState<PostingInput>(() => posting ? { ...posting, country: posting.country ?? '' } : BLANK);
  const [jd, setJd] = useState('');
  const [ignored, setIgnored] = useState<{ text: string; reason: 'restricted' }[]>([]);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => Object.fromEntries(REQUIREMENT_GROUPS.map((g) => [g.id, g.id === 'experience' || g.id === 'skills_languages'])));
  const [multiSkills, setMultiSkills] = useState<string[]>([]);
  const [savedId, setSavedId] = useState<string | undefined>(posting?.id);
  const { run, alert } = useRun(lang, update, notify);
  const set = (patch: Partial<PostingInput>) => setForm((f) => ({ ...f, ...patch }));
  const row = (i: number, patch: Partial<Requirement>) => set({
    requirements: form.requirements.map((r, n) => (n === i ? { ...r, ...patch } : r)),
  });
  const clients = agency ? listClients(state, actor, orgId) : [];
  const assignments = listBidderAssignments(state, actor, orgId).filter((a) => a.stage === 'preparing' && (!agency || assignmentFitsClient(state, orgId, form.clientId, a.id)));
  const client = clients.find((c) => c.id === form.clientId);
  const mayPublish = publisherCan(state, actor, orgId, 'opportunities.publish');

  const grouped = useMemo(() => {
    const map = new Map<RequirementGroupId, { r: Requirement; i: number }[]>();
    form.requirements.forEach((r, i) => {
      if (isRestrictedKind(r.kind)) return; // restricted rows stay out of ordinary controls and matching
      const g = groupOf(r);
      map.set(g, [...(map.get(g) ?? []), { r, i }]);
    });
    return map;
  }, [form.requirements]);

  const add = (group: RequirementGroupId, kind?: RequirementKind) => {
    if (group === 'restricted_eligibility') return;
    const k = kind ?? GROUP_KIND[group];
    setOpenGroups((o) => ({ ...o, [group]: true }));
    set({ requirements: [...form.requirements, { id: '', kind: k, value: defaultValue(k), need: 'mandatory', mandatory: true, group }] });
  };

  const read = () => {
    const found = extractRequirements(jd);
    set({
      title: form.title || found.title,
      description: form.description || found.title,
      requirements: [...form.requirements.filter((r) => r.value.trim()), ...found.requirements],
    });
    setIgnored(found.ignored);
    for (const r of found.requirements) setOpenGroups((o) => ({ ...o, [groupOf(r)]: true }));
    notify(L(lang, `${found.requirements.length} requirements read (synthetic extraction). Review, confirm or remove each before publishing.`, `${found.requirements.length} exigences lues (extraction simulée). Vérifiez, confirmez ou retirez chacune avant de publier.`));
  };
  const file = async (f: File) => setJd((await extractTextFromBytes(f.name, new Uint8Array(await f.arrayBuffer()))).extractedText);

  const save = (alsoPublish = false) => {
    const res = savePosting(state, actor, orgId, { ...form, requirements: form.requirements.filter((r) => r.value.trim() || r.kind === 'other') }, posting?.id ?? savedId);
    if (!run(res, L(lang, 'Saved. Manual creation is free.', 'Enregistré. La création manuelle est gratuite.'))) return;
    const id = (res.data as { postingId: string }).postingId;
    setSavedId(id);
    if (alsoPublish) {
      const pub = publishPosting(res.nextState, actor, id);
      if (!run(pub, L(lang, 'Saved and published. Manual creation and publication are free.', 'Enregistré et publié. La création manuelle et la publication sont gratuites.'))) {
        update(res.nextState);
        return;
      }
      onSaved(id);
      return;
    }
    onSaved(id);
  };

  const valueControl = (r: Requirement, i: number) => {
    const label = L(lang, 'Requirement value', 'Valeur de l’exigence');
    switch (r.kind) {
      case 'qualification':
        return <select aria-label={L(lang, 'Qualification level', 'Niveau de qualification')} name="requirementValue" className={`${input} sm:!w-56`} value={r.value} onChange={(e) => row(i, { value: e.target.value, unconfirmed: false })}>{QUALIFICATION_LEVELS.map(([id]) => <option key={id} value={id}>{pick(lang, QUALIFICATION_LEVELS, id)}</option>)}</select>;
      case 'availability':
        return <select aria-label={L(lang, 'Availability', 'Disponibilité')} name="requirementValue" className={`${input} sm:!w-56`} value={r.value} onChange={(e) => row(i, { value: e.target.value, unconfirmed: false })}>{AVAILABILITY_OPTIONS.map(([id]) => <option key={id} value={id}>{optionLabel(lang, AVAILABILITY_OPTIONS, id)}</option>)}</select>;
      case 'engagement':
        return <select aria-label={L(lang, 'Engagement type', 'Type d’engagement')} name="requirementValue" className={`${input} sm:!w-56`} value={r.value} onChange={(e) => row(i, { value: e.target.value, unconfirmed: false })}>{ENGAGEMENT_OPTIONS.map(([id]) => <option key={id} value={id}>{optionLabel(lang, ENGAGEMENT_OPTIONS, id)}</option>)}</select>;
      case 'contribution_role':
        return <select aria-label={L(lang, 'Contribution role', 'Rôle de contribution')} name="requirementValue" className={`${input} sm:!w-56`} value={r.value} onChange={(e) => row(i, { value: e.target.value, unconfirmed: false })}>{CONTRIBUTION_ROLE_OPTIONS.map(([id]) => <option key={id} value={id}>{optionLabel(lang, CONTRIBUTION_ROLE_OPTIONS, id)}</option>)}</select>;
      case 'evidence':
        return <select aria-label={L(lang, 'Evidence type', 'Type de justificatif')} name="requirementValue" className={`${input} sm:!w-56`} value={r.value} onChange={(e) => row(i, { value: e.target.value, unconfirmed: false })}>{EVIDENCE_OPTIONS.map(([id]) => <option key={id} value={id}>{optionLabel(lang, EVIDENCE_OPTIONS, id)}</option>)}</select>;
      case 'verification':
        return <select aria-label={L(lang, 'Verification requirement', 'Exigence de vérification')} name="requirementValue" className={`${input} sm:!w-72`} value={r.value} onChange={(e) => row(i, { value: e.target.value, unconfirmed: false })}>{VERIFICATION_OPTIONS.map(([id]) => <option key={id} value={id}>{optionLabel(lang, VERIFICATION_OPTIONS, id)}</option>)}</select>;
      case 'language':
        return <select aria-label={L(lang, 'Language', 'Langue')} name="requirementValue" className={`${input} sm:!w-44`} value={r.value} onChange={(e) => row(i, { value: e.target.value, unconfirmed: false })}><option value="">—</option>{LANGUAGE_OPTIONS.map((x) => <option key={x} value={x}>{x}</option>)}</select>;
      case 'available_from':
        return <input aria-label={label} name="requirementValue" type="date" className={`${input} sm:!w-48`} value={r.value} onChange={(e) => row(i, { value: e.target.value, unconfirmed: false })} />;
      case 'experience':
        return <input aria-label={L(lang, 'Minimum years', 'Années minimales')} name="requirementValue" type="number" min={0} step="0.5" className={`${input} sm:!w-28`} value={r.value} onChange={(e) => row(i, { value: e.target.value, unconfirmed: false })} />;
      default: {
        const list = r.kind === 'skill' ? [...new Set([r.value, ...COMMON_SKILLS, ...(r.value ? searchSkills(r.value, lang, [], 8) : [])])].filter(Boolean)
          : r.kind === 'sector' ? SECTOR_SUGGESTIONS
          : r.kind === 'role' ? ROLE_SUGGESTIONS
          : r.kind === 'field' ? FIELD_SUGGESTIONS
          : r.kind === 'project' ? PROJECT_SUGGESTIONS
          : [];
        const listId = list.length ? `req-options-${i}` : undefined;
        return (
          <>
            <input aria-label={label} name="requirementValue" list={listId} className={`${input} sm:!w-64`} placeholder={r.unconfirmed ? L(lang, 'Structured value', 'Valeur structurée') : undefined} value={r.value} onChange={(e) => row(i, { value: e.target.value, unconfirmed: false })} />
            {listId && <datalist id={listId}>{[...new Set(list)].map((x) => <option key={x} value={x} />)}</datalist>}
          </>
        );
      }
    }
  };

  const rowUi = (r: Requirement, i: number, g: RequirementGroupId) => (
    <li key={i} className="space-y-1.5 border-t border-[#D9E0E3] pt-2" data-testid="requirement-row" data-kind={r.kind} data-group={g}>
      <div className="flex flex-wrap items-end gap-2">
        <Field label={L(lang, 'Requirement field', 'Champ d’exigence')}>
          <select aria-label={L(lang, 'Kind', 'Nature')} name="requirementKind" className={`${input} sm:!w-52`} value={r.kind} onChange={(e) => {
            const kind = e.target.value as RequirementKind;
            row(i, { kind, group: groupOf({ kind }), value: defaultValue(kind), level: kind === 'language' ? (r.level ?? '') : undefined, unconfirmed: false });
          }}>{REQUIREMENT_KINDS.filter(([kind]) => !isRestrictedKind(kind as RequirementKind)).map(([id]) => <option key={id} value={id}>{pick(lang, REQUIREMENT_KINDS, id)}</option>)}</select>
        </Field>
        <Field label={L(lang, 'Value', 'Valeur')}>{valueControl(r, i)}</Field>
        {r.kind === 'language' && (
          <Field label={L(lang, 'Required proficiency', 'Maîtrise requise')}>
            <select aria-label={L(lang, 'Proficiency', 'Niveau de maîtrise')} name="requirementLevel" className={`${input} sm:!w-44`} value={r.level ?? ''} onChange={(e) => row(i, { level: e.target.value || undefined, unconfirmed: false })}>
              <option value="">{L(lang, 'Not specified', 'Non précisé')}</option>
              {PROFICIENCIES.map(([id, en, fr]) => <option key={id} value={id}>{L(lang, en, fr)}</option>)}
            </select>
          </Field>
        )}
        <Field label={L(lang, 'Need level', 'Niveau de besoin')}>
          <select aria-label={L(lang, 'Need level', 'Niveau de besoin')} name="requirementNeed" className={`${input} sm:!w-44`} value={needOf(r)} onChange={(e) => { const need = e.target.value as NeedLevel; row(i, { need, mandatory: need === 'mandatory', unconfirmed: false }); }}>
            {needOptions.map((n) => <option key={n} value={n}>{L(lang, n === 'not_specified' ? 'Not specified (not used in matching)' : n === 'mandatory' ? 'Mandatory' : 'Desirable', n === 'not_specified' ? 'Non précisé (non utilisé)' : n === 'mandatory' ? 'Obligatoire' : 'Souhaitable')}</option>)}
          </select>
        </Field>
        <button type="button" className={secondary} data-testid="remove-requirement" onClick={() => set({ requirements: form.requirements.filter((_, n) => n !== i) })}>{L(lang, 'Remove', 'Retirer')}</button>
      </div>
      {r.unconfirmed && (
        <p className="text-xs text-[#8A4B00]" data-testid="unconfirmed-note">
          {r.reviewNote ? L(lang, r.reviewNote.en, r.reviewNote.fr) : L(lang, 'This extracted line is unconfirmed. Choose a structured field and value and a need level to confirm it, or remove it.', 'Cette ligne extraite n’est pas confirmée. Choisissez un champ et une valeur structurés et un niveau de besoin pour la confirmer, ou retirez-la.')}
        </p>
      )}
    </li>
  );

  const active = form.requirements.filter((r) => r.value.trim() && needOf(r) !== 'not_specified' && !isRestrictedKind(r.kind));
  const byNeed = (need: NeedLevel) => active.filter((r) => needOf(r) === need);
  const recipient = agency
    ? (client ? (form.confidential ? L(lang, 'Confidential hiring client (name withheld from applicants)', 'Client recruteur confidentiel (nom non communiqué aux candidats)') : client.name) : L(lang, 'No client selected yet', 'Aucun client sélectionné'))
    : state.organisations.find((o) => o.id === orgId)?.name ?? orgId;

  return (
    <div className="space-y-3" data-testid="posting-form">
      <section className={`${card} space-y-2`} data-testid="section-extraction">
        <h2 className="text-base font-semibold">{L(lang, 'Start from a job description (optional)', 'Partir d’une description de poste (facultatif)')}</h2>
        <p className={muted}>{L(lang, 'Synthetic extraction in your browser. No document is sent anywhere. Extracted lines fill the structured groups but stay unconfirmed until you review, amend or remove them.', 'Extraction simulée dans votre navigateur. Aucun document n’est envoyé. Les lignes extraites remplissent les groupes structurés mais restent non confirmées jusqu’à votre vérification, correction ou suppression.')}</p>
        <input type="file" accept=".txt,.md,.docx,.pdf" className="block w-full text-xs" aria-label={L(lang, 'Upload a job description', 'Téléverser une description de poste')} onChange={(e) => e.target.files?.[0] && void file(e.target.files[0])} />
        <textarea name="jd" aria-label={L(lang, 'Job description text', 'Texte de la description')} className={`${input} min-h-[80px] py-2`} value={jd} onChange={(e) => setJd(e.target.value)} />
        <div className="flex flex-wrap gap-2">
          <button type="button" className={secondary} data-testid="jd-sample" onClick={() => setJd(SAMPLE_OPPORTUNITY_JD)}>{L(lang, 'Use a synthetic sample', 'Utiliser un exemple fictif')}</button>
          <button type="button" className={secondary} data-testid="jd-read" disabled={!jd.trim()} onClick={read}>{L(lang, 'Read requirements', 'Lire les exigences')}</button>
        </div>
        {ignored.length > 0 && (
          <div className="rounded border border-[#F5C2C0] bg-[#FEF2F2] p-2 text-xs text-[#B42318]" data-testid="extraction-ignored">
            <p className="font-semibold">{L(lang, 'Restricted personal attributes were ignored and cannot be added or matched:', 'Les attributs personnels restreints ont été ignorés et ne peuvent être ajoutés ni comparés :')}</p>
            <ul className="list-disc pl-4">{ignored.map((x, n) => <li key={n} className="break-words">{x.text}</li>)}</ul>
          </div>
        )}
      </section>

      <section className={`${card} space-y-2`} data-testid="form-section-details">
        <h2 className="text-base font-semibold">{L(lang, '1. Opportunity details', '1. Détails de l’opportunité')}</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label={L(lang, 'Opportunity title', 'Intitulé')}><input name="title" className={input} value={form.title} onChange={(e) => set({ title: e.target.value })} /></Field>
          <Field label={L(lang, 'Type', 'Type')}><select name="type" className={input} value={form.type} onChange={(e) => set({ type: e.target.value as PostingInput['type'] })}>{OPPORTUNITY_TYPES.map(([id]) => <option key={id} value={id}>{pick(lang, OPPORTUNITY_TYPES, id)}</option>)}</select></Field>
          <div className="sm:col-span-2"><Field label={L(lang, 'Description', 'Description')}><textarea name="description" className={`${input} min-h-[72px] py-2`} value={form.description} onChange={(e) => set({ description: e.target.value })} /></Field></div>
          <Field label={L(lang, 'Country', 'Pays')}><select name="country" className={input} value={form.country} onChange={(e) => set({ country: e.target.value as Country | '' })}>{['', 'Burundi', 'Rwanda', 'Uganda', 'Kenya'].map((c) => <option key={c} value={c}>{c || L(lang, 'Select a country', 'Choisir un pays')}</option>)}</select></Field>
          <Field label={L(lang, 'City', 'Ville')}><input name="city" className={input} value={form.city} onChange={(e) => set({ city: e.target.value })} /></Field>
          <Field label={L(lang, 'Arrangement', 'Modalité')}><select name="arrangement" className={input} value={form.arrangement} onChange={(e) => set({ arrangement: e.target.value as PostingInput['arrangement'] })}>{ARRANGEMENTS.map(([id]) => <option key={id} value={id}>{pick(lang, ARRANGEMENTS, id)}</option>)}</select></Field>
          <Field label={L(lang, 'Application closing date', 'Date limite de candidature')}><input type="date" name="closingDate" className={input} value={form.closingDate} onChange={(e) => set({ closingDate: e.target.value })} /></Field>
          <Field label={L(lang, 'Expected start date', 'Date de début prévue')}><input type="date" name="startDate" className={input} value={form.startDate ?? ''} onChange={(e) => set({ startDate: e.target.value })} /></Field>
          <Field label={L(lang, 'Duration, where it applies', 'Durée, le cas échéant')}><input name="duration" className={input} value={form.duration ?? ''} onChange={(e) => set({ duration: e.target.value })} /></Field>
          <Field label={L(lang, 'Remuneration (optional)', 'Rémunération (facultatif)')}><input name="remuneration" className={input} value={form.remuneration ?? ''} onChange={(e) => set({ remuneration: e.target.value })} /></Field>
        </div>
      </section>

      <section className={`${card} space-y-3`} data-testid="form-section-requirements">
        <div>
          <h2 className="text-base font-semibold">{L(lang, '2. Candidate requirements', '2. Exigences du candidat')}</h2>
          <p className={muted}>{L(lang, 'Structured requirements only. Each ordinary requirement is Not specified, Mandatory or Desirable; Not specified never affects matching. Attributes the Work Passport does not store are marked and never treated as met.', 'Exigences structurées uniquement. Chaque exigence ordinaire est Non précisé, Obligatoire ou Souhaitable ; « Non précisé » n’affecte jamais la correspondance. Les attributs absents du Passeport sont signalés et jamais considérés comme remplis.')}</p>
        </div>

        {REQUIREMENT_GROUPS.map((g) => {
          const rows = grouped.get(g.id) ?? [];
          const open = Boolean(openGroups[g.id]);
          if (g.locked) {
            return (
              <section key={g.id} className="rounded border border-dashed border-[#D9E0E3] bg-[#F8F8F8] p-2" data-testid="requirement-group-editor" data-group={g.id} aria-disabled="true">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold">{L(lang, g.en, g.fr)}</h3>
                  <Badge tone="warn">{L(lang, 'Locked', 'Verrouillé')}</Badge>
                </div>
                <p className={muted}>{L(lang, g.noteEn, g.noteFr)}</p>
              </section>
            );
          }
          return (
            <details key={g.id} className="rounded border border-[#D9E0E3] p-2" open={open} onToggle={(e) => { const nextOpen = (e.currentTarget as HTMLDetailsElement).open; setOpenGroups((o) => ({ ...o, [g.id]: nextOpen })); }} data-testid="requirement-group-editor" data-group={g.id}>
              <summary className="cursor-pointer text-sm font-semibold">{L(lang, g.en, g.fr)} ({rows.length})</summary>
              <p className={`${muted} mt-1`}>{L(lang, g.noteEn, g.noteFr)}</p>
              {rows.length === 0 && <p className={`${muted} mt-2`} data-testid="group-empty">{L(lang, 'No requirement in this group yet. Leave empty if not needed.', 'Aucune exigence dans ce groupe pour le moment. Laissez vide si inutile.')}</p>}
              <ul className="mt-2 space-y-2">{rows.map(({ r, i }) => rowUi(r, i, g.id))}</ul>
              <div className="mt-2 flex flex-wrap items-end gap-2">
                <button type="button" className={secondary} data-testid={g.id === 'skills_languages' ? 'add-requirement' : `add-req-${g.id}`} onClick={() => add(g.id)}>{L(lang, 'Add a requirement', 'Ajouter une exigence')}</button>
                {g.id === 'skills_languages' && (
                  <>
                    <select multiple aria-label={L(lang, 'Add several skills', 'Ajouter plusieurs compétences')} name="multiSkills" className={`${input} min-h-[72px] sm:!w-64`} value={multiSkills} onChange={(e) => setMultiSkills(Array.from(e.target.selectedOptions).map((o) => o.value))}>
                      {COMMON_SKILLS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <button type="button" className={secondary} data-testid="add-selected-skills" disabled={!multiSkills.length} onClick={() => {
                      set({ requirements: [...form.requirements, ...multiSkills.map((s) => ({ id: '', kind: 'skill' as const, value: s, need: 'mandatory' as const, mandatory: true, group: 'skills_languages' as const }))] });
                      setMultiSkills([]);
                    }}>{L(lang, 'Add selected (multi-select)', 'Ajouter la sélection (choix multiple)')}</button>
                  </>
                )}
              </div>
              {g.id === 'evidence' && <p className={`${muted} mt-1`}>{L(lang, 'Evidence itself stays private; public matching can only report that it is unavailable due to visibility.', 'Les justificatifs restent privés ; la correspondance publique peut seulement indiquer qu’ils sont indisponibles pour raison de visibilité.')}</p>}
              {g.id === 'availability' && <p className={`${muted} mt-1`}>{L(lang, 'Work Passports do not store an available-from date: that requirement is never treated as met.', 'Les Passeports de travail n’enregistrent pas de date de disponibilité : cette exigence n’est jamais considérée comme remplie.')}</p>}
            </details>
          );
        })}
      </section>

      <section className={`${card} space-y-2`} data-testid="form-section-review">
        <h2 className="text-base font-semibold">{L(lang, '3. Requirements review', '3. Vérification des exigences')}</h2>
        <div className="flex flex-wrap gap-2 text-xs">
          <a href="#form-section-details" className={secondary} data-testid="amend-details">{L(lang, 'Amend details', 'Modifier les détails')}</a>
          <a href="#form-section-requirements" className={secondary} data-testid="amend-requirements">{L(lang, 'Amend requirements', 'Modifier les exigences')}</a>
          <a href="#form-section-distribution" className={secondary} data-testid="amend-distribution">{L(lang, 'Amend distribution', 'Modifier la diffusion')}</a>
        </div>
        <dl className="grid gap-2 text-xs sm:grid-cols-2" data-testid="review-summary">
          <div><dt className="font-semibold">{L(lang, 'Opportunity', 'Opportunité')}</dt><dd>{form.title || '—'} · {pick(lang, OPPORTUNITY_TYPES, form.type)} · {[form.city, form.country].filter(Boolean).join(', ') || L(lang, 'no location set', 'lieu non défini')}</dd></div>
          <div><dt className="font-semibold">{L(lang, 'Distribution and recipient', 'Diffusion et destinataire')}</dt><dd>{form.network ? L(lang, 'On the coVouched network', 'Sur le réseau coVouched') : L(lang, 'Sent only to chosen people', 'Envoyée uniquement aux personnes choisies')} · {agency ? L(lang, `Hiring client: ${recipient}`, `Client recruteur : ${recipient}`) : L(lang, `Published directly by ${recipient}`, `Publiée directement par ${recipient}`)}</dd></div>
          <div><dt className="font-semibold">{L(lang, 'Mandatory', 'Obligatoire')}</dt><dd data-testid="review-mandatory">{byNeed('mandatory').length ? byNeed('mandatory').map((r) => requirementText(lang, r)).join(' · ') : L(lang, 'None', 'Aucune')}</dd></div>
          <div><dt className="font-semibold">{L(lang, 'Desirable', 'Souhaitable')}</dt><dd data-testid="review-desirable">{byNeed('desirable').length ? byNeed('desirable').map((r) => requirementText(lang, r)).join(' · ') : L(lang, 'None', 'Aucune')}</dd></div>
          <div><dt className="font-semibold">{L(lang, 'Verification requirements', 'Exigences de vérification')}</dt><dd data-testid="review-verification">{active.filter((r) => r.kind === 'verification').map((r) => requirementText(lang, r)).join(' · ') || L(lang, 'None', 'Aucune')}</dd></div>
          <div><dt className="font-semibold">{L(lang, 'Supporting evidence requested', 'Justificatifs demandés')}</dt><dd data-testid="review-evidence">{active.filter((r) => r.kind === 'evidence').map((r) => requirementText(lang, r)).join(' · ') || L(lang, 'None', 'Aucun')}</dd></div>
        </dl>
        {form.requirements.some((r) => r.unconfirmed) && <p className="text-xs text-[#8A4B00]" role="status">{L(lang, 'Some extracted suggestions are still unconfirmed. A draft can be saved, but publication needs each one confirmed or removed.', 'Certaines suggestions extraites ne sont pas confirmées. Un brouillon peut être enregistré, mais la publication exige de confirmer ou retirer chacune.')}</p>}
        {form.requirements.some((r) => isRestrictedKind(r.kind)) && (
          <div className="space-y-1 text-xs text-[#B42318]" role="alert">
            <p>{L(lang, 'Restricted personal eligibility rows cannot be saved or matched; remove them.', 'Les lignes d’éligibilité personnelle restreinte ne peuvent être enregistrées ni comparées ; retirez-les.')}</p>
            <ul className="space-y-1">
              {form.requirements.map((r, i) => isRestrictedKind(r.kind) ? (
                <li key={i} className="flex flex-wrap items-center gap-2">
                  <span className="break-words">{pick(lang, REQUIREMENT_KINDS, r.kind)}: {r.value || '—'}</span>
                  <button type="button" className={secondary} data-testid="remove-restricted" onClick={() => set({ requirements: form.requirements.filter((_, n) => n !== i) })}>{L(lang, 'Remove', 'Retirer')}</button>
                </li>
              ) : null)}
            </ul>
          </div>
        )}
      </section>

      <section className={`${card} space-y-2`} data-testid="form-section-distribution">
        <h2 className="text-base font-semibold">{L(lang, '4. Distribution and publication', '4. Diffusion et publication')}</h2>
        {agency ? (
          <>
            <div className="flex flex-wrap items-end gap-2">
              <Field label={L(lang, 'Hiring client', 'Client recruteur')}><select name="client" className={`${input} sm:!w-72`} value={form.clientId ?? ''} onChange={(e) => set({ clientId: e.target.value || undefined, clientAuthorised: false })}><option value="">—</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
              <button type="button" className={secondary} onClick={onAddClient}>{L(lang, 'Add a client', 'Ajouter un client')}</button>
            </div>
            {!publisherCan(state, actor, orgId, 'clients.manage') && <p className={muted}>{L(lang, 'Attaching a client needs the “Manage clients” access.', 'Associer un client exige l’accès « Gérer les clients ».')}</p>}
            <label className="flex items-start gap-2 text-xs"><input type="checkbox" name="confidential" checked={Boolean(form.confidential)} onChange={(e) => set({ confidential: e.target.checked })} />{L(lang, 'Confidential client: applicants see your agency and a non-identifying recipient descriptor only. Sharing a candidate with the client needs the candidate’s specific presentation consent in the assignment; an application never grants it.', 'Client confidentiel : les candidats voient uniquement votre agence et un descripteur de destinataire non identifiant. Partager une candidature avec le client exige l’autorisation spécifique de présentation dans la mission ; une candidature ne la donne jamais.')}</label>
            <label className="flex items-start gap-2 text-xs"><input type="checkbox" name="clientAuthorised" checked={Boolean(form.clientAuthorised)} onChange={(e) => set({ clientAuthorised: e.target.checked })} />{L(lang, 'The client has authorised this opportunity (demonstration only: nothing checks it).', 'Le client a autorisé cette opportunité (démonstration : aucun contrôle).')}</label>
            <p className={muted}>{L(lang, 'Keep the client’s name out of the title, description and requirement text. Structured disclosure controls above are the main safeguard; the name check is proportionate, not a guarantee.', 'Gardez le nom du client hors de l’intitulé, de la description et des exigences. Les contrôles structurés ci-dessus sont la principale protection ; la vérification du nom est proportionnée, pas une garantie.')}</p>
          </>
        ) : (
          <p className={muted}>{L(lang, 'Published for your own organisation. Applicants apply to your organisation directly.', 'Publiée pour votre propre organisation. Les candidats postulent directement auprès de votre organisation.')}</p>
        )}
        <label className="flex items-start gap-2 text-xs"><input type="checkbox" name="network" checked={form.network} onChange={(e) => set({ network: e.target.checked })} />{L(lang, 'Publish to the coVouched network (recommendations and browsing). Unticked: only people you send it to.', 'Publier sur le réseau coVouched (recommandations et consultation). Décoché : seules les personnes à qui vous l’envoyez.')}</label>
        <Field label={L(lang, 'Recruitment assignment (optional)', 'Mission de recrutement (facultatif)')}><select name="assignment" className={input} value={form.assignmentId ?? ''} onChange={(e) => set({ assignmentId: e.target.value || undefined })}><option value="">{L(lang, 'None yet', 'Aucune pour le moment')}</option>{assignments.map((a) => <option key={a.id} value={a.id}>{lang === 'fr' ? findAssignment(state, a.id)?.titleFr : findAssignment(state, a.id)?.titleEn}</option>)}</select></Field>
        <p className={muted} data-testid="recipient-summary">{L(lang, `Applications are received by ${state.organisations.find((o) => o.id === orgId)?.name ?? orgId}. Hiring client shown to applicants: ${recipient}.`, `Les candidatures sont reçues par ${state.organisations.find((o) => o.id === orgId)?.name ?? orgId}. Client recruteur montré aux candidats : ${recipient}.`)}</p>
      </section>

      {alert}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={primary} data-testid="save-posting" onClick={() => save(false)}>{posting?.status === 'published' ? L(lang, 'Save changes', 'Enregistrer les modifications') : L(lang, 'Save draft', 'Enregistrer le brouillon')}</button>
        {(!posting || posting.status === 'draft') && mayPublish && <button type="button" className={primary} data-testid="save-and-publish" onClick={() => save(true)}>{L(lang, 'Save and publish (free)', 'Enregistrer et publier (gratuit)')}</button>}
        <button type="button" className={secondary} onClick={onCancel}>{L(lang, 'Cancel', 'Annuler')}</button>
      </div>
    </div>
  );
};
