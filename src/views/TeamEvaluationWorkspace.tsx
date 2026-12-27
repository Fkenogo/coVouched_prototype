import React, { useEffect, useRef, useLayoutEffect, useState } from 'react';
import { Download, FileText, Plus, Trash2 } from 'lucide-react';
import {
  isEmployer,
  RULE_HOLDS,
  onlyRuleHold,
  TEAM_SAMPLE_TORS,
  DEMO_CANDIDATES,
  addAwaitingPassport,
  addManualDocumentText,
  ambiguousDuration,
  canRead,
  invitePrivatePassport,
  nominateTeamMember,
  processPendingEvaluations,
  rowMatchesFilter,
  summariseTeamMatrix,
  type MatrixFilter,
  type OutstandingItem,
  amendTeamRequirements,
  approveTeamRequirements,
  assignPanelMember,
  conflictBlock,
  evidenceText,
  formatYears,
  mandatoryText,
  monthsAsYears,
  reassignReviewer,
  recuseReviewer,
  yearsToMonths,
  attachSourceDocument,
  CONTRIBUTION_ROLES,
  requiredContribution,
  roleLabel,
  createTeamEvaluation,
  criterionKeywords,
  declareConflict,
  draftTeamRequirements,
  evaluateTeamMember,
  approvalBlock,
  evidenceNotice,
  approveTeamEvaluation,
  exportTeamReport,
  previewTeamReport,
  outstandingItems,
  readApprovedReport,
  summariseTeamMatrix as summariseForReport,
  extractTextFromBytes,
  findAssignment,
  findTeamCandidates,
  getActiveRubric,
  getInstitutionMemberships,
  getTeamMatrix,
  reasonText,
  hasAnyWeight,
  listTeamEvaluations,
  recordTeamDecision,
  removeTeamMember,
  requestPassportAccess,
  reviewerBlock,
  mayReview,
  saveTeamDraft,
  teamDraftIssues,
  teamMembers,
  type AssignmentRecord,
  type DemoState,
  type EvaluationResult,
  type EvidenceAssessmentStatus,
  type InstitutionWorkspaceType,
  type Language,
  type PersonaId,
  type TeamCell,
  type TeamDraftCriterion,
  type TeamDraftRole,
  type TeamMatrixRow,
  type TeamRequirementDraft,
  hasInstitutionalPermission,
  actsByDelegation,
  getAssignmentRole,
  type InstitutionalPermission,
} from '../domain';
import { EvidenceWarning } from '../components/EvidenceWarning';
import { CandidateDetail } from '../components/CandidateEvidenceDashboard';
import { labelAssessmentStatus, labelEvidenceConfidence, labelReviewerRole } from './evaluationLabels';

import { CompareSubmissions, SubmissionsPanel, SubmittedRegister } from './buyer/Buyer';

const L = (lang: Language, en: string, fr: string) => (lang === 'fr' ? fr : en);

const STEPS = [
  ['create', '1. Create evaluation', '1. Créer l’évaluation'],
  ['requirements', '2. Team requirements', '2. Exigences de l’équipe'],
  ['team', '3. Proposed team', '3. Équipe proposée'],
  ['matrix', '4. Evaluation matrix', '4. Matrice d’évaluation'],
] as const;
/** The same stages as a procuring institution names them, with its evidence, panel and comparison views. */
const PROCUREMENT_STEPS = [
  ['create', '1. Assignment details', '1. Détails de la mission'],
  ['requirements', '2. Team requirements', '2. Exigences de l’équipe'],
  ['team', '3. Submissions', '3. Offres'],
  ['evidence', '4. Candidate evidence', '4. Preuves des candidats'],
  ['panel', '5. Evaluation panel', '5. Comité d’évaluation'],
  ['matrix', '6. Assessment', '6. Évaluation'],
  ['compare', '7. Compare submissions', '7. Comparer les offres'],
] as const;
type Step = (typeof PROCUREMENT_STEPS)[number][0] | 'report';

const MESSAGES: Record<string, [string, string]> = {
  linked_requirements_fixed: ['These requirements come from the buyer and are not edited here.', 'Ces exigences viennent de l’acheteur et ne sont pas modifiées ici.'],
  email_required: ['Enter the person’s email address.', 'Saisissez l’adresse électronique de la personne.'],
  institutional_permission_required: ['Your role does not allow this action.', 'Votre rôle ne permet pas cette action.'],
  assignment_not_authorized: ['You have no role on this evaluation.', 'Vous n’avez aucun rôle sur cette évaluation.'],
  assignment_fields_required: ['Enter a name for the evaluation.', 'Saisissez un intitulé pour l’évaluation.'],
  conflict_already_declared: ['A declared conflict cannot be withdrawn here. Recuse yourself; another owner, chair or approver can appoint a replacement.', 'Un conflit déclaré ne peut pas être retiré ici. Récusez-vous ; un autre responsable, président ou approbateur peut désigner un remplaçant.'],
  conflict_note_required: ['Describe the conflict in the note.', 'Décrivez le conflit dans la note.'],
  recusal_reason_required: ['Give a reason.', 'Indiquez un motif.'],
  reviewer_already_assigned: ['That person is already a reviewer.', 'Cette personne est déjà évaluatrice.'],
  reviewer_not_available: ['That person cannot take this seat.', 'Cette personne ne peut pas occuper ce siège.'],
  reviewer_not_assigned: ['That reviewer has no active seat.', 'Cet évaluateur n’a pas de siège actif.'],
  assignment_reference_exists: ['That reference is already used.', 'Cette référence est déjà utilisée.'],
  manual_text_required: ['Paste or type the requirement text.', 'Collez ou saisissez le texte des exigences.'],
  bidder_name_required: ['Enter the bidding organisation’s name.', 'Saisissez le nom du soumissionnaire.'],
  received_date_required: ['Enter the date received, not later than today.', 'Saisissez la date de réception, au plus tard aujourd’hui.'],
  duplicate_submission: ['A submission from this organisation is already recorded.', 'Une offre de cette organisation est déjà enregistrée.'],
  nominees_required: ['Add at least one proposed expert.', 'Ajoutez au moins un expert proposé.'],
  mixed_team_not_allowed: ['This evaluation has members added by your institution. Submissions cannot be mixed into it.', 'Cette évaluation comporte des membres ajoutés par votre institution. Les offres ne peuvent pas y être mêlées.'],
  late_submission_not_allowed: ['It was received after the deadline and this exercise does not accept late submissions.', 'Elle est arrivée après la date limite et cette consultation n’accepte pas les offres tardives.'],
  clarification_window_closed: ['The clarification period is closed.', 'La période de clarification est close.'],
  clarification_question_required: ['Write the request first.', 'Rédigez d’abord la demande.'],
  clarification_response_required: ['Write the response first.', 'Saisissez d’abord la réponse.'],
  assessment_started: ['This is a formal procedure and assessment has started, so submissions cannot be reopened.', 'Procédure formelle et évaluation commencée : la réception ne peut pas être rouverte.'],
  assessment_after_close: ['This is a formal procedure: assessment starts only after submissions close.', 'Procédure formelle : l’évaluation ne commence qu’après la clôture de la réception.'],
  received_after_closure: ['It was received after submissions had closed.', 'Elle est arrivée après la clôture de la réception.'],
  submission_terms_fixed: ['The deadline and procedure are fixed once submissions open or anything is received.', 'La date limite et la procédure sont figées dès l’ouverture ou la première réception.'],
  deadline_required: ['Enter the submission deadline.', 'Saisissez la date limite.'],
  unchanged: ['Nothing to change.', 'Rien à modifier.'],
  no_team_roles_found: [
    'No team roles were recognised. Add them by hand, or use lines such as “Role: Team Lead”.',
    'Aucun rôle d’équipe reconnu. Ajoutez-les à la main, ou utilisez des lignes comme « Poste : Chef d’équipe ».',
  ],
  amendment_reason_required: ['Give a reason for the amendment.', 'Indiquez le motif de la modification.'],
  passport_access_required: ['Access denied: the person has not shared their Work Passport for this evaluation.', 'Accès refusé : la personne n’a pas partagé son Passeport de travail pour cette évaluation.'],
  passport_not_available: ['This Work Passport is not available. Private passports cannot be searched or requested.', 'Ce Passeport de travail n’est pas disponible. Les passeports privés ne peuvent être ni recherchés ni demandés.'],
  access_already_requested: ['Access was already requested or granted.', 'L’accès a déjà été demandé ou accordé.'],
  already_in_team: ['This person is already proposed for that role.', 'Cette personne est déjà proposée pour ce rôle.'],
  submitted_team_is_fixed: ['This team was formally submitted. It cannot be changed here.', 'Cette équipe a été soumise formellement. Elle ne peut pas être modifiée ici.'],
  work_passport_required: ['No Work Passport: this person cannot be evaluated.', 'Pas de Passeport de travail : cette personne ne peut pas être évaluée.'],
  name_required: ['Enter the person’s name.', 'Saisissez le nom de la personne.'],
  reviewer_conflict: ['You declared a conflict of interest. You can read this evaluation, but cannot change it, approve it or export it.', 'Vous avez déclaré un conflit d’intérêts. Vous pouvez lire cette évaluation, mais ni la modifier, ni l’approuver, ni l’exporter.'],
  self_assignment_not_permitted: ['You cannot seat yourself on this panel. Ask someone else who manages it.', 'Vous ne pouvez pas vous désigner vous-même. Demandez à une autre personne qui gère ce panel.'],
  reviewer_recused: ['You are recused from this evaluation and cannot change or export it.', 'Vous êtes récusé de cette évaluation et ne pouvez ni la modifier ni l’exporter.'],
  conflict_declaration_required: ['Declare your conflict status under Report and Audit before evaluating.', 'Déclarez votre situation de conflit dans Rapport et audit avant d’évaluer.'],
  reassessment_reason_required: ['Give a reason for evaluating again.', 'Indiquez le motif de la réévaluation.'],
  assessment_rationale_required: ['A reason is required for every decision.', 'Un motif est obligatoire pour chaque décision.'],
  score_out_of_range: ['The score is out of range.', 'La note est hors limites.'],
  no_scoring_rule: ['No scoring rule exists, so no score can be entered.', 'Aucune règle de notation : aucune note ne peut être saisie.'],
  mandatory_contribution_applies: ['A mandatory contribution requirement cannot be marked “not applicable”.', 'Une exigence de contribution obligatoire ne peut pas être marquée « sans objet ».'],
  related_experience_not_permitted: ['The approved requirements do not allow related experience here.', 'Les exigences approuvées n’autorisent pas d’expérience proche ici.'],
  criterion_not_found: ['That requirement does not apply to this person.', 'Cette exigence ne s’applique pas à cette personne.'],
  evidence_acknowledgement_required: ['Evidence has been withdrawn or superseded. Confirm the warning, then save again.', 'Des preuves ont été retirées ou remplacées. Confirmez l’avertissement, puis enregistrez à nouveau.'],
  approver_required: ['Only an assigned approver can approve this evaluation.', 'Seul un approbateur désigné peut approuver cette évaluation.'],
  approval_reason_required: ['Give a reason for the approval.', 'Indiquez le motif de l’approbation.'],
  evaluation_incomplete: ['Approval is blocked until every candidate is evaluated, current and has a decision on each mandatory requirement.', 'L’approbation est bloquée tant que chaque candidat n’est pas évalué, à jour et doté d’une décision sur chaque exigence obligatoire.'],
  evaluate_first: ['Evaluate this person first.', 'Évaluez d’abord cette personne.'],
  reassessment_required: ['Evaluate this person again before recording a decision.', 'Réévaluez cette personne avant d’enregistrer une décision.'],
  criterion_weights_not_100: ['Criterion weights must total 100 for each role, or approve as compliance-only.', 'Les pondérations des critères doivent totaliser 100 par rôle, sinon approuvez en conformité seule.'],
  months_invalid: ['Minimum months must be above zero, or blank.', 'Le nombre de mois doit être supérieur à zéro, ou vide.'],
  weight_out_of_range: ['Weights must be between 0 and 100.', 'Les pondérations doivent être comprises entre 0 et 100.'],
  role_weight_missing: ['A role has no weight. Enter the supplied weight, or approve as compliance-only.', 'Un rôle n’a pas de pondération. Saisissez celle fournie, ou approuvez en conformité seule.'],
  mandatory_unconfirmed: ['Confirm whether each requirement is mandatory or desirable.', 'Confirmez pour chaque exigence si elle est obligatoire ou souhaitable.'],
  criteria_required: ['Every role needs at least one requirement.', 'Chaque rôle doit avoir au moins une exigence.'],
  criterion_text_required: ['Every requirement needs text.', 'Chaque exigence doit avoir un texte.'],
  roles_required: ['Add at least one role.', 'Ajoutez au moins un rôle.'],
  role_title_required: ['Every role needs a title.', 'Chaque rôle doit avoir un intitulé.'],
};

/** The same refusals, for an employer filling positions. */
const EMPLOYER_MESSAGES: Record<string, [string, string]> = {
  criterion_weights_not_100: ['Criterion weights must total 100 for each position, or approve as compliance-only.', 'Les pondérations des critères doivent totaliser 100 par poste, sinon approuvez en conformité seule.'],
  role_weight_missing: ['A position has no weight. Enter the supplied weight, or approve as compliance-only.', 'Un poste n’a pas de pondération. Saisissez celle fournie, ou approuvez en conformité seule.'],
  criteria_required: ['Every position needs at least one requirement.', 'Chaque poste doit avoir au moins une exigence.'],
  roles_required: ['Add at least one position.', 'Ajoutez au moins un poste.'],
  role_title_required: ['Every position needs a title.', 'Chaque poste doit avoir un intitulé.'],
};

export function teamMessage(lang: Language, code: string, employer = false): string {
  const [key, detail] = code.split(':');
  const message = (employer && EMPLOYER_MESSAGES[key]) || MESSAGES[key];
  return message ? `${L(lang, ...message)}${detail ? ` (${detail})` : ''}` : code;
}

const card = 'rounded-lg border border-[#D9E0E3] bg-white p-4';
const input = 'min-h-[38px] w-full rounded border border-[#D9E0E3] bg-white px-2 text-sm text-[#101820]';
const primary = 'min-h-[38px] rounded bg-[#176480] px-3 text-xs font-medium text-white disabled:opacity-40';
const secondary = 'min-h-[38px] rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#176480] disabled:opacity-40';
const muted = 'text-xs text-[#52616B]';

const STATUS_TONE: Record<string, string> = {
  met: 'bg-[#ECFDF3] text-[#067647]',
  partly_met: 'bg-[#FFFAEB] text-[#93370D]',
  pending_verification: 'bg-[#FFFAEB] text-[#93370D]',
  not_met: 'bg-[#FEF2F2] text-[#B42318]',
  not_evidenced: 'bg-[#FEF2F2] text-[#B42318]',
};
const STATUSES: EvidenceAssessmentStatus[] = ['met', 'partly_met', 'not_met', 'not_evidenced', 'pending_verification', 'not_applicable'];

function download(filename: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

interface Props {
  state: DemoState;
  lang: Language;
  actor: PersonaId;
  orgId: string;
  workspaceType: InstitutionWorkspaceType;
  onUpdateState: (next: DemoState) => void;
  onNotify: (msg: string) => void;
  /** A step chosen in the surrounding navigation. */
  requestedStep?: Step;
  initialAssignmentId?: string;
  /** Shows one step of one evaluation inside another journey, which then owns the navigation. */
  embedded?: { assignmentId: string; step: Step; readOnly: boolean; onStep: (step: Step) => void };
}

/** Team evaluation is the journey. The earlier full-bid screens are kept only for accounts without one. */
export const EvaluationSwitch: React.FC<{ lang: Language; team: React.ReactNode | null; earlier: React.ReactNode }> = ({ team, earlier }) => <>{team ?? earlier}</>;

/** Runs a domain command, reports a refusal next to the work, and applies the result. */
type Run = (res: EvaluationResult, done?: string) => boolean;

export const TeamEvaluationWorkspace: React.FC<Props> = ({ state, lang, actor, orgId, workspaceType, onUpdateState, onNotify, requestedStep, initialAssignmentId, embedded }) => {
  const assignments = listTeamEvaluations(state, actor, orgId, workspaceType);
  const [selectedId, setSelectedId] = useState(initialAssignmentId ?? '');
  const procurement = workspaceType === 'procurement' && !embedded;
  const [chosenStep, setStep] = useState<Step>(requestedStep ?? 'create');
  const firstNav = useRef(requestedStep);
  useEffect(() => {
    if (requestedStep && requestedStep !== firstNav.current) {
      firstNav.current = requestedStep;
      setStep(requestedStep);
    }
  }, [requestedStep]);
  const [error, setError] = useState<string | null>(null);
  // With nothing chosen, open the latest team evaluation rather than the oldest seeded record.
  const assignment = assignments.find((a) => a.id === (embedded?.assignmentId ?? selectedId)) ?? [...assignments].reverse().find((a) => a.teamAudit) ?? assignments[0];
  const rubric = assignment ? getActiveRubric(assignment) : undefined;
  const approved = rubric?.status === 'approved';
  const wanted = embedded?.step ?? chosenStep;
  const step: Step = (['team', 'matrix', 'evidence', 'compare'] as string[]).includes(wanted) && !approved ? (assignment ? 'requirements' : 'create') : wanted;

  const run: Run = (res, done) => {
    if (res.error) {
      setError(res.error);
      return false;
    }
    setError(null);
    onUpdateState(res.nextState);
    if (done) onNotify(done);
    return true;
  };
  const go = (next: Step) => {
    setError(null);
    setStep(next);
    embedded?.onStep(next);
  };
  const shared = assignment ? { state, lang, actor, assignment, run, go, onUpdateState } : null;
  // What this member may change on each step. The domain operations check the same permissions.
  const can = (...ids: InstitutionalPermission[]) => ids.some((id) => hasInstitutionalPermission(state, actor, orgId, id));
  const viewOnly =
    Boolean(embedded?.readOnly) ||
    (step === 'requirements' && !can('tor.manage') && !can('rubric.edit') && !can('rubric.approve')) ||
    (step === 'team' && !can('shortlist.manage', 'assignments.manage', 'clarification.request'));

  return (
    <div className="space-y-4" data-testid="team-evaluation">
      {!embedded && (
      <header className="border-b border-[#D9E0E3] pb-3">
        <h1 className="text-xl font-semibold text-[#101820]">{procurement ? L(lang, 'Evaluations', 'Évaluations') : L(lang, 'Team evaluation', 'Évaluation d’équipe')}</h1>
        <p className={muted}>
          {L(
            lang,
            'Proposed team members are assessed against team requirements using Work Passport evidence you are permitted to read. Firm, methodology and financial assessment are not included. Nothing is ranked or awarded automatically. Synthetic data only.',
            'Les membres proposés sont évalués au regard des exigences de l’équipe, avec les preuves du Passeport de travail que vous êtes autorisé à lire. L’évaluation du cabinet, de la méthodologie et de l’offre financière est exclue. Aucun classement ni attribution automatique. Données synthétiques uniquement.'
          )}
        </p>
      </header>
      )}

      {!embedded && assignments.length > 0 && (
        <label className="block">
          <span className={muted}>{L(lang, 'Evaluation', 'Évaluation')}</span>
          <select
            className={input}
            value={assignment?.id}
            onChange={(e) => {
              setSelectedId(e.target.value);
              setError(null);
            }}
          >
            {assignments.map((a) => (
              <option key={a.id} value={a.id}>
                {a.reference}{a.externalReference && ` · ${a.externalReference}`} — {lang === 'fr' ? a.titleFr : a.titleEn}
              </option>
            ))}
          </select>
        </label>
      )}

      {!embedded && (
      <nav className="flex gap-1.5 overflow-x-auto pb-1" aria-label={L(lang, 'Team evaluation steps', 'Étapes de l’évaluation')}>
        {(procurement ? PROCUREMENT_STEPS : STEPS).map(([id, en, fr]) => (
          <button
            key={id}
            type="button"
            aria-current={step === id ? 'step' : undefined}
            disabled={id !== 'create' && (!assignment || (id !== 'requirements' && id !== 'panel' && !approved))}
            onClick={() => go(id)}
            className={`${step === id ? primary : secondary} whitespace-nowrap`}
          >
            {L(lang, en, fr)}
          </button>
        ))}
        <button type="button" disabled={!assignment} aria-current={step === 'report' ? 'step' : undefined} onClick={() => go('report')} className={`${step === 'report' ? primary : secondary} whitespace-nowrap`}>
          <FileText className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
          {procurement ? L(lang, '8. Reports and outcome', '8. Rapports et résultat') : L(lang, 'Report and Audit', 'Rapport et audit')}
        </button>
      </nav>
      )}

      {assignment && conflictBlock(state, actor, assignment.id) && step !== 'create' && (
        <p role="status" className="rounded border border-[#FEDF89] bg-[#FFFAEB] p-3 text-xs text-[#93370D]">
          {teamMessage(lang, conflictBlock(state, actor, assignment.id)!)}
        </p>
      )}

      {viewOnly && (
        <p role="status" data-testid="view-only" className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 text-xs text-[#52616B]">
          {L(lang, 'You can view this step. Your access does not let you change it.', 'Vous pouvez consulter cette étape. Vos accès ne permettent pas de la modifier.')}
        </p>
      )}

      {error && (
        <div role="alert" className="rounded border border-[#F5C2C0] bg-[#FEF2F2] p-3 text-xs text-[#B42318]">
          {teamMessage(lang, error, isEmployer(state, orgId))}
        </div>
      )}

      {step === 'create' && !can('assignments.manage') && (
        <p role="status" data-testid="create-not-permitted" className={`${card} ${muted}`}>
          {L(lang, 'Your access does not include creating evaluations.', 'Vos accès ne comprennent pas la création d’évaluations.')}
        </p>
      )}
      {step === 'create' && can('assignments.manage') && (
        <CreateStep
          {...{ state, lang, actor, orgId, workspaceType, run, onUpdateState }}
          onCreated={(id) => {
            setSelectedId(id);
            go('requirements');
          }}
        />
      )}
      {shared && (step === 'requirements' || (step === 'team' && approved)) && (
        <fieldset disabled={viewOnly || Boolean(conflictBlock(state, actor, assignment!.id))} className="min-w-0 disabled:opacity-60">
          {step === 'requirements' ? <RequirementsStep key={assignment!.id} {...shared} embedded={Boolean(embedded)} /> : (
            <div className="space-y-3">
              {procurement && <SubmissionsPanel key={`sub-${assignment!.id}`} state={state} lang={lang} actor={actor} orgId={orgId} assignmentId={assignment!.id} update={onUpdateState} notify={onNotify} />}
              <TeamStep key={assignment!.id} {...shared} />
            </div>
          )}
        </fieldset>
      )}
      {shared && step === 'matrix' && approved && (
        <fieldset disabled={embedded?.readOnly} className="min-w-0">
          <MatrixStep key={assignment!.id} {...shared} canRemove={Boolean(embedded && !embedded.readOnly && can('shortlist.manage', 'assignments.manage'))} />
        </fieldset>
      )}
      {shared && step === 'evidence' && approved && <SubmittedRegister key={assignment!.id} state={state} lang={lang} actor={actor} orgId={orgId} assignmentId={assignment!.id} update={onUpdateState} notify={onNotify} />}
      {shared && step === 'panel' && <ReviewerSettings key={assignment!.id} {...shared} />}
      {shared && step === 'compare' && approved && <CompareSubmissions state={state} lang={lang} actor={actor} assignmentId={assignment!.id} onReport={() => go('report')} />}
      {shared && step === 'report' && <ReportAuditStep key={assignment!.id} {...shared} />}
    </div>
  );
};

interface StepProps {
  state: DemoState;
  lang: Language;
  actor: PersonaId;
  assignment: AssignmentRecord;
  run: Run;
  go: (step: Step) => void;
  onUpdateState: (next: DemoState) => void;
}

const CreateStep: React.FC<
  Pick<Props, 'state' | 'lang' | 'actor' | 'orgId' | 'workspaceType' | 'onUpdateState'> & { run: Run; onCreated: (id: string) => void }
> = ({ state, lang, actor, orgId, workspaceType, run, onCreated }) => {
  const [title, setTitle] = useState('');
  const [externalReference, setExternalReference] = useState('');
  const [text, setText] = useState('');
  const [textName, setTextName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const canManageTor = hasInstitutionalPermission(state, actor, orgId, 'tor.manage');
  const canEditRubric = hasInstitutionalPermission(state, actor, orgId, 'rubric.edit');
  const canExtract = canManageTor && canEditRubric;

  const create = async (manualOnly: boolean) => {
    const created = createTeamEvaluation(state, actor, { orgId, workspaceType, title, externalReference });
    if (created.error) return run(created);
    const id = (created.data as { assignmentId: string }).assignmentId;
    let next = created.nextState;
    if (!manualOnly) {
      let attached: EvaluationResult;
      if (file) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const extracted = await extractTextFromBytes(file.name, bytes);
        attached = attachSourceDocument(next, actor, id, {
          name: file.name,
          category: 'tor',
          format: extracted.format,
          sizeBytes: bytes.byteLength,
          extractionStatus: extracted.status,
          extractionNoteEn: extracted.noteEn,
          extractionNoteFr: extracted.noteFr,
          extractedText: extracted.extractedText,
          sections: extracted.sections,
          truncated: extracted.truncated,
        });
      } else {
        attached = addManualDocumentText(next, actor, id, { name: textName || 'TOR.txt', category: 'tor', text });
      }
      if (attached.error) return run(attached);
      const docId = findAssignment(attached.nextState, id)!.sourceDocuments!.at(-1)!.id;
      const drafted = draftTeamRequirements(attached.nextState, actor, id, [docId]);
      if (drafted.error) return run(drafted);
      next = drafted.nextState;
    }
    run({ nextState: next }, L(lang, 'Evaluation created. Review the requirements.', 'Évaluation créée. Vérifiez les exigences.'));
    onCreated(id);
    return true;
  };

  return (
    <section className={`${card} space-y-3`}>
      <h2 className="text-base font-semibold">{L(lang, 'Create a team evaluation', 'Créer une évaluation d’équipe')}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label>
          <span className={muted}>{L(lang, 'Evaluation name (required)', 'Intitulé de l’évaluation (obligatoire)')}</span>
          <input className={input} required value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label>
          <span className={muted}>{L(lang, 'Your institution’s reference (optional)', 'Référence de votre institution (facultatif)')}</span>
          <input className={input} value={externalReference} onChange={(e) => setExternalReference(e.target.value)} />
        </label>
      </div>
      <p className={muted}>{L(lang, 'A permanent evaluation reference is generated when you create it.', 'Une référence d’évaluation permanente est générée à la création.')}</p>
      {canEditRubric && canManageTor && (
        <>
          <label className="block">
            <span className={muted}>{L(lang, 'Upload the terms of reference (TXT, DOCX, PDF, CSV)', 'Téléverser les termes de référence (TXT, DOCX, PDF, CSV)')}</span>
            <input type="file" accept=".txt,.docx,.pdf,.csv" className="block w-full text-xs" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
          <div>
            <div className="flex flex-wrap gap-2 pb-1">
              {TEAM_SAMPLE_TORS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  className={secondary}
                  onClick={() => {
                    setText(sample.text);
                    setTextName(sample.name);
                    setFile(null);
                  }}
                >
                  {L(lang, sample.en, sample.fr)}
                </button>
              ))}
            </div>
            <label className="block">
              <span className={muted}>{L(lang, 'Or paste the team requirements', 'Ou collez les exigences de l’équipe')}</span>
              <textarea className={`${input} min-h-[140px] py-2 font-mono text-xs`} value={text} onChange={(e) => setText(e.target.value)} />
            </label>
          </div>
        </>
      )}
      {canEditRubric && !canManageTor && (
        <p role="status" data-testid="create-tor-readonly" className={muted}>
          {L(
            lang,
            'Uploading or extracting requirements from a TOR requires the Manage terms of reference permission. You can create the evaluation and enter requirements by hand.',
            'Téléverser ou extraire des exigences à partir d’un TDR exige la permission Gérer les termes de référence. Vous pouvez créer l’évaluation et saisir les exigences à la main.'
          )}
        </p>
      )}
      {!canEditRubric && (
        <p role="status" data-testid="create-evaluation-readonly" className={muted}>
          {L(
            lang,
            'Your access allows creating the evaluation. Requirements must be defined by an authorised member with Edit rubrics access.',
            'Vos accès permettent de créer l’évaluation. Les exigences doivent être définies par un membre autorisé disposant de la permission Modifier les grilles.'
          )}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {canExtract && (
          <button type="button" className={primary} disabled={!file && !text.trim()} onClick={() => void create(false)}>
            {L(lang, 'Create and extract team requirements', 'Créer et extraire les exigences')}
          </button>
        )}
        {canEditRubric ? (
          <button type="button" className={canExtract ? secondary : primary} onClick={() => void create(true)}>
            {L(lang, 'Create and enter requirements by hand', 'Créer et saisir les exigences à la main')}
          </button>
        ) : (
          <button type="button" className={primary} onClick={() => void create(true)}>
            {L(lang, 'Create evaluation', 'Créer l’évaluation')}
          </button>
        )}
      </div>
    </section>
  );
};

const kindLabel = (lang: Language, kind: TeamDraftCriterion['kind']) =>
  kind === 'qualification' ? 'Qualification' : kind === 'registration' ? L(lang, 'Registration', 'Inscription') : L(lang, 'Experience', 'Expérience');

const num = (value: string) => (value.trim() === '' || Number.isNaN(Number(value)) ? null : Number(value));

const RequirementsStep: React.FC<StepProps & { embedded?: boolean }> = ({ state, lang, actor, assignment, run, go, embedded }) => {
  const rubric = getActiveRubric(assignment);
  const draft = assignment.teamDraft;
  const [complianceOnly, setComplianceOnly] = useState(false);
  const [reason, setReason] = useState('');
  // An employer fills positions; the shared record still calls them roles.
  const employer = isEmployer(state, assignment.buyerOrgId);
  const canEdit = hasInstitutionalPermission(state, actor, assignment.buyerOrgId, 'rubric.edit');
  const canApprove = hasInstitutionalPermission(state, actor, assignment.buyerOrgId, 'rubric.approve');

  const save = (next: TeamRequirementDraft) => run(saveTeamDraft(state, actor, assignment.id, next));
  const setRole = (id: string, patch: Partial<TeamDraftRole>) =>
    save({ ...draft!, roles: draft!.roles.map((r) => (r.id === id ? { ...r, ...patch } : r)) });
  const setCriterion = (role: TeamDraftRole, id: string, patch: Partial<TeamDraftCriterion>) =>
    setRole(role.id, { criteria: role.criteria.map((c) => (c.id === id ? { ...c, ...patch } : c)) });

  const manualSource = { docName: L(lang, 'Entered by hand', 'Saisi à la main'), quote: '' };
  const addRole = () => {
    const current = draft ?? { docIds: [], roles: [], scoringNotes: [] };
    save({
      ...current,
      roles: [...current.roles, { id: `role-manual-${assignment.id}-${current.roles.length + 1}-${current.roles.reduce((n, r) => n + r.criteria.length, 0)}`, title: '', weightPoints: null, responsibilities: [], source: manualSource, criteria: [] }],
    });
  };

  if (!draft) {
    return (
      <section className={`${card} space-y-3`}>
        {rubric?.status === 'approved' ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold">
                {L(lang, 'Approved requirements', 'Exigences approuvées')} v{rubric.version}
              </h2>
              <span className="rounded bg-[#ECFDF3] px-2 py-1 text-xs text-[#067647]">{L(lang, 'Locked', 'Verrouillées')}</span>
            </div>
            <p className={muted}>
              {rubric.scoringMode === 'compliance_only'
                ? L(lang, 'Compliance-only: no weights, so no numeric score.', 'Conformité seule : pas de pondération, donc aucune note chiffrée.')
                : L(lang, 'Weighted: reviewers enter scores against the supplied weights.', 'Pondérée : les évaluateurs saisissent les notes selon les pondérations fournies.')}
            </p>
            {rubric.roles.filter((r) => r.kind !== 'firm').map((role) => (
              <div key={role.id} className="rounded border border-[#D9E0E3] p-3">
                <h3 className="text-sm font-semibold">
                  {role.titleEn}
                  {rubric.scoringMode !== 'compliance_only' && role.weightPoints > 0 && ` · ${role.weightPoints} ${L(lang, 'points', 'points')}`}
                </h3>
                {role.responsibilities?.map((r) => (
                  <p key={r} className={muted}>{r}</p>
                ))}
                <ul className="mt-2 space-y-1 text-xs">
                  {rubric.criteria.filter((c) => c.roleId === role.id).map((c) => (
                    <li key={c.id}>
                      <strong>{c.mandatory ? L(lang, 'Mandatory', 'Obligatoire') : L(lang, 'Desirable', 'Souhaitable')}</strong> — {c.titleEn}
                      {c.weightPercent > 0 && ` (${c.weightPercent}%)`}
                      {c.minimumThresholdMonths ? ` · ${L(lang, 'minimum', 'minimum')} ${formatYears(c.minimumThresholdMonths, lang)}` : ''}
                      <span className="text-[#52616B]">
                        {' '}· {L(lang, 'source', 'source')}: {[c.sourceRef.section, c.sourceRef.page].filter(Boolean).join(', ') || L(lang, 'entered by hand', 'saisi à la main')}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <button type="button" className={primary} onClick={() => go('team')}>
                {embedded ? L(lang, 'Find matching candidates', 'Trouver des candidats correspondants') : L(lang, 'Add the proposed team', 'Ajouter l’équipe proposée')}
              </button>
              {canEdit && !assignment.linkedBuyerAssignmentId && (
                <button type="button" className={secondary} onClick={() => run(amendTeamRequirements(state, actor, assignment.id))}>
                  {L(lang, 'Amend (new version)', 'Modifier (nouvelle version)')}
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <p className="text-sm">{L(lang, 'No requirements yet.', 'Aucune exigence pour le moment.')}</p>
            {!canEdit && (
              <p role="status" data-testid="requirements-edit-readonly" className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 text-xs text-[#52616B]">
                {L(lang, 'Read-only: requirements must be defined by an authorised member with Edit rubrics access.', 'Lecture seule : les exigences doivent être définies par un membre autorisé disposant de la permission Modifier les grilles.')}
              </p>
            )}
            {canEdit && (
              <button type="button" className={primary} onClick={addRole}>
                <Plus className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                {employer ? L(lang, 'Add a position', 'Ajouter un poste') : L(lang, 'Add a role', 'Ajouter un rôle')}
              </button>
            )}
          </>
        )}
      </section>
    );
  }

  const weights = hasAnyWeight(draft);
  const issues = teamDraftIssues(draft, complianceOnly);
  return (
    <section className="space-y-3">
      <div className={card}>
        <h2 className="text-base font-semibold">{L(lang, 'Check what was extracted', 'Vérifiez l’extraction')}</h2>
        <p className={muted}>
          {L(
            lang,
            'Correct anything wrong. Blank weights and “Not stated” mean the source did not say; nothing is filled in for you.',
            'Corrigez les erreurs. Une pondération vide ou « Non précisé » signifie que la source ne le dit pas ; rien n’est rempli à votre place.'
          )}
        </p>
        {draft.scoringNotes.length > 0 ? (
          <div className="mt-2 text-xs">
            <strong>{L(lang, 'Scoring rules as supplied', 'Règles de notation fournies')}</strong>
            {draft.scoringNotes.map((n) => (
              <p key={n}>{n}</p>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-xs">{L(lang, 'No scoring rules were supplied.', 'Aucune règle de notation fournie.')}</p>
        )}
      </div>

      {!canEdit && (
        <p role="status" data-testid="requirements-edit-readonly" className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 text-xs text-[#52616B]">
          {L(lang, 'Read-only: changing requirements requires the Edit rubrics permission.', 'Lecture seule : modifier les exigences exige la permission Modifier les grilles.')}
        </p>
      )}
      <fieldset disabled={!canEdit} className="min-w-0 space-y-3 disabled:opacity-60">
      {draft.roles.map((role) => (
        <div key={role.id} className={`${card} space-y-2`}>
          <div className="grid gap-2 sm:grid-cols-[1fr_140px_auto]">
            <label>
              <span className={muted}>{employer ? L(lang, 'Position', 'Poste') : L(lang, 'Role', 'Rôle')}</span>
              <input className={input} defaultValue={role.title} onBlur={(e) => e.target.value !== role.title && setRole(role.id, { title: e.target.value })} />
            </label>
            <label>
              <span className={muted}>{employer ? L(lang, 'Position weight (points)', 'Poids du poste (points)') : L(lang, 'Role weight (points)', 'Poids du rôle (points)')}</span>
              <input
                className={input}
                inputMode="decimal"
                placeholder={L(lang, 'Not stated', 'Non précisé')}
                defaultValue={role.weightPoints ?? ''}
                onBlur={(e) => num(e.target.value) !== role.weightPoints && setRole(role.id, { weightPoints: num(e.target.value) })}
              />
            </label>
            <button type="button" className={`${secondary} self-end`} onClick={() => save({ ...draft, roles: draft.roles.filter((r) => r.id !== role.id) })} aria-label={employer ? L(lang, `Remove position ${role.title}`, `Retirer le poste ${role.title}`) : L(lang, `Remove role ${role.title}`, `Retirer le rôle ${role.title}`)}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <p className={muted}>
            {L(lang, 'Source', 'Source')}: {role.source.docName}
            {role.source.section && ` · ${role.source.section}`}
            {role.source.line && ` · ${L(lang, 'line', 'ligne')} ${role.source.line}`}
          </p>
          <label className="block">
            <span className={muted}>{L(lang, 'Responsibilities (one per line)', 'Responsabilités (une par ligne)')}</span>
            <textarea
              className={`${input} py-1`}
              defaultValue={role.responsibilities.join('\n')}
              onBlur={(e) => e.target.value !== role.responsibilities.join('\n') && setRole(role.id, { responsibilities: e.target.value.split('\n').filter((l) => l.trim()) })}
            />
          </label>

          {role.criteria.map((c) => (
            <div key={c.id} className="space-y-2 rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3">
              <label className="block">
                <span className={muted}>{kindLabel(lang, c.kind)}</span>
                <input
                  className={input}
                  defaultValue={c.text}
                  onBlur={(e) => e.target.value !== c.text && setCriterion(role, c.id, { text: e.target.value, keywords: criterionKeywords(e.target.value) })}
                />
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <label>
                  <span className={muted}>{L(lang, 'Type', 'Type')}</span>
                  <select className={input} value={c.kind} onChange={(e) => setCriterion(role, c.id, { kind: e.target.value as TeamDraftCriterion['kind'] })}>
                    {(['qualification', 'registration', 'experience'] as const).map((k) => (
                      <option key={k} value={k}>{kindLabel(lang, k)}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className={muted}>{L(lang, 'Requirement is', 'L’exigence est')}</span>
                  <select
                    className={input}
                    value={c.mandatory === null ? '' : String(c.mandatory)}
                    onChange={(e) => setCriterion(role, c.id, { mandatory: e.target.value === '' ? null : e.target.value === 'true' })}
                  >
                    <option value="">{L(lang, 'Not stated', 'Non précisé')}</option>
                    <option value="true">{L(lang, 'Mandatory', 'Obligatoire')}</option>
                    <option value="false">{L(lang, 'Desirable', 'Souhaitable')}</option>
                  </select>
                </label>
                <label>
                  <span className={muted}>{L(lang, 'Minimum years', 'Années minimum')}</span>
                  <input
                    key={String(c.months)}
                    className={input}
                    inputMode="decimal"
                    defaultValue={c.months ? monthsAsYears(c.months) : ''}
                    disabled={c.kind !== 'experience'}
                    // Saved only when the text changes, so a displayed rounding never moves the threshold.
                    onBlur={(e) => e.target.value !== e.target.defaultValue && setCriterion(role, c.id, { months: yearsToMonths(e.target.value) })}
                  />
                  {c.kind === 'experience' && ambiguousDuration(c.text) ? <span className="block text-[11px] text-[#93370D]">{L(lang, 'The wording gives more than one duration. The lowest is used; a reviewer must confirm.', 'Le texte donne plusieurs durées. La plus faible est retenue ; un évaluateur doit confirmer.')}</span> : null}
                  {c.kind === 'experience' && c.months ? <span className="block text-[11px] text-[#52616B]">= {formatYears(c.months, lang)}</span> : null}
                </label>
                <label>
                  <span className={muted}>{L(lang, 'Weight %', 'Poids %')}</span>
                  <input
                    className={input}
                    inputMode="decimal"
                    placeholder={L(lang, 'Not stated', 'Non précisé')}
                    defaultValue={c.weightPercent ?? ''}
                    onBlur={(e) => num(e.target.value) !== c.weightPercent && setCriterion(role, c.id, { weightPercent: num(e.target.value) })}
                  />
                </label>
              </div>
              {c.kind === 'experience' && (
                <fieldset className="min-w-0 space-y-1" data-testid="criterion-contribution">
                  <legend className={muted}>{L(lang, 'Contribution asked for (none unless the source says so)', 'Contribution exigée (aucune sauf si la source le dit)')}</legend>
                  <div className="flex flex-wrap gap-x-3 gap-y-1">
                    {CONTRIBUTION_ROLES.map((r) => {
                      // Unset means the wording decides at approval; show what that would be.
                      const chosen = c.contributionRoles ?? requiredContribution(c.text).contributionRoles ?? [];
                      return (
                        <label key={r} className="flex items-center gap-1 text-xs">
                          <input type="checkbox" checked={chosen.includes(r)} onChange={(e) => setCriterion(role, c.id, { contributionRoles: e.target.checked ? [...chosen, r] : chosen.filter((x) => x !== r) })} />
                          {roleLabel(r, lang)}
                        </label>
                      );
                    })}
                  </div>
                  <label className="flex items-center gap-1 text-xs">
                    <input
                      type="checkbox"
                      checked={(c.engagementTypes ?? requiredContribution(c.text).engagementTypes ?? []).includes('consultancy')}
                      onChange={(e) => setCriterion(role, c.id, { engagementTypes: e.target.checked ? ['consultancy'] : [] })}
                    />
                    {L(lang, 'Consultancy engagements only', 'Missions de consultance uniquement')}
                  </label>
                  <label className="flex items-center gap-1 text-xs">
                    <input type="checkbox" checked={Boolean(c.allowRelatedExperience)} onChange={(e) => setCriterion(role, c.id, { allowRelatedExperience: e.target.checked })} />
                    {L(lang, 'The source allows a reviewer to accept related experience', 'La source permet à un évaluateur d’accepter une expérience proche')}
                  </label>
                </fieldset>
              )}
              <label className="block">
                <span className={muted}>{L(lang, 'Terms evidence must match (comma separated)', 'Termes à retrouver dans les preuves (séparés par des virgules)')}</span>
                <input
                  key={c.keywords.join()}
                  className={input}
                  defaultValue={c.keywords.join(', ')}
                  onBlur={(e) => e.target.value !== c.keywords.join(', ') && setCriterion(role, c.id, { keywords: e.target.value.split(',').map((k) => k.trim().toLowerCase()).filter(Boolean) })}
                />
              </label>
              <div className="flex items-start justify-between gap-2">
                <p className={muted}>
                  {L(lang, 'Source', 'Source')}: {c.source.docName}
                  {c.source.section && ` · ${c.source.section}`}
                  {c.source.line && ` · ${L(lang, 'line', 'ligne')} ${c.source.line}`}
                  {c.source.quote && ` — “${c.source.quote}”`}
                </p>
                <button type="button" className="text-xs text-[#B42318]" onClick={() => setRole(role.id, { criteria: role.criteria.filter((x) => x.id !== c.id) })}>
                  {L(lang, 'Remove', 'Retirer')}
                </button>
              </div>
            </div>
          ))}
          <button
            type="button"
            className={secondary}
            onClick={() =>
              setRole(role.id, {
                criteria: [
                  ...role.criteria,
                  { id: `${role.id}-m${role.criteria.length + 1}-${assignment.teamAudit?.length ?? 0}`, kind: 'qualification', text: '', mandatory: null, months: null, keywords: [], weightPercent: null, source: manualSource },
                ],
              })
            }
          >
            <Plus className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
            {L(lang, 'Add a requirement', 'Ajouter une exigence')}
          </button>
        </div>
      ))}

      <button type="button" className={secondary} onClick={addRole}>
        <Plus className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
        {employer ? L(lang, 'Add a position', 'Ajouter un poste') : L(lang, 'Add a role', 'Ajouter un rôle')}
      </button>
      </fieldset>

      <div className={`${card} space-y-2`}>
        <p className="text-xs">
          {weights
            ? L(lang, 'Weights were supplied. Role scores are calculated only from scores reviewers enter.', 'Des pondérations sont fournies. Les notes ne sont calculées qu’à partir des notes saisies par les évaluateurs.')
            : L(lang, 'No weights were supplied. This will be a compliance-only evaluation with no numeric score.', 'Aucune pondération fournie. L’évaluation portera sur la conformité seule, sans note chiffrée.')}
        </p>
        {weights && (
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={complianceOnly} disabled={!canApprove} onChange={(e) => setComplianceOnly(e.target.checked)} />
            {L(lang, 'Ignore weights and assess compliance only', 'Ignorer les pondérations et évaluer la conformité seule')}
          </label>
        )}
        {rubric?.status === 'approved' && (
          <label className="block">
            <span className={muted}>{L(lang, 'Reason for the amendment', 'Motif de la modification')}</span>
            <input className={input} value={reason} disabled={!canApprove} onChange={(e) => setReason(e.target.value)} />
          </label>
        )}
        {issues.length > 0 && (
          <ul className="list-disc pl-5 text-xs text-[#93370D]">
            {Array.from(new Set(issues)).map((i) => (
              <li key={i}>{teamMessage(lang, i, employer)}</li>
            ))}
          </ul>
        )}
        {!canApprove && (
          <p role="status" data-testid="requirements-approve-readonly" className="text-xs text-[#52616B]">
            {L(lang, 'Approving requires the Approve rubrics permission.', 'L’approbation exige la permission Approuver les grilles.')}
          </p>
        )}
        <button
          type="button"
          className={primary}
          disabled={issues.length > 0 || !canApprove}
          onClick={() => {
            const ok = run(
              approveTeamRequirements(state, actor, assignment.id, { complianceOnly, amendmentReason: reason }),
              L(lang, 'Requirements approved and locked.', 'Exigences approuvées et verrouillées.')
            );
            if (ok) go('team');
          }}
        >
          {L(lang, 'Approve and lock requirements', 'Approuver et verrouiller les exigences')}
        </button>
      </div>
    </section>
  );
};

const accessLabel = (lang: Language, access: string): [string, string] => {
  const map: Record<string, [string, string, string]> = {
    public: ['Published passport', 'Passeport publié', 'bg-[#EEF6FA] text-[#176480]'],
    allowed: ['Evaluation permitted by holder', 'Évaluation autorisée par la personne', 'bg-[#ECFDF3] text-[#067647]'],
    unavailable: ['Passport not published', 'Passeport non publié', 'bg-[#FEF2F2] text-[#B42318]'],
    granted: ['Access granted', 'Accès accordé', 'bg-[#ECFDF3] text-[#067647]'],
    submitted: ['Submitted with the bid', 'Soumis avec l’offre', 'bg-[#EEF6FA] text-[#176480]'],
    requested: ['Awaiting the person’s permission', 'En attente de l’autorisation', 'bg-[#FFFAEB] text-[#93370D]'],
    declined: ['Access declined', 'Accès refusé', 'bg-[#FEF2F2] text-[#B42318]'],
    withdrawn: ['Access withdrawn', 'Accès retiré', 'bg-[#FEF2F2] text-[#B42318]'],
    none: ['No access to passport', 'Pas d’accès au passeport', 'bg-[#FEF2F2] text-[#B42318]'],
    no_passport: ['Awaiting Work Passport', 'En attente d’un Passeport de travail', 'bg-[#F2F4F5] text-[#52616B]'],
  };
  const [en, fr, tone] = map[access];
  return [L(lang, en, fr), tone];
};

const Badge: React.FC<{ tone: string; children: React.ReactNode }> = ({ tone, children }) => (
  <span className={`inline-block rounded px-2 py-0.5 text-[11px] font-medium ${tone}`}>{children}</span>
);

/** Explicit evaluate / evaluate again control, shared by the team and matrix screens. */
const EvaluateControl: React.FC<StepProps & { row: TeamMatrixRow }> = ({ state, lang, actor, assignment, run, row }) => {
  const [reason, setReason] = useState('');
  const [ack, setAck] = useState('');
  if (row.access === 'no_passport') return <p className={muted}>{teamMessage(lang, 'work_passport_required')}</p>;
  if (row.access !== 'submitted' && !canRead(row.access)) return <p className="text-xs text-[#B42318]">{teamMessage(lang, 'passport_access_required')}</p>;
  const again = Boolean(row.evaluation || row.stale);
  const notice = reason.trim() ? evidenceNotice(state, assignment.id, row.member.key) : null;
  return (
    <div className="flex flex-wrap items-end gap-2">
      {again && (
        <label className="min-w-[200px] flex-1">
          <span className={muted}>{L(lang, 'Reason for evaluating again', 'Motif de la réévaluation')}</span>
          <input className={input} value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
      )}
      <EvidenceWarning lang={lang} notice={notice} ack={ack} onAck={setAck} />
      <button
        type="button"
        className={primary}
        disabled={Boolean(notice) && ack !== notice!.token}
        onClick={() => run(evaluateTeamMember(state, actor, assignment.id, row.member.key, reason, ack), L(lang, `${row.member.name} evaluated. Matrix updated.`, `${row.member.name} évalué. Matrice mise à jour.`)) && (setReason(''), setAck(''))}
      >
        {again ? L(lang, 'Evaluate again', 'Réévaluer') : L(lang, 'Evaluate', 'Évaluer')} {row.member.name}
      </button>
    </div>
  );
};

const SubmissionPicker: React.FC<{ lang: Language; list: { id: string; bidderNameEn: string }[]; value: string; onChange: (id: string) => void }> = ({ lang, list, value, onChange }) =>
  list.length > 1 ? (
    <label className="block">
      <span className={muted}>{L(lang, 'Submitted team', 'Équipe soumise')}</span>
      <select className={input} value={value || list[0].id} onChange={(e) => onChange(e.target.value)}>
        {list.map((s) => (
          <option key={s.id} value={s.id}>{s.bidderNameEn}</option>
        ))}
      </select>
    </label>
  ) : null;

const TeamStep: React.FC<StepProps> = (props) => {
  const { state, lang, actor, assignment, run, go } = props;
  const [submissionId, setSubmissionId] = useState('');
  const [roleId, setRoleId] = useState('');
  const [query, setQuery] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const matrix = getTeamMatrix(state, actor, assignment.id, submissionId);
  if (!matrix.authorized) return <p role="alert">{teamMessage(lang, matrix.reason)}</p>;
  const fixed = matrix.submissions.length > 0;
  const role = matrix.roles.find((r) => r.role.id === roleId)?.role ?? matrix.roles[0]?.role;
  const results = findTeamCandidates(state, actor, assignment.id, query);
  const procurement = assignment.workspaceType === 'procurement' || !assignment.workspaceType;

  return (
    <section className="space-y-3">
      {fixed && (
        <p className={card}>
          {L(lang, 'This team was formally nominated in a submission. Evaluate it as submitted; members cannot be added or removed here.', 'Cette équipe a été formellement désignée dans une offre. Évaluez-la telle que soumise ; aucun membre ne peut être ajouté ni retiré ici.')}
        </p>
      )}
      <SubmissionPicker lang={lang} list={matrix.submissions} value={submissionId} onChange={setSubmissionId} />

      {!fixed && (
        <div className={`${card} space-y-2`}>
          <h2 className="text-base font-semibold">{L(lang, 'Add a proposed member', 'Ajouter un membre proposé')}</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            <label>
              <span className={muted}>{L(lang, 'Role', 'Rôle')}</span>
              <select className={input} value={role?.id} onChange={(e) => setRoleId(e.target.value)}>
                {matrix.roles.map((r) => (
                  <option key={r.role.id} value={r.role.id}>{r.role.titleEn}</option>
                ))}
              </select>
            </label>
            <label>
              <span className={muted}>{L(lang, 'Search Work Passports by name', 'Chercher un Passeport de travail par nom')}</span>
              <input className={input} type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
          </div>
          <details className="rounded border border-dashed border-[#176480] bg-[#EEF6FA] p-2" data-testid="demo-passports">
            <summary className="cursor-pointer text-xs font-semibold text-[#176480]">{L(lang, 'Walkthrough: fictional demo passports', 'Visite guidée : passeports fictifs')}</summary>
            <p className="mt-1 text-xs">
              {L(
                lang,
                '1. Choose a role and a name. 2. If they already permit evaluation, “Add to role” evaluates them at once. 3. Otherwise request access, switch to that person in the prototype controls and grant it under Requests; they are then added to the role and evaluated. They can withdraw at any time.',
                '1. Choisissez un rôle et un nom. 2. Si la personne autorise déjà l’évaluation, « Ajouter au rôle » l’évalue aussitôt. 3. Sinon, demandez l’accès, passez à cette personne dans les contrôles du prototype et accordez-le sous Demandes ; elle est alors ajoutée au rôle et évaluée. Elle peut se retirer à tout moment.'
              )}
            </p>
            <div className="mt-2 flex flex-col gap-1">
              {DEMO_CANDIDATES.map((d) => (
                <button key={d.id} type="button" className={`${secondary} text-left`} onClick={() => setQuery(d.name)}>
                  {d.name} — {L(lang, d.en, d.fr)}
                </button>
              ))}
            </div>
          </details>
          {procurement && <p className={muted}>{L(lang, 'Type at least three letters. A procuring institution cannot browse passports and reads one only with the person’s permission.', 'Saisissez au moins trois lettres. Une institution acheteuse ne peut pas parcourir les passeports et n’en lit un qu’avec l’autorisation de la personne.')}</p>}
          {results.length === 0 && query.trim().length >= 3 && <p className={muted}>{L(lang, 'No available Work Passport matches. Private passports are never listed.', 'Aucun Passeport de travail disponible. Les passeports privés ne sont jamais listés.')}</p>}
          {results.map((r) => {
            const [label, tone] = accessLabel(lang, r.access);
            const readable = canRead(r.access);
            return (
              <div key={r.personId} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#D9E0E3] p-2">
                <div>
                  <strong className="text-sm">{r.fullName}</strong>
                  <p className={muted}>{r.headline}</p>
                  <Badge tone={tone}>{label}</Badge>
                </div>
                {readable ? (
                  <button type="button" className={primary} onClick={() => run(nominateTeamMember(state, actor, assignment.id, role!.id, r.personId), L(lang, 'Added to the proposed team and evaluated.', 'Ajouté à l’équipe proposée et évalué.'))}>
                    {L(lang, 'Add to role', 'Ajouter au rôle')}
                  </button>
                ) : (
                  <button type="button" className={secondary} disabled={r.access === 'requested'} onClick={() => run(requestPassportAccess(state, actor, assignment.id, r.personId, role!.id), L(lang, `Access requested for ${role!.titleEn}. The person decides in their Requests.`, `Accès demandé pour ${role!.titleEn}. La personne décide dans ses Demandes.`))}>
                    {r.access === 'requested' ? L(lang, 'Requested', 'Demandé') : L(lang, 'Request access', 'Demander l’accès')}
                  </button>
                )}
              </div>
            );
          })}
          <div className="space-y-1 border-t border-[#D9E0E3] pt-2">
            <div className="flex flex-wrap items-end gap-2">
              <label className="min-w-[200px] flex-1">
                <span className={muted}>{L(lang, 'Private passport: ask by the person’s email address', 'Passeport privé : demander par l’adresse électronique de la personne')}</span>
                <input className={input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <button type="button" className={secondary} disabled={!email.trim()} onClick={() => run(invitePrivatePassport(state, actor, assignment.id, role!.id, email), L(lang, 'Request sent. If a Work Passport uses this address, its holder can respond.', 'Demande envoyée. Si un Passeport de travail utilise cette adresse, son titulaire peut répondre.')) && setEmail('')}>
                {L(lang, 'Send private request', 'Envoyer une demande privée')}
              </button>
            </div>
            <p className={muted}>{L(lang, 'You are not told whether a passport exists. Nothing is shown until the holder chooses what to share.', 'Il ne vous est pas indiqué si un passeport existe. Rien n’est affiché tant que la personne n’a pas choisi ce qu’elle partage.')}</p>
            {(assignment.privateInvitations ?? []).map((i) => (
              <p key={`${i.email}-${i.roleId}`} className="text-xs">
                {i.email} · {matrix.roles.find((r) => r.role.id === i.roleId)?.role.titleEn} · {L(lang, 'sent', 'envoyée le')} {i.sentAt}
              </p>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-2 border-t border-[#D9E0E3] pt-2">
            <label className="min-w-[200px] flex-1">
              <span className={muted}>{L(lang, 'Proposed person without a Work Passport (name only)', 'Personne proposée sans Passeport de travail (nom seul)')}</span>
              <input className={input} value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <button type="button" className={secondary} onClick={() => run(addAwaitingPassport(state, actor, assignment.id, role!.id, name)) && setName('')}>
              {L(lang, 'Add as awaiting passport', 'Ajouter en attente de passeport')}
            </button>
          </div>
        </div>
      )}

      {matrix.roles.map(({ role: r, rows }) => (
        <div key={r.id} className={`${card} space-y-2`}>
          <h3 className="text-sm font-semibold">{r.titleEn}</h3>
          {rows.length === 0 && <Badge tone="bg-[#F2F4F5] text-[#52616B]">{L(lang, 'Vacant role', 'Rôle vacant')}</Badge>}
          {rows.map((row) => {
            const [label, tone] = accessLabel(lang, row.access);
            return (
              <div key={row.member.key} className="space-y-2 rounded border border-[#D9E0E3] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm">{row.member.name}</strong>
                    <Badge tone={tone}>{label}</Badge>
                    {row.evaluation && <Badge tone="bg-[#ECFDF3] text-[#067647]">{L(lang, 'Evaluated', 'Évalué')} v{row.evaluation.version}</Badge>}
                  </div>
                  {!fixed && (
                    <button type="button" className="text-xs text-[#B42318]" onClick={() => run(removeTeamMember(state, actor, assignment.id, row.member.key))}>
                      {L(lang, 'Remove', 'Retirer')}
                    </button>
                  )}
                </div>
                <EvaluateControl {...props} row={row} />
              </div>
            );
          })}
        </div>
      ))}
      <button type="button" className={primary} onClick={() => go('matrix')}>
        {L(lang, 'View the evaluation matrix', 'Voir la matrice d’évaluation')}
      </button>
    </section>
  );
};

const FIELD_LABELS: Record<string, [string, string]> = {
  validity: ['Validity', 'Validité'],
  inProgress: ['In progress or not completed', 'En cours ou non terminée'],
  academic: ['Academic qualification', 'Diplôme universitaire'],
  roleTitle: ['Role', 'Poste'],
  organisationName: ['Organisation', 'Organisation'],
  startDate: ['Start', 'Début'],
  endDate: ['End', 'Fin'],
  isOngoing: ['Ongoing', 'En cours'],
  sector: ['Sector', 'Secteur'],
  description: ['Description', 'Description'],
  issuerName: ['Issued by', 'Délivré par'],
  issuedDate: ['Issued', 'Délivré le'],
  expiryDate: ['Expires', 'Expire le'],
  title: ['Title', 'Intitulé'],
  authenticity: ['Authenticity', 'Authenticité'],
};
const fieldValue = (lang: Language, value: unknown) =>
  typeof value === 'boolean' ? (value ? L(lang, 'Yes', 'Oui') : L(lang, 'No', 'Non')) : String(value).replace(/_/g, ' ');

const MatrixCell: React.FC<StepProps & { row: TeamMatrixRow; cell: TeamCell; weighted: boolean }> = ({ state, lang, actor, assignment, run, row, cell, weighted }) => {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<EvidenceAssessmentStatus | ''>('');
  const [rationale, setRationale] = useState('');
  const [score, setScore] = useState('');
  const [ack, setAck] = useState('');
  const notice = open && rationale.trim() ? evidenceNotice(state, assignment.id, row.member.key) : null;
  const scorable = weighted && cell.criterion.weightPercent > 0;
  const gaps = (lang === 'fr' ? cell.result?.gapsFr : cell.result?.gapsEn) ?? [];
  const items = row.evaluation?.snapshot.items.filter((i) => cell.evidence.some((e) => e.refId === i.refId)) ?? [];
  const current = status || (cell.status === 'not_evaluated' ? 'not_evidenced' : cell.status);
  const who = (id: string) => state.people[id as Exclude<PersonaId, 'visitor'>]?.fullName ?? id;

  return (
    <div className="border-t border-[#D9E0E3] py-2 text-left">
      <div className="grid gap-1 md:grid-cols-[2fr_1fr_1fr_2fr_70px_90px] md:items-start md:gap-3">
        <div className="text-xs">
          <strong>{cell.criterion.titleEn}</strong>
          <span className="block text-[#52616B]">
            {cell.criterion.mandatory ? L(lang, 'Mandatory', 'Obligatoire') : L(lang, 'Desirable', 'Souhaitable')}
            {scorable && ` · ${cell.criterion.weightPercent}%`}
          </span>
        </div>
        <div>
          <Badge tone={STATUS_TONE[cell.status] ?? 'bg-[#F2F4F5] text-[#52616B]'}>
            {cell.status === 'not_evaluated' ? L(lang, 'Not evaluated', 'Non évalué') : labelAssessmentStatus(lang, cell.status)}
          </Badge>
          {cell.status !== 'not_evaluated' && (
            <span className="block text-[11px] text-[#52616B]">{cell.decided ? L(lang, 'Reviewer decision', 'Décision de l’évaluateur') : L(lang, 'Suggestion, not reviewed', 'Suggestion, non revue')}</span>
          )}
        </div>
        <div className="text-xs text-[#52616B]">
          {cell.result && cell.result.confidence !== 'none' ? labelEvidenceConfidence(lang, cell.result.confidence) : '—'}
          {cell.result?.qualifyingMonths !== undefined && <span className="block">{formatYears(cell.result.qualifyingMonths, lang)} {L(lang, 'qualifying', 'admissibles')}</span>}
        </div>
        <div className="text-xs text-[#93370D]">{gaps.join(' ') || (cell.result ? <span className="text-[#52616B]">{L(lang, 'No gap noted', 'Aucun écart relevé')}</span> : '—')}</div>
        <div className="text-xs">
          <span className="md:hidden">{L(lang, 'Score', 'Note')}: </span>
          {scorable ? (cell.decision?.score ?? '—') : L(lang, 'n/a', 's.o.')}
        </div>
        <button type="button" className={secondary} aria-expanded={open} onClick={() => setOpen(!open)} disabled={!cell.result}>
          {open ? L(lang, 'Close', 'Fermer') : L(lang, 'Evidence', 'Preuves')}
        </button>
      </div>

      {open && cell.result && (
        <div className="mt-2 space-y-2 rounded bg-[#F8F8F8] p-3 text-xs">
          <p>{lang === 'fr' ? cell.result.rationaleFr : cell.result.rationaleEn}</p>
          {items.length === 0 && <p className="text-[#52616B]">{L(lang, 'No permitted evidence to show.', 'Aucune preuve autorisée à afficher.')}</p>}
          {items.map((item) => (
            <div key={item.key} className="rounded border border-[#D9E0E3] bg-white p-2">
              <strong>{item.label}</strong>
              <span className="block text-[#52616B]">
                {labelEvidenceConfidence(lang, item.verificationSource)} · {item.scope}
              </span>
              <dl className="mt-1">
                {Object.entries(item.fields)
                  .filter(([, v]) => v !== undefined && v !== '' && typeof v !== 'object')
                  .map(([k, v]) => (
                    <div key={k} className="flex gap-1">
                      <dt className="text-[#52616B]">{FIELD_LABELS[k] ? L(lang, ...FIELD_LABELS[k]) : k}:</dt>
                      <dd className="break-words">{fieldValue(lang, v)}</dd>
                    </div>
                  ))}
              </dl>
              <span className="text-[11px] text-[#52616B]">{L(lang, 'Reference', 'Référence')}: {item.refId}{item.versionId && ` (${item.versionId})`}</span>
            </div>
          ))}
          {cell.withheld > 0 && <p className="text-[#B42318]">{L(lang, `${cell.withheld} reference(s) are no longer shared and cannot be opened.`, `${cell.withheld} référence(s) ne sont plus partagées et ne peuvent pas être ouvertes.`)}</p>}

          {!mayReview(state, actor, assignment.id) ? (
            <p className="text-[#52616B]">{L(lang, 'Only an authorised reviewer can record a decision.', 'Seul un évaluateur autorisé peut enregistrer une décision.')}</p>
          ) : (
          <fieldset className="min-w-0 space-y-2">
          <div className="grid gap-2 sm:grid-cols-[200px_1fr]">
            <label>
              <span className={muted}>{L(lang, 'Your decision', 'Votre décision')}</span>
              <select className={input} value={current} onChange={(e) => setStatus(e.target.value as EvidenceAssessmentStatus)}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{labelAssessmentStatus(lang, s)}</option>
                ))}
              </select>
            </label>
            <label>
              <span className={muted}>{L(lang, 'Reason (required)', 'Motif (obligatoire)')}</span>
              <input className={input} value={rationale} onChange={(e) => setRationale(e.target.value)} />
            </label>
          </div>
          {scorable && (
            <label className="block max-w-[200px]">
              <span className={muted}>{L(lang, `Score (0–${cell.criterion.maxPoints})`, `Note (0–${cell.criterion.maxPoints})`)}</span>
              <input className={input} inputMode="decimal" value={score} onChange={(e) => setScore(e.target.value)} />
            </label>
          )}
          <EvidenceWarning lang={lang} notice={notice} ack={ack} onAck={setAck} />
          <button
            type="button"
            className={primary}
            disabled={Boolean(notice) && ack !== notice!.token}
            onClick={() => {
              const done = run(
                recordTeamDecision(state, actor, assignment.id, row.member.key, cell.criterion.id, { status: current as EvidenceAssessmentStatus, rationale, score: scorable ? num(score) : null, acknowledged: ack }),
                L(lang, 'Decision recorded.', 'Décision enregistrée.')
              );
              if (done) {
                setRationale('');
                setAck('');
                setScore('');
                setStatus('');
              }
            }}
          >
            {cell.decided ? L(lang, 'Correct the decision', 'Corriger la décision') : L(lang, 'Record decision', 'Enregistrer la décision')}
          </button>
          </fieldset>
          )}
        </div>
      )}
    </div>
  );
};

const TONE_BY_MANDATORY: Record<string, string> = {
  met: STATUS_TONE.met,
  not_met: STATUS_TONE.not_met,
  review: STATUS_TONE.partly_met,
  not_evaluated: 'bg-[#F2F4F5] text-[#52616B]',
  none: 'bg-[#F2F4F5] text-[#52616B]',
};

const MatrixStep: React.FC<StepProps & { canRemove: boolean }> = (props) => {
  const { state, lang, actor, assignment, run } = props;
  const [submissionId, setSubmissionId] = useState('');
  const [openKey, setOpenKey] = useState('');
  const [filter, setFilter] = useState<MatrixFilter>('all');
  const table = useRef<HTMLDivElement>(null);
  // Where the reader was, so that "Back to matrix" returns there.
  const place = useRef<{ y: number; x: number; key: string } | null>(null);
  const openDetail = (key: string) => {
    place.current = { y: window.scrollY, x: table.current?.scrollLeft ?? 0, key };
    setOpenKey(key);
  };
  useLayoutEffect(() => {
    const from = place.current;
    if (openKey || !from) return;
    place.current = null;
    if (table.current) table.current.scrollLeft = from.x;
    window.scrollTo({ top: from.y, behavior: 'instant' });
    table.current?.querySelector<HTMLButtonElement>(`button[data-member="${CSS.escape(from.key)}"]`)?.focus({ preventScroll: true });
  }, [openKey]);
  const matrix = getTeamMatrix(state, actor, assignment.id, submissionId);
  if (!matrix.authorized) return <p role="alert">{teamMessage(lang, matrix.reason)}</p>;
  const weighted = matrix.rubric?.scoringMode !== 'compliance_only';
  const conflicted = conflictBlock(state, actor, assignment.id);
  const block = reviewerBlock(state, actor, assignment.id);
  const open = matrix.roles.flatMap(({ role, rows }) => rows.map((row) => ({ role, row }))).find((x) => x.row.member.key === openKey);
  const cellClass = 'border border-[#D9E0E3] p-1.5 align-top';
  const employer = isEmployer(state, assignment.buyerOrgId);
  const totals = summariseTeamMatrix(matrix);
  const shown = matrix.roles
    .map((r) => ({ ...r, vacant: !r.rows.length, rows: r.rows.filter((row) => rowMatchesFilter(row, filter)) }))
    .filter((r) => (filter === 'all' ? true : filter === 'vacant' ? r.vacant : r.rows.length > 0));
  const cards: [string, React.ReactNode, string][] = [
    ...(weighted
      ? ([[
          L(lang, 'Weighted points', 'Points pondérés'),
          totals.points === null ? '' : `${totals.points} / ${totals.availableWeight}`,
          totals.points === null
            ? L(lang, 'No position fully scored yet', 'Aucun poste entièrement noté')
            : L(lang, `${totals.scoredPositions} of ${totals.positions} positions scored; unscored and vacant add nothing`, `${totals.scoredPositions} postes notés sur ${totals.positions} ; les postes non notés ou vacants n’ajoutent rien`),
        ]] as [string, React.ReactNode, string][])
      : []),
    [
      L(lang, 'Fully compliant', 'Entièrement conformes'),
      `${totals.fullyCompliant} ${L(lang, 'of', 'sur')} ${totals.nominees}`,
      totals.compliantUnreviewed
        ? L(lang, `${employer ? 'applicants' : 'nominees'} meet every mandatory requirement; ${totals.compliantUnreviewed} not yet reviewed`, `candidats remplissent toutes les exigences ; ${totals.compliantUnreviewed} non revus`)
        : L(lang, `${employer ? 'applicants' : 'nominees'} meet every mandatory requirement`, 'candidats remplissant toutes les exigences obligatoires'),
    ],
    [L(lang, 'Open mandatory gaps', 'Écarts obligatoires'), totals.openGaps, L(lang, `across ${totals.nomineesWithGaps} ${employer ? 'applicant(s)' : 'nominee(s)'}`, `pour ${totals.nomineesWithGaps} candidat(s)`)],
    [L(lang, 'Pending verification', 'Vérifications en attente'), totals.pendingVerification, L(lang, `${employer ? 'applicant(s)' : 'nominee(s)'} waiting for a confirming party`, 'candidat(s) en attente de confirmation')],
    [
      L(lang, 'Vacant positions', 'Postes vacants'),
      `${totals.vacantPositions} ${L(lang, 'of', 'sur')} ${totals.positions}`,
      weighted ? L(lang, `vacant weight ${totals.vacantWeight} of ${totals.availableWeight}`, `poids vacant ${totals.vacantWeight} sur ${totals.availableWeight}`) : L(lang, `positions without ${employer ? 'an applicant' : 'a nominee'}`, 'postes sans candidat'),
    ],
  ];
  const next = !totals.nominees
    ? employer
      ? L(lang, 'No one is shortlisted yet. Add applicants to the shortlist first.', 'Personne n’est encore présélectionné. Ajoutez d’abord des candidatures à la présélection.')
      : assignment.workspaceType === 'procurement'
        ? L(lang, 'No one is proposed yet. Record or receive a submission under “3. Submissions”.', 'Personne n’est encore proposé. Enregistrez ou recevez une offre à l’étape « 3. Offres ».')
      : L(lang, 'No one is proposed yet. Go to “3. Proposed team” and add a candidate to a role.', 'Personne n’est encore proposé. Allez à « 3. Équipe proposée » et ajoutez un candidat à un rôle.')
    : totals.assessedNominees < totals.nominees
      ? L(
          lang,
          `${totals.nominees - totals.assessedNominees} ${employer ? 'applicant(s)' : 'nominee(s)'} have no current assessment and are left out of the totals. View details to see why, then evaluate.`,
          `${totals.nominees - totals.assessedNominees} candidat(s) sans évaluation à jour, exclus des totaux. Voyez les détails pour savoir pourquoi, puis évaluez.`
        )
      : '';

  const exportAs = (format: 'csv' | 'markdown') => {
    const res = exportTeamReport(state, actor, assignment.id, format, submissionId);
    if (!res.ok) return run({ nextState: state, error: res.error });
    download(res.filename!, res.content!, res.mime!);
    return true;
  };

  if (open) {
    return (
      <CandidateDetail
        key={open.row.member.key}
        state={state}
        lang={lang}
        actor={actor}
        assignment={assignment}
        memberKey={open.row.member.key}
        submissionId={submissionId}
        run={run}
        onClose={() => setOpenKey('')}
        banners={
          <>
            {block && <p role="status" className="rounded border border-[#FEDF89] bg-[#FFFAEB] p-2 text-xs text-[#93370D]">{teamMessage(lang, block)}</p>}
          {open.row.stale && <p className="text-xs text-[#93370D]">{L(lang, 'Requirements changed after the last evaluation. Evaluate again.', 'Les exigences ont changé depuis la dernière évaluation. Réévaluez.')}</p>}
          {open.row.changes.includes('baseline_unknown') && (
            <p role="status" data-testid="baseline-unknown" className="rounded border border-[#FEDF89] bg-[#FFFAEB] p-2 text-xs text-[#93370D]">
              {L(lang, 'This evaluation was saved under earlier rules and its education evidence cannot be checked. Evaluate again before relying on it. The earlier results are kept.', 'Cette évaluation a été enregistrée selon des règles antérieures et ses preuves de formation ne peuvent pas être vérifiées. Réévaluez avant de vous y appuyer. Les résultats antérieurs sont conservés.')}
            </p>
          )}
          {open.row.changes.includes('history_unknown') && (
            <p role="status" data-testid="unknown-history" className="rounded border border-[#FEDF89] bg-[#FFFAEB] p-2 text-xs text-[#93370D]">
              {L(lang, 'We can’t confirm the review status for this older evaluation. Evaluate again to record a new baseline before relying on it. The earlier results are kept.', 'Nous ne pouvons pas confirmer le statut de vérification pour cette ancienne évaluation. Réévaluez pour établir une nouvelle référence avant de vous y appuyer. Les résultats antérieurs sont conservés.')}
            </p>
          )}
          {open.row.changes.includes('earlier_rule') && (
            <p role="status" data-testid="earlier-rule" className="rounded border border-[#FEDF89] bg-[#FFFAEB] p-2 text-xs text-[#93370D]">
              {L(lang, 'This evaluation used an earlier evidence rule for education standing. The rule changed; that is not a change made by the holder. Evaluate again before relying on it. The earlier results are kept.', 'Cette évaluation a appliqué une ancienne règle de preuve au statut de la formation. La règle a changé ; ce n’est pas une modification faite par le titulaire. Réévaluez avant de vous y appuyer. Les résultats antérieurs sont conservés.')}
            </p>
          )}
          {open.row.changes.some((c) => !RULE_HOLDS.includes(c)) && (
            <p role="status" className="rounded border border-[#FEDF89] bg-[#FFFAEB] p-2 text-xs text-[#93370D]">
              {open.row.changes.includes('access_lost')
                ? L(lang, 'Permission was withdrawn. Earlier results are kept; the evidence can no longer be opened.', 'L’autorisation a été retirée. Les résultats antérieurs sont conservés ; les preuves ne peuvent plus être ouvertes.')
                : `${L(lang, 'Records changed since this evaluation:', 'Des éléments ont changé depuis cette évaluation :')} ${open.row.changes.filter((c) => !RULE_HOLDS.includes(c)).map((c) => (c === 'withheld' ? L(lang, 'one item no longer shared', 'un élément n’est plus partagé') : c)).join('; ')}`}
            </p>
          )}
            {open.row.access === 'no_passport' ? (
              <p className={muted}>{teamMessage(lang, 'work_passport_required')}</p>
            ) : (
              mayReview(state, actor, assignment.id) && (!open.row.evaluation || open.row.changes.length > 0) && <EvaluateControl {...props} row={open.row} />
            )}
          </>
        }
        requirements={
          <div className={card}>
            <div className="hidden grid-cols-[2fr_1fr_1fr_2fr_70px_90px] gap-3 pb-1 text-[11px] font-medium text-[#52616B] md:grid">
              <span>{L(lang, 'Requirement', 'Exigence')}</span>
              <span>{L(lang, 'Result', 'Résultat')}</span>
              <span>{L(lang, 'Verification', 'Vérification')}</span>
              <span>{L(lang, 'Evidence gaps', 'Écarts de preuve')}</span>
              <span>{L(lang, 'Score', 'Note')}</span>
              <span />
            </div>
            {open.row.cells.map((cell) => (
              <MatrixCell key={`${open.row.member.key}-${cell.criterion.id}`} {...props} row={open.row} cell={cell} weighted={weighted} />
            ))}
          </div>
        }
      />
    );
  }

  return (
    <section className="space-y-3">
      <div className={`${card} flex flex-wrap items-center justify-between gap-2`}>
        <div>
          <h2 className="text-base font-semibold">{employer ? L(lang, 'Applicant assessment matrix', 'Matrice d’évaluation des candidatures') : L(lang, 'Team Evaluation Matrix', 'Matrice d’évaluation de l’équipe')}</h2>
          <p className={muted}>
            {assignment.reference} · {L(lang, 'Requirements', 'Exigences')} v{matrix.rubric!.version} ·{' '}
            {weighted ? L(lang, 'weighted', 'pondérée') : L(lang, 'compliance only, no numeric score', 'conformité seule, sans note chiffrée')}
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" className={secondary} disabled={Boolean(conflicted)} onClick={() => exportAs('csv')}>
            <Download className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />CSV
          </button>
          <button type="button" className={secondary} disabled={Boolean(conflicted)} onClick={() => exportAs('markdown')}>
            <Download className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
            {L(lang, 'Report', 'Rapport')}
          </button>
        </div>
      </div>
      {block && !conflicted && <p role="status" className="rounded border border-[#FEDF89] bg-[#FFFAEB] p-3 text-xs text-[#93370D]">{teamMessage(lang, block)}</p>}
      <SubmissionPicker lang={lang} list={matrix.submissions} value={submissionId} onChange={(id) => { setSubmissionId(id); setOpenKey(''); }} />

      <div className="grid grid-cols-2 gap-2 lg:grid-cols-5" data-testid="matrix-summary">
        {cards.map(([title, value, note]) => (
          <div key={title} className="rounded-lg border border-[#D9E0E3] bg-white p-3">
            <p className="text-[11px] text-[#52616B]">{title}</p>
            <p className="min-h-[28px] text-lg font-semibold text-[#101820]">{value}</p>
            <p className="text-[11px] text-[#52616B]">{note}</p>
          </div>
        ))}
      </div>
      {totals.comparedPositions > 0 && <p className={muted}>{L(lang, 'A position with several candidates adds no points until only one remains: nothing is chosen for you.', 'Un poste avec plusieurs candidats n’ajoute aucun point tant qu’il en reste plus d’un : rien n’est choisi à votre place.')}</p>}
      {next && <p role="status" className="rounded border border-[#FEDF89] bg-[#FFFAEB] p-3 text-xs text-[#93370D]">{next}</p>}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={L(lang, 'Filter the matrix', 'Filtrer la matrice')}>
        {([
          ['all', 'All', 'Tous'],
          ['vacant', 'Vacant', 'Vacants'],
          ['gaps', 'Has gaps', 'Avec écarts'],
          ['pending', 'Pending verification', 'Vérification en attente'],
          ['compliant', 'Fully compliant', 'Entièrement conformes'],
        ] as const).map(([id, en, fr]) => (
          <button key={id} type="button" className={filter === id ? primary : secondary} aria-pressed={filter === id} onClick={() => setFilter(id)}>
            {L(lang, en, fr)}
          </button>
        ))}
      </div>
      {filter !== 'all' && <p className={muted}>{L(lang, 'The filter changes only what is listed. Totals and exports cover the whole team.', 'Le filtre ne change que la liste. Les totaux et les exports couvrent toute l’équipe.')}</p>}
      {shown.length === 0 && <p className={card}>{L(lang, 'Nothing matches this filter.', 'Aucun élément ne correspond à ce filtre.')}</p>}

      <div ref={table} className="overflow-x-auto rounded-lg border border-[#D9E0E3] bg-white" data-testid="matrix-table" tabIndex={0} role="region" aria-label={L(lang, 'Evaluation matrix table', 'Tableau de la matrice d’évaluation')}>
        <table className="w-full min-w-[640px] border-collapse text-left text-xs">
          <thead className="bg-[#F2F4F5] text-[11px] text-[#52616B]">
            <tr>
              {[
                L(lang, 'Role', 'Rôle'),
                L(lang, 'Weight', 'Poids'),
                L(lang, 'Candidate', 'Candidat'),
                L(lang, 'Mandatory compliance', 'Conformité obligatoire'),
                L(lang, 'Evidence', 'Preuves'),
                L(lang, 'Score', 'Note'),
                L(lang, 'Weighted score', 'Note pondérée'),
                L(lang, 'Actions', 'Actions'),
              ].map((h) => (
                <th key={h} scope="col" className={`${cellClass} font-medium`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map(({ role, rows, awaiting }) => {
              const weight = weighted && role.weightPoints > 0 ? role.weightPoints : '';
              if (!rows.length) {
                return (
                  <tr key={role.id}>
                    <th scope="row" className={`${cellClass} font-semibold`}>{role.titleEn}</th>
                    <td className={cellClass}>{weight}</td>
                    <td className={cellClass}>
                      <Badge tone="bg-[#F2F4F5] text-[#52616B]">{L(lang, 'Vacant', 'Vacant')}</Badge>
                      {awaiting.map((who) => (
                        <span key={who} className="mt-1 block break-all text-[11px] text-[#93370D]">{L(lang, 'Awaiting access', 'Accès en attente')}: {who}</span>
                      ))}
                    </td>
                    <td className={cellClass} />
                    <td className={cellClass} />
                    <td className={cellClass} />
                    <td className={cellClass} />
                    <td className={cellClass} />
                  </tr>
                );
              }
              return rows.map((row) => {
                const [label, tone] = accessLabel(lang, row.access);
                return (
                  <tr key={row.member.key}>
                    <th scope="row" className={`${cellClass} font-semibold`}>{role.titleEn}</th>
                    <td className={cellClass}>{weight}</td>
                    <td className={cellClass}>
                      <strong className="block">{row.member.name}</strong>
                      <Badge tone={tone}>{label}</Badge>
                    </td>
                    <td className={cellClass}>
                      {row.member.hasPassport && (
                        <>
                          <Badge tone={TONE_BY_MANDATORY[row.mandatory.status]}>{mandatoryText(row, lang)}</Badge>
                          {row.evaluation && !row.mandatory.reviewed && row.mandatory.status !== 'not_evaluated' && <span className="block text-[11px] text-[#52616B]">{L(lang, 'Suggestion, not reviewed', 'Suggestion, non revue')}</span>}
                          {(row.stale || row.changes.length > 0) && <span className="block text-[11px] text-[#93370D]">{onlyRuleHold(row.changes) ? L(lang, 'Evaluate again', 'Réévaluer') : L(lang, 'Changed: evaluate again', 'Modifié : réévaluer')}</span>}
                        </>
                      )}
                    </td>
                    <td className={cellClass}>{evidenceText(row, lang)}</td>
                    <td className={cellClass}>{row.score}</td>
                    <td className={cellClass}>
                      {row.weightedScore}
                      {row.weightedScore !== null && (row.stale || row.changes.length > 0) && <span className="block text-[11px] text-[#93370D]">{L(lang, 'Not counted in totals', 'Non compté dans les totaux')}</span>}
                    </td>
                    <td className={cellClass}>
                      <button
                        type="button"
                        className={secondary}
                        data-member={row.member.key}
                        aria-label={`${L(lang, 'View details', 'Voir les détails')}: ${row.member.name} — ${role.titleEn}`}
                        onClick={() => openDetail(row.member.key)}
                      >
                        {L(lang, 'View details', 'Voir les détails')}
                      </button>
                      {props.canRemove && !conflicted && !row.member.submitted && (
                        <button type="button" className="ml-2 text-xs text-[#B42318]" onClick={() => run(removeTeamMember(state, actor, assignment.id, row.member.key))}>
                          {L(lang, 'Remove', 'Retirer')}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              });
            })}
          </tbody>
        </table>
      </div>


      <details className={card}>
        <summary className="cursor-pointer text-sm font-semibold">{L(lang, 'Audit history', 'Historique d’audit')}</summary>
        {(matrix.assignment.teamAudit ?? []).map((a, i) => (
          <p key={i} className={muted}>
            {a.at} · {state.people[a.byPersonId as Exclude<PersonaId, 'visitor'>]?.fullName ?? a.byPersonId} · {a.action.replace(/_/g, ' ')} · {a.detail}{a.evidenceAcknowledged && ` · ${L(lang, `evidence change acknowledged (${a.evidenceAcknowledged.withdrawn} withdrawn, ${a.evidenceAcknowledged.superseded} superseded)`, `changement de preuve reconnu (${a.evidenceAcknowledged.withdrawn} retirée(s), ${a.evidenceAcknowledged.superseded} remplacée(s))`)}`}
          </p>
        ))}
      </details>
    </section>
  );
};

const ReviewerSettings: React.FC<StepProps> = ({ state, lang, actor, assignment, run }) => {
  const [note, setNote] = useState('');
  const [person, setPerson] = useState('');
  const [seat, setSeat] = useState('');
  const [replacement, setReplacement] = useState('');
  const [reason, setReason] = useState('');
  const mine = assignment.panel.find((p) => p.personId === actor && p.status === 'assigned');
  const conflicted = conflictBlock(state, actor, assignment.id);
  // An agency member given panel management acts for others, and cannot seat themselves.
  const delegated = actsByDelegation(state, actor, assignment, getAssignmentRole(state, actor, assignment));
  const manages = delegated || assignment.ownerPersonId === actor || mine?.panelRole === 'chair';
  const mayManagePanel = hasInstitutionalPermission(state, actor, assignment.buyerOrgId, 'panel.manage');
  const canReassign = mayManagePanel && !conflicted && (manages || mine?.panelRole === 'approver');
  const [newRole, setNewRole] = useState<'chair' | 'evaluator' | 'approver'>('evaluator');
  const active = assignment.panel.filter((p) => p.status === 'assigned');
  const members = Object.keys(state.people).filter(
    (id) => !(delegated && id === actor) && !active.some((p) => p.personId === id) && getInstitutionMemberships(state, id as PersonaId).some((m) => m.orgId === assignment.buyerOrgId && m.authorityStatus === 'active')
  );
  const fullName = (id: PersonaId) => state.people[id as Exclude<PersonaId, 'visitor'>]?.fullName ?? id;
  // Without management rights, or once conflicted, a reviewer may only act on their own seat.
  const recusable = manages && mayManagePanel && !conflicted ? active : active.filter((p) => p.personId === actor);
  const seats = canReassign ? assignment.panel.filter((p) => p.status !== 'replaced') : recusable;
  const chosen = seats.find((p) => p.personId === seat);
  const canRecuse = recusable.some((p) => p.personId === seat);
  const canHandOver = canReassign && Boolean(chosen) && seat !== actor;
  const rubric = getActiveRubric(assignment);
  const done = () => {
    setSeat('');
    setReplacement('');
    setReason('');
  };
  const options = (ids: string[]) => ids.map((id) => <option key={id} value={id}>{fullName(id as PersonaId)}</option>);

  return (
    <section className="space-y-3">
      <div className={`${card} space-y-3`}>
        <h2 className="text-base font-semibold">{L(lang, 'Reviewers and conflicts of interest', 'Évaluateurs et conflits d’intérêts')}</h2>
        <ul className="list-disc space-y-1 pl-5 text-xs text-[#52616B]">
          <li>{L(lang, 'The evaluation owner or chair assigns reviewers from your institution.', 'Le responsable ou le président désigne les évaluateurs de votre institution.')}</li>
          <li>{L(lang, 'Each assigned reviewer declares whether they have a conflict before evaluating.', 'Chaque évaluateur désigné déclare tout conflit avant d’évaluer.')}</li>
          <li>{L(lang, 'A declared conflict or recusal stops that person changing requirements, nominees, assessments or approvals, and exporting. It stays even if their seat is handed over. You cannot choose your own replacement: another owner, chair or approver does that, so name one before it is needed.', 'Un conflit déclaré ou une récusation empêche la personne de modifier les exigences, les candidats, les évaluations ou les approbations, et d’exporter. Cela reste vrai si son siège est confié à un autre. Nul ne choisit son remplaçant : un autre responsable, président ou approbateur le fait ; désignez-en un à l’avance.')}</li>
        </ul>
        {assignment.panel.length === 0 && <p className={muted}>{L(lang, 'No reviewers assigned yet.', 'Aucun évaluateur désigné.')}</p>}
        {assignment.panel.map((p) => (
          <p key={p.id} className="text-xs">
            <strong>{fullName(p.personId)}</strong> · {labelReviewerRole(lang, p.panelRole)} ·{' '}
            {p.status === 'recused'
              ? L(lang, 'Recused', 'Récusé')
              : p.status === 'replaced'
                ? L(lang, 'Replaced', 'Remplacé')
                : p.conflictDeclaration
                  ? p.conflictDeclaration.hasConflict
                    ? L(lang, 'Conflict declared', 'Conflit déclaré')
                    : L(lang, 'No conflict declared', 'Aucun conflit déclaré')
                  : L(lang, 'Declaration pending', 'Déclaration en attente')}
            {p.recusalReason && ` — ${p.recusalReason}`}
          </p>
        ))}
        {manages && mayManagePanel && !conflicted && members.length > 0 && (
          <div className="flex flex-wrap items-end gap-2">
            <label className="min-w-[200px] flex-1">
              <span className={muted}>{L(lang, 'Add a reviewer', 'Ajouter un évaluateur')}</span>
              <select className={input} value={person} onChange={(e) => setPerson(e.target.value)}>
                <option value="">—</option>
                {options(members)}
              </select>
            </label>
            {assignment.panel.length > 0 && (
              <label>
                <span className={muted}>{L(lang, 'Reviewer role', 'Rôle d’évaluateur')}</span>
                <select className={input} value={newRole} onChange={(e) => setNewRole(e.target.value as typeof newRole)}>
                  {(['evaluator', 'chair', 'approver'] as const).map((r) => (
                    <option key={r} value={r}>{labelReviewerRole(lang, r)}</option>
                  ))}
                </select>
              </label>
            )}
            <button type="button" className={secondary} disabled={!person} onClick={() => run(assignPanelMember(state, actor, assignment.id, person as PersonaId, assignment.panel.length ? newRole : 'chair')) && setPerson('')}>
              {L(lang, 'Assign', 'Désigner')}
            </button>
          </div>
        )}
        {mine && (
          <div className="space-y-2 border-t border-[#D9E0E3] pt-3">
            <label className="block">
              <span className={muted}>{L(lang, 'Your declaration note (required if you have a conflict)', 'Note de déclaration (obligatoire en cas de conflit)')}</span>
              <input className={input} value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={primary} disabled={Boolean(conflicted)} onClick={() => {
                const declared = declareConflict(state, actor, assignment.id, false, note);
                run(declared.error ? declared : processPendingEvaluations(declared.nextState, actor, assignment.id), L(lang, 'Declaration recorded.', 'Déclaration enregistrée.'));
              }}>
                {L(lang, 'I have no conflict', 'Je n’ai aucun conflit')}
              </button>
              <button type="button" className={secondary} onClick={() => run(declareConflict(state, actor, assignment.id, true, note), L(lang, 'Conflict recorded.', 'Conflit enregistré.'))}>
                {L(lang, 'I have a conflict', 'J’ai un conflit')}
              </button>
            </div>
          </div>
        )}
        {mine && !conflicted && !active.some((p) => p.personId !== actor && !p.conflictDeclaration?.hasConflict && (p.panelRole === 'chair' || p.panelRole === 'approver')) && assignment.ownerPersonId === actor && (
          <p role="note" className="rounded border border-[#FEDF89] bg-[#FFFAEB] p-2 text-xs text-[#93370D]">
            {L(
              lang,
              'No one else can appoint a replacement for you. Add another chair or approver now: if you declare a conflict or recuse first, this evaluation cannot continue.',
              'Personne d’autre ne peut désigner votre remplaçant. Ajoutez dès maintenant un autre président ou approbateur : si vous déclarez un conflit ou vous récusez avant, cette évaluation ne pourra pas continuer.'
            )}
          </p>
        )}
        {seats.length > 0 && (
          <div className="space-y-2 border-t border-[#D9E0E3] pt-3">
            <h3 className="text-sm font-semibold">{L(lang, 'Recuse or reassign', 'Récuser ou réattribuer')}</h3>
            <div className="grid gap-2 sm:grid-cols-3">
              <label>
                <span className={muted}>{L(lang, 'Reviewer', 'Évaluateur')}</span>
                <select className={input} value={seat} onChange={(e) => setSeat(e.target.value)}>
                  <option value="">—</option>
                  {options(seats.map((p) => p.personId))}
                </select>
              </label>
              <label>
                <span className={muted}>{L(lang, 'Replacement (for reassignment)', 'Remplaçant (pour réattribuer)')}</span>
                <select className={input} value={replacement} onChange={(e) => setReplacement(e.target.value)}>
                  <option value="">—</option>
                  {options(members)}
                </select>
              </label>
              <label>
                <span className={muted}>{L(lang, 'Reason (required)', 'Motif (obligatoire)')}</span>
                <input className={input} value={reason} onChange={(e) => setReason(e.target.value)} />
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={secondary} disabled={!canRecuse} onClick={() => run(recuseReviewer(state, actor, assignment.id, seat as PersonaId, reason), L(lang, 'Recusal recorded.', 'Récusation enregistrée.')) && done()}>
                {L(lang, 'Recuse', 'Récuser')}
              </button>
              <button type="button" className={secondary} disabled={!canHandOver || !replacement} onClick={() => run(reassignReviewer(state, actor, assignment.id, seat as PersonaId, replacement as PersonaId, reason), L(lang, 'Seat reassigned.', 'Siège réattribué.')) && done()}>
                {L(lang, 'Reassign', 'Réattribuer')}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className={`${card} space-y-2`}>
        <h2 className="text-base font-semibold">{L(lang, 'Approved evaluation rules', 'Règles d’évaluation approuvées')}</h2>
        {rubric?.status === 'approved' ? (
          <>
            <p className="text-xs">
              v{rubric.version} · {L(lang, 'approved', 'approuvée le')} {rubric.approvedAt} · {fullName(rubric.approvedBy!)} ·{' '}
              {rubric.scoringMode === 'compliance_only' ? L(lang, 'compliance only, no numeric score', 'conformité seule, sans note chiffrée') : L(lang, 'weighted', 'pondérée')}
            </p>
            <ul className="list-disc space-y-1 pl-5 text-xs text-[#52616B]">
              <li>{L(lang, 'Experience counts calendar months; overlapping periods count once. Year-only dates are left for a reviewer.', 'L’expérience compte des mois civils ; les chevauchements ne comptent qu’une fois. Les dates à l’année seule sont laissées à un évaluateur.')}</li>
              <li>{L(lang, 'Degree requirements need an academic degree of the stated level; unclear titles go to review.', 'Les exigences de diplôme demandent un diplôme universitaire du niveau indiqué ; les intitulés ambigus sont examinés.')}</li>
              <li>{rubric.scoringMode === 'compliance_only' ? L(lang, 'No weights: no score is calculated.', 'Sans pondération : aucune note calculée.') : L(lang, 'Role score is the weighted sum of reviewer scores; weighted score applies the role weight.', 'La note du rôle est la somme pondérée des notes saisies ; la note pondérée applique le poids du rôle.')}</li>
            </ul>
            {rubric.roles.filter((r) => r.kind !== 'firm').map((r) => (
              <div key={r.id} className="text-xs">
                <strong>{r.titleEn}{r.weightPoints > 0 && ` · ${r.weightPoints} points`}</strong>
                <ul className="list-disc pl-5">
                  {rubric.criteria.filter((c) => c.roleId === r.id).map((c) => (
                    <li key={c.id}>{c.mandatory ? L(lang, 'Mandatory', 'Obligatoire') : L(lang, 'Desirable', 'Souhaitable')} — {c.titleEn}{c.weightPercent > 0 && ` (${c.weightPercent}%)`}</li>
                  ))}
                </ul>
              </div>
            ))}
            {rubric.amendments.map((a) => (
              <p key={a.id} className={muted}>v{a.versionFrom} → v{a.versionTo} · {a.createdAt} · {a.reason}</p>
            ))}
          </>
        ) : (
          <p className={muted}>{L(lang, 'No requirements approved yet.', 'Aucune exigence approuvée.')}</p>
        )}
      </div>
    </section>
  );
};

const OUTSTANDING_TEXT: Record<OutstandingItem['kind'], [string, string]> = {
  vacant: ['Position vacant', 'Poste vacant'],
  no_passport: ['Awaiting Work Passport', 'En attente d’un Passeport de travail'],
  not_evaluated: ['Not evaluated', 'Non évalué'],
  reassess: ['Evidence or requirements changed: evaluate again', 'Preuves ou exigences modifiées : réévaluer'],
  earlier_rules: ['Saved under earlier evidence rules: evaluate again', 'Enregistrée selon d’anciennes règles de preuve : réévaluer'],
  unknown_history: ['Review status of an older evaluation can’t be confirmed: evaluate again', 'Statut de vérification d’une ancienne évaluation non confirmable : réévaluer'],
  undecided_mandatory: ['Mandatory requirement awaiting a reviewer decision', 'Exigence obligatoire en attente d’une décision'],
  pending_verification: ['Waiting for verification', 'En attente de vérification'],
};

const ReportAuditStep: React.FC<StepProps> = (props) => {
  const { state, lang, actor, assignment, run } = props;
  const [submissionId, setSubmissionId] = useState('');
  const [ack, setAck] = useState('');
  const [note, setNote] = useState('');
  const [preview, setPreview] = useState<{ title: string; content: string } | null>(null);
  const matrix = getTeamMatrix(state, actor, assignment.id, submissionId);
  if (!matrix.authorized) return <p role="alert">{teamMessage(lang, matrix.reason)}</p>;
  const totals = summariseForReport(matrix);
  const outstanding = outstandingItems(matrix);
  const notice = note.trim() ? evidenceNotice(state, assignment.id) : null;
  const block = approvalBlock(state, actor, assignment.id, submissionId);
  const who = (id: string) => state.people[id as Exclude<PersonaId, 'visitor'>]?.fullName ?? id;
  const rows = matrix.roles.flatMap(({ role, rows: r }) => r.map((row) => ({ role, row })));
  const decisions = rows
    .flatMap(({ row }) => row.cells.flatMap((c) => c.history.map((d) => ({ d, label: `${row.member.name} · ${c.criterion.titleEn}` }))))
    .sort((a, b) => a.d.updatedAt.localeCompare(b.d.updatedAt));
  const draftReport = previewTeamReport(state, actor, assignment.id, submissionId);
  const mayExport = exportTeamReport(state, actor, assignment.id, 'markdown', submissionId).ok;
  const exportAs = (format: 'csv' | 'markdown') => {
    const res = exportTeamReport(state, actor, assignment.id, format, submissionId);
    if (!res.ok) return run({ nextState: state, error: res.error });
    download(res.filename!, res.content!, res.mime!);
    return true;
  };

  return (
    <div className="space-y-3" data-testid="report-audit">
      <SubmissionPicker lang={lang} list={matrix.submissions} value={submissionId} onChange={(id) => { setSubmissionId(id); setPreview(null); }} />
      <section className={`${card} space-y-1`}>
        <h2 className="text-base font-semibold">{L(lang, 'Evaluation summary', 'Synthèse de l’évaluation')}</h2>
        <p className="text-xs">{assignment.reference} · {lang === 'fr' ? assignment.titleFr : assignment.titleEn}</p>
        {matrix.rubric ? (
          <p className="text-xs">
            {totals.nominees} {L(lang, 'candidate(s)', 'candidat(s)')} · {totals.fullyCompliant} {L(lang, 'fully compliant', 'entièrement conformes')} · {totals.openGaps} {L(lang, 'open mandatory gap(s)', 'écart(s) obligatoire(s)')} · {totals.vacantPositions} {L(lang, 'vacant position(s)', 'poste(s) vacant(s)')}
            {totals.points !== null && ` · ${totals.points} / ${totals.availableWeight} ${L(lang, 'weighted points', 'points pondérés')}`}
          </p>
        ) : (
          <p className={muted}>{L(lang, 'No requirements approved yet.', 'Aucune exigence approuvée.')}</p>
        )}
      </section>

      <ReviewerSettings {...props} />

      <section className={`${card} space-y-1`}>
        <h2 className="text-base font-semibold">{L(lang, 'Outstanding requirements and verifications', 'Exigences et vérifications en suspens')}</h2>
        {!matrix.rubric || outstanding.length === 0 ? (
          <p className={muted}>{L(lang, 'Nothing outstanding.', 'Rien en suspens.')}</p>
        ) : (
          outstanding.map((o, i) => (
            <p key={i} className="text-xs">
              <strong>{o.nameOrRole}</strong> — {L(lang, ...OUTSTANDING_TEXT[o.kind])}{o.detail && `: ${o.detail}`}
            </p>
          ))
        )}
      </section>

      <section className={`${card} space-y-1`}>
        <h2 className="text-base font-semibold">{L(lang, 'Evidence changes and reassessment', 'Changements de preuves et réévaluation')}</h2>
        {rows.length === 0 && <p className={muted}>{L(lang, 'No candidates yet.', 'Aucun candidat pour le moment.')}</p>}
        {rows.map(({ row }) => (
          <p key={row.member.key} className="text-xs">
            <strong>{row.member.name}</strong> —{' '}
            {row.stale
              ? L(lang, 'Requirements changed: evaluate again', 'Exigences modifiées : réévaluer')
              : row.changes.includes('access_lost')
                ? L(lang, 'Permission withdrawn: earlier results kept, evidence closed', 'Autorisation retirée : résultats conservés, preuves fermées')
                : onlyRuleHold(row.changes)
                  ? row.changes.includes('baseline_unknown')
                    ? L(lang, 'Older evaluation cannot be checked: evaluate again', 'Ancienne évaluation non vérifiable : réévaluer')
                    : L(lang, 'Saved under an earlier evidence rule: evaluate again', 'Enregistrée selon une ancienne règle de preuve : réévaluer')
                : row.changes.length
                  ? L(lang, 'Evidence changed: evaluate again', 'Preuves modifiées : réévaluer')
                  : row.evaluation
                    ? L(lang, `Current: evaluation v${row.evaluation.version} of ${row.evaluation.evaluatedAt}`, `À jour : évaluation v${row.evaluation.version} du ${row.evaluation.evaluatedAt}`)
                    : L(lang, 'Not evaluated', 'Non évalué')}
          </p>
        ))}
      </section>

      <section className={`${card} space-y-1`}>
        <h2 className="text-base font-semibold">{L(lang, 'Decision history', 'Historique des décisions')}</h2>
        {decisions.length === 0 && <p className={muted}>{L(lang, 'No reviewer decision yet.', 'Aucune décision pour le moment.')}</p>}
        {decisions.map(({ d, label }) => (
          <p key={d.id} className="text-xs">
            {d.updatedAt} · {who(d.reviewerId)} · {label} · {labelAssessmentStatus(lang, d.status)}
            {d.score !== null && ` · ${d.score}`} — {reasonText(d.rationale, lang)}
          </p>
        ))}
      </section>

      <section className={`${card} space-y-2`}>
        <h2 className="text-base font-semibold">{L(lang, 'Approval', 'Approbation')}</h2>
        {(matrix.assignment.teamReports ?? []).map((r) => (
          <div key={r.version} className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span>v{r.version} · {r.approvedAt} · {who(r.approvedBy)} — {r.note}</span>
            <button
              type="button"
              className={secondary}
              onClick={() => {
                const old = readApprovedReport(state, actor, assignment.id, r.version);
                if (old) setPreview({ title: `v${r.version}${old.restricted ? L(lang, ' — evidence detail withheld: permission withdrawn', ' — détail des preuves masqué : autorisation retirée') : ''}`, content: old.content });
              }}
            >
              {L(lang, 'Open approved report', 'Ouvrir le rapport approuvé')}
            </button>
          </div>
        ))}
        {block ? (
          <p className="text-xs text-[#93370D]">{teamMessage(lang, block)}</p>
        ) : (
          <div className="flex flex-wrap items-end gap-2">
            <label className="min-w-[200px] flex-1">
              <span className={muted}>{L(lang, 'Reason for approval (required)', 'Motif de l’approbation (obligatoire)')}</span>
              <input className={input} value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
            <EvidenceWarning lang={lang} notice={notice} ack={ack} onAck={setAck} />
            <button type="button" className={primary} disabled={Boolean(notice) && ack !== notice!.token} onClick={() => run(approveTeamEvaluation(state, actor, assignment.id, note, submissionId || undefined, ack), L(lang, 'Evaluation approved.', 'Évaluation approuvée.')) && (setNote(''), setAck(''))}>
              {L(lang, 'Approve evaluation', 'Approuver l’évaluation')}
            </button>
          </div>
        )}
      </section>

      <section className={`${card} space-y-2`}>
        <h2 className="text-base font-semibold">{L(lang, 'Report preview and exports', 'Aperçu du rapport et exports')}</h2>
        {draftReport.ok ? (
          <div className="flex flex-wrap gap-2">
            <button type="button" className={secondary} onClick={() => setPreview({ title: L(lang, 'Current draft', 'Projet actuel'), content: draftReport.content! })}>
              {L(lang, 'Preview report', 'Aperçu du rapport')}
            </button>
            <button type="button" className={secondary} hidden={!mayExport} onClick={() => exportAs('csv')}>
              <Download className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />CSV
            </button>
            <button type="button" className={secondary} hidden={!mayExport} onClick={() => exportAs('markdown')}>
              <Download className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />{L(lang, 'Report', 'Rapport')}
            </button>
          </div>
        ) : (
          <p className={muted}>{teamMessage(lang, draftReport.error!)}</p>
        )}
        {preview && (
          <div>
            <h3 className="text-sm font-semibold">{preview.title}</h3>
            <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap break-words rounded border border-[#D9E0E3] bg-[#F8F8F8] p-2 text-[11px]" data-testid="report-preview" tabIndex={0}>{preview.content}</pre>
          </div>
        )}
      </section>

      <section className={card}>
        <h2 className="text-base font-semibold">{L(lang, 'Audit trail', 'Piste d’audit')}</h2>
        {(matrix.assignment.teamAudit ?? []).map((a, i) => (
          <p key={i} className={muted}>{a.at} · {who(a.byPersonId)} · {a.action.replace(/_/g, ' ')} · {a.detail}{a.evidenceAcknowledged && ` · ${L(lang, `evidence change acknowledged (${a.evidenceAcknowledged.withdrawn} withdrawn, ${a.evidenceAcknowledged.superseded} superseded)`, `changement de preuve reconnu (${a.evidenceAcknowledged.withdrawn} retirée(s), ${a.evidenceAcknowledged.superseded} remplacée(s))`)}`}</p>
        ))}
      </section>
    </div>
  );
};

/** The reviewer panel on its own, for a member who manages panels but may not read candidate material: names and seats only. */
export const ReviewerPanel: React.FC<{ state: DemoState; lang: Language; actor: PersonaId; assignmentId: string; closed: boolean; onUpdateState: (next: DemoState) => void; onNotify: (message: string) => void }> = ({ state, lang, actor, assignmentId, closed, onUpdateState, onNotify }) => {
  const [error, setError] = useState<string | null>(null);
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return null;
  const run: Run = (res, done) => {
    setError(res.error ?? null);
    if (res.error) return false;
    onUpdateState(res.nextState);
    if (done) onNotify(done);
    return true;
  };
  return (
    <div className="space-y-2" data-testid="reviewer-panel">
      {error && <p role="alert" className="rounded border border-[#F5C2C0] bg-[#FEF2F2] p-3 text-xs text-[#B42318]">{MESSAGES[error] ? L(lang, ...MESSAGES[error]) : L(lang, 'That could not be done with your access.', 'Cette action n’est pas possible avec vos accès.')}</p>}
      <fieldset disabled={closed} className="min-w-0">
        <ReviewerSettings state={state} lang={lang} actor={actor} assignment={assignment} run={run} go={() => {}} onUpdateState={onUpdateState} />
      </fieldset>
    </div>
  );
};
