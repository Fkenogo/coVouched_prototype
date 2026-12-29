import React, { useState } from 'react';
import {
  TEAM_SAMPLE_TORS,
  EMPLOYER_SAMPLE_JD,
  isEmployer,
  addManualDocumentText,
  attachSourceDocument,
  buyerRequirementsChanged,
  canSeeAssessments,
  createBidderReport,
  draftTeamRequirements,
  exportBidderReport,
  extractTextFromBytes,
  findAssignment,
  findBidderAssignment,
  hasAccount,
  firmCan,
  isRecruitmentAgency,
  firmView,
  getActiveRubric,
  getEvaluationState,
  listReports,
  nomineeStandings,
  prepareSubmission,
  readBidderReport,
  recordResponse,
  removeCandidate,
  sendCandidateRequest,
  setAssignmentStage,
  setPreferenceOrder,
  stripFirmView,
  syncSubmittedStage,
  teamCounts,
  teamMembers,
  teamPlan,
  assignmentOrigins,
  evaluateTeamMember,
  type BidderAssignment,
  type Engagement,
  type RankedCandidate,
  type RequestKind,
  type RolePlan,
} from '../../domain';
import { ReviewerPanel, TeamEvaluationWorkspace } from '../TeamEvaluationWorkspace';
import { BidderWorkspaceView } from '../BidderWorkspaceView';
import { Discovery } from './Discovery';
import { Applicants, Outcome } from '../employer/Employer';
import { ClientReports, DueDiligence, Recommended } from '../recruitment/AgencyStages';
import { Badge, own, Field, audience, L, REQUEST_KINDS, card, download, eligibilityLabel, input, muted, primary, responseLabel, secondary, stageLabel, useRun, type ScreenProps } from './ui';

export const TABS = [
  ['details', 'Details', 'Détails'],
  ['requirements', 'Team requirements', 'Exigences'],
  ['discovery', 'Candidate discovery', 'Découverte'],
  ['shortlist', 'Shortlist', 'Présélection'],
  ['evaluation', 'Evaluation', 'Évaluation'],
  ['team', 'Proposed team', 'Équipe proposée'],
  ['reports', 'Reports and submission', 'Rapports et soumission'],
] as const;
export const AGENCY_TABS = [
  ['details', 'Assignment details', 'Détails'],
  ['requirements', 'Job requirements', 'Exigences du poste'],
  ['discovery', 'Candidate discovery', 'Découverte'],
  ['shortlist', 'Shortlist', 'Présélection'],
  ['evaluation', 'Evaluation', 'Évaluation'],
  ['diligence', 'Due diligence', 'Vérifications préalables'],
  ['recommended', 'Recommended candidates', 'Candidats recommandés'],
  ['reports', 'Reports and client sharing', 'Rapports et partage client'],
] as const;
export const EMPLOYER_TABS = [
  ['details', 'Assignment details', 'Détails'],
  ['requirements', 'Job requirements', 'Exigences du poste'],
  ['applicants', 'Applicants', 'Candidatures'],
  ['discovery', 'Find candidates', 'Rechercher'],
  ['team', 'Shortlist and compare', 'Présélection et comparaison'],
  ['evaluation', 'Assessment', 'Évaluation'],
  ['reports', 'Report', 'Rapport'],
  ['outcome', 'Outcome', 'Résultat'],
] as const;
export type AssignmentTab = (typeof TABS)[number][0] | 'diligence' | 'recommended' | 'applicants' | 'outcome';

export const STAGE_TEXT: Record<BidderAssignment['stage'], [string, string]> = {
  preparing: ['In preparation', 'En préparation'],
  submitted: ['Submitted', 'Soumise'],
  completed: ['Completed', 'Terminée'],
  archived: ['Archived', 'Archivée'],
};

type Props = ScreenProps & { meta: BidderAssignment; tab: AssignmentTab; onTab: (t: AssignmentTab) => void; onBack: () => void; onImport?: () => void };
type RoleProps = Props & { plan: RolePlan[] };

const Details: React.FC<Props> = ({ state, lang, actor, meta, update, notify, orgId, onTab }) => {
  const record = findAssignment(state, meta.id)!;
  const { run, alert } = useRun(lang, update, notify);
  const manage = firmCan(state, actor, orgId, 'assignments.manage');
  const agency = isRecruitmentAgency(state, orgId) || isEmployer(state, orgId);
  const moves: [BidderAssignment['stage'], string, string][] =
    meta.stage === 'preparing'
      ? [...(meta.entry === 'independent' && !isEmployer(state, orgId) ? ([['submitted', 'Mark as submitted', 'Marquer comme soumise']] as [BidderAssignment['stage'], string, string][]) : []), ['completed', 'Mark as completed', 'Marquer comme terminée'], ['archived', 'Archive', 'Archiver']]
      : meta.stage === 'submitted' ? [['completed', 'Mark as completed', 'Marquer comme terminée'], ['archived', 'Archive', 'Archiver']]
      : meta.stage === 'completed' ? [['archived', 'Archive', 'Archiver']] : [];
  return (
    <section className={`${card} space-y-3`}>
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        {([
          [isEmployer(state, orgId) ? L(lang, 'Employer', 'Employeur') : L(lang, 'Client', 'Client'), meta.clientName],
          [isRecruitmentAgency(state, orgId) || isEmployer(state, orgId) ? L(lang, 'Deadline', 'Échéance') : L(lang, 'Submission deadline', 'Date limite'), meta.deadline || L(lang, 'Not set', 'Non fixée')],
          [L(lang, 'Reference', 'Référence'), [record.reference, record.externalReference].filter(Boolean).join(' · ')],
          [L(lang, 'Origin', 'Origine'), meta.entry === 'linked' ? L(lang, 'Linked buyer assignment on coVouched', 'Mission d’acheteur liée sur coVouched') : isEmployer(state, orgId) ? L(lang, 'Your organisation’s own vacancy', 'Poste de votre organisation') : L(lang, 'Independent: the client need not use coVouched', 'Indépendante : le client n’a pas besoin d’utiliser coVouched')],
        ]).map(([k, v]) => (
          <div key={k}><dt className={muted}>{k}</dt><dd className="break-words">{v}</dd></div>
        ))}
      </dl>
      {alert}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={primary} onClick={() => onTab('requirements')}>{agency ? L(lang, 'Continue to job requirements', 'Passer aux exigences') : L(lang, 'Continue to team requirements', 'Passer aux exigences')}</button>
        {manage && moves.map(([stage, en, fr]) => (
          <button key={stage} type="button" className={secondary} onClick={() => run(setAssignmentStage(state, actor, meta.id, stage), L(lang, 'Assignment updated.', 'Mission mise à jour.'))}>{L(lang, en, fr)}</button>
        ))}
      </div>
    </section>
  );
};

/** Source intake for an independent assignment: upload, paste or a synthetic sample, then extraction. */
const TorIntake: React.FC<Props> = ({ state, lang, actor, orgId, meta, update, notify }) => {
  const [text, setText] = useState('');
  const employer = isEmployer(state, orgId);
  const [name, setName] = useState(employer ? 'Job_description.txt' : 'TOR.txt');
  const { run, alert } = useRun(lang, update, notify);
  if (!firmCan(state, actor, orgId, 'tor.manage') || !firmCan(state, actor, orgId, 'rubric.edit')) {
    return <p role="status" className={`${card} ${muted}`}>{employer ? L(lang, 'Extracting job requirements needs both Manage job descriptions and Edit rubrics.', 'Extraire les exigences du poste nécessite Gérer les descriptions de poste et Modifier les grilles.') : L(lang, 'Extracting requirements from a TOR needs both Manage terms of reference and Edit rubrics.', 'Extraire des exigences d’un TDR nécessite Gérer les termes de référence et Modifier les grilles.')}</p>;
  }
  const extract = (attached: ReturnType<typeof addManualDocumentText>) => {
    if (attached.error) return run(attached);
    const docId = findAssignment(attached.nextState, meta.id)!.sourceDocuments!.at(-1)!.id;
    const drafted = draftTeamRequirements(attached.nextState, actor, meta.id, [docId]);
    return run(drafted.error ? drafted : { nextState: drafted.nextState }, L(lang, 'Requirements extracted. Review them before approval.', 'Exigences extraites. Vérifiez-les avant approbation.'));
  };
  const upload = async (file: File) => {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const found = await extractTextFromBytes(file.name, bytes);
    extract(attachSourceDocument(state, actor, meta.id, { name: file.name, category: 'tor', format: found.format, sizeBytes: bytes.byteLength, extractionStatus: found.status, extractionNoteEn: found.noteEn, extractionNoteFr: found.noteFr, extractedText: found.extractedText, sections: found.sections, truncated: found.truncated }));
  };
  return (
    <section className={`${card} space-y-2`} data-testid="tor-intake">
      <h2 className="text-base font-semibold">{employer ? L(lang, 'Job description', 'Description de poste') : L(lang, 'Terms of reference', 'Termes de référence')}</h2>
      <p className={muted}>{isRecruitmentAgency(state, orgId) || employer ? L(lang, 'Upload or paste the job requirements. Nothing absent from the document is invented; you can also add criteria by hand below.', 'Téléversez ou collez les exigences du poste. Rien d’absent du document n’est inventé ; vous pouvez aussi ajouter des critères à la main.') : L(lang, 'Only team requirements are read. Methodology and financial proposals are outside this product. Nothing absent from the document is invented; you can also add roles by hand below.', 'Seules les exigences relatives à l’équipe sont lues. La méthodologie et l’offre financière sont hors périmètre. Rien d’absent du document n’est inventé ; vous pouvez aussi ajouter des rôles à la main ci-dessous.')}</p>
      <Field label={employer ? L(lang, 'Upload a job description (TXT, DOCX, PDF, CSV)', 'Téléverser une description de poste (TXT, DOCX, PDF, CSV)') : L(lang, 'Upload a TOR (TXT, DOCX, PDF, CSV)', 'Téléverser un TDR (TXT, DOCX, PDF, CSV)')}>
        <input type="file" name="tor" accept=".txt,.docx,.pdf,.csv" className="block w-full text-xs" onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])} />
      </Field>
      <div className="flex flex-wrap gap-2">
        {(isEmployer(state, orgId) ? [{ id: 'employer-jd', en: 'Synthetic job description', fr: 'Description de poste fictive', name: 'Job_description_synthetic.txt', text: EMPLOYER_SAMPLE_JD }] : TEAM_SAMPLE_TORS).map((s) => (
          <button key={s.id} type="button" className={secondary} data-testid={`sample-tor-${s.id}`} onClick={() => { setText(s.text); setName(s.name); }}>{L(lang, s.en, s.fr)}</button>
        ))}
      </div>
      <Field label={employer ? L(lang, 'Or paste the job requirements', 'Ou collez les exigences du poste') : L(lang, 'Or paste the team requirements', 'Ou collez les exigences de l’équipe')}>
        <textarea name="torText" className={`${input} min-h-[120px] py-2 font-mono text-xs`} value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      {alert}
      <button type="button" className={primary} disabled={!text.trim()} onClick={() => extract(addManualDocumentText(state, actor, meta.id, { name, category: 'tor', text }))}>
        {employer ? L(lang, 'Extract job requirements', 'Extraire les exigences du poste') : L(lang, 'Extract team requirements', 'Extraire les exigences')}
      </button>
    </section>
  );
};

const Candidate: React.FC<{ lang: Props['lang']; c: RankedCandidate; rank?: number; children?: React.ReactNode }> = ({ lang, c, rank, children }) => {
  const [tone, text] = eligibilityLabel(lang, c.eligibility);
  return (
    <div className="space-y-1 rounded border border-[#D9E0E3] p-3 text-xs" data-testid="ranked" data-person={c.personId}>
      <div className="flex flex-wrap items-center gap-2">
        {rank !== undefined && <Badge tone="good">{L(lang, `Preference ${rank}`, `Préférence ${rank}`)}</Badge>}
        <strong className="text-sm">{c.name}</strong>
        <Badge tone={tone}>{text}</Badge>
        {c.eligibility !== 'not_evaluated' && !c.reviewed && <Badge tone="warn">{L(lang, 'Suggested, not reviewed', 'Suggéré, non revu')}</Badge>}
      </div>
      {c.eligibility !== 'not_evaluated' && (
        <p>
          {L(lang, `Mandatory: ${c.met} of ${c.total} met`, `Obligatoires : ${c.met} sur ${c.total} remplies`)} · {L(lang, 'Score', 'Note')}: {c.score ?? L(lang, 'not recorded', 'non saisie')}
        </p>
      )}
      {c.gaps.length > 0 && <p className="text-[#B42318]">{L(lang, 'Not met', 'Non remplie')}: {c.gaps.join('; ')}</p>}
      {c.missing.length > 0 && <p>{L(lang, 'Evidence missing', 'Preuve manquante')}: {c.missing.join('; ')}</p>}
      {c.unverified.length > 0 && <p className="text-[#93370D]">{L(lang, 'Unverified', 'Non vérifiée')}: {c.unverified.join('; ')}</p>}
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
};

const Shortlist: React.FC<RoleProps> = ({ state, lang, actor, orgId, meta, plan, update, notify, onTab }) => {
  const { run, alert } = useRun(lang, update, notify);
  const open = meta.stage === 'preparing' || meta.stage === 'submitted';
  const evaluate = (memberKey: string, name: string) => {
    const res = evaluateTeamMember(firmView(state, orgId), actor, meta.id, memberKey);
    run(res.error ? { nextState: state, error: res.error } : { nextState: stripFirmView(res.nextState) }, L(lang, `${name} evaluated.`, `${name} évalué.`));
  };
  return (
    <div className="space-y-3">
      {alert}
      {plan.map((r) => (
        <section key={r.role.id} className={`${card} space-y-2`} data-role={r.role.id}>
          <h2 className="text-sm font-semibold">{r.role.titleEn} <Badge>{r.candidates.length} {isEmployer(state, orgId) ? L(lang, 'applicant(s)', 'candidature(s)') : L(lang, 'shortlisted', 'présélectionné(s)')}</Badge></h2>
          {r.candidates.length === 0 && <p className={muted}>{L(lang, 'No candidate shortlisted for this role.', 'Aucun candidat présélectionné pour ce rôle.')}</p>}
          {r.candidates.map((c) => (
            <Candidate key={c.memberKey} lang={lang} c={c}>
              {open && c.eligibility === 'not_evaluated' && firmCan(state, actor, orgId, 'assessment.record') && (
                <button type="button" className={primary} onClick={() => evaluate(c.memberKey, c.name)}>{L(lang, 'Evaluate', 'Évaluer')}</button>
              )}
              {open && firmCan(state, actor, orgId, 'shortlist.manage') && (
                <button type="button" className={secondary} onClick={() => run(removeCandidate(state, actor, meta.id, c.memberKey), L(lang, 'Removed from the shortlist.', 'Retiré de la présélection.'))}>{L(lang, 'Remove', 'Retirer')}</button>
              )}
            </Candidate>
          ))}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={secondary} onClick={() => onTab('discovery')}>{L(lang, 'Back to discovery', 'Retour à la découverte')}</button>
            {r.candidates.length > 0 && <button type="button" className={secondary} onClick={() => onTab('evaluation')}>{L(lang, 'Open evaluation matrix', 'Ouvrir la matrice d’évaluation')}</button>}
          </div>
        </section>
      ))}
    </div>
  );
};

const RequestForm: React.FC<{ lang: Props['lang']; defaultKinds: RequestKind[]; onSend: (kinds: RequestKind[], message: string) => boolean; onCancel: () => void }> = ({ lang, defaultKinds, onSend, onCancel }) => {
  const [kinds, setKinds] = useState<RequestKind[]>(defaultKinds);
  const [text, setText] = useState('');
  return (
    <div className="w-full space-y-2 rounded bg-[#F8F8F8] p-3" data-testid="request-form">
      <fieldset className="flex flex-wrap gap-x-3">
        <legend className={muted}>{L(lang, 'What are you asking?', 'Que demandez-vous ?')}</legend>
        {REQUEST_KINDS.map(([k, en, fr]) => (
          <label key={k} className="flex min-h-[32px] items-center gap-1.5"><input type="checkbox" checked={kinds.includes(k)} onChange={(e) => setKinds(e.target.checked ? [...kinds, k] : kinds.filter((x) => x !== k))} /> {L(lang, en, fr)}</label>
        ))}
      </fieldset>
      <Field label={L(lang, 'Message to the candidate', 'Message au candidat')}>
        <textarea name="requestMessage" className={`${input} min-h-[72px]`} value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      <div className="flex gap-2">
        <button type="button" className={primary} onClick={() => onSend(kinds, text) && onCancel()}>{L(lang, 'Send request', 'Envoyer la demande')}</button>
        <button type="button" className={secondary} onClick={onCancel}>{L(lang, 'Cancel', 'Annuler')}</button>
      </div>
    </div>
  );
};

/** One approach to a candidate, with the reply and its history. Used by the team view and by Enquiries. */
export const EngagementPanel: React.FC<ScreenProps & { engagement: Engagement; eligible: boolean }> = ({ state, lang, actor, orgId, update, notify, engagement, eligible }) => {
  const { run, alert } = useRun(lang, update, notify);
  const [note, setNote] = useState('');
  const [tone, text] = responseLabel(lang, engagement.status);
  const reply = (status: Engagement['status']) => run(recordResponse(state, actor, engagement.id, status, note), L(lang, 'Response recorded.', 'Réponse consignée.')) && setNote('');
  const canRecord = firmCan(state, actor, orgId, 'clarification.request');
  const stage = findBidderAssignment(state, actor, engagement.assignmentId)?.stage;
  const open = stage === 'preparing' || stage === 'submitted';
  const lastRecorded = engagement.history.at(-1);
  const firmRecorded = lastRecorded?.status === engagement.status && ['declined', 'unavailable'].includes(engagement.status);
  const agencyWords = isRecruitmentAgency(state, orgId) || isEmployer(state, orgId);
  const provenance = firmRecorded
    ? L(lang, 'External reply recorded by your firm.', 'Réponse externe consignée par votre cabinet.')
    : engagement.status === 'interested' && engagement.enquiryId
      ? L(lang, 'Accepted by the account holder in Requests.', 'Accepté par le titulaire du compte dans Demandes.')
      : engagement.enquiryId
        ? L(lang, 'Request sent to the account holder.', 'Demande envoyée au titulaire du compte.')
        : hasAccount(state, engagement.personId)
          ? L(lang, 'A new request is needed.', 'Une nouvelle demande est nécessaire.')
          : L(lang, 'Simulated communication recorded by your firm.', 'Communication simulée consignée par votre cabinet.');
  return (
    <div className="w-full space-y-2" data-testid="engagement" data-person={engagement.personId}>
      <p><Badge tone={tone}>{text}</Badge> <span className={muted}>{own(audience(state, orgId), provenance)}</span></p>
      <details>
        <summary className="cursor-pointer text-xs text-[#176480]">{L(lang, 'History', 'Historique')} ({engagement.history.length})</summary>
        <ul className={muted}>
          {engagement.history.map((h, i) => <li key={i} className="break-words">{h.at} · {responseLabel(lang, h.status)[1]}{h.note && ` · ${h.note}`} · {L(lang, 'recorded by', 'consigné par')} {state.people[h.byPersonId]?.fullName ?? '—'}</li>)}
        </ul>
      </details>
      {open && engagement.status !== 'confirmed' && (
        <div className="flex flex-wrap items-end gap-2">
          {engagement.status === 'interested' && firmCan(state, actor, orgId, 'shortlist.manage') && (
            <button type="button" className={primary} disabled={!eligible} onClick={() => reply('confirmed')}>{agencyWords ? L(lang, 'Confirm interest', 'Confirmer l’intérêt') : L(lang, 'Confirm as team member', 'Confirmer comme membre')}</button>
          )}
          {canRecord && !['declined', 'unavailable'].includes(engagement.status) && (
            <>
              <input className={`${input} sm:!w-52`} aria-label={L(lang, 'Note on the reply', 'Note sur la réponse')} placeholder={L(lang, 'Note on the reply', 'Note sur la réponse')} value={note} onChange={(e) => setNote(e.target.value)} />
              {engagement.status === 'awaiting' && !engagement.enquiryId && !hasAccount(state, engagement.personId) && <button type="button" className={secondary} onClick={() => reply('interested')}>{L(lang, 'Simulate: interested', 'Simuler : intéressé')}</button>}
              <button type="button" className={secondary} onClick={() => reply('declined')}>{L(lang, 'Simulate: declined', 'Simuler : refus')}</button>
              <button type="button" className={secondary} onClick={() => reply('unavailable')}>{L(lang, 'Simulate: unavailable', 'Simuler : indisponible')}</button>
            </>
          )}
        </div>
      )}
      {alert}
    </div>
  );
};

const Team: React.FC<RoleProps> = (props) => {
  const { state, lang, actor, orgId, meta, plan, update, notify, onTab } = props;
  const [asking, setAsking] = useState('');
  const [adjust, setAdjust] = useState('');
  const [reason, setReason] = useState('');
  const { run, alert } = useRun(lang, update, notify);
  const open = meta.stage === 'preparing' || meta.stage === 'submitted';
  const counts = teamCounts(plan);
  return (
    <div className="space-y-3" data-testid="proposed-team">
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {([
          ['ready', isEmployer(state, orgId) ? L(lang, 'Positions filled', 'Postes pourvus') : L(lang, 'Roles ready', 'Rôles prêts'), `${counts.ready} / ${counts.roles}`],
          ['confirmed', isEmployer(state, orgId) ? L(lang, 'Confirmed interest', 'Intérêts confirmés') : L(lang, 'Confirmed members', 'Membres confirmés'), counts.confirmed],
          ['vacant', isEmployer(state, orgId) ? L(lang, 'Positions without applicants', 'Postes sans candidature') : L(lang, 'Vacant roles', 'Rôles vacants'), counts.vacant],
          ['awaiting', L(lang, 'Replies awaited', 'Réponses attendues'), counts.awaiting],
        ] as const).map(([id, k, v]) => (
          <div key={id} className={card} data-testid={`count-${id}`}><dt className={muted}>{k}</dt><dd className="text-xl font-semibold tabular-nums">{v}</dd></div>
        ))}
      </dl>
      {alert}
      {plan.map((r) => {
        const [tone, text] = stageLabel(lang, r.stage);
        const others = r.candidates.filter((c) => !r.preferred.some((p) => p.personId === c.personId));
        const row = (c: RankedCandidate, rank?: number) => {
          const engagement = r.engagements.find((e) => e.personId === c.personId);
          const suitable = c.eligibility === 'eligible' || c.eligibility === 'provisional';
          const key = `${r.role.id}|${c.personId}`;
          return (
            <Candidate key={c.memberKey} lang={lang} c={c} rank={rank}>
              {engagement ? <EngagementPanel {...props} engagement={engagement} eligible={suitable && !r.confirmed} /> : <Badge>{responseLabel(lang, 'not_contacted')[1]}</Badge>}
              {r.next?.personId === c.personId && <Badge tone="warn">{L(lang, 'Next to approach', 'Prochaine personne à contacter')}</Badge>}
              {open && suitable && firmCan(state, actor, orgId, 'clarification.request') && !['declined', 'unavailable'].includes(engagement?.status ?? '') && asking !== key && (
                <button type="button" className={secondary} onClick={() => setAsking(key)}>{engagement ? L(lang, 'Ask again or for more', 'Relancer ou demander plus') : L(lang, 'Approach', 'Contacter')}</button>
              )}
              {asking === key && (
                <RequestForm lang={lang} defaultKinds={c.missing.length || c.unverified.length ? ['participation', 'evidence'] : ['participation', 'availability']}
                  onSend={(kinds, message) => run(sendCandidateRequest(state, actor, meta.id, r.role.id, c.personId, { kinds, message }), L(lang, 'Request sent.', 'Demande envoyée.'))}
                  onCancel={() => setAsking('')} />
              )}
            </Candidate>
          );
        };
        return (
          <section key={r.role.id} className={`${card} space-y-2`} data-testid="team-role" data-role={r.role.id}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">{r.role.titleEn}</h2>
              <Badge tone={tone}>{text}</Badge>
            </div>
            <p className="text-xs" data-testid="role-selected">
              {r.confirmed ? L(lang, `Selected: ${r.confirmed.name}`, `Retenu : ${r.confirmed.name}`) : isEmployer(state, orgId) ? L(lang, 'No applicant has confirmed interest.', 'Aucune candidature n’a confirmé son intérêt.') : L(lang, 'No confirmed team member.', 'Aucun membre confirmé.')}
              {r.actions.length > 0 && ` · ${L(lang, 'Outstanding', 'À faire')}: ${r.actions.map((a) => ({
                discover: L(lang, 'find candidates', 'trouver des candidats'),
                evaluate: L(lang, 'evaluate the shortlist', 'évaluer la présélection'),
                approach: L(lang, `approach ${r.next?.name}`, `contacter ${r.next?.name}`),
                await: L(lang, 'await the reply', 'attendre la réponse'),
                confirm: L(lang, 'confirm the interested candidate', 'confirmer le candidat intéressé'),
                resolve_gaps: L(lang, 'review requirements and resolve evidence gaps', 'examiner les exigences et résoudre les lacunes dans les preuves'),
                ineligible_confirmed: L(lang, 'review the confirmed member’s eligibility', 'revoir l’admissibilité du membre confirmé'),
              })[a]).join('; ')}`}
            </p>
            {r.adjusted && <p className={muted}>{L(lang, 'Order adjusted by a reviewer', 'Ordre modifié par un évaluateur')}: {r.adjusted.reason}</p>}
            {r.preferred.map((c, i) => row(c, i + 1))}
            {r.preferred.length > 0 && r.preferred.length < 3 && <p className={muted}>{L(lang, `Only ${r.preferred.length} suitable candidate(s): no further preference is made up.`, `Seulement ${r.preferred.length} candidat(s) adapté(s) : aucune autre préférence n’est créée.`)}</p>}
            {others.map((c) => row(c))}
            <div className="flex flex-wrap gap-2">
              {open && r.preferred.length > 1 && firmCan(state, actor, orgId, 'shortlist.manage') && (
                <button type="button" className={secondary} aria-expanded={adjust === r.role.id} onClick={() => { setAdjust(adjust === r.role.id ? '' : r.role.id); setReason(''); }}>{L(lang, 'Adjust preference order', 'Modifier l’ordre de préférence')}</button>
              )}
              {r.actions.includes('discover') && <button type="button" className={secondary} onClick={() => onTab('discovery')}>{L(lang, 'Find candidates', 'Trouver des candidats')}</button>}
            </div>
            {adjust === r.role.id && (
              <div className="space-y-2 rounded bg-[#F8F8F8] p-3">
                <Field label={L(lang, 'Reason (required)', 'Motif (obligatoire)')}><input name="preferenceReason" className={input} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
                <div className="flex flex-wrap gap-2">
                  {r.preferred.slice(1).map((c) => (
                    <button key={c.personId} type="button" className={secondary} onClick={() => run(setPreferenceOrder(state, actor, meta.id, r.role.id, [c.personId, ...r.preferred.filter((p) => p.personId !== c.personId).map((p) => p.personId)], reason), L(lang, 'Preference order updated.', 'Ordre de préférence mis à jour.')) && setAdjust('')}>
                      {L(lang, `Make ${c.name} first`, `Placer ${c.name} en premier`)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
};

/** Says what preparing the submission did, and nothing it did not do. */
const preparedMessage = (lang: Props['lang'], { added, removed, updated }: { added: number; removed: number; updated: number }) => {
  if (!added && !removed && !updated) return L(lang, 'The submission draft already matches the confirmed team. Nothing changed.', 'Le brouillon correspond déjà à l’équipe confirmée. Aucun changement.');
  return [
    added ? L(lang, `${added} confirmed team member(s) added to the submission draft.`, `${added} membre(s) confirmé(s) ajouté(s) au brouillon de soumission.`) : '',
    removed ? L(lang, `${removed} earlier nominee(s) removed from the draft.`, `${removed} candidat(s) précédent(s) retiré(s) du brouillon.`) : '',
    updated ? L(lang, `${updated} team member(s) updated in the draft.`, `${updated} membre(s) mis à jour dans le brouillon.`) : '',
  ].filter(Boolean).join(' ');
};

const Reports: React.FC<RoleProps> = ({ state, lang, actor, orgId, meta, update, notify }) => {
  const [openId, setOpenId] = useState('');
  const { run, alert } = useRun(lang, update, notify);
  const reports = listReports(state, actor, orgId, meta.id);
  const read = openId ? readBidderReport(state, actor, openId) : null;
  const kindText = (k: 'internal' | 'team') => (k === 'team' ? L(lang, 'Selected team summary', 'Synthèse de l’équipe retenue') : L(lang, 'Internal assessment (private)', 'Évaluation interne (privée)'));
  const exercise = meta.exerciseId ? getEvaluationState(state).bidExercises.find((e) => e.id === meta.exerciseId) : undefined;
  return (
    <div className="space-y-3">
      <section className={`${card} space-y-2`} data-testid="reports">
        <h2 className="text-base font-semibold">{L(lang, 'Reports', 'Rapports')}</h2>
        {/* Creating and reading are separate permissions, so each shows on its own. */}
        {meta.stage !== 'completed' && meta.stage !== 'archived' && firmCan(state, actor, orgId, 'report.create') && (
          <div className="flex flex-wrap gap-2">
            {(isRecruitmentAgency(state, orgId) || isEmployer(state, orgId) ? (['internal'] as const) : (['internal', 'team'] as const)).map((k) => (
              <button key={k} type="button" className={secondary} data-testid={`make-report-${k}`} onClick={() => run(createBidderReport(state, actor, meta.id, k), L(lang, 'Report prepared.', 'Rapport préparé.'))}>
                {L(lang, 'Prepare', 'Préparer')}: {kindText(k)}
              </button>
            ))}
          </div>
        )}
        {alert}
        {!firmCan(state, actor, orgId, 'reports.view') ? (
          <p role="status" className={muted}>{L(lang, 'Your access does not include reading reports.', 'Vos accès ne comprennent pas la consultation des rapports.')}</p>
        ) : (
          <>
            <p className={muted}>{L(lang, 'A report is kept as written. Nothing is sent to anyone: export it yourself if you are authorised.', 'Un rapport est conservé tel qu’il a été rédigé. Rien n’est envoyé : exportez-le vous-même si vous y êtes autorisé.')}</p>
            {reports.length === 0 && <p className={muted}>{L(lang, 'No report yet.', 'Aucun rapport pour le moment.')}</p>}
            <ul className="divide-y divide-[#D9E0E3] text-xs">
              {reports.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span>{kindText(r.kind)} v{r.version} · {r.createdAt} · {state.people[r.createdByPersonId]?.fullName}</span>
                  <span className="flex gap-2">
                    <button type="button" className={secondary} onClick={() => setOpenId(openId === r.id ? '' : r.id)}>{L(lang, 'Open', 'Ouvrir')}</button>
                    {firmCan(state, actor, orgId, 'report.export') && (
                      <button type="button" className={secondary} onClick={() => { const out = exportBidderReport(state, actor, r.id); if ('content' in out) download(out.filename, out.content); else run({ nextState: state, error: out.error }, ''); }}>{L(lang, 'Export', 'Exporter')}</button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            {read && (
              <>
                {read.restricted && <p role="status" data-testid="report-restricted" className="rounded border border-[#FEDF89] bg-[#FFFAEB] p-3 text-xs text-[#93370D]">{L(lang, 'Some evidence behind this report may no longer be read. Outcomes are shown; evidence detail is withheld. The stored report is unchanged.', 'Certaines preuves de ce rapport ne sont plus consultables. Les résultats sont affichés ; le détail des preuves est masqué. Le rapport conservé est inchangé.')}</p>}
                <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap break-words rounded bg-[#F8F8F8] p-3 text-[11px]" data-testid="report-content">{read.content}</pre>
              </>
            )}
          </>
        )}
      </section>

      {meta.entry === 'linked' && (
        <section className={`${card} space-y-2`} data-testid="linked-submission">
          <h2 className="text-base font-semibold">{L(lang, 'Submission to the buyer', 'Soumission à l’acheteur')}</h2>
          <p className={muted}>{L(lang, 'Only the confirmed team goes into the authorised snapshot. Rankings, alternatives, private notes and unshared drafts stay with your firm. Anyone whose evidence the buyer is not authorised to read is named without a Work Passport.', 'Seule l’équipe confirmée entre dans l’instantané autorisé. Classements, alternatives, notes privées et brouillons non partagés restent dans votre cabinet. Toute personne dont l’acheteur n’est pas autorisé à lire les preuves est nommée sans Passeport.')}</p>
          {meta.stage !== 'completed' && meta.stage !== 'archived' && exercise?.status !== 'submitted' && firmCan(state, actor, orgId, 'bid.prepare') && (
            <button type="button" className={primary} data-testid="prepare-submission" onClick={() => { const res = prepareSubmission(state, actor, meta.id); run(res, res.error ? undefined : preparedMessage(lang, res.data as { added: number; removed: number; updated: number })); }}>
              {L(lang, 'Bring the confirmed team into the submission', 'Reprendre l’équipe confirmée dans la soumission')}
            </button>
          )}
          <fieldset disabled={meta.stage === 'completed' || meta.stage === 'archived'} className="min-w-0">
            <BidderWorkspaceView state={state} lang={lang} exerciseId={meta.exerciseId} teamPreparation={{ standings: nomineeStandings(state, actor, meta.id) }} onUpdateState={(s) => update(syncSubmittedStage(s))} onNotify={notify} />
          </fieldset>
        </section>
      )}
    </div>
  );
};

export const AssignmentView: React.FC<Props> = (props) => {
  const { state, lang, actor, orgId, meta, tab, onTab, onBack, update, notify } = props;
  const record = findAssignment(state, meta.id)!;
  const rubric = getActiveRubric(record);
  const approved = rubric?.status === 'approved';
  const plan = teamPlan(state, actor, meta.id);
  const agency = isRecruitmentAgency(state, orgId);
  const employer = isEmployer(state, orgId);
  const tabs = employer ? EMPLOYER_TABS : agency ? AGENCY_TABS : TABS;
  const closed = meta.stage === 'completed' || meta.stage === 'archived';
  const view = firmView(state, orgId);
  const shared = (step: 'requirements' | 'matrix') => (
    <TeamEvaluationWorkspace
      state={view} lang={lang} actor={actor} orgId={orgId} workspaceType={agency ? 'recruitment' : 'organisation'}
      onUpdateState={(s) => update(stripFirmView(s))} onNotify={notify}
      embedded={{ assignmentId: meta.id, step, readOnly: closed, onStep: (s) => onTab(s === 'team' ? 'discovery' : s === 'matrix' ? 'evaluation' : s === 'report' ? 'reports' : 'requirements') }}
    />
  );
  const needs = <p className={`${card} ${muted}`}>{agency ? L(lang, 'Approve the job requirements first.', 'Approuvez d’abord les exigences du poste.') : L(lang, 'Approve the team requirements first.', 'Approuvez d’abord les exigences de l’équipe.')}{' '}<button type="button" className={secondary} onClick={() => onTab('requirements')}>{L(lang, 'Go to requirements', 'Aller aux exigences')}</button></p>;
  return (
    <div className="space-y-3" data-testid="assignment-view">
      <button type="button" className={secondary} onClick={onBack}>← {employer ? L(lang, 'Recruitment', 'Recrutement') : agency ? L(lang, 'Recruitment assignments', 'Missions de recrutement') : L(lang, 'Assignments & bids', 'Missions et offres')}</button>
      <header className="border-b border-[#D9E0E3] pb-2">
        <h1 className="break-words text-xl font-semibold">{lang === 'fr' ? record.titleFr : record.titleEn}</h1>
        <p className={muted}>{meta.clientName} · {L(lang, ...STAGE_TEXT[meta.stage])} · {L(lang, 'synthetic data only', 'données synthétiques uniquement')}</p>
      </header>
      <nav className="flex gap-1.5 overflow-x-auto pb-1" aria-label={L(lang, 'Assignment stages', 'Étapes de la mission')}>
        {tabs.map(([id, en, fr], i) => (
          <button key={id} type="button" data-testid={`tab-${id}`} aria-current={tab === id ? 'step' : undefined} className={`${tab === id ? primary : secondary} whitespace-nowrap`} onClick={() => onTab(id)}>
            {i + 1}. {L(lang, en, fr)}
          </button>
        ))}
      </nav>
      {closed && <p role="status" className={`${card} ${muted}`} data-testid="closed-note">{L(lang, 'This assignment is closed. Its evaluations, decisions and reports are kept and can be read.', 'Cette mission est close. Ses évaluations, décisions et rapports sont conservés et consultables.')}</p>}
      {buyerRequirementsChanged(state, meta) && <p role="status" className="rounded border border-[#FEDF89] bg-[#FFFAEB] p-3 text-xs text-[#93370D]">{L(lang, 'The buyer has approved a newer version of the requirements than the one used here.', 'L’acheteur a approuvé une version des exigences plus récente que celle utilisée ici.')}</p>}

      {['applicants', 'shortlist', 'evaluation', 'team', 'diligence', 'recommended'].includes(tab) && !canSeeAssessments(state, actor, orgId) && (
        <p role="status" data-testid="assessments-not-permitted" className={`${card} ${muted}`}>{own(audience(state, orgId), L(lang, 'Your access does not include the firm’s assessments.', 'Vos accès ne comprennent pas les évaluations du cabinet.'))}</p>
      )}
      {tab === 'applicants' && canSeeAssessments(state, actor, orgId) && assignmentOrigins(state, actor, meta.id).length > 0 && (
        <section className={`${card} space-y-1`} data-testid="application-origins">
          <h2 className="text-sm font-semibold">{L(lang, 'Came from opportunity applications', 'Issues de candidatures à des opportunités')}</h2>
          <ul className="text-xs">{assignmentOrigins(state, actor, meta.id).map((o) => <li key={o.applicationId} className="break-words">{state.people[o.personId]?.fullName} · {o.title} · {L(lang, `consented ${o.consentAt}`, `consentement du ${o.consentAt}`)}{o.withdrawn && ` · ${L(lang, 'withdrawn', 'retirée')}`}</li>)}</ul>
        </section>
      )}
      {tab === 'applicants' && canSeeAssessments(state, actor, orgId) && (approved ? (
        <>
          <Applicants {...props} onImport={() => props.onImport?.()} onFind={() => onTab('discovery')} />
          <Shortlist {...props} plan={plan} />
        </>
      ) : needs)}
      {tab === 'outcome' && <Outcome {...props} />}
      {tab === 'details' && <Details {...props} />}
      {tab === 'requirements' && (
        <>
          {meta.entry === 'independent' && !closed && !approved && <TorIntake {...props} />}
          {shared('requirements')}
        </>
      )}
      {tab === 'discovery' && (closed ? <p className={`${card} ${muted}`}>{L(lang, 'Discovery is closed for this assignment.', 'La découverte est close pour cette mission.')}</p> : approved ? <Discovery {...props} assignmentId={meta.id} /> : needs)}
      {tab === 'shortlist' && canSeeAssessments(state, actor, orgId) && (approved ? <Shortlist {...props} plan={plan} /> : needs)}
      {tab === 'evaluation' && canSeeAssessments(state, actor, orgId) && (approved ? (
        teamMembers(view, findAssignment(view, meta.id)!).length ? shared('matrix') : <p className={`${card} ${muted}`}>{L(lang, 'Shortlist people to evaluate them.', 'Présélectionnez des personnes pour les évaluer.')}</p>
      ) : needs)}
      {tab === 'team' && canSeeAssessments(state, actor, orgId) && (approved ? <Team {...props} plan={plan} /> : needs)}
      {tab === 'diligence' && canSeeAssessments(state, actor, orgId) && (approved ? <DueDiligence {...props} plan={plan} /> : needs)}
      {tab === 'recommended' && canSeeAssessments(state, actor, orgId) && (approved ? <Recommended {...props} plan={plan} /> : needs)}
      {tab === 'reports' && agency && <ClientReports {...props} plan={plan} />}
      {tab === 'reports' && <Reports {...props} plan={plan} />}
      {tab === 'reports' && agency && firmCan(state, actor, orgId, 'panel.manage') && <ReviewerPanel state={state} lang={lang} actor={actor} assignmentId={meta.id} closed={closed} onUpdateState={update} onNotify={notify} />}
    </div>
  );
};

