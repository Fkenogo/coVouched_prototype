import { isBidderFirm, isRecruitmentAgency, isEmployer, membershipEnded } from './permissions';
import { calculateMaxPossibleMonths } from './evidence';
import { canRead, passportAccess } from './teamEvaluation';
import { authorisedCredentials, type AuthorisedCredential } from './qualificationEvidence';
import { isListedPublicly } from './passportPublic';
import { isIndependent, confirmedFieldsOf, currentConfirmations, datesConfirmedOn, independentConfirmations, roleLabel, rolesOf, sourceOf, versionForViewer } from './contribution';
import { submissionBlock } from './bidder';
import type { ContributionRole, DemoState, InstitutionWorkspaceType, PersonaId, WorkRecord, WorkRecordVersion } from './types';
import { getActiveVersion, hasImpreciseDates, resolveEffectiveEvidence } from './evidence';
import { BROAD_WORD, degreeLevel, formatYears } from './teamTor';
import { getInstitutionMemberships } from './institutional';
import { hasOperatorPermission, isOperatorPersona } from './operatorExtended';
import { hasPartnerRelationship, isPartnerOperationalAccessBlocked } from './organisationIdentity';
import type {
  EvidenceDependency,
  AssignmentRecord,
  AssignmentShortlistEntry,
  AssignmentStatus,
  BidExercise,
  BidExerciseNominee,
  BidSubmission,
  CandidateShare,
  Clarification,
  CriterionAssessment,
  CriterionScoringRule,
  EvaluationEvidenceRequest,
  EvaluationReport,
  EvaluationState,
  EvidenceAssessmentStatus,
  EvidenceChange,
  EvidenceConfidence,
  EvidenceDocument,
  EvidenceMatchSuggestion,
  EvidenceReference,
  EvidenceSnapshot,
  EvidenceSnapshotItem,
  FinalDecision,
  Nominee,
  QualifyingMonthsResult,
  Reassessment,
  ReportComplianceRow,
  ReportMatrixRow,
  ReportPanelDecision,
  ReviewerRole,
  RubricAmendment,
  RubricCriterion,
  RubricRole,
  RubricVersion,
  SubmissionCalculation,
  RoleCalculation,
} from './evaluationTypes';

export interface EvaluationResult {
  nextState: DemoState;
  error?: string;
  data?: unknown;
}

export function getAssignmentWorkspaceType(
  state: DemoState,
  assignment: AssignmentRecord
): InstitutionWorkspaceType {
  if (assignment.workspaceType) return assignment.workspaceType;
  const org = state.organisations.find((o) => o.id === assignment.buyerOrgId);
  if (org?.workspaceType) return org.workspaceType;
  if (hasPartnerRelationship(org)) return 'recruitment';
  if (org?.id === 'org-glpa') return 'procurement';
  return 'organisation';
}

export function hasInstitutionalPermissionRaw(
  state: DemoState,
  actor: PersonaId,
  orgId: string,
  permission: string
): boolean {
  if (actor === 'visitor' || isOperatorPersona(actor) || !isAccountActive(state, actor)) {
    return false;
  }
  const org = state.organisations.find((o) => o.id === orgId);
  if (!org || org.claimStatus !== 'approved') {
    return false;
  }
  return (state.institutional?.memberships ?? []).some((m) => {
    if (m.personId !== actor || m.orgId !== orgId || m.authorityStatus !== 'active') {
      return false;
    }
    if (m.workspaceType === 'recruitment' && isPartnerOperationalAccessBlocked(state, orgId)) {
      return false;
    }
    return (m.permissions as string[]).includes(permission);
  });
}

/** An assignment role says where someone may act; the membership permission says whether they may. */
const lacks = (state: DemoState, actor: PersonaId, assignment: AssignmentRecord, ...permissions: string[]) =>
  !permissions.some((p) => hasInstitutionalPermissionRaw(state, actor, assignment.buyerOrgId, p));
/** Every listed permission is required (for combined actions that touch more than one function). */
const lacksAll = (state: DemoState, actor: PersonaId, assignment: AssignmentRecord, ...permissions: string[]) =>
  !permissions.every((p) => hasInstitutionalPermissionRaw(state, actor, assignment.buyerOrgId, p));
const refused = (state: DemoState) => ({ nextState: state, error: 'institutional_permission_required' });

export function getEvaluationState(state: DemoState): EvaluationState {
  return (
    state.evaluation ?? {
      assignments: [],
      submissions: [],
      assessments: [],
      reports: [],
      reassessments: [],
      evidenceRequests: [],
      candidateShares: [],
      bidExercises: [],
      commercialProposals: [],
      operatorFlags: [],
      sampleTorDocuments: [],
    }
  );
}

function withEvaluation(state: DemoState, evaluation: EvaluationState): DemoState {
  return { ...state, evaluation };
}

function getPerson(state: DemoState, id: PersonaId) {
  return id === 'visitor' ? undefined : state.people[id];
}

/** A firm's completed or archived assignment is read-only for every command, not only its own screens. */
export const firmClosed = (state: DemoState, assignmentId: string) =>
  Boolean(state.bidder?.assignments.some((a) => a.id === assignmentId && (a.stage === 'completed' || a.stage === 'archived')));

export function assignmentMutationBlock(state: DemoState, assignment: AssignmentRecord, buyerControlled = false) {
  if (firmClosed(state, assignment.id)) return 'assignment_closed';
  if (buyerControlled && assignment.linkedBuyerAssignmentId) return 'linked_requirements_fixed';
  return null;
}

function firmExerciseClosed(state: DemoState, exerciseId: string) {
  const assignment = state.bidder?.assignments.find((item) => item.exerciseId === exerciseId);
  return Boolean(assignment && firmClosed(state, assignment.id));
}

export function findAssignment(state: DemoState, assignmentId: string): AssignmentRecord | undefined {
  return getEvaluationState(state).assignments.find((a) => a.id === assignmentId);
}

export function getActiveRubric(assignment: AssignmentRecord): RubricVersion | undefined {
  return (
    assignment.rubricVersions.find((r) => r.id === assignment.activeRubricVersionId) ??
    assignment.rubricVersions[assignment.rubricVersions.length - 1]
  );
}

export function getLatestDraftRubric(assignment: AssignmentRecord): RubricVersion | undefined {
  const drafts = assignment.rubricVersions.filter((r) => r.status === 'draft');
  return drafts[drafts.length - 1];
}

export function getPanelMember(
  assignment: AssignmentRecord,
  personId: PersonaId
) {
  const entries = assignment.panel.filter((m) => m.personId === personId);
  return entries.find((m) => m.status !== 'replaced') ?? entries[0];
}

/**
 * A declared conflict or a recusal stays with the person for this evaluation. Replacing their seat,
 * or owning the evaluation, does not restore the right to change it or export it.
 */
export function conflictBlock(state: DemoState, actor: PersonaId, assignmentId: string): 'reviewer_conflict' | 'reviewer_recused' | null {
  const assignment = getEvaluationState(state).assignments.find((a) => a.id === assignmentId);
  const seats = assignment?.panel.filter((m) => m.personId === actor) ?? [];
  if (seats.some((m) => m.conflictDeclaration?.hasConflict)) return 'reviewer_conflict';
  return seats.some((m) => m.status === 'recused' || m.recusedAt) ? 'reviewer_recused' : null;
}

export function getAssignedPanelMember(
  assignment: AssignmentRecord,
  personId: PersonaId,
  roles?: ReviewerRole[]
) {
  const member = getPanelMember(assignment, personId);
  if (!member || member.status !== 'assigned') return undefined;
  if (roles && !roles.includes(member.panelRole)) return undefined;
  if (member.conflictDeclaration?.hasConflict) return undefined;
  return member;
}

export function isAccountActive(state: DemoState, personId: PersonaId): boolean {
  if (personId === 'visitor' || isOperatorPersona(personId)) return false;
  const suspended = state.operatorOps?.suspended ?? ['peter'];
  return !suspended.includes(personId) && Boolean(state.people[personId]);
}

/** Any one of these lets an agency staff member take part in the agency's assignments; each action still checks its own. */
const AGENCY_EVALUATION_PERMISSIONS = [
  'assessment.record', 'shortlist.manage', 'reports.view', 'tor.manage', 'rubric.edit', 'rubric.approve', 'panel.manage',
  'clarification.request', 'clarification.manage', 'reassess.manage', 'report.create', 'report.approve', 'report.export', 'decision.record',
] as const;

/** Agencies and employers delegate assignment work to staff by permission. */
const staffRun = (state: DemoState, orgId: string) => isRecruitmentAgency(state, orgId) || isEmployer(state, orgId);

/**
 * Agency staff acting on a delegated permission without managing assignments. Every caller then checks that permission.
 * A panel seat takes precedence in getAssignmentRole, so evaluators, approvers and recused members gain nothing here.
 */
export const actsByDelegation = (state: DemoState, actor: PersonaId, assignment: AssignmentRecord, role: ReturnType<typeof getAssignmentRole>) =>
  role === 'participant' && staffRun(state, assignment.buyerOrgId) &&
  (state.institutional?.memberships ?? []).some((m) => m.personId === actor && m.orgId === assignment.buyerOrgId && m.authorityStatus === 'active');

/**
 * Agency staff read candidate material only with an assessing, shortlisting, reading or assignment permission.
 * A panel seat or a delegated editing permission does not by itself open it.
 */
export const lacksCandidateReading = (state: DemoState, actor: PersonaId, assignment: AssignmentRecord) =>
  staffRun(state, assignment.buyerOrgId) &&
  // Employer panel members kept this reading before employer workspaces; agencies never had it.
  !(isEmployer(state, assignment.buyerOrgId) && Boolean(getAssignedPanelMember(assignment, actor)) && !conflictBlock(state, actor, assignment.id)
    && !(state.institutional?.memberships ?? []).some((m) => m.personId === actor && m.orgId === assignment.buyerOrgId && m.authorityStatus !== 'active')) &&
  (state.institutional?.memberships ?? []).some((m) => m.personId === actor && m.orgId === assignment.buyerOrgId) &&
  !(['assessment.record', 'shortlist.manage', 'reports.view', 'assignments.manage'] as const).some((p) => hasInstitutionalPermissionRaw(state, actor, assignment.buyerOrgId, p));

export function getAssignmentRole(
  state: DemoState,
  viewerId: PersonaId,
  assignment: AssignmentRecord
): 'owner' | 'chair' | 'evaluator' | 'approver' | 'participant' | null {
  if (!isAccountActive(state, viewerId)) return null;
  const panel = getPanelMember(assignment, viewerId);
  if (panel && panel.status !== 'replaced') {
    if (panel.status === 'recused') return null;
    if (panel.panelRole === 'chair') return 'chair';
    if (panel.panelRole === 'approver') return 'approver';
    if (panel.panelRole === 'evaluator') return 'evaluator';
  }
  if (assignment.ownerPersonId === viewerId) return 'owner';
  if (assignment.authorisedParticipantIds.includes(viewerId)) return 'participant';
  // A consulting firm's or agency's own assignments are worked on by its staff; permissions still limit what each may do.
  // In an agency only an assignment manager acts as owner; assessing, shortlisting or reading staff take part without it.
  const orgId = assignment.buyerOrgId;
  const staff = (state.institutional?.memberships ?? []).some((m) => m.personId === viewerId && m.orgId === orgId && m.authorityStatus === 'active');
  if (staff && isBidderFirm(state, orgId)) return 'owner';
  if (staff && staffRun(state, orgId)) {
    if (hasInstitutionalPermissionRaw(state, viewerId, orgId, 'assignments.manage')) return 'owner';
    if (AGENCY_EVALUATION_PERMISSIONS.some((p) => hasInstitutionalPermissionRaw(state, viewerId, orgId, p))) return 'participant';
  }
  return null;
}

export function canViewAssignment(
  state: DemoState,
  viewerId: PersonaId,
  assignment: AssignmentRecord
): boolean {
  return getAssignmentRole(state, viewerId, assignment) !== null;
}

export function canUseProcurementWorkspace(state: DemoState, viewerId: PersonaId): boolean {
  if (!isAccountActive(state, viewerId)) return false;
  return getEvaluationState(state).assignments.some((assignment) => {
    return (
      getAssignmentWorkspaceType(state, assignment) === 'procurement' &&
      getAssignmentRole(state, viewerId, assignment) !== null
    );
  });
}

export function getProcurementOrganisation(state: DemoState, viewerId: PersonaId) {
  const assignment = getEvaluationState(state).assignments.find((candidate) => {
    return (
      getAssignmentWorkspaceType(state, candidate) === 'procurement' &&
      getAssignmentRole(state, viewerId, candidate) !== null
    );
  });
  return assignment ? state.organisations.find((o) => o.id === assignment.buyerOrgId) : undefined;
}

export function listVisibleAssignments(state: DemoState, viewerId: PersonaId): AssignmentRecord[] {
  return getEvaluationState(state).assignments.filter((assignment) => {
    return (
      getAssignmentWorkspaceType(state, assignment) === 'procurement' &&
      getAssignmentRole(state, viewerId, assignment) !== null
    );
  });
}

export function validateRubric(rubric: RubricVersion): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!rubric.roles.length) errors.push('rubric_roles_required');
  if (!rubric.criteria.length) errors.push('rubric_criteria_required');
  if (!Number.isInteger(rubric.roundingDecimals) || rubric.roundingDecimals < 0 || rubric.roundingDecimals > 4) {
    errors.push('rubric_rounding_invalid');
  }
  const roleIds = new Set<string>();
  for (const role of rubric.roles) {
    if (!role.id || roleIds.has(role.id)) errors.push('rubric_role_duplicate');
    roleIds.add(role.id);
    if (!Number.isFinite(role.weightPoints) || role.weightPoints < 0) errors.push('rubric_role_weight_invalid');
    if (!Number.isFinite(role.maxScore) || role.maxScore <= 0) errors.push('rubric_role_maxscore_invalid');
  }
  if (!rubric.roles.some((r) => r.weightPoints > 0)) errors.push('rubric_total_weight_invalid');
  const criterionIds = new Set<string>();
  for (const criterion of rubric.criteria) {
    if (!criterion.id || criterionIds.has(criterion.id)) errors.push('rubric_criterion_duplicate');
    criterionIds.add(criterion.id);
    if (!roleIds.has(criterion.roleId)) errors.push('rubric_criterion_role_invalid');
    if (!criterion.titleEn.trim() || !criterion.titleFr.trim()) errors.push('rubric_criterion_title_required');
    if (!Number.isFinite(criterion.maxPoints) || criterion.maxPoints <= 0) errors.push('rubric_criterion_maxpoints_invalid');
    if (
      criterion.capPoints !== undefined &&
      (!Number.isFinite(criterion.capPoints) || criterion.capPoints < 0 || criterion.capPoints > criterion.maxPoints)
    ) {
      errors.push('rubric_criterion_cap_invalid');
    }
    if (criterion.mandatory) {
      if (criterion.scoringRule !== 'pass_fail' && criterion.scoringRule !== 'threshold_months') {
        errors.push('rubric_mandatory_rule_invalid');
      }
    } else {
      if (!Number.isFinite(criterion.weightPercent) || criterion.weightPercent <= 0 || criterion.weightPercent > 100) {
        errors.push('rubric_criterion_weight_invalid');
      }
      if (criterion.scoringRule === 'pass_fail') errors.push('rubric_scored_rule_invalid');
    }
    if (criterion.category === 'general_experience' && criterion.minimumThresholdMonths !== undefined) {
      if (!Number.isFinite(criterion.minimumThresholdMonths) || criterion.minimumThresholdMonths <= 0) {
        errors.push('rubric_threshold_invalid');
      }
    }
  }
  for (const role of rubric.roles) {
    const scored = rubric.criteria.filter((c) => c.roleId === role.id && !c.mandatory);
    if (role.weightPoints > 0) {
      if (!scored.length) errors.push('rubric_role_scored_criteria_required');
      const total = scored.reduce((sum, c) => sum + c.weightPercent, 0);
      if (Math.abs(total - 100) > 0.001) errors.push('rubric_role_weights_must_total_100');
    }
  }
  return { valid: errors.length === 0, errors };
}

function cloneRubric(rubric: RubricVersion, nextId: string, version: number, actor: PersonaId, date: string): RubricVersion {
  return {
    ...rubric,
    id: nextId,
    version,
    status: 'draft',
    createdAt: date,
    createdBy: actor,
    approvedAt: undefined,
    approvedBy: undefined,
    lockedAt: undefined,
    supersededAt: undefined,
    roles: rubric.roles.map((r) => ({ ...r })),
    criteria: rubric.criteria.map((c) => ({
      ...c,
      sourceRef: { ...c.sourceRef },
      relevanceKeywords: c.relevanceKeywords ? [...c.relevanceKeywords] : undefined,
    })),
    amendments: rubric.amendments.map((a) => ({ ...a, affectedSubmissionIds: [...a.affectedSubmissionIds] })),
  };
}

export function createRubricAmendment(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  input: { reason: string; authority: string }
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const mutationBlock = assignmentMutationBlock(state, assignment, true);
  if (mutationBlock) return { nextState: state, error: mutationBlock };
  const role = getAssignmentRole(state, actor, assignment);
  if ((role !== 'owner' && role !== 'chair') && !actsByDelegation(state, actor, assignment, role)) return { nextState: state, error: 'assignment_not_authorized' };
  if (lacks(state, actor, assignment, 'rubric.edit')) return refused(state);
  if (!input.reason.trim() || !input.authority.trim()) return { nextState: state, error: 'amendment_reason_authority_required' };
  const active = getActiveRubric(assignment);
  if (!active || active.status !== 'approved') return { nextState: state, error: 'approved_rubric_required' };
  const evaluation = getEvaluationState(state);
  const existingDraft = assignment.rubricVersions.find((r) => r.status === 'draft' && r.version > active.version);
  if (existingDraft) return { nextState: state, error: 'draft_amendment_exists' };
  const nextVersion = Math.max(...assignment.rubricVersions.map((r) => r.version)) + 1;
  const nextRubric = cloneRubric(
    active,
    `rubric-${assignmentId}-v${nextVersion}`,
    nextVersion,
    actor,
    state.currentReferenceDate
  );
  const affected = evaluation.submissions
    .filter((s) => s.assignmentId === assignmentId && s.status !== 'withdrawn' && s.status !== 'late_rejected')
    .map((s) => s.id);
  const amendment: RubricAmendment = {
    id: `amend-${assignmentId}-v${nextVersion}`,
    versionFrom: active.version,
    versionTo: nextVersion,
    reason: input.reason.trim(),
    authority: input.authority.trim(),
    affectedSubmissionIds: affected,
    requiresReassessment: affected.length > 0,
    createdAt: state.currentReferenceDate,
    createdBy: actor,
  };
  nextRubric.amendments = [...nextRubric.amendments, amendment];
  const nextAssignment: AssignmentRecord = {
    ...assignment,
    rubricVersions: [...assignment.rubricVersions, nextRubric],
    updatedAt: state.currentReferenceDate,
    statusHistory: [
      ...assignment.statusHistory,
      {
        status: assignment.status,
        at: state.currentReferenceDate,
        by: actor,
        reason: `Rubric amendment draft v${nextVersion} recorded: ${input.reason.trim()}`,
      },
    ],
  };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      assignments: evaluation.assignments.map((a) => (a.id === assignmentId ? nextAssignment : a)),
    }),
    data: { rubricId: nextRubric.id, amendment },
  };
}

export function updateRubricCriterion(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  criterionId: string,
  patch: Partial<RubricCriterion>
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const mutationBlock = assignmentMutationBlock(state, assignment, true);
  if (mutationBlock) return { nextState: state, error: mutationBlock };
  const role = getAssignmentRole(state, actor, assignment);
  if ((role !== 'owner' && role !== 'chair') && !actsByDelegation(state, actor, assignment, role)) return { nextState: state, error: 'assignment_not_authorized' };
  if (lacks(state, actor, assignment, 'rubric.edit')) return refused(state);
  const draft = getLatestDraftRubric(assignment);
  if (!draft) return { nextState: state, error: 'draft_rubric_required' };
  if (!draft.criteria.some((c) => c.id === criterionId)) return { nextState: state, error: 'criterion_not_found' };
  const evaluation = getEvaluationState(state);
  const nextAssignment: AssignmentRecord = {
    ...assignment,
    updatedAt: state.currentReferenceDate,
    rubricVersions: assignment.rubricVersions.map((r) =>
      r.id !== draft.id
        ? r
        : {
            ...r,
            criteria: r.criteria.map((c) =>
              c.id === criterionId
                ? {
                    ...c,
                    ...patch,
                    id: c.id,
                    roleId: patch.roleId ?? c.roleId,
                    sourceRef: patch.sourceRef ? { ...c.sourceRef, ...patch.sourceRef } : c.sourceRef,
                  }
                : c
            ),
          }
    ),
  };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      assignments: evaluation.assignments.map((a) => (a.id === assignmentId ? nextAssignment : a)),
    }),
  };
}

export function updateRubricRole(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  roleId: string,
  patch: Partial<RubricRole>
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const mutationBlock = assignmentMutationBlock(state, assignment, true);
  if (mutationBlock) return { nextState: state, error: mutationBlock };
  const role = getAssignmentRole(state, actor, assignment);
  if ((role !== 'owner' && role !== 'chair') && !actsByDelegation(state, actor, assignment, role)) return { nextState: state, error: 'assignment_not_authorized' };
  if (lacks(state, actor, assignment, 'rubric.edit')) return refused(state);
  const draft = getLatestDraftRubric(assignment);
  if (!draft) return { nextState: state, error: 'draft_rubric_required' };
  if (!draft.roles.some((r) => r.id === roleId)) return { nextState: state, error: 'role_not_found' };
  const evaluation = getEvaluationState(state);
  const nextAssignment: AssignmentRecord = {
    ...assignment,
    updatedAt: state.currentReferenceDate,
    rubricVersions: assignment.rubricVersions.map((r) =>
      r.id !== draft.id
        ? r
        : { ...r, roles: r.roles.map((row) => (row.id === roleId ? { ...row, ...patch, id: row.id } : row)) }
    ),
  };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      assignments: evaluation.assignments.map((a) => (a.id === assignmentId ? nextAssignment : a)),
    }),
  };
}

export function approveRubric(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const mutationBlock = assignmentMutationBlock(state, assignment, true);
  if (mutationBlock) return { nextState: state, error: mutationBlock };
  const role = getAssignmentRole(state, actor, assignment);
  if ((role !== 'owner' && role !== 'chair') && !actsByDelegation(state, actor, assignment, role)) return { nextState: state, error: 'assignment_not_authorized' };
  if (lacks(state, actor, assignment, 'rubric.approve')) return refused(state);
  const draft = getLatestDraftRubric(assignment);
  if (!draft) return { nextState: state, error: 'draft_rubric_required' };
  if (draft.version > 1 && !draft.amendments.some((a) => a.versionTo === draft.version)) {
    return { nextState: state, error: 'amendment_reason_authority_required' };
  }
  const validation = validateRubric(draft);
  if (!validation.valid) return { nextState: state, error: validation.errors[0] ?? 'rubric_invalid' };

  const evaluation = getEvaluationState(state);
  const previous = assignment.rubricVersions.find((r) => r.status === 'approved');
  const affectedSubmissions = evaluation.submissions
    .filter(
      (s) =>
        s.assignmentId === assignmentId &&
        s.status !== 'withdrawn' &&
        s.status !== 'late_rejected' &&
        (evaluation.assessments.some((a) => a.submissionId === s.id && a.rubricVersionId === previous?.id) ||
          s.snapshot.rubricVersionId === previous?.id)
    )
    .map((s) => s.id);

  const approvedRubric: RubricVersion = {
    ...draft,
    status: 'approved',
    approvedAt: state.currentReferenceDate,
    approvedBy: actor,
    lockedAt: state.currentReferenceDate,
    amendments: draft.amendments.map((a) =>
      a.versionTo === draft.version
        ? { ...a, affectedSubmissionIds: Array.from(new Set([...a.affectedSubmissionIds, ...affectedSubmissions])) }
        : a
    ),
  };
  const nextVersions = assignment.rubricVersions.map((r) => {
    if (r.id === approvedRubric.id) return approvedRubric;
    if (r.status === 'approved') return { ...r, status: 'superseded' as const, supersededAt: state.currentReferenceDate };
    return r;
  });
  const reassessments: Reassessment[] = [...evaluation.reassessments];
  if (previous) {
    for (const submissionId of affectedSubmissions) {
      if (
        reassessments.some(
          (r) => r.submissionId === submissionId && r.status === 'available' && r.reason.includes(`Rubric v${draft.version}`)
        )
      ) {
        continue;
      }
      reassessments.push({
        id: `reassess-${submissionId}-rubric-v${draft.version}`,
        assignmentId,
        submissionId,
        reason: `Rubric v${draft.version} amendment requires reassessment.`,
        detectedAt: state.currentReferenceDate,
        requestedByPersonId: actor,
        status: 'available',
        originalSnapshotPreserved: true,
        changedEvidence: [
          {
            key: `rubric:${previous.id}->${approvedRubric.id}`,
            label: `Approved rubric v${previous.version} -> v${approvedRubric.version}`,
            oldSummary: `Rubric v${previous.version} criteria and weights`,
            newSummary: `Rubric v${approvedRubric.version} criteria and weights`,
          },
        ],
      });
    }
  }
  const nextAssignment: AssignmentRecord = {
    ...assignment,
    activeRubricVersionId: approvedRubric.id,
    updatedAt: state.currentReferenceDate,
    rubricVersions: nextVersions,
    statusHistory: [
      ...assignment.statusHistory,
      {
        status: assignment.status,
        at: state.currentReferenceDate,
        by: actor,
        reason: `Approved and locked rubric v${approvedRubric.version}`,
      },
    ],
  };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      assignments: evaluation.assignments.map((a) => (a.id === assignmentId ? nextAssignment : a)),
      reassessments,
    }),
    data: { rubricId: approvedRubric.id, reassessmentIds: reassessments.filter((r) => affectedSubmissions.includes(r.submissionId)).map((r) => r.id) },
  };
}

export function createAssignmentDraft(
  state: DemoState,
  actor: PersonaId,
  input: {
    reference: string;
    titleEn: string;
    titleFr?: string;
    buyerOrgId: string;
    procurementType: AssignmentRecord['procurementType'];
    evaluationMethod: AssignmentRecord['evaluationMethod'];
    submissionsDeadline: string;
    clarificationDeadline?: string;
    torTitle?: string;
    torText?: string;
    submissionInstructions?: string;
  }
): EvaluationResult {
  if (!isAccountActive(state, actor)) return { nextState: state, error: 'assignment_not_authorized' };
  if (!hasInstitutionalPermissionRaw(state, actor, input.buyerOrgId, 'assignments.manage')) return refused(state);
  if (
    (Object.prototype.hasOwnProperty.call(input, 'torTitle') || Object.prototype.hasOwnProperty.call(input, 'torText')) &&
    !hasInstitutionalPermissionRaw(state, actor, input.buyerOrgId, 'tor.manage')
  ) {
    return refused(state);
  }
  const buyerOrg = state.organisations.find((o) => o.id === input.buyerOrgId);
  if (!buyerOrg || hasPartnerRelationship(buyerOrg)) return { nextState: state, error: 'buyer_org_not_found' };
  if (!input.reference.trim() || !input.titleEn.trim()) return { nextState: state, error: 'assignment_fields_required' };
  const evaluation = getEvaluationState(state);
  const id = `asg-${input.reference.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  if (evaluation.assignments.some((a) => a.id === id || a.reference === input.reference.trim())) {
    return { nextState: state, error: 'assignment_reference_exists' };
  }
  const rubricId = `rubric-${id}-v1`;
  const rubric: RubricVersion = {
    id: rubricId,
    assignmentId: id,
    version: 1,
    status: 'draft',
    createdAt: state.currentReferenceDate,
    createdBy: actor,
    roundingDecimals: 2,
    roles: [],
    criteria: [],
    amendments: [],
  };
  const assignment: AssignmentRecord = {
    id,
    reference: input.reference.trim(),
    titleEn: input.titleEn.trim(),
    titleFr: input.titleFr?.trim() || input.titleEn.trim(),
    buyerOrgId: input.buyerOrgId,
    workspaceType:
      buyerOrg.workspaceType ?? (buyerOrg.id === 'org-glpa' ? 'procurement' : 'organisation'),
    procurementType: input.procurementType,
    evaluationMethod: input.evaluationMethod,
    ownerPersonId: actor,
    authorisedParticipantIds: [actor],
    createdAt: state.currentReferenceDate,
    updatedAt: state.currentReferenceDate,
    submissionsDeadline: input.submissionsDeadline,
    clarificationDeadline: input.clarificationDeadline ?? input.submissionsDeadline,
    torTitle: input.torTitle ?? `TOR — ${input.titleEn.trim()}`,
    torText: input.torText ?? '',
    torSourceDoc: 'Draft entry (synthetic)',
    submissionInstructions: input.submissionInstructions ?? '',
    stageDescriptionEn: 'Draft assignment — TOR and rubric require review before publication.',
    stageDescriptionFr: 'Mission brouillon — le TDR et la grille doivent être revus avant publication.',
    status: 'draft',
    rubricVersions: [rubric],
    activeRubricVersionId: undefined,
    panel: [],
    clarifications: [],
    financialGate: {
      restricted: input.evaluationMethod === 'staged_technical_financial',
      openingStage: input.evaluationMethod === 'staged_technical_financial' ? 'restricted' : 'not_applicable',
      conditionsEn: 'Financial envelopes stay sealed until the technical stage is approved.',
      conditionsFr: 'Les enveloppes financières restent scellées jusqu’à l’approbation de l’étape technique.',
    },
    rules: {
      lateSubmissionsAllowed: false,
      clarificationsAllowed: true,
      nomineeReplacementBeforeDeadlineOnly: true,
      postDeadlineDocumentReplacement: false,
    },
    decisions: [],
    statusHistory: [{ status: 'draft', at: state.currentReferenceDate, by: actor }],
  };
  return {
    nextState: withEvaluation(state, { ...evaluation, assignments: [...evaluation.assignments, assignment] }),
    data: { assignmentId: id },
  };
}

export function updateAssignmentDraft(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  patch: Partial<
    Pick<
      AssignmentRecord,
      | 'reference'
      | 'titleEn'
      | 'titleFr'
      | 'procurementType'
      | 'evaluationMethod'
      | 'submissionsDeadline'
      | 'clarificationDeadline'
      | 'torTitle'
      | 'torText'
      | 'submissionInstructions'
      | 'authorisedParticipantIds'
      | 'stageDescriptionEn'
      | 'stageDescriptionFr'
    >
  >
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  // A system-generated reference is permanent, and no reference may repeat.
  const current = findAssignment(state, assignmentId);
  if (
    patch.reference !== undefined &&
    current &&
    patch.reference !== current.reference &&
    (current.teamAudit || getEvaluationState(state).assignments.some((a) => a.reference === patch.reference))
  ) {
    return { nextState: state, error: 'reference_not_editable' };
  }
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const mutationBlock = assignmentMutationBlock(state, assignment, true);
  if (mutationBlock) return { nextState: state, error: mutationBlock };
  if (assignment.status !== 'draft') return { nextState: state, error: 'assignment_locked' };
  const role = getAssignmentRole(state, actor, assignment);
  if (role !== 'owner' && role !== 'chair') return { nextState: state, error: 'assignment_not_authorized' };
  if (lacks(state, actor, assignment, 'assignments.manage')) return refused(state);
  if (
    (Object.prototype.hasOwnProperty.call(patch, 'torTitle') || Object.prototype.hasOwnProperty.call(patch, 'torText')) &&
    lacks(state, actor, assignment, 'tor.manage')
  ) {
    return refused(state);
  }
  const evaluation = getEvaluationState(state);
  const nextAssignment: AssignmentRecord = {
    ...assignment,
    ...patch,
    id: assignment.id,
    updatedAt: state.currentReferenceDate,
  };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      assignments: evaluation.assignments.map((a) => (a.id === assignmentId ? nextAssignment : a)),
    }),
  };
}

export function transitionAssignment(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  toStatus: AssignmentStatus,
  reason = ''
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const mutationBlock = assignmentMutationBlock(state, assignment, true);
  if (mutationBlock) return { nextState: state, error: mutationBlock };
  const role = getAssignmentRole(state, actor, assignment);
  if (!role) return { nextState: state, error: 'assignment_not_authorized' };
  if (lacks(state, actor, assignment, 'assignments.manage')) return refused(state);
  if (assignment.status === toStatus) return { nextState: state, error: 'unchanged' };
  const allowed: Record<AssignmentStatus, AssignmentStatus[]> = {
    draft: ['approved'],
    approved: ['receiving_submissions'],
    receiving_submissions: ['evaluation'],
    evaluation: ['approval'],
    approval: ['completed'],
    completed: [],
  };
  if (!allowed[assignment.status].includes(toStatus)) return { nextState: state, error: 'invalid_transition' };

  const evaluation = getEvaluationState(state);
  const activeRubric = getActiveRubric(assignment);
  const assignmentSubs = evaluation.submissions.filter(
    (s) => s.assignmentId === assignmentId && s.status !== 'late_rejected' && s.status !== 'withdrawn'
  );

  if (toStatus === 'approved') {
    if (role !== 'owner' && role !== 'chair') return { nextState: state, error: 'assignment_not_authorized' };
    if (!activeRubric || activeRubric.status !== 'approved') return { nextState: state, error: 'approved_rubric_required' };
  }
  if (toStatus === 'receiving_submissions') {
    if (role !== 'owner' && role !== 'chair') return { nextState: state, error: 'assignment_not_authorized' };
    if (!activeRubric || activeRubric.status !== 'approved') return { nextState: state, error: 'approved_rubric_required' };
  }
  if (toStatus === 'evaluation') {
    if (role !== 'owner' && role !== 'chair') return { nextState: state, error: 'assignment_not_authorized' };
    if (!assignmentSubs.some((s) => s.status === 'submitted' || s.status === 'eligible' || s.status === 'ineligible')) {
      return { nextState: state, error: 'no_submissions' };
    }
    if (!activeRubric || activeRubric.status !== 'approved') return { nextState: state, error: 'approved_rubric_required' };
  }
  if (toStatus === 'approval') {
    if (role !== 'chair' && role !== 'owner') return { nextState: state, error: 'chair_required' };
    if (!evaluation.assessments.some((a) => a.assignmentId === assignmentId && a.reviewerId === 'consensus')) {
      return { nextState: state, error: 'consensus_required' };
    }
    if (assignment.clarifications.some((c) => c.status === 'requested')) {
      return { nextState: state, error: 'open_clarification' };
    }
  }
  if (toStatus === 'completed') {
    if (role !== 'approver' && role !== 'owner') return { nextState: state, error: 'approver_required' };
    if (!assignment.decisions.length) return { nextState: state, error: 'final_decision_required' };
    const approvedReport = evaluation.reports.some(
      (r) => r.assignmentId === assignmentId && r.status === 'approved'
    );
    if (!approvedReport) return { nextState: state, error: 'approved_report_required' };
  }

  const nextAssignment: AssignmentRecord = {
    ...assignment,
    status: toStatus,
    updatedAt: state.currentReferenceDate,
    statusHistory: [
      ...assignment.statusHistory,
      { status: toStatus, at: state.currentReferenceDate, by: actor, reason: reason.trim() || undefined },
    ],
  };
  let nextSubmissions = evaluation.submissions;
  if (toStatus === 'completed') {
    nextSubmissions = evaluation.submissions.map((s) =>
      s.assignmentId === assignmentId
        ? { ...s, snapshot: { ...s.snapshot, closedAt: s.snapshot.closedAt ?? state.currentReferenceDate } }
        : s
    );
  }
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      assignments: evaluation.assignments.map((a) => (a.id === assignmentId ? nextAssignment : a)),
      submissions: nextSubmissions,
    }),
  };
}

/** A reviewer must be an active member of the evaluating institution with no conflict or recusal here. */
function canTakeSeat(state: DemoState, assignment: AssignmentRecord, personId: PersonaId): boolean {
  return (
    isAccountActive(state, personId) &&
    getInstitutionMemberships(state, personId).some((m) => m.orgId === assignment.buyerOrgId && m.authorityStatus === 'active') &&
    !conflictBlock(state, personId, assignment.id)
  );
}

export function assignPanelMember(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  personId: PersonaId,
  panelRole: ReviewerRole
): EvaluationResult {
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const mutationBlock = assignmentMutationBlock(state, assignment, true);
  if (mutationBlock) return { nextState: state, error: mutationBlock };
  const role = getAssignmentRole(state, actor, assignment);
  if ((role !== 'owner' && role !== 'chair') && !actsByDelegation(state, actor, assignment, role)) return { nextState: state, error: 'assignment_not_authorized' };
  if (lacks(state, actor, assignment, 'panel.manage')) return refused(state);
  if (actor === personId && actsByDelegation(state, actor, assignment, role)) return { nextState: state, error: 'self_assignment_not_permitted' };
  const blocked = conflictBlock(state, actor, assignmentId);
  if (blocked) return { nextState: state, error: blocked };
  if (!canTakeSeat(state, assignment, personId)) return { nextState: state, error: 'reviewer_not_available' };
  const evaluation = getEvaluationState(state);
  const exists = assignment.panel.some((m) => m.personId === personId && m.status !== 'replaced');
  if (exists) return { nextState: state, error: 'reviewer_already_assigned' };
  const nextAssignment: AssignmentRecord = {
    ...assignment,
    updatedAt: state.currentReferenceDate,
    panel: [
      ...assignment.panel,
      {
        id: `panel-${assignmentId}-${personId}-${assignment.panel.length + 1}`,
        assignmentId,
        personId,
        panelRole,
        status: 'assigned',
        assignedAt: state.currentReferenceDate,
      },
    ],
  };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      assignments: evaluation.assignments.map((a) => (a.id === assignmentId ? nextAssignment : a)),
    }),
  };
}

export function declareConflict(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  hasConflict: boolean,
  note: string
): EvaluationResult {
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const mutationBlock = assignmentMutationBlock(state, assignment, true);
  if (mutationBlock) return { nextState: state, error: mutationBlock };
  const member = assignment.panel.find((m) => m.personId === actor && m.status !== 'replaced');
  if (!member) return { nextState: state, error: 'reviewer_not_assigned' };
  if (member.status === 'recused') return { nextState: state, error: 'reviewer_recused' };
  if (!hasConflict && conflictBlock(state, actor, assignmentId)) return { nextState: state, error: 'conflict_already_declared' };
  if (hasConflict && !note.trim()) return { nextState: state, error: 'conflict_note_required' };
  const evaluation = getEvaluationState(state);
  const nextAssignment: AssignmentRecord = {
    ...assignment,
    updatedAt: state.currentReferenceDate,
    panel: assignment.panel.map((m) =>
      m.id === member.id
        ? {
            ...m,
            conflictDeclaration: {
              hasConflict,
              note: note.trim(),
              declaredAt: state.currentReferenceDate,
            },
          }
        : m
    ),
  };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      assignments: evaluation.assignments.map((a) => (a.id === assignmentId ? nextAssignment : a)),
    }),
  };
}

export function recuseReviewer(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  memberPersonId: PersonaId,
  reason: string
): EvaluationResult {
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const mutationBlock = assignmentMutationBlock(state, assignment, true);
  if (mutationBlock) return { nextState: state, error: mutationBlock };
  const actorRole = getAssignmentRole(state, actor, assignment);
  if (actor !== memberPersonId) {
    if (actorRole !== 'owner' && actorRole !== 'chair' && !actsByDelegation(state, actor, assignment, actorRole)) return { nextState: state, error: 'assignment_not_authorized' };
    const blocked = conflictBlock(state, actor, assignmentId);
    if (blocked) return { nextState: state, error: blocked };
    if (lacks(state, actor, assignment, 'panel.manage')) return refused(state);
  }
  if (!reason.trim()) return { nextState: state, error: 'recusal_reason_required' };
  const member = assignment.panel.find((m) => m.personId === memberPersonId && m.status === 'assigned');
  if (!member) return { nextState: state, error: 'reviewer_not_assigned' };
  const evaluation = getEvaluationState(state);
  const nextAssignment: AssignmentRecord = {
    ...assignment,
    updatedAt: state.currentReferenceDate,
    panel: assignment.panel.map((m) =>
      m.id === member.id ? { ...m, status: 'recused', recusedAt: state.currentReferenceDate, recusalReason: reason.trim() } : m
    ),
  };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      assignments: evaluation.assignments.map((a) => (a.id === assignmentId ? nextAssignment : a)),
    }),
  };
}

export function reassignReviewer(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  oldPersonId: PersonaId,
  newPersonId: PersonaId,
  reason: string
): EvaluationResult {
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const mutationBlock = assignmentMutationBlock(state, assignment, true);
  if (mutationBlock) return { nextState: state, error: mutationBlock };
  const actorRole = getAssignmentRole(state, actor, assignment);
  // Nobody picks their own successor: replacement needs an independent owner, chair or approver.
  const blocked = conflictBlock(state, actor, assignmentId);
  if (blocked) return { nextState: state, error: blocked };
  if (lacks(state, actor, assignment, 'panel.manage')) return refused(state);
  if (actor === oldPersonId || (actorRole !== 'owner' && actorRole !== 'chair' && actorRole !== 'approver' && !actsByDelegation(state, actor, assignment, actorRole))) {
    return { nextState: state, error: 'assignment_not_authorized' };
  }
  if (actor === newPersonId && actsByDelegation(state, actor, assignment, actorRole)) return { nextState: state, error: 'self_assignment_not_permitted' };
  if (!reason.trim()) return { nextState: state, error: 'recusal_reason_required' };
  const oldMember = assignment.panel.find((m) => m.personId === oldPersonId && m.status !== 'replaced');
  if (!oldMember) return { nextState: state, error: 'reviewer_not_assigned' };
  if (newPersonId === oldPersonId || !canTakeSeat(state, assignment, newPersonId)) {
    return { nextState: state, error: 'reviewer_not_available' };
  }
  if (assignment.panel.some((m) => m.personId === newPersonId && m.status === 'assigned')) {
    return { nextState: state, error: 'reviewer_already_assigned' };
  }
  const evaluation = getEvaluationState(state);
  const nextPanel = assignment.panel.map((m) =>
    m.id === oldMember.id
      ? {
          ...m,
          status: 'replaced' as const,
          replacedByPersonId: newPersonId,
          // A recusal made before the hand-over is kept, with its date.
          recusedAt: m.recusedAt ?? (m.status === 'recused' ? state.currentReferenceDate : undefined),
          recusalReason: m.recusalReason ?? reason.trim(),
        }
      : m
  );
  nextPanel.push({
    id: `panel-${assignmentId}-${newPersonId}-${nextPanel.length + 1}`,
    assignmentId,
    personId: newPersonId,
    panelRole: oldMember.panelRole,
    status: 'assigned',
    assignedAt: state.currentReferenceDate,
  });
  const nextAssignment: AssignmentRecord = {
    ...assignment,
    updatedAt: state.currentReferenceDate,
    panel: nextPanel,
  };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      assignments: evaluation.assignments.map((a) => (a.id === assignmentId ? nextAssignment : a)),
    }),
  };
}

export function calculateQualifyingMonths(
  records: WorkRecord[],
  referenceDate: string,
  filter?: { keywords?: string[]; sectorKeywords?: string[]; keywordMinimum?: number }
): QualifyingMonthsResult {
  const refYm = referenceDate.slice(0, 7);
  const months = new Set<string>();
  const includedRecordIds: string[] = [];
  let incomplete = false;
  const lowerKeywords = (filter?.keywords ?? []).map((k) => k.toLowerCase()).filter(Boolean);
  const lowerSector = (filter?.sectorKeywords ?? []).map((k) => k.toLowerCase()).filter(Boolean);

  for (const record of records) {
    const version = getActiveVersion(record);
    const haystack = `${version.roleTitle} ${version.organisationName} ${version.description} ${version.sector} ${version.skills.join(' ')}`.toLowerCase();
    if (!hasKeywordMatch(haystack, lowerKeywords, filter?.keywordMinimum)) continue;
    if (lowerSector.length && !lowerSector.some((k) => haystack.includes(k))) continue;
    if (hasImpreciseDates(version, referenceDate)) incomplete = true;
    if (version.startDate && !/^\d{4}-\d{2}$/.test(version.startDate)) continue;
    let endYm = version.isOngoing
      ? refYm
      : version.endDate && /^\d{4}-\d{2}$/.test(version.endDate)
        ? version.endDate
        : version.startDate;
    if (endYm > refYm) endYm = refYm;
    const [sy, sm] = version.startDate.split('-').map(Number);
    const [ey, em] = endYm.split('-').map(Number);
    if (sy > ey || (sy === ey && sm > em)) continue;
    let y = sy;
    let m = sm;
    let guard = 0;
    while ((y < ey || (y === ey && m <= em)) && guard < 600) {
      months.add(`${y}-${String(m).padStart(2, '0')}`);
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
      guard += 1;
    }
    includedRecordIds.push(record.id);
  }

  return {
    months: months.size,
    incomplete,
    includedRecordIds,
    overlappingMonthsCountedOnce: true,
    assumptionsEn: [
      'Qualifying date ranges count calendar months inclusively.',
      'Overlapping engagements count shared months once.',
      'Ongoing engagements count through the reference date.',
      'Part-time work counts at full calendar months unless the approved rubric states another rule.',
    ],
    assumptionsFr: [
      'Les périodes admissibles comptent les mois civils de façon inclusive.',
      'Les engagements qui se chevauchent ne comptent qu’une fois les mois communs.',
      'Les engagements en cours sont comptés jusqu’à la date de référence.',
      'Le travail à temps partiel compte en mois civils complets sauf règle contraire de la grille approuvée.',
    ],
  };
}

const isScoped = (criterion: RubricCriterion) => criterion.category === 'specific_experience' || criterion.category === 'sector_project';
const matchesEngagement = (criterion: RubricCriterion, record: WorkRecord) =>
  !criterion.engagementTypes?.length || criterion.engagementTypes.includes(getActiveVersion(record).engagementType);
const matchesScope = (criterion: RubricCriterion, record: WorkRecord) => {
  if (!isScoped(criterion)) return true;
  const v = getActiveVersion(record);
  return hasKeywordMatch(`${v.roleTitle} ${v.description} ${v.sector} ${v.skills.join(' ')}`, criterion.relevanceKeywords, criterion.keywordMinimum);
};
const contributionSubject = (criterion: RubricCriterion) => (criterion.relevanceKeywords ?? []).filter((k) => !CONTRIBUTION_TERMS.test(k));
function matchesContributionSubject(criterion: RubricCriterion, record: WorkRecord, subject = contributionSubject(criterion)) {
  const v = getActiveVersion(record);
  return matchesEngagement(criterion, record) && hasKeywordMatch(`${v.roleTitle} ${v.description} ${v.sector} ${v.skills.join(' ')} ${v.contributionDescription ?? ''}`, subject);
}

/** The records a months requirement counts: the same selection the engine makes. */
export function countsTowardsRequirement(criterion: RubricCriterion, record: WorkRecord): boolean {
  if (criterion.contributionRoles?.length) {
    return matchesContributionSubject(criterion, record) && rolesOf(getActiveVersion(record)).some((role) => criterion.contributionRoles!.includes(role));
  }
  return matchesEngagement(criterion, record) && matchesScope(criterion, record);
}

/**
 * The holder's standing answer. Answering moves a share to the end of the list, so list order is the
 * order of the answers. With a position, only answers about that position count: each request is
 * its own permission, and refusing one does not cancel a grant given for another.
 */
export function latestAnsweredShare(state: DemoState, assignmentId: string, personId: PersonaId, roleId?: string): CandidateShare | undefined {
  const answered = getEvaluationState(state).candidateShares.filter(
    (s) => s.assignmentId === assignmentId && s.personId === personId && s.status !== 'requested' && (!roleId || !s.roleId || s.roleId === roleId)
  );
  // Declining a private request shares nothing; it does not take back a grant given by name, and
  // letting it would show the institution whose address it was.
  const namedGrant = answered.some((s) => !s.holderSelects && s.status === 'granted');
  return answered.filter((s) => !(namedGrant && s.holderSelects && s.status === 'declined')).at(-1);
}

/**
 * What a record says now. Consent is to this text: a minor edit keeps the version id, so the id
 * alone would not show that something changed.
 */
export function recordStamp(state: DemoState, recordId: string): string {
  const record = state.workRecords.find((r) => r.id === recordId);
  // A digest, so that no record text is copied into consent records or shares.
  const text = JSON.stringify(record?.versions.find((v) => v.versionId === record.activeVersionId) ?? null);
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 16777619);
    b = Math.imul(b ^ text.charCodeAt(i), 2246822519);
  }
  return `${(a >>> 0).toString(16)}-${(b >>> 0).toString(16)}-${text.length}`;
}

function getGrantedShare(state: DemoState, assignmentId: string, personId: PersonaId, roleId?: string): CandidateShare | undefined {
  // A later decline or withdrawal ends an earlier grant; a newer unanswered request changes nothing.
  const answered = latestAnsweredShare(state, assignmentId, personId, roleId);
  // Without a position, a grant made for one position releases nothing.
  if (answered?.status !== 'granted' || (!roleId && answered.roleId)) return undefined;
  const pinned = answered.recordVersions;
  if (!pinned) return answered;
  return { ...answered, recordIds: answered.recordIds.filter((id) => !pinned[id] || recordStamp(state, id) === pinned[id]) };
}

/**
 * A submitted nominee who was asked by name for this position, and has not answered or has declined,
 * contributes no Work Passport evidence. Requests made to a private email address are not read here:
 * acting on one would show the institution whose address it was.
 */
export function nomineeRefused(state: DemoState, assignmentId: string, personId: string | undefined, roleId: string | undefined): boolean {
  if (!personId) return false;
  if (latestAnsweredShare(state, assignmentId, personId as PersonaId, roleId)?.status === 'granted') return false;
  const named = getEvaluationState(state).candidateShares.filter(
    (s) => s.assignmentId === assignmentId && s.personId === personId && !s.holderSelects && (!s.roleId || !roleId || s.roleId === roleId)
  );
  const answered = named.filter((s) => s.status !== 'requested').at(-1);
  // A new request is pending even where an earlier one was granted and then withdrawn.
  return answered?.status === 'declined' || named.some((s) => s.status === 'requested');
}

/** Work Passport evidence, as opposed to documents the bidder submitted. */
export const fromPassport = (item: Pick<EvidenceSnapshotItem, 'evidenceType'>) => item.evidenceType === 'work_passport_record' || item.evidenceType === 'credential';

/** Whether this record's contribution fields may be read now for this position. */
export function contributionPermitted(state: DemoState, assignmentId: string, personId: Exclude<PersonaId, 'visitor'>, roleId: string, recordId: string): boolean {
  const record = state.workRecords.find((r) => r.id === recordId && r.ownerId === personId);
  if (!record) return false;
  const grant = getGrantedShare(state, assignmentId, personId, roleId);
  return (record.visibility === 'public' && isListedPublicly(state, personId)) || Boolean(grant?.includesContribution && grant.recordIds.includes(recordId));
}

export function getNomineeEvidence(
  state: DemoState,
  assignmentId: string,
  nominee: Nominee
): { records: WorkRecord[]; recordsBasis: string; documents: EvidenceDocument[] } {
  const documents = [...nominee.submittedDocs];
  if (!nominee.personId || nomineeRefused(state, assignmentId, nominee.personId, nominee.roleId)) {
    return { records: [], recordsBasis: 'alternative_evidence', documents };
  }
  const grant = getGrantedShare(state, assignmentId, nominee.personId, nominee.roleId);
  const passport = state.passports.find((p) => p.ownerId === nominee.personId && p.status === 'active');
  const publicRecords =
    passport && passport.visibility === 'public'
      ? state.workRecords.filter((r) => r.ownerId === nominee.personId && r.visibility === 'public')
      : [];
  const grantedRecords = grant
    ? state.workRecords.filter((r) => r.ownerId === nominee.personId && grant.recordIds.includes(r.id))
    : [];
  const merged = new Map<string, WorkRecord>();
  for (const record of [...publicRecords, ...grantedRecords]) merged.set(record.id, record);
  const permitted = Array.from(merged.values(), (record) => {
    const version = versionForViewer(state, record, Boolean(grant?.includesContribution && grant.recordIds.includes(record.id)));
    return { ...record, versions: record.versions.map((v) => (v.versionId === version.versionId ? version : v)) };
  });
  return {
    records: permitted,
    recordsBasis: grant ? 'assignment_share_grant_and_public' : 'public_permitted_purpose',
    documents,
  };
}

function evidenceConfidenceForRecord(
  state: DemoState,
  record: WorkRecord
): EvidenceConfidence {
  const effective = resolveEffectiveEvidence(
    record,
    state.attestations,
    state.organisations,
    state.currentReferenceDate
  );
  if (
    effective.primaryCategory === 'organisation_confirmed' ||
    effective.primaryCategory === 'supervisor_confirmed'
  ) {
    return datesConfirmedOn(state, record) ? 'independently_confirmed' : 'self_declared';
  }
  if (effective.primaryCategory === 'document_supported' || effective.primaryCategory === 'peer_confirmed') {
    return 'document_supplied';
  }
  return 'self_declared';
}

function referenceFromRecord(
  state: DemoState,
  assignmentId: string,
  nominee: Nominee,
  record: WorkRecord
): EvidenceReference {
  const version = getActiveVersion(record);
  const effective = resolveEffectiveEvidence(
    record,
    state.attestations,
    state.organisations,
    state.currentReferenceDate
  );
  const grant = nominee.personId ? getGrantedShare(state, assignmentId, nominee.personId, nominee.roleId) : undefined;
  const basis = grant?.recordIds.includes(record.id)
    ? 'Assignment-specific share grant'
    : 'Public Work Passport field (permitted purpose)';
  return {
    id: `ref-${nominee.id}-${record.id}-${version.versionId}`,
    type: 'work_passport_record',
    refId: record.id,
    label: `${version.roleTitle} — ${version.organisationName} (${version.startDate} to ${version.isOngoing ? 'present' : version.endDate ?? version.startDate})`,
    versionId: version.versionId,
    ownerPersonId: record.ownerId,
    dates: `${version.startDate}..${version.isOngoing ? state.currentReferenceDate.slice(0, 7) : version.endDate ?? version.startDate}`,
    verificationSource: evidenceConfidenceForRecord(state, record),
    scope: `${effective.primaryCategory} · ${basis}`,
    snapshotSummary: `v${version.versionNumber}; ${version.roleTitle}; ${effective.primaryCategory}`,
  };
}

function referenceFromDocument(nominee: Nominee, doc: EvidenceDocument, isAlternative: boolean): EvidenceReference {
  return {
    id: `ref-${nominee.id}-${doc.id}`,
    type: isAlternative ? 'alternative_evidence' : 'submission_document',
    refId: doc.id,
    label: `${doc.title} (${doc.fileName})`,
    verificationSource: doc.verificationStatus,
    scope: isAlternative ? 'Alternative evidence submitted for a nominee without a Work Passport' : 'Submitted bid document',
    snapshotSummary: `${doc.docType}; ${doc.verificationStatus}; ${doc.fileName}`,
  };
}

function referenceFromCredential(nominee: Nominee, credential: AuthorisedCredential): EvidenceReference {
  return {
    id: `ref-${nominee.id}-${credential.id}`,
    type: 'credential',
    refId: credential.id,
    label: `${credential.title} — ${credential.issuerName}`,
    ownerPersonId: nominee.personId,
    verificationSource: credential.verificationSource,
    scope: `${credential.scope} · validity ${credential.validity}`,
    snapshotSummary: `${credential.title}; validity ${credential.validity}`,
  };
}

function credentialSnapshotItem(
  state: DemoState,
  keyPrefix: string,
  name: string,
  personId: Exclude<PersonaId, 'visitor'>,
  credential: AuthorisedCredential
): EvidenceSnapshotItem {
  return {
    key: `${keyPrefix}:credential:${credential.id}`,
    evidenceType: 'credential',
    refId: credential.id,
    ownerPersonId: personId,
    label: `${name} — ${credential.title}`,
    capturedAt: state.currentReferenceDate,
    verificationSource: credential.verificationSource,
    scope: credential.scope,
    fields: {
      title: credential.title,
      issuerName: credential.issuerName,
      validity: credential.validity,
      issuedDate: credential.issuedDate,
      expiryDate: credential.expiryDate,
      inProgress: credential.inProgress,
      academic: credential.academic,
      standingRule: 2,
    },
  };
}

/** A qualification or registration as the matcher reads it. It carries no file. */
function credentialAsDocument(
  id: string,
  title: string,
  issuedAt: string | undefined,
  validity: string | undefined,
  source: EvidenceConfidence,
  inProgress: boolean | undefined,
  academic?: boolean
): EvidenceDocument & { inProgress?: boolean } {
  const docType = academic ? 'certificate' : credentialDocType(title);
  return {
    id,
    title,
    docType,
    fileName: `${id}.synthetic`,
    issuedAt: issuedAt ?? '',
    verificationStatus: docType === 'registration' && validity !== 'current' ? 'unverified_registration' : source,
    noteEn: '',
    noteFr: '',
    inProgress,
  };
}

/** Words that name the kind of requirement, not its subject. */
const GENERIC_KEYWORDS = ['registration', 'certificate', 'certification', 'professional body', 'degree'];

/** A document counts for a criterion only when its own title is about the criterion's subject. */
function isAboutCriterion(doc: EvidenceDocument, criterion: RubricCriterion): boolean {
  const subject = (criterion.relevanceKeywords ?? []).filter((k) => !GENERIC_KEYWORDS.includes(k.toLowerCase()));
  return hasKeywordMatch(doc.docType === 'cv' ? `${doc.title} ${doc.noteEn ?? ''}` : doc.title, subject, criterion.keywordMinimum);
}

function hasKeywordMatch(text: string, keywords?: string[], minimum = 1): boolean {
  if (!keywords?.length) return true;
  const haystack = text.toLowerCase();
  const found = keywords.filter((k) => haystack.includes(k.toLowerCase()));
  // Where several terms are required, broad ones alone ("development support") are not relevance.
  if (minimum > 1 && keywords.some((k) => !BROAD_WORD.test(k)) && !found.some((k) => !BROAD_WORD.test(k))) return false;
  return found.length >= Math.min(minimum, keywords.length);
}

export function getCurrentSubmissions(
  submissions: BidSubmission[],
  assignmentId?: string
): BidSubmission[] {
  const scoped = assignmentId
    ? submissions.filter((s) => s.assignmentId === assignmentId)
    : submissions;
  const active = scoped.filter(
    (s) => s.status !== 'late_rejected' && s.status !== 'withdrawn'
  );
  const supersededIds = new Set<string>();
  for (const s of active) {
    if (s.previousSubmissionId) supersededIds.add(s.previousSubmissionId);
  }
  const latestByBidder = new Map<string, BidSubmission>();
  for (const s of active) {
    const key = `${s.assignmentId}:${s.bidderOrgId}`;
    const prev = latestByBidder.get(key);
    if (!prev || s.versionNumber > prev.versionNumber) {
      if (prev) supersededIds.add(prev.id);
      latestByBidder.set(key, s);
    } else if (s.versionNumber < prev.versionNumber) {
      supersededIds.add(s.id);
    }
  }
  return active.filter((s) => !supersededIds.has(s.id));
}

function getSnapshotEvidenceForNominee(
  submission: BidSubmission,
  nominee: Nominee
): {
  snapshotRecords: EvidenceSnapshotItem[];
  snapshotCredentials: EvidenceSnapshotItem[];
  documents: EvidenceDocument[];
  refs: EvidenceReference[];
} {
  const prefix = `${nominee.id}:`;
  const items = submission.snapshot.items.filter(
    (item) =>
      item.key.startsWith(prefix) ||
      (!item.key.includes(':') && nominee.personId && item.ownerPersonId === nominee.personId)
  );
  const snapshotRecords = items.filter((i) => i.evidenceType === 'work_passport_record');
  const snapshotCredentials = items.filter((i) => i.evidenceType === 'credential');
  const documents = nominee.submittedDocs;
  const refs: EvidenceReference[] = [
    ...snapshotRecords.map((item) => ({
      id: `snapref-${item.key}`,
      type: 'work_passport_record' as const,
      refId: item.refId,
      label: item.label,
      versionId: item.versionId,
      ownerPersonId: item.ownerPersonId,
      dates: `${item.fields.startDate ?? ''}..${item.fields.isOngoing ? 'present' : item.fields.endDate ?? ''}`,
      verificationSource: item.verificationSource,
      scope: item.scope,
      snapshotSummary: `${item.fields.roleTitle ?? ''} @ ${item.fields.organisationName ?? ''} (snapshot ${submission.snapshot.capturedAt})`,
    })),
    ...snapshotCredentials.map((item) => ({
      id: `snapref-${item.key}`,
      type: 'credential' as const,
      refId: item.refId,
      label: item.label,
      ownerPersonId: item.ownerPersonId,
      dates: item.fields.expiryDate ?? item.fields.issuedDate,
      verificationSource: item.verificationSource,
      scope: item.scope,
      snapshotSummary: `${item.fields.title ?? ''} — validity ${item.fields.validity ?? 'unknown'} (snapshot ${submission.snapshot.capturedAt})`,
    })),
    // A qualification read from the snapshot is already listed as a credential above.
    ...documents
      .filter((doc) => !snapshotCredentials.some((c) => c.refId === doc.id))
      .map((doc) => referenceFromDocument(nominee, doc, !nominee.hasWorkPassport)),
  ];
  return { snapshotRecords, snapshotCredentials, documents, refs };
}

export function snapshotItemToWorkRecordLike(item: EvidenceSnapshotItem): WorkRecord | null {
  if (!item.fields.startDate) return null;
  const versionId = item.versionId ?? `snap-${item.refId}`;
  return {
    id: item.refId,
    ownerId: item.ownerPersonId ?? 'grace',
    visibility: 'public',
    activeVersionId: versionId,
    sharedWithOrgIds: [],
    sourceOrigin: 'manual',
    versions: [
      {
        versionId,
        versionNumber: 1,
        engagementType: item.fields.engagementType ?? 'employment',
        contributionRole: item.fields.contributionRoles?.[0],
        additionalContributionRoles: item.fields.contributionRoles?.slice(1),
        contributionDescription: item.fields.contributionDescription,
        organisationName: item.fields.organisationName ?? '',
        roleTitle: item.fields.roleTitle ?? '',
        startDate: item.fields.startDate,
        endDate: item.fields.endDate,
        isOngoing: Boolean(item.fields.isOngoing),
        location: '',
        country: 'Rwanda',
        sector: item.fields.sector ?? '',
        description: item.fields.description ?? '',
        skills: item.fields.skills ?? [],
        createdAt: item.capturedAt,
      },
    ],
  };
}

export function getSnapshotQualifyingMonths(
  submission: BidSubmission,
  nominee: Nominee,
  referenceDate: string
): QualifyingMonthsResult {
  const { snapshotRecords } = getSnapshotEvidenceForNominee(submission, nominee);
  const likes = snapshotRecords
    .map(snapshotItemToWorkRecordLike)
    .filter((r): r is WorkRecord => r !== null);
  return calculateQualifyingMonths(likes, submission.snapshot.capturedAt || referenceDate);
}

/**
 * Capture the authorised public Work Passport view of a shortlisted candidate.
 * Only public Work Passport fields, public credentials and explicit assignment
 * share grants are included. Private records, contacts and notes are excluded.
 */
export function captureInstitutionalSnapshot(
  state: DemoState,
  assignmentId: string,
  personId: Exclude<PersonaId, 'visitor'>,
  rubricVersionId: string,
  roleId?: string
): EvidenceSnapshot {
  const passport = state.passports.find(
    (p) => p.ownerId === personId && p.status === 'active' && p.visibility === 'public'
  );
  // An unpublished passport gives nothing, whatever was granted before.
  if (!state.passports.some((p) => p.ownerId === personId && p.status === 'active')) {
    return { capturedAt: state.currentReferenceDate, rubricVersionId, items: [] };
  }
  const grant = getGrantedShare(state, assignmentId, personId, roleId);
  // Where the holder chose the evidence, their choice is the whole of it.
  const chosenOnly = Boolean(grant?.holderSelects);
  const recordMap = new Map<string, WorkRecord>();
  if (passport && !chosenOnly) {
    for (const record of state.workRecords.filter(
      (r) => r.ownerId === personId && r.visibility === 'public'
    )) {
      recordMap.set(record.id, record);
    }
  }
  for (const recordId of grant?.recordIds ?? []) {
    const record = state.workRecords.find((r) => r.ownerId === personId && r.id === recordId);
    if (record) recordMap.set(record.id, record);
  }
  const items: EvidenceSnapshotItem[] = [];
  const fullName = state.people[personId]?.fullName ?? personId;
  for (const record of recordMap.values()) {
    const version = getActiveVersion(record);
    items.push({
      key: `${personId}:work_record:${record.id}`,
      evidenceType: 'work_passport_record',
      refId: record.id,
      ownerPersonId: personId,
      versionId: version.versionId,
      label: `${fullName} — ${version.roleTitle} @ ${version.organisationName}`,
      capturedAt: state.currentReferenceDate,
      verificationSource: evidenceConfidenceForRecord(state, record),
      scope: grant?.recordIds.includes(record.id)
        ? 'Assignment-specific share grant'
        : 'Public Work Passport field (permitted purpose)',
      fields: snapshotRecordFields(state, record, grant?.includesContribution),
    });
  }
  const credentials = authorisedCredentials(state, personId, grant?.credentialIds).filter((c) => !chosenOnly || grant!.credentialIds?.includes(c.id));
  for (const credential of credentials) {
    items.push(credentialSnapshotItem(state, personId, fullName, personId, credential));
  }
  return { capturedAt: state.currentReferenceDate, rubricVersionId, items };
}

function credentialDocType(title: string): EvidenceDocument['docType'] {
  return /register|registration|licen[cs]e|practitioner|board|bar\b/i.test(title)
    ? 'registration'
    : 'certificate';
}

export function getShortlistProbe(
  state: DemoState,
  assignment: AssignmentRecord,
  entry: AssignmentShortlistEntry,
  rubricVersionId?: string,
  criterionId?: string
): { submission: BidSubmission; nominee: Nominee } {
  const rubric =
    assignment.rubricVersions.find((r) => r.id === rubricVersionId) ??
    getActiveRubric(assignment) ??
    getLatestDraftRubric(assignment);
  const excluded = new Set(
    entry.evidenceDecisions
      .filter(
        (d) =>
          d.decision === 'excluded' &&
          (!criterionId || !d.criterionId || d.criterionId === criterionId)
      )
      .map((d) => d.refId)
  );
  const items = entry.snapshot.items.filter((i) => !excluded.has(i.refId));
  const docs: EvidenceDocument[] = items
    .filter((i) => i.evidenceType === 'credential')
    .map((item) =>
      credentialAsDocument(item.refId, item.fields.title ?? item.label, item.fields.issuedDate, item.fields.validity, item.verificationSource, item.fields.inProgress, item.fields.academic)
    );
  const person = state.people[entry.personId];
  const nominee: Nominee = {
    id: entry.personId,
    roleId: entry.roleId,
    displayName: person?.fullName ?? entry.personId,
    personId: entry.personId,
    hasWorkPassport: true,
    status: 'nominated',
    submittedDocs: docs,
  };
  const submission: BidSubmission = {
    id: `shortlist-${assignment.id}-${entry.personId}`,
    assignmentId: assignment.id,
    bidderOrgId: `shortlist-${entry.personId}`,
    bidderNameEn: person?.fullName ?? entry.personId,
    bidderNameFr: person?.fullName ?? entry.personId,
    submissionRef: `SHORTLIST-${entry.personId.toUpperCase()}`,
    versionNumber: 1,
    status: 'submitted',
    receivedAt: entry.addedAt,
    deadlineStatus: 'on_time',
    submittedByPersonId: entry.addedByPersonId,
    nominees: [nominee],
    firmEvidence: [],
    proposal: {
      methodologySummary: '',
      workPlanSummary: '',
      deliverablesSummary: '',
      documents: docs,
    },
    completenessChecks: [],
    eligibilityStatus: 'eligible',
    eligibilityReasonsEn: [],
    eligibilityReasonsFr: [],
    financial: { sealed: true },
    snapshot: {
      capturedAt: entry.snapshot.capturedAt,
      rubricVersionId: rubric?.id ?? '',
      items,
    },
    isAuthorisedSnapshot: true,
    clarificationIds: [],
  };
  return { submission, nominee };
}

export function suggestShortlistCriterion(
  state: DemoState,
  assignment: AssignmentRecord,
  entry: AssignmentShortlistEntry,
  criterion: RubricCriterion,
  rubricVersionId?: string
): EvidenceMatchSuggestion {
  const { submission, nominee } = getShortlistProbe(
    state,
    assignment,
    entry,
    rubricVersionId,
    criterion.id
  );
  return suggestEvidenceMatch(state, submission, nominee, criterion);
}

export function getShortlistQualifyingMonths(
  state: DemoState,
  assignment: AssignmentRecord,
  entry: AssignmentShortlistEntry,
  rubricVersionId?: string
): QualifyingMonthsResult {
  const { submission, nominee } = getShortlistProbe(state, assignment, entry, rubricVersionId);
  return getSnapshotQualifyingMonths(
    submission,
    nominee,
    entry.snapshot.capturedAt || state.currentReferenceDate
  );
}

export function calculateShortlistCandidate(
  state: DemoState,
  assignment: AssignmentRecord,
  entry: AssignmentShortlistEntry,
  rubricVersionId?: string,
  reviewerScope: PersonaId | 'consensus' | 'auto' = 'auto'
): RoleCalculation | null {
  const rubric = rubricVersionId
    ? assignment.rubricVersions.find((r) => r.id === rubricVersionId)
    : getActiveRubric(assignment);
  if (!rubric) return null;
  const role = rubric.roles.find((r) => r.id === entry.roleId);
  if (!role) return null;
  const submissionId = `shortlist-${assignment.id}-${entry.personId}`;
  const subjectId = entry.personId;
  const person = state.people[entry.personId];
  const roleCriteria = rubric.criteria.filter((c) => c.roleId === role.id);
  const mandatoryCriteria = roleCriteria.filter((c) => c.mandatory);
  const scoredCriteria = roleCriteria.filter((c) => !c.mandatory);
  const mandatoryResults = mandatoryCriteria.map((criterion) => {
    const assessment = resolveAssessment(
      state,
      submissionId,
      subjectId,
      criterion.id,
      reviewerScope,
      rubric.id
    );
    return {
      criterionId: criterion.id,
      titleEn: criterion.titleEn,
      titleFr: criterion.titleFr,
      status: assessment?.status ?? ('not_assessed' as const),
      gap: assessment?.status === 'not_evidenced' || assessment?.status === 'not_met',
    };
  });
  const mandatoryStatus = aggregateMandatoryStatus(mandatoryResults);
  let roleScoreTotal = 0;
  let roleIncomplete = false;
  const criterionResults: RoleCalculation['criterionResults'] = [];
  for (const criterion of scoredCriteria) {
    const assessment = resolveAssessment(
      state,
      submissionId,
      subjectId,
      criterion.id,
      reviewerScope,
      rubric.id
    );
    let contribution: number | null = null;
    if (assessment && assessment.score !== null) {
      contribution = (assessment.score / criterion.maxPoints) * criterion.weightPercent;
      roleScoreTotal += contribution;
    } else {
      roleIncomplete = true;
    }
    criterionResults.push({
      criterionId: criterion.id,
      titleEn: criterion.titleEn,
      titleFr: criterion.titleFr,
      status: assessment?.status ?? 'not_assessed',
      score: assessment?.score ?? null,
      maxPoints: criterion.maxPoints,
      weightPercent: criterion.weightPercent,
      weightedContribution:
        contribution === null ? null : roundTo(contribution, rubric.roundingDecimals),
      reviewerId: assessment?.reviewerId ?? 'none',
      rationale: assessment?.rationale ?? 'Not assessed yet.',
    });
  }
  const nomineeScore = roleIncomplete ? null : roundTo(roleScoreTotal, rubric.roundingDecimals);
  const weightedContribution =
    nomineeScore === null
      ? null
      : roundTo((role.weightPoints * nomineeScore) / 100, rubric.roundingDecimals);
  return {
    roleId: role.id,
    roleTitleEn: role.titleEn,
    roleTitleFr: role.titleFr,
    weightPoints: role.weightPoints,
    maxScore: role.maxScore,
    subjectId,
    subjectName: person?.fullName ?? entry.personId,
    vacant: false,
    vacantTreatment: role.vacantTreatment,
    mandatoryResults,
    mandatoryStatus,
    criterionResults,
    nomineeScore,
    weightedContribution,
    incomplete: roleIncomplete,
  };
}

export function suggestEvidenceMatch(
  state: DemoState,
  submission: BidSubmission,
  nominee: Nominee,
  criterion: RubricCriterion
): EvidenceMatchSuggestion {
  const suggestion = matchEvidence(state, submission, nominee, criterion);
  if (!criterion.requiresReview || suggestion.suggestedStatus !== 'met') return suggestion;
  return {
    ...suggestion,
    suggestedStatus: 'pending_verification',
    rationaleEn: 'The requirement names no specific subject, so relevance cannot be matched automatically.',
    rationaleFr: 'L’exigence ne précise aucun domaine : la pertinence ne peut pas être établie automatiquement.',
    gapsEn: [...suggestion.gapsEn, 'A reviewer must judge whether this evidence is relevant.'],
    gapsFr: [...suggestion.gapsFr, 'Un évaluateur doit juger de la pertinence de ces preuves.'],
  };
}

function matchEvidence(
  state: DemoState,
  submission: BidSubmission,
  nominee: Nominee,
  criterion: RubricCriterion
): EvidenceMatchSuggestion {
  const isSubmittedSnapshot = submission.isAuthorisedSnapshot === true;
  if (isSubmittedSnapshot) {
    // Every scoring path reads the submission as it may be relied on today.
    submission = { ...submission, snapshot: { ...submission.snapshot, items: submittedItemsAsNow(state, submission.assignmentId, nominee, submission.snapshot.items) } };
  }
  let records: WorkRecord[];
  let documents: EvidenceDocument[];
  let refs: EvidenceReference[];
  let recordConfidenceById: Map<string, EvidenceConfidence>;

  if (isSubmittedSnapshot) {
    const snap = getSnapshotEvidenceForNominee(submission, nominee);
    // The re-checked credential replaces the copy filed with the bid.
    documents = snap.documents.filter((d) => !snap.snapshotCredentials.some((c) => c.refId === d.id));
    for (const item of snap.snapshotCredentials) {
      documents.push(
        credentialAsDocument(item.refId, item.fields.title ?? item.label, item.fields.issuedDate, item.fields.validity, item.verificationSource, item.fields.inProgress, item.fields.academic)
      );
    }
    refs = snap.refs;
    records = [];
    recordConfidenceById = new Map<string, EvidenceConfidence>();
    for (const item of snap.snapshotRecords) {
      const like = snapshotItemToWorkRecordLike(item);
      if (like) {
        records.push(like);
        recordConfidenceById.set(like.id, item.verificationSource);
      }
    }
  } else {
    // Authorised bidder preparation preview only (never used for submitted bids)
    const evidence = getNomineeEvidence(state, submission.assignmentId, nominee);
    records = evidence.records;
    documents = evidence.documents;
    refs = [];
    recordConfidenceById = new Map<string, EvidenceConfidence>();
    for (const record of evidence.records) {
      refs.push(referenceFromRecord(state, submission.assignmentId, nominee, record));
      recordConfidenceById.set(record.id, evidenceConfidenceForRecord(state, record));
    }
    for (const doc of evidence.documents) refs.push(referenceFromDocument(nominee, doc, !nominee.hasWorkPassport));
    if (nominee.personId && !nomineeRefused(state, submission.assignmentId, nominee.personId, nominee.roleId)) {
      const grant = getGrantedShare(state, submission.assignmentId, nominee.personId, nominee.roleId);
      for (const c of authorisedCredentials(state, nominee.personId, grant?.credentialIds)) {
        refs.push(referenceFromCredential(nominee, c));
        if (!documents.some((d) => d.id === c.id)) {
          documents.push(credentialAsDocument(c.id, c.title, c.issuedDate, c.validity, c.verificationSource, c.inProgress, c.academic));
        }
      }
    }
  }

  const evidence = { records, documents };
  // Which contribution roles someone confirmed, per record.
  const confirmed = new Map<string, ContributionRole[]>(
    isSubmittedSnapshot
      ? getSnapshotEvidenceForNominee(submission, nominee).snapshotRecords.map((i) => [i.refId, i.fields.vouchedRoles ?? []])
      : records.map((r) => [r.id, independentConfirmations(state, r).flatMap((a) => a.confirmedRoles ?? [])])
  );
  const confidenceOfRecord = (r: WorkRecord): EvidenceConfidence =>
    recordConfidenceById.get(r.id) ?? 'self_declared';
  const refDate = isSubmittedSnapshot ? submission.snapshot.capturedAt : state.currentReferenceDate;

  const gapsEn: string[] = [];
  const gapsFr: string[] = [];
  const pushGap = (en: string, fr: string) => {
    gapsEn.push(en);
    gapsFr.push(fr);
  };

  if (!nominee.hasWorkPassport && !nominee.alternativeEvidence && evidence.documents.length === 0) {
    return {
      suggestedStatus: 'not_evidenced',
      confidence: 'none',
      evidenceRefs: [],
      rationaleEn: 'No Work Passport or alternative evidence was supplied for this nominee.',
      rationaleFr: 'Aucun passeport professionnel ni preuve alternative n’a été fourni pour ce candidat.',
      gapsEn: ['Nominee has no Work Passport and no document evidence for this criterion.'],
      gapsFr: ['Le candidat n’a pas de passeport professionnel et aucune preuve documentaire pour ce critère.'],
    };
  }

  if (criterion.category === 'qualification') {
    const supplied = evidence.documents.filter((d) => d.docType === 'certificate' || d.docType === 'cv');
    const levelOf = (d: EvidenceDocument) => degreeLevel(d.docType === 'cv' ? `${d.title} ${d.noteEn ?? ''}` : d.title);
    // A known lower level is excluded; an unrecognised level is left to the reviewer.
    const relevantDocs = supplied.filter(
      (d) => isAboutCriterion(d, criterion) && !((levelOf(d) ?? Infinity) < (criterion.minimumDegreeLevel ?? 0))
    );
    const docs = relevantDocs.filter((d) => !(d as { inProgress?: boolean }).inProgress);
    if (!docs.length) {
      if (relevantDocs.length) pushGap('The matching qualification is not completed.', 'La qualification correspondante n’est pas achevée.');
      else if (supplied.length) pushGap('The qualifications supplied could not be matched to the required field and level. A reviewer should check them.', 'Les qualifications fournies n’ont pas pu être rattachées au domaine et au niveau requis. Un évaluateur doit les vérifier.');
      else pushGap('Qualification certificate or CV not supplied.', 'Diplôme ou CV non fourni.');
      return {
        suggestedStatus: 'not_evidenced',
        confidence: 'none',
        evidenceRefs: refs,
        rationaleEn: 'No completed qualification matching this criterion is present in the authorised evidence.',
        rationaleFr: 'Aucune qualification achevée correspondant à ce critère ne figure dans les preuves autorisées.',
        gapsEn,
        gapsFr,
      };
    }
    // Where a level is required, only documents that state one may carry the result or its confirmation.
    const graded = criterion.minimumDegreeLevel ? docs.filter((d) => levelOf(d) !== undefined) : docs;
    const evidenceRefs = refs.filter((r) => (graded.length ? graded : docs).some((d) => r.refId === d.id));
    if (!graded.length) {
      return {
        suggestedStatus: 'pending_verification',
        confidence: 'self_declared',
        evidenceRefs,
        rationaleEn: 'The qualification is on subject, but its level could not be read from the title.',
        rationaleFr: 'La qualification correspond au domaine, mais son niveau n’est pas lisible dans l’intitulé.',
        gapsEn: ['A reviewer must confirm the degree level.'],
        gapsFr: ['Un évaluateur doit confirmer le niveau du diplôme.'],
      };
    }
    if (graded.some((d) => d.verificationStatus === 'independently_confirmed')) {
      return {
        suggestedStatus: 'met',
        confidence: 'independently_confirmed',
        evidenceRefs,
        rationaleEn: 'A matching qualification is independently confirmed.',
        rationaleFr: 'Une qualification correspondante est confirmée de façon indépendante.',
        gapsEn: [],
        gapsFr: [],
      };
    }
    if (graded.some((d) => d.verificationStatus === 'document_supplied')) {
      return {
        suggestedStatus: 'partly_met',
        confidence: 'document_supplied',
        evidenceRefs,
        rationaleEn: 'Qualification document is supplied but not independently confirmed.',
        rationaleFr: 'Le document de qualification est fourni mais pas confirmé de façon indépendante.',
        gapsEn: ['Qualification is document-supplied only.'],
        gapsFr: ['La qualification provient seulement d’un document fourni.'],
      };
    }
    return {
      suggestedStatus: 'pending_verification',
      confidence: 'self_declared',
      evidenceRefs,
      rationaleEn: 'The matching qualification is self-declared. No document or confirmation is available.',
      rationaleFr: 'La qualification correspondante est déclarée. Aucun document ni confirmation n’est disponible.',
      gapsEn: ['Qualification is self-declared.'],
      gapsFr: ['La qualification est déclarée par le candidat.'],
    };
  }

  if (criterion.category === 'registration') {
    const regDocs = evidence.documents.filter((d) => d.docType === 'registration' && isAboutCriterion(d, criterion));
    if (!regDocs.length) {
      pushGap('Professional registration evidence is missing.', 'La preuve d’inscription professionnelle est absente.');
      return {
        suggestedStatus: 'not_evidenced',
        confidence: 'none',
        evidenceRefs: refs,
        rationaleEn: 'No professional registration document is present. A verified job title alone does not establish registration.',
        rationaleFr: 'Aucun document d’inscription professionnelle n’est présent. Un titre vérifié ne suffit pas à établir l’inscription.',
        gapsEn,
        gapsFr,
      };
    }
    const confirmed = regDocs.some((d) => d.verificationStatus === 'independently_confirmed');
    const unverified = regDocs.some((d) => d.verificationStatus !== 'independently_confirmed');
    if (confirmed) {
      return {
        suggestedStatus: 'met',
        confidence: 'independently_confirmed',
        evidenceRefs: refs.filter((r) => regDocs.some((d) => r.refId === d.id)),
        rationaleEn: 'Professional registration is supported by an independently confirmed source.',
        rationaleFr: 'L’inscription professionnelle est appuyée par une source confirmée de façon indépendante.',
        gapsEn: [],
        gapsFr: [],
      };
    }
    pushGap('Registration is self-declared or unverified.', 'L’inscription est déclarée ou non vérifiée.');
    return {
      suggestedStatus: unverified ? 'pending_verification' : 'not_evidenced',
      confidence: 'unverified_registration',
      evidenceRefs: refs.filter((r) => regDocs.some((d) => r.refId === d.id)),
      rationaleEn: 'Registration evidence is unverified. The reviewer must confirm scope and validity with the issuing body.',
      rationaleFr: 'La preuve d’inscription n’est pas vérifiée. L’évaluateur doit confirmer la portée et la validité auprès de l’organisme émetteur.',
      gapsEn,
      gapsFr,
    };
  }

  // A months threshold is always calculated, over all records or only those matching the scope.
  const scoped = criterion.category === 'specific_experience' || criterion.category === 'sector_project';
  if (criterion.contributionRoles?.length) {
    const dated = new Set(
      (isSubmittedSnapshot
        ? evidence.records.filter((r) => {
            const vouched = submission.snapshot.items.find((i) => i.refId === r.id)?.fields.datesVouched;
            return vouched ?? confidenceOfRecord(r) === 'independently_confirmed';
          })
        : evidence.records.filter((r) => datesConfirmedOn(state, r))
      ).map((r) => r.id)
    );
    return matchContribution(state, criterion, evidence.records, refs, refDate, confirmed, dated, gapsEn, gapsFr);
  }
  if (criterion.engagementTypes?.length) {
    evidence.records = evidence.records.filter((r) => matchesEngagement(criterion, r));
  }
  if (criterion.category === 'general_experience' || (scoped && criterion.minimumThresholdMonths)) {
    const records = evidence.records.filter((record) => matchesScope(criterion, record));
    const calc = calculateQualifyingMonths(records, refDate);
    const threshold = criterion.minimumThresholdMonths ?? 0;
    // Missing months never add experience, but they send a result that they could change to a person.
    const maxMonths = calc.incomplete ? calculateMaxPossibleMonths(records, refDate) : calc.months;
    const couldMeet = calc.months < threshold && maxMonths >= threshold;
    const partialEn = calc.incomplete ? ' Some records give only the year, so this total is incomplete; confirm the months before relying on it.' : '';
    const partialFr = calc.incomplete ? ' Certains éléments n’indiquent que l’année : le total est incomplet ; confirmez les mois avant de vous y fier.' : '';
    if (maxMonths === 0) {
      pushGap('No qualifying employment periods were found.', 'Aucune période d’emploi admissible trouvée.');
      return {
        suggestedStatus: 'not_evidenced',
        confidence: 'none',
        evidenceRefs: refs,
        rationaleEn: `No qualifying date range is available to calculate experience.${partialEn}`,
        rationaleFr: `Aucune période admissible n’est disponible pour calculer l’expérience.${partialFr}`,
        gapsEn,
        gapsFr,
        qualifyingMonths: 0,
        assumptionsEn: calc.assumptionsEn,
        assumptionsFr: calc.assumptionsFr,
      };
    }
    const meets = calc.months >= threshold;
    if (!meets) pushGap(`Qualifying experience is ${formatYears(calc.months, 'en')} against a minimum of ${formatYears(threshold, 'en')}.`, `L’expérience admissible est de ${formatYears(calc.months, 'fr')} pour un minimum de ${formatYears(threshold, 'fr')}.`);
    // "Confirmed" describes the total only if the confirmed records alone carry the result.
    const confirmedMonths = calculateQualifyingMonths(
      records.filter((r) => confidenceOfRecord(r) === 'independently_confirmed'),
      refDate
    ).months;
    const hasConfirmed = confirmedMonths > 0 && confirmedMonths >= Math.min(threshold || calc.months, calc.months);
    return {
      suggestedStatus: meets ? 'met' : couldMeet ? 'pending_verification' : 'partly_met',
      confidence: hasConfirmed ? 'independently_confirmed' : 'self_declared',
      evidenceRefs: refs.filter((r) => r.type === 'work_passport_record' && records.some((rec) => rec.id === r.refId)),
      rationaleEn: (couldMeet
        ? `Documented qualifying experience is ${formatYears(calc.months, 'en')}; the minimum of ${formatYears(threshold, 'en')} is not yet established. A person must confirm the missing months.`
        : meets
        ? `Qualifying experience is ${formatYears(calc.months, 'en')} (minimum ${formatYears(threshold, 'en')}); overlapping months counted once.`
        : `Qualifying experience is ${formatYears(calc.months, 'en')}, below the minimum of ${formatYears(threshold, 'en')}; overlapping months counted once.`) + partialEn,
      rationaleFr: (couldMeet
        ? `L’expérience admissible documentée est de ${formatYears(calc.months, 'fr')} ; le minimum de ${formatYears(threshold, 'fr')} n’est pas encore établi. Une personne doit confirmer les mois manquants.`
        : meets
        ? `L’expérience admissible est de ${formatYears(calc.months, 'fr')} (minimum ${formatYears(threshold, 'fr')}) ; les mois qui se chevauchent ne comptent qu’une fois.`
        : `L’expérience admissible est de ${formatYears(calc.months, 'fr')}, sous le minimum de ${formatYears(threshold, 'fr')} ; les mois qui se chevauchent ne comptent qu’une fois.`) + partialFr,
      gapsEn,
      gapsFr,
      qualifyingMonths: calc.months,
      assumptionsEn: calc.assumptionsEn,
      assumptionsFr: calc.assumptionsFr,
    };
  }

  if (criterion.category === 'specific_experience' || criterion.category === 'sector_project') {
    const relevant = evidence.records.filter((record) => {
      const v = getActiveVersion(record);
      const text = `${v.roleTitle} ${v.description} ${v.sector} ${v.skills.join(' ')}`;
      return hasKeywordMatch(text, criterion.relevanceKeywords, criterion.keywordMinimum);
    });
    // A qualification or registration is not evidence that a project was done or led.
    const matchingDocs = evidence.documents.filter(
      (d) => d.docType !== 'certificate' && d.docType !== 'registration' && hasKeywordMatch(`${d.title} ${d.noteEn ?? ''}`, criterion.relevanceKeywords, criterion.keywordMinimum)
    );
    if (!relevant.length && !matchingDocs.length) {
      pushGap('No specific evidence matches the required scope.', 'Aucune preuve spécifique ne correspond à la portée requise.');
      return {
        suggestedStatus: 'not_evidenced',
        confidence: 'none',
        evidenceRefs: refs,
        rationaleEn: 'No record or document supports this specific scope.',
        rationaleFr: 'Aucun élément ni document n’appuie cette portée spécifique.',
        gapsEn,
        gapsFr,
      };
    }
    const confirmed = relevant.filter((r) => confidenceOfRecord(r) === 'independently_confirmed');
    const docConfirmed = matchingDocs.some((d) => d.verificationStatus === 'independently_confirmed');
    const fullySupported = (confirmed.length > 0 && matchingDocs.length > 0) || docConfirmed;
    if (!fullySupported) {
      pushGap(
        'A verified role title or self-declaration does not automatically establish this specific scope.',
        'Un titre vérifié ou une auto-déclaration n’établit pas automatiquement cette portée spécifique.'
      );
    }
    return {
      suggestedStatus: fullySupported ? 'met' : confirmed.length || matchingDocs.length ? 'partly_met' : 'pending_verification',
      confidence: fullySupported
        ? 'independently_confirmed'
        : confirmed.length
          ? 'independently_confirmed'
          : matchingDocs.length || relevant.some((r) => confidenceOfRecord(r) === 'document_supplied')
            ? 'document_supplied'
            : 'self_declared',
      evidenceRefs: refs.filter(
        (r) =>
          (r.type === 'work_passport_record' && relevant.some((rec) => rec.id === r.refId)) ||
          matchingDocs.some((d) => d.id === r.refId)
      ),
      rationaleEn: fullySupported
        ? 'Confirmed records and documents support this specific scope.'
        : 'Some evidence supports this scope, but the specific project scope or leadership is not fully confirmed.',
      rationaleFr: fullySupported
        ? 'Des expériences confirmées et des documents appuient cette portée spécifique.'
        : 'Certaines preuves appuient cette portée, mais la portée précise du projet ou le leadership n’est pas entièrement confirmé.',
      gapsEn,
      gapsFr,
    };
  }

  // Firm and proposal criteria use submitted documents only; passport evidence never proves firm capability.
  const categoryDocs = evidence.documents.filter((d) => {
    if (criterion.category === 'firm_experience') return d.docType === 'firm_profile' || d.docType === 'reference';
    if (criterion.category === 'methodology') return d.docType === 'methodology';
    if (criterion.category === 'work_plan') return d.docType === 'work_plan';
    if (criterion.category === 'deliverables') return d.docType === 'deliverables';
    return false;
  });
  if (!categoryDocs.length) {
    pushGap('No firm or proposal document was supplied for this criterion.', 'Aucun document de cabinet ou de proposition n’a été fourni pour ce critère.');
    return {
      suggestedStatus: 'not_evidenced',
      confidence: 'none',
      evidenceRefs: refs,
      rationaleEn: 'Firm and proposal evidence must come from the submission; Work Passport records are not proof of firm capability.',
      rationaleFr: 'Les preuves du cabinet et de la proposition doivent venir de la soumission ; les passeports ne prouvent pas la capacité du cabinet.',
      gapsEn,
      gapsFr,
    };
  }
  return {
    suggestedStatus: 'met',
    confidence: 'document_supplied',
    evidenceRefs: refs.filter((r) => categoryDocs.some((d) => d.id === r.refId)),
    rationaleEn: 'Firm and proposal documents were supplied and remain subject to reviewer assessment.',
    rationaleFr: 'Les documents du cabinet et de la proposition ont été fournis et restent soumis à l’évaluation humaine.',
    gapsEn: [],
    gapsFr: [],
  };
}

/** Words that name the kind of contribution, not the subject of the work. */
const CONTRIBUTION_TERMS = /^(lead|led|leading|leader|leadership|supervis\w*|coordinat\w*|coordonn\w*|specialist|advis\w*|team|équipe|role|delivery)$/i;

/**
 * A requirement about what the person did. A role title or a tag the holder added is a claim:
 * only a confirmation of that contribution can meet it.
 */
function matchContribution(
  state: DemoState,
  criterion: RubricCriterion,
  records: WorkRecord[],
  refs: EvidenceReference[],
  refDate: string,
  confirmedByRecord: Map<string, ContributionRole[]>,
  datedRecords: Set<string>,
  gapsEn: string[],
  gapsFr: string[]
): EvidenceMatchSuggestion {
  const wanted = criterion.contributionRoles!;
  const subject = contributionSubject(criterion);
  const relevant = records.filter((record) => matchesContributionSubject(criterion, record, subject));
  const claimed = relevant.filter((r) => rolesOf(getActiveVersion(r)).some((role) => wanted.includes(role)));
  const confirmed = claimed.filter((r) => confirmedByRecord.get(r.id)?.some((role) => wanted.includes(role)));
  const threshold = criterion.minimumThresholdMonths ?? 0;
  const confirmedMonths = calculateQualifyingMonths(confirmed.filter((r) => datedRecords.has(r.id)), refDate).months;
  const claimedCalc = calculateQualifyingMonths(claimed, refDate);
  const met = confirmed.length > 0 && confirmedMonths >= threshold;
  const couldMeet = claimed.length > 0 && (claimedCalc.incomplete ? calculateMaxPossibleMonths(claimed, refDate) : claimedCalc.months) >= threshold;
  const names = (lang: 'en' | 'fr') => wanted.map((r) => roleLabel(r, lang)).join(', ');
  const status = met ? 'met' : couldMeet ? 'pending_verification' : claimed.length ? 'partly_met' : relevant.length ? 'pending_verification' : 'not_evidenced';
  const [rationaleEn, rationaleFr] = met
    ? [`Contribution as ${names('en')} is confirmed on the record.`, `La contribution (${names('fr')}) est confirmée sur l’expérience.`]
    : claimed.length
      ? [`Contribution as ${names('en')} is recorded by the holder; it is not confirmed for the duration required.`, `La contribution (${names('fr')}) est déclarée ; elle n’est pas confirmée pour la durée requise.`]
      : relevant.length
        ? [`Related work exists, but no record states a contribution as ${names('en')}. A reviewer must check.`, `Un travail proche existe, mais aucune expérience n’indique la contribution (${names('fr')}). Une vérification humaine est requise.`]
        : ['No record supports this contribution.', 'Aucune expérience n’appuie cette contribution.'];
  if (!met) {
    gapsEn.push(claimed.length ? `Confirmation of contribution as ${names('en')} is needed.` : `No recorded contribution as ${names('en')}.`);
    gapsFr.push(claimed.length ? `La contribution (${names('fr')}) doit être confirmée.` : `Aucune contribution déclarée (${names('fr')}).`);
  }
  const used = claimed.length ? claimed : relevant;
  return {
    suggestedStatus: status,
    confidence: met ? 'independently_confirmed' : used.length ? 'self_declared' : 'none',
    evidenceRefs: refs.filter((r) => used.some((rec) => rec.id === r.refId)),
    rationaleEn,
    rationaleFr,
    gapsEn,
    gapsFr,
    qualifyingMonths: threshold ? confirmedMonths : undefined,
    assumptionsEn: claimedCalc.assumptionsEn,
    assumptionsFr: claimedCalc.assumptionsFr,
  };
}

export function recordAssessment(
  state: DemoState,
  actor: PersonaId,
  input: {
    assignmentId: string;
    submissionId: string;
    subjectId: string;
    criterionId: string;
    status: EvidenceAssessmentStatus;
    score?: number | null;
    rationale: string;
    evidenceRefs?: EvidenceReference[];
    isConsensus?: boolean;
    overrideOfAssessmentId?: string;
    overrideReason?: string;
  }
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, input.assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const assignment = findAssignment(state, input.assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  if (assessmentDeferred(state, assignment)) return { nextState: state, error: 'assessment_after_close' };
  const mutationBlock = assignmentMutationBlock(state, assignment, true);
  if (mutationBlock) return { nextState: state, error: mutationBlock };
  if (lacks(state, actor, assignment, 'assessment.record')) return refused(state);
  const evaluation = getEvaluationState(state);
  const submission = evaluation.submissions.find((s) => s.id === input.submissionId);
  if (!submission || submission.assignmentId !== assignment.id) {
    return { nextState: state, error: 'submission_not_found' };
  }
  if (assignment.status !== 'evaluation') return { nextState: state, error: 'evaluation_not_open' };
  if (!input.rationale.trim()) return { nextState: state, error: 'assessment_rationale_required' };
  // Whoever's evidence the text rests on is evaluated again first. The firm and vacant roles rest on the whole bid.
  if (
    subjectItems(state, assignment.id, submission.id, input.subjectId).some(
      (x) => unprovenStanding(state, x.item) && !reassessedUnderCurrentRule(assignment, `${submission.id}:${x.subject}`)
    )
  ) {
    return { nextState: state, error: 'reassessment_required' };
  }
  const rubric = getActiveRubric(assignment);
  if (!rubric || rubric.status !== 'approved') return { nextState: state, error: 'approved_rubric_required' };
  const criterion = rubric.criteria.find((c) => c.id === input.criterionId);
  if (!criterion) return { nextState: state, error: 'criterion_not_found' };

  const actorRole = getAssignmentRole(state, actor, assignment);
  if (!actorRole) return { nextState: state, error: 'assignment_not_authorized' };
  const member = getPanelMember(assignment, actor);
  if (member && member.status === 'recused') return { nextState: state, error: 'reviewer_recused' };
  if (member?.conflictDeclaration?.hasConflict) return { nextState: state, error: 'conflict_declared' };
  if (member && member.status !== 'replaced' && !member.conflictDeclaration && assignment.teamAudit?.length) {
    return { nextState: state, error: 'conflict_declaration_required' };
  }

  if (input.isConsensus) {
    if (!member || member.panelRole !== 'chair' || member.status !== 'assigned') {
      return { nextState: state, error: 'chair_required' };
    }
  } else {
    if (!member || member.status !== 'assigned' || !['evaluator', 'chair'].includes(member.panelRole)) {
      return { nextState: state, error: 'reviewer_not_assigned' };
    }
  }

  if (input.status === 'not_applicable' && !criterion.allowNotApplicable) {
    return { nextState: state, error: 'not_applicable_not_allowed' };
  }
  let score: number | null = null;
  if (!criterion.mandatory) {
    if (input.score !== undefined && input.score !== null) {
      if (!Number.isFinite(input.score) || input.score < 0 || input.score > criterion.maxPoints) {
        return { nextState: state, error: 'score_out_of_range' };
      }
      const cap = criterion.capPoints ?? criterion.maxPoints;
      score = Math.min(input.score, cap);
    }
  }
  if (input.overrideOfAssessmentId && (input.isConsensus || actorRole === 'chair') && !input.overrideReason?.trim()) {
    return { nextState: state, error: 'override_reason_required' };
  }

  const assessment: CriterionAssessment = {
    id: `assess-${input.submissionId}-${input.subjectId}-${input.criterionId}-${input.isConsensus ? 'consensus' : actor}-${evaluation.assessments.length + 1}`,
    assignmentId: assignment.id,
    submissionId: input.submissionId,
    rubricVersionId: rubric.id,
    subjectId: input.subjectId,
    criterionId: input.criterionId,
    reviewerId: input.isConsensus ? 'consensus' : actor,
    reviewerName: input.isConsensus ? 'Panel consensus (chair)' : getPerson(state, actor)?.fullName ?? actor,
    reviewerRole: input.isConsensus ? 'consensus' : (member?.panelRole ?? 'evaluator'),
    status: input.status,
    evidenceRefs: input.evidenceRefs ?? [],
    rationale: input.rationale.trim(),
    score,
    updatedAt: state.currentReferenceDate,
    overrideOfAssessmentId: input.overrideOfAssessmentId,
    overrideReason: input.overrideReason?.trim(),
    authorityNote: input.overrideReason?.trim() ? 'Recorded override with reason; prior assessment preserved.' : undefined,
    dependsOn: evidenceDependencies(state, assignment.id, input.submissionId, input.subjectId),
    standingSeen: standingSeen(state, assignment.id, input.submissionId, input.subjectId),
  };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      assessments: [...evaluation.assessments, assessment],
    }),
    data: { assessmentId: assessment.id },
  };
}

export function getAssessmentsFor(
  state: DemoState,
  submissionId: string,
  subjectId: string,
  criterionId: string,
  reviewerId: PersonaId | 'consensus',
  rubricVersionId?: string
): CriterionAssessment[] {
  return getEvaluationState(state).assessments.filter(
    (a) =>
      a.submissionId === submissionId &&
      a.subjectId === subjectId &&
      a.criterionId === criterionId &&
      a.reviewerId === reviewerId &&
      !a.memberKey &&
      (rubricVersionId === undefined || a.rubricVersionId === rubricVersionId)
  );
}

/** A certificate as evidence relies on it: who has verified it, and whether it is still valid. */
export const standingOf = (item: EvidenceSnapshotItem) => `${item.verificationSource}:${item.fields.validity}`;

export function currentStanding(state: DemoState, item: EvidenceSnapshotItem): string {
  const now = authorisedCredentials(state, item.ownerPersonId as Exclude<PersonaId, 'visitor'>, [item.refId]).find((c) => c.id === item.refId);
  return now ? `${now.verificationSource}:${now.validity}` : 'gone';
}

/** The evidence a note or assessment about this subject was written on. No subject: the whole assignment. */
function subjectItems(state: DemoState, assignmentId: string, submissionId?: string, subjectId?: string) {
  const assignment = findAssignment(state, assignmentId);
  const submissions = getEvaluationState(state).submissions.filter((s) => s.assignmentId === assignmentId);
  const chosen = submissionId ? submissions.filter((s) => s.id === submissionId) : getCurrentSubmissions(submissions, assignmentId);
  const entries = (assignment?.shortlist ?? []).filter(
    (e) => e.status !== 'withdrawn' && (!submissionId || submissionId === `shortlist-${assignmentId}-${e.personId}`)
  );
  const found = chosen.flatMap((s) =>
    s.nominees.flatMap((n) =>
      s.snapshot.items.filter((i) => i.key.startsWith(`${n.id}:`)).map((item) => ({ item, subject: n.id as string, personId: (n.personId ?? '') as string, roleId: n.roleId, viaPassport: false }))
    )
  ).concat(entries.flatMap((e) => e.snapshot.items.map((item) => ({ item, subject: e.personId as string, personId: e.personId as string, roleId: e.roleId, viaPassport: true }))));
  // The firm and vacant roles have no items of their own, so their text rests on the whole bid.
  const own = found.filter((x) => x.subject === subjectId);
  return own.length ? own : found;
}

export const dependencyReadable = (state: DemoState, assignmentId: string, d: EvidenceDependency) => {
  const item = { key: d.key, refId: d.refId, evidenceType: d.evidenceType, ownerPersonId: d.ownerPersonId, fields: {}, label: '', verificationSource: 'self_declared' } as unknown as EvidenceSnapshotItem;
  if (withdrawnKeys(state, assignmentId, d.roleId, [item]).size) return false;
  if (!d.viaPassport && fromPassport(d) && d.ownerPersonId === d.personId && nomineeRefused(state, assignmentId, d.personId, d.roleId)) return false;
  if (d.viaPassport) {
    // A record staying public does not keep it readable for an evaluation the holder has left.
    const assignment = findAssignment(state, assignmentId);
    const person = d.personId as Exclude<PersonaId, 'visitor'>;
    if (!assignment || !canRead(passportAccess(state, assignment, person, d.roleId))) return false;
    const rubric = getActiveRubric(assignment);
    if (rubric && !captureInstitutionalSnapshot(state, assignmentId, person, rubric.id, d.roleId).items.some((i) => i.refId === d.refId)) return false;
  }
  return !d.contribution || contributionPermitted(state, assignmentId, d.personId as Exclude<PersonaId, 'visitor'>, d.roleId, d.refId);
};

export const dependency = (item: EvidenceSnapshotItem, personId: string, roleId: string, viaPassport: boolean): EvidenceDependency => ({
  viaPassport,
  key: item.key,
  refId: item.refId,
  evidenceType: item.evidenceType,
  ownerPersonId: item.ownerPersonId,
  personId,
  roleId,
  contribution: Boolean(item.fields.contributionRoles?.length || item.fields.contributionDescription),
});

/**
 * Everything the text could rest on, including items that can no longer be read: text written before a
 * reassessment may repeat them, so it stays withheld. A fresh snapshot leaves them out.
 */
/**
 * Evidence behind removed entries and superseded bid versions. Assignment-wide text may speak of it,
 * so what is still readable when the text is written is recorded too, and withholds it if withdrawn later.
 */
export function retiredDependencies(state: DemoState, assignmentId: string): EvidenceDependency[] {
  const assignment = findAssignment(state, assignmentId);
  const submissions = getEvaluationState(state).submissions.filter((s) => s.assignmentId === assignmentId);
  const current = new Set(getCurrentSubmissions(submissions, assignmentId).map((s) => s.id));
  const superseded = submissions.filter((s) => !current.has(s.id)).flatMap((s) =>
    s.nominees.flatMap((n) =>
      s.snapshot.items.filter((i) => i.key.startsWith(`${n.id}:`)).map((i) => dependency(i, (n.personId ?? '') as string, n.roleId, false))
    )
  );
  const removed = [...(assignment?.removedShortlist ?? []), ...(assignment?.shortlist ?? []).filter((e) => e.status === 'withdrawn')].flatMap((e) =>
    [...[e.snapshot, ...(e.snapshotHistory ?? [])].flatMap((snap) => snap.items), ...(assignment?.teamEvaluations ?? []).filter((t) => t.memberKey === e.id).flatMap((t) => t.snapshot.items)].map((i) =>
      dependency(i, e.personId as string, e.roleId, true)
    )
  );
  return [...superseded, ...removed].flatMap((d) => {
    if (dependencyReadable(state, assignmentId, d)) return [d];
    const withoutContribution = { ...d, contribution: false };
    return d.contribution && dependencyReadable(state, assignmentId, withoutContribution) ? [withoutContribution] : [];
  });
}

export function evidenceDependencies(state: DemoState, assignmentId: string, submissionId?: string, subjectId?: string): EvidenceDependency[] | undefined {
  const own = subjectItems(state, assignmentId, submissionId, subjectId).map((x) => dependency(x.item, x.personId, x.roleId, x.viaPassport));
  const all = submissionId || subjectId ? own : [...own, ...retiredDependencies(state, assignmentId)];
  // Finding no items here does not show the text rested on none: the coarser check still applies.
  return all.length ? all : undefined;
}

/**
 * Whether stored text is to be withheld. Text that records what it rested on is judged on exactly that;
 * older text falls back to the coarser check by person and bid version.
 */
export const textWithheld = (state: DemoState, assignmentId: string, dependsOn: EvidenceDependency[] | undefined, legacy: () => boolean) =>
  dependsOn ? !dependsOn.every((d) => dependencyReadable(state, assignmentId, d)) : legacy();

function standingSeen(state: DemoState, assignmentId: string, submissionId: string, subjectId: string) {
  const seen: Record<string, string> = {};
  for (const { item } of subjectItems(state, assignmentId, submissionId, subjectId)) {
    if (item.evidenceType === 'credential') seen[item.refId] = currentStanding(state, item);
  }
  return seen;
}

/** True when a certificate this assessment rested on has changed standing since it was made. */
function restsOnChangedStanding(state: DemoState, assessment: CriterionAssessment): boolean {
  const credentials = subjectItems(state, assessment.assignmentId, assessment.submissionId, assessment.subjectId)
    .map((x) => x.item)
    .filter((i) => i.evidenceType === 'credential');
  if (!credentials.length) return false;
  const category = findAssignment(state, assessment.assignmentId)?.rubricVersions.flatMap((r) => r.criteria).find((c) => c.id === assessment.criterionId)?.category;
  const named = credentials.filter((i) => assessment.evidenceRefs.some((r) => r.refId === i.refId));
  // A qualification or registration decision that names no certificate may have rested on any of them.
  const relied = named.length ? named : category === 'qualification' || category === 'registration' ? credentials : [];
  return relied.some((i) => currentStanding(state, i) !== (assessment.standingSeen?.[i.refId] ?? standingOf(i)));
}

export function resolveAssessment(...args: Parameters<typeof storedAssessment>): ReturnType<typeof storedAssessment> {
  const [state, submissionId, subjectId] = args;
  const found = storedAssessment(...args);
  const assignmentId = found?.assignmentId;
  if (!found || !assignmentId) return found;
  // A stale result carries no score until a reviewer assesses the subject again.
  if (restsOnChangedStanding(state, found)) return undefined;
  if (!textWithheld(state, assignmentId, found.dependsOn, () => withdrawnSubjects(state, assignmentId).covers(submissionId, subjectId))) return found;
  return withheldAssessment(found);
}

function storedAssessment(
  state: DemoState,
  submissionId: string,
  subjectId: string,
  criterionId: string,
  scope: PersonaId | 'consensus' | 'auto',
  rubricVersionId?: string
): CriterionAssessment | undefined {
  const all = getEvaluationState(state).assessments.filter(
    (a) =>
      a.submissionId === submissionId &&
      a.subjectId === subjectId &&
      a.criterionId === criterionId &&
      !a.memberKey &&
      (rubricVersionId === undefined || a.rubricVersionId === rubricVersionId)
  );
  if (!all.length) return undefined;
  if (scope !== 'auto') {
    const matching = all.filter((a) => a.reviewerId === scope);
    return matching[matching.length - 1];
  }
  const consensus = all.filter((a) => a.reviewerId === 'consensus');
  if (consensus.length) return consensus[consensus.length - 1];
  const reviewers = Array.from(new Set(all.map((a) => a.reviewerId)));
  if (reviewers.length === 1) return all[all.length - 1];
  return all[all.length - 1];
}

export function recordInstitutionalAssessment(
  state: DemoState,
  actor: PersonaId,
  input: {
    assignmentId: string;
    submissionId?: string;
    subjectId: string;
    criterionId: string;
    status: EvidenceAssessmentStatus;
    score?: number | null;
    rationale: string;
    evidenceRefs?: EvidenceReference[];
    isConsensus?: boolean;
    overrideOfAssessmentId?: string;
    overrideReason?: string;
  }
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, input.assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const assignment = findAssignment(state, input.assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const mutationBlock = assignmentMutationBlock(state, assignment, true);
  if (mutationBlock) return { nextState: state, error: mutationBlock };
  const workspaceType = getAssignmentWorkspaceType(state, assignment);
  if (workspaceType === 'procurement') {
    return recordAssessment(state, actor, {
      assignmentId: input.assignmentId,
      submissionId: input.submissionId ?? `shortlist-${assignment.id}-${input.subjectId}`,
      subjectId: input.subjectId,
      criterionId: input.criterionId,
      status: input.status,
      score: input.score,
      rationale: input.rationale,
      evidenceRefs: input.evidenceRefs,
      isConsensus: input.isConsensus,
      overrideOfAssessmentId: input.overrideOfAssessmentId,
      overrideReason: input.overrideReason,
    });
  }
  if (assignment.status !== 'evaluation') return { nextState: state, error: 'evaluation_not_open' };
  if (!input.rationale.trim()) return { nextState: state, error: 'assessment_rationale_required' };
  const rubric = getActiveRubric(assignment);
  if (!rubric || rubric.status !== 'approved') return { nextState: state, error: 'approved_rubric_required' };
  const criterion = rubric.criteria.find((c) => c.id === input.criterionId);
  if (!criterion) return { nextState: state, error: 'criterion_not_found' };
  const role = getAssignmentRole(state, actor, assignment);
  if (!role) return { nextState: state, error: 'assignment_not_authorized' };
  if (!hasInstitutionalPermissionRaw(state, actor, assignment.buyerOrgId, 'assessment.record')) {
    return { nextState: state, error: 'assessment_permission_required' };
  }
  const reviewer = getPanelMember(assignment, actor);
  if (reviewer && reviewer.status !== 'replaced') {
    if (reviewer.status === 'recused') return { nextState: state, error: 'reviewer_recused' };
    // Team evaluations require a declaration on every route; earlier seeded journeys keep their behaviour.
    if (!reviewer.conflictDeclaration && assignment.teamAudit?.length) return { nextState: state, error: 'conflict_declaration_required' };
    if (reviewer.conflictDeclaration?.hasConflict) return { nextState: state, error: 'reviewer_conflict' };
  }
  const entry = (assignment.shortlist ?? []).find(
    (e) => e.personId === input.subjectId && e.status !== 'withdrawn'
  );
  if (!entry) return { nextState: state, error: 'shortlist_candidate_not_found' };
  // The person may hold more than one position, so every active entry of theirs is checked.
  const entries = (assignment.shortlist ?? []).filter((e) => e.personId === input.subjectId && e.status !== 'withdrawn');
  if (entries.some((e) => e.snapshot.items.some((i) => unprovenStanding(state, i)) && !reassessedUnderCurrentRule(assignment, e.id))) {
    return { nextState: state, error: 'reassessment_required' };
  }
  if (input.status === 'not_applicable' && !criterion.allowNotApplicable) {
    return { nextState: state, error: 'not_applicable_not_allowed' };
  }
  let score: number | null = null;
  if (!criterion.mandatory) {
    if (input.score !== undefined && input.score !== null) {
      if (
        !Number.isFinite(input.score) ||
        input.score < 0 ||
        input.score > criterion.maxPoints
      ) {
        return { nextState: state, error: 'score_out_of_range' };
      }
      score = Math.min(input.score, criterion.capPoints ?? criterion.maxPoints);
    }
  }
  const evaluation = getEvaluationState(state);
  const submissionId = `shortlist-${assignment.id}-${entry.personId}`;
  const member = getPanelMember(assignment, actor);
  const assessment: CriterionAssessment = {
    id: `assess-${submissionId}-${entry.personId}-${criterion.id}-${actor}-${evaluation.assessments.length + 1}`,
    assignmentId: assignment.id,
    submissionId,
    rubricVersionId: rubric.id,
    subjectId: entry.personId,
    criterionId: criterion.id,
    reviewerId: actor,
    reviewerName: getPerson(state, actor)?.fullName ?? actor,
    reviewerRole:
      member?.panelRole ??
      (role === 'approver' ? 'approver' : role === 'evaluator' ? 'evaluator' : 'chair'),
    status: input.status,
    evidenceRefs: input.evidenceRefs ?? [],
    rationale: input.rationale.trim(),
    score,
    updatedAt: state.currentReferenceDate,
    overrideOfAssessmentId: input.overrideOfAssessmentId,
    overrideReason: input.overrideReason?.trim(),
    dependsOn: evidenceDependencies(state, assignment.id, submissionId, entry.personId),
    standingSeen: standingSeen(state, assignment.id, submissionId, entry.personId),
  };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      assessments: [...evaluation.assessments, assessment],
    }),
    data: { assessmentId: assessment.id },
  };
}

export function recordFinalDecision(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  decision: FinalDecision['decision'],
  reason: string,
  authorityNote: string
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const mutationBlock = assignmentMutationBlock(state, assignment, true);
  if (mutationBlock) return { nextState: state, error: mutationBlock };
  const member = getAssignedPanelMember(assignment, actor, ['approver']);
  const institutionalApprover =
    getAssignmentWorkspaceType(state, assignment) !== 'procurement' &&
    hasInstitutionalPermissionRaw(state, actor, assignment.buyerOrgId, 'decision.record');
  if (!member && !institutionalApprover) return { nextState: state, error: 'approver_required' };
  if (lacks(state, actor, assignment, 'decision.record')) return refused(state);
  if (assignment.status !== 'approval') return { nextState: state, error: 'assignment_not_in_approval' };
  if (!reason.trim() || !authorityNote.trim()) return { nextState: state, error: 'decision_reason_required' };
  const evaluation = getEvaluationState(state);
  const record: FinalDecision = {
    id: `decision-${assignmentId}-${assignment.decisions.length + 1}`,
    assignmentId,
    decision,
    reason: reason.trim(),
    decidedByPersonId: actor,
    decidedByName: getPerson(state, actor)?.fullName ?? actor,
    decidedAt: state.currentReferenceDate,
    authorityNote: authorityNote.trim(),
    dependsOn: evidenceDependencies(state, assignmentId),
    isHumanAction: true,
  };
  const nextAssignment: AssignmentRecord = {
    ...assignment,
    updatedAt: state.currentReferenceDate,
    decisions: [...assignment.decisions, record],
  };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      assignments: evaluation.assignments.map((a) => (a.id === assignmentId ? nextAssignment : a)),
    }),
    data: { decisionId: record.id },
  };
}

export function requestClarification(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  submissionId: string,
  question: string,
  scope: Clarification['scope'] = 'evidence',
  nominationId?: string
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const mutationBlock = assignmentMutationBlock(state, assignment, true);
  if (mutationBlock) return { nextState: state, error: mutationBlock };
  const role = getAssignmentRole(state, actor, assignment);
  if ((!['owner', 'chair'].includes(role ?? '')) && !actsByDelegation(state, actor, assignment, role)) return { nextState: state, error: 'assignment_not_authorized' };
  if (lacks(state, actor, assignment, 'clarification.request')) return refused(state);
  if (!question.trim()) return { nextState: state, error: 'clarification_question_required' };
  const evaluation = getEvaluationState(state);
  const submission = evaluation.submissions.find((s) => s.id === submissionId && s.assignmentId === assignmentId);
  if (!submission) return { nextState: state, error: 'submission_not_found' };
  const allowed = assignment.rules.clarificationsAllowed && state.currentReferenceDate <= assignment.clarificationDeadline;
  if (!allowed) {
    return { nextState: state, error: 'clarification_window_closed' };
  }
  const clarification = {
    id: `clarify-${assignmentId}-${assignment.clarifications.length + 1}`,
    assignmentId,
    submissionId,
    nominationId,
    scope,
    question: question.trim(),
    requestedByPersonId: actor,
    requestedAt: state.currentReferenceDate,
    allowed: true,
    ruleReasonEn: 'Clarification is permitted through the authorised channel and preserves the original submission.',
    ruleReasonFr: 'La demande de précision est autorisée par le canal prévu et conserve la soumission originale.',
    status: 'requested' as const,
    preservesOriginal: true,
  };
  const nextAssignment: AssignmentRecord = {
    ...assignment,
    clarifications: [...assignment.clarifications, clarification],
    updatedAt: state.currentReferenceDate,
  };
  const nextSubmissions = evaluation.submissions.map((s) =>
    s.id === submissionId ? { ...s, clarificationIds: [...s.clarificationIds, clarification.id] } : s
  );
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      assignments: evaluation.assignments.map((a) => (a.id === assignmentId ? nextAssignment : a)),
      submissions: nextSubmissions,
    }),
    data: { clarificationId: clarification.id },
  };
}

export function respondToClarification(
  state: DemoState,
  actor: PersonaId,
  clarificationId: string,
  responseText: string
): EvaluationResult {
  const evaluation = getEvaluationState(state);
  let found: { assignment: AssignmentRecord; clarification: AssignmentRecord['clarifications'][number] } | null = null;
  for (const assignment of evaluation.assignments) {
    const clarification = assignment.clarifications.find((c) => c.id === clarificationId);
    if (clarification) {
      found = { assignment, clarification };
      break;
    }
  }
  if (!found) return { nextState: state, error: 'clarification_not_found' };
  const { assignment, clarification } = found;
  if (clarification.status !== 'requested') return { nextState: state, error: 'clarification_not_open' };
  if (!responseText.trim()) return { nextState: state, error: 'clarification_response_required' };
  const submission = evaluation.submissions.find((s) => s.id === clarification.submissionId);
  if (!submission) return { nextState: state, error: 'submission_not_found' };
  const person = getPerson(state, actor);
  const isBidderPersona = person?.partnerOrgId === submission.bidderOrgId;
  if (!isBidderPersona) return { nextState: state, error: 'clarification_respondent_not_authorized' };
  if (lacksBidAccess(state, actor, submission.bidderOrgId)) return refused(state);
  const nextAssignment: AssignmentRecord = {
    ...assignment,
    clarifications: assignment.clarifications.map((c) =>
      c.id === clarificationId
        ? {
            ...c,
            status: 'responded',
            responseText: responseText.trim(),
            respondedByPersonId: actor,
            respondedAt: state.currentReferenceDate,
            preservesOriginal: true,
          }
        : c
    ),
  };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      assignments: evaluation.assignments.map((a) => (a.id === assignment.id ? nextAssignment : a)),
    }),
  };
}

export function closeClarification(
  state: DemoState,
  actor: PersonaId,
  clarificationId: string
): EvaluationResult {
  const evaluation = getEvaluationState(state);
  for (const assignment of evaluation.assignments) {
    const clarification = assignment.clarifications.find((c) => c.id === clarificationId);
    if (!clarification) continue;
    const conflicted = conflictBlock(state, actor, assignment.id);
    if (conflicted) return { nextState: state, error: conflicted };
    const role = getAssignmentRole(state, actor, assignment);
    if ((role !== 'owner' && role !== 'chair') && !actsByDelegation(state, actor, assignment, role)) return { nextState: state, error: 'assignment_not_authorized' };
    if (lacks(state, actor, assignment, 'clarification.manage')) return refused(state);
    if (clarification.status === 'closed') return { nextState: state, error: 'unchanged' };
    const nextAssignment: AssignmentRecord = {
      ...assignment,
      clarifications: assignment.clarifications.map((c) =>
        c.id === clarificationId ? { ...c, status: 'closed' } : c
      ),
    };
    return {
      nextState: withEvaluation(state, {
        ...evaluation,
        assignments: evaluation.assignments.map((a) => (a.id === assignment.id ? nextAssignment : a)),
      }),
    };
  }
  return { nextState: state, error: 'clarification_not_found' };
}

function createEvidenceRequestRecord(
  state: DemoState,
  input: Omit<EvaluationEvidenceRequest, 'id' | 'createdAt' | 'status'>
): EvaluationEvidenceRequest {
  const evaluation = getEvaluationState(state);
  return {
    ...input,
    id: `evreq-${evaluation.evidenceRequests.length + 1}`,
    createdAt: state.currentReferenceDate,
    status: 'pending',
  };
}

export function requestCandidateEvidence(
  state: DemoState,
  actor: PersonaId,
  input: {
    assignmentId: string;
    submissionId?: string;
    nominationId?: string;
    targetPersonId: Exclude<PersonaId, 'visitor'>;
    criterionLabel: string;
    question: string;
    requestedByOrg?: string;
  }
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, input.assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const assignment = findAssignment(state, input.assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const mutationBlock = assignmentMutationBlock(state, assignment);
  if (mutationBlock) return { nextState: state, error: mutationBlock };
  if (!state.people[input.targetPersonId] || !input.question.trim() || !input.criterionLabel.trim()) {
    return { nextState: state, error: 'evidence_request_fields_required' };
  }
  const buyerRole = getAssignmentRole(state, actor, assignment);
  const evaluation = getEvaluationState(state);
  const owned = evaluation.bidExercises.find(
    (e) => e.assignmentId === input.assignmentId && e.ownerPersonId === actor
  );
  if (!buyerRole && !owned) return { nextState: state, error: 'assignment_not_authorized' };
  // Each capacity needs its own permission; holding both never skips the check.
  const asBuyer = Boolean(buyerRole) && !lacks(state, actor, assignment, 'clarification.request');
  const asBidder = Boolean(owned) && !lacksBidAccess(state, actor, owned!.bidderOrgId);
  if (!asBuyer && !asBidder) return refused(state);
  if (!asBuyer && owned && firmExerciseClosed(state, owned.id)) return { nextState: state, error: 'assignment_closed' };
  const requestedByOrg = input.requestedByOrg ??
    (asBuyer ? state.organisations.find((o) => o.id === assignment.buyerOrgId)?.name ?? 'Buyer organisation' : getPerson(state, actor)?.fullName ?? 'Bid team');
  const record = createEvidenceRequestRecord(state, {
    assignmentId: input.assignmentId,
    submissionId: input.submissionId,
    nominationId: input.nominationId,
    targetPersonId: input.targetPersonId,
    requestedByPersonId: actor,
    requestedByName: getPerson(state, actor)?.fullName ?? actor,
    requestedByOrg,
    criterionLabel: input.criterionLabel.trim(),
    question: input.question.trim(),
  });
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      evidenceRequests: [...evaluation.evidenceRequests, record],
    }),
    data: { requestId: record.id },
  };
}

export function respondToEvidenceRequest(
  state: DemoState,
  actor: PersonaId,
  requestId: string,
  decision: 'responded' | 'declined',
  responseText: string
): EvaluationResult {
  const evaluation = getEvaluationState(state);
  const request = evaluation.evidenceRequests.find((r) => r.id === requestId);
  if (!request) return { nextState: state, error: 'evidence_request_not_found' };
  if (request.targetPersonId !== actor) return { nextState: state, error: 'evidence_request_not_authorized' };
  if (request.status !== 'pending') return { nextState: state, error: 'unchanged' };
  if (!responseText.trim() && decision === 'responded') {
    return { nextState: state, error: 'evidence_request_response_required' };
  }
  const nextRequests = evaluation.evidenceRequests.map((r) =>
    r.id === requestId
      ? {
          ...r,
          status: decision,
          responseText: responseText.trim(),
          respondedAt: state.currentReferenceDate,
        }
      : r
  );
  return {
    nextState: withEvaluation(state, { ...evaluation, evidenceRequests: nextRequests }),
  };
}

export function respondToCandidateShare(
  state: DemoState,
  actor: PersonaId,
  shareId: string,
  decision: 'granted' | 'declined'
): EvaluationResult {
  const evaluation = getEvaluationState(state);
  const share = evaluation.candidateShares.find((s) => s.id === shareId);
  if (!share) return { nextState: state, error: 'share_not_found' };
  if (share.personId !== actor) return { nextState: state, error: 'share_not_authorized' };
  if (share.status !== 'requested') return { nextState: state, error: 'unchanged' };
  const nextShares = [
    ...evaluation.candidateShares.filter((s) => s.id !== shareId),
    { ...share, status: decision, respondedAt: state.currentReferenceDate },
  ];
  return {
    nextState: withEvaluation(state, { ...evaluation, candidateShares: nextShares }),
  };
}

/** The person ends a share they granted. Snapshots already captured stay as the historical record. */
export function revokeCandidateShare(state: DemoState, actor: PersonaId, shareId: string): EvaluationResult {
  const evaluation = getEvaluationState(state);
  const share = evaluation.candidateShares.find((s) => s.id === shareId);
  if (!share) return { nextState: state, error: 'share_not_found' };
  if (share.personId !== actor) return { nextState: state, error: 'share_not_authorized' };
  if (share.status !== 'granted') return { nextState: state, error: 'unchanged' };
  const covered = (s: CandidateShare) =>
    s.assignmentId === share.assignmentId && s.personId === actor && s.status === 'granted' && (s.roleId === share.roleId || !s.roleId || !share.roleId);
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      // Withdrawing ends every grant for that position, not only the one clicked. Other positions keep theirs.
      candidateShares: [
        ...evaluation.candidateShares.filter((s) => !covered(s)),
        ...evaluation.candidateShares.filter(covered).map((s) => ({ ...s, status: 'revoked' as const, respondedAt: state.currentReferenceDate })),
      ],
    }),
  };
}

export function listCandidateEvaluationRequests(state: DemoState, personId: PersonaId) {
  const evaluation = getEvaluationState(state);
  return {
    shares: evaluation.candidateShares.filter((s) => s.personId === personId),
    evidenceRequests: evaluation.evidenceRequests.filter((r) => r.targetPersonId === personId),
  };
}

/** The permitted Passport fields of one record, with what has been confirmed about them. */
export function snapshotRecordFields(state: DemoState, record: WorkRecord, includeContribution?: boolean): EvidenceSnapshotItem['fields'] {
  const version = versionForViewer(state, record, includeContribution);
  const confirmations = currentConfirmations(state, record).filter((a) => sourceOf(a) !== 'document_supplied');
  const contributionShown = version.contributionRole !== undefined || version.contributionDescription !== undefined;
  const confirmedFields = [...new Set(confirmations.flatMap((a) => confirmedFieldsOf(a, state)))].filter(
    (f) => contributionShown || (f !== 'contributionRoles' && f !== 'contributionDescription')
  );
  const confirmedRoles = rolesOf(version).filter((r) => confirmations.some((a) => a.confirmedRoles?.includes(r)));
  return {
    roleTitle: version.roleTitle,
    organisationName: version.organisationName,
    startDate: version.startDate,
    endDate: version.endDate,
    isOngoing: version.isOngoing,
    sector: version.sector,
    description: version.description,
    skills: version.skills,
    engagementType: version.engagementType,
    contributionRoles: rolesOf(version),
    contributionDescription: version.contributionDescription,
    confirmedFields,
    confirmedRoles,
    datesVouched: datesConfirmedOn(state, record),
    backingIds: independentConfirmations(state, record).map((a) => a.id),
    vouchedRoles: confirmedRoles.filter((r) => independentConfirmations(state, record).some((a) => a.confirmedRoles?.includes(r))),
    sources: [...new Set(confirmations.map(sourceOf))],
  };
}

function buildEvidenceSnapshotItems(
  state: DemoState,
  assignmentId: string,
  nominees: Nominee[]
): EvidenceSnapshotItem[] {
  const items: EvidenceSnapshotItem[] = [];
  for (const nominee of nominees) {
    if (nominee.status === 'replaced' || nominee.status === 'withdrawn') continue;
    const evidence = getNomineeEvidence(state, assignmentId, nominee);
    for (const record of evidence.records) {
      const version = getActiveVersion(record);
      const grant = nominee.personId ? getGrantedShare(state, assignmentId, nominee.personId, nominee.roleId) : undefined;
      items.push({
        key: `${nominee.id}:work_record:${record.id}`,
        evidenceType: 'work_passport_record',
        refId: record.id,
        ownerPersonId: record.ownerId,
        versionId: version.versionId,
        label: `${nominee.displayName} — ${version.roleTitle} @ ${version.organisationName}`,
        capturedAt: state.currentReferenceDate,
        verificationSource: evidenceConfidenceForRecord(state, record),
        scope: grant?.recordIds.includes(record.id)
          ? 'Assignment-specific share grant'
          : 'Public Work Passport field (permitted purpose)',
        fields: snapshotRecordFields(state, record, grant?.includesContribution),
      });
    }
    if (nominee.personId && !nomineeRefused(state, assignmentId, nominee.personId, nominee.roleId)) {
      const grant = getGrantedShare(state, assignmentId, nominee.personId, nominee.roleId);
      for (const credential of authorisedCredentials(state, nominee.personId, grant?.credentialIds)) {
        items.push(credentialSnapshotItem(state, nominee.id, nominee.displayName, nominee.personId, credential));
      }
    }
    for (const doc of nominee.submittedDocs) {
      items.push({
        key: `${nominee.id}:document:${doc.id}`,
        evidenceType: nominee.hasWorkPassport ? 'submission_document' : 'alternative_evidence',
        refId: doc.id,
        ownerPersonId: nominee.personId,
        label: `${nominee.displayName} — ${doc.title}`,
        capturedAt: state.currentReferenceDate,
        verificationSource: doc.verificationStatus,
        scope: 'Submitted bid document (immutable snapshot)',
        fields: { title: doc.title, issuedDate: doc.issuedAt },
      });
    }
  }
  return items;
}

/** How many Work Passport items a submission to this buyer would actually carry for a person. */
export function buyerEvidenceCount(state: DemoState, assignmentId: string, roleId: string, personId: Exclude<PersonaId, 'visitor'>): number {
  return buildEvidenceSnapshotItems(state, assignmentId, [{ id: 'probe', roleId, displayName: '', personId, hasWorkPassport: true, status: 'nominated', submittedDocs: [] }]).length;
}

function buildSnapshot(
  state: DemoState,
  assignment: AssignmentRecord,
  nominees: Nominee[],
  rubricVersionId: string
): EvidenceSnapshot {
  const rubric = assignment.rubricVersions.find((r) => r.id === rubricVersionId);
  return {
    capturedAt: state.currentReferenceDate,
    rubricVersionId: rubric?.id ?? rubricVersionId,
    items: buildEvidenceSnapshotItems(state, assignment.id, nominees),
  };
}

function completenessChecksFor(
  exercise: BidExercise,
  rubric: RubricVersion | undefined
): BidSubmission['completenessChecks'] {
  const selected = exercise.nominees.filter((n) => n.status !== 'replaced');
  const roleIds = rubric?.roles.filter((r) => r.kind === 'expert').map((r) => r.id) ?? [];
  const missingRoles = roleIds.filter((roleId) => !selected.some((n) => n.roleId === roleId && n.displayName.trim()));
  const firmDocs = selected.flatMap((n) => n.submittedDocs);
  return [
    {
      id: 'checks-nominees',
      labelEn: 'All expert roles have an active nominee',
      labelFr: 'Tous les rôles d’expert ont un candidat actif',
      complete: missingRoles.length === 0 && selected.length > 0,
      mandatory: true,
      noteEn: missingRoles.length ? `Vacant roles: ${missingRoles.join(', ')}` : 'All roles covered.',
      noteFr: missingRoles.length ? `Rôles vacants : ${missingRoles.join(', ')}` : 'Tous les rôles sont couverts.',
    },
    {
      id: 'checks-methodology',
      labelEn: 'Methodology and work plan documents attached',
      labelFr: 'Documents de méthodologie et de plan de travail joints',
      complete: firmDocs.some((d) => d.docType === 'methodology') && firmDocs.some((d) => d.docType === 'work_plan'),
      mandatory: true,
      noteEn: 'Firm and proposal documents are checked separately from passport evidence.',
      noteFr: 'Les documents du cabinet et de la proposition sont contrôlés séparément des passeports.',
    },
    {
      id: 'checks-evidence',
      labelEn: 'Nominee evidence gaps identified',
      labelFr: 'Lacunes de preuves des candidats identifiées',
      complete: selected.every((n) => n.hasWorkPassport || Boolean(n.alternativeEvidenceNote) || n.submittedDocs.length > 0),
      mandatory: false,
      noteEn: 'Missing documents are recorded as evidence gaps; a human reviewer applies mandatory submission rules.',
      noteFr: 'Les documents manquants sont consignés comme lacunes ; un évaluateur applique les règles obligatoires.',
    },
  ];
}

export function getBidderExercisesForViewer(state: DemoState, viewerId: PersonaId): BidExercise[] {
  const person = getPerson(state, viewerId);
  if (!person?.partnerOrgId || !isAccountActive(state, viewerId)) return [];
  return getEvaluationState(state).bidExercises.filter(
    (e) => (e.bidderOrgId === person.partnerOrgId || e.ownerPersonId === viewerId) && canAccessBidExercise(state, viewerId, e) && mayReadBid(state, viewerId, e.bidderOrgId)
  );
}

/** Firm staff read a bid only with bid preparation or readiness access. */
function mayReadBid(state: DemoState, viewerId: PersonaId, orgId: string) {
  const held = (state.institutional?.memberships ?? []).filter((m) => m.personId === viewerId && m.orgId === orgId);
  return !held.length || held.some((m) => m.permissions.includes('bid.prepare') || m.permissions.includes('readiness.view'));
}

export function canAccessBidExercise(state: DemoState, viewerId: PersonaId, exercise: BidExercise): boolean {
  const person = getPerson(state, viewerId);
  if (!person || !isAccountActive(state, viewerId) || isOperatorPersona(viewerId)) return false;
  if (membershipEnded(state, viewerId, exercise.bidderOrgId)) return false;
  return exercise.ownerPersonId === viewerId || (Boolean(person.partnerOrgId) && person.partnerOrgId === exercise.bidderOrgId);
}

/** A member of the bidding firm needs bid preparation access to change its bid. */
const lacksBidAccess = (state: DemoState, actor: PersonaId, orgId: string) =>
  (state.institutional?.memberships ?? []).some((m) => m.personId === actor && m.orgId === orgId) &&
  !hasInstitutionalPermissionRaw(state, actor, orgId, 'bid.prepare');

export function createBidExercise(
  state: DemoState,
  actor: PersonaId,
  input: { assignmentId: string; titleEn?: string; titleFr?: string }
): EvaluationResult {
  const person = getPerson(state, actor);
  if (!person?.partnerOrgId || !isAccountActive(state, actor)) {
    return { nextState: state, error: 'partner_workspace_required' };
  }
  if (lacksBidAccess(state, actor, person.partnerOrgId)) return refused(state);
  const assignment = findAssignment(state, input.assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  if (!['approved', 'receiving_submissions'].includes(assignment.status)) {
    return { nextState: state, error: 'assignment_not_open_for_bids' };
  }
  const rubric = getActiveRubric(assignment);
  if (!rubric || rubric.status !== 'approved') return { nextState: state, error: 'approved_rubric_required' };
  const evaluation = getEvaluationState(state);
  const org = state.organisations.find((o) => o.id === person.partnerOrgId);
  const exercise: BidExercise = {
    id: `bidex-${evaluation.bidExercises.length + 1}`,
    assignmentId: assignment.id,
    bidderOrgId: org?.id ?? person.partnerOrgId,
    bidderNameEn: org?.name ?? 'Bid team',
    bidderNameFr: org?.name ?? 'Équipe de soumission',
    ownerPersonId: actor,
    titleEn: input.titleEn ?? `Bid preparation — ${assignment.reference}`,
    titleFr: input.titleFr ?? `Préparation de l’offre — ${assignment.reference}`,
    status: 'preparing',
    createdAt: state.currentReferenceDate,
    updatedAt: state.currentReferenceDate,
    internalNotes: '',
    nominees: [],
    alternatives: [],
    clarifications: [],
  };
  return {
    nextState: withEvaluation(state, { ...evaluation, bidExercises: [...evaluation.bidExercises, exercise] }),
    data: { exerciseId: exercise.id },
  };
}

export function addExerciseNominee(
  state: DemoState,
  actor: PersonaId,
  exerciseId: string,
  input: {
    roleId: string;
    displayName: string;
    personId?: Exclude<PersonaId, 'visitor'>;
    hasWorkPassport?: boolean;
    alternativeEvidenceNote?: string;
    internalNote?: string;
    submittedDocs?: EvidenceDocument[];
    list?: 'nominees' | 'alternatives';
  }
): EvaluationResult {
  const evaluation = getEvaluationState(state);
  const exercise = evaluation.bidExercises.find((e) => e.id === exerciseId);
  if (!exercise) return { nextState: state, error: 'exercise_not_found' };
  if (!canAccessBidExercise(state, actor, exercise)) return { nextState: state, error: 'bid_not_authorized' };
  if (lacksBidAccess(state, actor, exercise.bidderOrgId)) return refused(state);
  if (firmExerciseClosed(state, exerciseId)) return { nextState: state, error: 'assignment_closed' };
  if (exercise.status === 'submitted') return { nextState: state, error: 'bid_already_submitted' };
  const assignment = findAssignment(state, exercise.assignmentId);
  const rubric = assignment ? getActiveRubric(assignment) : undefined;
  if (!rubric?.roles.some((r) => r.id === input.roleId)) return { nextState: state, error: 'role_not_found' };
  if (!input.displayName.trim()) return { nextState: state, error: 'nominee_name_required' };
  const hasWorkPassport = input.hasWorkPassport ?? false;
  const nominee: BidExerciseNominee = {
    id: `exnom-${exerciseId}-${exercise.nominees.length + exercise.alternatives.length + 1}`,
    roleId: input.roleId,
    displayName: input.displayName.trim(),
    personId: input.personId,
    hasWorkPassport,
    status: input.list === 'alternatives' ? 'alternative' : 'selected',
    alternativeEvidenceNote: input.alternativeEvidenceNote,
    internalNote: input.internalNote,
    submittedDocs: input.submittedDocs ?? [],
  };
  const nextExercise: BidExercise = {
    ...exercise,
    updatedAt: state.currentReferenceDate,
    nominees: input.list === 'alternatives' ? exercise.nominees : [...exercise.nominees, nominee],
    alternatives: input.list === 'alternatives' ? [...exercise.alternatives, nominee] : exercise.alternatives,
  };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      bidExercises: evaluation.bidExercises.map((e) => (e.id === exerciseId ? nextExercise : e)),
    }),
    data: { nomineeId: nominee.id },
  };
}

export function replaceExerciseNominee(
  state: DemoState,
  actor: PersonaId,
  exerciseId: string,
  oldNomineeId: string,
  replacement: {
    displayName: string;
    personId?: Exclude<PersonaId, 'visitor'>;
    hasWorkPassport?: boolean;
    alternativeEvidenceNote?: string;
    internalNote?: string;
    submittedDocs?: EvidenceDocument[];
  }
): EvaluationResult {
  const evaluation = getEvaluationState(state);
  const exercise = evaluation.bidExercises.find((e) => e.id === exerciseId);
  if (!exercise) return { nextState: state, error: 'exercise_not_found' };
  if (!canAccessBidExercise(state, actor, exercise)) return { nextState: state, error: 'bid_not_authorized' };
  if (lacksBidAccess(state, actor, exercise.bidderOrgId)) return refused(state);
  if (firmExerciseClosed(state, exerciseId)) return { nextState: state, error: 'assignment_closed' };
  if (exercise.status === 'submitted') return { nextState: state, error: 'replacement_after_submission_blocked' };
  const old = exercise.nominees.find((n) => n.id === oldNomineeId && n.status !== 'replaced');
  if (!old) return { nextState: state, error: 'nominee_not_found' };
  if (!replacement.displayName.trim()) return { nextState: state, error: 'nominee_name_required' };
  const newNominee: BidExerciseNominee = {
    id: `exnom-${exerciseId}-${exercise.nominees.length + 1}`,
    roleId: old.roleId,
    displayName: replacement.displayName.trim(),
    personId: replacement.personId,
    hasWorkPassport: replacement.hasWorkPassport ?? false,
    status: 'selected',
    alternativeEvidenceNote: replacement.alternativeEvidenceNote,
    internalNote: replacement.internalNote,
    submittedDocs: replacement.submittedDocs ?? [],
  };
  const nextExercise: BidExercise = {
    ...exercise,
    updatedAt: state.currentReferenceDate,
    nominees: [...exercise.nominees.map((n) => (n.id === oldNomineeId ? { ...n, status: 'replaced' as const } : n)), newNominee],
  };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      bidExercises: evaluation.bidExercises.map((e) => (e.id === exerciseId ? nextExercise : e)),
    }),
    data: { nomineeId: newNominee.id },
  };
}

export function sendNomineeClarification(
  state: DemoState,
  actor: PersonaId,
  exerciseId: string,
  nomineeId: string,
  question: string
): EvaluationResult {
  const evaluation = getEvaluationState(state);
  const exercise = evaluation.bidExercises.find((e) => e.id === exerciseId);
  if (!exercise) return { nextState: state, error: 'exercise_not_found' };
  if (!canAccessBidExercise(state, actor, exercise)) return { nextState: state, error: 'bid_not_authorized' };
  if (lacksBidAccess(state, actor, exercise.bidderOrgId)) return refused(state);
  if (firmExerciseClosed(state, exerciseId)) return { nextState: state, error: 'assignment_closed' };
  if (exercise.status === 'submitted') return { nextState: state, error: 'bid_already_submitted' };
  if (!question.trim()) return { nextState: state, error: 'clarification_question_required' };
  const nominee = exercise.nominees.find((n) => n.id === nomineeId);
  if (!nominee) return { nextState: state, error: 'nominee_not_found' };
  const assignment = findAssignment(state, exercise.assignmentId);
  const rubric = assignment ? getActiveRubric(assignment) : undefined;
  const role = rubric?.roles.find((r) => r.id === nominee.roleId);
  const clarification = {
    id: `nomcl-${exerciseId}-${exercise.clarifications.length + 1}`,
    exerciseId,
    nomineeId,
    question: question.trim(),
    sentAt: state.currentReferenceDate,
    status: 'sent' as const,
  };
  const nextExercise: BidExercise = {
    ...exercise,
    updatedAt: state.currentReferenceDate,
    clarifications: [...exercise.clarifications, clarification],
  };
  const nextState = withEvaluation(state, {
    ...evaluation,
    bidExercises: evaluation.bidExercises.map((e) => (e.id === exerciseId ? nextExercise : e)),
  });
  if (nominee.personId) {
    const reqResult = requestCandidateEvidence(nextState, actor, {
      assignmentId: exercise.assignmentId,
      nominationId: nomineeId,
      targetPersonId: nominee.personId,
      criterionLabel: role?.titleEn ?? nominee.roleId,
      question: question.trim(),
      requestedByOrg: exercise.bidderNameEn,
    });
    if (!reqResult.error) {
      return {
        ...reqResult,
        data: { clarificationId: clarification.id, requestId: (reqResult.data as { requestId?: string } | undefined)?.requestId },
      };
    }
  }
  return { nextState, data: { clarificationId: clarification.id } };
}

export function updateExerciseNotes(
  state: DemoState,
  actor: PersonaId,
  exerciseId: string,
  notes: string
): EvaluationResult {
  const evaluation = getEvaluationState(state);
  const exercise = evaluation.bidExercises.find((e) => e.id === exerciseId);
  if (!exercise) return { nextState: state, error: 'exercise_not_found' };
  if (!canAccessBidExercise(state, actor, exercise)) return { nextState: state, error: 'bid_not_authorized' };
  if (lacksBidAccess(state, actor, exercise.bidderOrgId)) return refused(state);
  if (firmExerciseClosed(state, exerciseId)) return { nextState: state, error: 'assignment_closed' };
  if (exercise.status === 'submitted') return { nextState: state, error: 'bid_already_submitted' };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      bidExercises: evaluation.bidExercises.map((e) =>
        e.id === exerciseId ? { ...e, internalNotes: notes, updatedAt: state.currentReferenceDate } : e
      ),
    }),
  };
}

export type SubmissionWindow = 'open' | 'open_late' | 'not_open' | 'closed' | 'deadline_passed';

export const SUBMISSIONS_CLOSED = 'Submissions closed.';

/** When submissions closed, by either officer screen, if they have not been reopened since. */
export function submissionsClosedOn(assignment: AssignmentRecord): string | undefined {
  if (assignment.status === 'receiving_submissions') return undefined;
  const history = assignment.statusHistory;
  const opened = history.map((h) => h.status === 'receiving_submissions').lastIndexOf(true);
  // Leaving the open status closes receipt whatever the reason says. A period never opened is closed only explicitly.
  return history.slice(opened + 1).find((h) => opened >= 0 || h.reason === SUBMISSIONS_CLOSED)?.at;
}

/** Whether a submission can be received now. Governed by the status and the published deadline, never by assessment. */
export function submissionWindow(state: DemoState, assignment: AssignmentRecord): SubmissionWindow {
  if (['approval', 'completed'].includes(assignment.status) || submissionsClosedOn(assignment)) return 'closed';
  const past = state.currentReferenceDate > assignment.submissionsDeadline;
  if (past && !assignment.rules.lateSubmissionsAllowed) return 'deadline_passed';
  if (assignment.status !== 'receiving_submissions') return 'not_open';
  return past ? 'open_late' : 'open';
}

/** A formal procedure defers assessment until the officer closes submissions or the deadline passes. */
export const assessmentDeferred = (state: DemoState, assignment: AssignmentRecord) =>
  Boolean(assignment.rules.assessAfterClose) && !['closed', 'deadline_passed'].includes(submissionWindow(state, assignment));

export const assessmentStarted = (state: DemoState, assignment: AssignmentRecord) =>
  Boolean(assignment.teamEvaluations?.length || assignment.teamReports?.length || getEvaluationState(state).assessments.some((a) => a.assignmentId === assignment.id));

export function submitBidExercise(
  state: DemoState,
  actor: PersonaId,
  exerciseId: string,
  confirmAuthorised: boolean
): EvaluationResult {
  const evaluation = getEvaluationState(state);
  const exercise = evaluation.bidExercises.find((e) => e.id === exerciseId);
  if (!exercise) return { nextState: state, error: 'exercise_not_found' };
  if (!canAccessBidExercise(state, actor, exercise)) return { nextState: state, error: 'bid_not_authorized' };
  if (lacksBidAccess(state, actor, exercise.bidderOrgId)) return refused(state);
  if (exercise.status === 'submitted') return { nextState: state, error: 'bid_already_submitted' };
  const blocked = submissionBlock(state, actor, exerciseId);
  if (blocked) return { nextState: state, error: blocked };
  if (!confirmAuthorised) return { nextState: state, error: 'authorised_snapshot_confirmation_required' };
  const assignment = findAssignment(state, exercise.assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const window = submissionWindow(state, assignment);
  if (window === 'deadline_passed') return { nextState: state, error: 'late_submission_not_allowed' };
  if (window !== 'open' && window !== 'open_late') return { nextState: state, error: 'assignment_not_receiving_submissions' };
  const rubric = getActiveRubric(assignment);
  if (!rubric || rubric.status !== 'approved') return { nextState: state, error: 'approved_rubric_required' };
  const activeNominees = exercise.nominees.filter((n) => n.status !== 'replaced');
  if (!activeNominees.length) return { nextState: state, error: 'nominees_required' };
  const isLate = window === 'open_late';
  const nominees: Nominee[] = activeNominees.map((n, idx) => ({
    id: `nom-${exerciseId}-${idx + 1}`,
    roleId: n.roleId,
    displayName: n.displayName,
    personId: n.personId,
    hasWorkPassport: n.hasWorkPassport,
    status: 'nominated',
    alternativeEvidence: n.alternativeEvidenceNote,
    evidenceScopeNote: n.hasWorkPassport
      ? 'Authorised public/shared Work Passport snapshot.'
      : n.submittedDocs.length
        ? 'Alternative non-passport evidence supplied by bidder.'
        : 'No Work Passport evidence included. Named by the bidder.',
    submittedDocs: n.submittedDocs,
  }));
  const previous = evaluation.submissions
    .filter((s) => s.bidderOrgId === exercise.bidderOrgId && s.assignmentId === assignment.id)
    .sort((a, b) => b.versionNumber - a.versionNumber)[0];
  const versionNumber = previous ? previous.versionNumber + 1 : 1;
  const submissionId = `sub-${exercise.bidderOrgId}-${assignment.id}-v${versionNumber}`;
  const allDocs = [...activeNominees.flatMap((n) => n.submittedDocs), ...(exercise.firmDocuments ?? [])];
  const submission: BidSubmission = {
    id: submissionId,
    assignmentId: assignment.id,
    bidderOrgId: exercise.bidderOrgId,
    bidderNameEn: exercise.bidderNameEn,
    bidderNameFr: exercise.bidderNameFr,
    submissionRef: `${assignment.reference}-${exercise.bidderOrgId.replace(/^org-/, '').toUpperCase()}-V${versionNumber}`,
    versionNumber,
    previousSubmissionId: previous?.id,
    status: isLate ? 'late_rejected' : 'eligible',
    receivedAt: state.currentReferenceDate,
    deadlineStatus: isLate ? 'late' : 'on_time',
    submittedByPersonId: actor,
    nominees,
    firmEvidence: allDocs.filter((d) => ['firm_profile', 'reference', 'methodology', 'work_plan', 'deliverables'].includes(d.docType)),
        proposal: {
      methodologySummary: allDocs.find((d) => d.docType === 'methodology')?.noteEn ?? 'Methodology document supplied in the authorised bid snapshot.',
      workPlanSummary: allDocs.find((d) => d.docType === 'work_plan')?.noteEn ?? 'Work plan document supplied in the authorised bid snapshot.',
      deliverablesSummary: allDocs.find((d) => d.docType === 'deliverables')?.noteEn ?? 'Deliverables schedule supplied in the authorised bid snapshot.',
      documents: allDocs,
    },
    completenessChecks: completenessChecksFor(exercise, rubric),
    eligibilityStatus: isLate ? 'ineligible' : 'eligible',
    eligibilityReasonsEn: isLate
      ? ['Received after the submission deadline; late submission rule applied.'
      ]: ['Authorised snapshot submitted on time; mandatory compliance remains subject to human assessment.'],
    eligibilityReasonsFr: isLate
      ? ['Reçue après la date limite ; règle de retard appliquée.'
      ]: ['Instantané autorisé soumis à temps ; la conformité obligatoire reste soumise à l’évaluation humaine.'],
    financial: { sealed: assignment.financialGate.restricted, summary: 'Financial summary sealed until approved opening conditions are met.' },
    snapshot: buildSnapshot(state, assignment, nominees, rubric.id),
    sourceExerciseId: exerciseId,
    isAuthorisedSnapshot: true,
    clarificationIds: [],
  };
  const nextExercise: BidExercise = {
    ...exercise,
    status: 'submitted',
    updatedAt: state.currentReferenceDate,
    submittedSubmissionId: submissionId,
    authorisedByPersonId: actor,
    authorisedAt: state.currentReferenceDate,
  };
  const nextAssignment: AssignmentRecord = {
    ...assignment,
    updatedAt: state.currentReferenceDate,
  };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      assignments: evaluation.assignments.map((a) => (a.id === assignment.id ? nextAssignment : a)),
      bidExercises: evaluation.bidExercises.map((e) => (e.id === exerciseId ? nextExercise : e)),
      submissions: [...evaluation.submissions, submission],
    }),
    data: { submissionId, versionNumber },
  };
}

/**
 * Why an education standing saved as "document supplied", and reading as self-declared today with the entry
 * itself unaltered, is not a proven change. With no confirmed review ever, only the rule moved. With one on
 * file, nothing shows whether it was there when the snapshot was taken. Attached files are never read.
 */
export function unprovenStanding(state: DemoState, item: EvidenceSnapshotItem): EvidenceChange['unproven'] {
  const draft = state.passportDraft;
  if (item.evidenceType !== 'credential' || item.verificationSource !== 'document_supplied' || !draft || draft.ownerId !== item.ownerPersonId) return undefined;
  // Captured under the current rule, "document supplied" can only have come from a confirmed review.
  if (item.fields.standingRule || state.credentials.some((c) => c.id === item.refId)) return undefined;
  const now = authorisedCredentials(state, draft.ownerId, [item.refId]).find((c) => c.id === item.refId);
  const unaltered =
    !!now &&
    now.verificationSource === 'self_declared' &&
    now.validity === item.fields.validity &&
    now.title === item.fields.title &&
    (['issuerName', 'issuedDate'] as const).every((k) => item.fields[k] === undefined || now[k] === item.fields[k]) &&
    (now.expiryDate || '') === (item.fields.expiryDate || '');
  if (!unaltered) return undefined;
  const reviewed = draft.certificateReviews.some((r) => r.qualificationId === item.refId && r.method === 'document_review' && r.outcome === 'confirmed');
  return reviewed ? 'history' : 'rule';
}

/** True once this position has been evaluated again under the current evidence rule. */
export const reassessedUnderCurrentRule = (assignment: AssignmentRecord | undefined, memberKey: string) =>
  Boolean(assignment?.teamEvaluations?.some((r) => r.memberKey === memberKey && r.evidenceRules));

export function detectChangesInSnapshot(
  state: DemoState,
  snapshot: EvidenceSnapshot,
  assignmentId: string,
  roleId?: string
): EvidenceChange[] {
  const changes: EvidenceChange[] = [];
  const withdrawn = (item: EvidenceSnapshotItem) =>
    changes.push({ key: item.key, label: item.label, oldSummary: item.scope, newSummary: 'No longer shared', recordId: item.refId, holdsApproval: true });
  for (const item of snapshot.items) {
    const owner = item.ownerPersonId;
    const grant = owner ? getGrantedShare(state, assignmentId, owner, roleId) : undefined;
    if (owner && item.evidenceType === 'work_passport_record') {
      const record = state.workRecords.find((r) => r.id === item.refId);
      const shared =
        grant?.recordIds.includes(item.refId) || (isListedPublicly(state, owner) && record?.visibility === 'public');
      if (record && !shared) {
        withdrawn(item);
        continue;
      }
    }
    if (item.evidenceType === 'work_passport_record') {
      const record = state.workRecords.find((r) => r.id === item.refId);
      if (!record) {
        changes.push({ key: item.key, label: item.label, oldSummary: `v${item.versionId}`, newSummary: 'Record unavailable', recordId: item.refId, holdsApproval: true });
        continue;
      }
      const version = getActiveVersion(record);
      const oldSummary = `${item.versionId}; ${item.fields.roleTitle}; ${item.fields.startDate}..${item.fields.endDate ?? 'present'}`;
      const newSummary = `${version.versionId}; ${version.roleTitle}; ${version.startDate}..${version.isOngoing ? 'present' : version.endDate ?? ''}`;
      const changed =
        record.activeVersionId !== item.versionId ||
        version.roleTitle !== item.fields.roleTitle ||
        version.organisationName !== item.fields.organisationName ||
        version.startDate !== item.fields.startDate ||
        (version.isOngoing ? 'present' : version.endDate) !== (item.fields.isOngoing ? 'present' : item.fields.endDate) ||
        version.description !== item.fields.description;
      // Skills and sector decide what a record is relevant to. Older snapshots may hold neither.
      const sorted = (list: string[]) => JSON.stringify([...list].sort());
      const relevanceChanged =
        (item.fields.skills !== undefined && sorted(version.skills) !== sorted(item.fields.skills)) ||
        (item.fields.sector !== undefined && version.sector !== item.fields.sector);
      // Snapshots taken before contribution fields existed have nothing to compare.
      const now = item.fields.confirmedFields ? snapshotRecordFields(state, record, grant?.includesContribution) : undefined;
      const scopeChanged =
        now !== undefined &&
        [['engagementType'], ['contributionRoles'], ['contributionDescription'], ['confirmedFields'], ['confirmedRoles'], ['datesVouched'], ['vouchedRoles']].some(
          ([k]) => !((k === 'datesVouched' || k === 'vouchedRoles') && item.fields[k] === undefined) && JSON.stringify(now[k as keyof typeof now] ?? null) !== JSON.stringify(item.fields[k as keyof typeof now] ?? null)
        );
      // Confirmations behind the snapshot that can no longer be relied on. A snapshot that never
      // recorded which ones they were is uncertain as soon as any of them has lapsed.
      const asSnapshotted = { ...record, activeVersionId: item.versionId ?? record.activeVersionId };
      const standing = new Set(independentConfirmations(state, asSnapshotted).map((a) => a.id));
      const lost = item.fields.backingIds
        ? item.fields.backingIds.filter((id) => !standing.has(id))
        : resolveEffectiveEvidence(asSnapshotted, state.attestations, state.organisations, state.currentReferenceDate)
            .resolvedAttestations.filter(
              (r) =>
                r.attestation.versionId === asSnapshotted.activeVersionId &&
                // Already lapsed when the snapshot was taken, so it cannot have backed it.
                // Demo expiries saved before 2026-12-23 were backdated to 2026-01-01, so that date proves nothing.
                !([r.attestation.revokedAt, r.attestation.status === 'expired' && r.attestation.expiresAt === '2026-01-01' ? undefined : r.attestation.expiresAt, r.attestation.authorityLostAt].some((d) => d && d < snapshot.capturedAt)) &&
                (['revoked', 'expired', 'authority_invalidated'].includes(r.lifecycleState) ||
                  (item.verificationSource === 'independently_confirmed' && r.isCurrentlyValid && r.attestation.sourceType === 'supervisor_client' && !r.attestation.affirmedRelationship))
            )
            .map((r) => r.attestation.id);
      if (changed || relevanceChanged || scopeChanged || lost.length) {
        changes.push({
          key: item.key,
          label: item.label,
          oldSummary,
          newSummary,
          recordId: record.id,
          scope: JSON.stringify(now ?? null) + lost.join(),
          ...(lost.length || relevanceChanged ? { holdsApproval: true } : {}),
          ...(relevanceChanged ? { detail: JSON.stringify([sorted(version.skills), version.sector]), ...(lost.length ? {} : { edited: true }) } : {}),
        });
      }
    }
    if (owner && item.evidenceType === 'credential') {
      const credential = authorisedCredentials(state, owner, grant?.credentialIds).find((c) => c.id === item.refId);
      if (!credential) {
        withdrawn(item);
      } else if (
        credential.validity !== item.fields.validity ||
        credential.title !== item.fields.title ||
        credential.expiryDate !== item.fields.expiryDate ||
        (['issuerName', 'issuedDate'] as const).some((k) => item.fields[k] !== undefined && credential[k] !== item.fields[k]) ||
        credential.verificationSource !== item.verificationSource ||
        credential.inProgress !== Boolean(item.fields.inProgress)
      ) {
        const unproven = unprovenStanding(state, item);
        changes.push({
          key: item.key,
          label: item.label,
          oldSummary: unproven === 'history' ? 'Saved before review history was recorded' : unproven ? 'Saved under an earlier evidence rule' : `${item.fields.title}; validity ${item.fields.validity}; ${item.verificationSource}`,
          newSummary: unproven === 'history' ? 'Review status cannot be confirmed: reassessment needed' : unproven ? 'Reassessment needed under the current rule' : `${credential.title}; validity ${credential.validity}; ${credential.verificationSource}`,
          holdsApproval: true,
          ...(unproven ? { unproven, recordId: item.refId } : {}),
          ...((['issuerName', 'issuedDate', 'expiryDate'] as const).some((k) => item.fields[k] !== undefined && credential[k] !== item.fields[k])
            ? { detail: JSON.stringify([credential.issuerName, credential.issuedDate, credential.expiryDate]) }
            : {}),
        });
      }
    }
  }
  return changes;
}

/**
 * A submitted snapshot with confirmations that have since been revoked or expired taken out.
 * Nothing is added: the content stays as submitted.
 */
export function withoutLapsedConfirmations(state: DemoState, items: EvidenceSnapshotItem[]): EvidenceSnapshotItem[] {
  return items.map((item) => {
    if (item.evidenceType !== 'work_passport_record') return item;
    const record = state.workRecords.find((r) => r.id === item.refId);
    // A record that no longer exists has nothing left to confirm it.
    const current = record
      ? currentConfirmations(state, { ...record, activeVersionId: item.versionId ?? record.activeVersionId }).filter((a) => sourceOf(a) !== 'document_supplied')
      : [];
    const vouching = current.filter(isIndependent);
    const datesBacked = vouching.some((a) => confirmedFieldsOf(a, state).includes('dates'));
    const downgraded = item.verificationSource === 'independently_confirmed' && !datesBacked;
    // A snapshot taken before field scope was recorded has only its overall standing to correct.
    if (!item.fields.confirmedFields) return downgraded ? { ...item, verificationSource: 'self_declared' as const } : item;
    const fields = new Set(current.flatMap((a) => confirmedFieldsOf(a, state)));
    const roles = new Set(current.flatMap((a) => a.confirmedRoles ?? []));
    const confirmedRoles = item.fields.confirmedRoles?.filter((r) => roles.has(r));
    const datesVouched = (item.fields.datesVouched ?? item.fields.confirmedFields.includes('dates')) && datesBacked;
    return {
      ...item,
      verificationSource: item.verificationSource === 'independently_confirmed' && !datesVouched ? ('self_declared' as const) : item.verificationSource,
      fields: {
        ...item.fields,
        confirmedFields: item.fields.confirmedFields.filter((f) => fields.has(f)),
        confirmedRoles,
        datesVouched,
        vouchedRoles: (item.fields.vouchedRoles ?? confirmedRoles)?.filter((r) => vouching.some((a) => a.confirmedRoles?.includes(r))),
        sources: item.fields.sources?.filter((s) => current.some((a) => sourceOf(a) === s)),
      },
    };
  });
}

/** Snapshot items with the contribution fields removed where this position may no longer read them. */
export function withPermittedContribution(
  state: DemoState,
  assignmentId: string,
  personId: Exclude<PersonaId, 'visitor'> | undefined,
  roleId: string,
  items: EvidenceSnapshotItem[]
): EvidenceSnapshotItem[] {
  return items.map((item) => {
    if (!personId || item.evidenceType !== 'work_passport_record' || item.ownerPersonId !== personId) return item;
    if (contributionPermitted(state, assignmentId, personId, roleId, item.refId)) return item;
    const { contributionRoles: _r, confirmedRoles: _c, vouchedRoles: _v, contributionDescription: _d, ...fields } = item.fields;
    const confirmedFields = fields.confirmedFields?.filter((f) => f !== 'contributionRoles' && f !== 'contributionDescription');
    return { ...item, fields: { ...fields, confirmedFields } };
  });
}

/** A submitted snapshot as it may be relied on today: what was sent, less what has since lapsed. */
export function submittedItemsAsNow(state: DemoState, assignmentId: string, nominee: Nominee, items: EvidenceSnapshotItem[]): EvidenceSnapshotItem[] {
  const rank: EvidenceConfidence[] = ['self_declared', 'document_supplied', 'independently_confirmed'];
  const credentials = items.map((item) => {
    if (item.evidenceType !== 'credential') return item;
    // Looked up in both credential stores, whatever its visibility; in neither means it is gone.
    const now = item.ownerPersonId
      ? authorisedCredentials(state, item.ownerPersonId as Exclude<PersonaId, 'visitor'>, [item.refId]).find((c) => c.id === item.refId)
      : undefined;
    const validity = now?.validity ?? 'revoked';
    const current = now?.verificationSource ?? 'self_declared';
    // Standing can only fall from what was submitted.
    const verificationSource = rank.indexOf(current) < rank.indexOf(item.verificationSource) ? current : item.verificationSource;
    return validity === item.fields.validity && verificationSource === item.verificationSource
      ? item
      : { ...item, verificationSource, fields: { ...item.fields, validity } };
  });
  const withdrawn = withdrawnKeys(state, assignmentId, nominee.roleId, items);
  if (nomineeRefused(state, assignmentId, nominee.personId, nominee.roleId)) {
    for (const i of items) if (fromPassport(i) && i.ownerPersonId === nominee.personId) withdrawn.add(i.key);
  }
  return withPermittedContribution(
    state,
    assignmentId,
    nominee.personId,
    nominee.roleId,
    withoutLapsedConfirmations(state, credentials.filter((i) => !withdrawn.has(i.key)))
  );
}

/** Evidence that may no longer be read, whether the holder stopped sharing it or the record is gone. */
export const isWithdrawn = (c: EvidenceChange) => c.newSummary === 'No longer shared' || c.newSummary === 'Record unavailable';

export const WITHHELD = 'Withheld: evidence no longer available · Masqué : preuve indisponible';

/**
 * Who in an assignment has had evidence, or contribution detail, withdrawn since it was captured.
 * A shortlisted person with stored reviewer text but no entry can no longer be checked, so counts too.
 */
function withdrawnSubjects(state: DemoState, assignmentId: string) {
  const assignment = findAssignment(state, assignmentId);
  // Each bid version is judged on its own snapshot, so a clean reassessment reads normally.
  const versions = new Set<string>();
  const names = new Set<string>();
  const people = new Set<string>();
  const gone = (roleId: string, items: EvidenceSnapshotItem[]) =>
    withdrawnKeys(state, assignmentId, roleId, items).size > 0 ||
    items.some(
      (i) =>
        Boolean(i.ownerPersonId && (i.fields.contributionRoles?.length || i.fields.contributionDescription)) &&
        !contributionPermitted(state, assignmentId, i.ownerPersonId as Exclude<PersonaId, 'visitor'>, roleId, i.refId)
    );
  for (const s of getEvaluationState(state).submissions.filter((x) => x.assignmentId === assignmentId)) {
    for (const n of s.nominees) {
      const own = s.snapshot.items.filter((i) => i.key.startsWith(`${n.id}:`));
      if (!gone(n.roleId, own) && !(own.length && nomineeRefused(state, assignmentId, n.personId, n.roleId))) continue;
      versions.add(`${s.id}:${n.id}`);
      names.add(`${s.id}:${n.displayName}`);
    }
  }
  for (const e of [...(assignment?.shortlist ?? []), ...(assignment?.removedShortlist ?? [])]) {
    if ([e.snapshot, ...(e.snapshotHistory ?? [])].some((snap) => gone(e.roleId, snap.items))) people.add(e.personId);
  }
  const stored = getEvaluationState(state);
  const written = [
    ...stored.assessments.filter((a) => a.assignmentId === assignmentId && !a.memberKey),
    ...stored.reports.filter((r) => r.assignmentId === assignmentId).flatMap((r) => r.rows),
  ];
  for (const l of written) {
    if (l.submissionId.startsWith('shortlist-') && !assignment?.shortlist?.some((e) => e.personId === l.subjectId)) {
      people.add(l.subjectId);
    }
  }
  return {
    any: versions.size > 0 || people.size > 0,
    /** Whether text about this subject, written against this submission, is to be withheld. */
    covers: (submissionId: string, subjectId: string) => versions.has(`${submissionId}:${subjectId}`) || people.has(subjectId),
    coversName: (submissionId: string, name: string) =>
      names.has(`${submissionId}:${name}`) || [...people].some((id) => getPerson(state, id as PersonaId)?.fullName === name),
    /** For text that names no version: withheld if any version of this subject's evidence is withdrawn. */
    coversAnyVersion: (subjectId: string) => people.has(subjectId) || [...versions].some((v) => v.endsWith(`:${subjectId}`)),
  };
}

const withheldAssessment = <T extends { rationale: string; overrideReason?: string }>(a: T): T => ({
  ...a,
  rationale: WITHHELD,
  overrideReason: a.overrideReason ? WITHHELD : undefined,
  ...('evidenceRefs' in a ? { evidenceRefs: [] } : {}),
});

/** A report as it may be read today. The stored report is not changed. */
function reportAsReadable(state: DemoState, report: EvaluationReport): EvaluationReport {
  const hidden = withdrawnSubjects(state, report.assignmentId);
  const held = (dependsOn: EvidenceDependency[] | undefined, legacy: () => boolean) => textWithheld(state, report.assignmentId, dependsOn, legacy);
  const final = report.finalDecision;
  return {
    ...report,
    note: report.note && held(report.noteDependsOn, () => hidden.any) ? WITHHELD : report.note,
    rows: report.rows.map((r) => (held(r.dependsOn, () => hidden.covers(r.submissionId, r.subjectId)) ? { ...r, rationale: WITHHELD, evidenceRefs: [] } : r)),
    compliance: report.compliance.map((c) =>
      held(c.dependsOn, () => Boolean(c.nomineeName && hidden.coversName(c.submissionId, c.nomineeName))) ? { ...c, noteEn: WITHHELD, noteFr: WITHHELD } : c
    ),
    panelDecisions: report.panelDecisions.map((p) =>
      held(p.dependsOn, () => (p.submissionId ? hidden.covers(p.submissionId, p.subjectId) : hidden.coversAnyVersion(p.subjectId))) ? withheldAssessment(p) : p
    ),
    finalDecision: final && held(final.dependsOn, () => hidden.any) ? { ...final, reason: WITHHELD, authorityNote: WITHHELD } : final,
    approvals: (report.approvals ?? []).map((a) => (held(a.dependsOn, () => hidden.any) ? { ...a, note: WITHHELD } : a)),
  };
}

export function assignmentReports(state: DemoState, assignmentId: string): EvaluationReport[] {
  return getEvaluationState(state).reports.filter((r) => r.assignmentId === assignmentId).map((r) => reportAsReadable(state, r));
}

/** Decision reasons speak about the field as a whole, so any withdrawal in the assignment withholds them. */
export function assignmentDecisions(state: DemoState, assignmentId: string): FinalDecision[] {
  return (findAssignment(state, assignmentId)?.decisions ?? []).map((d) =>
    textWithheld(state, assignmentId, d.dependsOn, () => withdrawnSubjects(state, assignmentId).any) ? { ...d, reason: WITHHELD, authorityNote: WITHHELD } : d
  );
}

/** Keys of snapshot items the holder no longer shares for this position. */
export function withdrawnKeys(state: DemoState, assignmentId: string, roleId: string | undefined, items: EvidenceSnapshotItem[]): Set<string> {
  return new Set(
    detectChangesInSnapshot(state, { capturedAt: '', items } as unknown as EvidenceSnapshot, assignmentId, roleId)
      .filter(isWithdrawn)
      .map((c) => c.key)
  );
}

/**
 * Once a position has been evaluated under the current rule with a confirmed review, losing that review is a
 * loss after a known baseline, even where the older snapshot alone could not have shown it.
 */
function sinceBaseline(assignment: AssignmentRecord | undefined, memberKey: string, changes: EvidenceChange[]): EvidenceChange[] {
  return changes.map((change) => {
    const confirmed =
      Boolean(change.unproven) &&
      assignment?.teamEvaluations?.some(
        (r) => r.memberKey === memberKey && r.evidenceRules && r.snapshot.items.some((i) => i.refId === change.recordId && i.verificationSource !== 'self_declared')
      );
    if (!confirmed) return change;
    const { unproven: _, ...proven } = change;
    return { ...proven, oldSummary: 'Review confirmed at a later evaluation', newSummary: 'Review no longer confirmed' };
  });
}

export function detectEvidenceChanges(state: DemoState, submissionId: string): EvidenceChange[] {
  const evaluation = getEvaluationState(state);
  const submission = evaluation.submissions.find((s) => s.id === submissionId);
  if (!submission) return [];
  const assignment = findAssignment(state, submission.assignmentId);
  return submission.nominees.flatMap((nominee) => {
    let items = submission.snapshot.items.filter((i) => i.key.startsWith(`${nominee.id}:`));
    // Nothing about a refused nominee's Passport is compared: it is only reported as no longer shared.
    const refused = nomineeRefused(state, submission.assignmentId, nominee.personId, nominee.roleId)
      ? items.filter((i) => fromPassport(i) && i.ownerPersonId === nominee.personId)
      : [];
    items = items.filter((i) => !refused.includes(i));
    const gone = refused.map((i): EvidenceChange => ({ key: i.key, label: i.label, oldSummary: i.scope, newSummary: 'No longer shared', recordId: i.refId, holdsApproval: true }));
    return gone.concat(sinceBaseline(assignment, `${submission.id}:${nominee.id}`, detectChangesInSnapshot(state, { ...submission.snapshot, items }, submission.assignmentId, nominee.roleId)));
  }).concat(
    detectChangesInSnapshot(state, { ...submission.snapshot, items: submission.snapshot.items.filter((i) => !i.key.includes(':')) }, submission.assignmentId)
  );
}

export function detectShortlistEvidenceChanges(
  state: DemoState,
  entry: AssignmentShortlistEntry
): EvidenceChange[] {
  return sinceBaseline(findAssignment(state, entry.assignmentId), entry.id, detectChangesInSnapshot(state, entry.snapshot, entry.assignmentId, entry.roleId));
}

export function requestReassessment(
  state: DemoState,
  actor: PersonaId,
  submissionId: string,
  reason = ''
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, getEvaluationState(state).submissions.find((s) => s.id === submissionId)?.assignmentId ?? '');
  if (conflicted) return { nextState: state, error: conflicted };
  const evaluation = getEvaluationState(state);
  const submission = evaluation.submissions.find((s) => s.id === submissionId);
  if (!submission) return { nextState: state, error: 'submission_not_found' };
  const assignment = findAssignment(state, submission.assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const mutationBlock = assignmentMutationBlock(state, assignment, true);
  if (mutationBlock) return { nextState: state, error: mutationBlock };
  const role = getAssignmentRole(state, actor, assignment);
  if ((!role || !['owner', 'chair'].includes(role)) && !actsByDelegation(state, actor, assignment, role)) return { nextState: state, error: 'assignment_not_authorized' };
  if (lacks(state, actor, assignment, 'reassess.manage')) return refused(state);
  const changes = detectEvidenceChanges(state, submissionId);
  if (!changes.length) return { nextState: state, error: 'no_evidence_change' };
  const existing = evaluation.reassessments.find(
    (r) => r.submissionId === submissionId && r.status === 'available'
  );
  if (existing) return { nextState: state, error: 'reassessment_exists', data: { reassessmentId: existing.id } };
  const reassessment: Reassessment = {
    id: `reassess-${submissionId}-${evaluation.reassessments.length + 1}`,
    assignmentId: assignment.id,
    submissionId,
    reason: reason.trim() || 'A passport record changed after the evidence snapshot was captured.',
    detectedAt: state.currentReferenceDate,
    requestedByPersonId: actor,
    status: 'available',
    originalSnapshotPreserved: true,
    changedEvidence: changes.map((c) => ({
      key: c.key,
      label: c.label,
      oldSummary: c.oldSummary,
      newSummary: c.newSummary,
    })),
  };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      reassessments: [...evaluation.reassessments, reassessment],
    }),
    data: { reassessmentId: reassessment.id },
  };
}

export function openReassessment(
  state: DemoState,
  actor: PersonaId,
  reassessmentId: string
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, getEvaluationState(state).reassessments.find((r) => r.id === reassessmentId)?.assignmentId ?? '');
  if (conflicted) return { nextState: state, error: conflicted };
  const evaluation = getEvaluationState(state);
  const reassessment = evaluation.reassessments.find((r) => r.id === reassessmentId);
  if (!reassessment) return { nextState: state, error: 'reassessment_not_found' };
  if (reassessment.status !== 'available') return { nextState: state, error: 'reassessment_not_available' };
  const submission = evaluation.submissions.find((s) => s.id === reassessment.submissionId);
  const assignment = submission ? findAssignment(state, submission.assignmentId) : undefined;
  if (!submission || !assignment) return { nextState: state, error: 'submission_not_found' };
  const mutationBlock = assignmentMutationBlock(state, assignment, true);
  if (mutationBlock) return { nextState: state, error: mutationBlock };
  const role = getAssignmentRole(state, actor, assignment);
  if ((!role || !['owner', 'chair'].includes(role)) && !actsByDelegation(state, actor, assignment, role)) return { nextState: state, error: 'assignment_not_authorized' };
  if (lacks(state, actor, assignment, 'reassess.manage')) return refused(state);
  const rubric = getActiveRubric(assignment);
  if (!rubric) return { nextState: state, error: 'approved_rubric_required' };
  const latest = evaluation.submissions
    .filter((s) => s.assignmentId === assignment.id && s.bidderOrgId === submission.bidderOrgId)
    .sort((a, b) => b.versionNumber - a.versionNumber)[0];
  const versionNumber = latest.versionNumber + 1;
  const newId = `sub-${submission.bidderOrgId}-${assignment.id}-v${versionNumber}`;
  const newSubmission: BidSubmission = {
    ...submission,
    id: newId,
    submissionRef: `${assignment.reference}-${submission.bidderOrgId.replace(/^org-/, '').toUpperCase()}-V${versionNumber}`,
    versionNumber,
    previousSubmissionId: submission.id,
    receivedAt: state.currentReferenceDate,
    snapshot: buildSnapshot(state, assignment, submission.nominees, rubric.id),
    clarificationIds: [...submission.clarificationIds],
  };
  // A reassessment does not close an open submission period.
  const status = assignment.status === 'receiving_submissions' ? assignment.status : 'evaluation';
  const nextAssignment: AssignmentRecord = {
    ...assignment,
    status,
    updatedAt: state.currentReferenceDate,
    statusHistory: [
      ...assignment.statusHistory,
      {
        status,
        at: state.currentReferenceDate,
        by: actor,
        reason: `Reassessment opened for ${submission.submissionRef}; original snapshot and report retained.`,
      },
    ],
  };
  const nextReassessment: Reassessment = {
    ...reassessment,
    status: 'opened',
    newSubmissionVersionId: newId,
  };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      assignments: evaluation.assignments.map((a) => (a.id === assignment.id ? nextAssignment : a)),
      submissions: [...evaluation.submissions, newSubmission],
      reassessments: evaluation.reassessments.map((r) => (r.id === reassessmentId ? nextReassessment : r)),
    }),
    data: { submissionId: newId },
  };
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function aggregateMandatoryStatus(
  results: RoleCalculation['mandatoryResults']
): RoleCalculation['mandatoryStatus'] {
  const statuses = results.map((r) => r.status);
  if (statuses.some((s) => s === 'not_met')) return 'mandatory_not_met';
  if (statuses.some((s) => s === 'not_evidenced')) return 'missing_evidence';
  if (statuses.some((s) => s === 'pending_verification')) return 'pending_verification';
  if (statuses.some((s) => s === 'not_assessed')) return 'not_assessed';
  return 'eligible';
}

export function calculateSubmission(
  state: DemoState,
  submissionId: string,
  rubricVersionId?: string,
  reviewerScope: PersonaId | 'consensus' | 'auto' = 'auto'
): SubmissionCalculation | null {
  const evaluation = getEvaluationState(state);
  const submission = evaluation.submissions.find((s) => s.id === submissionId);
  if (!submission) return null;
  const assignment = findAssignment(state, submission.assignmentId);
  if (!assignment) return null;
  const rubric = rubricVersionId
    ? assignment.rubricVersions.find((r) => r.id === rubricVersionId)
    : getActiveRubric(assignment);
  if (!rubric) return null;
  const notesEn: string[] = [];
  const notesFr: string[] = [];
  const roles: RoleCalculation[] = [];

  for (const role of rubric.roles) {
    const isFirm = role.kind === 'firm';
    const activeNominees = submission.nominees.filter(
      (n) => n.roleId === role.id && n.status === 'nominated'
    );
    const nominee = isFirm ? undefined : activeNominees[0];
    const subjectId = isFirm ? 'firm' : nominee?.id ?? `vacant-${role.id}`;
    const subjectName = isFirm ? 'Firm & proposal' : nominee?.displayName ?? 'Vacant role';
    const roleCriteria = rubric.criteria.filter((c) => c.roleId === role.id);
    const mandatoryCriteria = roleCriteria.filter((c) => c.mandatory);
    const scoredCriteria = roleCriteria.filter((c) => !c.mandatory);

    if (!isFirm && !nominee) {
      if (activeNominees.length > 1) {
        notesEn.push(`Multiple nominees found for ${role.titleEn}; the first active nominee is shown.`);
        notesFr.push(`Plusieurs candidats trouvés pour ${role.titleEn} ; le premier candidat actif est affiché.`);
      }
      const vacant = role.vacantTreatment === 'not_scored_requires_decision';
      roles.push({
        roleId: role.id,
        roleTitleEn: role.titleEn,
        roleTitleFr: role.titleFr,
        weightPoints: role.weightPoints,
        maxScore: role.maxScore,
        subjectId,
        subjectName,
        vacant: true,
        vacantTreatment: role.vacantTreatment,
        mandatoryResults: [],
        mandatoryStatus: 'not_assessed',
        criterionResults: scoredCriteria.map((c) => ({
          criterionId: c.id,
          titleEn: c.titleEn,
          titleFr: c.titleFr,
          status: 'not_assessed',
          score: null,
          maxPoints: c.maxPoints,
          weightPercent: c.weightPercent,
          weightedContribution: null,
          reviewerId: 'none',
          rationale: 'Vacant role.',
        })),
        nomineeScore: vacant ? null : 0,
        weightedContribution: vacant ? null : 0,
        incomplete: vacant,
      });
      notesEn.push(
        vacant
          ? `Vacant role ${role.titleEn}: scored result requires a documented decision under the approved rules.`
          : `Vacant role ${role.titleEn}: zero contribution applied under the approved vacancy rule.`
      );
      notesFr.push(
        vacant
          ? `Rôle vacant ${role.titleFr} : le résultat exige une décision documentée selon les règles approuvées.`
          : `Rôle vacant ${role.titleFr} : contribution nulle appliquée selon la règle approuvée.`
      );
      continue;
    }

    const mandatoryResults = mandatoryCriteria.map((criterion) => {
      const assessment = resolveAssessment(state, submission.id, subjectId, criterion.id, reviewerScope, rubric.id);
      return {
        criterionId: criterion.id,
        titleEn: criterion.titleEn,
        titleFr: criterion.titleFr,
        status: assessment?.status ?? ('not_assessed' as const),
        gap: assessment?.status === 'not_evidenced',
      };
    });
    const mandatoryStatus = aggregateMandatoryStatus(mandatoryResults);

    let roleScoreTotal = 0;
    let roleIncomplete = false;
    const criterionResults: RoleCalculation['criterionResults'] = [];
    for (const criterion of scoredCriteria) {
      const assessment = resolveAssessment(state, submission.id, subjectId, criterion.id, reviewerScope, rubric.id);
      let contribution: number | null = null;
      if (assessment && assessment.score !== null) {
        contribution = (assessment.score / criterion.maxPoints) * criterion.weightPercent;
        roleScoreTotal += contribution;
      } else {
        roleIncomplete = true;
      }
      criterionResults.push({
        criterionId: criterion.id,
        titleEn: criterion.titleEn,
        titleFr: criterion.titleFr,
        status: assessment?.status ?? 'not_assessed',
        score: assessment?.score ?? null,
        maxPoints: criterion.maxPoints,
        weightPercent: criterion.weightPercent,
        weightedContribution: contribution === null ? null : roundTo(contribution, rubric.roundingDecimals),
        reviewerId: assessment?.reviewerId ?? 'none',
        rationale: assessment?.rationale ?? 'Not assessed yet.',
      });
    }
    const nomineeScore = roleIncomplete ? null : roundTo(roleScoreTotal, rubric.roundingDecimals);
    const weightedContribution =
      nomineeScore === null
        ? null
        : roundTo((role.weightPoints * nomineeScore) / 100, rubric.roundingDecimals);
    roles.push({
      roleId: role.id,
      roleTitleEn: role.titleEn,
      roleTitleFr: role.titleFr,
      weightPoints: role.weightPoints,
      maxScore: role.maxScore,
      subjectId,
      subjectName,
      vacant: false,
      vacantTreatment: role.vacantTreatment,
      mandatoryResults,
      mandatoryStatus,
      criterionResults,
      nomineeScore,
      weightedContribution,
      incomplete: roleIncomplete,
    });
  }

  const incomplete = roles.some((r) => r.incomplete);
  const totalPossible = roundTo(
    rubric.roles.reduce((sum, r) => sum + r.weightPoints, 0),
    rubric.roundingDecimals
  );
  const totalScore = incomplete
    ? null
    : roundTo(
        roles.reduce((sum, r) => sum + (r.weightedContribution ?? 0), 0),
        rubric.roundingDecimals
      );
  const mandatoryEligible = roles.every((r) => !r.vacant && r.mandatoryStatus === 'eligible');

  return {
    submissionId: submission.id,
    bidderNameEn: submission.bidderNameEn,
    bidderNameFr: submission.bidderNameFr,
    rubricVersionId: rubric.id,
    reviewerScope,
    roles,
    totalScore,
    totalPossible,
    incomplete,
    mandatoryEligible,
    notesEn,
    notesFr,
  };
}

export interface BidderEstimateRow {
  roleId: string;
  roleTitleEn: string;
  roleTitleFr: string;
  nomineeId: string;
  nomineeName: string;
  estimatedScore: number | null;
  weightedContribution: number | null;
  mandatoryGaps: string[];
  evidenceGaps: string[];
  incomplete: boolean;
}

export interface BidderEstimate {
  exerciseId: string;
  rubricVersionId: string;
  rows: BidderEstimateRow[];
  totalEstimate: number | null;
  totalPossible: number;
  disclaimerEn: string;
  disclaimerFr: string;
}

export function estimateBidExercise(state: DemoState, exerciseId: string): BidderEstimate | null {
  const evaluation = getEvaluationState(state);
  const exercise = evaluation.bidExercises.find((e) => e.id === exerciseId);
  if (!exercise) return null;
  const assignment = findAssignment(state, exercise.assignmentId);
  const rubric = assignment ? getActiveRubric(assignment) : undefined;
  if (!assignment || !rubric) return null;
  const activeNominees = exercise.nominees.filter((n) => n.status !== 'replaced');
  const syntheticSubmission: BidSubmission = {
    id: `estimate-${exercise.id}`,
    assignmentId: assignment.id,
    bidderOrgId: exercise.bidderOrgId,
    bidderNameEn: exercise.bidderNameEn,
    bidderNameFr: exercise.bidderNameFr,
    submissionRef: 'ESTIMATE',
    versionNumber: 0,
    status: 'submitted',
    receivedAt: state.currentReferenceDate,
    deadlineStatus: 'on_time',
    submittedByPersonId: exercise.ownerPersonId,
    nominees: activeNominees.map((n, idx) => ({
      id: n.id,
      roleId: n.roleId,
      displayName: n.displayName,
      personId: n.personId,
      hasWorkPassport: n.hasWorkPassport,
      status: 'nominated',
      alternativeEvidence: n.alternativeEvidenceNote,
      submittedDocs: n.submittedDocs,
    })),
    firmEvidence: [],
    proposal: { methodologySummary: '', workPlanSummary: '', deliverablesSummary: '', documents: activeNominees.flatMap((n) => n.submittedDocs) },
    completenessChecks: [],
    eligibilityStatus: 'pending',
    eligibilityReasonsEn: [],
    eligibilityReasonsFr: [],
    financial: { sealed: true },
    snapshot: { capturedAt: state.currentReferenceDate, rubricVersionId: rubric.id, items: [] },
    isAuthorisedSnapshot: false,
    clarificationIds: [],
  };
  const rows: BidderEstimateRow[] = [];
  for (const role of rubric.roles) {
    const subjectNominees = activeNominees.filter((n) => n.roleId === role.id);
    if (role.kind === 'firm') {
      const subject: Nominee = {
        id: 'firm',
        roleId: role.id,
        displayName: 'Firm & proposal',
        hasWorkPassport: false,
        status: 'nominated',
        submittedDocs: exercise.firmDocuments ?? [],
      };
      const result = estimateSubject(state, syntheticSubmission, subject, role, rubric);
      rows.push({ ...result, nomineeId: 'firm', nomineeName: 'Firm & proposal' });
      continue;
    }
    if (!subjectNominees.length) {
      rows.push({
        roleId: role.id,
        roleTitleEn: role.titleEn,
        roleTitleFr: role.titleFr,
        nomineeId: `vacant-${role.id}`,
        nomineeName: 'Vacant role',
        estimatedScore: null,
        weightedContribution: null,
        mandatoryGaps: [],
        evidenceGaps: ['No nominee selected.'],
        incomplete: true,
      });
      continue;
    }
    for (const exNominee of subjectNominees) {
      const subject: Nominee = {
        id: exNominee.id,
        roleId: role.id,
        displayName: exNominee.displayName,
        personId: exNominee.personId,
        hasWorkPassport: exNominee.hasWorkPassport,
        status: 'nominated',
        alternativeEvidence: exNominee.alternativeEvidenceNote,
        submittedDocs: exNominee.submittedDocs,
      };
      const result = estimateSubject(state, syntheticSubmission, subject, role, rubric);
      rows.push({
        ...result,
        nomineeId: exNominee.id,
        nomineeName: exNominee.displayName,
      });
    }
  }
  const incomplete = rows.some((r) => r.incomplete);
  const totalEstimate = incomplete
    ? null
    : roundTo(
        rows.reduce((sum, r) => sum + (r.weightedContribution ?? 0), 0) + estimateVacantContributions(rubric, activeNominees),
        rubric.roundingDecimals
      );
  return {
    exerciseId: exercise.id,
    rubricVersionId: rubric.id,
    rows,
    totalEstimate,
    totalPossible: rubric.roles.reduce((sum, r) => sum + r.weightPoints, 0),
    disclaimerEn: 'Private bidder estimate only. It suggests evidence gaps and is not a buyer score or decision.',
    disclaimerFr: 'Estimation privée du soumissionnaire uniquement. Elle signale les lacunes et n’est ni un score d’acheteur ni une décision.',
  };
}

function estimateVacantContributions(rubric: RubricVersion, activeNominees: BidExerciseNominee[]): number {
  let total = 0;
  for (const role of rubric.roles) {
    if (role.kind === 'firm') continue;
    if (!activeNominees.some((n) => n.roleId === role.id && n.status !== 'replaced')) {
      if (role.vacantTreatment === 'zero_contribution') total += 0;
    }
  }
  return total;
}

function estimateSubject(
  state: DemoState,
  submission: BidSubmission,
  subject: Nominee,
  role: RubricRole,
  rubric: RubricVersion
): Omit<BidderEstimateRow, 'nomineeId' | 'nomineeName'> {
  const criteria = rubric.criteria.filter((c) => c.roleId === role.id);
  const mandatoryGaps: string[] = [];
  const evidenceGaps: string[] = [];
  let scoreSum = 0;
  let incomplete = false;
  const STATUS_TEXT: Record<string, string> = {
    met: 'met',
    partly_met: 'partly met',
    not_met: 'not met',
    not_evidenced: 'not evidenced (gap)',
    pending_verification: 'pending verification',
    not_applicable: 'not applicable',
  };
  for (const criterion of criteria) {
    const suggestion = suggestEvidenceMatch(state, submission, subject, criterion);
    const statusText = STATUS_TEXT[suggestion.suggestedStatus] ?? suggestion.suggestedStatus;
    if (criterion.mandatory) {
      if (suggestion.suggestedStatus !== 'met') {
        mandatoryGaps.push(`${criterion.titleEn}: ${statusText}`);
      }
      continue;
    }
    let factor: number | null = null;
    if (suggestion.suggestedStatus === 'met') factor = 1;
    else if (suggestion.suggestedStatus === 'partly_met') factor = 0.6;
    else if (suggestion.suggestedStatus === 'not_met') factor = 0;
    else {
      evidenceGaps.push(`${criterion.titleEn}: ${statusText}`);
    }
    if (factor === null) {
      incomplete = true;
    } else {
      scoreSum += factor * criterion.weightPercent;
    }
  }
  const estimatedScore = incomplete ? null : roundTo(scoreSum, rubric.roundingDecimals);
  return {
    roleId: role.id,
    roleTitleEn: role.titleEn,
    roleTitleFr: role.titleFr,
    estimatedScore,
    weightedContribution:
      estimatedScore === null ? null : roundTo((role.weightPoints * estimatedScore) / 100, rubric.roundingDecimals),
    mandatoryGaps,
    evidenceGaps,
    incomplete,
  };
}

function buildReportContent(
  state: DemoState,
  assignment: AssignmentRecord,
  rubric: RubricVersion,
  scope: PersonaId | 'consensus' | 'auto' = 'consensus'
): {
  rows: ReportMatrixRow[];
  compliance: ReportComplianceRow[];
  submissionVersions: EvaluationReport['submissionVersions'];
  clarifications: EvaluationReport['clarifications'];
  panelDecisions: ReportPanelDecision[];
} {
  const evaluation = getEvaluationState(state);
  const submissions = getCurrentSubmissions(evaluation.submissions, assignment.id);
  const rows: ReportMatrixRow[] = [];
  const compliance: ReportComplianceRow[] = [];
  const panelDecisions: ReportPanelDecision[] = [];
  const seenPanel = new Set<string>();

  for (const submission of submissions) {
    for (const role of rubric.roles) {
      const activeNominees = submission.nominees.filter((n) => n.roleId === role.id && n.status === 'nominated');
      const isFirm = role.kind === 'firm';
      const nominee = isFirm ? undefined : activeNominees[0];
      const subjectId = isFirm ? 'firm' : nominee?.id ?? `vacant-${role.id}`;
      const subjectName = isFirm ? 'Firm & proposal' : nominee?.displayName ?? 'Vacant role';
      const criteria = rubric.criteria.filter((c) => c.roleId === role.id);
      for (const criterion of criteria) {
        const assessment = resolveAssessment(state, submission.id, subjectId, criterion.id, scope, rubric.id);
        const suggestion = nominee
          ? suggestEvidenceMatch(state, submission, nominee, criterion)
          : undefined;
        const refs = assessment?.evidenceRefs.length
          ? assessment.evidenceRefs
          : suggestion?.evidenceRefs ?? [];
        const contribution =
          !criterion.mandatory && assessment?.score !== null && assessment?.score !== undefined
            ? roundTo((assessment.score / criterion.maxPoints) * criterion.weightPercent, rubric.roundingDecimals)
            : null;
        const clarificationOutstanding = assignment.clarifications.some(
          (c) => c.submissionId === submission.id && c.status === 'requested'
        );
        rows.push({
          submissionId: submission.id,
          bidderNameEn: submission.bidderNameEn,
          bidderNameFr: submission.bidderNameFr,
          submissionVersion: submission.versionNumber,
          roleId: role.id,
          roleTitleEn: role.titleEn,
          roleTitleFr: role.titleFr,
          subjectId,
          subjectName,
          criterionId: criterion.id,
          criterionTitleEn: criterion.titleEn,
          criterionTitleFr: criterion.titleFr,
          mandatory: criterion.mandatory,
          assessmentStatus: assessment?.status ?? 'not_assessed',
          evidenceStatus: refs[0]?.verificationSource ?? 'none',
          evidenceRefs: refs.map((r) => `${r.label} [${r.verificationSource}; ${r.scope}]`),
          rationale: assessment?.rationale ?? 'Not assessed.',
          dependsOn: assessment?.dependsOn,
          score: assessment?.score ?? null,
          maxPoints: criterion.maxPoints,
          weightPercent: criterion.weightPercent,
          weightedContribution: contribution,
          clarificationOutstanding,
          reviewerName: assessment?.reviewerName ?? 'Not assessed',
          reviewerRole: assessment?.reviewerRole ?? 'none',
        });
        if (criterion.mandatory) {
          const status = assessment?.status ?? 'not_assessed';
          compliance.push({
            submissionId: submission.id,
            bidderNameEn: submission.bidderNameEn,
            bidderNameFr: submission.bidderNameFr,
            submissionVersion: submission.versionNumber,
            nomineeName: nominee?.displayName,
            roleTitleEn: role.titleEn,
            criterionTitleEn: criterion.titleEn,
            status,
            mandatory: true,
            dependsOn: assessment?.dependsOn,
            noteEn:
              status === 'not_evidenced'
                ? 'Evidence gap — human reviewer applies the mandatory submission rule.'
                : status === 'not_met'
                  ? 'Mandatory requirement not met on the recorded evidence.'
                  : status === 'pending_verification'
                    ? 'Verification pending; no automatic rejection.'
                    : assessment?.rationale ?? 'Not assessed.',
            noteFr:
              status === 'not_evidenced'
                ? 'Lacune de preuve — l’évaluateur applique la règle obligatoire.'
                : status === 'not_met'
                  ? 'Exigence obligatoire non satisfaite selon les preuves consignées.'
                  : status === 'pending_verification'
                    ? 'Vérification en attente ; aucun rejet automatique.'
                    : assessment?.rationale ?? 'Non évalué.',
          });
        }
      }
    }
  }

  const shortlistEntries = (assignment.shortlist ?? []).filter(
    (e) => e.status !== 'withdrawn'
  );
  for (const entry of shortlistEntries) {
    const role = rubric.roles.find((r) => r.id === entry.roleId);
    if (!role) continue;
    const person = getPerson(state, entry.personId);
    const personName = person?.fullName ?? entry.personId;
    const submissionId = `shortlist-${assignment.id}-${entry.personId}`;
    const subjectId = entry.personId;
    const criteria = rubric.criteria.filter((c) => c.roleId === role.id);
    for (const criterion of criteria) {
      const assessment = resolveAssessment(state, submissionId, subjectId, criterion.id, 'auto', rubric.id);
      const suggestion = suggestShortlistCriterion(state, assignment, entry, criterion, rubric.id);
      const refs = assessment?.evidenceRefs.length ? assessment.evidenceRefs : suggestion.evidenceRefs;
      const contribution =
        !criterion.mandatory && assessment?.score !== null && assessment?.score !== undefined
          ? roundTo((assessment.score / criterion.maxPoints) * criterion.weightPercent, rubric.roundingDecimals)
          : null;
      const clarificationOutstanding = evaluation.evidenceRequests.some(
        (r) => r.assignmentId === assignment.id && r.targetPersonId === entry.personId && r.status === 'pending'
      );
      rows.push({
        submissionId,
        bidderNameEn: `${personName} (shortlist)`,
        bidderNameFr: `${personName} (liste restreinte)`,
        submissionVersion: 1,
        roleId: role.id,
        roleTitleEn: role.titleEn,
        roleTitleFr: role.titleFr,
        subjectId,
        subjectName: personName,
        criterionId: criterion.id,
        criterionTitleEn: criterion.titleEn,
        criterionTitleFr: criterion.titleFr,
        mandatory: criterion.mandatory,
        assessmentStatus: assessment?.status ?? 'not_assessed',
        evidenceStatus: refs[0]?.verificationSource ?? 'none',
        evidenceRefs: refs.map((r) => `${r.label} [${r.verificationSource}; ${r.scope}]`),
        rationale: assessment?.rationale ?? 'Not assessed.',
        dependsOn: assessment?.dependsOn,
        score: assessment?.score ?? null,
        maxPoints: criterion.maxPoints,
        weightPercent: criterion.weightPercent,
        weightedContribution: contribution,
        clarificationOutstanding,
        reviewerName: assessment?.reviewerName ?? 'Not assessed',
        reviewerRole: assessment?.reviewerRole ?? 'none',
      });
      if (criterion.mandatory) {
        const status = assessment?.status ?? 'not_assessed';
        compliance.push({
          submissionId,
          bidderNameEn: personName,
          bidderNameFr: personName,
          submissionVersion: 1,
          nomineeName: personName,
          roleTitleEn: role.titleEn,
          criterionTitleEn: criterion.titleEn,
          status,
          mandatory: true,
          dependsOn: assessment?.dependsOn,
          noteEn:
            status === 'not_evidenced'
              ? 'Evidence gap — human reviewer applies the mandatory requirement rule.'
              : status === 'not_met'
                ? 'Mandatory requirement not met on the recorded evidence.'
                : status === 'pending_verification'
                  ? 'Verification pending; no automatic rejection.'
                  : assessment?.rationale ?? 'Not assessed.',
          noteFr:
            status === 'not_evidenced'
              ? 'Lacune de preuve — l’évaluateur applique la règle obligatoire.'
              : status === 'not_met'
                ? 'Exigence obligatoire non satisfaite selon les preuves consignées.'
                : status === 'pending_verification'
                  ? 'Vérification en attente ; aucun rejet automatique.'
                  : assessment?.rationale ?? 'Non évalué.',
        });
      }
    }
  }

  // Team decisions are read only through the team workspace, which applies withdrawals.
  const ordinary = evaluation.assessments.filter((a) => !a.memberKey);
  for (const assessment of ordinary) {
    if (assessment.assignmentId !== assignment.id) continue;
    const key = `${assessment.submissionId}:${assessment.subjectId}:${assessment.criterionId}:${assessment.reviewerId}`;
    if (seenPanel.has(key)) continue;
    const later = ordinary.filter(
      (a) =>
        a.submissionId === assessment.submissionId &&
        a.subjectId === assessment.subjectId &&
        a.criterionId === assessment.criterionId &&
        a.reviewerId === assessment.reviewerId
    );
    const latest = later[later.length - 1];
    seenPanel.add(key);
    if (restsOnChangedStanding(state, latest)) continue;
    panelDecisions.push({
      submissionId: latest.submissionId,
      reviewerName: latest.reviewerName,
      reviewerRole: latest.reviewerRole,
      subjectId: latest.subjectId,
      criterionId: latest.criterionId,
      status: latest.status,
      score: latest.score,
      rationale: latest.rationale,
      dependsOn: latest.dependsOn,
      updatedAt: latest.updatedAt,
      overrideReason: latest.overrideReason,
    });
  }

  return {
    rows,
    compliance,
    submissionVersions: [
      ...submissions.map((s) => ({
        submissionId: s.id,
        bidderNameEn: s.bidderNameEn,
        bidderNameFr: s.bidderNameFr,
        versionNumber: s.versionNumber,
        receivedAt: s.receivedAt,
      })),
      ...shortlistEntries.map((entry) => ({
        submissionId: `shortlist-${assignment.id}-${entry.personId}`,
        bidderNameEn: `${getPerson(state, entry.personId)?.fullName ?? entry.personId} (shortlist)`,
        bidderNameFr: `${getPerson(state, entry.personId)?.fullName ?? entry.personId} (liste restreinte)`,
        versionNumber: 1,
        receivedAt: entry.addedAt,
      })),
    ],
    clarifications: assignment.clarifications.map((c) => ({
      id: c.id,
      question: c.question,
      response: c.responseText ?? '',
      status: c.status,
    })),
    panelDecisions,
  };
}

function reportBasis(state: DemoState, assignment: AssignmentRecord) {
  const submissions = getCurrentSubmissions(getEvaluationState(state).submissions, assignment.id);
  const entries = (assignment.shortlist ?? []).filter((e) => e.status !== 'withdrawn');
  // What each listed certificate is worth now, so a later downgrade retires the draft.
  const certificates = [...submissions.map((s) => s.snapshot), ...entries.map((e) => e.snapshot)]
    .flatMap((snapshot) => snapshot.items)
    .filter((i) => i.evidenceType === 'credential' && i.ownerPersonId)
    .map((i) => {
      const now = authorisedCredentials(state, i.ownerPersonId as Exclude<PersonaId, 'visitor'>, [i.refId]).find((c) => c.id === i.refId);
      return `${i.refId}:${now?.verificationSource}:${now?.validity}`;
    })
    .sort();
  // A bid or shortlist entry keeps its old snapshot after a reassessment, so a draft made before one must be made again.
  const rulesReassessed = [
    ...submissions.flatMap((s) => detectEvidenceChanges(state, s.id).map((c) => ({ c, member: `${s.id}:${c.key.split(':')[0]}` }))),
    ...entries.flatMap((e) => detectShortlistEvidenceChanges(state, e).map((c) => ({ c, member: e.id }))),
  ]
    .filter(({ c, member }) => c.unproven && reassessedUnderCurrentRule(assignment, member))
    .map(({ c, member }) => `${member}:${c.key}`);
  return JSON.stringify([
    ...(rulesReassessed.length ? [rulesReassessed.sort()] : []),
    submissions.map((s) => s.id).sort(),
    entries.map((e) => JSON.stringify([e.personId, e.roleId, e.snapshot])).sort(),
    certificates,
  ]);
}

export function createReportDraft(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  note = ''
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const mutationBlock = assignmentMutationBlock(state, assignment);
  if (mutationBlock) return { nextState: state, error: mutationBlock };
  const role = getAssignmentRole(state, actor, assignment);
  if ((!role || !['owner', 'chair', 'approver'].includes(role)) && !actsByDelegation(state, actor, assignment, role)) {
    return { nextState: state, error: 'report_permission_required' };
  }
  if (lacks(state, actor, assignment, 'report.create')) return refused(state);
  const rubric = getActiveRubric(assignment);
  if (!rubric || rubric.status !== 'approved') return { nextState: state, error: 'approved_rubric_required' };
  const evaluation = getEvaluationState(state);
  const existing = evaluation.reports.filter((r) => r.assignmentId === assignmentId);
  const versionNumber = Math.max(0, ...existing.map((r) => r.versionNumber)) + 1;
  const content = buildReportContent(state, assignment, rubric, 'consensus');
  const report: EvaluationReport = {
    id: `report-${assignmentId}-v${versionNumber}`,
    assignmentId,
    rubricVersionId: rubric.id,
    rubricVersionNumber: rubric.version,
    versionNumber,
    status: 'draft',
    note: note.trim(),
    noteDependsOn: evidenceDependencies(state, assignmentId),
    createdAt: state.currentReferenceDate,
    createdByPersonId: actor,
    rows: content.rows,
    compliance: content.compliance,
    submissionVersions: content.submissionVersions,
    clarifications: content.clarifications,
    panelDecisions: content.panelDecisions,
    finalDecision: assignment.decisions[assignment.decisions.length - 1],
    approvals: [],
    basis: reportBasis(state, assignment),
  };
  return {
    nextState: withEvaluation(state, { ...evaluation, reports: [...evaluation.reports, report] }),
    data: { reportId: report.id },
  };
}

export function approveReport(
  state: DemoState,
  actor: PersonaId,
  reportId: string,
  note = ''
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, getEvaluationState(state).reports.find((r) => r.id === reportId)?.assignmentId ?? '');
  if (conflicted) return { nextState: state, error: conflicted };
  const evaluation = getEvaluationState(state);
  const report = evaluation.reports.find((r) => r.id === reportId);
  if (!report) return { nextState: state, error: 'report_not_found' };
  const assignment = findAssignment(state, report.assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const mutationBlock = assignmentMutationBlock(state, assignment, true);
  if (mutationBlock) return { nextState: state, error: mutationBlock };
  const member = getAssignedPanelMember(assignment, actor, ['approver']);
  const institutionalApprover =
    getAssignmentWorkspaceType(state, assignment) !== 'procurement' &&
    hasInstitutionalPermissionRaw(state, actor, assignment.buyerOrgId, 'report.approve');
  if (!member && !institutionalApprover) return { nextState: state, error: 'approver_required' };
  if (lacks(state, actor, assignment, 'report.approve')) return refused(state);
  if (report.status !== 'draft') return { nextState: state, error: 'report_not_draft' };
  if (assignment.status !== 'approval') return { nextState: state, error: 'assignment_not_in_approval' };
  if (!assignment.decisions.length) return { nextState: state, error: 'final_decision_required' };
  // The draft must still describe the current bids and shortlist, and nothing under them may have lapsed.
  if (report.basis !== reportBasis(state, assignment)) return { nextState: state, error: 'report_outdated' };
  const held = [
    ...getCurrentSubmissions(evaluation.submissions, assignment.id).flatMap((x) =>
      detectEvidenceChanges(state, x.id).map((change) => ({ change, member: `${x.id}:${change.key.split(':')[0]}` }))
    ),
    ...(assignment.shortlist ?? [])
      .filter((e) => e.status !== 'withdrawn')
      .flatMap((e) => detectShortlistEvidenceChanges(state, e).map((change) => ({ change, member: e.id }))),
  ].filter((h) => h.change.holdsApproval);
  if (held.some((h) => !h.change.unproven)) return { nextState: state, error: 'evidence_changed_reassessment_required' };
  if (held.some((h) => !reassessedUnderCurrentRule(assignment, h.member))) {
    const waiting = held.filter((h) => !reassessedUnderCurrentRule(assignment, h.member));
    const error = waiting.some((h) => h.change.unproven === 'history') ? 'unconfirmed_history_reassessment_required' : 'earlier_evidence_rule_reassessment_required';
    return { nextState: state, error };
  }
  const approvedAt = state.currentReferenceDate;
  const nextReports = evaluation.reports.map((r) => {
    if (r.id === reportId) {
      return {
        ...r,
        status: 'approved' as const,
        approvedAt,
        approvedByPersonId: actor,
        approvals: [
          ...r.approvals,
          {
            role: 'approver' as const,
            personId: actor,
            personName: getPerson(state, actor)?.fullName ?? actor,
            approvedAt,
            note: note.trim() || 'Approved by authorised decision-maker.',
            dependsOn: evidenceDependencies(state, report.assignmentId),
          },
        ],
      };
    }
    if (r.assignmentId === report.assignmentId && r.status === 'approved') {
      return {
        ...r,
        status: 'superseded' as const,
        supersededAt: approvedAt,
        supersededById: reportId,
      };
    }
    return r;
  });
  const nextAssignment: AssignmentRecord = {
    ...assignment,
    status: 'completed',
    updatedAt: approvedAt,
    statusHistory: [
      ...assignment.statusHistory,
      { status: 'completed', at: approvedAt, by: actor, reason: `Approved report v${report.versionNumber}` },
    ],
  };
  const nextSubmissions = evaluation.submissions.map((s) =>
    s.assignmentId === assignment.id
      ? { ...s, snapshot: { ...s.snapshot, closedAt: s.snapshot.closedAt ?? approvedAt } }
      : s
  );
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      reports: nextReports,
      assignments: evaluation.assignments.map((a) => (a.id === assignment.id ? nextAssignment : a)),
      submissions: nextSubmissions,
    }),
    data: { reportId },
  };
}

export function previewReport(
  state: DemoState,
  viewerId: PersonaId,
  reportId: string
): { authorized: boolean; report?: EvaluationReport; canExport?: boolean; reason?: string } {
  const evaluation = getEvaluationState(state);
  const report = evaluation.reports.find((r) => r.id === reportId);
  if (!report) return { authorized: false, reason: 'report_not_found' };
  const assignment = findAssignment(state, report.assignmentId);
  if (!assignment) return { authorized: false, reason: 'assignment_not_found' };
  const role = getAssignmentRole(state, viewerId, assignment);
  if (!role || lacks(state, viewerId, assignment, 'reports.view')) return { authorized: false, reason: 'report_permission_required' };
  const canExport =
    (['owner', 'chair', 'approver'].includes(role) || actsByDelegation(state, viewerId, assignment, role)) && report.status !== 'draft' && !lacks(state, viewerId, assignment, 'report.export');
  return { authorized: true, report: reportAsReadable(state, report), canExport };
}

function csvCell(value: string | number | null | undefined): string {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^\s*[=+\-@]|^[\t\r]/.test(text)) text = `'${text}`; // no spreadsheet formulas from imported text
  if (/[",\r\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function exportEvaluationReport(
  state: DemoState,
  viewerId: PersonaId,
  reportId: string,
  format: 'csv' | 'markdown'
): { ok: boolean; error?: string; filename?: string; content?: string; mime?: string } {
  const conflicted = conflictBlock(state, viewerId, getEvaluationState(state).reports.find((r) => r.id === reportId)?.assignmentId ?? '');
  if (conflicted) return { ok: false, error: conflicted };
  const evaluation = getEvaluationState(state);
  const stored = evaluation.reports.find((r) => r.id === reportId);
  if (!stored) return { ok: false, error: 'report_not_found' };
  const report = reportAsReadable(state, stored);
  const assignment = findAssignment(state, report.assignmentId);
  if (!assignment) return { ok: false, error: 'assignment_not_found' };
  const role = getAssignmentRole(state, viewerId, assignment);
  const delegated = actsByDelegation(state, viewerId, assignment, role);
  // Exporting hands over the contents, so in an agency it also needs permission to read the report.
  if (!role || (!['owner', 'chair', 'approver'].includes(role) && !delegated) || lacks(state, viewerId, assignment, 'report.export') || (isRecruitmentAgency(state, assignment.buyerOrgId) && lacks(state, viewerId, assignment, 'reports.view'))) {
    return { ok: false, error: 'report_export_denied' };
  }
  if (report.status === 'draft') return { ok: false, error: 'report_not_approved' };
  const rubric = assignment.rubricVersions.find((r) => r.id === report.rubricVersionId);
  const label = report.status === 'superseded' ? 'SUPERSEDED' : 'APPROVED';
  const filename = `${assignment.reference}-report-v${report.versionNumber}-${report.status}.${format === 'csv' ? 'csv' : 'md'}`;

  if (format === 'csv') {
    const header = [
      'Report version',
      'Report status',
      'Assignment reference',
      'Assignment title',
      'Rubric version',
      'Submission',
      'Submission version',
      'Role',
      'Subject',
      'Criterion',
      'Mandatory',
      'Assessment status',
      'Evidence status',
      'Evidence references',
      'Score',
      'Max points',
      'Weight percent',
      'Weighted contribution',
      'Clarification outstanding',
      'Rationale',
      'Reviewer',
    ];
    const lines = [header.map(csvCell).join(',')];
    for (const row of report.rows) {
      lines.push(
        [
          `v${report.versionNumber} (${label})`,
          report.status,
          assignment.reference,
          assignment.titleEn,
          `v${report.rubricVersionNumber}`,
          row.bidderNameEn,
          `v${row.submissionVersion}`,
          row.roleTitleEn,
          row.subjectName,
          row.criterionTitleEn,
          row.mandatory ? 'yes' : 'no',
          row.assessmentStatus,
          row.evidenceStatus,
          row.evidenceRefs.join(' | '),
          row.score,
          row.maxPoints,
          row.weightPercent,
          row.weightedContribution,
          row.clarificationOutstanding ? 'yes' : 'no',
          row.rationale,
          `${row.reviewerName} (${row.reviewerRole})`,
        ]
          .map(csvCell)
          .join(',')
      );
    }
    return { ok: true, filename, content: lines.join('\n'), mime: 'text/csv' };
  }

  const lines: string[] = [];
  lines.push(`# Evaluation decision report — ${assignment.reference}`);
  lines.push('');
  lines.push(`Report version: v${report.versionNumber} (${label})`);
  lines.push(`Report status: ${report.status}`);
  lines.push(`Assignment: ${assignment.titleEn} / ${assignment.titleFr}`);
  lines.push(`Procuring institution: ${state.organisations.find((o) => o.id === assignment.buyerOrgId)?.name ?? assignment.buyerOrgId}`);
  lines.push(`TOR version: ${assignment.torTitle} (${assignment.torSourceDoc})`);
  lines.push(`Approved rubric: v${report.rubricVersionNumber} (${report.rubricVersionId})`);
  lines.push(`Generated: ${report.createdAt} by ${getPerson(state, report.createdByPersonId)?.fullName ?? report.createdByPersonId}`);
  if (report.approvedAt) lines.push(`Approved: ${report.approvedAt} by ${getPerson(state, report.approvedByPersonId ?? 'buyer')?.fullName ?? report.approvedByPersonId}`);
  if (report.status === 'superseded') lines.push(`Superseded by: ${report.supersededById ?? 'newer report'}`);
  lines.push('');
  lines.push('## Approved criteria and weights');
  for (const role of rubric?.roles ?? []) {
    lines.push(`- ${role.titleEn} (${role.keyExpertRef}) — role weight ${role.weightPoints} points; max score ${role.maxScore}; vacancy rule: ${role.vacantTreatment}`);
    for (const criterion of rubric?.criteria.filter((c) => c.roleId === role.id) ?? []) {
      lines.push(
        `  - ${criterion.titleEn} — ${criterion.mandatory ? 'mandatory' : `scored, weight ${criterion.weightPercent}%, max ${criterion.maxPoints}`}; source ${criterion.sourceRef.section ?? ''} ${criterion.sourceRef.page ?? ''}`.trim()
      );
    }
  }
  lines.push('');
  lines.push('## Submission versions');
  for (const s of report.submissionVersions) {
    lines.push(`- ${s.bidderNameEn} — version ${s.versionNumber} (${s.submissionId}), received ${s.receivedAt}`);
  }
  lines.push('');
  lines.push('## Mandatory compliance (separate from numerical scores)');
  for (const c of report.compliance) {
    lines.push(`- ${c.bidderNameEn} · ${c.nomineeName ?? 'Firm'} · ${c.criterionTitleEn}: ${c.status} — ${c.noteEn}`);
  }
  lines.push('');
  lines.push('## Evaluation matrix and calculations');
  for (const row of report.rows) {
    lines.push(
      `- ${row.bidderNameEn} v${row.submissionVersion} · ${row.roleTitleEn} · ${row.subjectName} · ${row.criterionTitleEn}: ${row.assessmentStatus}; score ${row.score ?? '—'}/${row.maxPoints}; weight ${row.weightPercent}%; contribution ${row.weightedContribution ?? '—'}; evidence: ${row.evidenceRefs.join(' | ') || 'none'}; rationale: ${row.rationale}; reviewer: ${row.reviewerName} (${row.reviewerRole})`
    );
  }
  lines.push('');
  lines.push('## Clarifications');
  if (!report.clarifications.length) lines.push('- None recorded.');
  for (const c of report.clarifications) {
    lines.push(`- ${c.id} [${c.status}]: ${c.question} — response: ${c.response || 'none'}`);
  }
  lines.push('');
  lines.push('## Panel assessments and reasons');
  for (const p of report.panelDecisions) {
    lines.push(
      `- ${p.reviewerName} (${p.reviewerRole}) · ${p.subjectId} · ${p.criterionId}: ${p.status}; score ${p.score ?? '—'}; ${p.rationale}${p.overrideReason ? `; override reason: ${p.overrideReason}` : ''} (${p.updatedAt})`
    );
  }
  lines.push('');
  lines.push('## Final human decision');
  if (report.finalDecision) {
    lines.push(
      `- ${report.finalDecision.decision} by ${report.finalDecision.decidedByName} on ${report.finalDecision.decidedAt}: ${report.finalDecision.reason} (authority: ${report.finalDecision.authorityNote})`
    );
  } else {
    lines.push('- No final decision recorded.');
  }
  lines.push('');
  lines.push('## Approvals and timestamps');
  if (!report.approvals.length) lines.push('- Not approved.');
  for (const a of report.approvals) {
    lines.push(`- ${a.personName} (${a.role}) approved on ${a.approvedAt}: ${a.note}`);
  }
  lines.push('');
  lines.push('Synthetic prototype report. No automatic award, hire or rejection is made.');
  return { ok: true, filename, content: lines.join('\n'), mime: 'text/markdown' };
}

export interface ProcurementAssignmentSummary {
  assignment: AssignmentRecord;
  role: NonNullable<ReturnType<typeof getAssignmentRole>>;
  submissionCount: number;
  eligibleCount: number;
  openClarifications: number;
  pendingReassessments: number;
  reportStatus: 'none' | 'draft' | 'approved' | 'superseded';
  nextActionKey: string;
}

export interface ProcurementWorkspaceProjection {
  authorized: true;
  organisation: { id: string; name: string } | undefined;
  assignments: ProcurementAssignmentSummary[];
}

export function projectProcurementWorkspace(
  state: DemoState,
  viewerId: PersonaId
): ProcurementWorkspaceProjection | { authorized: false; reason: string } {
  if (!canUseProcurementWorkspace(state, viewerId)) {
    return { authorized: false, reason: 'procurement_not_authorized' };
  }
  const evaluation = getEvaluationState(state);
  const org = getProcurementOrganisation(state, viewerId);
  const assignments = listVisibleAssignments(state, viewerId).map((assignment) => {
    const role = getAssignmentRole(state, viewerId, assignment)!;
    const subs = getCurrentSubmissions(evaluation.submissions, assignment.id);
    const reports = evaluation.reports.filter((r) => r.assignmentId === assignment.id);
    const approved = reports.find((r) => r.status === 'approved');
    const reportStatus: ProcurementAssignmentSummary['reportStatus'] =
      reports.length === 0
        ? 'none'
        : approved
          ? 'approved'
          : reports.some((r) => r.status === 'draft')
            ? 'draft'
            : 'superseded';
    const pendingReassessments = evaluation.reassessments.filter(
      (r) => r.assignmentId === assignment.id && r.status === 'available'
    ).length;
    let nextActionKey = 'review_assignment';
    if (assignment.status === 'draft') nextActionKey = 'review_tor_and_approve_rubric';
    else if (assignment.status === 'approved') nextActionKey = 'open_submissions';
    else if (assignment.status === 'receiving_submissions') nextActionKey = 'monitor_submissions';
    else if (assignment.status === 'evaluation') nextActionKey = pendingReassessments ? 'review_reassessment' : 'complete_panel_assessment';
    else if (assignment.status === 'approval') nextActionKey = 'record_decision_and_approve_report';
    else nextActionKey = 'review_completed_report';
    return {
      assignment,
      role,
      submissionCount: subs.length,
      eligibleCount: subs.filter((s) => s.status === 'eligible' || s.status === 'submitted').length,
      openClarifications: assignment.clarifications.filter((c) => c.status === 'requested').length,
      pendingReassessments,
      reportStatus,
      nextActionKey,
    };
  });
  return {
    authorized: true,
    organisation: org ? { id: org.id, name: org.name } : undefined,
    assignments,
  };
}

export interface AssignmentWorkspaceProjection {
  authorized: true;
  role: NonNullable<ReturnType<typeof getAssignmentRole>>;
  assignment: AssignmentRecord;
  rubric: RubricVersion | undefined;
  draftRubric: RubricVersion | undefined;
  submissions: BidSubmission[];
  assessments: CriterionAssessment[];
  reports: EvaluationReport[];
  reassessments: Reassessment[];
  evidenceRequests: EvaluationEvidenceRequest[];
  candidateShares: CandidateShare[];
  buyerOrgName: string;
}

/** The earlier screens get none of the team workspace's fields or stored shortlist evidence. */
const withoutTeamWorkspace = (assignment: AssignmentRecord): AssignmentRecord => ({
  ...assignment,
  teamEvaluations: undefined,
  teamAudit: undefined,
  teamReports: undefined,
  teamDraft: undefined,
  relatedExperience: undefined,
  // Invited addresses, awaited names and shortlist grants are the buyer's working data.
  privateInvitations: undefined,
  awaitingPassport: undefined,
  shortlistShares: undefined,
  removedShortlist: undefined,
  shortlist: assignment.shortlist?.map((e) => ({ ...e, snapshot: { ...e.snapshot, items: [] }, snapshotHistory: [], evidenceDecisions: [] })),
});

export function projectEvaluationAssignment(
  state: DemoState,
  viewerId: PersonaId,
  assignmentId: string
): AssignmentWorkspaceProjection | { authorized: false; reason: string } {
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { authorized: false, reason: 'assignment_not_found' };
  const role = getAssignmentRole(state, viewerId, assignment);
  if (!role || lacksCandidateReading(state, viewerId, assignment)) return { authorized: false, reason: 'assignment_not_authorized' };
  const evaluation = getEvaluationState(state);
  const financialRestricted =
    assignment.financialGate.restricted && assignment.financialGate.openingStage !== 'opened';
  const submissions = evaluation.submissions
    .filter((s) => s.assignmentId === assignmentId)
    .map((s) => {
      const sanitizedNominees = s.nominees.map((n) => {
        const { internalNote: _ignored, ...rest } = n as Nominee & { internalNote?: string };
        return rest;
      });
      // Nominee evidence is handed on as it may be read today; the stored snapshot is untouched.
      const permitted = new Map(
        s.nominees
          .flatMap((n) => submittedItemsAsNow(state, assignmentId, n, s.snapshot.items.filter((i) => i.key.startsWith(`${n.id}:`))))
          .map((i) => [i.key, i])
      );
      const snapshot = {
        ...s.snapshot,
        items: s.snapshot.items.flatMap((i) => (s.nominees.some((n) => i.key.startsWith(`${n.id}:`)) ? permitted.get(i.key) ?? [] : [i])),
      };
      if (!financialRestricted) return { ...s, snapshot, nominees: sanitizedNominees };
      return {
        ...s,
        snapshot,
        nominees: sanitizedNominees,
        financial: {
          sealed: true,
          summary: 'Restricted — sealed financial envelope. Opening conditions are not satisfied.',
          amountLabel: undefined,
        },
        proposal: {
          ...s.proposal,
          documents: s.proposal.documents.filter((d) => d.docType !== 'financial'),
        },
      };
    });
  const canSeeAllIndividual = role === 'owner' || role === 'chair' || role === 'approver';
  const assessments = evaluation.assessments.filter((a) => {
    if (a.assignmentId !== assignmentId || a.memberKey) return false;
    if (canSeeAllIndividual) return true;
    return a.reviewerId === viewerId || a.reviewerId === 'consensus';
  });
  const assignmentForView: AssignmentRecord = {
    ...withoutTeamWorkspace(assignment),
    clarifications: assignment.clarifications.map((c) => ({ ...c, question: c.question })),
    decisions: assignmentDecisions(state, assignmentId),
  };
  const hidden = withdrawnSubjects(state, assignmentId);
  return {
    authorized: true,
    role,
    assignment: assignmentForView,
    rubric: getActiveRubric(assignment),
    draftRubric: getLatestDraftRubric(assignment),
    submissions,
    assessments: assessments.map((a) => (textWithheld(state, assignmentId, a.dependsOn, () => hidden.covers(a.submissionId, a.subjectId)) ? withheldAssessment(a) : a)),
    // The draft's fingerprint holds stored snapshots, so it stays behind.
    reports: evaluation.reports.filter((r) => r.assignmentId === assignmentId && !(isRecruitmentAgency(state, assignment.buyerOrgId) && lacks(state, viewerId, assignment, 'reports.view'))).map(({ basis: _basis, ...r }) => reportAsReadable(state, r)),
    reassessments: evaluation.reassessments.filter((r) => r.assignmentId === assignmentId),
    evidenceRequests: evaluation.evidenceRequests.filter((r) => r.assignmentId === assignmentId),
    // An unanswered private request would reveal that the address belongs to a passport.
    candidateShares: evaluation.candidateShares.filter((s) => s.assignmentId === assignmentId && (!s.holderSelects || s.status === 'granted')),
    buyerOrgName: state.organisations.find((o) => o.id === assignment.buyerOrgId)?.name ?? assignment.buyerOrgId,
  };
}

export interface BidExerciseProjection {
  authorized: true;
  exercise: BidExercise;
  assignment: AssignmentRecord;
  rubric: RubricVersion | undefined;
  estimate: ReturnType<typeof estimateBidExercise>;
  evidenceRequests: EvaluationEvidenceRequest[];
}

export function projectBidExercise(
  state: DemoState,
  viewerId: PersonaId,
  exerciseId: string
): BidExerciseProjection | { authorized: false; reason: string } {
  const evaluation = getEvaluationState(state);
  const exercise = evaluation.bidExercises.find((e) => e.id === exerciseId);
  if (!exercise) return { authorized: false, reason: 'exercise_not_found' };
  if (!canAccessBidExercise(state, viewerId, exercise) || !mayReadBid(state, viewerId, exercise.bidderOrgId)) {
    return { authorized: false, reason: 'bid_not_authorized' };
  }
  const assignment = findAssignment(state, exercise.assignmentId);
  if (!assignment) return { authorized: false, reason: 'assignment_not_found' };
  const rubric = getActiveRubric(assignment) ?? getLatestDraftRubric(assignment);
  return {
    authorized: true,
    exercise,
    assignment: {
      ...withoutTeamWorkspace(assignment),
      // A bidder gets no shortlist at all.
      shortlist: undefined,
      clarifications: [],
      decisions: [],
      panel: [],
      authorisedParticipantIds: [],
    },
    rubric,
    estimate: estimateBidExercise(state, exerciseId),
    evidenceRequests: evaluation.evidenceRequests.filter(
      (r) => r.assignmentId === exercise.assignmentId && r.targetPersonId === exercise.ownerPersonId
    ),
  };
}

export function extractTorRequirements(state: DemoState, sampleDocId: string): RubricCriterion[] {
  const doc = getEvaluationState(state).sampleTorDocuments.find((d) => d.id === sampleDocId);
  if (!doc) return [];
  return doc.proposedRequirements.map((c) => ({
    ...c,
    sourceRef: { ...c.sourceRef },
    relevanceKeywords: c.relevanceKeywords ? [...c.relevanceKeywords] : undefined,
    extractedSuggestion: true,
  }));
}

export function applyTorExtraction(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  sampleDocId: string
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const mutationBlock = assignmentMutationBlock(state, assignment, true);
  if (mutationBlock) return { nextState: state, error: mutationBlock };
  const role = getAssignmentRole(state, actor, assignment);
  if ((role !== 'owner' && role !== 'chair') && !actsByDelegation(state, actor, assignment, role)) return { nextState: state, error: 'assignment_not_authorized' };
  // Combined TOR extraction and rubric drafting: each side needs its own permission.
  if (lacksAll(state, actor, assignment, 'tor.manage', 'rubric.edit')) return refused(state);
  const draft = getLatestDraftRubric(assignment);
  if (!draft) return { nextState: state, error: 'draft_rubric_required' };
  const doc = getEvaluationState(state).sampleTorDocuments.find((d) => d.id === sampleDocId);
  if (!doc) return { nextState: state, error: 'tor_document_not_found' };
  const sampleRoles = getSampleTorRoles(doc);
  const nextRoles = [...draft.roles];
  for (const sampleRole of sampleRoles) {
    if (!nextRoles.some((r) => r.id === sampleRole.id)) nextRoles.push({ ...sampleRole });
  }
  const nextCriteria = [...draft.criteria];
  for (const proposed of doc.proposedRequirements) {
    if (!nextCriteria.some((c) => c.id === proposed.id)) {
      nextCriteria.push({
        ...proposed,
        sourceRef: { ...proposed.sourceRef },
        relevanceKeywords: proposed.relevanceKeywords ? [...proposed.relevanceKeywords] : undefined,
        extractedSuggestion: true,
      });
    }
  }
  const evaluation = getEvaluationState(state);
  const nextAssignment: AssignmentRecord = {
    ...assignment,
    torSourceDoc: doc.sourceLabel,
    torTitle: assignment.torTitle || doc.titleEn,
    torText: doc.sections.map((s) => `[${s.reference}] ${s.textEn}`).join('\n\n'),
    updatedAt: state.currentReferenceDate,
    rubricVersions: assignment.rubricVersions.map((r) =>
      r.id !== draft.id ? r : { ...r, roles: nextRoles, criteria: nextCriteria }
    ),
  };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      assignments: evaluation.assignments.map((a) => (a.id === assignmentId ? nextAssignment : a)),
    }),
  };
}

function getSampleTorRoles(doc: EvaluationState['sampleTorDocuments'][number]): RubricRole[] {
  return (doc.proposedRoles ?? []).map((r) => ({ ...r }));
}

export interface OperatorEvaluationSummary {
  authorized: boolean;
  reason?: string;
  totals?: {
    assignments: number;
    byStatus: Record<AssignmentStatus, number>;
    submissions: number;
    pendingReassessments: number;
    draftReports: number;
    approvedReports: number;
    openClarifications: number;
    supportFlags: number;
  };
  rows?: {
    assignmentId: string;
    reference: string;
    titleEn: string;
    titleFr: string;
    buyerOrgName: string;
    status: AssignmentStatus;
    submissionCount: number;
    rubricVersion: number | null;
    hasPendingReassessment: boolean;
    reportStatus: 'none' | 'draft' | 'approved';
    flagCount: number;
  }[];
}

export function getOperatorEvaluationSummary(
  state: DemoState,
  actor: PersonaId
): OperatorEvaluationSummary {
  if (!isOperatorPersona(actor) || !hasOperatorPermission(state, actor, 'evaluations.view')) {
    return { authorized: false, reason: 'operator_permission_denied' };
  }
  const evaluation = getEvaluationState(state);
  const byStatus: Record<AssignmentStatus, number> = {
    draft: 0,
    approved: 0,
    receiving_submissions: 0,
    evaluation: 0,
    approval: 0,
    completed: 0,
  };
  for (const a of evaluation.assignments) byStatus[a.status] += 1;
  return {
    authorized: true,
    totals: {
      assignments: evaluation.assignments.length,
      byStatus,
      submissions: getCurrentSubmissions(evaluation.submissions).length,
      pendingReassessments: evaluation.reassessments.filter((r) => r.status === 'available').length,
      draftReports: evaluation.reports.filter((r) => r.status === 'draft').length,
      approvedReports: evaluation.reports.filter((r) => r.status === 'approved').length,
      openClarifications: evaluation.assignments.reduce(
        (sum, a) => sum + a.clarifications.filter((c) => c.status === 'requested').length,
        0
      ),
      supportFlags: evaluation.operatorFlags.length,
    },
    rows: evaluation.assignments.map((assignment) => {
      const reports = evaluation.reports.filter((r) => r.assignmentId === assignment.id);
      const approved = reports.some((r) => r.status === 'approved');
      const rubric = getActiveRubric(assignment);
      return {
        assignmentId: assignment.id,
        reference: assignment.reference,
        titleEn: assignment.titleEn,
        titleFr: assignment.titleFr,
        buyerOrgName: state.organisations.find((o) => o.id === assignment.buyerOrgId)?.name ?? assignment.buyerOrgId,
        status: assignment.status,
        submissionCount: getCurrentSubmissions(evaluation.submissions, assignment.id).length,
        rubricVersion: rubric?.version ?? null,
        hasPendingReassessment: evaluation.reassessments.some(
          (r) => r.assignmentId === assignment.id && r.status === 'available'
        ),
        reportStatus: approved ? 'approved' : reports.some((r) => r.status === 'draft') ? 'draft' : 'none',
        flagCount: evaluation.operatorFlags.filter((f) => f.assignmentId === assignment.id).length,
      };
    }),
  };
}

export function recordEvaluationOperatorFlag(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  reason: string
): { nextState: DemoState; error?: string; target?: string; targetLabel?: string; detail?: string } {
  if (!isOperatorPersona(actor) || !hasOperatorPermission(state, actor, 'evaluations.flag')) {
    return { nextState: state, error: 'denied' };
  }
  if (!reason.trim()) return { nextState: state, error: 'reason' };
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'target' };
  const evaluation = getEvaluationState(state);
  const index = evaluation.operatorFlags.length;
  const totalMinutes = 9 * 60 + ((index + 1) * 11) % (10 * 60);
  const time = `${String(Math.floor(totalMinutes / 60)).padStart(2, '0')}:${String(totalMinutes % 60).padStart(2, '0')}`;
  const flag = {
    id: `evalflag-${index + 1}`,
    assignmentId,
    reason: reason.trim(),
    actor,
    date: state.currentReferenceDate,
    time,
  };
  return {
    nextState: withEvaluation(state, {
      ...evaluation,
      operatorFlags: [...evaluation.operatorFlags, flag],
    }),
    target: assignment.reference,
    targetLabel: assignment.titleEn,
    detail: 'Aggregate evaluation support flag recorded; no bid, score, panel note or decision was changed.',
  };
}

