import { useState } from 'react';
import {
  DemoState,
  Language,
  OperatorCommand,
  PersonaId,
  canOperate,
  getEvaluationState,
  getOperatorEvaluationSummary,
} from '../domain';
import {
  btnCls,
  inputCls,
  mutedCls,
  panelCls,
  tinyCls,
  L as tr,
  Notice,
  StatusBadge,
} from './OperatorShared';
import { labelAssignmentStatus, labelReportStatus } from './evaluationLabels';

export function OperatorEvaluationPanel({
  state,
  lang,
  actor,
  execute,
}: {
  state: DemoState;
  lang: Language;
  actor: PersonaId;
  execute: (command: OperatorCommand) => boolean;
}) {
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>('');
  const [reason, setReason] = useState('');
  const summary = getOperatorEvaluationSummary(state, actor);
  const evaluation = getEvaluationState(state);
  const canFlag = canOperate(state, actor, 'evaluations.flag');

  if (!summary.authorized || !summary.totals || !summary.rows) {
    return (
      <Notice tone="warn">
        {tr(
          lang,
          'You do not have permission to view evaluation metadata.',
          'Vous n’avez pas l’autorisation de voir les métadonnées d’évaluation.'
        )}
      </Notice>
    );
  }

  const effectiveAssignmentId =
    selectedAssignmentId || summary.rows[0]?.assignmentId || '';

  return (
    <div className="space-y-4">
      <Notice tone="info">
        {tr(
          lang,
          'Metadata-only oversight: platform operators see assignment status, counts, reports and rubric version metadata. Confidential bids, nominee scores, private notes and evaluation evidence stay hidden.',
          'Supervision par métadonnées uniquement : les opérateurs voient le statut, les compteurs, les rapports et la version de grille. Les offres confidentielles, notes privées, scores et preuves restent masqués.'
        )}
      </Notice>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className={panelCls}>
          <span className={tinyCls}>{tr(lang, 'Assignments', 'Missions')}</span>
          <strong className="mt-1 block text-2xl tabular-nums text-[#101820]">
            {summary.totals.assignments}
          </strong>
        </div>
        <div className={panelCls}>
          <span className={tinyCls}>{tr(lang, 'Submissions (count only)', 'Offres (compteur seul)')}</span>
          <strong className="mt-1 block text-2xl tabular-nums text-[#101820]">
            {summary.totals.submissions}
          </strong>
        </div>
        <div className={panelCls}>
          <span className={tinyCls}>{tr(lang, 'Open clarifications', 'Précisions ouvertes')}</span>
          <strong className="mt-1 block text-2xl tabular-nums text-[#101820]">
            {summary.totals.openClarifications}
          </strong>
        </div>
        <div className={panelCls}>
          <span className={tinyCls}>{tr(lang, 'Pending reassessments', 'Réévaluations en attente')}</span>
          <strong className="mt-1 block text-2xl tabular-nums text-[#101820]">
            {summary.totals.pendingReassessments}
          </strong>
        </div>
      </div>

      <section className={panelCls}>
        <h2 className="font-semibold text-[#101820]">
          {tr(lang, 'Assignment metadata register', 'Registre des métadonnées de mission')}
        </h2>
        <p className={`mt-1 ${mutedCls}`}>
          {tr(
            lang,
            'No confidential submission content, bidder names, nominee names or scores are exposed in this view.',
            'Aucun contenu confidentiel d’offre, nom de soumissionnaire, nom de candidat ou score n’est exposé ici.'
          )}
        </p>

        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#D9E0E3] text-[#52616B]">
                <th className="py-2 pr-3 font-medium">{tr(lang, 'Reference', 'Référence')}</th>
                <th className="py-2 pr-3 font-medium">{tr(lang, 'Buyer organisation', 'Organisation acheteuse')}</th>
                <th className="py-2 pr-3 font-medium">{tr(lang, 'Status', 'Statut')}</th>
                <th className="py-2 pr-3 font-medium">{tr(lang, 'Rubric', 'Grille')}</th>
                <th className="py-2 pr-3 font-medium">{tr(lang, 'Submissions', 'Offres')}</th>
                <th className="py-2 pr-3 font-medium">{tr(lang, 'Report', 'Rapport')}</th>
                <th className="py-2 pr-3 font-medium">{tr(lang, 'Reassessment', 'Réévaluation')}</th>
                <th className="py-2 font-medium">{tr(lang, 'Flags', 'Signalements')}</th>
              </tr>
            </thead>
            <tbody>
              {summary.rows.map((row) => (
                <tr key={row.assignmentId} className="border-b border-[#EEF2F4]">
                  <td className="py-2 pr-3 font-medium text-[#101820]">{row.reference}</td>
                  <td className="py-2 pr-3 text-[#52616B]">{row.buyerOrgName}</td>
                  <td className="py-2 pr-3">
                    <StatusBadge tone={row.status === 'evaluation' || row.status === 'approval' ? 'warn' : 'neutral'}>
                      {labelAssignmentStatus(lang, row.status)}
                    </StatusBadge>
                  </td>
                  <td className="py-2 pr-3 tabular-nums text-[#52616B]">
                    {row.rubricVersion ? `v${row.rubricVersion}` : tr(lang, 'Draft', 'Brouillon')}
                  </td>
                  <td className="py-2 pr-3 tabular-nums text-[#52616B]">{row.submissionCount}</td>
                  <td className="py-2 pr-3">
                    <StatusBadge tone={row.reportStatus === 'approved' ? 'ok' : row.reportStatus === 'draft' ? 'warn' : 'neutral'}>
                      {labelReportStatus(lang, row.reportStatus)}
                    </StatusBadge>
                  </td>
                  <td className="py-2 pr-3 text-[#52616B]">
                    {row.hasPendingReassessment ? tr(lang, 'Available', 'Disponible') : tr(lang, 'None', 'Aucune')}
                  </td>
                  <td className="py-2 tabular-nums text-[#52616B]">{row.flagCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {canFlag && (
        <section className={panelCls}>
          <h2 className="font-semibold text-[#101820]">
            {tr(lang, 'Flag assignment for governance review', 'Signaler une mission pour revue de gouvernance')}
          </h2>
          <p className={`mt-1 ${tinyCls}`}>
            {tr(
              lang,
              'Flagging records an audited governance note without granting access to bids, notes or evidence.',
              'Le signalement consigne une note de gouvernance auditée sans donner accès aux offres, notes ou preuves.'
            )}
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <select
              value={effectiveAssignmentId}
              onChange={(e) => setSelectedAssignmentId(e.target.value)}
              className={inputCls}
              aria-label={tr(lang, 'Assignment reference', 'Référence de mission')}
            >
              {summary.rows.map((row) => (
                <option key={row.assignmentId} value={row.assignmentId}>
                  {row.reference} ({labelAssignmentStatus(lang, row.status)})
                </option>
              ))}
            </select>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={tr(lang, 'Audit reason for flag', 'Motif d’audit pour le signalement')}
              className={`${inputCls} sm:col-span-2`}
            />
          </div>
          <div className="mt-2">
            <button
              type="button"
              className={btnCls}
              onClick={() => {
                if (!effectiveAssignmentId) return;
                if (
                  execute({
                    kind: 'evaluationFlag',
                    assignmentId: effectiveAssignmentId,
                    reason,
                  })
                ) {
                  setReason('');
                }
              }}
            >
              {tr(lang, 'Record governance flag', 'Consigner le signalement')}
            </button>
          </div>
        </section>
      )}

      <section className={panelCls}>
        <h2 className="font-semibold text-[#101820]">
          {tr(lang, 'Recorded governance flags', 'Signalements de gouvernance enregistrés')}
        </h2>
        {evaluation.operatorFlags.length === 0 ? (
          <p className={`mt-2 ${tinyCls}`}>{tr(lang, 'No flags recorded.', 'Aucun signalement enregistré.')}</p>
        ) : (
          <div className="mt-2 space-y-2">
            {evaluation.operatorFlags.map((flag) => (
              <div key={flag.id} className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-[#101820]">{flag.assignmentId}</strong>
                  <span className="tabular-nums text-[#52616B]">
                    {flag.date} · {flag.time} · {flag.actor}
                  </span>
                </div>
                <p className="mt-1 text-[#52616B]">{flag.reason}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className={panelCls}>
        <h2 className="font-semibold text-[#101820]">
          {tr(lang, 'Evaluation commercial proposals (not approved)', 'Propositions commerciales d’évaluation (non approuvées)')}
        </h2>
        <p className={`mt-1 ${tinyCls}`}>
          {tr(
            lang,
            'Core passport ownership, standard verification and basic participation remain free. No price or entitlement is created.',
            'La propriété du passeport, la vérification standard et la participation de base restent gratuites. Aucun prix ni droit n’est créé.'
          )}
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {evaluation.commercialProposals.map((proposal) => (
            <div key={proposal.id} className="rounded border border-[#D9E0E3] p-2.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <strong className="text-[#101820]">
                  {lang === 'fr' ? proposal.titleFr : proposal.titleEn}
                </strong>
                <StatusBadge tone="neutral">
                  {tr(lang, 'Proposal only', 'Proposition')}
                </StatusBadge>
              </div>
              <p className="mt-1 text-[#52616B]">
                {lang === 'fr' ? proposal.descriptionFr : proposal.descriptionEn}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
