import React, { useMemo, useState } from 'react';
import { ExperienceTotal } from '../components/ExperienceTotal';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Lock,
  RefreshCw,
  Scale,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  AssignmentStatus,
  DemoState,
  EvidenceAssessmentStatus,
  FinalDecision,
  Language,
  PersonaId,
  ReviewerRole,
  applyTorExtraction,
  approveReport,
  assignmentDecisions,
  WITHHELD,
  approveRubric,
  assignPanelMember,
  calculateSubmission,
  closeClarification,
  createAssignmentDraft,
  createReportDraft,
  createRubricAmendment,
  declareConflict,
  detectEvidenceChanges,
  exportEvaluationReport,
  getActiveRubric,
  getCurrentSubmissions,
  getEvaluationState,
  getSnapshotQualifyingMonths,
  openReassessment,
  previewReport,
  projectEvaluationAssignment,
  projectProcurementWorkspace,
  recordAssessment,
  recordFinalDecision,
  recuseReviewer,
  requestCandidateEvidence,
  requestClarification,
  requestReassessment,
  reassessedUnderCurrentRule,
  suggestEvidenceMatch,
  transitionAssignment,
  getInstitutionMemberships,
  hasInstitutionalPermission,
  type InstitutionalPermission,
} from '../domain';
import {
  labelAssessmentStatus,
  labelAssignmentStatus,
  labelClarificationStatus,
  labelDeadlineStatus,
  labelDecisionType,
  labelEvaluationMethod,
  labelEvidenceConfidence,
  labelMandatoryStatus,
  labelPanelMemberStatus,
  labelReassessmentStatus,
  labelReportStatus,
  labelRequestStatus,
  labelReviewerRole,
  labelRubricStatus,
} from './evaluationLabels';
import { DocumentIntakePanel } from './DocumentIntakePanel';
import { EvaluationSwitch, TeamEvaluationWorkspace } from './TeamEvaluationWorkspace';
import { DrawerTarget, EvidenceDetailDrawer } from './EvidenceDetailDrawer';
import { ProcurementStep } from '../components/AppShell';
import {
  CandidateEvidencePanel,
  EvaluationMatrixPanel,
  FiveStepRail,
  type EvidenceTarget,
} from './InstitutionalEvaluationWorkspace';
import type { BuyerTarget } from './buyer/Buyer';
import { firmView, stripFirmView } from '../domain';

interface ProcurementWorkspaceViewProps {
  state: DemoState;
  lang: Language;
  onUpdateState: (next: DemoState) => void;
  onNotify: (msg: string) => void;
  step?: ProcurementStep;
  onChangeStep?: (step: ProcurementStep) => void;
  /** Set when a dashboard action opens one step of one evaluation. */
  target?: BuyerTarget | null;
}

type EvalTab = 'assignments' | 'documents' | 'rubric' | 'panel' | 'submissions' | 'scoring' | 'clarifications' | 'reports';

const L = (lang: Language, en: string, fr: string) => (lang === 'fr' ? fr : en);

const ASSESSMENT_STATUSES: EvidenceAssessmentStatus[] = [
  'met',
  'partly_met',
  'not_met',
  'not_evidenced',
  'pending_verification',
  'not_applicable',
];

const TEAM_STEP = { assignment: 'create', nominees: 'team', matrix: 'matrix', evidence: 'matrix', report: 'matrix' } as const;

export const ProcurementWorkspaceView: React.FC<ProcurementWorkspaceViewProps> = (props) => {
  const { state, lang, onUpdateState, onNotify, step, target } = props;
  const actor = state.activePersona;
  const membership = getInstitutionMemberships(state, actor).find((m) => m.workspaceType === 'procurement' && m.authorityStatus === 'active');
  return (
    <EvaluationSwitch
      lang={lang}
      team={
        membership ? (
          <TeamEvaluationWorkspace
            key={actor}
            // CV records of externally received submissions are visible only inside this institution's view.
            state={firmView(state, membership.orgId)}
            lang={lang}
            actor={actor}
            orgId={membership.orgId}
            workspaceType="procurement"
            onUpdateState={(next) => onUpdateState(stripFirmView(next))}
            onNotify={onNotify}
            initialAssignmentId={target?.assignmentId}
            requestedStep={target?.step ?? (step ? TEAM_STEP[step] : undefined)}
          />
        ) : null
      }
      earlier={<EarlierProcurementView {...props} />}
    />
  );
};

const EarlierProcurementView: React.FC<ProcurementWorkspaceViewProps> = ({
  state,
  lang,
  onUpdateState,
  onNotify,
  step,
  onChangeStep,
}) => {
  const actor = state.activePersona;
  const workspace = useMemo(
    () => projectProcurementWorkspace(state, actor),
    [state, actor]
  );
  const evaluation = getEvaluationState(state);

  const [tab, setTab] = useState<EvalTab>('assignments');
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>('asg-glpa-feasibility');
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string>('');
  const [drawerTarget, setDrawerTarget] = useState<DrawerTarget | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Create draft form
  const [newRef, setNewRef] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newDeadline, setNewDeadline] = useState('2027-04-15');

  // Rubric amendment form
  const [amendReason, setAmendReason] = useState('');
  const [amendAuthority, setAmendAuthority] = useState('');

  // Panel / COI
  const [assignPerson, setAssignPerson] = useState<PersonaId>('buyer-evaluator');
  const [assignRole, setAssignRole] = useState<ReviewerRole>('evaluator');
  const [coiNote, setCoiNote] = useState('');

  // Scoring form state (keyed by `${subjectId}:${criterionId}`)
  const [draftScores, setDraftScores] = useState<Record<string, string>>({});
  const [draftStatuses, setDraftStatuses] = useState<Record<string, EvidenceAssessmentStatus>>({});
  const [draftRationales, setDraftRationales] = useState<Record<string, string>>({});
  const [saveAsConsensus, setSaveAsConsensus] = useState(false);

  // Clarification & evidence request
  const [clarifySubId, setClarifySubId] = useState('');
  const [clarifyQuestion, setClarifyQuestion] = useState('');
  const [evReqTarget, setEvReqTarget] = useState<Exclude<PersonaId, 'visitor'>>('grace');
  const [evReqLabel, setEvReqLabel] = useState('Professional registration (§3.2)');
  const [evReqQuestion, setEvReqQuestion] = useState('');

  // Decision & report
  const [decisionChoice, setDecisionChoice] = useState<FinalDecision['decision']>('shortlist_recommendation');
  const [decisionReason, setDecisionReason] = useState('');
  const [decisionAuthority, setDecisionAuthority] = useState('Delegated Authority — GLPA Evaluation Committee');
  const [reportNote, setReportNote] = useState('');
  const [previewText, setPreviewText] = useState<string | null>(null);
  const [internalStep, setInternalStep] = useState<ProcurementStep>('assignment');
  const activeStep = step ?? internalStep;
  const setActiveStep = (next: ProcurementStep) => {
    if (onChangeStep) onChangeStep(next);
    else setInternalStep(next);
    setErrorMsg(null);
  };
  const [procEvidenceTarget, setProcEvidenceTarget] = useState<EvidenceTarget | null>(null);
  const legacyScoringVisible = false;

  if (!workspace.authorized) {
    return (
      <div className="space-y-4 rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] p-6">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#B42318]" aria-hidden="true" />
          <div>
            <h1 className="text-lg font-semibold text-[#101820]">
              {L(lang, 'Procurement workspace access denied', 'Accès refusé à l’espace d’évaluation')}
            </h1>
            <p className="mt-1 text-sm text-[#52616B]">
              {L(
                lang,
                'Switch to an authorised procurement persona (Diane Uwase — Buyer/Chair, Hassan Ndayishimiye — Evaluator, Solange Iradukunda — Approver, or Daniel Okello — NTP Employer Role) to review institutional evaluations. Bidders, visitors and platform operators cannot open buyer deliberations.',
                'Basculez vers un profil acheteur autorisé (Diane Uwase, Hassan Ndayishimiye, Solange Iradukunda ou Daniel Okello) pour consulter les évaluations. Les soumissionnaires, visiteurs et opérateurs n’ont pas accès aux délibérations acheteur.'
              )}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const effectiveAssignmentId = workspace.assignments.some((s) => s.assignment.id === selectedAssignmentId)
    ? selectedAssignmentId
    : workspace.assignments[0]?.assignment.id ?? '';
  const proj = effectiveAssignmentId
    ? projectEvaluationAssignment(state, actor, effectiveAssignmentId)
    : null;
  const activeAssignment = proj?.authorized ? proj.assignment : undefined;
  // Which actions to offer this member. The domain operations check the same permissions.
  const can = (permission: InstitutionalPermission) =>
    Boolean(activeAssignment) && hasInstitutionalPermission(state, actor, activeAssignment!.buyerOrgId, permission);
  const activeRubric = activeAssignment ? getActiveRubric(activeAssignment) : undefined;
  const allAssignmentSubmissions = proj?.authorized ? proj.submissions : [];
  const submissions = activeAssignment
    ? getCurrentSubmissions(allAssignmentSubmissions, activeAssignment.id)
    : [];
  const supersededCount = allAssignmentSubmissions.filter(
    (s) => s.status !== 'late_rejected' && s.status !== 'withdrawn' && !submissions.some((c) => c.id === s.id)
  ).length;
  const effectiveSubmission =
    submissions.find((s) => s.id === selectedSubmissionId) ?? submissions[0];
  const calc = effectiveSubmission
    ? calculateSubmission(state, effectiveSubmission.id, activeRubric?.id, 'auto')
    : null;
  const firstProcTarget: EvidenceTarget | null = effectiveSubmission
    ? (() => {
        const nominee = effectiveSubmission.nominees.find((n) => n.status === 'nominated');
        return nominee
          ? { submissionId: effectiveSubmission.id, subjectId: nominee.id, roleId: nominee.roleId }
          : { submissionId: effectiveSubmission.id, subjectId: 'firm' };
      })()
    : null;
  const resolvedProcTarget = procEvidenceTarget ?? firstProcTarget;

  const handleAction = (res: { nextState: DemoState; error?: string }, successMsg: string) => {
    if (res.error) {
      setErrorMsg(
        res.error === 'unconfirmed_history_reassessment_required'
          ? L(lang, 'Approval waits: we can’t confirm the review status for an older evaluation. Evaluate the affected people again.', 'Approbation en attente : le statut de vérification d’une ancienne évaluation ne peut pas être confirmé. Réévaluez les personnes concernées.')
        : res.error === 'earlier_evidence_rule_reassessment_required'
          ? L(lang, 'Approval waits: a bid was saved under an earlier evidence rule. Evaluate the affected people again.', 'Approbation en attente : une offre a été enregistrée selon une ancienne règle de preuve. Réévaluez les personnes concernées.')
          : res.error === 'institutional_permission_required'
            ? L(lang, 'Your role does not allow this action.', 'Votre rôle ne permet pas cette action.')
            : res.error
      );
      return false;
    }
    setErrorMsg(null);
    onUpdateState(res.nextState);
    onNotify(successMsg);
    return true;
  };

  const triggerDownload = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const step1Tabs: { id: EvalTab; en: string; fr: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'assignments', en: 'Assignment, TOR & documents', fr: 'Mission, TDR et documents', icon: FileText },
    { id: 'rubric', en: 'Rubric approval', fr: 'Approbation de la grille', icon: Scale },
    { id: 'panel', en: 'Settings: panel & conflicts', fr: 'Réglages : panel et conflits', icon: Users },
  ];

  const nextStatusMap: Partial<Record<AssignmentStatus, AssignmentStatus>> = {
    draft: 'approved',
    approved: 'receiving_submissions',
    receiving_submissions: 'evaluation',
    evaluation: 'approval',
    approval: 'completed',
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#D9E0E3] pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded bg-[#EEF6FA] px-2 py-0.5 text-[11px] font-medium text-[#176480]">
            <Scale className="h-3 w-3" aria-hidden="true" />
            {L(lang, 'Evaluation Engine Workspace (Synthetic)', 'Espace Moteur d’Évaluation (synthétique)')}
          </span>
          <h1 className="mt-1.5 text-xl font-semibold text-[#101820]">
            {workspace.organisation?.name ?? L(lang, 'Procurement Evaluation', 'Évaluation des marchés')}
          </h1>
          <p className="text-xs text-[#52616B]">
            {L(
              lang,
              'Evaluation scores are specific to one assignment, rubric version and evidence snapshot. No public ranking, permanent score or automatic award is applied.',
              'Les notes sont propres à une mission, une version de grille et un instantané de preuves. Aucun classement public, score permanent ni attribution automatique.'
            )}
          </p>
        </div>
        {proj?.authorized && (
          <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] px-3 py-1.5 text-xs">
            <span className="text-[#52616B]">{L(lang, 'Your role:', 'Votre rôle :')} </span>
            <strong className="text-[#101820]">{labelReviewerRole(lang, proj.role)}</strong>
          </div>
        )}
      </header>

      {/* Assignment picker strip */}
      <div className="flex flex-wrap gap-2">
        {workspace.assignments.map((sum) => {
          const selected = sum.assignment.id === effectiveAssignmentId;
          return (
            <button
              key={sum.assignment.id}
              type="button"
              onClick={() => {
                setSelectedAssignmentId(sum.assignment.id);
                setSelectedSubmissionId('');
                setProcEvidenceTarget(null);
                setPreviewText(null);
                setErrorMsg(null);
              }}
              className={`min-h-[40px] rounded border px-3 py-1.5 text-left text-xs ${
                selected
                  ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                  : 'border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
              }`}
            >
              <strong className="block">{sum.assignment.reference}</strong>
              <span className="text-[11px] text-[#52616B]">
                {labelAssignmentStatus(lang, sum.assignment.status)} · {sum.submissionCount} {L(lang, 'subs', 'offres')}
              </span>
            </button>
          );
        })}
      </div>

      {/* Shared five-step evaluation workflow — procurement adapts step 2 to submitted bids & nominees */}
      <FiveStepRail
        lang={lang}
        activeStep={activeStep}
        onChangeStep={(next) => {
          setActiveStep(next);
          if (next === 'assignment') setTab('assignments');
        }}
        submittedNominees
      />

      {activeStep === 'assignment' && (
        <nav className="flex gap-1.5 overflow-x-auto pb-1" aria-label={L(lang, 'Assignment sections', 'Sections de la mission')}>
          {step1Tabs.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setErrorMsg(null);
                }}
                className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded border px-3 text-xs font-medium ${
                  active
                    ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                    : 'border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {lang === 'fr' ? item.fr : item.en}
              </button>
            );
          })}
        </nav>
      )}

      {errorMsg && (
        <div role="alert" className="rounded border border-[#F5C2C0] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B42318]">
          {L(lang, 'Action blocked:', 'Action bloquée :')} <strong>{errorMsg}</strong>
        </div>
      )}

      {/* TAB: Assignments & TOR */}
      {activeStep === 'assignment' && tab === 'assignments' && activeAssignment && (
        <div className="grid gap-4 lg:grid-cols-3">
          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3 lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-[#176480]">{activeAssignment.reference}</p>
                <h2 className="text-base font-semibold text-[#101820]">
                  {lang === 'fr' ? activeAssignment.titleFr : activeAssignment.titleEn}
                </h2>
              </div>
              <span className="rounded bg-[#FDF4E7] px-2 py-0.5 text-xs font-medium text-[#8A4B00]">
                {labelAssignmentStatus(lang, activeAssignment.status)}
              </span>
            </div>
            <p className="text-xs text-[#52616B]">
              {lang === 'fr' ? activeAssignment.stageDescriptionFr : activeAssignment.stageDescriptionEn}
            </p>
            <dl className="grid gap-2 text-xs sm:grid-cols-2">
              <div className="rounded bg-[#F8F8F8] p-2">
                <dt className="text-[#52616B]">{L(lang, 'Method', 'Méthode')}</dt>
                <dd className="font-medium text-[#101820]">{labelEvaluationMethod(lang, activeAssignment.evaluationMethod)}</dd>
              </div>
              <div className="rounded bg-[#F8F8F8] p-2">
                <dt className="text-[#52616B]">{L(lang, 'Submissions deadline', 'Date limite des offres')}</dt>
                <dd className="font-medium tabular-nums text-[#101820]">{activeAssignment.submissionsDeadline}</dd>
              </div>
              <div className="rounded bg-[#F8F8F8] p-2">
                <dt className="text-[#52616B]">{L(lang, 'TOR source', 'Source TDR')}</dt>
                <dd className="font-medium text-[#101820]">{activeAssignment.torSourceDoc}</dd>
              </div>
              <div className="rounded bg-[#F8F8F8] p-2">
                <dt className="text-[#52616B]">{L(lang, 'Financial gate', 'Étape financière')}</dt>
                <dd className="font-medium text-[#101820]">
                  {activeAssignment.financialGate.restricted
                    ? L(lang, 'Restricted (sealed)', 'Restreinte (scellée)')
                    : L(lang, 'Not applicable', 'Non applicable')}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-2 border-t border-[#D9E0E3] pt-3">
              {activeAssignment.status === 'draft' && can('tor.manage') && can('rubric.edit') &&
                evaluation.sampleTorDocuments.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() =>
                      handleAction(
                        applyTorExtraction(state, actor, activeAssignment.id, doc.id),
                        L(lang, 'Proposed requirements extracted from synthetic TOR for human review.', 'Exigences extraites du TDR synthétique pour revue humaine.')
                      )
                    }
                    className="min-h-[38px] rounded border border-[#176480] bg-white px-3 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
                  >
                    {L(lang, 'Extract:', 'Extraire :')} {doc.id}
                  </button>
                ))}
              {can('assignments.manage') && nextStatusMap[activeAssignment.status] && (
                <button
                  type="button"
                  onClick={() =>
                    handleAction(
                      transitionAssignment(
                        state,
                        actor,
                        activeAssignment.id,
                        nextStatusMap[activeAssignment.status]!,
                        'Manual stage advancement in prototype review.'
                      ),
                      L(lang, 'Assignment stage updated.', 'Étape de la mission mise à jour.')
                    )
                  }
                  className="min-h-[38px] rounded bg-[#176480] px-3 text-xs font-medium text-white"
                >
                  {L(lang, 'Advance to:', 'Passer à :')} {labelAssignmentStatus(lang, nextStatusMap[activeAssignment.status]!)}
                </button>
              )}
            </div>
          </section>

          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-2.5">
            <h2 className="text-sm font-semibold text-[#101820]">
              {L(lang, 'Create draft assignment', 'Créer une mission brouillon')}
            </h2>
            <input
              type="text"
              value={newRef}
              onChange={(e) => setNewRef(e.target.value)}
              placeholder="GLPA-2027-001"
              className="min-h-[38px] w-full rounded border border-[#D9E0E3] px-2.5 text-xs"
            />
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={L(lang, 'Assignment title', 'Titre de la mission')}
              className="min-h-[38px] w-full rounded border border-[#D9E0E3] px-2.5 text-xs"
            />
            <input
              type="date"
              value={newDeadline}
              onChange={(e) => setNewDeadline(e.target.value)}
              className="min-h-[38px] w-full rounded border border-[#D9E0E3] px-2.5 text-xs"
            />
            <button
              type="button"
              onClick={() => {
                if (!workspace.organisation) return;
                const res = createAssignmentDraft(state, actor, {
                  reference: newRef.trim(),
                  titleEn: newTitle.trim(),
                  titleFr: newTitle.trim(),
                  buyerOrgId: workspace.organisation.id,
                  procurementType: 'technical_consultancy',
                  evaluationMethod: 'staged_technical_financial',
                  submissionsDeadline: newDeadline,
                });
                if (handleAction(res, L(lang, 'Draft assignment created.', 'Mission brouillon créée.'))) {
                  const id = (res.data as { assignmentId?: string } | undefined)?.assignmentId;
                  if (id) setSelectedAssignmentId(id);
                  setNewRef('');
                  setNewTitle('');
                }
              }}
              className="min-h-[38px] w-full rounded bg-[#176480] px-3 text-xs font-medium text-white"
            >
              {L(lang, 'Create draft', 'Créer le brouillon')}
            </button>
          </section>
        </div>
      )}

      {/* TAB: Documents & Intake */}
      {activeStep === 'assignment' && tab === 'assignments' && activeAssignment && (
        <DocumentIntakePanel
          state={state}
          actor={actor}
          assignment={activeAssignment}
          lang={lang}
          onUpdateState={onUpdateState}
          onNotify={onNotify}
          onOpenDrawer={setDrawerTarget}
        />
      )}

      {/* TAB: Rubric */}
      {activeStep === 'assignment' && tab === 'rubric' && activeAssignment && activeRubric && (
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#101820]">
                {L(lang, 'Rubric', 'Grille')} v{activeRubric.version} ({labelRubricStatus(lang, activeRubric.status)})
              </h2>
              <p className="text-xs text-[#52616B]">
                {L(
                  lang,
                  `Mandatory criteria are pass/fail and reported separately from weighted scores. Rounding: ${activeRubric.roundingDecimals} decimals.`,
                  `Les critères obligatoires sont éliminatoires/conformes et séparés des scores pondérés. Arrondi : ${activeRubric.roundingDecimals} décimales.`
                )}
              </p>
            </div>
            {can('rubric.approve') && activeRubric.status === 'draft' && (
              <button
                type="button"
                onClick={() =>
                  handleAction(
                    approveRubric(state, actor, activeAssignment.id),
                    L(lang, 'Rubric approved and locked.', 'Grille approuvée et verrouillée.')
                  )
                }
                className="min-h-[38px] rounded bg-[#35642B] px-3 text-xs font-medium text-white"
              >
                {L(lang, 'Approve & lock rubric', 'Approuver et verrouiller')}
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#D9E0E3] text-[#52616B]">
                  <th className="py-2 pr-3 font-medium">{L(lang, 'Role', 'Rôle')}</th>
                  <th className="py-2 pr-3 font-medium">{L(lang, 'Criterion', 'Critère')}</th>
                  <th className="py-2 pr-3 font-medium">{L(lang, 'Type', 'Type')}</th>
                  <th className="py-2 pr-3 font-medium">{L(lang, 'Weight / Max', 'Poids / Max')}</th>
                  <th className="py-2 font-medium">{L(lang, 'TOR citation', 'Référence TDR')}</th>
                </tr>
              </thead>
              <tbody>
                {activeRubric.criteria.map((c) => {
                  const role = activeRubric.roles.find((r) => r.id === c.roleId);
                  return (
                    <tr key={c.id} className="border-b border-[#EEF2F4]">
                      <td className="py-2 pr-3 text-[#52616B]">{role?.keyExpertRef ?? c.roleId}</td>
                      <td className="py-2 pr-3 font-medium text-[#101820]">
                        {lang === 'fr' ? c.titleFr : c.titleEn}
                      </td>
                      <td className="py-2 pr-3">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            c.mandatory ? 'bg-[#FEF2F2] text-[#B42318]' : 'bg-[#EEF6FA] text-[#176480]'
                          }`}
                        >
                          {c.mandatory ? L(lang, 'Mandatory', 'Obligatoire') : L(lang, 'Scored', 'Noté')}
                        </span>
                      </td>
                      <td className="py-2 pr-3 tabular-nums text-[#52616B]">
                        {c.mandatory ? 'Pass/fail' : `${c.weightPercent}% / ${c.maxPoints}`}
                      </td>
                      <td className="py-2 text-[#52616B]">
                        <button
                          type="button"
                          onClick={() =>
                            setDrawerTarget({
                              kind: 'tor_source',
                              criterionTitle: lang === 'fr' ? c.titleFr : c.titleEn,
                              sourceRef: c.sourceRef,
                            })
                          }
                          className="underline text-[#176480] hover:text-[#124F66]"
                        >
                          {c.sourceRef.section ?? L(lang, 'View source', 'Voir source')} {c.sourceRef.page ?? ''}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {activeRubric.status === 'approved' && (
            <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 space-y-2">
              <h3 className="text-xs font-semibold text-[#101820]">
                {L(lang, 'Create versioned rubric amendment (preserves v1)', 'Créer un amendement versionné (conserve v1)')}
              </h3>
              <div className="grid gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  value={amendReason}
                  disabled={!can('rubric.edit')}
                  onChange={(e) => setAmendReason(e.target.value)}
                  placeholder={L(lang, 'Amendment reason', 'Motif de l’amendement')}
                  className="min-h-[38px] rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                />
                <input
                  type="text"
                  value={amendAuthority}
                  disabled={!can('rubric.edit')}
                  onChange={(e) => setAmendAuthority(e.target.value)}
                  placeholder={L(lang, 'Authorising authority', 'Autorité compétente')}
                  className="min-h-[38px] rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                />
                <button
                  hidden={!can('rubric.edit')}
                  type="button"
                  onClick={() =>
                    handleAction(
                      createRubricAmendment(state, actor, activeAssignment.id, {
                        reason: amendReason,
                        authority: amendAuthority,
                      }),
                      L(lang, 'Draft rubric amendment created.', 'Brouillon d’amendement créé.')
                    )
                  }
                  className="min-h-[38px] rounded border border-[#176480] bg-white px-3 text-xs font-medium text-[#176480]"
                >
                  {L(lang, 'Create amendment', 'Créer l’amendement')}
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB: Panel & COI */}
      {activeStep === 'assignment' && tab === 'panel' && activeAssignment && (
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-4">
          <h2 className="text-base font-semibold text-[#101820]">
            {L(lang, 'Evaluation panel & conflict declarations', 'Panel d’évaluation et conflits d’intérêts')}
          </h2>
          <div className="space-y-2">
            {activeAssignment.panel.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#D9E0E3] p-3 text-xs">
                <div>
                  <strong className="text-[#101820]">
                    {m.personId === 'visitor' ? 'Visitor' : state.people[m.personId]?.fullName ?? m.personId}
                  </strong>
                  <span className="ml-2 text-[#52616B]">
                    {labelReviewerRole(lang, m.panelRole)} · {labelPanelMemberStatus(lang, m.status)}
                  </span>
                  {m.conflictDeclaration && (
                    <p className="mt-0.5 text-[11px] text-[#8A4B00]">
                      COI: {m.conflictDeclaration.hasConflict ? L(lang, 'Conflict declared', 'Conflit déclaré') : L(lang, 'None declared', 'Aucun')} — {m.conflictDeclaration.note}
                    </p>
                  )}
                </div>
                {m.status === 'assigned' && (can('panel.manage') || m.personId === actor) && (
                  <button
                    type="button"
                    onClick={() =>
                      handleAction(
                        recuseReviewer(state, actor, activeAssignment.id, m.personId, 'Recused via panel control.'),
                        L(lang, 'Reviewer recused.', 'Évaluateur récusé.')
                      )
                    }
                    className="min-h-[34px] rounded border border-[#F5C2C0] bg-[#FEF2F2] px-2.5 text-xs font-medium text-[#B42318]"
                  >
                    {L(lang, 'Recuse', 'Récuser')}
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div hidden={!can('panel.manage')} className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 space-y-2">
              <h3 className="text-xs font-semibold text-[#101820]">{L(lang, 'Assign panel member', 'Affecter un membre')}</h3>
              <div className="flex flex-wrap gap-2">
                <select value={assignPerson} onChange={(e) => setAssignPerson(e.target.value as PersonaId)} className="min-h-[36px] rounded border border-[#D9E0E3] bg-white px-2 text-xs">
                  <option value="buyer">Diane Uwase</option>
                  <option value="buyer-evaluator">Hassan Ndayishimiye</option>
                  <option value="buyer-approver">Solange Iradukunda</option>
                </select>
                <select value={assignRole} onChange={(e) => setAssignRole(e.target.value as ReviewerRole)} className="min-h-[36px] rounded border border-[#D9E0E3] bg-white px-2 text-xs">
                  <option value="evaluator">{labelReviewerRole(lang, 'evaluator')}</option>
                  <option value="chair">{labelReviewerRole(lang, 'chair')}</option>
                  <option value="approver">{labelReviewerRole(lang, 'approver')}</option>
                </select>
                <button
                  type="button"
                  onClick={() =>
                    handleAction(
                      assignPanelMember(state, actor, activeAssignment.id, assignPerson, assignRole),
                      L(lang, 'Panel member updated.', 'Membre du panel mis à jour.')
                    )
                  }
                  className="min-h-[36px] rounded bg-[#176480] px-3 text-xs font-medium text-white"
                >
                  {L(lang, 'Assign', 'Affecter')}
                </button>
              </div>
            </div>

            <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 space-y-2">
              <h3 className="text-xs font-semibold text-[#101820]">{L(lang, 'Record conflict declaration', 'Déclarer un conflit d’intérêts')}</h3>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={coiNote}
                  onChange={(e) => setCoiNote(e.target.value)}
                  placeholder={L(lang, 'Declaration note', 'Note de déclaration')}
                  className="min-h-[36px] flex-1 rounded border border-[#D9E0E3] bg-white px-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    handleAction(
                      declareConflict(state, actor, activeAssignment.id, false, coiNote || 'No conflict declared.'),
                      L(lang, 'No-conflict declaration recorded.', 'Déclaration d’absence de conflit enregistrée.')
                    )
                  }
                  className="min-h-[36px] rounded border border-[#C5DEC0] bg-[#EEF5EC] px-2.5 text-xs font-medium text-[#35642B]"
                >
                  {L(lang, 'No conflict', 'Aucun conflit')}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleAction(
                      declareConflict(state, actor, activeAssignment.id, true, coiNote || 'Conflict flagged for review.'),
                      L(lang, 'Conflict declared; reviewer locked from scoring.', 'Conflit déclaré ; évaluateur bloqué.')
                    )
                  }
                  className="min-h-[36px] rounded border border-[#F5C2C0] bg-[#FEF2F2] px-2.5 text-xs font-medium text-[#B42318]"
                >
                  {L(lang, 'Declare conflict', 'Déclarer un conflit')}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB: Submissions & Financial Gate */}
      {activeStep === 'nominees' && activeAssignment && (
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-4">
          <div className="rounded border border-[#F2D3A8] bg-[#FDF4E7] p-3 text-xs text-[#8A4B00]">
            <strong className="flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              {L(lang, 'Financial envelope gate', 'Verrou de l’enveloppe financière')}
            </strong>
            <p className="mt-1">
              {lang === 'fr'
                ? activeAssignment.financialGate.conditionsFr
                : activeAssignment.financialGate.conditionsEn}
            </p>
          </div>
          {supersededCount > 0 && (
            <p className="text-[11px] text-[#52616B]">
              {L(
                lang,
                `${supersededCount} superseded submission version(s) preserved in history and excluded from current counts.`,
                `${supersededCount} version(s) remplacée(s) conservée(s) dans l’historique et exclue(s) des compteurs actuels.`
              )}
            </p>
          )}

          {submissions.length === 0 ? (
            <p className="text-xs text-[#52616B]">{L(lang, 'No submissions received yet.', 'Aucune soumission reçue.')}</p>
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {submissions.map((sub) => (
                <article key={sub.id} className="rounded border border-[#D9E0E3] p-3.5 text-xs space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <button
                        type="button"
                        onClick={() => setDrawerTarget({ kind: 'submission', submission: sub })}
                        className="font-medium underline text-[#176480] hover:text-[#124F66]"
                      >
                        {sub.submissionRef} (v{sub.versionNumber})
                      </button>
                      <h3 className="text-sm font-semibold text-[#101820]">
                        {lang === 'fr' ? sub.bidderNameFr : sub.bidderNameEn}
                      </h3>
                    </div>
                    <span className="rounded bg-[#F8F8F8] px-2 py-0.5 font-medium text-[#101820]">
                      {labelDeadlineStatus(lang, sub.deadlineStatus)} · {sub.receivedAt}
                    </span>
                  </div>
                  <p className="text-[#52616B]">
                    {L(lang, 'Nominees:', 'Candidats :')}{' '}
                    {sub.nominees.map((n, idx) => (
                      <React.Fragment key={n.id}>
                        {idx > 0 ? ', ' : ''}
                        <button
                          type="button"
                          onClick={() => setDrawerTarget({ kind: 'candidate', submission: sub, nominee: n })}
                          className="underline text-[#176480] hover:text-[#124F66]"
                        >
                          {n.displayName}
                        </button>{' '}
                        ({n.hasWorkPassport ? 'Passport' : 'Alt'})
                      </React.Fragment>
                    ))}
                  </p>
                  <p className="text-[#52616B]">
                    {L(lang, 'Snapshot items:', 'Éléments d’instantané :')} <strong>{sub.snapshot.items.length}</strong>
                  </p>
                  {sub.financial.sealed && (
                    <p className="rounded bg-[#FDF4E7] px-2 py-1 text-[11px] font-medium text-[#8A4B00]">
                      {L(lang, 'Financial envelope: SEALED & UNOPENED (technical stage in progress)', 'Enveloppe financière : SCELLÉE ET NON OUVERTE')}
                    </p>
                  )}
                  <div className="space-y-1 border-t border-[#EEF2F4] pt-2">
                    {(lang === 'fr' ? sub.eligibilityReasonsFr : sub.eligibilityReasonsEn).map((r, i) => (
                      <p key={i} className="text-[11px] text-[#B42318]">• {r}</p>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* STEP 3: Shared Evaluation Matrix */}
      {activeStep === 'matrix' && activeAssignment && (
        <EvaluationMatrixPanel
          state={state}
          lang={lang}
          actor={actor}
          assignmentId={activeAssignment.id}
          readOnlyNote={L(
            lang,
            'Procurement matrix uses only the authorised submitted snapshots and current submission versions. Evaluators cannot replace submitted nominees through public discovery.',
            'La matrice des marchés utilise uniquement les instantanés soumis autorisés et les versions courantes. Les évaluateurs ne peuvent pas remplacer les candidats soumis via la découverte publique.'
          )}
          onOpenEvidence={(target) => {
            setProcEvidenceTarget(target);
            setActiveStep('evidence');
          }}
        />
      )}

      {/* STEP 4: Shared Candidate Evidence + procurement clarifications */}
      {activeStep === 'evidence' && activeAssignment && (
        <div className="space-y-4">
          {effectiveSubmission && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[#D9E0E3] bg-white p-3 text-xs">
              <span className="mr-1 font-medium text-[#52616B]">
                {L(lang, 'Submitted nominee / subject:', 'Candidat soumis / objet :')}
              </span>
              {effectiveSubmission.nominees
                .filter((n) => n.status === 'nominated')
                .map((nom) => {
                  const active =
                    resolvedProcTarget?.submissionId === effectiveSubmission.id &&
                    resolvedProcTarget?.subjectId === nom.id;
                  return (
                    <button
                      key={nom.id}
                      type="button"
                      onClick={() =>
                        setProcEvidenceTarget({
                          submissionId: effectiveSubmission.id,
                          subjectId: nom.id,
                          roleId: nom.roleId,
                        })
                      }
                      className={`min-h-[34px] rounded border px-2.5 text-[11px] font-medium ${
                        active
                          ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                          : 'border-[#D9E0E3] bg-white text-[#101820]'
                      }`}
                    >
                      {nom.displayName}
                    </button>
                  );
                })}
              {activeRubric?.roles.some((r) => r.kind === 'firm') && (
                <button
                  type="button"
                  onClick={() =>
                    setProcEvidenceTarget({
                      submissionId: effectiveSubmission.id,
                      subjectId: 'firm',
                    })
                  }
                  className={`min-h-[34px] rounded border px-2.5 text-[11px] font-medium ${
                    resolvedProcTarget?.submissionId === effectiveSubmission.id &&
                    resolvedProcTarget?.subjectId === 'firm'
                      ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                      : 'border-[#D9E0E3] bg-white text-[#101820]'
                  }`}
                >
                  {L(lang, 'Firm & proposal', 'Cabinet et proposition')}
                </button>
              )}
              {submissions.length > 1 && (
                <select
                  value={effectiveSubmission.id}
                  onChange={(e) => {
                    setSelectedSubmissionId(e.target.value);
                    setProcEvidenceTarget(null);
                  }}
                  aria-label={L(lang, 'Select submission', 'Sélectionner une offre')}
                  className="ml-auto min-h-[34px] rounded border border-[#D9E0E3] bg-white px-2 text-[11px]"
                >
                  {submissions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {lang === 'fr' ? s.bidderNameFr : s.bidderNameEn} · v{s.versionNumber}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
          <CandidateEvidencePanel
            state={state}
            lang={lang}
            actor={actor}
            assignmentId={activeAssignment.id}
            target={resolvedProcTarget}
            onUpdateState={onUpdateState}
            onNotify={onNotify}
            onBack={() => setActiveStep('matrix')}
          />
        </div>
      )}

      {/* Legacy scoring panel retained but hidden in favour of the shared matrix/evidence components */}
      {legacyScoringVisible && tab === 'scoring' && activeAssignment && activeRubric && (
        <div className="space-y-4">
          {submissions.length === 0 ? (
            <div className="rounded-lg border border-[#D9E0E3] bg-white p-6 text-xs text-[#52616B]">
              {L(lang, 'No submissions to score for this assignment.', 'Aucune offre à noter pour cette mission.')}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D9E0E3] bg-white p-3">
                <div className="flex flex-wrap gap-2">
                  {submissions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedSubmissionId(s.id)}
                      className={`min-h-[36px] rounded border px-3 text-xs font-medium ${
                        effectiveSubmission?.id === s.id
                          ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                          : 'border-[#D9E0E3] bg-white text-[#101820]'
                      }`}
                    >
                      {s.bidderNameEn}
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-1.5 text-xs text-[#101820]">
                  <input
                    type="checkbox"
                    checked={saveAsConsensus}
                    onChange={(e) => setSaveAsConsensus(e.target.checked)}
                  />
                  {L(lang, 'Record as consensus (chair)', 'Enregistrer comme consensus')}
                </label>
              </div>

              {/* Deterministic calculation summary */}
              {calc && effectiveSubmission && (
                <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-[#101820]">
                        {L(lang, 'Deterministic weighted calculation', 'Calcul pondéré déterministe')} — {effectiveSubmission.bidderNameEn}
                      </h2>
                      <p className="text-[11px] text-[#52616B]">
                        {L(
                          lang,
                          'Mandatory compliance is reported separately from weighted contribution. Formula: role weight × role score ÷ 100.',
                          'La conformité obligatoire est présentée séparément de la contribution pondérée. Formule : poids × note ÷ 100.'
                        )}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="block text-[11px] text-[#52616B]">{L(lang, 'Total weighted', 'Total pondéré')}</span>
                      <strong className="text-lg tabular-nums text-[#101820]">
                        {calc.totalScore !== null ? calc.totalScore.toFixed(2) : L(lang, 'Incomplete', 'Incomplet')} / {calc.totalPossible}
                      </strong>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#D9E0E3] text-[#52616B]">
                          <th className="py-1.5 pr-3 font-medium">{L(lang, 'Role / Component', 'Rôle / Composante')}</th>
                          <th className="py-1.5 pr-3 font-medium">{L(lang, 'Subject', 'Sujet')}</th>
                          <th className="py-1.5 pr-3 font-medium">{L(lang, 'Mandatory status', 'Statut obligatoire')}</th>
                          <th className="py-1.5 pr-3 font-medium">{L(lang, 'Weight', 'Poids')}</th>
                          <th className="py-1.5 pr-3 font-medium">{L(lang, 'Score / 100', 'Note / 100')}</th>
                          <th className="py-1.5 font-medium">{L(lang, 'Contribution', 'Contribution')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {calc.roles.map((r) => (
                          <tr key={r.roleId} className="border-b border-[#EEF2F4]">
                            <td className="py-1.5 pr-3 font-medium text-[#101820]">
                              {lang === 'fr' ? r.roleTitleFr : r.roleTitleEn}
                            </td>
                            <td className="py-1.5 pr-3 text-[#52616B]">
                              {(() => {
                                const nom = effectiveSubmission.nominees.find((n) => n.id === r.subjectId);
                                return nom ? (
                                  <button
                                    type="button"
                                    onClick={() => setDrawerTarget({ kind: 'candidate', submission: effectiveSubmission, nominee: nom })}
                                    className="underline text-[#176480] hover:text-[#124F66]"
                                  >
                                    {r.subjectName}
                                  </button>
                                ) : (
                                  r.subjectName
                                );
                              })()}
                            </td>
                            <td className="py-1.5 pr-3">
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                                  r.mandatoryStatus === 'eligible'
                                    ? 'bg-[#EEF5EC] text-[#35642B]'
                                    : r.mandatoryStatus === 'missing_evidence' || r.mandatoryStatus === 'pending_verification' || r.mandatoryStatus === 'mandatory_not_met'
                                      ? 'bg-[#FDF4E7] text-[#8A4B00]'
                                      : 'bg-[#F1F4F6] text-[#52616B]'
                                }`}
                              >
                                {labelMandatoryStatus(lang, r.mandatoryStatus)}
                              </span>
                            </td>
                            <td className="py-1.5 pr-3 tabular-nums text-[#52616B]">{r.weightPoints}</td>
                            <td className="py-1.5 pr-3 tabular-nums text-[#52616B]">
                              {r.nomineeScore !== null ? r.nomineeScore.toFixed(2) : '—'}
                            </td>
                            <td className="py-1.5 font-semibold tabular-nums text-[#101820]">
                              {r.weightedContribution !== null ? r.weightedContribution.toFixed(2) : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {/* Criterion-by-criterion assessment editor */}
              {effectiveSubmission && activeRubric.criteria.map((criterion) => {
                const role = activeRubric.roles.find((r) => r.id === criterion.roleId);
                const isFirm = role?.kind === 'firm';
                const nominee = isFirm
                  ? undefined
                  : effectiveSubmission.nominees.find((n) => n.roleId === criterion.roleId && n.status === 'nominated');
                const subjectId = isFirm ? 'firm' : nominee?.id ?? `vacant-${criterion.roleId}`;
                const key = `${subjectId}:${criterion.id}`;
                const existing = proj?.authorized
                  ? proj.assessments
                      .filter(
                        (a) =>
                          a.submissionId === effectiveSubmission.id &&
                          a.rubricVersionId === activeRubric.id &&
                          a.subjectId === subjectId &&
                          a.criterionId === criterion.id
                      )
                      .slice(-1)[0]
                  : undefined;
                const suggestion = nominee ? suggestEvidenceMatch(state, effectiveSubmission, nominee, criterion) : undefined;
                const elapsed =
                  criterion.category === 'general_experience' && nominee
                    ? getSnapshotQualifyingMonths(effectiveSubmission, nominee, state.currentReferenceDate)
                    : undefined;

                return (
                  <div key={key} className="rounded-lg border border-[#D9E0E3] bg-white p-3.5 text-xs space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] text-[#52616B]">
                          {role?.keyExpertRef} · {isFirm ? L(lang, 'Firm & proposal', 'Cabinet et proposition') : nominee?.displayName ?? L(lang, 'Vacant', 'Vacant')}
                        </span>
                        <h3 className="text-sm font-semibold text-[#101820]">
                          {lang === 'fr' ? criterion.titleFr : criterion.titleEn}{' '}
                          {criterion.mandatory && (
                            <span className="ml-1 rounded bg-[#FEF2F2] px-1.5 py-0.5 text-[10px] text-[#B42318]">
                              {L(lang, 'Mandatory', 'Obligatoire')}
                            </span>
                          )}
                        </h3>
                      </div>
                      <span className="flex flex-wrap items-center gap-2 text-[11px] text-[#52616B]">
                        {nominee && (
                          <button
                            type="button"
                            onClick={() =>
                              setDrawerTarget({
                                kind: 'evidence_item',
                                submission: effectiveSubmission,
                                nominee,
                                filter:
                                  criterion.category === 'qualification'
                                    ? 'qualification'
                                    : criterion.category === 'registration'
                                      ? 'registration'
                                      : 'experience',
                              })
                            }
                            className="underline text-[#176480] hover:text-[#124F66]"
                          >
                            {L(lang, 'View evidence', 'Voir preuves')}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setDrawerTarget({
                              kind: 'tor_source',
                              criterionTitle: lang === 'fr' ? criterion.titleFr : criterion.titleEn,
                              sourceRef: criterion.sourceRef,
                            })
                          }
                          className="underline text-[#176480] hover:text-[#124F66]"
                        >
                          {criterion.sourceRef.section} {criterion.sourceRef.page}
                        </button>
                        {elapsed !== undefined && (
                          <> · <ExperienceTotal months={elapsed.months} incomplete={elapsed.incomplete} lang={lang} /></>
                        )}
                      </span>
                    </div>

                    {suggestion && (
                      <p className="rounded bg-[#EEF6FA] px-2.5 py-1.5 text-[11px] text-[#176480]">
                        <strong>{L(lang, 'Suggested mapping:', 'Correspondance suggérée :')}</strong>{' '}
                        {labelAssessmentStatus(lang, suggestion.suggestedStatus)} ({labelEvidenceConfidence(lang, suggestion.confidence)}) —{' '}
                        {lang === 'fr' ? suggestion.rationaleFr : suggestion.rationaleEn}
                      </p>
                    )}

                    <div className="grid gap-2 sm:grid-cols-4">
                      <select
                        value={draftStatuses[key] ?? existing?.status ?? suggestion?.suggestedStatus ?? 'not_evidenced'}
                        onChange={(e) => setDraftStatuses((prev) => ({ ...prev, [key]: e.target.value as EvidenceAssessmentStatus }))}
                        className="min-h-[36px] rounded border border-[#D9E0E3] bg-white px-2 text-xs"
                      >
                        {ASSESSMENT_STATUSES.map((st) => (
                          <option key={st} value={st}>{labelAssessmentStatus(lang, st)}</option>
                        ))}
                      </select>
                      {!criterion.mandatory ? (
                        <input
                          type="number"
                          min={0}
                          max={criterion.maxPoints}
                          value={draftScores[key] ?? (existing?.score !== null && existing?.score !== undefined ? String(existing.score) : '')}
                          onChange={(e) => setDraftScores((prev) => ({ ...prev, [key]: e.target.value }))}
                          placeholder={`0–${criterion.maxPoints}`}
                          className="min-h-[36px] rounded border border-[#D9E0E3] bg-white px-2 text-xs tabular-nums"
                        />
                      ) : (
                        <div className="flex items-center px-2 text-[11px] text-[#52616B]">
                          {L(lang, 'Pass/fail (no numeric score)', 'Conforme/non (sans note)')}
                        </div>
                      )}
                      <input
                        type="text"
                        value={draftRationales[key] ?? (existing?.rationale === WITHHELD ? '' : existing?.rationale ?? '')}
                        onChange={(e) => setDraftRationales((prev) => ({ ...prev, [key]: e.target.value }))}
                        placeholder={L(lang, 'Rationale required', 'Justification requise')}
                        className="min-h-[36px] rounded border border-[#D9E0E3] bg-white px-2 text-xs sm:col-span-2"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-[#52616B]">
                        {existing ? `${L(lang, 'Last saved:', 'Dernier :')} ${labelAssessmentStatus(lang, existing.status)}${existing.score !== null ? ` (${existing.score})` : ''} — ${existing.reviewerName}` : L(lang, 'Not yet recorded', 'Non enregistré')}
                      </span>
                      <button
              hidden={!can('assessment.record')}
                        type="button"
                        onClick={() => {
                          const rawScore = draftScores[key] ?? (existing?.score !== null && existing?.score !== undefined ? String(existing.score) : '');
                          const score = criterion.mandatory ? null : rawScore === '' ? null : Number(rawScore);
                          handleAction(
                            recordAssessment(state, actor, {
                              assignmentId: activeAssignment.id,
                              submissionId: effectiveSubmission.id,
                              subjectId,
                              criterionId: criterion.id,
                              status: draftStatuses[key] ?? existing?.status ?? suggestion?.suggestedStatus ?? 'not_evidenced',
                              score,
                              rationale: draftRationales[key] ?? (existing?.rationale === WITHHELD ? '' : existing?.rationale ?? ''),
                              isConsensus: saveAsConsensus,
                            }),
                            L(lang, 'Assessment recorded.', 'Évaluation enregistrée.')
                          );
                        }}
                        className="min-h-[34px] rounded bg-[#176480] px-3 text-xs font-medium text-white"
                      >
                        {L(lang, 'Save assessment', 'Enregistrer')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}

      {/* STEP 4 (continued): Submission clarifications & candidate evidence requests */}
      {activeStep === 'evidence' && activeAssignment && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
            <h2 className="text-sm font-semibold text-[#101820]">
              {L(lang, 'Submission clarifications (original preserved)', 'Demandes de précision (original conservé)')}
            </h2>
            {activeAssignment.clarifications.map((c) => (
              <div key={c.id} className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setDrawerTarget({ kind: 'clarification', clarification: c })}
                    className="font-semibold underline text-[#176480] hover:text-[#124F66]"
                  >
                    {c.submissionId}
                  </button>
                  <span className="tabular-nums text-[#52616B]">{labelClarificationStatus(lang, c.status)} · {c.requestedAt}</span>
                </div>
                <p className="text-[#101820]">{c.question}</p>
                {c.responseText && (
                  <p className="rounded bg-white p-2 text-[#52616B]">
                    <strong>{L(lang, 'Response:', 'Réponse :')}</strong> {c.responseText}
                  </p>
                )}
                {c.status === 'responded' && (
                  <button
              hidden={!can('clarification.manage')}
                    type="button"
                    onClick={() =>
                      handleAction(
                        closeClarification(state, actor, c.id),
                        L(lang, 'Clarification closed.', 'Demande clôturée.')
                      )
                    }
                    className="min-h-[32px] rounded border border-[#D9E0E3] bg-white px-2.5 text-xs font-medium text-[#101820]"
                  >
                    {L(lang, 'Close clarification', 'Clôturer')}
                  </button>
                )}
              </div>
            ))}
            {submissions.length > 0 && (
              <div className="space-y-2 border-t border-[#D9E0E3] pt-3">
                <select
                  value={clarifySubId || submissions[0]?.id || ''}
                  onChange={(e) => setClarifySubId(e.target.value)}
                  className="min-h-[36px] w-full rounded border border-[#D9E0E3] px-2 text-xs"
                >
                  {submissions.map((s) => (
                    <option key={s.id} value={s.id}>{s.submissionRef} — {s.bidderNameEn}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={clarifyQuestion}
                  onChange={(e) => setClarifyQuestion(e.target.value)}
                  placeholder={L(lang, 'Clarification question…', 'Question de précision…')}
                  className="min-h-[36px] w-full rounded border border-[#D9E0E3] px-2.5 text-xs"
                />
                <button
              hidden={!can('clarification.request')}
                  type="button"
                  onClick={() => {
                    const target = clarifySubId || submissions[0]?.id;
                    if (!target) return;
                    if (
                      handleAction(
                        requestClarification(state, actor, activeAssignment.id, target, clarifyQuestion),
                        L(lang, 'Clarification requested via authorised channel.', 'Précision demandée via le canal autorisé.')
                      )
                    ) {
                      setClarifyQuestion('');
                    }
                  }}
                  className="min-h-[36px] rounded bg-[#176480] px-3 text-xs font-medium text-white"
                >
                  {L(lang, 'Request clarification', 'Demander une précision')}
                </button>
              </div>
            )}
          </section>

          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
            <h2 className="text-sm font-semibold text-[#101820]">
              {L(lang, 'Candidate evidence requests (no panel notes shared)', 'Demandes de preuve au candidat')}
            </h2>
            {evaluation.evidenceRequests
              .filter((r) => r.assignmentId === activeAssignment.id)
              .map((req) => (
                <div key={req.id} className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-2.5 text-xs">
                  <div className="flex justify-between gap-2">
                    <strong className="text-[#101820]">{req.targetPersonId} · {req.criterionLabel}</strong>
                    <span className="text-[#52616B]">{labelRequestStatus(lang, req.status)}</span>
                  </div>
                  <p className="mt-0.5 text-[#52616B]">{req.question}</p>
                  {req.responseText && <p className="mt-1 rounded bg-white p-1.5 text-[#35642B]">{req.responseText}</p>}
                </div>
              ))}
            <div className="space-y-2 border-t border-[#D9E0E3] pt-3">
              <select value={evReqTarget} onChange={(e) => setEvReqTarget(e.target.value as Exclude<PersonaId, 'visitor'>)} className="min-h-[36px] w-full rounded border border-[#D9E0E3] px-2 text-xs">
                <option value="grace">Grace Mutesi</option>
                <option value="aline">Aline Ndayizeye</option>
                <option value="kevin">Kevin Mwangi</option>
              </select>
              <input type="text" value={evReqLabel} onChange={(e) => setEvReqLabel(e.target.value)} className="min-h-[36px] w-full rounded border border-[#D9E0E3] px-2.5 text-xs" />
              <input
                type="text"
                value={evReqQuestion}
                onChange={(e) => setEvReqQuestion(e.target.value)}
                placeholder={L(lang, 'Request missing evidence without disclosing panel notes…', 'Demander une preuve sans divulguer les notes du panel…')}
                className="min-h-[36px] w-full rounded border border-[#D9E0E3] px-2.5 text-xs"
              />
              <button
              hidden={!can('clarification.request')}
                type="button"
                onClick={() => {
                  if (
                    handleAction(
                      requestCandidateEvidence(state, actor, {
                        assignmentId: activeAssignment.id,
                        targetPersonId: evReqTarget,
                        criterionLabel: evReqLabel,
                        question: evReqQuestion,
                      }),
                      L(lang, 'Candidate evidence request sent.', 'Demande de preuve envoyée au candidat.')
                    )
                  ) {
                    setEvReqQuestion('');
                  }
                }}
                className="min-h-[36px] rounded border border-[#176480] bg-white px-3 text-xs font-medium text-[#176480]"
              >
                {L(lang, 'Send evidence request', 'Envoyer la demande')}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* STEP 5: Decisions, reassessment & versioned reports */}
      {activeStep === 'report' && activeAssignment && proj?.authorized && (
        <div className="space-y-4">
          {/* Reassessment detection */}
          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#101820]">
              <RefreshCw className="h-4 w-4 text-[#176480]" aria-hidden="true" />
              {L(lang, 'Evidence change detection & reassessment', 'Détection de changement et réévaluation')}
            </h2>
            <p className="text-xs text-[#52616B]">
              {L(
                lang,
                'Closed snapshots are never silently rewritten. If a nominee updates a Work Passport record or credential, detect the change and open a formal reassessment.',
                'Les instantanés clos ne sont jamais réécrits silencieusement. Tout changement détecté ouvre une réévaluation formelle.'
              )}
            </p>
            <div className="space-y-2">
              {submissions.map((sub) => {
                const changes = detectEvidenceChanges(state, sub.id).filter(
                  (c) => !c.unproven || !reassessedUnderCurrentRule(activeAssignment, `${sub.id}:${c.key.split(':')[0]}`)
                );
                return (
                  <div key={sub.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#D9E0E3] p-2.5 text-xs">
                    <div>
                      <strong className="text-[#101820]">{sub.submissionRef}</strong>
                      <span className="ml-2 text-[#52616B]">
                        {changes.length === 0
                          ? L(lang, 'Matches captured snapshot', 'Conforme à l’instantané')
                          : changes.every((c) => c.unproven)
                            ? changes.some((c) => c.unproven === 'history')
                              ? L(lang, 'We can’t confirm the review status for this older evaluation: reassessment needed', 'Statut de vérification non confirmable pour cette ancienne évaluation : réévaluation requise')
                              : L(lang, 'Saved under an earlier evidence rule: reassessment needed', 'Enregistré selon une ancienne règle de preuve : réévaluation requise')
                            : `${changes.filter((c) => !c.unproven).length} ${L(lang, 'record change(s) detected', 'changement(s) détecté(s)')}`}
                      </span>
                    </div>
                    {changes.length > 0 && (
                      <button
              hidden={!can('reassess.manage')}
                        type="button"
                        onClick={() =>
                          handleAction(
                            requestReassessment(state, actor, sub.id, changes.some((c) => c.unproven === 'history') && changes.every((c) => c.unproven) ? 'Review status of older evidence cannot be confirmed.' : changes.every((c) => c.unproven) ? 'Evidence rule changed after the snapshot was saved.' : 'Material record update detected after snapshot.'),
                            L(lang, 'Reassessment option created.', 'Option de réévaluation créée.')
                          )
                        }
                        className="min-h-[34px] rounded bg-[#8A4B00] px-2.5 text-xs font-medium text-white"
                      >
                        {L(lang, 'Request reassessment', 'Demander une réévaluation')}
                      </button>
                    )}
                  </div>
                );
              })}
              {proj.reassessments.map((re) => (
                <div key={re.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#F2D3A8] bg-[#FDF4E7] p-2.5 text-xs">
                  <span>
                    <strong>{re.submissionId}</strong> — {re.reason} ({labelReassessmentStatus(lang, re.status)})
                  </span>
                  {re.status === 'available' && (
                    <button
              hidden={!can('reassess.manage')}
                      type="button"
                      onClick={() =>
                        handleAction(
                          openReassessment(state, actor, re.id),
                          L(lang, 'Reassessment opened; prior report preserved.', 'Réévaluation ouverte ; rapport précédent conservé.')
                        )
                      }
                      className="min-h-[32px] rounded bg-[#176480] px-2.5 text-xs font-medium text-white"
                    >
                      {L(lang, 'Open reassessment', 'Ouvrir')}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Human decision */}
          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
            <h2 className="text-sm font-semibold text-[#101820]">
              {L(lang, 'Reasoned human decision (no automatic award)', 'Décision humaine motivée (aucune attribution automatique)')}
            </h2>
            {assignmentDecisions(state, activeAssignment.id).map((d) => (
              <div key={d.id} className="rounded border border-[#C5DEC0] bg-[#EEF5EC] p-3 text-xs space-y-1">
                <strong className="text-[#35642B]">{labelDecisionType(lang, d.decision)} — {d.decidedByName} ({d.decidedAt})</strong>
                <p className="text-[#101820]">{d.reason}</p>
                <p className="text-[11px] text-[#52616B]">{d.authorityNote}</p>
              </div>
            ))}
            <div className="grid gap-2 sm:grid-cols-2">
              <select value={decisionChoice} onChange={(e) => setDecisionChoice(e.target.value as FinalDecision['decision'])} className="min-h-[36px] rounded border border-[#D9E0E3] px-2 text-xs">
                <option value="shortlist_recommendation">{labelDecisionType(lang, 'shortlist_recommendation')}</option>
                <option value="recommend_award">{labelDecisionType(lang, 'recommend_award')}</option>
                <option value="request_clarification">{labelDecisionType(lang, 'request_clarification')}</option>
                <option value="defer_decision">{labelDecisionType(lang, 'defer_decision')}</option>
                <option value="reject">{labelDecisionType(lang, 'reject')}</option>
              </select>
              <input type="text" value={decisionAuthority} onChange={(e) => setDecisionAuthority(e.target.value)} className="min-h-[36px] rounded border border-[#D9E0E3] px-2.5 text-xs" />
              <textarea rows={2} value={decisionReason} onChange={(e) => setDecisionReason(e.target.value)} placeholder={L(lang, 'Human rationale (approver role required in approval stage)', 'Justification humaine (rôle approbateur requis à l’étape approval)')} className="rounded border border-[#D9E0E3] p-2 text-xs sm:col-span-2" />
            </div>
            <button
              hidden={!can('decision.record')}
              type="button"
              onClick={() =>
                handleAction(
                  recordFinalDecision(state, actor, activeAssignment.id, decisionChoice, decisionReason, decisionAuthority),
                  L(lang, 'Human decision recorded.', 'Décision humaine enregistrée.')
                )
              }
              className="min-h-[38px] rounded bg-[#176480] px-3 text-xs font-medium text-white"
            >
              {L(lang, 'Record reasoned decision', 'Enregistrer la décision')}
            </button>
          </section>

          {/* Versioned Reports */}
          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#101820]">
                {L(lang, 'Versioned reports & controlled exports', 'Rapports versionnés et exports contrôlés')}
              </h2>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={reportNote}
                  onChange={(e) => setReportNote(e.target.value)}
                  placeholder={L(lang, 'Draft note', 'Note de brouillon')}
                  className="min-h-[36px] rounded border border-[#D9E0E3] px-2.5 text-xs"
                />
                <button
              hidden={!can('report.create')}
                  type="button"
                  onClick={() =>
                    handleAction(
                      createReportDraft(state, actor, activeAssignment.id, reportNote),
                      L(lang, 'Report draft created.', 'Brouillon de rapport créé.')
                    )
                  }
                  className="min-h-[36px] rounded bg-[#176480] px-3 text-xs font-medium text-white"
                >
                  {L(lang, 'Create draft report', 'Créer un brouillon')}
                </button>
              </div>
            </div>

            {proj.reports.map((rep) => (
              <div key={rep.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#D9E0E3] p-3 text-xs">
                <div>
                  <button
                    type="button"
                    onClick={() => setDrawerTarget({ kind: 'report', report: rep })}
                    className="font-semibold underline text-[#176480] hover:text-[#124F66]"
                  >
                    v{rep.versionNumber} — {rep.id}
                  </button>
                  <span className="ml-2 rounded bg-[#F8F8F8] px-1.5 py-0.5 text-[10px] font-medium">
                    {labelReportStatus(lang, rep.status)}
                  </span>
                  <p className="text-[#52616B]">
                    {rep.createdAt} · rubric v{rep.rubricVersionNumber}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {rep.status === 'draft' && (
                    <button
              hidden={!can('report.approve')}
                      type="button"
                      onClick={() =>
                        handleAction(
                          approveReport(state, actor, rep.id, 'Approved synthetic report version.'),
                          L(lang, 'Report approved; prior approved version superseded.', 'Rapport approuvé ; version précédente remplacée.')
                        )
                      }
                      className="min-h-[34px] rounded bg-[#35642B] px-2.5 text-xs font-medium text-white"
                    >
                      {L(lang, 'Approve', 'Approuver')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const prev = previewReport(state, actor, rep.id);
                      if (prev.authorized && prev.report) {
                        const exp = exportEvaluationReport(state, actor, rep.id, 'markdown');
                        if (exp.ok && exp.content) setPreviewText(exp.content);
                      }
                    }}
                    className="min-h-[34px] rounded border border-[#D9E0E3] bg-white px-2.5 text-xs font-medium text-[#101820]"
                  >
                    {L(lang, 'Preview', 'Aperçu')}
                  </button>
                  <button
                    type="button"
                    disabled={rep.status === 'draft'}
                    title={rep.status === 'draft' ? L(lang, 'Approve report before exporting', 'Approuvez le rapport avant l’export') : undefined}
                    onClick={() => {
                      const exp = exportEvaluationReport(state, actor, rep.id, 'markdown');
                      if (exp.ok && exp.filename && exp.content && exp.mime) {
                        triggerDownload(exp.filename, exp.content, exp.mime);
                      } else if (exp.error) {
                        setErrorMsg(exp.error);
                      }
                    }}
                    className="min-h-[34px] rounded border border-[#176480] bg-white px-2.5 text-xs font-medium text-[#176480] disabled:opacity-40"
                  >
                    Markdown
                  </button>
                  <button
                    type="button"
                    disabled={rep.status === 'draft'}
                    title={rep.status === 'draft' ? L(lang, 'Approve report before exporting', 'Approuvez le rapport avant l’export') : undefined}
                    onClick={() => {
                      const exp = exportEvaluationReport(state, actor, rep.id, 'csv');
                      if (exp.ok && exp.filename && exp.content && exp.mime) {
                        triggerDownload(exp.filename, exp.content, exp.mime);
                      } else if (exp.error) {
                        setErrorMsg(exp.error);
                      }
                    }}
                    className="min-h-[34px] rounded border border-[#176480] bg-white px-2.5 text-xs font-medium text-[#176480] disabled:opacity-40"
                  >
                    CSV
                  </button>
                </div>
              </div>
            ))}

            {previewText && (
              <pre className="max-h-72 overflow-auto rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 text-[11px] text-[#101820] whitespace-pre-wrap">
                {previewText}
              </pre>
            )}
          </section>
        </div>
      )}

      <EvidenceDetailDrawer
        state={state}
        actor={actor}
        assignment={activeAssignment ?? workspace.assignments[0]?.assignment}
        target={drawerTarget}
        lang={lang}
        onClose={() => setDrawerTarget(null)}
      />
    </div>
  );
};
