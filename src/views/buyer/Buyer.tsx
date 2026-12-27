/** The procuring institution's own pages. Extraction, evaluation and reporting stay the shared screens. */
import React, { useState } from 'react';
import { ClipboardList, FileText, Scale, Search } from 'lucide-react';
import {
  addExternalSubmission,
  buyerAssignments,
  buyerEnquiries,
  buyerSummary,
  compareSubmissions,
  extractTextFromBytes,
  findAssignment,
  getActiveRubric,
  hasInstitutionalPermission,
  parseCv,
  recordExternalResponse,
  requestClarification,
  closeClarification,
  setReceivingSubmissions,
  competitorFieldBlock,
  submissionWindow,
  openingBlock,
  setSubmissionTerms,
  termsFixed,
  submittedRecords,
  submittedTeams,
  SAMPLE_BID_CVS,
  type AssignmentRecord,
  type BuyerEnquiry,
  type DemoState,
  type ExternalMember,
  type InstitutionalPermission,
  type Language,
  type SubmittedRecord,
} from '../../domain';
import { Badge, Field, Heading, L, card, input, muted, primary, secondary, useRun, windowLabel, type ScreenProps, type Tone } from '../bidder/ui';
import { ToolCards, type ToolCard } from '../bidder/ToolCards';

export type BuyerPage = 'assignment' | 'register' | 'enquiries';
/** Where an action leads: one step of one evaluation in the shared journey. */
export interface BuyerTarget {
  assignmentId?: string;
  step: 'create' | 'requirements' | 'team' | 'evidence' | 'panel' | 'matrix' | 'compare' | 'report';
}

const title = (lang: Language, a: AssignmentRecord) => (lang === 'fr' ? a.titleFr : a.titleEn);
const label = (lang: Language, a: AssignmentRecord) => `${a.reference} · ${title(lang, a)}`;

export const kindLabel = (lang: Language, kind: SubmittedRecord['kind']): [Tone, string] =>
  ({
    cv: ['warn', L(lang, 'Extracted CV record', 'Dossier extrait d’un CV')],
    passport: ['good', L(lang, 'Work Passport', 'Passeport de travail')],
    named: ['plain', L(lang, 'Named only', 'Nom seul')],
  })[kind] as [Tone, string];

const standingLabel = (lang: Language, r: SubmittedRecord): [Tone, string] =>
  ({
    verified: ['good', L(lang, `${r.verified} of ${r.items} item(s) independently confirmed`, `${r.verified} élément(s) sur ${r.items} confirmé(s)`)],
    declared: ['warn', L(lang, `${r.items} item(s), none independently confirmed`, `${r.items} élément(s), aucun confirmé`)],
    none: ['plain', L(lang, 'No evidence', 'Aucune preuve')],
    closed: ['bad', L(lang, 'Access closed', 'Accès fermé')],
  })[r.standing] as [Tone, string];

/** The origin suffix on an external firm's name is stored in both languages. */
const firm = (lang: Language, name: string) => (lang === 'fr' ? name.replace(/ \(external\)$/, ' (externe)') : name);
const channelLabel = (lang: Language, external: boolean) => (external ? L(lang, 'Received outside coVouched', 'Reçue hors de coVouched') : L(lang, 'Submitted through coVouched', 'Soumise via coVouched'));

type Nav = { onOpen: (t: BuyerTarget) => void; onPage: (p: BuyerPage) => void };

export const BuyerOverview: React.FC<ScreenProps & Nav> = ({ state, lang, actor, orgId, onOpen, onPage }) => {
  const can = (...p: InstitutionalPermission[]) => p.every((id) => hasInstitutionalPermission(state, actor, orgId, id));
  const s = buyerSummary(state, actor, orgId);
  const approved = (a: AssignmentRecord) => getActiveRubric(a)?.status === 'approved';
  const mayCreate = can('assignments.manage');
  const figures: [string, string, number, BuyerPage][] = [
    ['active', L(lang, 'Active evaluations', 'Évaluations en cours'), s.active.length, 'assignment'],
    ['submissions', L(lang, 'Submissions received', 'Offres reçues'), s.submissions, 'register'],
    ['pending', L(lang, 'Pending assessments', 'Évaluations à faire'), s.pending.length, 'register'],
    ['completed', L(lang, 'Completed evaluations', 'Évaluations terminées'), s.completed.length, 'assignment'],
    ['attention', L(lang, 'Items awaiting attention', 'Éléments à traiter'), s.pending.length + s.awaiting.length + s.responded.length, 'enquiries'],
  ];

  const open = (list: AssignmentRecord[], step: BuyerTarget['step'], empty: string) =>
    list.length ? (
      <ul className="space-y-1">
        {list.map((a) => (
          <li key={a.id}><button type="button" className={`${secondary} text-left`} data-testid={`tool-open-${a.id}`} onClick={() => onOpen({ assignmentId: a.id, step })}>{label(lang, a)}</button></li>
        ))}
      </ul>
    ) : (
      <p role="status">{empty}</p>
    );

  const unset = s.active.filter((a) => !approved(a));
  const receiving = s.active.filter((a) => approved(a) && !a.shortlist?.some((e) => e.status !== 'withdrawn') && a.status !== 'approval');
  const withRecords = s.assignments.filter((a) => s.records.some((r) => r.assignment.id === a.id));
  const tools: ToolCard[] = [
    {
      id: 'requirements', icon: ClipboardList, allowed: can('tor.manage', 'rubric.edit'),
      title: ['Extract team requirements', 'Extraire les exigences d’équipe'],
      text: ['Read a TOR and identify the positions, qualifications and experience asked of bidding firms.', 'Lisez un TDR et identifiez les postes, diplômes et expériences demandés aux soumissionnaires.'],
      action: ['Start from a TOR', 'Partir d’un TDR'],
      steps: [['Upload or paste the TOR', 'Téléverser ou coller le TDR'], ['Review positions and criteria', 'Vérifier les postes et critères'], ['Approve to lock the requirements', 'Approuver pour verrouiller']],
      panel: () => (
        <>
          {unset.length > 0 && open(unset, 'requirements', '')}
          {mayCreate
            ? <button type="button" className={primary} data-testid="tool-start" onClick={() => onOpen({ step: 'create' })}>{L(lang, 'Create a new evaluation', 'Créer une évaluation')}</button>
            : unset.length === 0 && <p role="status">{L(lang, 'Creating an evaluation needs Create and manage evaluations.', 'Créer une évaluation exige Créer et gérer les évaluations.')}</p>}
        </>
      ),
    },
    {
      id: 'passports', icon: FileText, allowed: can('assignments.manage'),
      title: ['Extract Work Passports', 'Extraire des Passeports'],
      text: ['Turn the CVs of a submission received outside coVouched into private, structured records.', 'Transformez les CV d’une offre reçue hors de coVouched en dossiers privés et structurés.'],
      action: ['Add a received submission', 'Ajouter une offre reçue'],
      steps: [['Choose the evaluation', 'Choisir l’évaluation'], ['Upload each proposed expert’s CV', 'Téléverser le CV de chaque expert'], ['Review and record the submission', 'Vérifier et enregistrer l’offre']],
      panel: () => open(receiving, 'team', L(lang, 'No evaluation with approved requirements is open to submissions.', 'Aucune évaluation aux exigences approuvées n’est ouverte aux offres.')),
    },
    {
      id: 'evidence', icon: Search, allowed: true,
      title: ['Review candidate evidence', 'Examiner les preuves'],
      text: ['See what each proposed expert’s record shows and how far it is confirmed.', 'Voyez ce que montre le dossier de chaque expert proposé et ce qui est confirmé.'],
      action: ['Open evidence', 'Ouvrir les preuves'],
      steps: [['Choose the evaluation', 'Choisir l’évaluation'], ['Filter by firm, position or evidence', 'Filtrer par cabinet, poste ou preuve'], ['Ask for what is missing', 'Demander ce qui manque']],
      panel: () => open(withRecords, 'evidence', L(lang, 'No candidate has been proposed yet.', 'Aucun candidat n’a encore été proposé.')),
    },
    {
      id: 'experts', icon: Scale, allowed: can('assessment.record') || can('reports.view'),
      title: ['Evaluate proposed experts', 'Évaluer les experts proposés'],
      text: ['Assess each proposed expert against the locked requirements.', 'Évaluez chaque expert proposé au regard des exigences verrouillées.'],
      action: ['Open assessment', 'Ouvrir l’évaluation'],
      steps: [['Choose the evaluation', 'Choisir l’évaluation'], ['Assess each expert and record reasons', 'Évaluer et motiver'], ['Compare submissions and report', 'Comparer et rédiger']],
      panel: () => open(withRecords.filter(approved), 'matrix', L(lang, 'No proposed expert is ready to assess.', 'Aucun expert à évaluer pour le moment.')),
    },
  ];

  const attention = [
    ...s.responded.map((e) => ({ key: e.id, text: L(lang, `Response to review: ${e.about}`, `Réponse à examiner : ${firm(lang, e.about)}`), go: () => onPage('enquiries') })),
    ...s.awaiting.map((e) => ({ key: e.id, text: L(lang, `Awaiting an answer: ${e.about}`, `Réponse attendue : ${firm(lang, e.about)}`), go: () => onPage('enquiries') })),
    ...[...new Set(s.pending.map((r) => r.assignment))].map((a) => ({
      key: a.id,
      text: `${a.reference}: ${s.pending.filter((r) => r.assignment.id === a.id).length} ${L(lang, 'assessment(s) pending', 'évaluation(s) à faire')}`,
      go: () => onOpen({ assignmentId: a.id, step: 'matrix' }),
    })),
  ];
  const recent = [...s.assignments].reverse().slice(0, 5);

  return (
    <div className="space-y-4" data-testid="buyer-overview">
      <Heading title={L(lang, 'Overview', 'Vue d’ensemble')} note={`${state.organisations.find((o) => o.id === orgId)?.name} · ${L(lang, 'synthetic data only', 'données synthétiques uniquement')}`}>
        {mayCreate && <button type="button" className={primary} data-testid="new-evaluation" onClick={() => onOpen({ step: 'create' })}>{L(lang, 'New evaluation', 'Nouvelle évaluation')}</button>}
      </Heading>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {figures.map(([id, name, value, page]) => (
          <button key={id} type="button" data-testid={`figure-${id}`} className={`${card} text-left hover:bg-[#EEF6FA]`} onClick={() => onPage(page)}>
            <span className={`${muted} block`}>{name}</span>
            <span className="text-2xl font-semibold tabular-nums">{value}</span>
          </button>
        ))}
      </div>
      <ToolCards lang={lang} heading={L(lang, 'Evaluation tools', 'Outils d’évaluation')} tools={tools} />
      <section className={`${card} space-y-2`} data-testid="attention">
        <h2 className="text-base font-semibold">{L(lang, 'Awaiting attention', 'À traiter')}</h2>
        {attention.length === 0 && <p className={muted}>{L(lang, 'Nothing is waiting.', 'Rien en attente.')}</p>}
        <ul className="divide-y divide-[#D9E0E3] text-sm">
          {attention.slice(0, 6).map((a) => (
            <li key={a.key} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="min-w-0 break-words">{a.text}</span>
              <button type="button" className={secondary} onClick={a.go}>{L(lang, 'Open', 'Ouvrir')}</button>
            </li>
          ))}
        </ul>
      </section>
      <section className={`${card} space-y-2`} data-testid="recent-evaluations">
        <h2 className="text-base font-semibold">{L(lang, 'Recent and ongoing evaluations', 'Évaluations récentes et en cours')}</h2>
        {recent.length === 0 && <p className={muted}>{L(lang, 'No evaluation to show.', 'Aucune évaluation à afficher.')}</p>}
        <ul className="divide-y divide-[#D9E0E3] text-sm">
          {recent.map((a) => {
            const n = submittedTeams(state, a.id).length;
            return (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="min-w-0 flex-1 break-words">
                  {title(lang, a)}
                  <span className={muted}> · {a.reference} · {n} {L(lang, 'submission(s)', 'offre(s)')}</span>
                </span>
                <button type="button" className={secondary} onClick={() => onOpen({ assignmentId: a.id, step: !approved(a) ? 'requirements' : n ? 'matrix' : 'team' })}>{L(lang, 'Continue', 'Poursuivre')}</button>
              </li>
            );
          })}
        </ul>
      </section>
      <section className={`${card} space-y-2`} data-testid="deadlines">
        <h2 className="text-base font-semibold">{L(lang, 'Upcoming submission deadlines', 'Prochaines dates limites')}</h2>
        {s.deadlines.length === 0 && <p className={muted}>{L(lang, 'No upcoming deadline.', 'Aucune échéance à venir.')}</p>}
        <ul className="text-sm">{s.deadlines.slice(0, 5).map((a) => <li key={a.id} className="break-words"><span className="tabular-nums">{a.submissionsDeadline}</span> · {label(lang, a)}</li>)}</ul>
      </section>
    </div>
  );
};

/** Candidate records submitted through procurement exercises only: not a talent database. */
export const SubmittedRegister: React.FC<ScreenProps & Partial<Nav> & { assignmentId?: string }> = ({ state, lang, actor, orgId, assignmentId, onOpen }) => {
  const all = submittedRecords(state, actor, orgId).filter((r) => !assignmentId || r.assignment.id === assignmentId);
  const [filter, setFilter] = useState({ text: '', assignment: '', bidder: '', position: '', standing: '' });
  const set = (key: keyof typeof filter) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setFilter({ ...filter, [key]: e.target.value });
  const rows = all.filter(
    (r) =>
      r.row.member.name.toLowerCase().includes(filter.text.trim().toLowerCase()) &&
      (!filter.assignment || r.assignment.id === filter.assignment) &&
      (!filter.bidder || r.bidderName === filter.bidder) &&
      (!filter.position || r.roleTitle === filter.position) &&
      (!filter.standing || r.standing === filter.standing || r.kind === filter.standing)
  );
  const select = (key: keyof typeof filter, name: string, options: [string, string][]) => (
    <Field label={name}>
      <select className={input} name={key} value={filter[key]} onChange={set(key)}>
        <option value="">{L(lang, 'All', 'Tous')}</option>
        {options.map(([v, t]) => <option key={v} value={v}>{firm(lang, t)}</option>)}
      </select>
    </Field>
  );
  const unique = (values: string[]) => [...new Set(values.filter(Boolean))].map((v): [string, string] => [v, v]);
  return (
    <div className="space-y-3" data-testid="submitted-register">
      {!assignmentId && <Heading title={L(lang, 'Submitted Work Passports', 'Passeports soumis')} note={L(lang, 'Candidate records submitted to your procurement exercises, each kept with the submission it came from. This is not a talent database.', 'Dossiers soumis à vos consultations, conservés avec leur offre d’origine. Ce n’est pas une base de talents.')} />}
      <div className={`${card} grid gap-2 sm:grid-cols-3 lg:grid-cols-5`}>
        <Field label={L(lang, 'Name', 'Nom')}><input className={input} name="text" value={filter.text} onChange={set('text')} /></Field>
        {!assignmentId && select('assignment', L(lang, 'Evaluation', 'Évaluation'), buyerAssignments(state, actor, orgId).map((a) => [a.id, label(lang, a)]))}
        {select('bidder', L(lang, 'Bidding organisation', 'Soumissionnaire'), unique(all.map((r) => r.bidderName)))}
        {select('position', L(lang, 'Proposed position', 'Poste proposé'), unique(all.map((r) => r.roleTitle)))}
        {select('standing', L(lang, 'Evidence and verification', 'Preuves et vérification'), [
          ['verified', L(lang, 'Has confirmed evidence', 'Avec preuves confirmées')],
          ['declared', L(lang, 'Unconfirmed only', 'Non confirmées')],
          ['none', L(lang, 'No evidence', 'Aucune preuve')],
          ['closed', L(lang, 'Access closed', 'Accès fermé')],
          ['cv', L(lang, 'Extracted CV records', 'Dossiers extraits de CV')],
          ['passport', L(lang, 'Work Passports', 'Passeports de travail')],
        ])}
      </div>
      <p className={muted} data-testid="register-count">{rows.length} / {all.length}</p>
      {rows.length === 0 && <p className={card}>{L(lang, 'No submitted record matches.', 'Aucun dossier ne correspond.')}</p>}
      <ul className="space-y-2">
        {rows.map((r) => {
          const [kindTone, kind] = kindLabel(lang, r.kind);
          const [tone, standing] = standingLabel(lang, r);
          return (
            <li key={r.key} className={`${card} space-y-1`} data-testid="register-row">
              <div className="flex flex-wrap items-center gap-2">
                <strong className="min-w-0 break-words text-sm">{r.row.member.name}</strong>
                <Badge tone={kindTone}>{kind}</Badge>
                <Badge tone={tone}>{standing}</Badge>
              </div>
              <p className="break-words text-xs">{r.roleTitle} · {label(lang, r.assignment)}</p>
              <p className={`${muted} break-words`}>
                {r.submission
                  ? `${firm(lang, r.bidderName)} · ${channelLabel(lang, r.submission.channel === 'external')} · ${r.submission.submissionRef} · ${L(lang, 'received', 'reçue le')} ${r.submission.receivedAt}`
                  : L(lang, 'Added by your institution', 'Ajouté par votre institution')}
                {' · '}
                {r.row.evaluation ? L(lang, `Assessed (v${r.row.evaluation.version})`, `Évalué (v${r.row.evaluation.version})`) : L(lang, 'Not assessed', 'Non évalué')}
              </p>
              {r.submission && r.items > 0 && (
                <details className="text-xs">
                  <summary className="min-h-[32px] cursor-pointer text-[#176480]">{L(lang, 'Evidence submitted', 'Preuves soumises')}</summary>
                  <ul className="space-y-0.5">
                    {r.permitted.map((i) => (
                      <li key={i.key} className="break-words">{i.label} · <span className={muted}>{i.verificationSource === 'independently_confirmed' ? L(lang, 'independently confirmed', 'confirmé') : i.verificationSource === 'document_supplied' ? L(lang, 'document supplied', 'document fourni') : L(lang, 'declared, not confirmed', 'déclaré, non confirmé')}</span></li>
                    ))}
                  </ul>
                </details>
              )}
              {onOpen && <button type="button" className={secondary} onClick={() => onOpen({ assignmentId: r.assignment.id, step: 'matrix' })}>{L(lang, 'Open assessment', 'Ouvrir l’évaluation')}</button>}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

const statusLabel = (lang: Language, s: BuyerEnquiry['status']): [Tone, string] =>
  ({
    awaiting: ['warn', L(lang, 'Awaiting response', 'Réponse attendue')],
    responded: ['good', L(lang, 'Responded', 'Répondu')],
    closed: ['plain', L(lang, 'Closed', 'Clôturé')],
    declined: ['bad', L(lang, 'Declined', 'Refusé')],
  })[s] as [Tone, string];

export const BuyerEnquiries: React.FC<ScreenProps & Nav> = ({ state, lang, actor, orgId, update, notify, onOpen }) => {
  const { run, alert } = useRun(lang, update, notify);
  const can = (p: InstitutionalPermission) => hasInstitutionalPermission(state, actor, orgId, p);
  const enquiries = buyerEnquiries(state, actor, orgId);
  const targets = buyerAssignments(state, actor, orgId).flatMap((a) => submittedTeams(state, a.id).flatMap((s) => s.nominees.filter((n) => n.status === 'nominated').map((n) => ({ key: `${s.id}|${n.id}`, a, s, n }))));
  const [target, setTarget] = useState('');
  const [question, setQuestion] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const chosen = targets.find((t) => t.key === target);
  return (
    <div className="space-y-3" data-testid="buyer-enquiries">
      <Heading title={L(lang, 'Enquiries', 'Demandes')} note={L(lang, 'Formal requests to bidding organisations. The original submission is never changed. Synthetic interactions only.', 'Demandes formelles aux soumissionnaires. L’offre d’origine n’est jamais modifiée. Échanges fictifs uniquement.')} />
      {alert}
      {can('clarification.request') && targets.length > 0 && (
        <section className={`${card} space-y-2`} data-testid="new-enquiry">
          <h2 className="text-base font-semibold">{L(lang, 'Ask a bidding organisation', 'Interroger un soumissionnaire')}</h2>
          <Field label={L(lang, 'Candidate and submission', 'Candidat et offre')}>
            <select className={input} name="target" value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="">—</option>
              {targets.map((t) => <option key={t.key} value={t.key}>{t.n.displayName} · {firm(lang, t.s.bidderNameEn)} · {t.a.reference}</option>)}
            </select>
          </Field>
          <Field label={L(lang, 'Missing evidence or clarification needed', 'Preuve manquante ou précision demandée')}><textarea className={`${input} py-2`} name="question" rows={3} value={question} onChange={(e) => setQuestion(e.target.value)} /></Field>
          <button type="button" className={primary} disabled={!chosen || !question.trim()} onClick={() => run(requestClarification(state, actor, chosen!.a.id, chosen!.s.id, question, 'evidence', chosen!.n.id), L(lang, 'Request sent.', 'Demande envoyée.')) && (setQuestion(''), setTarget(''))}>{L(lang, 'Send request', 'Envoyer la demande')}</button>
        </section>
      )}
      {enquiries.length === 0 && <p className={card}>{L(lang, 'No request yet.', 'Aucune demande pour le moment.')}</p>}
      <ul className="space-y-2">
        {[...enquiries].reverse().map((e) => {
          const [tone, status] = statusLabel(lang, e.status);
          const external = e.submission?.channel === 'external';
          return (
            <li key={`${e.type}-${e.id}`} className={`${card} space-y-1`} data-testid="enquiry-row">
              <div className="flex flex-wrap items-center gap-2">
                <strong className="min-w-0 break-words text-sm">{firm(lang, e.about)}</strong>
                <Badge tone={tone}>{status}</Badge>
                <Badge>{e.type === 'access' ? L(lang, 'Passport access', 'Accès au Passeport') : e.type === 'evidence' ? L(lang, 'Evidence request', 'Demande de preuve') : L(lang, 'Clarification', 'Précision')}</Badge>
              </div>
              <p className={`${muted} break-words`}>{label(lang, e.assignment)}{e.submission && ` · ${firm(lang, e.submission.bidderNameEn)} · ${e.submission.submissionRef}`} · {e.askedAt}</p>
              <p className="break-words text-sm">{e.question}</p>
              {e.response && <p className="break-words rounded bg-[#F1F3F4] p-2 text-sm"><strong>{e.clarification?.recordedByOfficer ? L(lang, 'Response recorded by an officer:', 'Réponse saisie par un agent :') : L(lang, 'Response:', 'Réponse :')}</strong> {e.response}</p>}
              <div className="flex flex-wrap items-end gap-2">
                {e.clarification && e.status === 'awaiting' && external && can('clarification.request') && (
                  <>
                    <label className="min-w-[200px] flex-1">
                      <span className={muted}>{L(lang, 'Response received outside coVouched', 'Réponse reçue hors de coVouched')}</span>
                      <input className={input} name="external-response" value={answers[e.id] ?? ''} onChange={(ev) => setAnswers({ ...answers, [e.id]: ev.target.value })} />
                    </label>
                    <button type="button" className={secondary} onClick={() => run(recordExternalResponse(state, actor, e.id, answers[e.id] ?? ''), L(lang, 'Response recorded.', 'Réponse enregistrée.'))}>{L(lang, 'Record response', 'Enregistrer la réponse')}</button>
                  </>
                )}
                {e.clarification && e.status === 'responded' && can('clarification.manage') && (
                  <button type="button" className={secondary} onClick={() => run(closeClarification(state, actor, e.id), L(lang, 'Closed.', 'Clôturé.'))}>{L(lang, 'Close', 'Clôturer')}</button>
                )}
                <button type="button" className={secondary} onClick={() => onOpen({ assignmentId: e.assignment.id, step: 'matrix' })}>{L(lang, 'Open evaluation', 'Ouvrir l’évaluation')}</button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

/** The two submission routes for one evaluation, and what has been received by each. */
export const SubmissionsPanel: React.FC<ScreenProps & { assignmentId: string }> = ({ state, lang, actor, orgId, update, notify, assignmentId }) => {
  const { run, alert, setError } = useRun(lang, update, notify);
  const assignment = findAssignment(state, assignmentId)!;
  const roles = getActiveRubric(assignment)?.roles.filter((r) => r.kind !== 'firm') ?? [];
  const teams = submittedTeams(state, assignmentId);
  const officer = hasInstitutionalPermission(state, actor, orgId, 'assignments.manage') && !['approval', 'completed'].includes(assignment.status);
  const mayAdd = officer && !competitorFieldBlock(actor, assignment);
  const window = submissionWindow(state, assignment);
  const [terms, setTerms] = useState({ deadline: assignment.submissionsDeadline, assessAfterClose: Boolean(assignment.rules.assessAfterClose) });
  const own = Boolean(assignment.shortlist?.some((e) => e.status !== 'withdrawn') || assignment.awaitingPassport?.length);
  const open = assignment.status === 'receiving_submissions';
  const fixed = termsFixed(state, assignment);
  const [form, setForm] = useState({ bidderName: '', receivedOn: state.currentReferenceDate, reference: '' });
  const [members, setMembers] = useState<ExternalMember[]>([]);
  const [roleId, setRoleId] = useState('');
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState('CV.txt');
  const role = roles.find((r) => r.id === roleId) ?? roles.find((r) => !members.some((m) => m.roleId === r.id)) ?? roles[0];

  const addMember = () => {
    const { notInterpreted, ...profile } = parseCv(text);
    if (!profile.fullName.trim()) return setError('name_required');
    setError(null);
    setMembers([...members, { roleId: role.id, profile, sourceFile: fileName, notInterpreted }]);
    setRoleId('');
    setText('');
    setFileName('CV.txt');
  };

  return (
    <div className="space-y-3" data-testid="submissions-panel">
      <section className={`${card} space-y-2`}>
        <h2 className="text-base font-semibold">{L(lang, 'Submissions', 'Offres')}</h2>
        <p className="text-sm" data-testid="submission-status">
          <Badge tone={window === 'open' || window === 'open_late' ? 'good' : 'warn'}>{windowLabel(lang, window)}</Badge>{' '}
          <span className={muted}>{L(lang, 'Submission deadline', 'Date limite de soumission')} : {assignment.submissionsDeadline}</span>
        </p>
        {assignment.rules.assessAfterClose && <p className={muted} data-testid="formal-rule">{L(lang, 'Formal procedure: assessment starts only after submissions close.', 'Procédure formelle : l’évaluation ne commence qu’après la clôture de la réception.')}</p>}
        {mayAdd && !fixed && (
          <fieldset className="flex flex-wrap items-end gap-2 rounded border border-[#D9E0E3] p-3" data-testid="submission-terms">
            <legend className="px-1 text-xs font-semibold">{L(lang, 'Publication terms', 'Conditions de publication')}</legend>
            <Field label={L(lang, 'Submission deadline', 'Date limite de soumission')}><input type="date" className={input} name="deadline" value={terms.deadline} onChange={(e) => setTerms({ ...terms, deadline: e.target.value })} /></Field>
            <label className="flex min-h-[40px] items-center gap-2 text-xs"><input type="checkbox" name="assessAfterClose" checked={terms.assessAfterClose} onChange={(e) => setTerms({ ...terms, assessAfterClose: e.target.checked })} />{L(lang, 'Assess only after submissions close', 'Évaluer seulement après la clôture')}</label>
            <button type="button" className={secondary} data-testid="save-terms" onClick={() => run(setSubmissionTerms(state, actor, assignmentId, terms), L(lang, 'Terms saved.', 'Conditions enregistrées.'))}>{L(lang, 'Save terms', 'Enregistrer')}</button>
          </fieldset>
        )}
        {teams.length === 0 && <p className={muted}>{L(lang, 'No submission yet.', 'Aucune offre pour le moment.')}</p>}
        <ul className="divide-y divide-[#D9E0E3] text-sm">
          {teams.map((s) => (
            <li key={s.id} className="py-2" data-testid="submission-row">
              <span className="break-words font-medium">{firm(lang, s.bidderNameEn)}</span>{' '}
              <Badge tone={s.channel === 'external' ? 'warn' : 'good'}>{channelLabel(lang, s.channel === 'external')}</Badge>
              <span className={`${muted} block break-words`}>{s.submissionRef} · {L(lang, 'received', 'reçue le')} {s.receivedAt}{s.deadlineStatus === 'late' ? ` · ${L(lang, 'late', 'en retard')}` : ''}{s.recordedAt ? ` · ${L(lang, 'recorded', 'saisie le')} ${s.recordedAt}` : ''} · {s.nominees.length} {L(lang, 'proposed', 'proposé(s)')}</span>
            </li>
          ))}
        </ul>
        {mayAdd && !own && (
          <div className="flex flex-wrap gap-2">
            {(open || !openingBlock(state, assignment)) && (
              <button type="button" className={secondary} data-testid="toggle-receiving" onClick={() => run(setReceivingSubmissions(state, actor, assignmentId, !open), open ? L(lang, 'Submissions closed.', 'Réception close.') : L(lang, 'Open to submissions.', 'Ouverte aux offres.'))}>
                {open ? L(lang, 'Close submissions', 'Clore la réception') : L(lang, 'Open for submissions through coVouched', 'Ouvrir aux offres via coVouched')}
              </button>
            )}
            {window === 'not_open' && assignment.rules.assessAfterClose && (
              <button type="button" className={secondary} data-testid="close-period" onClick={() => run(setReceivingSubmissions(state, actor, assignmentId, false), L(lang, 'Submissions closed.', 'Réception close.'))}>{L(lang, 'Close the submission period', 'Clore la période de soumission')}</button>
            )}
          </div>
        )}
        {own && <p className={muted}>{L(lang, 'This evaluation has members added by your institution, so submissions are not mixed into it.', 'Cette évaluation comporte des membres ajoutés par votre institution ; les offres n’y sont pas mêlées.')}</p>}
      </section>
      {alert}
      {mayAdd && !own && (
        <details className={card} data-testid="external-intake">
          <summary className="min-h-[32px] cursor-pointer text-sm font-semibold">{L(lang, 'Add a submission received outside coVouched', 'Ajouter une offre reçue hors de coVouched')}</summary>
          <div className="mt-2 space-y-3">
            <div className="grid gap-2 sm:grid-cols-3">
              <Field label={L(lang, 'Bidding organisation', 'Soumissionnaire')}><input className={input} name="bidderName" value={form.bidderName} onChange={(e) => setForm({ ...form, bidderName: e.target.value })} /></Field>
              <Field label={L(lang, 'Date received', 'Date de réception')}><input type="date" className={input} name="receivedOn" max={state.currentReferenceDate} value={form.receivedOn} onChange={(e) => setForm({ ...form, receivedOn: e.target.value })} /></Field>
              <Field label={L(lang, 'Its reference (optional)', 'Sa référence (facultatif)')}><input className={input} name="reference" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /></Field>
            </div>
            <fieldset className="space-y-2 rounded border border-[#D9E0E3] p-3">
              <legend className="px-1 text-xs font-semibold">{L(lang, 'Add each proposed expert from their CV', 'Ajouter chaque expert proposé à partir de son CV')}</legend>
              <Field label={L(lang, 'Proposed position', 'Poste proposé')}>
                <select className={input} name="position" value={role?.id} onChange={(e) => setRoleId(e.target.value)}>
                  {roles.map((r) => <option key={r.id} value={r.id}>{r.titleEn}</option>)}
                </select>
              </Field>
              <label className="block">
                <span className={muted}>{L(lang, 'Upload the CV (TXT, DOCX, PDF)', 'Téléverser le CV (TXT, DOCX, PDF)')}</span>
                <input type="file" name="cv" accept=".txt,.md,.docx,.pdf" className="block w-full text-xs" onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const read = await extractTextFromBytes(file.name, new Uint8Array(await file.arrayBuffer()));
                  setText(read.extractedText);
                  setFileName(file.name);
                  e.target.value = '';
                }} />
              </label>
              <Field label={L(lang, 'Or paste the CV text', 'Ou coller le texte du CV')}><textarea className={`${input} py-2`} name="cvtext" rows={4} value={text} onChange={(e) => setText(e.target.value)} /></Field>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_BID_CVS.slice(0, 3).map((c) => <button key={c.id} type="button" className={secondary} data-testid={`sample-${c.id}`} onClick={() => { setText(c.text); setFileName(c.fileName); }}>{L(lang, c.en, c.fr)}</button>)}
              </div>
              <button type="button" className={secondary} data-testid="add-expert" disabled={!text.trim() || !role} onClick={addMember}>{L(lang, 'Extract and add this expert', 'Extraire et ajouter cet expert')}</button>
            </fieldset>
            <ul className="space-y-1 text-sm">
              {members.map((m, i) => (
                <li key={i} className="flex flex-wrap items-center justify-between gap-2 rounded bg-[#F1F3F4] p-2" data-testid="extracted-expert">
                  <span className="min-w-0 break-words">{m.profile.fullName} · {roles.find((r) => r.id === m.roleId)?.titleEn} <span className={muted}>· {m.profile.records.length} {L(lang, 'work record(s)', 'expérience(s)')} · {m.profile.qualifications.length} {L(lang, 'qualification(s)', 'diplôme(s)')}{m.notInterpreted.length > 0 && ` · ${m.notInterpreted.length} ${L(lang, 'line(s) not interpreted', 'ligne(s) non interprétée(s)')}`}</span></span>
                  <button type="button" className={secondary} onClick={() => setMembers(members.filter((_, j) => j !== i))}>{L(lang, 'Remove', 'Retirer')}</button>
                </li>
              ))}
            </ul>
            <p className={muted}>{L(lang, 'These stay private records of this submission. They are not Work Passports and nothing in them is verified.', 'Ces dossiers privés restent attachés à l’offre. Ce ne sont pas des Passeports de travail et rien n’y est vérifié.')}</p>
            <button type="button" className={primary} data-testid="record-submission" disabled={!members.length || !form.bidderName.trim()} onClick={() => run(addExternalSubmission(state, actor, assignmentId, { ...form, members }), L(lang, 'Submission recorded.', 'Offre enregistrée.')) && (setMembers([]), setForm({ ...form, bidderName: '', reference: '' }))}>{L(lang, 'Record submission', 'Enregistrer l’offre')}</button>
          </div>
        </details>
      )}
    </div>
  );
};

export const CompareSubmissions: React.FC<{ state: DemoState; lang: Language; actor: ScreenProps['actor']; assignmentId: string; onReport: () => void }> = ({ state, lang, actor, assignmentId, onReport }) => {
  const lines = compareSubmissions(state, actor, assignmentId);
  const rows: [string, (l: (typeof lines)[number]) => React.ReactNode][] = [
    [L(lang, 'Route', 'Voie'), (l) => (l.submission ? channelLabel(lang, l.submission.channel === 'external') : L(lang, 'Added by your institution', 'Ajouté par votre institution'))],
    [L(lang, 'Experts proposed', 'Experts proposés'), (l) => l.proposed],
    [L(lang, 'Vacant positions', 'Postes vacants'), (l) => l.vacant],
    [L(lang, 'Assessed', 'Évalués'), (l) => `${l.evaluated} / ${l.proposed}`],
    [L(lang, 'Meet all mandatory requirements', 'Exigences obligatoires remplies'), (l) => l.compliant],
    [L(lang, 'With open mandatory gaps', 'Avec écarts obligatoires'), (l) => l.gaps],
    [L(lang, 'Independently confirmed items used', 'Éléments confirmés utilisés'), (l) => l.confirmed],
    [L(lang, 'Weighted points', 'Points pondérés'), (l) => l.points ?? '—'],
  ];
  return (
    <section className="space-y-3" data-testid="compare-submissions">
      <div className={card}>
        <h2 className="text-base font-semibold">{L(lang, 'Compare submissions', 'Comparer les offres')}</h2>
        <p className={muted}>{L(lang, 'Shown in the order received. Nothing is ranked or awarded automatically; team evidence only, not methodology or price.', 'Dans l’ordre de réception. Aucun classement ni attribution automatique ; preuves de l’équipe seulement, ni méthodologie ni prix.')}</p>
      </div>
      {lines.every((l) => !l.proposed) ? (
        <p className={card}>{L(lang, 'Nothing to compare yet.', 'Rien à comparer pour le moment.')}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#D9E0E3] bg-white">
          <table className="w-full min-w-max text-xs">
            <thead>
              <tr className="border-b border-[#D9E0E3] text-left">
                <th className="p-2" scope="col">{L(lang, 'Measure', 'Mesure')}</th>
                {lines.map((l) => <th key={l.submission?.id ?? 'own'} scope="col" className="max-w-[180px] whitespace-normal p-2">{firm(lang, l.name) || L(lang, 'Your proposed team', 'Votre équipe proposée')}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map(([name, value]) => (
                <tr key={name} className="border-b border-[#D9E0E3] last:border-0">
                  <th scope="row" className="p-2 text-left font-medium text-[#52616B]">{name}</th>
                  {lines.map((l) => <td key={l.submission?.id ?? 'own'} className="p-2 tabular-nums">{value(l)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <button type="button" className={primary} data-testid="compare-to-report" onClick={onReport}>{L(lang, 'Go to reports and outcome', 'Aller aux rapports et au résultat')}</button>
    </section>
  );
};
