/**
 * The procuring institution's workspace: submission intake and read-only registers over the records the
 * team evaluation engine already holds. It adds no evaluation rules and no authority of its own.
 */
import type { CvProfile, CvDraft } from './bidderTypes';
import type { BidSubmission, Clarification, AssignmentRecord, EvidenceSnapshotItem, Nominee } from './evaluationTypes';
import type { DemoState, PersonaId } from './types';
import { firmView, getBidderState } from './bidder';
import {
  assessmentStarted,
  submissionWindow,
  submissionsClosedOn,
  SUBMISSIONS_CLOSED,
  assignmentMutationBlock,
  captureInstitutionalSnapshot,
  conflictBlock,
  dependency,
  dependencyReadable,
  findAssignment,
  getActiveRubric,
  getAssignmentRole,
  getAssignmentWorkspaceType,
  getEvaluationState,
  hasInstitutionalPermissionRaw,
  submittedItemsAsNow,
} from './evaluation';
import { getTeamMatrix, listTeamEvaluations, putTeamAssignment, submittedTeams, type TeamMatrixRow } from './teamEvaluation';

export interface BuyerResult {
  nextState: DemoState;
  error?: string;
  data?: unknown;
}
const fail = (state: DemoState, error: string): BuyerResult => ({ nextState: state, error });

const putSubmissions = (state: DemoState, submissions: BidSubmission[]): DemoState => ({
  ...state,
  evaluation: { ...getEvaluationState(state), submissions },
});

const isMember = (state: DemoState, actor: PersonaId, orgId: string) =>
  (state.institutional?.memberships ?? []).some((m) => m.personId === actor && m.orgId === orgId && m.authorityStatus === 'active');

/** Evaluations of this buyer the viewer may open. A recused member does not see that evaluation's records here. */
export const buyerAssignments = (state: DemoState, actor: PersonaId, orgId: string): AssignmentRecord[] =>
  listTeamEvaluations(state, actor, orgId, 'procurement').filter((a) => !isRecused(a, actor));

/** Checked on its own: conflictBlock reports a declared conflict ahead of a later recusal. */
const isRecused = (assignment: AssignmentRecord, actor: PersonaId) => assignment.panel.some((m) => m.personId === actor && (m.status === 'recused' || m.recusedAt));

/** Who may change the field of competitors: the evaluation's owner or chair. Call after the officer checks. */
export function competitorFieldBlock(actor: PersonaId, assignment: AssignmentRecord): string | null {
  if (assignment.ownerPersonId !== actor && !assignment.panel.some((m) => m.personId === actor && m.panelRole === 'chair' && m.status === 'assigned')) return 'institutional_permission_required';
  return null;
}

/** Why the officer cannot open submissions. A formal procedure does not reopen once assessment has begun. */
export function openingBlock(state: DemoState, assignment: AssignmentRecord): string | null {
  if (assignment.rules.assessAfterClose && assessmentStarted(state, assignment)) return 'assessment_started';
  return state.currentReferenceDate > assignment.submissionsDeadline && !assignment.rules.lateSubmissionsAllowed ? 'late_submission_not_allowed' : null;
}

/** The deadline and procedure are published once: before submissions open and before anything is received. */
export const termsFixed = (state: DemoState, assignment: AssignmentRecord): boolean =>
  ['approval', 'completed'].includes(assignment.status) || assignment.statusHistory.some((h) => h.status === 'receiving_submissions' || h.reason === SUBMISSIONS_CLOSED) || assessmentStarted(state, assignment) || getEvaluationState(state).submissions.some((s) => s.assignmentId === assignment.id);

export function setSubmissionTerms(state: DemoState, actor: PersonaId, assignmentId: string, terms: { deadline: string; assessAfterClose: boolean }): BuyerResult {
  const { assignment, error } = officer(state, actor, assignmentId);
  if (!assignment) return fail(state, error!);
  const blocked = competitorFieldBlock(actor, assignment);
  if (blocked) return fail(state, blocked);
  if (termsFixed(state, assignment)) return fail(state, 'submission_terms_fixed');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(terms.deadline)) return fail(state, 'deadline_required');
  const next: AssignmentRecord = {
    ...assignment,
    submissionsDeadline: terms.deadline,
    rules: { ...assignment.rules, assessAfterClose: terms.assessAfterClose },
  };
  return { nextState: putTeamAssignment(state, next, actor, 'submission_terms_set', `${terms.deadline}${terms.assessAfterClose ? ', assessment after closure' : ''}`) };
}

/** An evaluation the actor may manage as a procurement officer. */
function officer(state: DemoState, actor: PersonaId, assignmentId: string) {
  const assignment = findAssignment(state, assignmentId);
  if (!assignment || getAssignmentWorkspaceType(state, assignment) !== 'procurement') return { error: 'assignment_not_found' };
  if (!isMember(state, actor, assignment.buyerOrgId) || !getAssignmentRole(state, actor, assignment) || !hasInstitutionalPermissionRaw(state, actor, assignment.buyerOrgId, 'assignments.manage')) {
    return { error: 'institutional_permission_required' };
  }
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { error: conflicted };
  const blocked = assignmentMutationBlock(state, assignment);
  if (blocked) return { error: blocked };
  if (getActiveRubric(assignment)?.status !== 'approved') return { error: 'approved_rubric_required' };
  if (['approval', 'completed'].includes(assignment.status)) return { error: 'assignment_closed' };
  return { assignment };
}

/** A team the institution added itself and a submitted team cannot be assessed side by side. */
const hasOwnTeam = (a: AssignmentRecord) => Boolean(a.shortlist?.some((e) => e.status !== 'withdrawn') || a.awaitingPassport?.length);

/** Lets bidding firms prepare and submit a team through coVouched, or closes that window. */
export function setReceivingSubmissions(state: DemoState, actor: PersonaId, assignmentId: string, open: boolean): BuyerResult {
  const { assignment, error } = officer(state, actor, assignmentId);
  if (!assignment) return fail(state, error!);
  const blocked = competitorFieldBlock(actor, assignment) ?? (open ? openingBlock(state, assignment) : null);
  if (blocked) return fail(state, blocked);
  if (open && hasOwnTeam(assignment)) return fail(state, 'mixed_team_not_allowed');
  const status = open ? 'receiving_submissions' : 'evaluation';
  if (open ? assignment.status === status : Boolean(submissionsClosedOn(assignment))) return fail(state, 'unchanged');
  const next: AssignmentRecord = {
    ...assignment,
    status,
    statusHistory: [...assignment.statusHistory, { status, at: state.currentReferenceDate, by: actor, reason: open ? 'Opened for submissions.' : SUBMISSIONS_CLOSED }],
  };
  return { nextState: putTeamAssignment(state, next, actor, open ? 'submissions_opened' : 'submissions_closed', assignment.reference) };
}

export interface ExternalMember {
  roleId: string;
  profile: CvProfile;
  sourceFile: string;
  notInterpreted: string[];
}

export const EXTERNAL_NOTE = 'Extracted from a CV received outside coVouched. Not a Work Passport; nothing in it is verified.';

/** A submission received by the institution outside coVouched, entered by an officer from the firm's CVs. */
export function addExternalSubmission(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  input: { bidderName: string; receivedOn: string; reference: string; members: ExternalMember[] }
): BuyerResult {
  const { assignment, error } = officer(state, actor, assignmentId);
  if (!assignment) return fail(state, error!);
  const blocked = competitorFieldBlock(actor, assignment);
  if (blocked) return fail(state, blocked);
  if (hasOwnTeam(assignment)) return fail(state, 'mixed_team_not_allowed');
  const bidderName = input.bidderName.trim();
  if (!bidderName) return fail(state, 'bidder_name_required');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.receivedOn) || input.receivedOn > state.currentReferenceDate) return fail(state, 'received_date_required');
  const rubric = getActiveRubric(assignment)!;
  if (!input.members.length) return fail(state, 'nominees_required');
  if (input.members.some((m) => !m.profile.fullName.trim())) return fail(state, 'name_required');
  if (input.members.some((m) => !rubric.roles.some((r) => r.id === m.roleId && r.kind !== 'firm'))) return fail(state, 'rubric_role_not_found');
  if (submittedTeams(state, assignmentId).some((s) => s.bidderNameEn.trim().toLowerCase() === `${bidderName} (external)`.toLowerCase())) return fail(state, 'duplicate_submission');

  const orgId = assignment.buyerOrgId;
  const evaluation = getEvaluationState(state);
  const n = evaluation.submissions.filter((s) => s.assignmentId === assignmentId).length + 1;
  const submissionId = `sub-ext-${assignmentId}-${n}`;
  const drafts: CvDraft[] = input.members.map((m, i) => ({
    ...m.profile,
    fullName: m.profile.fullName.trim(),
    id: `cv-ext-${assignmentId}-${n}-${i + 1}` as CvDraft['id'],
    orgId,
    sourceFile: m.sourceFile,
    notInterpreted: m.notInterpreted,
    createdAt: state.currentReferenceDate,
    createdByPersonId: actor as CvDraft['createdByPersonId'],
    status: 'draft',
  }));
  const nominees: Nominee[] = drafts.map((d, i) => ({
    id: `nom-${submissionId}-${i + 1}`,
    roleId: input.members[i].roleId,
    displayName: d.fullName,
    personId: d.id as Nominee['personId'],
    // Lets the engine read the CV-derived record. The register, evidence dossier and report label it as a CV, not a Work Passport.
    hasWorkPassport: true,
    status: 'nominated',
    evidenceScopeNote: EXTERNAL_NOTE,
    submittedDocs: [{ id: `doc-${d.id}`, title: `CV — ${d.fullName}`, docType: 'cv', fileName: d.sourceFile, verificationStatus: 'self_declared' }],
  }));
  const bidder = getBidderState(state);
  const withDrafts: DemoState = { ...state, bidder: { ...bidder, drafts: [...bidder.drafts, ...drafts] } };
  const view = firmView(withDrafts, orgId);
  const items = nominees.flatMap((nom) =>
    captureInstitutionalSnapshot(view, assignmentId, nom.personId!, rubric.id, nom.roleId).items.map((item) => ({ ...item, key: `${nom.id}:${item.evidenceType}:${item.refId}` }))
  );
  const late = input.receivedOn > assignment.submissionsDeadline;
  if (late && !assignment.rules.lateSubmissionsAllowed) return fail(state, 'late_submission_not_allowed');
  // Closing early ends the period too: only what had arrived by then may still be recorded.
  const closedOn = submissionsClosedOn(assignment);
  if (closedOn && input.receivedOn > closedOn) return fail(state, 'received_after_closure');
  const submission: BidSubmission = {
    id: submissionId,
    assignmentId,
    bidderOrgId: `external-${assignmentId}-${n}`,
    // The origin travels with the name, so every matrix, report and export shows it.
    bidderNameEn: `${bidderName} (external)`,
    bidderNameFr: `${bidderName} (externe)`,
    submissionRef: input.reference.trim() || `${assignment.reference}-EXT-${n}`,
    versionNumber: 1,
    status: 'eligible',
    receivedAt: input.receivedOn,
    deadlineStatus: late ? 'late' : 'on_time',
    submittedByPersonId: actor,
    nominees,
    firmEvidence: [],
    proposal: { methodologySummary: '', workPlanSummary: '', deliverablesSummary: '', documents: [] },
    completenessChecks: [],
    eligibilityStatus: 'pending',
    eligibilityReasonsEn: ['Received outside coVouched and entered by a procurement officer.'],
    eligibilityReasonsFr: ['Reçue hors de coVouched et saisie par un agent des marchés.'],
    financial: { sealed: assignment.financialGate.restricted },
    snapshot: { capturedAt: state.currentReferenceDate, rubricVersionId: rubric.id, items },
    isAuthorisedSnapshot: false,
    channel: 'external',
    recordedAt: state.currentReferenceDate,
    clarificationIds: [],
  };
  const next = putSubmissions(withDrafts, [...evaluation.submissions, submission]);
  return { nextState: putTeamAssignment(next, assignment, actor, 'external_submission_added', `${bidderName} (${submission.submissionRef})`), data: { submissionId } };
}

/** An external bidder has no account: the officer records what was received, and says so. */
export function recordExternalResponse(state: DemoState, actor: PersonaId, clarificationId: string, text: string): BuyerResult {
  const evaluation = getEvaluationState(state);
  const assignment = evaluation.assignments.find((a) => a.clarifications.some((c) => c.id === clarificationId));
  const clarification = assignment?.clarifications.find((c) => c.id === clarificationId);
  if (!assignment || !clarification) return fail(state, 'clarification_not_found');
  if (!isMember(state, actor, assignment.buyerOrgId) || !getAssignmentRole(state, actor, assignment) || !hasInstitutionalPermissionRaw(state, actor, assignment.buyerOrgId, 'clarification.request')) {
    return fail(state, 'institutional_permission_required');
  }
  const conflicted = conflictBlock(state, actor, assignment.id);
  if (conflicted) return fail(state, conflicted);
  const blocked = assignmentMutationBlock(state, assignment);
  if (blocked) return fail(state, blocked);
  if (evaluation.submissions.find((s) => s.id === clarification.submissionId)?.channel !== 'external') return fail(state, 'clarification_respondent_not_authorized');
  if (clarification.status !== 'requested') return fail(state, 'clarification_not_open');
  if (!text.trim()) return fail(state, 'clarification_response_required');
  const next: AssignmentRecord = {
    ...assignment,
    clarifications: assignment.clarifications.map((c) =>
      c.id === clarificationId
        ? { ...c, status: 'responded', responseText: text.trim(), respondedByPersonId: actor, respondedAt: state.currentReferenceDate, recordedByOfficer: true }
        : c
    ),
  };
  return { nextState: putTeamAssignment(state, next, actor, 'external_response_recorded', clarification.submissionId) };
}

// ---------- Registers ----------

export type RecordKind = 'cv' | 'passport' | 'named';
export type EvidenceStanding = 'verified' | 'declared' | 'none' | 'closed';

export interface SubmittedRecord {
  key: string;
  assignment: AssignmentRecord;
  submission?: BidSubmission;
  bidderName: string;
  roleId: string;
  roleTitle: string;
  kind: RecordKind;
  standing: EvidenceStanding;
  verified: number;
  items: number;
  /** Submitted evidence that may still be shown. */
  permitted: EvidenceSnapshotItem[];
  row: TeamMatrixRow;
}

/** Every person proposed to this buyer, read through the matrix so its access rules apply unchanged. */
export function submittedRecords(state: DemoState, actor: PersonaId, orgId: string): SubmittedRecord[] {
  const view = firmView(state, orgId);
  const external = new Set(getBidderState(state).drafts.filter((d) => d.orgId === orgId).map((d) => d.id as string));
  return buyerAssignments(state, actor, orgId).flatMap((assignment) => {
    const teams = submittedTeams(state, assignment.id);
    return (teams.length ? teams : [undefined]).flatMap((submission) => {
      const matrix = getTeamMatrix(view, actor, assignment.id, submission?.id);
      if (!matrix.authorized) return [];
      return matrix.roles.flatMap(({ role, rows }) =>
        rows.map((row): SubmittedRecord => {
          const { member } = row;
          const kind: RecordKind = member.personId && external.has(member.personId) ? 'cv' : member.hasPassport ? 'passport' : 'named';
          const closed = row.access !== 'submitted' && !['public', 'allowed', 'granted'].includes(row.access);
          // The snapshot is what was sent; consent withdrawn since then still applies to what is shown.
          const nominee = submission?.nominees.find((n) => `${submission.id}:${n.id}` === member.key);
          const own = submission?.snapshot.items.filter((i) => i.key.startsWith(`${member.subjectId}:`) || (!i.key.includes(':') && i.ownerPersonId === member.personId)) ?? [];
          // As it may be relied on today: a confirmation or certificate that has since lapsed no longer counts.
          const permitted = closed || !nominee
            ? []
            : submittedItemsAsNow(view, assignment.id, nominee, own).filter(
                (i) => !row.withheldRefs.includes(i.refId) && dependencyReadable(view, assignment.id, dependency(i, member.personId!, role.id, false))
              );
          const count = submission ? permitted.length : row.evidenceCount;
          const verified = submission ? permitted.filter((i) => i.verificationSource === 'independently_confirmed').length : row.confirmedCount;
          return {
            key: `${assignment.id}:${member.key}`,
            assignment,
            submission,
            bidderName: member.bidderName ?? '',
            roleId: role.id,
            roleTitle: role.titleEn,
            kind,
            standing: member.hasPassport && closed ? 'closed' : verified ? 'verified' : count ? 'declared' : 'none',
            verified,
            items: count,
            permitted,
            row,
          };
        })
      );
    });
  });
}

export interface BuyerEnquiry {
  id: string;
  type: 'clarification' | 'evidence' | 'access';
  assignment: AssignmentRecord;
  submission?: BidSubmission;
  about: string;
  question: string;
  response?: string;
  askedAt: string;
  status: 'awaiting' | 'responded' | 'closed' | 'declined';
  clarification?: Clarification;
}

export function buyerEnquiries(state: DemoState, actor: PersonaId, orgId: string): BuyerEnquiry[] {
  const evaluation = getEvaluationState(state);
  return buyerAssignments(state, actor, orgId).flatMap((assignment) => {
    const submission = (id?: string) => evaluation.submissions.find((s) => s.id === id && s.assignmentId === assignment.id);
    const nominee = (s: BidSubmission | undefined, id?: string) => s?.nominees.find((n) => n.id === id)?.displayName;
    const clarifications: BuyerEnquiry[] = assignment.clarifications.map((c) => {
      const s = submission(c.submissionId);
      return {
        id: c.id, type: 'clarification', assignment, submission: s,
        about: nominee(s, c.nominationId) ?? s?.bidderNameEn ?? '',
        question: c.question, response: c.responseText, askedAt: c.requestedAt,
        status: c.status === 'requested' ? 'awaiting' : c.status === 'rejected' ? 'declined' : c.status,
        clarification: c,
      };
    });
    const evidence: BuyerEnquiry[] = evaluation.evidenceRequests
      .filter((r) => r.assignmentId === assignment.id && getAssignmentRole(state, r.requestedByPersonId, assignment))
      .map((r) => ({
        id: r.id, type: 'evidence', assignment, submission: submission(r.submissionId),
        about: state.people[r.targetPersonId]?.fullName ?? r.targetPersonId,
        question: `${r.criterionLabel}: ${r.question}`, response: r.responseText, askedAt: r.createdAt,
        status: r.status === 'pending' ? 'awaiting' : r.status === 'declined' ? 'declined' : 'responded',
      }));
    // Requests to read a passport by name. Private invitations are left out: they would tie an address to a person.
    const access: BuyerEnquiry[] = evaluation.candidateShares
      .filter((s) => s.assignmentId === assignment.id && !s.holderSelects)
      .map((s) => ({
        id: s.id, type: 'access', assignment,
        about: state.people[s.personId]?.fullName ?? '',
        question: s.purposeEn, askedAt: s.requestedAt,
        status: s.status === 'requested' ? 'awaiting' : s.status === 'granted' ? 'responded' : 'declined',
      }));
    return [...clarifications, ...evidence, ...access];
  });
}

export interface SubmissionSummary {
  submission?: BidSubmission;
  name: string;
  proposed: number;
  vacant: number;
  evaluated: number;
  compliant: number;
  gaps: number;
  confirmed: number;
  /** Sum of weighted role scores, only when every proposed member has one. */
  points: number | null;
}

/** One line per competing submission, in the order received. Nothing is ranked. */
export function compareSubmissions(state: DemoState, actor: PersonaId, assignmentId: string): SubmissionSummary[] {
  const assignment = findAssignment(state, assignmentId);
  if (!assignment || isRecused(assignment, actor)) return [];
  const view = firmView(state, assignment.buyerOrgId);
  const teams = submittedTeams(state, assignmentId);
  return (teams.length ? teams : [undefined]).flatMap((submission) => {
    const matrix = getTeamMatrix(view, actor, assignmentId, submission?.id);
    if (!matrix.authorized) return [];
    const rows = matrix.roles.flatMap((r) => r.rows);
    const scored = rows.filter((r) => r.weightedScore !== null);
    return [{
      submission,
      name: submission?.bidderNameEn ?? '',
      proposed: rows.length,
      vacant: matrix.roles.filter((r) => !r.rows.length).length,
      evaluated: rows.filter((r) => r.evaluation).length,
      compliant: rows.filter((r) => r.mandatory.status === 'met').length,
      gaps: rows.filter((r) => r.mandatory.status === 'not_met' || r.mandatory.status === 'review').length,
      confirmed: rows.reduce((n, r) => n + r.confirmedCount, 0),
      points: rows.length && scored.length === rows.length ? Math.round(scored.reduce((n, r) => n + r.weightedScore!, 0) * 100) / 100 : null,
    }];
  });
}

export function buyerSummary(state: DemoState, actor: PersonaId, orgId: string) {
  const assignments = buyerAssignments(state, actor, orgId);
  const records = submittedRecords(state, actor, orgId);
  const enquiries = buyerEnquiries(state, actor, orgId);
  const done = (a: AssignmentRecord) => a.status === 'completed' || Boolean(a.teamReports?.length);
  const pending = records.filter((r) => r.row.member.hasPassport && !done(r.assignment) && (!r.row.evaluation || r.row.stale || r.row.changes.length));
  return {
    assignments,
    active: assignments.filter((a) => !done(a)),
    completed: assignments.filter(done),
    submissions: assignments.reduce((n, a) => n + submittedTeams(state, a.id).length, 0),
    pending,
    records,
    awaiting: enquiries.filter((e) => e.status === 'awaiting'),
    responded: enquiries.filter((e) => e.type === 'clarification' && e.status === 'responded'),
    deadlines: assignments
      .filter((a) => !done(a) && a.submissionsDeadline >= state.currentReferenceDate)
      .sort((a, b) => a.submissionsDeadline.localeCompare(b.submissionsDeadline)),
  };
}
