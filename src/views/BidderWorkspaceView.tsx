import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Lock, Plus, Send, ShieldAlert, UserPlus } from 'lucide-react';
import {
  DemoState,
  Language,
  PersonaId,
  addExerciseNominee,
  createBidExercise,
  getBidderExercisesForViewer,
  getEvaluationState,
  projectBidExercise,
  respondToClarification,
  sendNomineeClarification,
  submitBidExercise,
  submissionWindow,
  updateExerciseNotes,
} from '../domain';
import { windowLabel } from './bidder/ui';
import {
  labelBidPrepStatus,
  labelClarificationScope,
  labelClarificationStatus,
  labelDocType,
  labelRubricStatus,
} from './evaluationLabels';

import type { NomineeStanding } from '../domain';

interface BidderWorkspaceViewProps {
  state: DemoState;
  lang: Language;
  onUpdateState: (next: DemoState) => void;
  onNotify: (msg: string) => void;
  /** Shows one exercise inside an assignment, without the chooser or the create form. */
  exerciseId?: string;
  /** Set when shown inside team preparation. Nominees are not added here then. */
  teamPreparation?: { standings?: Record<string, NomineeStanding> };
}

const L = (lang: Language, en: string, fr: string) => (lang === 'fr' ? fr : en);

/** Counted by role. A vacant or incompletely assessed role is never counted as ready. */
function readyRoles(rows: { roleId: string; nomineeId: string; incomplete: boolean; mandatoryGaps: string[] }[]) {
  const roles = [...new Set(rows.map((r) => r.roleId))];
  const ready = roles.filter((id) => rows.some((r) => r.roleId === id && !r.nomineeId.startsWith('vacant-') && !r.incomplete && !r.mandatoryGaps.length));
  return { ready: ready.length, total: roles.length };
}

export const BidderWorkspaceView: React.FC<BidderWorkspaceViewProps> = ({
  state,
  lang,
  onUpdateState,
  onNotify,
  exerciseId,
  teamPreparation,
}) => {
  const actor = state.activePersona;
  const evaluation = getEvaluationState(state);
  const exercises = useMemo(
    () => getBidderExercisesForViewer(state, actor),
    [state, actor]
  );

  const [selectedId, setSelectedId] = useState<string>(exerciseId ?? exercises[0]?.id ?? '');
  const [newAssignmentId, setNewAssignmentId] = useState<string>('asg-glpa-2026-007');
  const [newTitle, setNewTitle] = useState('');
  const [nomineeRoleId, setNomineeRoleId] = useState('role-tl');
  const [nomineePersonId, setNomineePersonId] = useState<string>('grace');
  const [nomineeDisplayName, setNomineeDisplayName] = useState('');
  const [nomineeAltNote, setNomineeAltNote] = useState('');
  const [nomineeList, setNomineeList] = useState<'nominees' | 'alternatives'>('nominees');
  const [clarifyNomineeId, setClarifyNomineeId] = useState('');
  const [clarifyQuestion, setClarifyQuestion] = useState('');
  const [buyerClarifyResponses, setBuyerClarifyResponses] = useState<Record<string, string>>({});
  const [notesDraft, setNotesDraft] = useState('');
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activePerson = actor === 'visitor' ? undefined : state.people[actor];
  const isBidderAllowed = Boolean(activePerson?.partnerOrgId && actor !== 'operator' && actor !== 'operator-support' && actor !== 'operator-commercial');

  if (!isBidderAllowed || !activePerson?.partnerOrgId) {
    return (
      <div className="space-y-4 rounded-lg border border-[#F5C2C0] bg-[#FEF2F2] p-6">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#B42318]" aria-hidden="true" />
          <div>
            <h1 className="text-lg font-semibold text-[#101820]">
              {L(lang, 'Bidder workspace access denied', 'Accès refusé à l’espace soumissionnaire')}
            </h1>
            <p className="mt-1 text-sm text-[#52616B]">
              {L(
                lang,
                'Switch to an authorised bidder / consulting firm persona (e.g. Eric Mugisha — Kigali Engineering Advisory) to prepare bids. Buyers, visitors and platform operators cannot open another firm’s private bid preparation workspace.',
                'Basculez vers un profil soumissionnaire autorisé (ex. Eric Mugisha — Kigali Engineering Advisory) pour préparer des offres. Les acheteurs, visiteurs et opérateurs ne peuvent pas ouvrir l’espace privé d’un cabinet.'
              )}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const effectiveId = exerciseId && exercises.some((e) => e.id === exerciseId)
    ? exerciseId
    : exercises.some((e) => e.id === selectedId)
    ? selectedId
    : exercises[0]?.id ?? '';
  const projection = effectiveId ? projectBidExercise(state, actor, effectiveId) : null;
  const buyerAssignment = projection && 'exercise' in projection ? evaluation.assignments.find((a) => a.id === projection.exercise.assignmentId) : undefined;
  const buyerWindow = buyerAssignment ? submissionWindow(state, buyerAssignment) : undefined;
  const openAssignments = evaluation.assignments.filter(
    (a) => a.status === 'approved' || a.status === 'receiving_submissions'
  );

  // Only buyer clarifications targeting this bidder's own submission
  const mySubmissionIds = new Set(
    evaluation.submissions
      .filter((s) => s.bidderOrgId === activePerson.partnerOrgId)
      .map((s) => s.id)
  );
  const shownAssignment = exerciseId ? exercises.find((e) => e.id === exerciseId)?.assignmentId : undefined;
  const myBuyerClarifications = evaluation.assignments.filter((a) => !exerciseId || a.id === shownAssignment).flatMap((a) =>
    a.clarifications
      .filter((c) => mySubmissionIds.has(c.submissionId))
      .map((c) => ({ assignment: a, clarification: c }))
  );

  const handleAction = (res: { nextState: DemoState; error?: string }, successMsg: string) => {
    if (res.error) {
      setErrorMsg(res.error);
      return false;
    }
    setErrorMsg(null);
    onUpdateState(res.nextState);
    onNotify(successMsg);
    return true;
  };

  return (
    <div className="space-y-5">
      {!exerciseId && (
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#D9E0E3] pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded bg-[#EEF6FA] px-2 py-0.5 text-[11px] font-medium text-[#176480]">
            <Lock className="h-3 w-3" aria-hidden="true" />
            {L(lang, 'Private Bidder Workspace (Synthetic)', 'Espace privé soumissionnaire (synthétique)')}
          </span>
          <h1 className="mt-1.5 text-xl font-semibold text-[#101820]">
            {state.organisations.find((o) => o.id === activePerson.partnerOrgId)?.name ?? activePerson.fullName}
          </h1>
          <p className="text-xs text-[#52616B]">
            {L(
              lang,
              'Prepare your own nominees and proposal documents. Competitor bids and buyer panel deliberations remain strictly hidden.',
              'Préparez vos propres candidats et documents de proposition. Les offres concurrentes et délibérations de l’acheteur restent strictement masquées.'
            )}
          </p>
        </div>
      </header>
      )}

      {errorMsg && (
        <div role="alert" className="rounded border border-[#F5C2C0] bg-[#FEF2F2] px-3 py-2 text-xs text-[#B42318]">
          {L(lang, 'Action blocked:', 'Action bloquée :')} <strong>{errorMsg === 'nominees_not_confirmed'
            ? L(lang, 'The submission names someone who is not a confirmed team member. Bring the confirmed team into the submission again.', 'La soumission désigne une personne qui n’est pas un membre confirmé. Reprenez l’équipe confirmée dans la soumission.')
            : errorMsg}</strong>
        </div>
      )}

      {/* Exercise switcher & create new */}
      {!exerciseId && (
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-2.5 lg:col-span-2">
          <h2 className="text-sm font-semibold text-[#101820]">
            {L(lang, 'Your bid preparation exercises', 'Vos exercices de préparation d’offre')}
          </h2>
          {exercises.length === 0 ? (
            <p className="text-xs text-[#52616B]">
              {L(lang, 'No bid exercises yet.', 'Aucun exercice de préparation pour le moment.')}
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {exercises.map((ex) => {
                const asg = evaluation.assignments.find((a) => a.id === ex.assignmentId);
                const selected = ex.id === effectiveId;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(ex.id);
                      setNotesDraft(ex.internalNotes);
                      setConfirmSubmit(false);
                      setErrorMsg(null);
                    }}
                    className={`rounded border p-3 text-left text-xs transition ${
                      selected
                        ? 'border-[#176480] bg-[#EEF6FA]'
                        : 'border-[#D9E0E3] bg-white hover:bg-[#F8F8F8]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#101820]">{asg?.reference ?? ex.assignmentId}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                          ex.status === 'submitted'
                            ? 'bg-[#EEF5EC] text-[#35642B]'
                            : 'bg-[#FDF4E7] text-[#8A4B00]'
                        }`}
                      >
                        {labelBidPrepStatus(lang, ex.status)}
                      </span>
                    </div>
                    <p className="mt-1 text-[#101820]">
                      {lang === 'fr' ? ex.titleFr : ex.titleEn}
                    </p>
                    <p className="mt-1 text-[11px] text-[#52616B]">
                      {ex.nominees.length} {L(lang, 'nominees', 'candidats')} · {ex.alternatives.length}{' '}
                      {L(lang, 'alternatives', 'alternatives')}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-2.5">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#101820]">
            <Plus className="h-4 w-4 text-[#176480]" aria-hidden="true" />
            {L(lang, 'Start new bid exercise', 'Nouvel exercice d’offre')}
          </h2>
          <select
            value={newAssignmentId}
            onChange={(e) => setNewAssignmentId(e.target.value)}
            className="min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
            aria-label={L(lang, 'Open assignment', 'Mission ouverte')}
          >
            {openAssignments.map((a) => (
              <option key={a.id} value={a.id}>
                {a.reference} — {lang === 'fr' ? a.titleFr : a.titleEn}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder={L(lang, 'Internal bid label (optional)', 'Libellé interne (facultatif)')}
            className="min-h-[40px] w-full rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
          />
          <button
            type="button"
            onClick={() => {
              const res = createBidExercise(state, actor, {
                assignmentId: newAssignmentId,
                titleEn: newTitle.trim() || undefined,
                titleFr: newTitle.trim() || undefined,
              });
              if (handleAction(res, L(lang, 'Private bid exercise created.', 'Exercice privé créé.'))) {
                const createdId = (res.data as { exerciseId?: string } | undefined)?.exerciseId;
                if (createdId) setSelectedId(createdId);
                setNewTitle('');
              }
            }}
            className="min-h-[40px] w-full rounded bg-[#176480] px-3 text-xs font-medium text-white hover:bg-[#124F66]"
          >
            {L(lang, 'Create private exercise', 'Créer l’exercice privé')}
          </button>
        </section>
      </div>
      )}

      {/* Selected exercise detail */}
      {projection?.authorized && (
        <div className="space-y-4">
          <div className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#176480]">
                  {projection.assignment?.reference ?? projection.exercise.assignmentId}
                </p>
                <h2 className="text-base font-semibold text-[#101820]">
                  {lang === 'fr' ? projection.exercise.titleFr : projection.exercise.titleEn}
                </h2>
                <p className="text-xs text-[#52616B]">
                  {L(lang, 'Rubric status:', 'Statut de grille :')}{' '}
                  <strong>{labelRubricStatus(lang, projection.rubric?.status ?? 'none')}</strong> ·{' '}
                  {L(lang, 'Deadline:', 'Échéance :')}{' '}
                  <span className="tabular-nums">{projection.assignment?.submissionsDeadline ?? '—'}</span>
                </p>
              </div>
              {projection.exercise.submittedSubmissionId ? (
                <span className="inline-flex items-center gap-1.5 rounded border border-[#C5DEC0] bg-[#EEF5EC] px-2.5 py-1 text-xs font-medium text-[#35642B]">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {L(lang, 'Authorised snapshot submitted', 'Instantané autorisé soumis')}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded border border-[#F2D3A8] bg-[#FDF4E7] px-2.5 py-1 text-xs font-medium text-[#8A4B00]">
                  <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  {L(lang, 'Draft — private until submitted', 'Brouillon — privé jusqu’à soumission')}
                </span>
              )}
            </div>

            {/* Readiness estimate (self-check) */}
            {projection.estimate && (
              <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-xs text-[#101820]">
                    {L(
                      lang,
                      'Internal readiness self-check (private estimate — not a buyer score)',
                      'Auto-vérification interne (estimation privée — pas un score acheteur)'
                    )}
                  </strong>
                  <span className="text-[11px] text-[#52616B]">
                    {readyRoles(projection.estimate.rows).ready} / {readyRoles(projection.estimate.rows).total}{' '}
                    {L(lang, 'roles filled with no mandatory gap', 'rôles pourvus sans lacune obligatoire')}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#D9E0E3] text-[#52616B]">
                        <th className="py-1.5 pr-3 font-medium">{L(lang, 'Role', 'Rôle')}</th>
                        <th className="py-1.5 pr-3 font-medium">{L(lang, 'Nominee', 'Candidat')}</th>
                        <th className="py-1.5 pr-3 font-medium">{L(lang, 'Est. score', 'Score est.')}</th>
                        <th className="py-1.5 font-medium">{L(lang, 'Mandatory / evidence gaps', 'Lacunes obligatoires / preuves')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {projection.estimate.rows.map((row) => (
                        <tr key={row.roleId} className="border-b border-[#EEF2F4]">
                          <td className="py-1.5 pr-3 font-medium text-[#101820]">
                            {lang === 'fr' ? row.roleTitleFr : row.roleTitleEn}
                          </td>
                          <td className="py-1.5 pr-3 text-[#52616B]">
                            {row.nomineeName || L(lang, 'Unassigned', 'Non assigné')}
                          </td>
                          <td className="py-1.5 pr-3 tabular-nums text-[#52616B]">
                            {row.estimatedScore !== null ? row.estimatedScore.toFixed(1) : '—'}
                          </td>
                          <td className="py-1.5 text-[#52616B]">
                            {[...row.mandatoryGaps, ...row.evidenceGaps].join('; ') ||
                              L(lang, 'No gap flagged', 'Aucune lacune signalée')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Nominees & alternatives */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#52616B]">
                  {L(lang, 'Selected nominees', 'Candidats sélectionnés')}
                </h3>
                {projection.exercise.nominees.map((nom) => (
                  <div key={nom.id} className="rounded border border-[#D9E0E3] p-2.5 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-[#101820]">{nom.displayName}</strong>
                      <span className="text-[11px] text-[#52616B]">
                        {nom.roleId} · {nom.hasWorkPassport ? 'Work Passport' : L(lang, 'No passport (alt evidence)', 'Sans passeport (alt.)')}
                      </span>
                    </div>
                    {teamPreparation?.standings?.[nom.id] && (
                      <p className={teamPreparation.standings[nom.id] === 'earlier' ? 'text-[#8A4B00]' : 'text-[#35642B]'} data-testid="nominee-standing">
                        {{
                          confirmed: L(lang, 'Confirmed through team preparation', 'Confirmé par la préparation d’équipe'),
                          earlier: L(lang, 'Does not match the confirmed team: an earlier nomination, or out of date', 'Ne correspond pas à l’équipe confirmée : nomination antérieure ou périmée'),
                          replaced: L(lang, 'Replaced', 'Remplacé'),
                          submitted: L(lang, 'As submitted', 'Tel que soumis'),
                        }[teamPreparation.standings[nom.id]]}
                      </p>
                    )}
                    {nom.alternativeEvidenceNote && (
                      <p className="text-[#52616B]">{nom.alternativeEvidenceNote}</p>
                    )}
                    {nom.internalNote && (
                      <p className="rounded bg-[#FDF4E7] px-2 py-1 text-[11px] text-[#8A4B00]">
                        {L(lang, 'Private note:', 'Note privée :')} {nom.internalNote}
                      </p>
                    )}
                  </div>
                ))}
                {projection.exercise.alternatives.length > 0 && (
                  <>
                    <h3 className="pt-2 text-xs font-semibold uppercase tracking-wide text-[#52616B]">
                      {L(lang, 'Alternatives', 'Alternatives')}
                    </h3>
                    {projection.exercise.alternatives.map((nom) => (
                      <div key={nom.id} className="rounded border border-dashed border-[#D9E0E3] p-2.5 text-xs">
                        <strong className="text-[#101820]">{nom.displayName}</strong>{' '}
                        <span className="text-[#52616B]">({nom.roleId})</span>
                        {nom.internalNote && <p className="mt-1 text-[11px] text-[#52616B]">{nom.internalNote}</p>}
                      </div>
                    ))}
                  </>
                )}
              </div>

              {/* In team preparation, people are chosen there and nowhere else. */}
              {teamPreparation ? (
                <p className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 text-xs text-[#52616B]">{L(lang, 'Candidates are chosen under Candidate discovery, Shortlist and Proposed team.', 'Les candidats se choisissent dans Découverte, Présélection et Équipe proposée.')}</p>
              ) : <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 space-y-2.5">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#101820]">
                  <UserPlus className="h-3.5 w-3.5 text-[#176480]" aria-hidden="true" />
                  {L(lang, 'Add nominee or alternative', 'Ajouter un candidat ou une alternative')}
                </h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  <select
                    value={nomineeRoleId}
                    onChange={(e) => setNomineeRoleId(e.target.value)}
                    className="min-h-[38px] rounded border border-[#D9E0E3] bg-white px-2 text-xs"
                  >
                    {(projection.rubric?.roles ?? []).filter((r) => r.kind === 'expert').map((r) => (
                      <option key={r.id} value={r.id}>
                        {lang === 'fr' ? r.titleFr : r.titleEn}
                      </option>
                    ))}
                  </select>
                  <select
                    value={nomineeList}
                    onChange={(e) => setNomineeList(e.target.value as 'nominees' | 'alternatives')}
                    className="min-h-[38px] rounded border border-[#D9E0E3] bg-white px-2 text-xs"
                  >
                    <option value="nominees">{L(lang, 'Primary nominee', 'Candidat principal')}</option>
                    <option value="alternatives">{L(lang, 'Alternative', 'Alternative')}</option>
                  </select>
                </div>
                <select
                  value={nomineePersonId}
                  onChange={(e) => setNomineePersonId(e.target.value)}
                  className="min-h-[38px] w-full rounded border border-[#D9E0E3] bg-white px-2 text-xs"
                >
                  <option value="aline">Aline Ndayizeye (Work Passport)</option>
                  <option value="grace">Grace Mutesi (Work Passport)</option>
                  <option value="kevin">Kevin Mwangi (Work Passport)</option>
                  <option value="jeanne">Jeanne Habimana (Draft / unclaimed)</option>
                  <option value="__none__">{L(lang, 'No Work Passport (alternative evidence)', 'Sans passeport (preuve alternative)')}</option>
                </select>
                {nomineePersonId === '__none__' && (
                  <input
                    type="text"
                    value={nomineeDisplayName}
                    onChange={(e) => setNomineeDisplayName(e.target.value)}
                    placeholder={L(lang, 'Full name (fictional)', 'Nom complet (fictif)')}
                    className="min-h-[38px] w-full rounded border border-[#D9E0E3] bg-white px-2 text-xs"
                  />
                )}
                <input
                  type="text"
                  value={nomineeAltNote}
                  onChange={(e) => setNomineeAltNote(e.target.value)}
                  placeholder={L(lang, 'Evidence / internal note', 'Note de preuve / interne')}
                  className="min-h-[38px] w-full rounded border border-[#D9E0E3] bg-white px-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    const hasPassport = nomineePersonId !== '__none__';
                    const person = hasPassport ? state.people[nomineePersonId as Exclude<PersonaId, 'visitor'>] : undefined;
                    const displayName = hasPassport ? person?.fullName ?? nomineePersonId : nomineeDisplayName.trim();
                    const res = addExerciseNominee(state, actor, projection.exercise.id, {
                      roleId: nomineeRoleId,
                      displayName,
                      personId: hasPassport ? (nomineePersonId as Exclude<PersonaId, 'visitor'>) : undefined,
                      hasWorkPassport: hasPassport,
                      alternativeEvidenceNote: nomineeAltNote.trim() || undefined,
                      internalNote: nomineeAltNote.trim() || undefined,
                      list: nomineeList,
                    });
                    if (handleAction(res, L(lang, 'Nominee added to private bid exercise.', 'Candidat ajouté à l’exercice privé.'))) {
                      setNomineeDisplayName('');
                      setNomineeAltNote('');
                    }
                  }}
                  className="min-h-[38px] w-full rounded border border-[#176480] bg-white px-3 text-xs font-medium text-[#176480] hover:bg-[#EEF6FA]"
                >
                  {L(lang, 'Add to exercise', 'Ajouter à l’exercice')}
                </button>
              </div>}
            </div>

            {/* Firm / proposal docs & private notes */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#52616B]">
                  {L(lang, 'Firm & proposal documents (separate from passports)', 'Documents cabinet et proposition (séparés des passeports)')}
                </h3>
                {(projection.exercise.firmDocuments ?? []).length === 0 ? (
                  <p className="text-xs text-[#52616B]">—</p>
                ) : (
                  (projection.exercise.firmDocuments ?? []).map((d) => (
                    <div key={d.id} className="rounded border border-[#D9E0E3] p-2 text-xs">
                      <strong className="text-[#101820]">{d.title}</strong>
                      <span className="ml-2 text-[11px] text-[#52616B]">({labelDocType(lang, d.docType)})</span>
                      <p className="text-[#52616B]">{lang === 'fr' ? d.noteFr : d.noteEn}</p>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#52616B]">
                  {L(lang, 'Private internal bid notes (hidden from buyer)', 'Notes internes privées (masquées à l’acheteur)')}
                </h3>
                <textarea
                  rows={3}
                  value={notesDraft || projection.exercise.internalNotes}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  className="w-full rounded border border-[#D9E0E3] bg-white p-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    handleAction(
                      updateExerciseNotes(
                        state,
                        actor,
                        projection.exercise.id,
                        notesDraft || projection.exercise.internalNotes
                      ),
                      L(lang, 'Private notes saved.', 'Notes privées enregistrées.')
                    )
                  }
                  className="min-h-[36px] rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#101820] hover:bg-[#F8F8F8]"
                >
                  {L(lang, 'Save private notes', 'Enregistrer les notes privées')}
                </button>
              </div>
            </div>

            {/* Nominee clarifications */}
            <div className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 space-y-2">
              <h3 className="text-xs font-semibold text-[#101820]">
                {L(lang, 'Internal nominee clarifications', 'Précisions internes auprès des candidats')}
              </h3>
              {projection.exercise.clarifications.map((c) => (
                <div key={c.id} className="rounded border border-[#D9E0E3] bg-white p-2 text-xs">
                  <div className="flex items-center justify-between">
                    <strong className="text-[#101820]">{c.nomineeId}</strong>
                    <span className="text-[11px] text-[#52616B]">{labelClarificationStatus(lang, c.status)} · {c.sentAt}</span>
                  </div>
                  <p className="mt-0.5 text-[#52616B]">{c.question}</p>
                </div>
              ))}
              <div className="grid gap-2 sm:grid-cols-4">
                <select
                  value={clarifyNomineeId || projection.exercise.nominees[0]?.id || ''}
                  onChange={(e) => setClarifyNomineeId(e.target.value)}
                  className="min-h-[38px] rounded border border-[#D9E0E3] bg-white px-2 text-xs"
                >
                  {projection.exercise.nominees.map((n) => (
                    <option key={n.id} value={n.id}>{n.displayName}</option>
                  ))}
                </select>
                <input
                  type="text"
                  value={clarifyQuestion}
                  onChange={(e) => setClarifyQuestion(e.target.value)}
                  placeholder={L(lang, 'Question for nominee…', 'Question au candidat…')}
                  className="min-h-[38px] rounded border border-[#D9E0E3] bg-white px-2 text-xs sm:col-span-2"
                />
                <button
                  type="button"
                  onClick={() => {
                    const target = clarifyNomineeId || projection.exercise.nominees[0]?.id;
                    if (!target) return;
                    if (
                      handleAction(
                        sendNomineeClarification(state, actor, projection.exercise.id, target, clarifyQuestion),
                        L(lang, 'Clarification logged.', 'Demande de précision enregistrée.')
                      )
                    ) {
                      setClarifyQuestion('');
                    }
                  }}
                  className="min-h-[38px] rounded border border-[#D9E0E3] bg-white px-3 text-xs font-medium text-[#101820] hover:bg-[#EEF6FA]"
                >
                  {L(lang, 'Send', 'Envoyer')}
                </button>
              </div>
            </div>

            {/* Submit authorised snapshot */}
            {projection.exercise.status !== 'submitted' && (
              <div className="rounded border border-[#C5DEC0] bg-[#EEF5EC] p-3 space-y-2">
                {buyerWindow && (
                  <p className="text-xs font-medium text-[#101820]" data-testid="submission-status">
                    {windowLabel(lang, buyerWindow)} · {L(lang, 'Submission deadline', 'Date limite de soumission')} : {buyerAssignment!.submissionsDeadline}
                  </p>
                )}
                <label className="flex items-start gap-2 text-xs text-[#101820]">
                  <input
                    type="checkbox"
                    checked={confirmSubmit}
                    onChange={(e) => setConfirmSubmit(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    {L(
                      lang,
                      'I authorise capturing a dated snapshot of selected public/shared records and firm documents as our formal synthetic submission. Private internal notes remain excluded.',
                      'J’autorise la capture d’un instantané daté des fiches publiques/partagées et documents du cabinet comme soumission synthétique. Les notes internes privées restent exclues.'
                    )}
                  </span>
                </label>
                <button
                  type="button"
                  disabled={!confirmSubmit || (buyerWindow !== 'open' && buyerWindow !== 'open_late')}
                  onClick={() =>
                    handleAction(
                      submitBidExercise(state, actor, projection.exercise.id, confirmSubmit),
                      L(lang, 'Authorised snapshot submitted.', 'Instantané autorisé soumis.')
                    )
                  }
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded bg-[#35642B] px-4 text-xs font-medium text-white disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  {L(lang, 'Submit authorised snapshot', 'Soumettre l’instantané autorisé')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Buyer clarification requests targeting this bidder's submission */}
      <section className="rounded-lg border border-[#D9E0E3] bg-white p-4 space-y-3">
        <h2 className="text-sm font-semibold text-[#101820]">
          {L(lang, 'Buyer clarification requests (own submissions only)', 'Demandes de précision de l’acheteur (vos offres uniquement)')}
        </h2>
        {myBuyerClarifications.length === 0 ? (
          <p className="text-xs text-[#52616B]">—</p>
        ) : (
          myBuyerClarifications.map(({ assignment, clarification }) => (
            <div key={clarification.id} className="rounded border border-[#D9E0E3] bg-[#F8F8F8] p-3 text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-[#101820]">
                  {assignment.reference} · {labelClarificationScope(lang, clarification.scope)}
                </strong>
                <span className="tabular-nums text-[#52616B]">
                  {labelClarificationStatus(lang, clarification.status)} · {clarification.requestedAt}
                </span>
              </div>
              <p className="text-[#101820]">{clarification.question}</p>
              <p className="text-[11px] text-[#52616B]">
                {lang === 'fr' ? clarification.ruleReasonFr : clarification.ruleReasonEn}
              </p>
              {clarification.status === 'requested' ? (
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={buyerClarifyResponses[clarification.id] ?? ''}
                    onChange={(e) =>
                      setBuyerClarifyResponses((prev) => ({
                        ...prev,
                        [clarification.id]: e.target.value,
                      }))
                    }
                    placeholder={L(lang, 'Enter formal clarification response…', 'Saisir la réponse officielle…')}
                    className="min-h-[38px] flex-1 rounded border border-[#D9E0E3] bg-white px-2.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleAction(
                        respondToClarification(
                          state,
                          actor,
                          clarification.id,
                          buyerClarifyResponses[clarification.id] ?? ''
                        ),
                        L(lang, 'Clarification response recorded; original submission preserved.', 'Réponse enregistrée ; soumission originale conservée.')
                      )
                    }
                    className="min-h-[38px] rounded bg-[#176480] px-3 text-xs font-medium text-white"
                  >
                    {L(lang, 'Respond', 'Répondre')}
                  </button>
                </div>
              ) : (
                clarification.responseText && (
                  <p className="rounded bg-white p-2 text-[#52616B]">
                    <strong>{L(lang, 'Response:', 'Réponse :')}</strong> {clarification.responseText}
                  </p>
                )
              )}
            </div>
          ))
        )}
      </section>
    </div>
  );
};
