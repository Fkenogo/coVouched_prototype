import React, { useMemo, useState } from 'react';
import { ExperienceTotal } from '../components/ExperienceTotal';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Download,
  FileText,
  Filter,
  Handshake,
  Lock,
  Plus,
  Save,
  Search,
  ShieldAlert,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  AssignmentShortlistEntry,
  DemoState,
  EvidenceAssessmentStatus,
  EvidenceConfidence,
  InstitutionWorkspaceType,
  Language,
  PersonaId,
  addInstitutionalShortlistCandidate,
  approveReport,
  assignmentDecisions,
  assignmentReports,
  WITHHELD,
  approveRubric,
  createInstitutionalAssignment,
  createInstitutionalPartnership,
  createReportDraft,
  exportEvaluationReport,
  filterInstitutionalMatrixRows,
  filterInstitutionalShortlist,
  getAcademicWorkspaceProjection,
  getInstitutionAnalytics,
  getInstitutionContext,
  getInstitutionalEvidenceReview,
  getInstitutionalMatrix,
  getInstitutionalReadiness,
  getInstitutionMemberships,
  getInstitutionalState,
  getLatestDraftRubric,
  getActiveRubric,
  getSharedShortlistPreview,
  issueAcademicCredential,
  listInstitutionAssignments,
  openInstitutionalApproval,
  openInstitutionalEvaluation,
  reassessInstitutionalShortlistSnapshot,
  recordFinalDecision,
  recordInstitutionalAssessment,
  recordShortlistEvidenceDecision,
  removeInstitutionalShortlistCandidate,
  requestCandidateEvidence,
  reviewCredentialVerification,
  revokeInstitutionalShortlistShare,
  searchInstitutionalCandidates,
  selectInstitutionalShortlistCandidate,
  shareInstitutionalShortlistWithClient,
  updateInstitutionalPartnershipStatus,
  type InstitutionalCandidateSummary,
  type InstitutionalDiscoveryFilters,
  type InstitutionalMatrixFilter,
  type InstitutionalMatrixRow,
} from '../domain';
import {
  labelAssessmentStatus,
  labelEvidenceConfidence,
  labelMandatoryStatus,
  labelReportStatus,
  labelReviewerRole,
  labelRubricStatus,
  labelAssignmentStatus,
  labelDecisionType,
} from './evaluationLabels';
import { DocumentIntakePanel } from './DocumentIntakePanel';
import { EvaluationSwitch, TeamEvaluationWorkspace } from './TeamEvaluationWorkspace';
import { DrawerTarget, EvidenceDetailDrawer } from './EvidenceDetailDrawer';
import type { AcademicTab, ProcurementStep } from '../components/AppShell';

const L = (lang: Language, en: string, fr: string) => (lang === 'fr' ? fr : en);

export interface EvidenceTarget {
  entryId?: string;
  personId?: string;
  roleId?: string;
  submissionId?: string;
  subjectId?: string;
}

interface SharedPanelProps {
  state: DemoState;
  lang: Language;
  actor: PersonaId;
  assignmentId?: string;
  onUpdateState?: (next: DemoState) => void;
  onNotify?: (msg: string) => void;
}

function downloadText(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const STEP_LABELS: { id: string; en: string; fr: string }[] = [
  { id: 'assignment', en: '1. Assignment', fr: '1. Mission' },
  { id: 'shortlist', en: '2. Shortlist / submitted nominees', fr: '2. Présélection / candidats soumis' },
  { id: 'matrix', en: '3. Evaluation matrix', fr: '3. Matrice d’évaluation' },
  { id: 'evidence', en: '4. Candidate evidence', fr: '4. Preuves du candidat' },
  { id: 'report', en: '5. Report and audit', fr: '5. Rapport et audit' },
];

export const FiveStepRail: React.FC<{
  lang: Language;
  activeStep: ProcurementStep | '';
  onChangeStep: (step: ProcurementStep) => void;
  submittedNominees?: boolean;
}> = ({ lang, activeStep, onChangeStep, submittedNominees }) => (
  <nav
    className="flex gap-1.5 overflow-x-auto pb-1"
    aria-label={L(lang, 'Five-step evaluation workflow', 'Parcours d’évaluation en cinq étapes')}
  >
    {STEP_LABELS.map((item, index) => {
      const active = activeStep === item.id;
      const label =
        index === 1 && submittedNominees
          ? L(lang, '2. Submitted bids & nominees', '2. Offres et candidats soumis')
          : L(lang, item.en, item.fr);
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => onChangeStep(item.id as ProcurementStep)}
          aria-current={active ? 'step' : undefined}
          className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded border px-3 text-xs font-medium ${
            active
              ? 'border-[#176480] bg-[#176480] text-white'
              : 'border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
          }`}
        >
          {label}
        </button>
      );
    })}
  </nav>
);

function actionLabel(lang: Language, code: string): string {
  const map: Record<string, [string, string]> = {
    mandatory_gap: ['Open mandatory gap', 'Écart obligatoire ouvert'],
    pending_verification: ['Pending verification', 'Vérification en attente'],
    incomplete_assessment: ['Assessment incomplete', 'Évaluation incomplète'],
    vacant_role: ['Vacant position', 'Poste vacant'],
    clarification_open: ['Clarification open', 'Précision en cours'],
    evidence_changed: ['Evidence changed — reassess', 'Preuve modifiée — réévaluer'],
    earlier_evidence_rule: ['Earlier evidence rule — reassess', 'Ancienne règle de preuve — réévaluer'],
    unconfirmed_evidence_history: ['Review status unconfirmed — reassess', 'Statut de vérification non confirmé — réévaluer'],
  };
  const entry = map[code];
  return entry ? L(lang, entry[0], entry[1]) : code;
}

function confidenceTone(value: string): string {
  if (value === 'independently_confirmed' || value === 'confirmed') {
    return 'bg-[#EEF5EC] text-[#35642B] border-[#C5DEC0]';
  }
  if (value === 'pending_verification' || value === 'unverified_registration') {
    return 'bg-[#FDF4E7] text-[#8A4B00] border-[#F2D3A8]';
  }
  if (value === 'none') return 'bg-[#F8F8F8] text-[#52616B] border-[#D9E0E3]';
  return 'bg-[#EEF6FA] text-[#176480] border-[#C6DEEA]';
}

/* ------------------------------------------------------------------ */
/* Shared Evaluation Matrix (Organisation, Recruitment, Procurement)   */
/* ------------------------------------------------------------------ */

export const EvaluationMatrixPanel: React.FC<
  SharedPanelProps & {
    onOpenEvidence: (target: EvidenceTarget) => void;
    onSelectRow?: (row: InstitutionalMatrixRow) => void;
    readOnlyNote?: string;
  }
> = ({ state, lang, actor, assignmentId = '', onOpenEvidence, readOnlyNote }) => {
  const [filter, setFilter] = useState<InstitutionalMatrixFilter>('all');
  const matrix = useMemo(
    () => getInstitutionalMatrix(state, actor, assignmentId),
    [state, actor, assignmentId]
  );
  if (!matrix.authorized) {
    return (
      <div role="alert" className="rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] p-4 text-sm text-[#B42318]">
        <p className="font-medium">{L(lang, 'Matrix access denied', 'Accès refusé à la matrice')}</p>
        <p className="mt-1 text-xs">{matrix.reason}</p>
      </div>
    );
  }
  const filtered = filterInstitutionalMatrixRows(matrix.rows, filter);
  const filterLabels: { id: InstitutionalMatrixFilter; en: string; fr: string }[] = [
    { id: 'all', en: 'All', fr: 'Tous' },
    { id: 'vacant', en: 'Vacant', fr: 'Vacants' },
    { id: 'has_gaps', en: 'Has gaps', fr: 'Lacunes' },
    { id: 'pending_verification', en: 'Pending verification', fr: 'Vérification en attente' },
    { id: 'fully_compliant', en: 'Fully compliant', fr: 'Entièrement conformes' },
  ];
  const summary = matrix.summary;
  const isProcurement = matrix.workspaceType === 'procurement' && (matrix.submissionSummaries?.length ?? 0) > 0;
  const cards = [
    isProcurement
      ? {
          label: L(lang, 'Weighted points per submission', 'Points pondérés par soumission'),
          value: L(
            lang,
            `${matrix.submissionSummaries!.length} bids · / ${summary.totalPossibleWeight} each`,
            `${matrix.submissionSummaries!.length} offres · / ${summary.totalPossibleWeight} chacune`
          ),
          sub: L(
            lang,
            'Calculated separately per competing submission below',
            'Calculés séparément par soumission concurrente ci-dessous'
          ),
        }
      : {
          label: L(lang, 'Weighted points achieved', 'Points pondérés obtenus'),
          value: `${summary.weightedPointsAchieved.toFixed(2)} / ${summary.totalPossibleWeight}`,
          sub: L(
            lang,
            `Recorded scores only · ${summary.completeScoreRowCount} of ${summary.scoredRowCount} positions complete`,
            `Notes consignées uniquement · ${summary.completeScoreRowCount} sur ${summary.scoredRowCount} postes complets`
          ),
        },
    {
      label: L(lang, 'Fully compliant nominees', 'Candidats entièrement conformes'),
      value: `${summary.fullyCompliantCount} / ${summary.roleCount}`,
      sub: L(lang, 'Mandatory requirements met, no pending verification', 'Exigences obligatoires satisfaites, aucune vérification en attente'),
    },
    {
      label: L(lang, 'Open mandatory gaps', 'Écarts obligatoires ouverts'),
      value: String(summary.openMandatoryGaps),
      sub: L(lang, 'Mandatory eligibility is separate from numeric scores', 'L’admissibilité obligatoire est distincte des notes'),
    },
    {
      label: L(lang, 'Pending verifications', 'Vérifications en attente'),
      value: String(summary.pendingVerifications),
      sub: L(lang, 'No automatic rejection is applied', 'Aucun rejet automatique n’est appliqué'),
    },
    {
      label: L(lang, 'Vacant positions / weight', 'Postes vacants / poids'),
      value: `${summary.vacantPositions} · ${summary.vacantWeight} pts`,
      sub: L(lang, 'Requires a documented human decision', 'Nécessite une décision humaine documentée'),
    },
  ];

  return (
    <section className="space-y-4" aria-label={L(lang, 'Evaluation matrix', 'Matrice d’évaluation')}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#101820]">
            <BarChart3 className="h-4 w-4 text-[#176480]" aria-hidden="true" />
            {L(lang, 'Evaluation matrix', 'Matrice d’évaluation')}
          </h2>
          <p className="mt-1 text-xs text-[#52616B]">
            {L(
              lang,
              'Scores belong to this assignment, rubric version and evidence snapshot. Mandatory eligibility is kept separate from weighted scores.',
              'Les notes sont propres à cette mission, version de grille et instantané de preuves. L’admissibilité obligatoire reste distincte des notes pondérées.'
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          {matrix.rubricVersionNumber !== undefined && (
            <span className="rounded border border-[#D9E0E3] bg-white px-2 py-1">
              {L(lang, 'Rubric v', 'Grille v')}
              {matrix.rubricVersionNumber} · {labelRubricStatus(lang, matrix.rubricStatus)}
            </span>
          )}
          {matrix.rubricStatus !== 'approved' && (
            <span className="rounded border border-[#F2D3A8] bg-[#FDF4E7] px-2 py-1 text-[#8A4B00]">
              {L(lang, 'Approved rubric required before official scores', 'Grille approuvée requise avant les notes officielles')}
            </span>
          )}
        </div>
      </div>

      {readOnlyNote && (
        <p className="rounded border border-[#C6DEEA] bg-[#EEF6FA] px-3 py-2 text-xs text-[#176480]">{readOnlyNote}</p>
      )}

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => (
          <div key={card.label} className="rounded-lg border border-[#D9E0E3] bg-white p-3">
            <p className="text-[11px] font-medium text-[#52616B]">{card.label}</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-[#101820]">{card.value}</p>
            <p className="mt-0.5 text-[10px] text-[#52616B]">{card.sub}</p>
          </div>
        ))}
      </div>

      {isProcurement && (
        <div
          className="rounded-lg border border-[#D9E0E3] bg-[#F8FAFB] p-3"
          aria-label={L(lang, 'Weighted results per submission', 'Résultats pondérés par soumission')}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#101820]">
              {L(lang, 'Weighted results per competing submission', 'Résultats pondérés par soumission concurrente')}
            </p>
            <p className="text-[10px] text-[#52616B]">
              {L(
                lang,
                'Assignment-wide gap and pending counts remain aggregated above; competing submissions are never summed together.',
                'Les compteurs globaux d’écarts et de vérifications restent agrégés ci-dessus ; les soumissions concurrentes ne sont jamais additionnées.'
              )}
            </p>
          </div>
          <div className="mt-2 grid gap-2 md:grid-cols-2">
            {matrix.submissionSummaries!.map((sub) => (
              <div key={sub.submissionId} className="rounded border border-[#D9E0E3] bg-white p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#101820]">{sub.bidderName}</p>
                    <p className="text-[10px] text-[#52616B]">
                      {L(lang, `Submission v${sub.versionNumber}`, `Soumission v${sub.versionNumber}`)}
                    </p>
                  </div>
                  <p className="text-base font-semibold tabular-nums text-[#176480]">
                    {sub.weightedPointsAchieved.toFixed(2)} / {sub.totalPossibleWeight}
                  </p>
                </div>
                <p className="mt-1.5 text-[10px] text-[#52616B]">
                  {L(
                    lang,
                    `${sub.completeRoleCount} of ${sub.totalRoleCount} roles complete · ${sub.openMandatoryGaps} gap(s) · ${sub.pendingVerifications} pending · ${sub.vacantPositions} vacant`,
                    `${sub.completeRoleCount} sur ${sub.totalRoleCount} rôles complets · ${sub.openMandatoryGaps} écart(s) · ${sub.pendingVerifications} en attente · ${sub.vacantPositions} vacant(s)`
                  )}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5" role="group" aria-label={L(lang, 'Matrix filters', 'Filtres de matrice')}>
        {filterLabels.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            aria-pressed={filter === item.id}
            className={`min-h-[36px] rounded border px-3 text-xs font-medium ${
              filter === item.id
                ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                : 'border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
            }`}
          >
            {L(lang, item.en, item.fr)}
          </button>
        ))}
      </div>

      {matrix.rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#D9E0E3] bg-white p-5 text-sm text-[#52616B]">
          {L(
            lang,
            'No matrix rows yet. Add shortlisted candidates (or receive submitted nominees) and approve the rubric.',
            'Aucune ligne pour le moment. Ajoutez des candidats présélectionnés (ou recevez les candidats soumis) et approuvez la grille.'
          )}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#D9E0E3] bg-white p-5 text-sm text-[#52616B]">
          {L(lang, 'No rows match this filter.', 'Aucune ligne ne correspond à ce filtre.')}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#D9E0E3] bg-white">
          <table className="min-w-[920px] w-full text-left text-xs">
            <thead className="border-b border-[#D9E0E3] bg-[#F8F8F8] text-[11px] uppercase tracking-wide text-[#52616B]">
              <tr>
                <th className="px-3 py-2.5">{L(lang, 'Position / role', 'Poste / rôle')}</th>
                <th className="px-3 py-2.5">{L(lang, 'Weight', 'Poids')}</th>
                <th className="px-3 py-2.5">{L(lang, 'Candidate / vacancy', 'Candidat / vacance')}</th>
                <th className="px-3 py-2.5">{L(lang, 'Mandatory compliance', 'Conformité obligatoire')}</th>
                <th className="px-3 py-2.5">{L(lang, 'Evidence', 'Preuve')}</th>
                <th className="px-3 py-2.5">{L(lang, 'Pending verification', 'Vérif. en attente')}</th>
                <th className="px-3 py-2.5">{L(lang, 'Score / weighted', 'Note / pondéré')}</th>
                <th className="px-3 py-2.5">{L(lang, 'Outstanding actions', 'Actions restantes')}</th>
                <th className="px-3 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E0E3]">
              {filtered.map((row) => (
                <tr key={row.key} className={row.vacant ? 'bg-[#FDF9F2]' : ''}>
                  <td className="px-3 py-3">
                    <p className="font-semibold text-[#101820]">
                      {lang === 'fr' ? row.roleTitleFr : row.roleTitleEn}
                    </p>
                    {row.benchCount > 0 && (
                      <p className="mt-0.5 text-[10px] text-[#52616B]">
                        {row.benchCount} {L(lang, 'alternative(s) on shortlist', 'alternative(s) présélectionnée(s)')}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-3 tabular-nums">{row.roleWeightPoints} pts</td>
                  <td className="px-3 py-3">
                    <p className="font-medium text-[#101820]">
                      {row.vacant ? L(lang, 'Vacant position', 'Poste vacant') : row.subjectName}
                    </p>
                    {row.subjectKind === 'firm' && (
                      <span className="text-[10px] text-[#52616B]">{L(lang, 'Firm & proposal evidence', 'Preuves cabinet et proposition')}</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`inline-flex rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                        row.mandatoryStatus === 'eligible'
                          ? 'border-[#C5DEC0] bg-[#EEF5EC] text-[#35642B]'
                          : row.mandatoryStatus === 'pending_verification'
                            ? 'border-[#F2D3A8] bg-[#FDF4E7] text-[#8A4B00]'
                            : 'border-[#F5C2C0] bg-[#FEF2F2] text-[#B42318]'
                      }`}
                    >
                      {labelMandatoryStatus(lang, row.mandatoryStatus)}
                    </span>
                    <p className="mt-1 text-[10px] text-[#52616B]">
                      {row.mandatoryCompliantCount}/{row.mandatoryTotal} {L(lang, 'met', 'satisfaits')}
                      {row.mandatoryGapCount > 0 ? ` · ${row.mandatoryGapCount} ${L(lang, 'gap(s)', 'écart(s)')}` : ''}
                    </p>
                  </td>
                  <td className="px-3 py-3">
                    <span className={`inline-flex rounded border px-1.5 py-0.5 text-[10px] font-medium ${confidenceTone(row.evidenceStatus)}`}>
                      {labelEvidenceConfidence(lang, row.evidenceStatus)}
                    </span>
                    <p className="mt-1 text-[10px] text-[#52616B]">
                      {row.score === null
                        ? L(lang, 'Assessment incomplete', 'Évaluation incomplète')
                        : L(lang, 'Score based on recorded evidence', 'Note fondée sur les preuves consignées')}
                    </p>
                  </td>
                  <td className="px-3 py-3 tabular-nums">
                    {row.pendingVerificationCount > 0 ? (
                      <span className="font-semibold text-[#8A4B00]">{row.pendingVerificationCount}</span>
                    ) : (
                      <span className="text-[#52616B]">0</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    {row.score === null ? (
                      <span className="text-[11px] text-[#8A4B00]">
                        {L(lang, 'Not scored yet', 'Pas encore noté')}
                      </span>
                    ) : (
                      <>
                        <p className="font-semibold tabular-nums text-[#101820]">
                          {row.score.toFixed(2)} / 100
                        </p>
                        <p className="text-[11px] tabular-nums text-[#176480]">
                          {row.weightedContribution !== null
                            ? `${row.roleWeightPoints} × ${row.score.toFixed(2)} / 100 = ${row.weightedContribution.toFixed(2)}`
                            : '—'}
                        </p>
                      </>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    {row.outstandingActions.length === 0 ? (
                      <span className="text-[11px] text-[#35642B]">{L(lang, 'None', 'Aucune')}</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {row.outstandingActions.map((code) => (
                          <span
                            key={code}
                            className="inline-flex rounded border border-[#F2D3A8] bg-[#FDF4E7] px-1.5 py-0.5 text-[10px] text-[#8A4B00]"
                          >
                            {actionLabel(lang, code)}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    {!row.vacant && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenEvidence({
                            submissionId: row.submissionId,
                            subjectId: row.subjectId,
                            roleId: row.roleId,
                            personId: row.personId,
                            entryId: row.shortlistEntryId,
                          });
                        }}
                        className="min-h-[36px] rounded border border-[#176480] bg-white px-2.5 text-[11px] font-medium text-[#176480] hover:bg-[#EEF6FA]"
                      >
                        {L(lang, 'Review evidence', 'Voir les preuves')}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-[11px] text-[#52616B]">
        {L(
          lang,
          'Denominators: weighted points use the sum of role weights in this matrix; achieved points include only complete recorded scores. Incomplete rows are shown as incomplete and never estimated in this official matrix.',
          'Dénominateurs : les points pondérés utilisent la somme des poids des rôles de cette matrice ; les points obtenus n’incluent que les notes consignées complètes. Les lignes incomplètes restent incomplètes et ne sont jamais estimées dans cette matrice officielle.'
        )}
      </p>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Shared Candidate Evidence Panel                                     */
/* ------------------------------------------------------------------ */

const CriterionCard: React.FC<{
  state: DemoState;
  lang: Language;
  actor: PersonaId;
  assignmentId: string;
  review: Extract<ReturnType<typeof getInstitutionalEvidenceReview>, { authorized: true }>;
  criterionEntry: Extract<ReturnType<typeof getInstitutionalEvidenceReview>, { authorized: true }>['criteria'][number];
  onUpdateState: (next: DemoState) => void;
  onNotify: (msg: string) => void;
}> = ({ state, lang, actor, assignmentId, review, criterionEntry, onUpdateState, onNotify }) => {
  const { criterion, assessment } = criterionEntry;
  const [status, setStatus] = useState<EvidenceAssessmentStatus>(
    assessment?.status ?? criterionEntry.suggestedStatus
  );
  const [score, setScore] = useState<string>(
    assessment?.score !== null && assessment?.score !== undefined
      ? String(assessment.score)
      : ''
  );
  const [rationale, setRationale] = useState<string>(assessment?.rationale === WITHHELD ? '' : assessment?.rationale ?? '');
  const [reasonByRef, setReasonByRef] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const recordDecision = (refId: string, decision: 'included' | 'excluded') => {
    const reason = reasonByRef[refId]?.trim() ?? '';
    if (!reason) {
      setFeedback(L(lang, 'Enter a recorded reason before including or excluding evidence.', 'Saisissez un motif consigné avant d’inclure ou d’exclure une preuve.'));
      return;
    }
    if (!review.shortlistEntryId) return;
    const res = recordShortlistEvidenceDecision(state, actor, assignmentId, review.shortlistEntryId, {
      criterionId: criterion.id,
      refId,
      decision,
      reason,
    });
    if (res.error) {
      setFeedback(res.error);
      return;
    }
    onUpdateState(res.nextState);
    setFeedback(null);
    onNotify(L(lang, 'Evidence decision recorded with reason.', 'Décision de preuve consignée avec motif.'));
  };

  const saveAssessment = () => {
    if (!rationale.trim()) {
      setFeedback(L(lang, 'An evaluator rationale is required.', 'Un motif d’évaluation est requis.'));
      return;
    }
    const numericScore = score === '' ? null : Number(score);
    const res = recordInstitutionalAssessment(state, actor, {
      assignmentId,
      submissionId: review.submissionId,
      subjectId: review.subjectId,
      criterionId: criterion.id,
      status,
      score: criterion.mandatory ? null : numericScore,
      rationale,
      evidenceRefs: criterionEntry.evidenceRefs,
    });
    if (res.error) {
      setFeedback(res.error);
      return;
    }
    onUpdateState(res.nextState);
    setFeedback(null);
    onNotify(L(lang, 'Human assessment recorded.', 'Évaluation humaine consignée.'));
  };

  const mandatory = criterion.mandatory;
  const latestDecisions = criterionEntry.decisions;

  return (
    <article className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-[#101820]">
            {lang === 'fr' ? criterion.titleFr : criterion.titleEn}
          </h3>
          <p className="mt-0.5 text-xs text-[#52616B]">
            {lang === 'fr' ? criterion.descriptionFr : criterion.descriptionEn}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-1.5 text-[10px]">
          <span
            className={`rounded border px-1.5 py-0.5 font-medium ${
              mandatory
                ? 'border-[#F2D3A8] bg-[#FDF4E7] text-[#8A4B00]'
                : 'border-[#C6DEEA] bg-[#EEF6FA] text-[#176480]'
            }`}
          >
            {mandatory ? L(lang, 'Mandatory', 'Obligatoire') : L(lang, 'Scored', 'Noté')}
          </span>
          {!mandatory && (
            <span className="rounded border border-[#D9E0E3] bg-[#F8F8F8] px-1.5 py-0.5 text-[#52616B]">
              {criterion.weightPercent}% · {criterion.maxPoints} pts max
            </span>
          )}
        </div>
      </div>

      <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-2.5 text-xs">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#52616B]">
          {L(lang, 'Role requirement source citation', 'Citation de l’exigence du rôle')}
        </p>
        <p className="mt-1 text-[#101820]">
          <strong>{criterionEntry.sourceCitation.documentName}</strong>
          {criterionEntry.sourceCitation.section ? ` · ${criterionEntry.sourceCitation.section}` : ''}
          {criterionEntry.sourceCitation.page ? ` · ${criterionEntry.sourceCitation.page}` : ''}
        </p>
        {criterionEntry.sourceCitation.quote && (
          <p className="mt-0.5 italic text-[#52616B]">“{criterionEntry.sourceCitation.quote}”</p>
        )}
        <p className="mt-1 text-[11px] text-[#52616B]">
          {L(lang, 'Acceptable evidence: ', 'Preuve acceptée : ')}
          {lang === 'fr' ? criterion.acceptableEvidenceFr : criterion.acceptableEvidenceEn}
        </p>
      </div>

      <div className="grid gap-2 md:grid-cols-2">
        <div className="rounded border border-[#D9E0E3] p-2.5 text-xs">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#52616B]">
            {L(lang, 'Evidence matching suggestion (human review required)', 'Suggestion de correspondance (revue humaine requise)')}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <span className="rounded border border-[#D9E0E3] bg-[#F8F8F8] px-1.5 py-0.5 text-[10px] font-medium">
              {labelAssessmentStatus(lang, criterionEntry.suggestedStatus)}
            </span>
            <span className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${confidenceTone(criterionEntry.suggestedConfidence)}`}>
              {labelEvidenceConfidence(lang, criterionEntry.suggestedConfidence)}
            </span>
          </div>
          <p className="mt-1.5 text-[#52616B]">
            {lang === 'fr' ? criterionEntry.rationaleFr : criterionEntry.rationaleEn}
          </p>
          {(lang === 'fr' ? criterionEntry.gapsFr : criterionEntry.gapsEn).length > 0 && (
            <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[11px] text-[#8A4B00]">
              {(lang === 'fr' ? criterionEntry.gapsFr : criterionEntry.gapsEn).map((gap) => (
                <li key={gap}>{gap}</li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded border border-[#D9E0E3] p-2.5 text-xs">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#52616B]">
            {L(lang, 'Qualifying experience (overlap counted once)', 'Expérience admissible (chevauchements comptés une fois)')}
          </p>
          {criterionEntry.qualifyingMonths !== undefined ? (
            <p className="mt-1 text-base font-semibold tabular-nums text-[#101820]">
              <ExperienceTotal months={criterionEntry.qualifyingMonths} incomplete={Boolean(criterionEntry.qualifyingMonthsIncomplete)} lang={lang} />
            </p>
          ) : (
            <p className="mt-1 text-[#52616B]">{L(lang, 'Not an elapsed-time criterion.', 'Critère sans durée écoulée.')}</p>
          )}
          {(lang === 'fr' ? criterionEntry.assumptionsFr : criterionEntry.assumptionsEn).length > 0 && (
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[10px] text-[#52616B]">
              {(lang === 'fr' ? criterionEntry.assumptionsFr : criterionEntry.assumptionsEn).map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="text-xs">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#52616B]">
          {L(lang, 'Authorised evidence references', 'Références de preuves autorisées')} ({criterionEntry.evidenceRefs.length})
        </p>
        {criterionEntry.evidenceRefs.length === 0 ? (
          <p className="mt-1 rounded border border-dashed border-[#D9E0E3] bg-[#F8F8F8] p-2 text-[11px] text-[#52616B]">
            {L(lang, 'No authorised evidence reference matched this criterion.', 'Aucune référence autorisée ne correspond à ce critère.')}
          </p>
        ) : (
          <ul className="mt-1.5 space-y-2">
            {criterionEntry.evidenceRefs.map((ref) => {
              const prior = [...latestDecisions].reverse().find((d) => d.refId === ref.refId);
              const decisionKey = `${criterion.id}:${ref.refId}`;
              return (
                <li key={ref.id} className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-[#101820]">{ref.label}</p>
                      <p className="mt-0.5 text-[10px] text-[#52616B]">
                        {ref.type === 'work_passport_record'
                          ? L(lang, 'Work Passport record', 'Expérience du passeport')
                          : ref.type === 'credential'
                            ? L(lang, 'Qualification / registration credential', 'Titre de qualification / inscription')
                            : L(lang, 'Submitted document', 'Document soumis')}
                        {ref.dates ? ` · ${ref.dates}` : ''}
                        {ref.scope ? ` · ${ref.scope}` : ''}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium ${confidenceTone(ref.verificationSource)}`}>
                      {labelEvidenceConfidence(lang, ref.verificationSource)}
                    </span>
                  </div>
                  {ref.snapshotSummary && (
                    <p className="mt-1 text-[10px] text-[#52616B]">{ref.snapshotSummary}</p>
                  )}
                  {prior && (
                    <p className="mt-1 text-[10px] font-medium text-[#176480]">
                      {prior.decision === 'excluded'
                        ? L(lang, 'Excluded by evaluator: ', 'Exclue par l’évaluateur : ')
                        : L(lang, 'Included by evaluator: ', 'Incluse par l’évaluateur : ')}
                      {prior.reason}
                    </p>
                  )}
                  {review.canIncludeExcludeEvidence && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <input
                        type="text"
                        value={reasonByRef[ref.refId] ?? ''}
                        onChange={(e) => setReasonByRef((prev) => ({ ...prev, [ref.refId]: e.target.value }))}
                        placeholder={L(lang, 'Reason for include / exclude (required)', 'Motif d’inclusion / exclusion (requis)')}
                        aria-label={L(lang, 'Reason for evidence decision', 'Motif de décision sur la preuve')}
                        className="min-h-[34px] min-w-[180px] flex-1 rounded border border-[#D9E0E3] bg-white px-2 text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => recordDecision(ref.refId, 'included')}
                        className="min-h-[34px] rounded border border-[#C5DEC0] bg-[#EEF5EC] px-2 text-[11px] font-medium text-[#35642B]"
                      >
                        {L(lang, 'Include', 'Inclure')}
                      </button>
                      <button
                        type="button"
                        onClick={() => recordDecision(ref.refId, 'excluded')}
                        className="min-h-[34px] rounded border border-[#F5C2C0] bg-[#FEF2F2] px-2 text-[11px] font-medium text-[#B42318]"
                      >
                        {L(lang, 'Exclude', 'Exclure')}
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {!review.canIncludeExcludeEvidence && review.workspaceType === 'procurement' && (
        <p className="rounded border border-[#C6DEEA] bg-[#EEF6FA] px-2.5 py-2 text-[11px] text-[#176480]">
          <Lock className="mr-1 inline h-3 w-3" aria-hidden="true" />
          {L(
            lang,
            'Submitted nomination evidence is preserved as an authorised snapshot. Evidence cannot be swapped for public discovery here; recorded clarifications or formal reassessment apply.',
            'Les preuves de la nomination soumise sont conservées comme instantané autorisé. Les preuves ne peuvent pas être remplacées par la découverte publique ; les précisions consignées ou la réévaluation formelle s’appliquent.'
          )}
        </p>
      )}

      <div className="rounded border border-[#D9E0E3] bg-[#FAFBFC] p-3 text-xs space-y-2">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#52616B]">
          {L(lang, 'Human assessment', 'Évaluation humaine')} · {assessment ? L(lang, 'latest recorded', 'dernière consignée') : L(lang, 'not recorded yet', 'non consignée')}
        </p>
        {assessment && (
          <p className="text-[11px] text-[#52616B]">
            {assessment.reviewerName} · {labelReviewerRole(lang, assessment.reviewerRole)} · {assessment.updatedAt}
          </p>
        )}
        <div className="grid gap-2 sm:grid-cols-3">
          <label className="text-[11px]">
            <span className="block font-medium text-[#52616B]">{L(lang, 'Status', 'Statut')}</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as EvidenceAssessmentStatus)}
              disabled={!review.canRecordAssessment}
              className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] bg-white px-2 text-xs"
            >
              {(['met', 'partly_met', 'not_met', 'not_evidenced', 'pending_verification', 'not_applicable'] as EvidenceAssessmentStatus[]).map((s) => (
                <option key={s} value={s}>
                  {labelAssessmentStatus(lang, s)}
                </option>
              ))}
            </select>
          </label>
          {!mandatory && (
            <label className="text-[11px]">
              <span className="block font-medium text-[#52616B]">
                {L(lang, 'Score', 'Note')} (0–{criterion.maxPoints})
              </span>
              <input
                type="number"
                min={0}
                max={criterion.maxPoints}
                step="any"
                value={score}
                onChange={(e) => setScore(e.target.value)}
                disabled={!review.canRecordAssessment}
                className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] bg-white px-2 text-xs tabular-nums"
              />
            </label>
          )}
        </div>
        <label className="block text-[11px]">
          <span className="font-medium text-[#52616B]">{L(lang, 'Evaluator rationale (required)', 'Motif de l’évaluateur (requis)')}</span>
          <textarea
            rows={2}
            value={rationale}
            onChange={(e) => setRationale(e.target.value)}
            disabled={!review.canRecordAssessment}
            placeholder={L(lang, 'Explain how the authorised evidence supports this status and score.', 'Expliquez comment les preuves autorisées soutiennent ce statut et cette note.')}
            className="mt-1 w-full rounded border border-[#D9E0E3] bg-white p-2 text-xs"
          />
        </label>
        {feedback && <p className="text-[11px] font-medium text-[#B42318]">{feedback}</p>}
        {!review.canRecordAssessment ? (
          <p className="text-[11px] text-[#52616B]">
            {L(
              lang,
              'Recording assessments is available to authorised evaluators while the assignment is under evaluation and the rubric is approved.',
              'La saisie des évaluations est réservée aux évaluateurs autorisés lorsque la mission est en évaluation et la grille approuvée.'
            )}
          </p>
        ) : (
          <button
            type="button"
            onClick={saveAssessment}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded bg-[#176480] px-3 text-xs font-medium text-white hover:bg-[#125066]"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            {L(lang, 'Save assessment', 'Enregistrer l’évaluation')}
          </button>
        )}
      </div>
      {state.evaluation && null}
    </article>
  );
};

export const CandidateEvidencePanel: React.FC<
  SharedPanelProps & {
    target: EvidenceTarget | null;
    onBack?: () => void;
    onSelectTarget?: (target: EvidenceTarget) => void;
    availableTargets?: EvidenceTarget[];
  }
> = ({ state, lang, actor, assignmentId = '', target, onUpdateState, onNotify, onBack, availableTargets }) => {
  const [requestQuestion, setRequestQuestion] = useState('');
  const [requestCriterion, setRequestCriterion] = useState('');
  const [reassessReason, setReassessReason] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const review = useMemo(
    () =>
      target
        ? getInstitutionalEvidenceReview(state, actor, assignmentId, {
            entryId: target.entryId,
            personId: target.personId ?? target.subjectId,
            roleId: target.roleId,
            submissionId: target.submissionId,
            subjectId: target.subjectId,
          })
        : null,
    [state, actor, assignmentId, target]
  );

  if (!target) {
    return (
      <div className="rounded-lg border border-dashed border-[#D9E0E3] bg-white p-5 text-sm text-[#52616B]">
        {L(
          lang,
          'Select a candidate or submitted nominee from the evaluation matrix (or shortlist) to review supporting evidence.',
          'Sélectionnez un candidat ou un candidat soumis depuis la matrice (ou la présélection) pour examiner les preuves.'
        )}
      </div>
    );
  }
  if (!review || !review.authorized) {
    return (
      <div role="alert" className="rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] p-4 text-sm text-[#B42318]">
        <p className="font-medium">{L(lang, 'Evidence review unavailable', 'Examen des preuves indisponible')}</p>
        <p className="mt-1 text-xs">{review && 'reason' in review ? review.reason : 'Evidence target not found.'}</p>
      </div>
    );
  }

  const submitRequest = () => {
    if (!review.personId) {
      setFeedback(L(lang, 'No individual candidate is attached to this firm/proposal evidence.', 'Aucun candidat individuel n’est associé à ces preuves cabinet/proposition.'));
      return;
    }
    if (!requestCriterion.trim() || !requestQuestion.trim()) {
      setFeedback(L(lang, 'Enter both the requirement and the question.', 'Saisissez l’exigence et la question.'));
      return;
    }
    const res = requestCandidateEvidence(state, actor, {
      assignmentId,
      submissionId: review.submissionId,
      targetPersonId: review.personId,
      criterionLabel: requestCriterion,
      question: requestQuestion,
    });
    if (res.error) {
      setFeedback(res.error);
      return;
    }
    onUpdateState?.(res.nextState);
    setRequestCriterion('');
    setRequestQuestion('');
    setFeedback(null);
    onNotify?.(L(lang, 'Evidence request sent to the candidate.', 'Demande de preuve envoyée au candidat.'));
  };

  const reassess = () => {
    if (!review.shortlistEntryId) return;
    const res = reassessInstitutionalShortlistSnapshot(
      state,
      actor,
      assignmentId,
      review.shortlistEntryId,
      reassessReason
    );
    if (res.error) {
      setFeedback(res.error);
      return;
    }
    onUpdateState?.(res.nextState);
    setReassessReason('');
    setFeedback(null);
    onNotify?.(
      L(
        lang,
        'Snapshot reassessed. Prior snapshot is preserved in history.',
        'Instantané réévalué. L’instantané précédent est conservé dans l’historique.'
      )
    );
  };

  return (
    <section className="space-y-4" aria-label={L(lang, 'Candidate evidence', 'Preuves du candidat')}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="mb-2 inline-flex min-h-[34px] items-center gap-1 text-xs font-medium text-[#176480]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {L(lang, 'Back to matrix', 'Retour à la matrice')}
            </button>
          )}
          <h2 className="text-base font-semibold text-[#101820]">
            {review.subjectName} — {lang === 'fr' ? review.roleTitleFr : review.roleTitleEn}
          </h2>
          <p className="mt-1 text-xs text-[#52616B]">
            {L(lang, 'Snapshot captured', 'Instantané capturé le')} {review.snapshotCapturedAt ?? '—'}
            {review.submissionRef ? ` · ${review.submissionRef}` : ''}
            {review.workspaceType === 'procurement'
              ? ` · ${L(lang, 'Submitted nominee', 'Candidat soumis')}`
              : ` · ${L(lang, 'Public Work Passport evidence', 'Preuves publiques du passeport')}`}
          </p>
        </div>
        <span className="rounded border border-[#C6DEEA] bg-[#EEF6FA] px-2 py-1 text-[11px] font-medium text-[#176480]">
          {review.workspaceType === 'procurement'
            ? L(lang, 'Formal procurement snapshot', 'Instantané formel des marchés')
            : L(lang, 'Assignment snapshot', 'Instantané de mission')}
        </span>
      </div>

      <div className="rounded-lg border border-[#C6DEEA] bg-[#F4FAFD] p-3 text-xs text-[#176480]">
        <p>{lang === 'fr' ? review.evidenceBasisNoteFr : review.evidenceBasisNoteEn}</p>
        {review.evidenceChangeCount > 0 && (
          <p className="mt-1.5 rounded border border-[#F2D3A8] bg-[#FDF4E7] px-2 py-1.5 text-[11px] text-[#8A4B00]">
            <AlertTriangle className="mr-1 inline h-3 w-3" aria-hidden="true" />
            {L(
              lang,
              `${review.evidenceChangeCount} live field(s) changed since this snapshot. Prior snapshot is retained until formal reassessment.`,
              `${review.evidenceChangeCount} champ(s) en direct ont changé depuis cet instantané. L’instantané précédent est conservé jusqu’à réévaluation formelle.`
            )}
          </p>
        )}
        {review.unknownHistoryCount > 0 && (
          <p data-testid="unknown-history-review" className="mt-1.5 rounded border border-[#F2D3A8] bg-[#FDF4E7] px-2 py-1.5 text-[11px] text-[#8A4B00]">
            {L(
              lang,
              `We can’t confirm the review status of ${review.unknownHistoryCount} older item(s). Reassess before relying on them.`,
              `Nous ne pouvons pas confirmer le statut de vérification de ${review.unknownHistoryCount} élément(s) anciens. Réévaluez avant de vous y appuyer.`
            )}
          </p>
        )}
        {review.earlierRuleCount > 0 && (
          <p data-testid="earlier-rule-review" className="mt-1.5 rounded border border-[#F2D3A8] bg-[#FDF4E7] px-2 py-1.5 text-[11px] text-[#8A4B00]">
            <AlertTriangle className="mr-1 inline h-3 w-3" aria-hidden="true" />
            {L(
              lang,
              `${review.earlierRuleCount} item(s) were saved under an earlier evidence rule. The holder did not change them. Reassess before relying on them.`,
              `${review.earlierRuleCount} élément(s) ont été enregistrés selon une ancienne règle de preuve. Le titulaire ne les a pas modifiés. Réévaluez avant de vous y appuyer.`
            )}
          </p>
        )}
        {review.snapshotHistoryCount > 0 && (
          <p className="mt-1 text-[11px]">
            {L(lang, 'Preserved prior snapshots:', 'Instantanés antérieurs conservés :')} {review.snapshotHistoryCount}
          </p>
        )}
        {review.canIncludeExcludeEvidence && review.shortlistEntryId && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <input
              type="text"
              value={reassessReason}
              onChange={(e) => setReassessReason(e.target.value)}
              placeholder={L(lang, 'Reassessment reason (optional)', 'Motif de réévaluation (facultatif)')}
              className="min-h-[34px] min-w-[180px] flex-1 rounded border border-[#D9E0E3] bg-white px-2 text-[11px]"
            />
            <button
              type="button"
              onClick={reassess}
              className="min-h-[34px] rounded border border-[#176480] bg-white px-2.5 text-[11px] font-medium text-[#176480] hover:bg-[#EEF6FA]"
            >
              {L(lang, 'Reassess snapshot', 'Réévaluer l’instantané')}
            </button>
          </div>
        )}
      </div>

      {review.criteria.map((criterionEntry) => (
        <CriterionCard
          key={criterionEntry.criterion.id}
          state={state}
          lang={lang}
          actor={actor}
          assignmentId={assignmentId}
          review={review}
          criterionEntry={criterionEntry}
          onUpdateState={onUpdateState ?? (() => undefined)}
          onNotify={onNotify ?? (() => undefined)}
        />
      ))}

      {feedback && <p role="alert" className="text-xs font-medium text-[#B42318]">{feedback}</p>}

      {review.canRequestEvidence && (
        <div className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-xs space-y-2">
          <h3 className="text-sm font-semibold text-[#101820]">
            {L(lang, 'Request evidence from candidate', 'Demander une preuve au candidat')}
          </h3>
          <p className="text-[11px] text-[#52616B]">
            {L(
              lang,
              'The candidate sees the targeted requirement and question only — never confidential scores, notes or competitor data.',
              'Le candidat ne voit que l’exigence ciblée et la question — jamais les notes confidentielles, notes internes ni données concurrentes.'
            )}
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={requestCriterion}
              onChange={(e) => setRequestCriterion(e.target.value)}
              placeholder={L(lang, 'Requirement, e.g. Professional registration (§3.2)', 'Exigence, ex. Inscription professionnelle (§3.2)')}
              className="min-h-[36px] rounded border border-[#D9E0E3] px-2"
            />
            <input
              type="text"
              value={requestQuestion}
              onChange={(e) => setRequestQuestion(e.target.value)}
              placeholder={L(lang, 'Question for the candidate', 'Question pour le candidat')}
              className="min-h-[36px] rounded border border-[#D9E0E3] px-2"
            />
          </div>
          <button
            type="button"
            onClick={submitRequest}
            className="min-h-[36px] rounded bg-[#176480] px-3 text-xs font-medium text-white hover:bg-[#125066]"
          >
            {L(lang, 'Send evidence request', 'Envoyer la demande')}
          </button>
        </div>
      )}
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Private bid readiness                                               */
/* ------------------------------------------------------------------ */

export const BidReadinessPanel: React.FC<
  SharedPanelProps & { assignmentId: string; compact?: boolean }
> = ({ state, lang, actor, assignmentId = '', compact }) => {
  const [target, setTarget] = useState(60);
  const readiness = useMemo(
    () => getInstitutionalReadiness(state, actor, assignmentId, target),
    [state, actor, assignmentId, target]
  );
  if (!readiness.authorized) {
    return (
      <div className="rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] p-4 text-xs text-[#B42318]">
        {L(
          lang,
          'Private bid readiness is limited to the preparing institution. Buyers, clients and partners cannot see internal notes or estimates.',
          'La préparation privée des offres est réservée à l’institution. Acheteurs, clients et partenaires ne voient ni notes internes ni estimations.'
        )}
      </div>
    );
  }
  return (
    <section className="space-y-4" aria-label={L(lang, 'Private bid readiness', 'Préparation privée de l’offre')}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#101820]">
            <Lock className="h-4 w-4 text-[#8A4B00]" aria-hidden="true" />
            {L(lang, 'Bid readiness (private)', 'Préparation de l’offre (privée)')}
          </h2>
          <p className="mt-1 text-xs text-[#52616B]">
            {L(
              lang,
              'Private to the preparing institution. Never exposed to the buyer or client. Estimates are not official scores or decisions.',
              'Privée à l’institution qui prépare. Jamais exposée à l’acheteur ou au client. Les estimations ne sont ni notes officielles ni décisions.'
            )}
          </p>
        </div>
        <label className="text-[11px] text-[#52616B]">
          <span className="mr-2 font-medium">{L(lang, 'Target per position', 'Cible par poste')}</span>
          <input
            type="range"
            min={40}
            max={90}
            step={5}
            value={target}
            onChange={(e) => setTarget(Number(e.target.value))}
            className="align-middle"
            aria-label={L(lang, 'Target score per position', 'Score cible par poste')}
          />
          <span className="ml-1 tabular-nums font-semibold text-[#101820]">{target}</span>
        </label>
      </div>

      <div className="rounded border border-[#F2D3A8] bg-[#FDF4E7] px-3 py-2 text-[11px] text-[#8A4B00]">
        {L(
          lang,
          'ESTIMATES ONLY — private preparation view. Formula: met = 100%, partly met or pending verification = 60%, not met = 0% of weight. Missing evidence leaves an estimate incomplete. Vacant positions are included in recoverable weight.',
          'ESTIMATIONS UNIQUEMENT — vue privée de préparation. Formule : satisfait = 100 %, partiellement satisfait ou vérification en attente = 60 %, non satisfait = 0 % du poids. Une preuve manquante rend l’estimation incomplète. Les postes vacants sont inclus dans le poids récupérable.'
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-[#D9E0E3] bg-white p-3">
          <p className="text-[11px] text-[#52616B]">{L(lang, 'Estimated weighted points', 'Points pondérés estimés')}</p>
          <p className="mt-1 text-lg font-semibold tabular-nums">
            {readiness.knownWeightedPoints.toFixed(2)} / {readiness.totalPossibleWeight}
          </p>
          <p className="text-[10px] text-[#52616B]">{L(lang, 'Denominator: total rubric role weight', 'Dénominateur : poids total des rôles')}</p>
        </div>
        <div className="rounded-lg border border-[#D9E0E3] bg-white p-3">
          <p className="text-[11px] text-[#52616B]">{L(lang, 'Recoverable to target', 'Récupérable jusqu’à la cible')}</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-[#176480]">
            +{readiness.recoverableAtTarget.toFixed(2)} pts
          </p>
          <p className="text-[10px] text-[#52616B]">{L(lang, `Shortfall to ${target}/100 per position`, `Écart jusqu’à ${target}/100 par poste`)}</p>
        </div>
        <div className="rounded-lg border border-[#D9E0E3] bg-white p-3">
          <p className="text-[11px] text-[#52616B]">{L(lang, 'Potential from alternatives', 'Potentiel des alternatives')}</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-[#176480]">
            +{readiness.potentialFromAlternatives.toFixed(2)} pts
          </p>
          <p className="text-[10px] text-[#52616B]">{L(lang, 'Estimated gain vs selected candidate', 'Gain estimé par rapport au candidat retenu')}</p>
        </div>
        <div className="rounded-lg border border-[#D9E0E3] bg-white p-3">
          <p className="text-[11px] text-[#52616B]">{L(lang, 'Vacant / gaps / pending', 'Vacants / écarts / attente')}</p>
          <p className="mt-1 text-sm font-semibold tabular-nums">
            {readiness.vacantPositions} {L(lang, 'vacant', 'vacants')} ({readiness.vacantWeight} pts) · {readiness.mandatoryGapCount}{' '}
            {L(lang, 'gaps', 'écarts')} · {readiness.pendingVerificationCount} {L(lang, 'pending', 'en attente')}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {readiness.roles.map((role) => (
          <article key={role.roleId} className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-xs space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#101820]">
                {lang === 'fr' ? role.roleTitleFr : role.roleTitleEn}{' '}
                <span className="font-normal text-[#52616B]">· {role.weightPoints} pts</span>
              </h3>
              {role.vacant ? (
                <span className="rounded border border-[#F2D3A8] bg-[#FDF4E7] px-2 py-0.5 text-[10px] font-medium text-[#8A4B00]">
                  {L(lang, 'Vacant — requires decision', 'Vacant — décision requise')}
                </span>
              ) : (
                <span className="rounded border border-[#C6DEEA] bg-[#EEF6FA] px-2 py-0.5 text-[10px] font-medium text-[#176480]">
                  {role.currentCandidateName} · {L(lang, 'ESTIMATE', 'ESTIMATION')}{' '}
                  {role.currentEstimatedScore !== null ? `${role.currentEstimatedScore.toFixed(2)}/100` : L(lang, 'incomplete', 'incomplète')}
                  {role.currentWeightedContribution !== null
                    ? ` · ${role.weightPoints} × ${role.currentEstimatedScore?.toFixed(2)} / 100 = ${role.currentWeightedContribution.toFixed(2)} pts`
                    : ''}
                </span>
              )}
            </div>
            <div className="grid gap-2 md:grid-cols-3">
              <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-2">
                <p className="text-[10px] font-semibold uppercase text-[#52616B]">{L(lang, 'Mandatory gaps', 'Écarts obligatoires')}</p>
                {role.mandatoryGaps.length === 0 ? (
                  <p className="mt-1 text-[#52616B]">{L(lang, 'None', 'Aucun')}</p>
                ) : (
                  <ul className="mt-1 list-disc pl-4 text-[#8A4B00]">
                    {role.mandatoryGaps.map((g) => (
                      <li key={g}>{g}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-2">
                <p className="text-[10px] font-semibold uppercase text-[#52616B]">{L(lang, 'Evidence gaps', 'Lacunes de preuve')}</p>
                {role.evidenceGaps.length === 0 ? (
                  <p className="mt-1 text-[#52616B]">{L(lang, 'None', 'Aucune')}</p>
                ) : (
                  <ul className="mt-1 list-disc pl-4 text-[#8A4B00]">
                    {role.evidenceGaps.map((g) => (
                      <li key={g}>{g}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-2">
                <p className="text-[10px] font-semibold uppercase text-[#52616B]">{L(lang, 'Pending verification', 'Vérifications en attente')}</p>
                <p className="mt-1 font-semibold text-[#8A4B00]">{role.pendingVerifications}</p>
                <p className="text-[10px] text-[#52616B]">
                  {L(lang, 'Verify before relying on estimates.', 'À vérifier avant de se fier aux estimations.')}
                </p>
              </div>
            </div>
            {role.alternatives.length > 0 && (
              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase text-[#52616B]">
                  {L(lang, 'Alternative nominees and potential changes', 'Candidats alternatifs et changements potentiels')}
                </p>
                <div className="overflow-x-auto rounded border border-[#D9E0E3]">
                  <table className="min-w-[560px] w-full text-left text-[11px]">
                    <thead className="bg-[#F8F8F8] text-[10px] uppercase text-[#52616B]">
                      <tr>
                        <th className="px-2 py-1.5">{L(lang, 'Alternative nominee', 'Candidat alternatif')}</th>
                        <th className="px-2 py-1.5">{L(lang, 'Estimated score', 'Score estimé')}</th>
                        <th className="px-2 py-1.5">{L(lang, 'Estimated weighted', 'Pondéré estimé')}</th>
                        <th className="px-2 py-1.5">{L(lang, 'Potential change', 'Changement potentiel')}</th>
                        <th className="px-2 py-1.5">{L(lang, 'Note', 'Note')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D9E0E3]">
                      {role.alternatives.map((alt) => (
                        <tr key={alt.entryId}>
                          <td className="px-2 py-1.5 font-medium">{alt.candidateName}</td>
                          <td className="px-2 py-1.5 tabular-nums">
                            {alt.estimatedScore !== null ? `${alt.estimatedScore.toFixed(2)}/100` : L(lang, 'Incomplete', 'Incomplète')}
                          </td>
                          <td className="px-2 py-1.5 tabular-nums">
                            {alt.estimatedWeightedContribution !== null
                              ? `${alt.estimatedWeightedContribution.toFixed(2)} pts`
                              : '—'}
                          </td>
                          <td className="px-2 py-1.5 tabular-nums font-semibold text-[#176480]">
                            {alt.potentialGain !== null && alt.potentialGain > 0
                              ? `+${alt.potentialGain.toFixed(2)} pts`
                              : '—'}
                          </td>
                          <td className="px-2 py-1.5 text-[#52616B]">{lang === 'fr' ? alt.noteFr : alt.noteEn}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
      {!compact && (
        <p className="text-[11px] text-[#52616B]">{lang === 'fr' ? readiness.disclaimerFr : readiness.disclaimerEn}</p>
      )}
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Institution-scoped reports & analytics                              */
/* ------------------------------------------------------------------ */

export const InstitutionalReportsPanel: React.FC<
  SharedPanelProps & {
    orgId: string;
    workspaceType: InstitutionWorkspaceType;
  }
> = ({ state, lang, actor, orgId, workspaceType, onNotify }) => {
  const [feedback, setFeedback] = useState<string | null>(null);
  const analytics = useMemo(
    () => getInstitutionAnalytics(state, actor, orgId, workspaceType),
    [state, actor, orgId, workspaceType]
  );
  if (!analytics.authorized) {
    return (
      <div className="rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] p-4 text-xs text-[#B42318]">
        {L(lang, 'Institution reporting is limited to authorised members.', 'Les rapports institutionnels sont réservés aux membres autorisés.')}
      </div>
    );
  }
  const exportReport = (reportId: string, format: 'csv' | 'markdown') => {
    const res = exportEvaluationReport(state, actor, reportId, format);
    if (!res.ok || !res.content || !res.filename) {
      setFeedback(res.error ?? 'Export failed');
      return;
    }
    downloadText(res.filename, res.content, res.mime ?? 'text/plain');
    setFeedback(null);
    onNotify?.(L(lang, 'Approved export downloaded.', 'Export approuvé téléchargé.'));
  };
  const cards = [
    { label: L(lang, 'Assignments', 'Missions'), value: String(analytics.assignmentsCount), sub: L(lang, 'Institution-scoped', 'Périmètre institutionnel') },
    {
      label: L(lang, 'Evaluation progress', 'Avancement des évaluations'),
      value: `${analytics.evaluationProgressPercent}%`,
      sub: L(lang, `Denominator: ${analytics.assignmentsCount} visible assignments`, `Dénominateur : ${analytics.assignmentsCount} missions visibles`),
    },
    { label: L(lang, 'Open mandatory gaps', 'Écarts obligatoires ouverts'), value: String(analytics.openMandatoryGaps), sub: L(lang, 'Across visible assignments', 'Sur les missions visibles') },
    { label: L(lang, 'Pending verification', 'Vérifications en attente'), value: String(analytics.pendingVerifications), sub: L(lang, 'Separate from scores', 'Distinct des notes') },
    { label: L(lang, 'Vacant positions', 'Postes vacants'), value: String(analytics.vacantPositions), sub: L(lang, 'Require human decision', 'Décision humaine requise') },
    {
      label: L(lang, 'Recorded weighted points', 'Points pondérés consignés'),
      value: `${analytics.weightedPointsAchieved.toFixed(2)} / ${analytics.totalPossibleWeight}`,
      sub: L(lang, 'Incomplete rows excluded', 'Lignes incomplètes exclues'),
    },
  ];
  return (
    <section className="space-y-4" aria-label={L(lang, 'Institution reports and analytics', 'Rapports et analytique institutionnels')}>
      <div>
        <h2 className="flex items-center gap-2 text-base font-semibold text-[#101820]">
          <BarChart3 className="h-4 w-4 text-[#176480]" aria-hidden="true" />
          {analytics.orgName} — {L(lang, 'Reports & analytics', 'Rapports et analytique')}
        </h2>
        <p className="mt-1 text-xs text-[#52616B]">
          {L(lang, 'Institution-scoped progress, compliance gaps, weighted contributions, decisions and report versions.', 'Avancement, lacunes de conformité, contributions pondérées, décisions et versions de rapports limités à l’institution.')}
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="rounded-lg border border-[#D9E0E3] bg-white p-3">
            <p className="text-[11px] font-medium text-[#52616B]">{c.label}</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-[#101820]">{c.value}</p>
            <p className="text-[10px] text-[#52616B]">{c.sub}</p>
          </div>
        ))}
      </div>
      <p className="rounded border border-[#C6DEEA] bg-[#EEF6FA] px-3 py-2 text-[11px] text-[#176480]">
        {lang === 'fr' ? analytics.denominatorsNoteFr : analytics.denominatorsNoteEn}
      </p>

      {feedback && <p className="text-xs font-medium text-[#B42318]">{feedback}</p>}

      <div className="rounded-lg border border-[#D9E0E3] bg-white p-4">
        <h3 className="text-sm font-semibold text-[#101820]">{L(lang, 'Report versions and approved exports', 'Versions de rapports et exports approuvés')}</h3>
        {analytics.reports.length === 0 ? (
          <p className="mt-2 text-xs text-[#52616B]">{L(lang, 'No reports created yet for this scope.', 'Aucun rapport créé pour ce périmètre.')}</p>
        ) : (
          <div className="mt-2 overflow-x-auto">
            <table className="min-w-[620px] w-full text-left text-xs">
              <thead className="border-b border-[#D9E0E3] text-[10px] uppercase text-[#52616B]">
                <tr>
                  <th className="py-1.5 pr-2">{L(lang, 'Assignment', 'Mission')}</th>
                  <th className="py-1.5 pr-2">{L(lang, 'Version', 'Version')}</th>
                  <th className="py-1.5 pr-2">{L(lang, 'Status', 'Statut')}</th>
                  <th className="py-1.5 pr-2">{L(lang, 'Approved', 'Approuvé')}</th>
                  <th className="py-1.5">{L(lang, 'Export', 'Export')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9E0E3]">
                {analytics.reports.map((report) => (
                  <tr key={report.id}>
                    <td className="py-2 pr-2 font-medium">{report.assignmentReference}</td>
                    <td className="py-2 pr-2">v{report.versionNumber}</td>
                    <td className="py-2 pr-2">{labelReportStatus(lang, report.status)}</td>
                    <td className="py-2 pr-2 tabular-nums">{report.approvedAt ?? '—'}</td>
                    <td className="py-2">
                      {report.draft ? (
                        <span className="text-[11px] text-[#8A4B00]">{L(lang, 'Draft — approval required', 'Brouillon — approbation requise')}</span>
                      ) : (
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => exportReport(report.id, 'csv')}
                            className="inline-flex min-h-[32px] items-center gap-1 rounded border border-[#176480] px-2 text-[11px] font-medium text-[#176480]"
                          >
                            <Download className="h-3 w-3" aria-hidden="true" /> CSV
                          </button>
                          <button
                            type="button"
                            onClick={() => exportReport(report.id, 'markdown')}
                            className="inline-flex min-h-[32px] items-center gap-1 rounded border border-[#176480] px-2 text-[11px] font-medium text-[#176480]"
                          >
                            <Download className="h-3 w-3" aria-hidden="true" /> Markdown
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="rounded-lg border border-[#D9E0E3] bg-white p-4">
          <h3 className="text-sm font-semibold text-[#101820]">{L(lang, 'Decision history', 'Historique des décisions')}</h3>
          {analytics.decisions.length === 0 ? (
            <p className="mt-2 text-xs text-[#52616B]">{L(lang, 'No human decisions recorded yet.', 'Aucune décision humaine consignée.')}</p>
          ) : (
            <ul className="mt-2 space-y-2 text-xs">
              {analytics.decisions.map((d, i) => (
                <li key={`${d.assignmentReference}-${i}`} className="rounded border border-[#D9E0E3] p-2">
                  <p className="font-medium text-[#101820]">
                    {d.assignmentReference} · {d.decidedByName} · {d.decidedAt}
                  </p>
                  <p className="mt-0.5 text-[#52616B]">{d.reason}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-lg border border-[#D9E0E3] bg-white p-4">
          <h3 className="text-sm font-semibold text-[#101820]">{L(lang, 'Audit history', 'Historique d’audit')}</h3>
          <ul className="mt-2 max-h-64 space-y-1.5 overflow-y-auto text-[11px]">
            {analytics.audit.map((a, i) => (
              <li key={`${a.assignmentReference}-${a.at}-${i}`} className="border-b border-[#EEF0F2] pb-1.5">
                <span className="font-medium text-[#101820]">{a.assignmentReference}</span> · {a.event} · {a.actorName} · {a.at}
                {a.reason && <span className="block text-[#52616B]">{a.reason}</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Partnerships and authorised client-shared shortlists                */
/* ------------------------------------------------------------------ */

export const InstitutionalPartnershipsPanel: React.FC<
  SharedPanelProps & { orgId: string; workspaceType: InstitutionWorkspaceType }
> = ({ state, lang, actor, orgId, workspaceType, onUpdateState, onNotify }) => {
  const context = getInstitutionContext(state, actor, orgId, workspaceType);
  const inst = getInstitutionalState(state);
  const partnerships = inst.partnerships.filter((p) => p.leadOrgId === orgId || p.partnerOrgId === orgId);
  const [partnerOrgId, setPartnerOrgId] = useState('');
  const [scopeEn, setScopeEn] = useState('');
  const [scopeFr, setScopeFr] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  if (!context) {
    return (
      <div className="rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] p-4 text-xs text-[#B42318]">
        {L(lang, 'Partnerships are limited to authorised institution members.', 'Les partenariats sont réservés aux membres institutionnels autorisés.')}
      </div>
    );
  }
  const canManage = context.permissions.includes('partnerships.manage');
  const orgName = (id: string) => state.organisations.find((o) => o.id === id)?.name ?? id;
  const candidateOrgs = state.organisations.filter(
    (o) => o.id !== orgId && o.claimStatus === 'approved' && !o.isPartnerWorkspace
      ? true
      : o.id !== orgId && o.claimStatus === 'approved'
  );

  const create = () => {
    const res = createInstitutionalPartnership(state, actor, {
      leadOrgId: orgId,
      partnerOrgId,
      scopeEn,
      scopeFr,
    });
    if (res.error) {
      setFeedback(res.error);
      return;
    }
    onUpdateState?.(res.nextState);
    setPartnerOrgId('');
    setScopeEn('');
    setScopeFr('');
    setFeedback(null);
    onNotify?.(L(lang, 'Partnership created with limited scope.', 'Partenariat créé avec portée limitée.'));
  };

  const toggleStatus = (id: string, status: 'active' | 'suspended') => {
    const res = updateInstitutionalPartnershipStatus(state, actor, id, status);
    if (res.error) {
      setFeedback(res.error);
      return;
    }
    onUpdateState?.(res.nextState);
  };

  // Authorised shortlist summaries shared with this institution, plus shares this institution made.
  const sharedPreviews: { key: string; preview: NonNullable<Extract<ReturnType<typeof getSharedShortlistPreview>, { authorized: true }>['preview']>; incoming: boolean }[] = [];
  for (const assignment of state.evaluation?.assignments ?? []) {
    for (const share of assignment.shortlistShares ?? []) {
      if (share.revoked) continue;
      const incoming = share.sharedWithOrgId === orgId;
      const outgoing = assignment.buyerOrgId === orgId;
      if (!incoming && !outgoing) continue;
      const res = getSharedShortlistPreview(state, actor, assignment.id, share.id);
      if (res.authorized) sharedPreviews.push({ key: share.id, preview: res.preview, incoming });
    }
  }
  const incomingPreviews = sharedPreviews.filter((s) => s.incoming);
  const outgoingPreviews = sharedPreviews.filter((s) => !s.incoming);

  return (
    <section className="space-y-4" aria-label={L(lang, 'Institutional partnerships', 'Partenariats institutionnels')}>
      <div>
        <h2 className="flex items-center gap-2 text-base font-semibold text-[#101820]">
          <Handshake className="h-4 w-4 text-[#176480]" aria-hidden="true" />
          {context.orgName} — {L(lang, 'Partnerships', 'Partenariats')}
        </h2>
        <p className="mt-1 text-xs text-[#52616B]">
          {L(
            lang,
            'Partnerships support referrals and public discovery only. They never grant unrestricted access to another institution’s candidate records, confidential shortlists, evaluations or verification authority.',
            'Les partenariats soutiennent les recommandations et la découverte publique uniquement. Ils ne donnent jamais accès aux dossiers de candidats, listes confidentielles, évaluations ni à l’autorité de vérification d’une autre institution.'
          )}
        </p>
      </div>
      {feedback && <p role="alert" className="text-xs font-medium text-[#B42318]">{feedback}</p>}

      <div className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-2">
        <h3 className="text-sm font-semibold text-[#101820]">{L(lang, 'Active and historical partnerships', 'Partenariats actifs et historiques')}</h3>
        {partnerships.length === 0 ? (
          <p className="text-xs text-[#52616B]">{L(lang, 'No partnerships recorded for this institution.', 'Aucun partenariat enregistré pour cette institution.')}</p>
        ) : (
          <ul className="space-y-2">
            {partnerships.map((p) => (
              <li key={p.id} className="rounded border border-[#D9E0E3] p-3 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#101820]">
                      {orgName(p.leadOrgId === orgId ? p.partnerOrgId : p.leadOrgId)}
                    </p>
                    <p className="mt-0.5 text-[#52616B]">{lang === 'fr' ? p.scopeFr : p.scopeEn}</p>
                    <p className="mt-1 text-[10px] text-[#52616B]">
                      {L(lang, 'Data access:', 'Accès aux données :')} {p.dataAccess.replace(/_/g, ' ')} · {L(lang, 'Status:', 'Statut :')} {p.status}
                    </p>
                  </div>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => toggleStatus(p.id, p.status === 'active' ? 'suspended' : 'active')}
                      className="min-h-[34px] rounded border border-[#D9E0E3] px-2.5 text-[11px] font-medium text-[#176480]"
                    >
                      {p.status === 'active' ? L(lang, 'Suspend', 'Suspendre') : L(lang, 'Reactivate', 'Réactiver')}
                    </button>
                  )}
                </div>
                <p className="mt-1.5 rounded border border-[#C6DEEA] bg-[#EEF6FA] px-2 py-1 text-[10px] text-[#176480]">{p.note}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {canManage && (
        <div className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-xs space-y-2">
          <h3 className="text-sm font-semibold text-[#101820]">{L(lang, 'Add a limited partnership', 'Ajouter un partenariat limité')}</h3>
          <div className="grid gap-2 md:grid-cols-2">
            <select
              value={partnerOrgId}
              onChange={(e) => setPartnerOrgId(e.target.value)}
              className="min-h-[38px] rounded border border-[#D9E0E3] bg-white px-2"
              aria-label={L(lang, 'Partner institution', 'Institution partenaire')}
            >
              <option value="">{L(lang, 'Select approved institution', 'Sélectionner une institution approuvée')}</option>
              {candidateOrgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={scopeEn}
              onChange={(e) => setScopeEn(e.target.value)}
              placeholder={L(lang, 'Scope (English)', 'Portée (anglais)')}
              className="min-h-[38px] rounded border border-[#D9E0E3] px-2"
            />
            <input
              type="text"
              value={scopeFr}
              onChange={(e) => setScopeFr(e.target.value)}
              placeholder={L(lang, 'Scope (French)', 'Portée (français)')}
              className="min-h-[38px] rounded border border-[#D9E0E3] px-2"
            />
          </div>
          <button
            type="button"
            onClick={create}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded bg-[#176480] px-3 text-xs font-medium text-white hover:bg-[#125066]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {L(lang, 'Create partnership', 'Créer le partenariat')}
          </button>
        </div>
      )}

      {(incomingPreviews.length > 0 || outgoingPreviews.length > 0) && (
        <div className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
          <h3 className="text-sm font-semibold text-[#101820]">
            {L(lang, 'Authorised shortlist summaries', 'Résumés autorisés de listes restreintes')}
          </h3>
          <p className="text-[11px] text-[#52616B]">
            {L(
              lang,
              'Only the authorised shortlist summary is shared: candidate, role, mandatory gaps, evidence gaps and pending verification. No private notes, internal scores or readiness estimates are included.',
              'Seul le résumé autorisé est partagé : candidat, rôle, écarts obligatoires, lacunes de preuve et vérifications en attente. Aucune note interne, note d’évaluation ni estimation de préparation.'
            )}
          </p>
          {sharedPreviews.map(({ key, preview, incoming }) => (
            <div key={key} className="rounded border border-[#C6DEEA] bg-[#F4FAFD] p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-[#101820]">
                  {preview.assignmentReference} · {incoming ? L(lang, 'Shared with your institution', 'Partagé avec votre institution') : L(lang, 'Shared by your institution', 'Partagé par votre institution')} → {preview.sharedWithOrgName}
                </p>
                <span className="rounded border border-[#D9E0E3] bg-white px-1.5 py-0.5 text-[10px]">
                  {preview.sharedAt}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#52616B]">{preview.note}</p>
              <div className="mt-2 overflow-x-auto">
                <table className="min-w-[560px] w-full text-left text-[11px]">
                  <thead className="text-[10px] uppercase text-[#52616B]">
                    <tr>
                      <th className="py-1 pr-2">{L(lang, 'Role', 'Rôle')}</th>
                      <th className="py-1 pr-2">{L(lang, 'Candidate', 'Candidat')}</th>
                      <th className="py-1 pr-2">{L(lang, 'Shortlist status', 'Statut')}</th>
                      <th className="py-1 pr-2">{L(lang, 'Mandatory gaps', 'Écarts obligatoires')}</th>
                      <th className="py-1 pr-2">{L(lang, 'Evidence gaps', 'Lacunes de preuve')}</th>
                      <th className="py-1">{L(lang, 'Pending verification', 'Vérif. en attente')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D9E0E3]">
                    {preview.rows.map((row) => (
                      <tr key={`${row.candidateName}-${row.roleTitleEn}`}>
                        <td className="py-1.5 pr-2">{lang === 'fr' ? row.roleTitleFr : row.roleTitleEn}</td>
                        <td className="py-1.5 pr-2">
                          <span className="font-medium">{row.candidateName}</span>
                          <span className="block text-[10px] text-[#52616B]">
                            {lang === 'fr' ? row.publicHeadlineFr : row.publicHeadlineEn}
                          </span>
                        </td>
                        <td className="py-1.5 pr-2">{row.status === 'selected' ? L(lang, 'Selected', 'Retenu') : L(lang, 'Alternative', 'Alternatif')}</td>
                        <td className="py-1.5 pr-2">{row.mandatoryGaps.length ? row.mandatoryGaps.join('; ') : '—'}</td>
                        <td className="py-1.5 pr-2">{row.evidenceGaps.length ? row.evidenceGaps.join('; ') : '—'}</td>
                        <td className="py-1.5 tabular-nums">{row.pendingVerifications}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

/* ------------------------------------------------------------------ */
/* Shared five-step institutional workspace (Org + Recruitment)        */
/* ------------------------------------------------------------------ */

type InstitutionalStep = 'assignment' | 'shortlist' | 'matrix' | 'evidence' | 'report' | 'readiness';

const ROLE_LABEL = (lang: Language, workspaceType: InstitutionWorkspaceType) => {
  if (workspaceType === 'recruitment') return L(lang, 'Recruitment Agency', 'Agence de recrutement');
  if (workspaceType === 'procurement') return L(lang, 'Procurement Agency', 'Agence de marchés publics');
  return L(lang, 'Organisation', 'Organisation');
};

interface InstitutionalWorkspaceProps {
  state: DemoState;
  lang: Language;
  actor: PersonaId;
  orgId: string;
  workspaceType: InstitutionWorkspaceType;
  onUpdateState: (next: DemoState) => void;
  onNotify: (msg: string) => void;
  onOpenReadiness?: () => void;
}

export const InstitutionalEvaluationWorkspace: React.FC<InstitutionalWorkspaceProps> = (props) => {
  const member = getInstitutionMemberships(props.state, props.actor).some(
    (m) => m.orgId === props.orgId && m.workspaceType === props.workspaceType && m.authorityStatus === 'active'
  );
  return (
    <EvaluationSwitch
      lang={props.lang}
      team={member ? <TeamEvaluationWorkspace key={`${props.actor}-${props.orgId}`} {...props} /> : null}
      earlier={<EarlierInstitutionalWorkspace {...props} />}
    />
  );
};

const EarlierInstitutionalWorkspace: React.FC<InstitutionalWorkspaceProps> = ({ state, lang, actor, orgId, workspaceType, onUpdateState, onNotify }) => {
  const assignments = useMemo(
    () => listInstitutionAssignments(state, actor, orgId, workspaceType),
    [state, actor, orgId, workspaceType]
  );
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>('');
  const [step, setStep] = useState<InstitutionalStep>('assignment');
  const [roleId, setRoleId] = useState<string>('');
  const [evidenceTarget, setEvidenceTarget] = useState<EvidenceTarget | null>(null);
  const [drawerTarget, setDrawerTarget] = useState<DrawerTarget | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  // Create assignment form state
  const [refCode, setRefCode] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [titleFr, setTitleFr] = useState('');
  const [torText, setTorText] = useState('');
  const [clientOrgId, setClientOrgId] = useState(workspaceType === 'recruitment' ? 'org-cedar' : '');
  const [deadline, setDeadline] = useState('2027-06-30');

  // Discovery and private shortlist filters
  const [discoveryFilters, setDiscoveryFilters] = useState<InstitutionalDiscoveryFilters>({
    query: '',
    roleId: '',
    country: 'all',
    qualification: 'all',
    registration: 'all',
    availability: 'all',
    evidenceConfidence: 'all',
    verificationStatus: 'all',
  });
  const [minScore, setMinScore] = useState('');
  const [maxScore, setMaxScore] = useState('');

  // Report & decision form state
  const [decision, setDecision] = useState<'shortlist_recommendation' | 'award_recommendation' | 'deferred' | 'not_progress'>('shortlist_recommendation');
  const [decisionReason, setDecisionReason] = useState('');
  const [authorityNote, setAuthorityNote] = useState('');
  const [reportNote, setReportNote] = useState('');
  const [approvalNote, setApprovalNote] = useState('');
  const [shareNote, setShareNote] = useState('');

  const activeAssignment =
    assignments.find((a) => a.id === selectedAssignmentId) ?? assignments[0];
  const assignmentId = activeAssignment?.id ?? '';
  const activeRubric = activeAssignment ? getActiveRubric(activeAssignment) : undefined;
  const latestDraft = activeAssignment ? getLatestDraftRubric(activeAssignment) : undefined;
  const roleOptions = (activeRubric?.roles ?? []).filter((r) => r.kind !== 'firm');
  const selectedRole = roleOptions.find((r) => r.id === roleId) ?? roleOptions[0];
  const context = getInstitutionContext(state, actor, orgId, workspaceType);
  const membership = getInstitutionMemberships(state, actor).find(
    (m) => m.orgId === orgId && m.workspaceType === workspaceType && m.authorityStatus === 'active'
  );
  const permissions = new Set(membership?.permissions ?? []);

  const handleResult = (res: { nextState: DemoState; error?: string; data?: unknown }, successEn: string, successFr: string) => {
    if (res.error) {
      setFeedback(
        res.error === 'unconfirmed_history_reassessment_required'
          ? L(lang, 'Approval waits: we can’t confirm the review status for an older evaluation. Evaluate the affected people again.', 'Approbation en attente : le statut de vérification d’une ancienne évaluation ne peut pas être confirmé. Réévaluez les personnes concernées.')
        : res.error === 'earlier_evidence_rule_reassessment_required'
          ? L(lang, 'Approval waits: a bid was saved under an earlier evidence rule. Evaluate the affected people again.', 'Approbation en attente : une offre a été enregistrée selon une ancienne règle de preuve. Réévaluez les personnes concernées.')
          : res.error
      );
      return false;
    }
    setFeedback(null);
    onUpdateState(res.nextState);
    onNotify(L(lang, successEn, successFr));
    return true;
  };

  if (!context || !membership) {
    return (
      <div className="rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] p-5 text-sm text-[#B42318]">
        {L(
          lang,
          'You do not have an active institutional membership for this workspace. Workspace type, membership and assignment role are checked separately.',
          'Vous n’avez pas d’adhésion institutionnelle active pour cet espace. Le type d’espace, l’adhésion et le rôle sur la mission sont vérifiés séparément.'
        )}
      </div>
    );
  }

  const createAssignment = () => {
    const res = createInstitutionalAssignment(state, actor, {
      orgId,
      workspaceType,
      reference: refCode,
      titleEn,
      titleFr,
      torText,
      clientOrgId: workspaceType === 'recruitment' ? clientOrgId : undefined,
      submissionsDeadline: deadline,
    });
    if (handleResult(res, 'Draft assignment created. Add role requirements and approve the rubric.', 'Mission brouillon créée. Ajoutez les exigences et approuvez la grille.')) {
      const newId = (res.data as { assignmentId?: string } | undefined)?.assignmentId;
      if (newId) {
        setSelectedAssignmentId(newId);
        setStep('assignment');
        setEvidenceTarget(null);
        setShowCreate(false);
        setRefCode('');
        setTitleEn('');
        setTitleFr('');
        setTorText('');
      }
    }
  };

  const openEvaluation = () => {
    if (!activeAssignment) return;
    const res = openInstitutionalEvaluation(state, actor, assignmentId);
    handleResult(res, 'Evaluation opened for the approved rubric and shortlist.', 'Évaluation ouverte pour la grille approuvée et la présélection.');
  };

  const openApproval = () => {
    if (!activeAssignment) return;
    const res = openInstitutionalApproval(state, actor, assignmentId);
    handleResult(res, 'Moved to human approval, decision and report.', 'Transmis à l’approbation humaine, décision et rapport.');
  };

  const addCandidate = (personId: Exclude<PersonaId, 'visitor'>) => {
    if (!selectedRole) {
      setFeedback('rubric_role_not_found');
      return;
    }
    const res = addInstitutionalShortlistCandidate(state, actor, assignmentId, selectedRole.id, personId);
    handleResult(res, 'Candidate added to the private shortlist snapshot.', 'Candidat ajouté à l’instantané privé de présélection.');
  };

  const discovery =
    activeAssignment && workspaceType !== 'procurement' && permissions.has('discovery.search') && activeAssignment.status !== 'draft'
      ? searchInstitutionalCandidates(state, actor, assignmentId, {
          ...discoveryFilters,
          roleId: selectedRole?.id,
          minScore: undefined,
          maxScore: undefined,
        })
      : null;
  const privateShortlist =
    activeAssignment && (permissions.has('shortlist.manage') || permissions.has('evidence.review'))
      ? filterInstitutionalShortlist(state, actor, assignmentId, {
          ...discoveryFilters,
          roleId: selectedRole?.id,
          minScore: minScore === '' ? undefined : Number(minScore),
          maxScore: maxScore === '' ? undefined : Number(maxScore),
        })
      : null;

  const shortlistEntries = (activeAssignment?.shortlist ?? []).filter((e) => e.status !== 'withdrawn');

  const targetFromRow = (row: InstitutionalMatrixRow): EvidenceTarget => ({
    submissionId: row.submissionId,
    subjectId: row.subjectId,
    roleId: row.roleId,
    personId: row.personId,
    entryId: row.shortlistEntryId,
  });

  const stepItems: { id: InstitutionalStep; en: string; fr: string }[] = [
    { id: 'assignment', en: '1. Assignment', fr: '1. Mission' },
    { id: 'shortlist', en: '2. Shortlist', fr: '2. Présélection' },
    { id: 'matrix', en: '3. Evaluation matrix', fr: '3. Matrice d’évaluation' },
    { id: 'evidence', en: '4. Candidate evidence', fr: '4. Preuves du candidat' },
    { id: 'report', en: '5. Report and audit', fr: '5. Rapport et audit' },
  ];

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#D9E0E3] pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded bg-[#EEF6FA] px-2 py-0.5 text-[11px] font-medium text-[#176480]">
            {ROLE_LABEL(lang, workspaceType)}
          </span>
          <h1 className="mt-1.5 text-xl font-semibold text-[#101820]">
            {context.orgName}
          </h1>
          <p className="text-xs text-[#52616B]">
            {lang === 'fr' ? context.roleTitleFr : context.roleTitleEn} · {lang === 'fr' ? context.scopeNoteFr : context.scopeNoteEn}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((prev) => !prev)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded border border-[#176480] bg-white px-3 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          {L(lang, 'New assignment', 'Nouvelle mission')}
        </button>
      </header>

      {feedback && (
        <div role="alert" className="rounded border border-[#F5C2C0] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B42318]">
          {L(lang, 'Action blocked:', 'Action bloquée :')} <strong>{feedback}</strong>
        </div>
      )}

      {showCreate && (
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-xs space-y-2">
          <h2 className="text-sm font-semibold text-[#101820]">
            {L(lang, 'Create a recruitment or consulting assignment', 'Créer une mission de recrutement ou de conseil')}
          </h2>
          <div className="grid gap-2 md:grid-cols-3">
            <label>
              <span className="block font-medium text-[#52616B]">{L(lang, 'Reference', 'Référence')}</span>
              <input
                type="text"
                value={refCode}
                onChange={(e) => setRefCode(e.target.value)}
                placeholder="CBC-HR-2027-01"
                className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] px-2"
              />
            </label>
            <label>
              <span className="block font-medium text-[#52616B]">{L(lang, 'Title (EN)', 'Titre (EN)')}</span>
              <input
                type="text"
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] px-2"
              />
            </label>
            <label>
              <span className="block font-medium text-[#52616B]">{L(lang, 'Title (FR)', 'Titre (FR)')}</span>
              <input
                type="text"
                value={titleFr}
                onChange={(e) => setTitleFr(e.target.value)}
                className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] px-2"
              />
            </label>
            <label>
              <span className="block font-medium text-[#52616B]">{L(lang, 'Submission / closing date', 'Date de clôture')}</span>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] px-2"
              />
            </label>
            {workspaceType === 'recruitment' && (
              <label>
                <span className="block font-medium text-[#52616B]">{L(lang, 'Client organisation', 'Organisation cliente')}</span>
                <select
                  value={clientOrgId}
                  onChange={(e) => setClientOrgId(e.target.value)}
                  className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] bg-white px-2"
                >
                  <option value="">{L(lang, 'No client selected', 'Aucun client sélectionné')}</option>
                  {state.organisations
                    .filter((o) => o.claimStatus === 'approved' && o.id !== orgId)
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                </select>
              </label>
            )}
          </div>
          <label className="block">
            <span className="font-medium text-[#52616B]">{L(lang, 'Role description or TOR text', 'Description du rôle ou texte du TDR')}</span>
            <textarea
              rows={3}
              value={torText}
              onChange={(e) => setTorText(e.target.value)}
              className="mt-1 w-full rounded border border-[#D9E0E3] p-2"
            />
          </label>
          <button
            type="button"
            onClick={createAssignment}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded bg-[#176480] px-3 font-medium text-white hover:bg-[#125066]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {L(lang, 'Create draft assignment', 'Créer la mission brouillon')}
          </button>
        </section>
      )}

      {/* Assignment picker */}
      {assignments.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {assignments.map((item) => {
            const selected = item.id === assignmentId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedAssignmentId(item.id);
                  setEvidenceTarget(null);
                  setFeedback(null);
                }}
                className={`min-h-[40px] rounded border px-3 py-1.5 text-left text-xs ${
                  selected
                    ? 'border-[#176480] bg-[#EEF6FA] text-[#176480]'
                    : 'border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
                }`}
              >
                <strong className="block">{item.reference}</strong>
                <span className="text-[11px] text-[#52616B]">
                  {labelAssignmentStatus(lang, item.status)} · {item.titleEn}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {!activeAssignment ? (
        <div className="rounded-lg border border-dashed border-[#D9E0E3] bg-white p-5 text-sm text-[#52616B]">
          {L(
            lang,
            'No assignment is owned by this workspace yet. Create a draft assignment to enter role requirements, approve a rubric and shortlist candidates.',
            'Aucune mission n’appartient encore à cet espace. Créez une mission brouillon pour saisir les exigences, approuver une grille et présélectionner des candidats.'
          )}
        </div>
      ) : (
        <>
          <div className="rounded-lg border border-[#D9E0E3] bg-white p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#176480]">{activeAssignment.reference}</p>
                <h2 className="text-base font-semibold text-[#101820]">
                  {lang === 'fr' ? activeAssignment.titleFr : activeAssignment.titleEn}
                </h2>
                <p className="mt-0.5 text-xs text-[#52616B]">
                  {lang === 'fr' ? activeAssignment.stageDescriptionFr : activeAssignment.stageDescriptionEn}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="rounded border border-[#D9E0E3] bg-[#F8F8F8] px-2 py-1">
                  {labelAssignmentStatus(lang, activeAssignment.status)}
                </span>
                {activeRubric ? (
                  <span className="rounded border border-[#C5DEC0] bg-[#EEF5EC] px-2 py-1 text-[#35642B]">
                    {L(lang, 'Rubric v', 'Grille v')}{activeRubric.version} · {labelRubricStatus(lang, activeRubric.status)}
                  </span>
                ) : (
                  <span className="rounded border border-[#F2D3A8] bg-[#FDF4E7] px-2 py-1 text-[#8A4B00]">
                    {L(lang, 'Rubric not approved', 'Grille non approuvée')}
                  </span>
                )}
                {activeAssignment.clientOrgId && (
                  <span className="rounded border border-[#C6DEEA] bg-[#EEF6FA] px-2 py-1 text-[#176480]">
                    {L(lang, 'Client:', 'Client :')} {state.organisations.find((o) => o.id === activeAssignment.clientOrgId)?.name}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <FiveStepRail
              lang={lang}
              activeStep={step === 'readiness' ? '' : step === 'shortlist' ? 'nominees' : step}
              onChangeStep={(next) => setStep(next === 'nominees' ? 'shortlist' : next)}
            />
            <button
              type="button"
              onClick={() => setStep('readiness')}
              aria-current={step === 'readiness' ? 'page' : undefined}
              className={`min-h-[40px] shrink-0 rounded border px-3 text-xs font-medium ${
                step === 'readiness'
                  ? 'border-[#8A4B00] bg-[#FDF4E7] text-[#8A4B00]'
                  : 'border-[#D9E0E3] bg-white text-[#8A4B00] hover:bg-[#FDF4E7]'
              }`}
            >
              {L(lang, 'Private bid readiness', 'Préparation privée de l’offre')}
            </button>
          </div>

          {/* STEP 1 — Assignment */}
          {step === 'assignment' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2 text-xs">
                {latestDraft && permissions.has('rubric.approve') && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = approveRubric(state, actor, assignmentId);
                      handleResult(res, 'Rubric approved and locked.', 'Grille approuvée et verrouillée.');
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded bg-[#176480] px-3 font-medium text-white hover:bg-[#125066]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {L(lang, 'Approve and lock rubric', 'Approuver et verrouiller la grille')}
                  </button>
                )}
                {['approved', 'receiving_submissions'].includes(activeAssignment.status) &&
                  permissions.has('assessment.record') && (
                    <button
                      type="button"
                      onClick={openEvaluation}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded border border-[#176480] px-3 font-medium text-[#176480]"
                    >
                      {L(lang, 'Open shortlist evaluation', 'Ouvrir l’évaluation de la présélection')}
                    </button>
                  )}
                {activeAssignment.status === 'evaluation' && permissions.has('decision.record') && (
                  <button
                    type="button"
                    onClick={openApproval}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded border border-[#176480] px-3 font-medium text-[#176480]"
                  >
                    {L(lang, 'Move to approval', 'Transmettre à l’approbation')}
                  </button>
                )}
              </div>

              <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-xs space-y-2">
                <h2 className="text-sm font-semibold text-[#101820]">
                  {L(lang, 'Role requirements and approved rubric', 'Exigences du rôle et grille approuvée')}
                </h2>
                <p className="text-[11px] text-[#52616B]">{activeAssignment.torText}</p>
                {activeRubric && (
                  <div className="overflow-x-auto">
                    <table className="min-w-[720px] w-full text-left text-[11px]">
                      <thead className="border-b border-[#D9E0E3] text-[10px] uppercase text-[#52616B]">
                        <tr>
                          <th className="py-1.5 pr-2">{L(lang, 'Role', 'Rôle')}</th>
                          <th className="py-1.5 pr-2">{L(lang, 'Weight', 'Poids')}</th>
                          <th className="py-1.5 pr-2">{L(lang, 'Criterion', 'Critère')}</th>
                          <th className="py-1.5 pr-2">{L(lang, 'Mandatory?', 'Obligatoire ?')}</th>
                          <th className="py-1.5 pr-2">{L(lang, 'Weight %', 'Poids %')}</th>
                          <th className="py-1.5">{L(lang, 'Source', 'Source')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D9E0E3]">
                        {activeRubric.roles.map((role) =>
                          activeRubric.criteria
                            .filter((c) => c.roleId === role.id)
                            .map((c, idx) => (
                              <tr key={`${role.id}-${c.id}`}>
                                <td className="py-1.5 pr-2">{idx === 0 ? (lang === 'fr' ? role.titleFr : role.titleEn) : ''}</td>
                                <td className="py-1.5 pr-2 tabular-nums">{idx === 0 ? `${role.weightPoints} pts` : ''}</td>
                                <td className="py-1.5 pr-2">{lang === 'fr' ? c.titleFr : c.titleEn}</td>
                                <td className="py-1.5 pr-2">{c.mandatory ? L(lang, 'Yes', 'Oui') : L(lang, 'No', 'Non')}</td>
                                <td className="py-1.5 pr-2 tabular-nums">{c.mandatory ? '—' : `${c.weightPercent}%`}</td>
                                <td className="py-1.5">
                                  {c.sourceRef.section ?? ''} {c.sourceRef.page ?? ''}
                                </td>
                              </tr>
                            ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <DocumentIntakePanel
                state={state}
                actor={actor}
                assignment={activeAssignment}
                lang={lang}
                onUpdateState={onUpdateState}
                onNotify={onNotify}
                onOpenDrawer={setDrawerTarget}
              />
            </div>
          )}

          {/* STEP 2 — Shortlist / discovery (private evaluation scores separated) */}
          {step === 'shortlist' && (
            <div className="space-y-5">
              <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-xs space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-[#101820]">
                      <Search className="h-4 w-4 text-[#176480]" aria-hidden="true" />
                      {L(lang, 'Public discovery — authorised Work Passports', 'Découverte publique — passeports professionnels autorisés')}
                    </h2>
                    <p className="mt-0.5 text-[11px] text-[#52616B]">
                      {L(
                        lang,
                        'Uses active public Work Passport fields and public credentials only. Public discovery never shows private evaluation scores, private records, contacts or notes.',
                        'Utilise uniquement les champs publics actifs et les titres publics. La découverte publique n’affiche jamais les notes d’évaluation privées, dossiers privés, contacts ou notes.'
                      )}
                    </p>
                  </div>
                  {activeRubric && roleOptions.length > 0 && (
                    <label className="text-[11px]">
                      <span className="mr-1.5 font-medium text-[#52616B]">{L(lang, 'Role', 'Rôle')}</span>
                      <select
                        value={selectedRole?.id ?? ''}
                        onChange={(e) => setRoleId(e.target.value)}
                        className="min-h-[36px] rounded border border-[#D9E0E3] bg-white px-2"
                      >
                        {roleOptions.map((r) => (
                          <option key={r.id} value={r.id}>
                            {lang === 'fr' ? r.titleFr : r.titleEn}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>

                {activeAssignment.status === 'draft' || !activeRubric || activeRubric.status !== 'approved' ? (
                  <p className="rounded border border-[#F2D3A8] bg-[#FDF4E7] p-2.5 text-[11px] text-[#8A4B00]">
                    {L(
                      lang,
                      'Approve the rubric in step 1 before searching or adding candidates. Discovery requires an approved rubric to map mandatory requirements.',
                      'Approuvez la grille à l’étape 1 avant de rechercher ou d’ajouter des candidats. La découverte exige une grille approuvée pour mapper les exigences obligatoires.'
                    )}
                  </p>
                ) : (
                  <>
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                      <label className="text-[11px]">
                        <span className="block font-medium text-[#52616B]">{L(lang, 'Role or expertise search', 'Recherche rôle ou expertise')}</span>
                        <input
                          type="text"
                          value={discoveryFilters.query ?? ''}
                          onChange={(e) => setDiscoveryFilters((f) => ({ ...f, query: e.target.value }))}
                          placeholder={L(lang, 'e.g. communications, logistics', 'ex. communication, logistique')}
                          className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] px-2"
                        />
                      </label>
                      <label className="text-[11px]">
                        <span className="block font-medium text-[#52616B]">{L(lang, 'Geography', 'Géographie')}</span>
                        <select
                          value={discoveryFilters.country ?? 'all'}
                          onChange={(e) => setDiscoveryFilters((f) => ({ ...f, country: e.target.value }))}
                          className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] bg-white px-2"
                        >
                          <option value="all">{L(lang, 'All countries', 'Tous les pays')}</option>
                          {['Burundi', 'Rwanda', 'Uganda', 'Kenya'].map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="text-[11px]">
                        <span className="block font-medium text-[#52616B]">{L(lang, 'Qualifications', 'Qualifications')}</span>
                        <select
                          value={discoveryFilters.qualification ?? 'all'}
                          onChange={(e) => setDiscoveryFilters((f) => ({ ...f, qualification: e.target.value }))}
                          className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] bg-white px-2"
                        >
                          <option value="all">{L(lang, 'Any', 'Toutes')}</option>
                          <option value="has_qualification">{L(lang, 'Public qualification listed', 'Qualification publique listée')}</option>
                          <option value="degree">{L(lang, 'Degree listed', 'Diplôme listé')}</option>
                        </select>
                      </label>
                      <label className="text-[11px]">
                        <span className="block font-medium text-[#52616B]">{L(lang, 'Professional registration', 'Inscription professionnelle')}</span>
                        <select
                          value={discoveryFilters.registration ?? 'all'}
                          onChange={(e) => setDiscoveryFilters((f) => ({ ...f, registration: e.target.value }))}
                          className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] bg-white px-2"
                        >
                          <option value="all">{L(lang, 'Any', 'Toutes')}</option>
                          <option value="has_registration">{L(lang, 'Public registration listed', 'Inscription publique listée')}</option>
                          <option value="registered">{L(lang, 'Registered practitioner', 'Praticien inscrit')}</option>
                        </select>
                      </label>
                      <label className="text-[11px]">
                        <span className="block font-medium text-[#52616B]">{L(lang, 'Relevant experience (min months)', 'Expérience pertinente (mois min.)')}</span>
                        <input
                          type="number"
                          min={0}
                          value={discoveryFilters.minRelevantMonths ?? ''}
                          onChange={(e) =>
                            setDiscoveryFilters((f) => ({
                              ...f,
                              minRelevantMonths: e.target.value === '' ? undefined : Number(e.target.value),
                            }))
                          }
                          className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] px-2"
                        />
                      </label>
                      <label className="flex min-h-[36px] items-center gap-2 self-end text-[11px] text-[#101820]">
                        <input
                          type="checkbox"
                          checked={Boolean(discoveryFilters.documentedExperienceOnly)}
                          onChange={(e) => setDiscoveryFilters((f) => ({ ...f, documentedExperienceOnly: e.target.checked }))}
                        />
                        {L(lang, 'Documented months only', 'Mois documentés uniquement')}
                      </label>
                      <label className="text-[11px]">
                        <span className="block font-medium text-[#52616B]">{L(lang, 'Mandatory requirements met (min)', 'Exigences obligatoires satisfaites (min.)')}</span>
                        <input
                          type="number"
                          min={0}
                          value={discoveryFilters.mandatoryMetMin ?? ''}
                          onChange={(e) =>
                            setDiscoveryFilters((f) => ({
                              ...f,
                              mandatoryMetMin: e.target.value === '' ? undefined : Number(e.target.value),
                            }))
                          }
                          className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] px-2"
                        />
                      </label>
                      <label className="text-[11px]">
                        <span className="block font-medium text-[#52616B]">{L(lang, 'Evidence confidence', 'Confiance de la preuve')}</span>
                        <select
                          value={discoveryFilters.evidenceConfidence ?? 'all'}
                          onChange={(e) =>
                            setDiscoveryFilters((f) => ({ ...f, evidenceConfidence: e.target.value as EvidenceConfidence | 'all' }))
                          }
                          className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] bg-white px-2"
                        >
                          <option value="all">{L(lang, 'Any', 'Toutes')}</option>
                          <option value="independently_confirmed">{labelEvidenceConfidence(lang, 'independently_confirmed')}</option>
                          <option value="document_supplied">{labelEvidenceConfidence(lang, 'document_supplied')}</option>
                          <option value="self_declared">{labelEvidenceConfidence(lang, 'self_declared')}</option>
                        </select>
                      </label>
                      <label className="text-[11px]">
                        <span className="block font-medium text-[#52616B]">{L(lang, 'Verification status', 'Statut de vérification')}</span>
                        <select
                          value={discoveryFilters.verificationStatus ?? 'all'}
                          onChange={(e) =>
                            setDiscoveryFilters((f) => ({
                              ...f,
                                                                  verificationStatus: e.target.value as InstitutionalCandidateSummary['verificationStatus'] | 'all',
                            }))
                          }
                          className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] bg-white px-2"
                        >
                          <option value="all">{L(lang, 'Any', 'Tous')}</option>
                          <option value="confirmed">{L(lang, 'Confirmed', 'Confirmé')}</option>
                          <option value="document_supplied">{L(lang, 'Document supplied', 'Document fourni')}</option>
                          <option value="pending_verification">{L(lang, 'Pending verification', 'Vérification en attente')}</option>
                          <option value="self_declared">{L(lang, 'Self-declared', 'Autodéclaré')}</option>
                        </select>
                      </label>
                      <label className="text-[11px]">
                        <span className="block font-medium text-[#52616B]">{L(lang, 'Availability', 'Disponibilité')}</span>
                        <select
                          value={discoveryFilters.availability ?? 'all'}
                          onChange={(e) => setDiscoveryFilters((f) => ({ ...f, availability: e.target.value }))}
                          className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] bg-white px-2"
                        >
                          <option value="all">{L(lang, 'Any availability', 'Toute disponibilité')}</option>
                          <option value="open_to_consultancy">{L(lang, 'Open to consultancy', 'Ouvert au conseil')}</option>
                          <option value="open_to_roles">{L(lang, 'Open to roles', 'Ouvert aux postes')}</option>
                          <option value="open_to_collaboration">{L(lang, 'Open to collaboration', 'Ouvert aux collaborations')}</option>
                          <option value="not_currently_seeking">{L(lang, 'Not currently seeking', 'Ne cherche pas actuellement')}</option>
                        </select>
                      </label>
                    </div>

                    {discovery && !discovery.authorized && (
                      <p className="rounded border border-[#F5C2C0] bg-[#FEF2F2] p-2 text-[11px] text-[#B42318]">{discovery.reason}</p>
                    )}
                    {discovery && discovery.authorized && discovery.excluded.length > 0 && (
                      <div className="rounded border border-[#F3D9A4] bg-[#FFF8EA] p-2 text-[11px] text-[#8A5A00]" role="status">
                        <p className="font-medium">{L(lang, 'Excluded because documented months fall short', 'Exclus : les mois documentés sont insuffisants')}</p>
                        <ul className="mt-1 list-disc pl-4">
                          {discovery.excluded.map((e) => (
                            <li key={e.personId}>
                              {L(
                                lang,
                                `${e.fullName}: ${e.documentedMonths} documented months; year-only dates could cover up to ${e.maximumMonths}.`,
                                `${e.fullName} : ${e.documentedMonths} mois documentés ; les dates sans mois pourraient couvrir jusqu’à ${e.maximumMonths}.`
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {discovery && discovery.authorized && (
                      <div className="grid gap-2 lg:grid-cols-2">
                        {discovery.candidates.length === 0 ? (
                          <p className="rounded border border-dashed border-[#D9E0E3] p-3 text-[11px] text-[#52616B]">
                            {L(lang, 'No public Work Passport matches these discovery filters.', 'Aucun passeport public ne correspond à ces filtres.')}
                          </p>
                        ) : (
                          discovery.candidates.map((cand) => {
                            const already = shortlistEntries.some(
                              (e) => e.personId === cand.personId && e.roleId === selectedRole?.id
                            );
                            return (
                              <article key={cand.personId} className="rounded border border-[#D9E0E3] bg-[#FAFBFC] p-3 text-xs space-y-1.5">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div>
                                    <p className="font-semibold text-[#101820]">{cand.fullName}</p>
                                    <p className="text-[11px] text-[#52616B]">
                                      {lang === 'fr' ? cand.headlineFr : cand.headlineEn} · {cand.city}, {cand.country}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={already || !permissions.has('shortlist.manage')}
                                    onClick={() => addCandidate(cand.personId)}
                                    className="min-h-[34px] shrink-0 rounded border border-[#176480] bg-white px-2.5 text-[11px] font-medium text-[#176480] disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    {already
                                      ? L(lang, 'Shortlisted', 'Présélectionné')
                                      : L(lang, '+ Add to shortlist', '+ Ajouter à la présélection')}
                                  </button>
                                </div>
                                <div className="flex flex-wrap gap-1.5 text-[10px]">
                                  <span className={`rounded border px-1.5 py-0.5 font-medium ${confidenceTone(cand.evidenceConfidence)}`}>
                                    {L(lang, 'Evidence:', 'Preuve :')} {labelEvidenceConfidence(lang, cand.evidenceConfidence)}
                                  </span>
                                  <span className={`rounded border px-1.5 py-0.5 font-medium ${confidenceTone(cand.verificationStatus)}`}>
                                    {L(lang, 'Verification:', 'Vérification :')} {cand.verificationStatus.replace(/_/g, ' ')}
                                  </span>
                                  <span className="rounded border border-[#D9E0E3] bg-white px-1.5 py-0.5">
                                    {L(lang, 'Mandatory met:', 'Obligatoires :')} {cand.mandatoryMet}/{cand.mandatoryTotal}
                                  </span>
                                  <span className="rounded border border-[#D9E0E3] bg-white px-1.5 py-0.5">
                                    {L(lang, 'Relevant:', 'Pertinent :')} <ExperienceTotal months={cand.relevantMonths} incomplete={cand.relevantMonthsIncomplete} lang={lang} />
                                  </span>
                                  <span className="rounded border border-[#D9E0E3] bg-white px-1.5 py-0.5">
                                    {L(lang, 'Availability:', 'Disponibilité :')} {cand.availability.replace(/_/g, ' ')}
                                  </span>
                                </div>
                                {cand.experienceUncertain && (
                                  <p className="rounded border border-[#F3D9A4] bg-[#FFF8EA] px-2 py-1 text-[10px] text-[#8A5A00]">
                                    {L(
                                      lang,
                                      'Minimum experience not yet established: some dates give only the year. A person needs to confirm the months.',
                                      'Expérience minimale non encore établie : certaines dates n’indiquent que l’année. Une personne doit confirmer les mois.'
                                    )}
                                  </p>
                                )}
                                <p className="text-[10px] text-[#52616B]">
                                  {L(lang, 'Public qualifications:', 'Qualifications publiques :')}{' '}
                                  {cand.qualificationTitles.length ? cand.qualificationTitles.join('; ') : '—'} ·{' '}
                                  {L(lang, 'Registration:', 'Inscription :')}{' '}
                                  {cand.registrationTitles.length ? cand.registrationTitles.join('; ') : '—'}
                                </p>
                                <p className="text-[10px] text-[#52616B]">
                                  {cand.sectorEn ? `${L(lang, 'Public sectors:', 'Secteurs publics :')} ${lang === 'fr' ? cand.sectorFr : cand.sectorEn} · ` : ''}
                                  {trendLabel(cand, lang)}
                                </p>
                              </article>
                            );
                          })
                        )}
                      </div>
                    )}
                  </>
                )}
              </section>

              <section className="rounded-lg border border-[#C6DEEA] bg-[#F4FAFD] p-4 text-xs space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-[#101820]">
                      <Users className="h-4 w-4 text-[#176480]" aria-hidden="true" />
                      {L(lang, 'Private evaluation shortlist (internal)', 'Présélection privée d’évaluation (interne)')}
                    </h2>
                    <p className="mt-0.5 text-[11px] text-[#52616B]">
                      {L(
                        lang,
                        'Internal to your institution. Scores are computed only from recorded assessments against the approved rubric; incomplete candidates are not scored. These scores are never public or shared with buyers/clients.',
                        'Interne à votre institution. Les notes proviennent uniquement des évaluations consignées selon la grille approuvée ; les candidats incomplets ne sont pas notés. Ces notes ne sont jamais publiques ni partagées avec acheteurs/clients.'
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-end gap-1.5">
                    <label className="text-[10px]">
                      <span className="block font-medium text-[#52616B]">{L(lang, 'Min score (private)', 'Note min. (privé)')}</span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={minScore}
                        onChange={(e) => setMinScore(e.target.value)}
                        disabled={!activeRubric || activeRubric.status !== 'approved'}
                        className="mt-0.5 min-h-[34px] w-20 rounded border border-[#D9E0E3] bg-white px-2"
                      />
                    </label>
                    <label className="text-[10px]">
                      <span className="block font-medium text-[#52616B]">{L(lang, 'Max score (private)', 'Note max. (privé)')}</span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={maxScore}
                        onChange={(e) => setMaxScore(e.target.value)}
                        disabled={!activeRubric || activeRubric.status !== 'approved'}
                        className="mt-0.5 min-h-[34px] w-20 rounded border border-[#D9E0E3] bg-white px-2"
                      />
                    </label>
                  </div>
                </div>
                <p className="rounded border border-[#D9E0E3] bg-white px-2.5 py-1.5 text-[10px] text-[#52616B]">
                  {L(
                    lang,
                    'Assignment score filters apply only to this private shortlist when an approved rubric exists and a candidate has a complete recorded score. Public discovery ignores score filters.',
                    'Les filtres de note de mission s’appliquent uniquement à cette présélection privée lorsqu’une grille approuvée existe et que le candidat a une note consignée complète. La découverte publique ignore ces filtres.'
                  )}
                </p>
                {privateShortlist && !privateShortlist.authorized && (
                  <p className="text-[11px] text-[#B42318]">{privateShortlist.reason}</p>
                )}
                {privateShortlist && privateShortlist.authorized && (
                  <>
                    {privateShortlist.scoreFilterApplied && (
                      <p className="text-[10px] font-medium text-[#176480]">
                        {L(lang, 'Private score filter applied: candidates without a complete score are excluded.', 'Filtre privé de note appliqué : les candidats sans note complète sont exclus.')}
                      </p>
                    )}
                    {shortlistEntries.length === 0 ? (
                      <p className="rounded border border-dashed border-[#D9E0E3] bg-white p-3 text-[11px] text-[#52616B]">
                        {L(lang, 'No candidates shortlisted yet. Add from authorised discovery above.', 'Aucun candidat présélectionné. Ajoutez depuis la découverte autorisée ci-dessus.')}
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {shortlistEntries.map((entry) => {
                          const summary = privateShortlist.candidates.find((c) => c.personId === entry.personId);
                          const person = state.people[entry.personId];
                          return (
                            <li key={entry.id} className="rounded border border-[#D9E0E3] bg-white p-3">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                  <p className="font-semibold text-[#101820]">
                                    {person?.fullName ?? entry.personId}{' '}
                                    <span className="ml-1 rounded border border-[#D9E0E3] bg-[#F8F8F8] px-1.5 py-0.5 text-[10px] font-medium text-[#52616B]">
                                      {entry.status === 'selected' ? L(lang, 'Selected', 'Retenu') : L(lang, 'Alternative', 'Alternatif')}
                                    </span>
                                  </p>
                                  <p className="mt-0.5 text-[11px] text-[#52616B]">
                                    {L(lang, 'Added', 'Ajouté le')} {entry.addedAt} · {L(lang, 'Snapshot', 'Instantané')} {entry.snapshot.capturedAt}
                                    {entry.note ? ` · ${entry.note}` : ''}
                                  </p>
                                  {summary && (
                                    <p className="mt-1 text-[11px]">
                                      {L(lang, 'Mandatory met:', 'Obligatoires :')} {summary.mandatoryMet}/{summary.mandatoryTotal} ·{' '}
                                      {L(lang, 'Evidence:', 'Preuve :')} {labelEvidenceConfidence(lang, summary.evidenceConfidence)}
                                    </p>
                                  )}
                                  <p className="mt-1 text-[11px] text-[#52616B]">
                                    {summary?.scoreAvailable && summary.score !== null
                                      ? `${L(lang, 'Recorded score:', 'Note consignée :')} ${summary.score.toFixed(2)}/100`
                                      : L(lang, 'Assessment incomplete — no score or score filter applied.', 'Évaluation incomplète — aucune note ni filtre de note.')}
                                  </p>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {entry.status !== 'selected' && permissions.has('shortlist.manage') && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const res = selectInstitutionalShortlistCandidate(state, actor, assignmentId, entry.id);
                                        handleResult(res, 'Selected candidate updated.', 'Candidat retenu mis à jour.');
                                      }}
                                      className="min-h-[34px] rounded border border-[#176480] px-2 text-[11px] font-medium text-[#176480]"
                                    >
                                      {L(lang, 'Select', 'Retenir')}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEvidenceTarget({ entryId: entry.id, personId: entry.personId, roleId: entry.roleId });
                                      setStep('evidence');
                                    }}
                                    className="min-h-[34px] rounded border border-[#176480] px-2 text-[11px] font-medium text-[#176480]"
                                  >
                                    {L(lang, 'Evidence', 'Preuves')}
                                  </button>
                                  {permissions.has('shortlist.manage') && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const res = removeInstitutionalShortlistCandidate(state, actor, assignmentId, entry.id);
                                        handleResult(res, 'Candidate removed from shortlist.', 'Candidat retiré de la présélection.');
                                      }}
                                      className="inline-flex min-h-[34px] items-center gap-1 rounded border border-[#F5C2C0] px-2 text-[11px] font-medium text-[#B42318]"
                                    >
                                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                                      {L(lang, 'Remove', 'Retirer')}
                                    </button>
                                  )}
                                </div>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </>
                )}
              </section>
            </div>
          )}

          {/* STEP 3 — Evaluation matrix */}
          {step === 'matrix' && (
            <EvaluationMatrixPanel
              state={state}
              lang={lang}
              actor={actor}
              assignmentId={assignmentId}
              onOpenEvidence={(target) => {
                setEvidenceTarget(target);
                setStep('evidence');
              }}
            />
          )}

          {/* STEP 4 — Candidate evidence */}
          {step === 'evidence' && (
            <CandidateEvidencePanel
              state={state}
              lang={lang}
              actor={actor}
              assignmentId={assignmentId}
              target={
                evidenceTarget ??
                (shortlistEntries[0]
                  ? { entryId: shortlistEntries[0].id, personId: shortlistEntries[0].personId, roleId: shortlistEntries[0].roleId }
                  : null)
              }
              onUpdateState={onUpdateState}
              onNotify={onNotify}
              onBack={() => setStep('matrix')}
            />
          )}

          {/* PRIVATE READINESS */}
          {step === 'readiness' && (
            <BidReadinessPanel
              state={state}
              lang={lang}
              actor={actor}
              assignmentId={assignmentId}
              onUpdateState={onUpdateState}
              onNotify={onNotify}
            />
          )}

          {/* STEP 5 — Report and audit */}
          {step === 'report' && activeAssignment && (
            <div className="space-y-5">
              <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-xs space-y-3">
                <h2 className="text-sm font-semibold text-[#101820]">
                  {L(lang, 'Human decision and report', 'Décision humaine et rapport')}
                </h2>
                {activeAssignment.status === 'evaluation' && (
                  <p className="rounded border border-[#F2D3A8] bg-[#FDF4E7] p-2.5 text-[11px] text-[#8A4B00]">
                    {L(
                      lang,
                      'Move the assignment to approval in step 1 before recording a final decision and approving a report.',
                      'Transmettez la mission à l’approbation à l’étape 1 avant de consigner une décision finale et d’approuver un rapport.'
                    )}
                  </p>
                )}
                <div className="grid gap-2 md:grid-cols-3">
                  <label>
                    <span className="block font-medium text-[#52616B]">{L(lang, 'Decision', 'Décision')}</span>
                    <select
                      value={decision}
                      onChange={(e) => setDecision(e.target.value as typeof decision)}
                      className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] bg-white px-2"
                    >
                      <option value="shortlist_recommendation">{L(lang, 'Shortlist recommendation', 'Recommandation de présélection')}</option>
                      <option value="award_recommendation">{L(lang, 'Recommend award / appointment', 'Recommandation d’attribution / nomination')}</option>
                      <option value="deferred">{L(lang, 'Defer decision', 'Reporter la décision')}</option>
                      <option value="not_progress">{L(lang, 'Do not progress', 'Ne pas poursuivre')}</option>
                    </select>
                  </label>
                  <label className="md:col-span-2">
                    <span className="block font-medium text-[#52616B]">{L(lang, 'Reasoned basis (required)', 'Base motivée (requise)')}</span>
                    <input
                      type="text"
                      value={decisionReason}
                      onChange={(e) => setDecisionReason(e.target.value)}
                      className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] px-2"
                    />
                  </label>
                  <label className="md:col-span-2">
                    <span className="block font-medium text-[#52616B]">{L(lang, 'Authority note (required)', 'Note d’autorité (requise)')}</span>
                    <input
                      type="text"
                      value={authorityNote}
                      onChange={(e) => setAuthorityNote(e.target.value)}
                      placeholder={L(lang, 'e.g. HR Manager delegated by Cedar Bridge for CBC-HR-2026-03', 'ex. Responsable RH déléguée par Cedar Bridge pour CBC-HR-2026-03')}
                      className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] px-2"
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = recordFinalDecision(state, actor, assignmentId, decision, decisionReason, authorityNote);
                    handleResult(res, 'Reasoned human decision recorded. No automatic hiring or award is created.', 'Décision humaine motivée consignée. Aucun recrutement ni attribution automatique.');
                  }}
                  className="min-h-[38px] rounded bg-[#176480] px-3 font-medium text-white hover:bg-[#125066]"
                >
                  {L(lang, 'Record human decision', 'Consigner la décision humaine')}
                </button>

                <div className="border-t border-[#D9E0E3] pt-3 flex flex-wrap items-end gap-2">
                  <label className="min-w-[220px] flex-1">
                    <span className="block font-medium text-[#52616B]">{L(lang, 'Report note / version description', 'Note de rapport / description de version')}</span>
                    <input
                      type="text"
                      value={reportNote}
                      onChange={(e) => setReportNote(e.target.value)}
                      className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] px-2"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const res = createReportDraft(state, actor, assignmentId, reportNote);
                      handleResult(res, 'New report draft version created.', 'Nouvelle version brouillon du rapport créée.');
                    }}
                    className="min-h-[38px] rounded border border-[#176480] px-3 font-medium text-[#176480]"
                  >
                    {L(lang, 'Create report draft', 'Créer le brouillon de rapport')}
                  </button>
                </div>
              </section>

              {/* Reports list for this assignment */}
              <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-xs space-y-3">
                <h3 className="text-sm font-semibold text-[#101820]">{L(lang, 'Report versions', 'Versions du rapport')}</h3>
                <input
                  type="text"
                  value={approvalNote}
                  onChange={(e) => setApprovalNote(e.target.value)}
                  placeholder={L(lang, 'Approval note (used when approving a draft)', 'Note d’approbation (utilisée pour approuver un brouillon)')}
                  className="min-h-[36px] w-full rounded border border-[#D9E0E3] px-2"
                />
                {assignmentReports(state, assignmentId).length === 0 ? (
                  <p className="text-[11px] text-[#52616B]">{L(lang, 'No report versions yet.', 'Aucune version de rapport.')}</p>
                ) : (
                  <ul className="space-y-2">
                    {assignmentReports(state, assignmentId)
                      .map((report) => (
                        <li key={report.id} className="rounded border border-[#D9E0E3] p-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="font-semibold text-[#101820]">
                                v{report.versionNumber} · {labelReportStatus(lang, report.status)}
                              </p>
                              <p className="text-[11px] text-[#52616B]">
                                {report.note || '—'} · {L(lang, 'Created', 'Créé')} {report.createdAt}
                                {report.approvedAt ? ` · ${L(lang, 'Approved', 'Approuvé')} ${report.approvedAt}` : ''}
                              </p>
                              {report.finalDecision && (
                                <p className="mt-1 text-[11px]">
                                  {L(lang, 'Decision:', 'Décision :')} {labelDecisionType(lang, report.finalDecision.decision)} — {report.finalDecision.reason}
                                </p>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {report.status === 'draft' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const res = approveReport(state, actor, report.id, approvalNote);
                                    handleResult(res, 'Report approved. Prior approved versions, if any, are preserved as superseded.', 'Rapport approuvé. Les versions approuvées antérieures sont conservées comme remplacées.');
                                  }}
                                  className="min-h-[34px] rounded border border-[#176480] px-2 text-[11px] font-medium text-[#176480]"
                                >
                                  {L(lang, 'Approve report', 'Approuver le rapport')}
                                </button>
                              )}
                              {report.status !== 'draft' && (
                                <>
                                  {(['csv', 'markdown'] as const).map((format) => (
                                    <button
                                      key={format}
                                      type="button"
                                      onClick={() => {
                                        const res = exportEvaluationReport(state, actor, report.id, format);
                                        if (!res.ok || !res.content || !res.filename) {
                                          setFeedback(res.error ?? 'Export failed');
                                          return;
                                        }
                                        downloadText(res.filename, res.content, res.mime ?? 'text/plain');
                                        onNotify(L(lang, 'Authorised report export downloaded.', 'Export autorisé du rapport téléchargé.'));
                                      }}
                                      className="inline-flex min-h-[34px] items-center gap-1 rounded border border-[#176480] px-2 text-[11px] font-medium text-[#176480]"
                                    >
                                      <Download className="h-3 w-3" aria-hidden="true" />
                                      {format === 'csv' ? 'CSV' : 'Markdown'}
                                    </button>
                                  ))}
                                </>
                              )}
                            </div>
                          </div>
                          {report.rows.length > 0 && (
                            <div className="mt-2 overflow-x-auto">
                              <table className="min-w-[620px] w-full text-left text-[10px]">
                                <thead className="text-[#52616B]">
                                  <tr>
                                    <th className="py-1 pr-2">{L(lang, 'Subject', 'Candidat / cabinet')}</th>
                                    <th className="py-1 pr-2">{L(lang, 'Criterion', 'Critère')}</th>
                                    <th className="py-1 pr-2">{L(lang, 'Status', 'Statut')}</th>
                                    <th className="py-1 pr-2">{L(lang, 'Score', 'Note')}</th>
                                    <th className="py-1">{L(lang, 'Weighted', 'Pondéré')}</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[#EEF0F2]">
                                  {report.rows.slice(0, 8).map((row, i) => (
                                    <tr key={`${report.id}-${i}`}>
                                      <td className="py-1 pr-2">{row.subjectName}</td>
                                      <td className="py-1 pr-2">{lang === 'fr' ? row.criterionTitleFr : row.criterionTitleEn}</td>
                                      <td className="py-1 pr-2">{labelAssessmentStatus(lang, row.assessmentStatus)}</td>
                                      <td className="py-1 pr-2 tabular-nums">{row.score !== null ? row.score.toFixed(2) : '—'}</td>
                                      <td className="py-1 tabular-nums">{row.weightedContribution !== null ? row.weightedContribution.toFixed(2) : '—'}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                              {report.rows.length > 8 && (
                                <p className="mt-1 text-[10px] text-[#52616B]">
                                  {L(lang, `Showing 8 of ${report.rows.length} report rows. Export for full detail.`, `Affichage de 8 lignes sur ${report.rows.length}. Exportez pour le détail complet.`)}
                                </p>
                              )}
                            </div>
                          )}
                        </li>
                      ))}
                  </ul>
                )}
              </section>

              {/* Recruitment client sharing */}
              {workspaceType === 'recruitment' && (
                <section className="rounded-lg border border-[#C6DEEA] bg-[#F4FAFD] p-4 text-xs space-y-2">
                  <h3 className="text-sm font-semibold text-[#101820]">
                    {L(lang, 'Share authorised shortlist summary with client', 'Partager le résumé autorisé avec le client')}
                  </h3>
                  <p className="text-[11px] text-[#52616B]">
                    {L(
                      lang,
                      'Shares candidate, role, mandatory gaps, evidence gaps and pending verification only. Internal notes, official scores and readiness estimates stay private.',
                      'Partage uniquement candidat, rôle, écarts obligatoires, lacunes de preuve et vérifications en attente. Les notes internes, notes officielles et estimations restent privées.'
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={shareNote}
                      onChange={(e) => setShareNote(e.target.value)}
                      placeholder={L(lang, 'Note for the client (no internal notes)', 'Note pour le client (sans notes internes)')}
                      className="min-h-[36px] min-w-[220px] flex-1 rounded border border-[#D9E0E3] bg-white px-2"
                    />
                    <button
                      type="button"
                      disabled={!permissions.has('share.client')}
                      onClick={() => {
                        const res = shareInstitutionalShortlistWithClient(state, actor, assignmentId, {
                          clientOrgId: activeAssignment.clientOrgId,
                          note: shareNote,
                        });
                        if (handleResult(res, 'Authorised shortlist summary shared with client.', 'Résumé autorisé partagé avec le client.')) {
                          setShareNote('');
                        }
                      }}
                      className="min-h-[36px] rounded bg-[#176480] px-3 font-medium text-white hover:bg-[#125066] disabled:opacity-50"
                    >
                      {L(lang, 'Share summary', 'Partager le résumé')}
                    </button>
                  </div>
                  {(activeAssignment.shortlistShares ?? []).length > 0 && (
                    <ul className="space-y-1.5">
                      {(activeAssignment.shortlistShares ?? []).map((share) => {
                        const preview = getSharedShortlistPreview(state, actor, assignmentId, share.id);
                        return (
                          <li key={share.id} className="rounded border border-[#D9E0E3] bg-white p-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-medium text-[#101820]">
                                v{share.versionNumber ?? 1} · {L(lang, 'Shared', 'Partagé')} {share.sharedAt} → {state.organisations.find((o) => o.id === share.sharedWithOrgId)?.name}
                                {share.revoked ? ` · ${L(lang, 'REVOKED', 'RÉVOQUÉ')}` : ''}
                              </p>
                              {!share.revoked && permissions.has('share.client') && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const res = revokeInstitutionalShortlistShare(state, actor, assignmentId, share.id);
                                    handleResult(res, 'Shortlist share revoked.', 'Partage de liste révoqué.');
                                  }}
                                  className="min-h-[32px] rounded border border-[#F5C2C0] px-2 text-[11px] font-medium text-[#B42318]"
                                >
                                  {L(lang, 'Revoke', 'Révoquer')}
                                </button>
                              )}
                            </div>
                            {preview.authorized && (
                              <p className="mt-1 text-[10px] text-[#52616B]">
                                {preview.preview.rows.length} {L(lang, 'candidate(s)', 'candidat(s)')} · {preview.preview.note}
                              </p>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              )}

              {/* Decision and audit history */}
              <section className="grid gap-3 lg:grid-cols-2">
                <div className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-xs">
                  <h3 className="text-sm font-semibold text-[#101820]">{L(lang, 'Decision history', 'Historique des décisions')}</h3>
                  {assignmentDecisions(state, activeAssignment.id).length === 0 ? (
                    <p className="mt-2 text-[11px] text-[#52616B]">{L(lang, 'No final decision recorded.', 'Aucune décision finale consignée.')}</p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {assignmentDecisions(state, activeAssignment.id).map((d) => (
                        <li key={d.id} className="rounded border border-[#D9E0E3] p-2">
                          <p className="font-medium">{labelDecisionType(lang, d.decision)} · {d.decidedByName} · {d.decidedAt}</p>
                          <p className="text-[11px] text-[#52616B]">{d.reason}</p>
                          <p className="text-[10px] text-[#52616B]">{d.authorityNote}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-xs">
                  <h3 className="text-sm font-semibold text-[#101820]">{L(lang, 'Audit history', 'Historique d’audit')}</h3>
                  <ul className="mt-2 max-h-56 space-y-1.5 overflow-y-auto text-[11px]">
                    {[...activeAssignment.statusHistory].reverse().map((entry, i) => (
                      <li key={`${entry.at}-${i}`} className="border-b border-[#EEF0F2] pb-1.5">
                        <span className="font-medium text-[#101820]">{entry.status}</span> · {entry.at} · {entry.by}
                        {entry.reason ? ` · ${entry.reason}` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            </div>
          )}
        </>
      )}

      {activeAssignment && (
        <EvidenceDetailDrawer
          state={state}
          actor={actor}
          assignment={activeAssignment}
          target={drawerTarget}
          lang={lang}
          onClose={() => setDrawerTarget(null)}
        />
      )}
    </div>
  );
};

function trendLabel(cand: InstitutionalCandidateSummary, lang: Language): string {
  const reason = cand.matchReasons.find((r) => r.startsWith('mandatory_met')) ?? '';
  if (!reason) return L(lang, 'No requirement summary', 'Aucun résumé d’exigence');
  return reason.replace('mandatory_met:', L(lang, 'mandatory met ', 'obligatoires satisfaits '));
}

/* ------------------------------------------------------------------ */
/* Academic Institution workspace                                      */
/* ------------------------------------------------------------------ */

export const AcademicWorkspaceView: React.FC<{
  state: DemoState;
  lang: Language;
  actor: PersonaId;
  orgId: string;
  activeTab: AcademicTab;
  onChangeTab: (tab: AcademicTab) => void;
  onUpdateState: (next: DemoState) => void;
  onNotify: (msg: string) => void;
}> = ({ state, lang, actor, orgId, activeTab, onChangeTab, onUpdateState, onNotify }) => {
  const projection = useMemo(
    () => getAcademicWorkspaceProjection(state, actor, orgId),
    [state, actor, orgId]
  );
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [recipient, setRecipient] = useState<Exclude<PersonaId, 'visitor'>>('grace');
  const [title, setTitle] = useState('');
  const [issuedDate, setIssuedDate] = useState('2026-12-19');
  const [expiryDate, setExpiryDate] = useState('');
  const [issueNote, setIssueNote] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!projection.authorized) {
    return (
      <div className="rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] p-5 text-sm text-[#B42318]">
        {L(
          lang,
          'Academic workspace access denied. Suspended or non-member accounts cannot review qualifications or issue records.',
          'Accès refusé à l’espace académique. Les comptes suspendus ou non membres ne peuvent vérifier les qualifications ni émettre des dossiers.'
        )}
      </div>
    );
  }
  const tabs: { id: AcademicTab; en: string; fr: string }[] = [
    { id: 'verification', en: 'Qualification verification', fr: 'Vérification des qualifications' },
    { id: 'issuance', en: 'Record issuance', fr: 'Émission de dossiers' },
    { id: 'partnerships', en: 'Institutional partnerships', fr: 'Partenariats institutionnels' },
    { id: 'audit', en: 'Audit history', fr: 'Historique d’audit' },
  ];
  const canReview = projection.permissions.includes('academic.review');
  const canIssue = projection.permissions.includes('academic.issue');
  const recipients = Object.values(state.people).filter(
    (p) => p.id !== actor && !p.id.startsWith('operator')
  );

  return (
    <div className="space-y-5">
      <header className="border-b border-[#D9E0E3] pb-4">
        <span className="inline-flex items-center gap-1.5 rounded bg-[#EEF6FA] px-2 py-0.5 text-[11px] font-medium text-[#176480]">
          {L(lang, 'Academic Institution', 'Institution académique')}
        </span>
        <h1 className="mt-1.5 text-xl font-semibold text-[#101820]">{projection.organisation.name}</h1>
        <p className="text-xs text-[#52616B]">
          {lang === 'fr' ? projection.roleTitleFr : projection.roleTitleEn} ·{' '}
          {L(
            lang,
            'Academic records, qualification verification, record issuance and institutional partnerships. Verification authority is separate from HR evaluation permissions.',
            'Dossiers académiques, vérification des qualifications, émission de dossiers et partenariats institutionnels. L’autorité de vérification est distincte des permissions d’évaluation RH.'
          )}
        </p>
      </header>

      <nav className="hidden gap-1.5 overflow-x-auto pb-1 md:flex" aria-label={L(lang, 'Academic sections', 'Sections académiques')}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeTab(tab.id)}
            aria-current={activeTab === tab.id ? 'page' : undefined}
            className={`min-h-[40px] shrink-0 rounded border px-3 text-xs font-medium ${
              activeTab === tab.id
                ? 'border-[#176480] bg-[#176480] text-white'
                : 'border-[#D9E0E3] bg-white text-[#101820] hover:bg-[#F8F8F8]'
            }`}
          >
            {L(lang, tab.en, tab.fr)}
          </button>
        ))}
      </nav>

      {feedback && <p role="alert" className="text-xs font-medium text-[#B42318]">{feedback}</p>}

      {activeTab === 'verification' && (
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-xs space-y-3">
          <h2 className="text-sm font-semibold text-[#101820]">
            {L(lang, 'Qualification verification requests', 'Demandes de vérification de qualification')}
          </h2>
          <p className="text-[11px] text-[#52616B]">
            {L(
              lang,
              'Human verification updates authenticity only when verified. The individual continues to control credential visibility; no automatic verification or public disclosure occurs.',
              'La vérification humaine met à jour l’authenticité uniquement si elle est confirmée. L’individu conserve le contrôle de la visibilité ; aucune vérification ni divulgation publique automatique.'
            )}
          </p>
          {projection.requests.length === 0 ? (
            <p className="text-[11px] text-[#52616B]">{L(lang, 'No verification requests for this institution.', 'Aucune demande de vérification pour cette institution.')}</p>
          ) : (
            <ul className="space-y-2">
              {projection.requests.map(({ request, ownerName, credentialTitle, credentialValidity, credentialAuthenticity }) => (
                <li key={request.id} className="rounded border border-[#D9E0E3] p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#101820]">{credentialTitle}</p>
                      <p className="text-[11px] text-[#52616B]">
                        {ownerName} · {L(lang, 'Validity:', 'Validité :')} {credentialValidity ?? '—'} ·{' '}
                        {L(lang, 'Authenticity:', 'Authenticité :')} {credentialAuthenticity ?? '—'} ·{' '}
                        {L(lang, 'Status:', 'Statut :')} <strong>{request.status}</strong>
                      </p>
                      <p className="mt-1 text-[11px] text-[#52616B]">{lang === 'fr' ? request.requestNoteFr : request.requestNoteEn}</p>
                      {request.reviewNote && (
                        <p className="mt-1 text-[11px] text-[#176480]">{L(lang, 'Review note:', 'Note de revue :')} {request.reviewNote}</p>
                      )}
                    </div>
                    {request.status === 'pending' && canReview && (
                      <div className="flex min-w-[240px] flex-col gap-1.5">
                        <input
                          type="text"
                          value={reviewNotes[request.id] ?? ''}
                          onChange={(e) => setReviewNotes((prev) => ({ ...prev, [request.id]: e.target.value }))}
                          placeholder={L(lang, 'Verification note (required for rejection)', 'Note de vérification (requise pour refus)')}
                          className="min-h-[34px] rounded border border-[#D9E0E3] px-2 text-[11px]"
                        />
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const res = reviewCredentialVerification(state, actor, request.id, 'verified', reviewNotes[request.id] ?? '');
                              if (res.error) {
                                setFeedback(res.error);
                                return;
                              }
                              setFeedback(null);
                              onUpdateState(res.nextState);
                              onNotify(L(lang, 'Qualification verified by academic reviewer.', 'Qualification vérifiée par l’évaluateur académique.'));
                            }}
                            className="min-h-[34px] flex-1 rounded border border-[#C5DEC0] bg-[#EEF5EC] px-2 text-[11px] font-medium text-[#35642B]"
                          >
                            {L(lang, 'Verify', 'Vérifier')}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = reviewCredentialVerification(state, actor, request.id, 'rejected', reviewNotes[request.id] ?? '');
                              if (res.error) {
                                setFeedback(res.error);
                                return;
                              }
                              setFeedback(null);
                              onUpdateState(res.nextState);
                              onNotify(L(lang, 'Verification rejected with recorded note.', 'Vérification refusée avec note consignée.'));
                            }}
                            className="min-h-[34px] flex-1 rounded border border-[#F5C2C0] bg-[#FEF2F2] px-2 text-[11px] font-medium text-[#B42318]"
                          >
                            {L(lang, 'Reject', 'Refuser')}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {activeTab === 'issuance' && (
        <div className="space-y-4">
          {canIssue && (
            <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-xs space-y-2">
              <h2 className="text-sm font-semibold text-[#101820]">{L(lang, 'Issue an academic record', 'Émettre un dossier académique')}</h2>
              <p className="text-[11px] text-[#52616B]">
                {L(
                  lang,
                  'Issued records are issuer-signed and start private. The individual controls sharing and visibility; issuance is recorded in the audit log.',
                  'Les dossiers émis sont signés par l’émetteur et privés par défaut. L’individu contrôle le partage et la visibilité ; l’émission est consignée dans l’audit.'
                )}
              </p>
              <div className="grid gap-2 md:grid-cols-2">
                <label>
                  <span className="block font-medium text-[#52616B]">{L(lang, 'Recipient', 'Bénéficiaire')}</span>
                  <select
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value as Exclude<PersonaId, 'visitor'>)}
                    className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] bg-white px-2"
                  >
                    {recipients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className="block font-medium text-[#52616B]">{L(lang, 'Record title', 'Titre du dossier')}</span>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={L(lang, 'e.g. Certificate in Monitoring & Evaluation', 'ex. Certificat en suivi-évaluation')}
                    className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] px-2"
                  />
                </label>
                <label>
                  <span className="block font-medium text-[#52616B]">{L(lang, 'Issue date', 'Date d’émission')}</span>
                  <input
                    type="date"
                    value={issuedDate}
                    onChange={(e) => setIssuedDate(e.target.value)}
                    className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] px-2"
                  />
                </label>
                <label>
                  <span className="block font-medium text-[#52616B]">{L(lang, 'Expiry date (optional)', 'Date d’expiration (facultatif)')}</span>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] px-2"
                  />
                </label>
              </div>
              <label className="block">
                <span className="font-medium text-[#52616B]">{L(lang, 'Issuance note', 'Note d’émission')}</span>
                <input
                  type="text"
                  value={issueNote}
                  onChange={(e) => setIssueNote(e.target.value)}
                  className="mt-1 min-h-[36px] w-full rounded border border-[#D9E0E3] px-2"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  const res = issueAcademicCredential(state, actor, {
                    orgId,
                    recipientPersonId: recipient,
                    title,
                    issuedDate,
                    expiryDate: expiryDate || undefined,
                    note: issueNote,
                  });
                  if (res.error) {
                    setFeedback(res.error);
                    return;
                  }
                  setFeedback(null);
                  onUpdateState(res.nextState);
                  setTitle('');
                  setIssueNote('');
                  onNotify(L(lang, 'Academic record issued privately to recipient.', 'Dossier académique émis en privé au bénéficiaire.'));
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded bg-[#176480] px-3 font-medium text-white hover:bg-[#125066]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {L(lang, 'Issue record', 'Émettre le dossier')}
              </button>
            </section>
          )}
          <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-xs">
            <h2 className="text-sm font-semibold text-[#101820]">{L(lang, 'Records issued by this institution', 'Dossiers émis par cette institution')}</h2>
            {projection.issuedCredentials.length === 0 ? (
              <p className="mt-2 text-[11px] text-[#52616B]">{L(lang, 'No records issued yet.', 'Aucun dossier émis.')}</p>
            ) : (
              <ul className="mt-2 space-y-1.5 text-[11px]">
                {projection.issuedCredentials.map((c) => (
                  <li key={c.id} className="rounded border border-[#D9E0E3] p-2">
                    <span className="font-medium text-[#101820]">{c.title}</span> — {c.ownerName} · {c.issuedDate}
                    {c.expiryDate ? ` → ${c.expiryDate}` : ''} · {L(lang, 'visibility:', 'visibilité :')} {c.visibility}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {activeTab === 'partnerships' && (
        <InstitutionalPartnershipsPanel
          state={state}
          lang={lang}
          actor={actor}
          orgId={orgId}
          workspaceType="academic"
          onUpdateState={onUpdateState}
          onNotify={onNotify}
        />
      )}

      {activeTab === 'audit' && (
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 text-xs">
          <h2 className="text-sm font-semibold text-[#101820]">{L(lang, 'Academic workspace audit', 'Audit de l’espace académique')}</h2>
          {projection.audit.length === 0 ? (
            <p className="mt-2 text-[11px] text-[#52616B]">{L(lang, 'No audit entries yet.', 'Aucune entrée d’audit.')}</p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {[...projection.audit].reverse().map((entry) => (
                <li key={entry.id} className="border-b border-[#EEF0F2] pb-1.5">
                  <span className="font-medium text-[#101820]">{entry.action}</span> · {entry.at} · {entry.byPersonId}
                  <span className="block text-[11px] text-[#52616B]">{entry.detail}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
};
