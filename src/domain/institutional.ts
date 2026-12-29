import { authorisedCredentials } from './qualificationEvidence';
import { hasOrgIssuingAuthority, hasOrgVerificationAuthority, withinAwardAuthority } from './orgAuthority';
import { calculateMaxPossibleMonths } from './evidence';
import type {
  DemoState,
  InstitutionMembership,
  InstitutionalPermission,
  InstitutionWorkspaceType,
  PersonaId,
  WorkRecord,
} from './types';
import type {
  AssignmentRecord,
  AssignmentShortlistEntry,
  BidSubmission,
  CriterionAssessment,
  EvidenceAssessmentStatus,
  EvidenceConfidence,
  EvidenceDocument,
  EvidenceReference,
  EvidenceSnapshot,
  Nominee,
  RubricCriterion,
  RubricVersion,
  ShortlistShare,
} from './evaluationTypes';
import type {
  CredentialVerificationRequest,
  InstitutionAnalyticsProjection,
  InstitutionWorkspaceContext,
  InstitutionalCandidateSummary,
  ExperienceExclusion,
  InstitutionalDiscoveryFilters,
  InstitutionalEvidenceCriterion,
  InstitutionalEvidenceReview,
  InstitutionalMatrixFilter,
  InstitutionalMatrixResult,
  InstitutionalMatrixRow,
  InstitutionalMatrixSummary,
  InstitutionalPartnership,
  InstitutionalReadinessProjection,
  InstitutionalReadinessRole,
  InstitutionalState,
  SharedShortlistPreview,
  SubmissionMatrixSummary,
} from './institutionalTypes';
import { isPlatformAccountActive } from './operator';
import { isListedPublicly, listedPerson } from './passportPublic';
import { isOperatorPersona } from './operatorExtended';
import { isPartnerOperationalAccessBlocked } from './organisationIdentity';
import type { EvaluationResult } from './evaluation';
import {
  conflictBlock,
  calculateQualifyingMonths,
  calculateShortlistCandidate,
  calculateSubmission,
  captureInstitutionalSnapshot,
  detectShortlistEvidenceChanges,
  reassessedUnderCurrentRule,
  detectEvidenceChanges,
  findAssignment,
  getActiveRubric,
  getAssignmentRole,
  lacksCandidateReading,
  getAssignmentWorkspaceType,
  getCurrentSubmissions,
  getEvaluationState,
  getLatestDraftRubric,
  getShortlistProbe,
  getShortlistQualifyingMonths,
  getSnapshotQualifyingMonths,
  submittedItemsAsNow,
  hasInstitutionalPermissionRaw,
  resolveAssessment,
  suggestEvidenceMatch,
  suggestShortlistCriterion,
  assignmentDecisions,
} from './evaluation';
import { resolveEffectiveEvidence } from './evidence';

export interface InstitutionalResult {
  nextState: DemoState;
  error?: string;
  data?: unknown;
}

const EMPTY_INSTITUTIONAL_STATE: InstitutionalState = {
  memberships: [],
  partnerships: [],
  credentialRequests: [],
  audit: [],
};

export function getInstitutionalState(state: DemoState): InstitutionalState {
  return state.institutional ?? EMPTY_INSTITUTIONAL_STATE;
}

export function getInstitutionMemberships(
  state: DemoState,
  personId: PersonaId
): InstitutionMembership[] {
  return getInstitutionalState(state).memberships.filter((m) => m.personId === personId);
}

export function hasActiveInstitutionalAccess(
  state: DemoState,
  viewerId: PersonaId,
  orgId: string,
  workspaceType?: InstitutionWorkspaceType
): boolean {
  if (
    viewerId === 'visitor' ||
    isOperatorPersona(viewerId) ||
    !isPlatformAccountActive(state, viewerId)
  ) {
    return false;
  }
  const org = state.organisations.find((o) => o.id === orgId);
  if (!org || org.claimStatus !== 'approved') return false;
  return getInstitutionMemberships(state, viewerId).some((m) => {
    if (m.orgId !== orgId || m.authorityStatus !== 'active') return false;
    if (workspaceType && m.workspaceType !== workspaceType) return false;
    if (m.workspaceType === 'recruitment' && isPartnerOperationalAccessBlocked(state, orgId)) {
      return false;
    }
    return true;
  });
}

export function hasInstitutionalPermission(
  state: DemoState,
  viewerId: PersonaId,
  orgId: string,
  permission: InstitutionalPermission
): boolean {
  if (
    viewerId === 'visitor' ||
    isOperatorPersona(viewerId) ||
    !isPlatformAccountActive(state, viewerId)
  ) {
    return false;
  }
  const org = state.organisations.find((o) => o.id === orgId);
  if (!org || org.claimStatus !== 'approved') return false;
  return getInstitutionMemberships(state, viewerId).some((m) => {
    if (m.orgId !== orgId || m.authorityStatus !== 'active') return false;
    if (m.workspaceType === 'recruitment' && isPartnerOperationalAccessBlocked(state, orgId)) {
      return false;
    }
    return m.permissions.includes(permission);
  });
}

export function getAuthorizedWorkspaceContexts(
  state: DemoState,
  viewerId: PersonaId
): InstitutionWorkspaceContext[] {
  if (
    viewerId === 'visitor' ||
    isOperatorPersona(viewerId) ||
    !isPlatformAccountActive(state, viewerId)
  ) {
    return [];
  }
  const contexts: InstitutionWorkspaceContext[] = [];
  for (const membership of getInstitutionMemberships(state, viewerId)) {
    if (membership.authorityStatus !== 'active') continue;
    const org = state.organisations.find((o) => o.id === membership.orgId);
    if (!org || org.claimStatus !== 'approved') continue;
    if (
      membership.workspaceType === 'recruitment' &&
      isPartnerOperationalAccessBlocked(state, org.id)
    ) {
      continue;
    }
    contexts.push({
      membershipId: membership.id,
      personId: membership.personId,
      orgId: org.id,
      orgName: org.name,
      workspaceType: membership.workspaceType,
      roleTitleEn: membership.roleTitleEn,
      roleTitleFr: membership.roleTitleFr,
      permissions: membership.permissions,
      scopeNoteEn: membership.scopeNoteEn,
      scopeNoteFr: membership.scopeNoteFr,
    });
  }
  return contexts;
}

export function getInstitutionContext(
  state: DemoState,
  viewerId: PersonaId,
  orgId: string,
  workspaceType: InstitutionWorkspaceType
): InstitutionWorkspaceContext | undefined {
  return getAuthorizedWorkspaceContexts(state, viewerId).find(
    (c) => c.orgId === orgId && c.workspaceType === workspaceType
  );
}

function workspaceTypeForMembership(
  membership: InstitutionMembership
): InstitutionWorkspaceType {
  return membership.workspaceType;
}

function withEvaluationAssignments(state: DemoState, assignments: AssignmentRecord[]): DemoState {
  const evaluation = getEvaluationState(state);
  return { ...state, evaluation: { ...evaluation, assignments } };
}

function pushInstitutionalAudit(
  state: DemoState,
  orgId: string,
  actor: PersonaId,
  action: InstitutionalState['audit'][number]['action'],
  detail: string
): DemoState {
  const inst = getInstitutionalState(state);
  return {
    ...state,
    institutional: {
      ...inst,
      audit: [
        ...inst.audit,
        {
          id: `instaudit-${inst.audit.length + 1}`,
          orgId,
          at: state.currentReferenceDate,
          byPersonId: actor,
          action,
          detail,
        },
      ],
    },
  };
}

function withAssignmentUpdate(
  state: DemoState,
  assignmentId: string,
  update: (assignment: AssignmentRecord) => AssignmentRecord
): EvaluationResult {
  const evaluation = getEvaluationState(state);
  return {
    nextState: {
      ...state,
      evaluation: {
        ...evaluation,
        assignments: evaluation.assignments.map((a) =>
          a.id === assignmentId ? { ...update(a), updatedAt: state.currentReferenceDate } : a
        ),
      },
    },
  };
}

export function listInstitutionAssignments(
  state: DemoState,
  viewerId: PersonaId,
  orgId: string,
  workspaceType: InstitutionWorkspaceType
): AssignmentRecord[] {
  if (!hasActiveInstitutionalAccess(state, viewerId, orgId, workspaceType)) {
    return [];
  }
  return getEvaluationState(state)
    .assignments.filter((assignment) => {
      if (assignment.buyerOrgId !== orgId) return false;
      if (getAssignmentWorkspaceType(state, assignment) !== workspaceType) return false;
      return getAssignmentRole(state, viewerId, assignment) !== null;
    })
    // Removed entries are kept for the withdrawal check only.
    .map((assignment) => ({ ...assignment, removedShortlist: undefined }));
}

export interface CreateInstitutionalAssignmentInput {
  orgId: string;
  workspaceType: InstitutionWorkspaceType;
  reference: string;
  titleEn: string;
  titleFr?: string;
  torTitle?: string;
  torText?: string;
  submissionInstructions?: string;
  evaluationMethod?: AssignmentRecord['evaluationMethod'];
  procurementType?: AssignmentRecord['procurementType'];
  submissionsDeadline?: string;
  clarificationDeadline?: string;
  clientOrgId?: string;
}

export function createInstitutionalAssignment(
  state: DemoState,
  actor: PersonaId,
  input: CreateInstitutionalAssignmentInput
): EvaluationResult {
  if (!isPlatformAccountActive(state, actor)) {
    return { nextState: state, error: 'assignment_not_authorized' };
  }
  if (input.workspaceType === 'procurement') {
    return { nextState: state, error: 'use_procurement_assignment_command' };
  }
  if (input.workspaceType === 'academic') {
    return { nextState: state, error: 'academic_assignments_not_supported' };
  }
  const context = getInstitutionContext(state, actor, input.orgId, input.workspaceType);
  if (!context || !context.permissions.includes('assignments.manage')) {
    return { nextState: state, error: 'institutional_permission_required' };
  }
  if (
    (Object.prototype.hasOwnProperty.call(input, 'torTitle') || Object.prototype.hasOwnProperty.call(input, 'torText')) &&
    !hasInstitutionalPermissionRaw(state, actor, input.orgId, 'tor.manage')
  ) {
    return { nextState: state, error: 'institutional_permission_required' };
  }
  const org = state.organisations.find((o) => o.id === input.orgId);
  if (!org || org.claimStatus !== 'approved') {
    return { nextState: state, error: 'institution_not_approved' };
  }
  if (input.clientOrgId) {
    const clientOrg = state.organisations.find(
      (o) => o.id === input.clientOrgId && o.claimStatus === 'approved'
    );
    if (!clientOrg || clientOrg.id === org.id) {
      return { nextState: state, error: 'client_org_not_found' };
    }
  }
  if (!input.reference.trim() || !input.titleEn.trim()) {
    return { nextState: state, error: 'assignment_fields_required' };
  }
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
    buyerOrgId: input.orgId,
    workspaceType: input.workspaceType,
    clientOrgId: input.clientOrgId,
    procurementType: input.procurementType ?? 'recruitment_role',
    evaluationMethod: input.evaluationMethod ?? 'mandatory_then_weighted',
    ownerPersonId: actor,
    authorisedParticipantIds: [actor],
    createdAt: state.currentReferenceDate,
    updatedAt: state.currentReferenceDate,
    submissionsDeadline: input.submissionsDeadline ?? '2027-06-30',
    clarificationDeadline: input.clarificationDeadline ?? input.submissionsDeadline ?? '2027-07-15',
    torTitle: input.torTitle ?? `Requirements — ${input.titleEn.trim()}`,
    torText: input.torText ?? '',
    torSourceDoc: 'Draft entry (synthetic)',
    submissionInstructions:
      input.submissionInstructions ??
      'Synthetic institutional assignment. Enter or upload role requirements and approve the rubric before evaluation.',
    stageDescriptionEn:
      'Draft assignment — role requirements and rubric require human review before publication.',
    stageDescriptionFr:
      'Mission brouillon — les exigences et la grille doivent être revues avant publication.',
    status: 'draft',
    rubricVersions: [rubric],
    activeRubricVersionId: undefined,
    panel: [],
    clarifications: [],
    financialGate: {
      restricted: false,
      openingStage: 'not_applicable',
      conditionsEn: 'Financial evaluation does not apply to this institutional assignment.',
      conditionsFr: 'L’évaluation financière ne s’applique pas à cette mission institutionnelle.',
    },
    rules: {
      lateSubmissionsAllowed: false,
      clarificationsAllowed: true,
      nomineeReplacementBeforeDeadlineOnly: true,
      postDeadlineDocumentReplacement: false,
    },
    decisions: [],
    statusHistory: [{ status: 'draft', at: state.currentReferenceDate, by: actor }],
    shortlist: [],
    shortlistShares: [],
  };
  const next = withEvaluationAssignments(state, [...evaluation.assignments, assignment]);
  return {
    nextState: pushInstitutionalAudit(
      next,
      input.orgId,
      actor,
      'assignment_created',
      `Created ${input.workspaceType} assignment ${assignment.reference} (${assignment.titleEn}).`
    ),
    data: { assignmentId: id },
  };
}

function candidateCanBeDiscovered(state: DemoState, personId: Exclude<PersonaId, 'visitor'>): boolean {
  if (isOperatorPersona(personId) || !isPlatformAccountActive(state, personId)) return false;
  const passport = state.passports.find((p) => p.ownerId === personId);
  return Boolean(passport && passport.status === 'active' && passport.visibility === 'public');
}

export function addInstitutionalShortlistCandidate(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  roleId: string,
  personId: Exclude<PersonaId, 'visitor'>,
  note?: string
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const workspaceType = getAssignmentWorkspaceType(state, assignment);
  if (workspaceType === 'procurement') {
    return { nextState: state, error: 'public_discovery_not_permitted_for_procurement' };
  }
  if (!hasInstitutionalPermission(state, actor, assignment.buyerOrgId, 'shortlist.manage')) {
    return { nextState: state, error: 'institutional_permission_required' };
  }
  const rubric = getActiveRubric(assignment);
  if (!rubric || rubric.status !== 'approved') {
    return { nextState: state, error: 'approved_rubric_required' };
  }
  const role = rubric.roles.find((r) => r.id === roleId);
  if (!role) return { nextState: state, error: 'rubric_role_not_found' };
  if (!state.people[personId] || !candidateCanBeDiscovered(state, personId)) {
    return { nextState: state, error: 'candidate_not_discoverable' };
  }
  const existing = assignment.shortlist ?? [];
  if (
    existing.some(
      (e) => e.personId === personId && e.roleId === roleId && e.status !== 'withdrawn'
    )
  ) {
    return { nextState: state, error: 'candidate_already_shortlisted' };
  }
  const snapshot = captureInstitutionalSnapshot(state, assignment.id, personId, rubric.id, roleId);
  const hasSelected = existing.some(
    (e) => e.roleId === roleId && e.status === 'selected'
  );
  const entry: AssignmentShortlistEntry = {
    id: `sl-${assignment.id}-${roleId}-${personId}-${existing.length + 1}`,
    assignmentId: assignment.id,
    roleId,
    personId,
    addedByPersonId: actor,
    addedAt: state.currentReferenceDate,
    note: note?.trim() || undefined,
    status: hasSelected ? 'shortlisted' : 'selected',
    snapshot,
    snapshotHistory: [],
    evidenceDecisions: [],
  };
  const res = withAssignmentUpdate(state, assignmentId, (a) => ({
    ...a,
    shortlist: [...existing, entry],
  }));
  if (res.error) return res;
  return {
    nextState: pushInstitutionalAudit(
      res.nextState,
      assignment.buyerOrgId,
      actor,
      'assignment_created',
      `Shortlist updated for ${assignment.reference}: added ${state.people[personId].fullName} as ${hasSelected ? 'shortlisted alternative' : 'selected candidate'} for ${role.titleEn}.`
    ),
    data: { entryId: entry.id },
  };
}

export function removeInstitutionalShortlistCandidate(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  entryId: string
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  if (!hasInstitutionalPermission(state, actor, assignment.buyerOrgId, 'shortlist.manage')) {
    return { nextState: state, error: 'institutional_permission_required' };
  }
  const entries = assignment.shortlist ?? [];
  const target = entries.find((e) => e.id === entryId);
  if (!target) return { nextState: state, error: 'shortlist_entry_not_found' };
  const remaining = entries.filter((e) => e.id !== entryId);
  const needsPromotion =
    target.status === 'selected' &&
    !remaining.some((e) => e.roleId === target.roleId && e.status === 'selected');
  const nextEntries = needsPromotion
    ? remaining.map((e, idx) =>
        idx === remaining.findIndex((r) => r.roleId === target.roleId && r.status !== 'withdrawn')
          ? { ...e, status: 'selected' as const }
          : e
      )
    : remaining;
  return withAssignmentUpdate(state, assignmentId, (a) => ({
    ...a,
    shortlist: nextEntries,
    removedShortlist: [...(a.removedShortlist ?? []), target],
  }));
}

export function selectInstitutionalShortlistCandidate(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  entryId: string
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  if (!hasInstitutionalPermission(state, actor, assignment.buyerOrgId, 'shortlist.manage')) {
    return { nextState: state, error: 'institutional_permission_required' };
  }
  const entries = assignment.shortlist ?? [];
  const target = entries.find((e) => e.id === entryId);
  if (!target) return { nextState: state, error: 'shortlist_entry_not_found' };
  return withAssignmentUpdate(state, assignmentId, (a) => ({
    ...a,
    shortlist: entries.map((e) => {
      if (e.roleId !== target.roleId || e.status === 'withdrawn') return e;
      return e.id === entryId ? { ...e, status: 'selected' as const } : { ...e, status: 'shortlisted' as const };
    }),
  }));
}

export function recordShortlistEvidenceDecision(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  entryId: string,
  input: {
    criterionId?: string;
    refId: string;
    decision: 'included' | 'excluded';
    reason: string;
  }
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  if (getAssignmentWorkspaceType(state, assignment) === 'procurement') {
    return { nextState: state, error: 'submitted_snapshot_immutable' };
  }
  if (!hasInstitutionalPermission(state, actor, assignment.buyerOrgId, 'evidence.review')) {
    return { nextState: state, error: 'institutional_permission_required' };
  }
  if (!input.refId.trim() || !input.reason.trim()) {
    return { nextState: state, error: 'evidence_decision_reason_required' };
  }
  const entries = assignment.shortlist ?? [];
  if (!entries.some((e) => e.id === entryId && e.status !== 'withdrawn')) {
    return { nextState: state, error: 'shortlist_entry_not_found' };
  }
  return withAssignmentUpdate(state, assignmentId, (a) => ({
    ...a,
    shortlist: entries.map((e) =>
      e.id === entryId
        ? {
            ...e,
            evidenceDecisions: [
              ...e.evidenceDecisions,
              {
                id: `evdec-${assignmentId}-${e.evidenceDecisions.length + 1}`,
                criterionId: input.criterionId,
                refId: input.refId,
                decision: input.decision,
                reason: input.reason.trim(),
                byPersonId: actor,
                at: state.currentReferenceDate,
              },
            ],
          }
        : e
    ),
  }));
}

export function reassessInstitutionalShortlistSnapshot(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  entryId: string,
  reason = ''
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  if (getAssignmentWorkspaceType(state, assignment) === 'procurement') {
    return { nextState: state, error: 'use_formal_reassessment' };
  }
  if (
    !hasInstitutionalPermission(state, actor, assignment.buyerOrgId, 'reassess.manage') &&
    !hasInstitutionalPermission(state, actor, assignment.buyerOrgId, 'evidence.review')
  ) {
    return { nextState: state, error: 'institutional_permission_required' };
  }
  const rubric = getActiveRubric(assignment);
  if (!rubric || rubric.status !== 'approved') {
    return { nextState: state, error: 'approved_rubric_required' };
  }
  const entries = assignment.shortlist ?? [];
  const entry = entries.find((e) => e.id === entryId && e.status !== 'withdrawn');
  if (!entry) return { nextState: state, error: 'shortlist_entry_not_found' };
  // A difference made by the rule alone is not a change to report.
  const changes = detectShortlistEvidenceChanges(state, entry).filter((c) => !c.unproven);
  const nextSnapshot = captureInstitutionalSnapshot(state, assignment.id, entry.personId, rubric.id, entry.roleId);
  const nextEntry: AssignmentShortlistEntry = {
    ...entry,
    snapshot: nextSnapshot,
    snapshotHistory: [...entry.snapshotHistory, entry.snapshot],
  };
  const updated = withAssignmentUpdate(state, assignmentId, (a) => ({
    ...a,
    shortlist: entries.map((e) => (e.id === entryId ? nextEntry : e)),
    statusHistory: [
      ...a.statusHistory,
      {
        status: a.status,
        at: state.currentReferenceDate,
        by: actor,
        reason:
          reason.trim() ||
          `Evidence snapshot reassessed for ${
            state.people[entry.personId]?.fullName ?? entry.personId
          }; prior snapshot preserved (${changes.length} change(s) detected).`,
      },
    ],
  }));
  if (updated.error) return updated;
  return {
    nextState: pushInstitutionalAudit(
      updated.nextState,
      assignment.buyerOrgId,
      actor,
      'snapshot_reassessed',
      `Reassessed evidence snapshot for ${assignment.reference} (${changes.length} change(s)); prior snapshot retained.`
    ),
    data: { changeCount: changes.length, snapshotHistoryCount: nextEntry.snapshotHistory.length },
  };
}

export function openInstitutionalEvaluation(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  if (getAssignmentWorkspaceType(state, assignment) === 'procurement') {
    return { nextState: state, error: 'use_procurement_transitions' };
  }
  if (
    !hasInstitutionalPermission(state, actor, assignment.buyerOrgId, 'assessment.record') &&
    !hasInstitutionalPermission(state, actor, assignment.buyerOrgId, 'assignments.manage')
  ) {
    return { nextState: state, error: 'institutional_permission_required' };
  }
  const rubric = getActiveRubric(assignment);
  if (!rubric || rubric.status !== 'approved') {
    return { nextState: state, error: 'approved_rubric_required' };
  }
  if (!(assignment.shortlist ?? []).some((e) => e.status !== 'withdrawn')) {
    return { nextState: state, error: 'shortlist_required' };
  }
  if (!['approved', 'receiving_submissions'].includes(assignment.status)) {
    return { nextState: state, error: 'invalid_transition' };
  }
  return withAssignmentUpdate(state, assignmentId, (a) => ({
    ...a,
    status: 'evaluation',
    stageDescriptionEn:
      'Evaluation stage: authorised shortlisted candidates are being assessed against the approved rubric.',
    stageDescriptionFr:
      'Étape d’évaluation : les candidats présélectionnés autorisés sont évalués selon la grille approuvée.',
    statusHistory: [
      ...a.statusHistory,
      {
        status: 'evaluation',
        at: state.currentReferenceDate,
        by: actor,
        reason: 'Shortlist evaluation opened against the approved rubric.',
      },
    ],
  }));
}

export function openInstitutionalApproval(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  if (getAssignmentWorkspaceType(state, assignment) === 'procurement') {
    return { nextState: state, error: 'use_procurement_transitions' };
  }
  if (
    !hasInstitutionalPermission(state, actor, assignment.buyerOrgId, 'decision.record') &&
    !hasInstitutionalPermission(state, actor, assignment.buyerOrgId, 'report.approve')
  ) {
    return { nextState: state, error: 'institutional_permission_required' };
  }
  const rubric = getActiveRubric(assignment);
  if (!rubric || rubric.status !== 'approved') {
    return { nextState: state, error: 'approved_rubric_required' };
  }
  if (assignment.status !== 'evaluation') {
    return { nextState: state, error: 'invalid_transition' };
  }
  const assessmentCount = getEvaluationState(state).assessments.filter(
    (a) => !a.memberKey && a.assignmentId === assignmentId && a.rubricVersionId === rubric.id
  ).length;
  if (assessmentCount === 0) {
    return { nextState: state, error: 'assessment_required' };
  }
  return withAssignmentUpdate(state, assignmentId, (a) => ({
    ...a,
    status: 'approval',
    stageDescriptionEn:
      'Approval: assessments are recorded for human shortlist review, decision and report approval.',
    stageDescriptionFr:
      'Approbation : les évaluations sont consignées pour revue humaine, décision et approbation du rapport.',
    statusHistory: [
      ...a.statusHistory,
      {
        status: 'approval',
        at: state.currentReferenceDate,
        by: actor,
        reason: 'Moved to human review, decision and report approval.',
      },
    ],
  }));
}

function buildClientSafeShortlistRows(
  state: DemoState,
  assignment: AssignmentRecord
): SharedShortlistPreview['rows'] {
  const rows: SharedShortlistPreview['rows'] = [];
  const rubric = getActiveRubric(assignment);
  if (!rubric || rubric.status !== 'approved') return rows;
  for (const entry of (assignment.shortlist ?? []).filter((e) => e.status !== 'withdrawn')) {
    const role = rubric.roles.find((r) => r.id === entry.roleId);
    const person = state.people[entry.personId];
    if (!role || !person) continue;
    const mandatoryGaps: string[] = [];
    const evidenceGaps: string[] = [];
    let pendingVerifications = 0;
    for (const criterion of rubric.criteria.filter((c) => c.roleId === role.id)) {
      const suggestion = suggestShortlistCriterion(state, assignment, entry, criterion, rubric.id);
      if (suggestion.suggestedStatus === 'pending_verification') pendingVerifications += 1;
      if (criterion.mandatory) {
        if (suggestion.suggestedStatus !== 'met') mandatoryGaps.push(criterion.titleEn);
      } else if (
        suggestion.suggestedStatus !== 'met' &&
        suggestion.suggestedStatus !== 'partly_met'
      ) {
        evidenceGaps.push(criterion.titleEn);
      }
    }
    rows.push({
      roleTitleEn: role.titleEn,
      roleTitleFr: role.titleFr,
      candidateName: person.fullName,
      status: entry.status === 'selected' ? 'selected' : 'shortlisted',
      publicHeadlineEn: listedPerson(state, person).headlineEn,
      publicHeadlineFr: listedPerson(state, person).headlineFr,
      mandatoryGaps,
      evidenceGaps,
      pendingVerifications,
    });
  }
  return rows;
}

/** Keeps a captured headline only while everyone of that name still shows one; no match blanks it. */
function hiddenHeadline(state: DemoState, name: string) {
  const matches = Object.values(state.people).filter((p) => p.fullName === name);
  const shown = matches.length > 0 && matches.every((p) => listedPerson(state, p).headlineEn);
  return shown ? {} : { publicHeadlineEn: '', publicHeadlineFr: '' };
}

export function shareInstitutionalShortlistWithClient(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  input: { clientOrgId?: string; note?: string }
): EvaluationResult {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  if (getAssignmentWorkspaceType(state, assignment) !== 'recruitment') {
    return { nextState: state, error: 'client_share_recruitment_only' };
  }
  if (!hasInstitutionalPermission(state, actor, assignment.buyerOrgId, 'share.client')) {
    return { nextState: state, error: 'institutional_permission_required' };
  }
  const clientOrgId = input.clientOrgId ?? assignment.clientOrgId;
  if (!clientOrgId) return { nextState: state, error: 'client_org_required' };
  if (assignment.clientOrgId && assignment.clientOrgId !== clientOrgId) {
    return { nextState: state, error: 'client_scope_mismatch' };
  }
  const clientOrg = state.organisations.find(
    (o) => o.id === clientOrgId && o.claimStatus === 'approved'
  );
  if (!clientOrg || clientOrg.id === assignment.buyerOrgId) {
    return { nextState: state, error: 'client_org_not_found' };
  }
  const existing = assignment.shortlistShares ?? [];
  const versionNumber = existing.length + 1;
  const activeRubric = getActiveRubric(assignment);
  const capturedRows = buildClientSafeShortlistRows(state, assignment);
  const share: ShortlistShare = {
    id: `slshare-${assignment.id}-${versionNumber}`,
    assignmentId: assignment.id,
    sharedWithOrgId: clientOrgId,
    sharedByPersonId: actor,
    sharedAt: state.currentReferenceDate,
    versionNumber,
    rubricVersionId: activeRubric?.id,
    rubricVersionNumber: activeRubric?.version,
    scope: 'shortlist_summary',
    note: input.note?.trim() || 'Authorised shortlist summary shared with client; internal notes and estimates excluded.',
    includesPrivateNotes: false,
    includesPrivateEstimates: false,
    capturedRows,
  };
  const updated = withAssignmentUpdate(state, assignmentId, (a) => ({
    ...a,
    shortlistShares: [...existing, share],
  }));
  if (updated.error) return updated;
  return {
    nextState: pushInstitutionalAudit(
      updated.nextState,
      assignment.buyerOrgId,
      actor,
      'shortlist_shared',
      `Authorised shortlist summary v${versionNumber} shared for ${assignment.reference} with ${clientOrg.name} (${capturedRows.length} candidate(s)); private notes and estimates excluded.`
    ),
    data: { shareId: share.id, versionNumber },
  };
}

export function revokeInstitutionalShortlistShare(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  shareId: string
): EvaluationResult {
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { nextState: state, error: 'assignment_not_found' };
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { nextState: state, error: conflicted };
  if (!hasInstitutionalPermission(state, actor, assignment.buyerOrgId, 'share.client')) {
    return { nextState: state, error: 'institutional_permission_required' };
  }
  const shares = assignment.shortlistShares ?? [];
  if (!shares.some((s) => s.id === shareId)) {
    return { nextState: state, error: 'shortlist_share_not_found' };
  }
  const updated = withAssignmentUpdate(state, assignmentId, (a) => ({
    ...a,
    shortlistShares: shares.map((s) =>
      s.id === shareId ? { ...s, revoked: true, revokedAt: state.currentReferenceDate } : s
    ),
  }));
  if (updated.error) return updated;
  return {
    nextState: pushInstitutionalAudit(
      updated.nextState,
      assignment.buyerOrgId,
      actor,
      'shortlist_share_revoked',
      `Revoked shortlist share ${shareId} for ${assignment.reference}.`
    ),
  };
}

export function getSharedShortlistPreview(
  state: DemoState,
  viewerId: PersonaId,
  assignmentId: string,
  shareId?: string
): { authorized: true; preview: SharedShortlistPreview } | { authorized: false; reason: string } {
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { authorized: false, reason: 'assignment_not_found' };
  const shares = assignment.shortlistShares ?? [];
  const shareIndex = shareId
    ? shares.findIndex((s) => s.id === shareId)
    : (() => {
        for (let i = shares.length - 1; i >= 0; i -= 1) {
          if (!shares[i].revoked) return i;
        }
        return -1;
      })();
  const targetShare = shareIndex >= 0 ? shares[shareIndex] : undefined;
  if (!targetShare) return { authorized: false, reason: 'shortlist_share_not_found' };
  const isOwnerSide = hasInstitutionalPermission(
    state,
    viewerId,
    assignment.buyerOrgId,
    'share.client'
  );
  const isClientSide = hasActiveInstitutionalAccess(
    state,
    viewerId,
    targetShare.sharedWithOrgId
  );
  if (!isOwnerSide && !isClientSide) {
    return { authorized: false, reason: 'shortlist_share_not_authorized' };
  }
  if (targetShare.revoked) {
    return { authorized: false, reason: 'shortlist_share_revoked' };
  }
  const clientOrg = state.organisations.find((o) => o.id === targetShare.sharedWithOrgId);
  // Use the immutable snapshot captured at share time so subsequent agency edits never rewrite an existing share.
  const rows = targetShare.capturedRows
    ? targetShare.capturedRows.map((r) => ({
        ...r,
        // The stored share is kept; a headline the person no longer shows is left out on reading.
        ...hiddenHeadline(state, r.candidateName),
        mandatoryGaps: [...r.mandatoryGaps],
        evidenceGaps: [...r.evidenceGaps],
      }))
    : buildClientSafeShortlistRows(state, assignment);
  return {
    authorized: true,
    preview: {
      id: targetShare.id,
      versionNumber: targetShare.versionNumber ?? shareIndex + 1,
      rubricVersionNumber: targetShare.rubricVersionNumber,
      assignmentReference: assignment.reference,
      sharedAt: targetShare.sharedAt,
      sharedWithOrgName: clientOrg?.name ?? targetShare.sharedWithOrgId,
      scope: targetShare.scope,
      note: targetShare.note,
      includesPrivateNotes: false,
      includesPrivateEstimates: false,
      revoked: Boolean(targetShare.revoked),
      revokedAt: targetShare.revokedAt,
      rows,
    },
  };
}

function sourceCitationFor(state: DemoState, assignment: AssignmentRecord, criterion: RubricCriterion) {
  const doc = (assignment.sourceDocuments ?? []).find(
    (d) =>
      d.id === criterion.sourceRef.docId ||
      (!criterion.sourceRef.docId && d.isSample && d.name === assignment.torSourceDoc)
  );
  return {
    section: criterion.sourceRef.section,
    page: criterion.sourceRef.page,
    quote: criterion.sourceRef.quote,
    documentName: doc?.name ?? assignment.torSourceDoc,
  };
}

function evidenceConfidenceOfRecords(
  state: DemoState,
  records: WorkRecord[]
): { confidence: EvidenceConfidence | 'none'; verificationStatus: InstitutionalCandidateSummary['verificationStatus'] } {
  if (!records.length) return { confidence: 'none', verificationStatus: 'none' };
  let confirmed = 0;
  let documented = 0;
  let declared = 0;
  for (const record of records) {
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
      confirmed += 1;
    } else if (
      effective.primaryCategory === 'document_supported' ||
      effective.primaryCategory === 'peer_confirmed'
    ) {
      documented += 1;
    } else {
      declared += 1;
    }
  }
  if (confirmed > 0) return { confidence: 'independently_confirmed', verificationStatus: 'confirmed' };
  if (documented > 0) return { confidence: 'document_supplied', verificationStatus: 'document_supplied' };
  if (declared > 0) return { confidence: 'self_declared', verificationStatus: 'self_declared' };
  return { confidence: 'none', verificationStatus: 'none' };
}

function registrationPattern(): RegExp {
  return /register|registration|licen[cs]e|practitioner|board|bar\b|certification/i;
}

function buildCandidateSummary(
  state: DemoState,
  assignment: AssignmentRecord,
  rubric: RubricVersion | undefined,
  roleId: string | undefined,
  personId: Exclude<PersonaId, 'visitor'>,
  entry?: AssignmentShortlistEntry
): InstitutionalCandidateSummary | null {
  const source = state.people[personId];
  const passport = state.passports.find((p) => p.ownerId === personId);
  if (!source || !passport) return null;
  const person = listedPerson(state, source);
  // A candidate who stays on a shortlist after going private keeps their name there, nothing more from their records.
  const listed = isListedPublicly(state, personId);
  const publicRecords = state.workRecords.filter(
    (r) => listed && r.ownerId === personId && r.visibility === 'public'
  );
  // Seeded credentials and guided qualifications, public ones only.
  const publicCredentials = authorisedCredentials(state, personId);
  const regPattern = registrationPattern();
  const registrationTitles = publicCredentials
    .filter((c) => !c.academic && regPattern.test(c.title))
    .map((c) => c.title);
  const qualificationTitles = publicCredentials
    .filter((c) => (c.academic || !regPattern.test(c.title)) && !c.inProgress)
    .map((c) => c.title);
  const experience = calculateQualifyingMonths(publicRecords, state.currentReferenceDate);
  const months = experience.months;
  const baseStatus = evidenceConfidenceOfRecords(state, publicRecords);
  const pendingRegistration = publicCredentials.some(
    (c) => !c.academic && regPattern.test(c.title) && c.verificationSource !== 'independently_confirmed'
  );
  const verificationStatus: InstitutionalCandidateSummary['verificationStatus'] =
    pendingRegistration
      ? 'pending_verification'
      : baseStatus.verificationStatus;
  const evidenceConfidence: EvidenceConfidence | 'none' =
    publicCredentials.some((c) => c.verificationSource === 'independently_confirmed')
      ? 'independently_confirmed'
      : baseStatus.confidence;

  let mandatoryMet = 0;
  let mandatoryTotal = 0;
  let missingEvidenceCount = 0;
  let score: number | null = null;
  let scoreAvailable = false;
  const role = rubric?.roles.find((r) => r.id === roleId) ?? rubric?.roles[0];
  if (rubric && rubric.status === 'approved' && role) {
    const criteria = rubric.criteria.filter((c) => c.roleId === role.id);
    mandatoryTotal = criteria.filter((c) => c.mandatory).length;
    const snapshot =
      entry?.snapshot ?? captureInstitutionalSnapshot(state, assignment.id, personId, rubric.id, role.id);
    const probeEntry: AssignmentShortlistEntry = entry ?? {
      id: `probe-${assignment.id}-${personId}`,
      assignmentId: assignment.id,
      roleId: role.id,
      personId,
      addedByPersonId: 'visitor',
      addedAt: state.currentReferenceDate,
      status: 'shortlisted',
      snapshot,
      snapshotHistory: [],
      evidenceDecisions: [],
    };
    const { submission, nominee } = getShortlistProbe(state, assignment, probeEntry, rubric.id);
    for (const criterion of criteria) {
      const suggestion = entry
        ? suggestShortlistCriterion(state, assignment, entry, criterion, rubric.id)
        : suggestEvidenceMatch(state, submission, nominee, criterion);
      if (criterion.mandatory && suggestion.suggestedStatus === 'met') mandatoryMet += 1;
      if (
        suggestion.suggestedStatus === 'not_evidenced' ||
        suggestion.suggestedStatus === 'not_met'
      ) {
        missingEvidenceCount += 1;
      }
    }
    if (entry) {
      const calc = calculateShortlistCandidate(state, assignment, entry, rubric.id, 'auto');
      if (calc && !calc.incomplete && calc.nomineeScore !== null) {
        score = calc.nomineeScore;
        scoreAvailable = true;
      }
    }
  }

  const matchReasons: string[] = [];
  if (person.city) matchReasons.push(`location:${person.city}, ${person.country}`);
  if (role) matchReasons.push(`role:${role.titleEn}`);
  if (mandatoryTotal > 0) matchReasons.push(`mandatory_met:${mandatoryMet}/${mandatoryTotal}`);
  if (months > 0) matchReasons.push(`relevant_months:${months}`);
  if (registrationTitles.length) matchReasons.push(`registration:${registrationTitles[0]}`);
  if (qualificationTitles.length) matchReasons.push(`qualification:${qualificationTitles[0]}`);

  return {
    personId,
    passportId: passport.id,
    fullName: person.fullName,
    headlineEn: person.headlineEn,
    headlineFr: person.headlineFr,
    country: person.country,
    city: person.city,
    sectorEn: person.sectorEn,
    sectorFr: person.sectorFr,
    availability: person.availability,
    headlineSkills: person.skills,
    qualificationTitles,
    registrationTitles,
    relevantMonths: months,
    relevantMonthsIncomplete: experience.incomplete,
    relevantMonthsMaximum: experience.incomplete ? calculateMaxPossibleMonths(publicRecords, state.currentReferenceDate) : months,
    evidenceConfidence,
    verificationStatus,
    mandatoryMet,
    mandatoryTotal,
    score,
    scoreAvailable,
    missingEvidenceCount,
    isCurrentlyDiscoverable: passport.status === 'active' && passport.visibility === 'public',
    matchReasons,
  };
}

/** Applies the minimum-experience filter, flagging or explaining results that incomplete dates could change. */
function applyExperienceFilter(
  candidates: InstitutionalCandidateSummary[],
  filters: InstitutionalDiscoveryFilters
): { candidates: InstitutionalCandidateSummary[]; excluded: ExperienceExclusion[] } {
  const min = filters.minRelevantMonths;
  const excluded: ExperienceExclusion[] = [];
  if (!min) return { candidates, excluded };
  const kept = candidates.flatMap((c) => {
    if (c.relevantMonths >= min) return [c];
    if (!c.relevantMonthsIncomplete || c.relevantMonthsMaximum < min) return [];
    if (!filters.documentedExperienceOnly) return [{ ...c, experienceUncertain: true }];
    excluded.push({ personId: c.personId, fullName: c.fullName, documentedMonths: c.relevantMonths, maximumMonths: c.relevantMonthsMaximum });
    return [];
  });
  return { candidates: kept, excluded };
}

function candidateMatchesFilters(
  candidate: InstitutionalCandidateSummary,
  filters: InstitutionalDiscoveryFilters,
  includePrivateScores: boolean
): boolean {
  const q = (filters.query ?? '').trim().toLowerCase();
  if (q) {
    const haystack = `${candidate.fullName} ${candidate.headlineEn} ${candidate.headlineFr} ${candidate.sectorEn} ${candidate.sectorFr} ${candidate.headlineSkills.join(' ')} ${candidate.qualificationTitles.join(' ')} ${candidate.registrationTitles.join(' ')}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  if (filters.country && filters.country !== 'all' && candidate.country !== filters.country) {
    return false;
  }
  if (filters.availability && filters.availability !== 'all' && candidate.availability !== filters.availability) {
    return false;
  }
  if (filters.qualification && filters.qualification !== 'all') {
    if (filters.qualification === 'has_qualification') {
      if (!candidate.qualificationTitles.length) return false;
    } else if (
      !candidate.qualificationTitles.some((t) =>
        t.toLowerCase().includes(filters.qualification!.toLowerCase())
      )
    ) {
      return false;
    }
  }
  if (filters.registration && filters.registration !== 'all') {
    if (filters.registration === 'has_registration') {
      if (!candidate.registrationTitles.length) return false;
    } else if (
      !candidate.registrationTitles.some((t) =>
        t.toLowerCase().includes(filters.registration!.toLowerCase())
      )
    ) {
      return false;
    }
  }
  if (filters.mandatoryMetMin && candidate.mandatoryMet < filters.mandatoryMetMin) {
    return false;
  }
  if (
    filters.evidenceConfidence &&
    filters.evidenceConfidence !== 'all' &&
    candidate.evidenceConfidence !== filters.evidenceConfidence
  ) {
    return false;
  }
  if (
    filters.verificationStatus &&
    filters.verificationStatus !== 'all' &&
    candidate.verificationStatus !== filters.verificationStatus
  ) {
    return false;
  }
  if (includePrivateScores) {
    if (filters.minScore !== undefined || filters.maxScore !== undefined) {
      if (!candidate.scoreAvailable || candidate.score === null) return false;
      if (filters.minScore !== undefined && candidate.score < filters.minScore) return false;
      if (filters.maxScore !== undefined && candidate.score > filters.maxScore) return false;
    }
  }
  return true;
}

/**
 * Public authorised discovery for HR / recruitment shortlisting.
 * Never returns private evaluation scores: assignment-specific private scores
 * are available only in filterInstitutionalShortlist for private evaluation.
 */
export function searchInstitutionalCandidates(
  state: DemoState,
  viewerId: PersonaId,
  assignmentId: string,
  filters: InstitutionalDiscoveryFilters = {}
): { authorized: true; candidates: InstitutionalCandidateSummary[]; excluded: ExperienceExclusion[] } | { authorized: false; reason: string } {
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { authorized: false, reason: 'assignment_not_found' };
  const workspaceType = getAssignmentWorkspaceType(state, assignment);
  if (workspaceType === 'procurement') {
    return { authorized: false, reason: 'public_discovery_not_permitted_for_procurement' };
  }
  if (
    !hasInstitutionalPermission(state, viewerId, assignment.buyerOrgId, 'discovery.search') ||
    getAssignmentRole(state, viewerId, assignment) === null
  ) {
    return { authorized: false, reason: 'institutional_permission_required' };
  }
  const rubric = getActiveRubric(assignment);
  const roleId =
    filters.roleId ??
    rubric?.roles.find((r) => r.kind === 'expert')?.id ??
    rubric?.roles[0]?.id;
  const candidates: InstitutionalCandidateSummary[] = [];
  for (const passport of state.passports) {
    if (passport.status !== 'active' || passport.visibility !== 'public') continue;
    if (passport.ownerId === viewerId) continue;
    if (!candidateCanBeDiscovered(state, passport.ownerId)) continue;
    const summary = buildCandidateSummary(
      state,
      assignment,
      rubric,
      roleId,
      passport.ownerId
    );
    if (!summary) continue;
    // Discovery never carries private assignment scores.
    const publicSummary: InstitutionalCandidateSummary = {
      ...summary,
      score: null,
      scoreAvailable: false,
    };
    if (candidateMatchesFilters(publicSummary, filters, false)) {
      candidates.push(publicSummary);
    }
  }
  return { authorized: true, ...applyExperienceFilter(candidates, filters) };
}

/**
 * Private shortlist filtering for the institution. Assignment score filters apply
 * only when an approved rubric and a complete assessment exist.
 */
export function filterInstitutionalShortlist(
  state: DemoState,
  viewerId: PersonaId,
  assignmentId: string,
  filters: InstitutionalDiscoveryFilters = {}
): { authorized: true; candidates: InstitutionalCandidateSummary[]; excluded: ExperienceExclusion[]; scoreFilterApplied: boolean } | { authorized: false; reason: string } {
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { authorized: false, reason: 'assignment_not_found' };
  const workspaceType = getAssignmentWorkspaceType(state, assignment);
  if (workspaceType === 'procurement') {
    return { authorized: false, reason: 'public_discovery_not_permitted_for_procurement' };
  }
  if (
    !hasInstitutionalPermission(state, viewerId, assignment.buyerOrgId, 'evidence.review') &&
    !hasInstitutionalPermission(state, viewerId, assignment.buyerOrgId, 'shortlist.manage')
  ) {
    return { authorized: false, reason: 'institutional_permission_required' };
  }
  const rubric = getActiveRubric(assignment);
  const approved = rubric?.status === 'approved';
  const scoreFilterRequested = filters.minScore !== undefined || filters.maxScore !== undefined;
  const candidates: InstitutionalCandidateSummary[] = [];
  for (const entry of (assignment.shortlist ?? []).filter((e) => e.status !== 'withdrawn')) {
    const summary = buildCandidateSummary(
      state,
      assignment,
      rubric,
      entry.roleId,
      entry.personId,
      entry
    );
    if (!summary) continue;
    const filtered: InstitutionalCandidateSummary = {
      ...summary,
      score: approved ? summary.score : null,
      scoreAvailable: approved ? summary.scoreAvailable : false,
    };
    if (candidateMatchesFilters(filtered, filters, true)) {
      candidates.push(filtered);
    }
  }
  return {
    authorized: true,
    ...applyExperienceFilter(candidates, filters),
    scoreFilterApplied: Boolean(approved && scoreFilterRequested),
  };
}

function countsFromCriteria(
  criteria: RubricCriterion[],
  statusFor: (criterion: RubricCriterion) => EvidenceAssessmentStatus | 'not_assessed' | undefined,
  suggestionFor: (criterion: RubricCriterion) => {
    suggestedStatus: EvidenceAssessmentStatus;
    confidence?: EvidenceConfidence | 'none';
    suggestedConfidence?: EvidenceConfidence | 'none';
  } | null
): {
  mandatoryTotal: number;
  mandatoryCompliantCount: number;
  mandatoryGapCount: number;
  mandatoryStatus: InstitutionalMatrixRow['mandatoryStatus'];
  pendingVerificationCount: number;
  evidenceStatus: EvidenceConfidence | 'none';
  outstandingActions: string[];
} {
  const mandatory = criteria.filter((c) => c.mandatory);
  let mandatoryGapCount = 0;
  let pendingVerificationCount = 0;
  const confidences: Array<EvidenceConfidence | 'none'> = [];
  const actions = new Set<string>();
  let compliant = 0;
  const effectiveMandatoryStatuses: Array<EvidenceAssessmentStatus | undefined> = [];
  let recordedMandatoryCount = 0;
  const recordedMandatoryStatuses: EvidenceAssessmentStatus[] = [];
  for (const criterion of criteria) {
    const suggestion = suggestionFor(criterion);
    const recorded = statusFor(criterion);
    const hasRecorded = recorded !== undefined && recorded !== 'not_assessed';
    const effectiveStatus = hasRecorded ? recorded : suggestion?.suggestedStatus;
    if (suggestion) {
      confidences.push(suggestion.suggestedConfidence ?? suggestion.confidence ?? 'none');
    }
    if (effectiveStatus === 'pending_verification') {
      pendingVerificationCount += 1;
      actions.add('pending_verification');
    }
    if (criterion.mandatory) {
      if (hasRecorded) {
        recordedMandatoryCount += 1;
        recordedMandatoryStatuses.push(recorded as EvidenceAssessmentStatus);
      }
      effectiveMandatoryStatuses.push(effectiveStatus);
      if (effectiveStatus === 'met') compliant += 1;
      else {
        mandatoryGapCount += 1;
        actions.add('mandatory_gap');
      }
    } else if (!hasRecorded) {
      actions.add('incomplete_assessment');
    }
  }
  let mandatoryStatus: InstitutionalMatrixRow['mandatoryStatus'];
  if (mandatory.length === 0) {
    mandatoryStatus = 'eligible';
  } else {
    const statusesToUse =
      recordedMandatoryCount === mandatory.length
        ? recordedMandatoryStatuses
        : effectiveMandatoryStatuses;
    if (statusesToUse.every((s) => s === 'met')) mandatoryStatus = 'eligible';
    else if (statusesToUse.some((s) => s === 'not_met')) mandatoryStatus = 'mandatory_not_met';
    else if (statusesToUse.some((s) => s === 'pending_verification') &&
      !statusesToUse.some((s) => s === 'not_evidenced' || s === undefined))
      mandatoryStatus = 'pending_verification';
    else mandatoryStatus = 'missing_evidence';
  }
  const evidenceStatus: EvidenceConfidence | 'none' =
    confidences.includes('unverified_registration')
      ? 'unverified_registration'
      : confidences.includes('independently_confirmed')
        ? 'independently_confirmed'
        : confidences.includes('document_supplied')
          ? 'document_supplied'
          : confidences.includes('self_declared')
            ? 'self_declared'
            : 'none';
  return {
    mandatoryTotal: mandatory.length,
    mandatoryCompliantCount: compliant,
    mandatoryGapCount,
    mandatoryStatus,
    pendingVerificationCount,
    evidenceStatus,
    outstandingActions: Array.from(actions),
  };
}

export function getInstitutionalMatrix(
  state: DemoState,
  viewerId: PersonaId,
  assignmentId: string
): InstitutionalMatrixResult | { authorized: false; reason: string } {
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { authorized: false, reason: 'assignment_not_found' };
  const workspaceType = getAssignmentWorkspaceType(state, assignment);
  if (
    getAssignmentRole(state, viewerId, assignment) === null ||
    lacksCandidateReading(state, viewerId, assignment) ||
    (workspaceType !== 'procurement' &&
      !hasActiveInstitutionalAccess(state, viewerId, assignment.buyerOrgId, workspaceType))
  ) {
    return { authorized: false, reason: 'assignment_not_authorized' };
  }
  const rubric = getActiveRubric(assignment);
  const approved = rubric?.status === 'approved';
  const rows: InstitutionalMatrixRow[] = [];

  if (workspaceType === 'procurement') {
    const evaluation = getEvaluationState(state);
    const submissions = getCurrentSubmissions(evaluation.submissions, assignment.id);
    for (const submission of submissions) {
      if (!rubric || !approved) continue;
      const calc = calculateSubmission(state, submission.id, rubric.id, 'auto');
      for (const role of rubric.roles) {
        const isFirm = role.kind === 'firm';
        const activeNominees = submission.nominees.filter(
          (n) => n.roleId === role.id && n.status === 'nominated'
        );
        const nominee = isFirm ? undefined : activeNominees[0];
        const roleCalc = calc?.roles.find((r) => r.roleId === role.id);
        const criteria = rubric.criteria.filter((c) => c.roleId === role.id);
        const counts = countsFromCriteria(
          criteria,
          (criterion) => {
            const found = roleCalc?.mandatoryResults.find((m) => m.criterionId === criterion.id);
            if (found) return found.status;
            return roleCalc?.criterionResults.find((cr) => cr.criterionId === criterion.id)?.status;
          },
          (criterion) =>
            nominee ? suggestEvidenceMatch(state, submission, nominee, criterion) : null
        );
        const subjectId = isFirm ? 'firm' : nominee?.id ?? `vacant-${role.id}`;
        const subjectName = isFirm
          ? 'Firm & proposal'
          : nominee?.displayName ?? 'Vacant role';
        const vacant = !isFirm && !nominee;
        const actions = new Set(counts.outstandingActions);
        if (vacant) actions.add('vacant_role');
        if (
          assignment.clarifications.some(
            (c) => c.submissionId === submission.id && c.status === 'requested'
          )
        ) {
          actions.add('clarification_open');
        }
        const mandatoryStatus = vacant ? 'not_assessed' : counts.mandatoryStatus;
        const mandatoryCompliantCount = vacant ? 0 : counts.mandatoryCompliantCount;
        const mandatoryGapCount = vacant ? 0 : counts.mandatoryGapCount;
        rows.push({
          key: `${submission.id}:${role.id}`,
          roleId: role.id,
          roleTitleEn: role.titleEn,
          roleTitleFr: role.titleFr,
          roleWeightPoints: role.weightPoints,
          subjectKind: isFirm ? 'firm' : vacant ? 'vacant' : 'nominee',
          subjectId,
          subjectName,
          personId: nominee?.personId,
          submissionId: submission.id,
          benchCount: 0,
          mandatoryCompliantCount,
          mandatoryTotal: criteria.filter((c) => c.mandatory).length,
          mandatoryStatus,
          mandatoryGapCount,
          pendingVerificationCount: vacant ? 0 : counts.pendingVerificationCount,
          evidenceStatus: vacant ? 'none' : counts.evidenceStatus,
          score: vacant ? null : roleCalc?.nomineeScore ?? null,
          weightedContribution: vacant ? null : roleCalc?.weightedContribution ?? null,
          incomplete: vacant ? true : roleCalc?.incomplete ?? true,
          outstandingActions: Array.from(actions),
          vacant,
          hasGaps: mandatoryGapCount > 0,
          hasPendingVerification: counts.pendingVerificationCount > 0,
          fullyCompliant:
            !vacant &&
            mandatoryStatus === 'eligible' &&
            criteria.some((c) => c.mandatory) &&
            counts.pendingVerificationCount === 0,
          qualifiesForScoreFilter:
            approved && !vacant && Boolean(roleCalc && !roleCalc.incomplete && roleCalc.nomineeScore !== null),
        });
      }
    }
  } else if (rubric) {
    for (const role of rubric.roles) {
      if (role.kind === 'firm') continue;
      const entries = (assignment.shortlist ?? []).filter(
        (e) => e.roleId === role.id && e.status !== 'withdrawn'
      );
      const current = entries.find((e) => e.status === 'selected') ?? entries[0];
      const criteria = rubric.criteria.filter((c) => c.roleId === role.id);
      if (!current) {
        rows.push({
          key: `vacant:${role.id}`,
          roleId: role.id,
          roleTitleEn: role.titleEn,
          roleTitleFr: role.titleFr,
          roleWeightPoints: role.weightPoints,
          subjectKind: 'vacant',
          subjectId: `vacant-${role.id}`,
          subjectName: 'Vacant role',
          benchCount: 0,
          mandatoryCompliantCount: 0,
          mandatoryTotal: criteria.filter((c) => c.mandatory).length,
          mandatoryStatus: 'not_assessed',
          mandatoryGapCount: 0,
          pendingVerificationCount: 0,
          evidenceStatus: 'none',
          score: null,
          weightedContribution: null,
          incomplete: true,
          outstandingActions: ['vacant_role'],
          vacant: true,
          hasGaps: false,
          hasPendingVerification: false,
          fullyCompliant: false,
          qualifiesForScoreFilter: false,
        });
        continue;
      }
      const roleCalc = approved
        ? calculateShortlistCandidate(state, assignment, current, rubric.id, 'auto')
        : null;
      const counts = countsFromCriteria(
        criteria,
        (criterion) => {
          const found = roleCalc?.mandatoryResults.find((m) => m.criterionId === criterion.id);
          if (found) return found.status;
          return roleCalc?.criterionResults.find((cr) => cr.criterionId === criterion.id)?.status;
        },
        (criterion) => suggestShortlistCriterion(state, assignment, current, criterion, rubric.id)
      );
      const actions = new Set(counts.outstandingActions);
      const moved = detectShortlistEvidenceChanges(state, current);
      if (moved.some((c) => !c.unproven)) {
        actions.add('evidence_changed');
      }
      if (!reassessedUnderCurrentRule(assignment, current.id)) {
        if (moved.some((c) => c.unproven === 'rule')) actions.add('earlier_evidence_rule');
        if (moved.some((c) => c.unproven === 'history')) actions.add('unconfirmed_evidence_history');
      }
      if (
        getEvaluationState(state).evidenceRequests.some(
          (r) =>
            r.assignmentId === assignment.id &&
            r.targetPersonId === current.personId &&
            r.status === 'pending'
        )
      ) {
        actions.add('clarification_open');
      }
      const mandatoryStatus = counts.mandatoryStatus;
      rows.push({
        key: current.id,
        roleId: role.id,
        roleTitleEn: role.titleEn,
        roleTitleFr: role.titleFr,
        roleWeightPoints: role.weightPoints,
        subjectKind: 'candidate',
        subjectId: current.personId,
        subjectName: state.people[current.personId]?.fullName ?? current.personId,
        personId: current.personId,
        shortlistEntryId: current.id,
        submissionId: `shortlist-${assignment.id}-${current.personId}`,
        benchCount: entries.length - 1,
        mandatoryCompliantCount: counts.mandatoryCompliantCount,
        mandatoryTotal: criteria.filter((c) => c.mandatory).length,
        mandatoryStatus,
        mandatoryGapCount: counts.mandatoryGapCount,
        pendingVerificationCount: counts.pendingVerificationCount,
        evidenceStatus: counts.evidenceStatus,
        score: roleCalc?.nomineeScore ?? null,
        weightedContribution: roleCalc?.weightedContribution ?? null,
        incomplete: roleCalc ? roleCalc.incomplete : true,
        outstandingActions: Array.from(actions),
        vacant: false,
        hasGaps: counts.mandatoryGapCount > 0,
        hasPendingVerification: counts.pendingVerificationCount > 0,
        fullyCompliant:
          mandatoryStatus === 'eligible' &&
          criteria.some((c) => c.mandatory) &&
          counts.pendingVerificationCount === 0,
        qualifiesForScoreFilter: Boolean(
          approved && roleCalc && !roleCalc.incomplete && roleCalc.nomineeScore !== null
        ),
      });
    }
  }

  const submissionSummaries: SubmissionMatrixSummary[] | undefined =
    workspaceType === 'procurement'
      ? getCurrentSubmissions(getEvaluationState(state).submissions, assignment.id).map((submission) => {
          const subRows = rows.filter((r) => r.submissionId === submission.id);
          const bidderOrg = state.organisations.find((o) => o.id === submission.bidderOrgId);
          return {
            submissionId: submission.id,
            bidderOrgId: submission.bidderOrgId,
            bidderName: bidderOrg?.name ?? submission.bidderOrgId,
            versionNumber: submission.versionNumber,
            weightedPointsAchieved:
              Math.round(subRows.reduce((sum, r) => sum + (r.weightedContribution ?? 0), 0) * 100) /
              100,
            totalPossibleWeight: rubric
              ? rubric.roles.reduce((sum, r) => sum + r.weightPoints, 0)
              : 0,
            completeRoleCount: subRows.filter((r) => !r.vacant && !r.incomplete && r.score !== null)
              .length,
            totalRoleCount: subRows.length,
            vacantPositions: subRows.filter((r) => r.vacant).length,
            openMandatoryGaps: subRows.reduce((sum, r) => sum + r.mandatoryGapCount, 0),
            pendingVerifications: subRows.reduce((sum, r) => sum + r.pendingVerificationCount, 0),
            fullyCompliantCount: subRows.filter((r) => r.fullyCompliant).length,
          };
        })
      : undefined;

  const summary: InstitutionalMatrixSummary = {
    weightedPointsAchieved:
      workspaceType === 'procurement'
        ? 0
        : Math.round(rows.reduce((sum, r) => sum + (r.weightedContribution ?? 0), 0) * 100) / 100,
    totalPossibleWeight:
      workspaceType === 'procurement' && rubric
        ? rubric.roles.reduce((sum, r) => sum + r.weightPoints, 0)
        : rows.reduce((sum, r) => sum + r.roleWeightPoints, 0),
    fullyCompliantCount: rows.filter((r) => r.fullyCompliant).length,
    roleCount: rows.length,
    openMandatoryGaps: rows.reduce((sum, r) => sum + r.mandatoryGapCount, 0),
    pendingVerifications: rows.reduce((sum, r) => sum + r.pendingVerificationCount, 0),
    vacantPositions: rows.filter((r) => r.vacant).length,
    vacantWeight: rows.filter((r) => r.vacant).reduce((sum, r) => sum + r.roleWeightPoints, 0),
    incompleteCount: rows.filter((r) => r.incomplete).length,
    scoredRowCount: rows.filter((r) => !r.vacant).length,
    completeScoreRowCount: rows.filter((r) => r.score !== null).length,
  };

  return {
    authorized: true,
    assignmentId: assignment.id,
    assignmentReference: assignment.reference,
    workspaceType,
    rubricVersionId: rubric?.id,
    rubricVersionNumber: rubric?.version,
    rubricStatus: rubric?.status,
    rows,
    summary,
    ...(submissionSummaries ? { submissionSummaries } : {}),
  };
}

export function filterInstitutionalMatrixRows(
  rows: InstitutionalMatrixRow[],
  filter: InstitutionalMatrixFilter
): InstitutionalMatrixRow[] {
  if (filter === 'all') return rows;
  if (filter === 'vacant') return rows.filter((r) => r.vacant);
  if (filter === 'has_gaps') return rows.filter((r) => r.hasGaps);
  if (filter === 'pending_verification') return rows.filter((r) => r.hasPendingVerification);
  return rows.filter((r) => r.fullyCompliant);
}

export function getInstitutionalEvidenceReview(
  state: DemoState,
  viewerId: PersonaId,
  assignmentId: string,
  target: {
    submissionId?: string;
    subjectId?: string;
    entryId?: string;
    personId?: string;
    roleId?: string;
  }
): InstitutionalEvidenceReview | { authorized: false; reason: string } {
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { authorized: false, reason: 'assignment_not_found' };
  const workspaceType = getAssignmentWorkspaceType(state, assignment);
  if (
    getAssignmentRole(state, viewerId, assignment) === null ||
    lacksCandidateReading(state, viewerId, assignment) ||
    (workspaceType !== 'procurement' &&
      !hasActiveInstitutionalAccess(state, viewerId, assignment.buyerOrgId, workspaceType))
  ) {
    return { authorized: false, reason: 'assignment_not_authorized' };
  }
  const rubric = getActiveRubric(assignment);
  if (!rubric) return { authorized: false, reason: 'rubric_not_found' };
  const evaluation = getEvaluationState(state);
  const canReview = hasInstitutionalPermission(state, viewerId, assignment.buyerOrgId, 'evidence.review') ||
    hasInstitutionalPermission(state, viewerId, assignment.buyerOrgId, 'assessment.record') ||
    getAssignmentRole(state, viewerId, assignment) !== null;

  if (workspaceType === 'procurement') {
    const submission = evaluation.submissions.find(
      (s) => s.id === target.submissionId && s.assignmentId === assignment.id
    );
    if (!submission) return { authorized: false, reason: 'submission_not_found' };
    const subjectId = target.subjectId ?? '';
    const isFirm = subjectId === 'firm';
    const nominee: Nominee | undefined = isFirm
      ? undefined
      : submission.nominees.find((n) => n.id === subjectId);
    const role = rubric.roles.find((r) =>
      isFirm ? r.kind === 'firm' : nominee?.roleId === r.id
    ) ?? rubric.roles.find((r) => r.kind !== 'firm') ?? rubric.roles[0];
    if (!role) return { authorized: false, reason: 'rubric_role_not_found' };
    const criteria: InstitutionalEvidenceCriterion[] = rubric.criteria
      .filter((c) => c.roleId === role.id)
      .map((criterion) => {
        const suggestion = nominee
          ? suggestEvidenceMatch(state, submission, nominee, criterion)
          : null;
        const assessment = resolveAssessment(
          state,
          submission.id,
          subjectId,
          criterion.id,
          'auto',
          rubric.id
        );
        const months = nominee
          ? getSnapshotQualifyingMonths(
              // Only what may still be read counts towards the months shown.
              { ...submission, snapshot: { ...submission.snapshot, items: submittedItemsAsNow(state, submission.assignmentId, nominee, submission.snapshot.items.filter((i) => i.key.startsWith(`${nominee.id}:`))) } },
              nominee,
              submission.snapshot.capturedAt
            )
          : undefined;
        return {
          criterion,
          sourceCitation: sourceCitationFor(state, assignment, criterion),
          suggestedStatus: suggestion?.suggestedStatus ?? 'not_evidenced',
          suggestedConfidence: suggestion?.confidence ?? 'none',
          rationaleEn: suggestion?.rationaleEn ?? 'Firm and proposal evidence must come from submitted documents.',
          rationaleFr: suggestion?.rationaleFr ?? 'Les preuves du cabinet et de la proposition doivent venir des documents soumis.',
          gapsEn: suggestion?.gapsEn ?? ['No suggestion available.'],
          gapsFr: suggestion?.gapsFr ?? ['Aucune suggestion disponible.'],
          evidenceRefs: assessment?.evidenceRefs.length ? assessment.evidenceRefs : suggestion?.evidenceRefs ?? [],
          qualifyingMonths: months?.months,
          assumptionsEn: months?.assumptionsEn ?? [],
          assumptionsFr: months?.assumptionsFr ?? [],
          decisions: [],
          assessment: assessment
            ? {
                id: assessment.id,
                status: assessment.status,
                score: assessment.score,
                rationale: assessment.rationale,
                reviewerName: assessment.reviewerName,
                reviewerRole: assessment.reviewerRole,
                updatedAt: assessment.updatedAt,
              }
            : undefined,
        };
      });
    const subjectName = isFirm
      ? 'Firm & proposal'
      : nominee?.displayName ?? 'Unknown nominee';
    const roleTitle = role.titleEn;
    return {
      authorized: true,
      assignmentId: assignment.id,
      assignmentReference: assignment.reference,
      workspaceType,
      subjectKey: `${submission.id}:${role.id}`,
      subjectId,
      subjectName,
      roleId: role.id,
      roleTitleEn: roleTitle,
      roleTitleFr: role.titleFr,
      subjectKind: isFirm ? 'firm' : 'nominee',
      submissionId: submission.id,
      submissionRef: submission.submissionRef,
      snapshotCapturedAt: submission.snapshot.capturedAt,
      evidenceBasisNoteEn: `Authorised submission snapshot ${submission.submissionRef} (v${submission.versionNumber}) captured ${submission.snapshot.capturedAt}. Financial envelopes stay sealed until the opening stage.`,
      evidenceBasisNoteFr: `Instantané autorisé de la soumission ${submission.submissionRef} (v${submission.versionNumber}) capturé le ${submission.snapshot.capturedAt}. Les enveloppes financières restent scellées jusqu’à l’étape d’ouverture.`,
      evidenceChangeCount: detectEvidenceChanges(state, submission.id).filter((c) => !c.unproven).length,
      earlierRuleCount: detectEvidenceChanges(state, submission.id).filter((c) => c.unproven === 'rule' && !reassessedUnderCurrentRule(assignment, `${submission.id}:${c.key.split(':')[0]}`)).length,
      unknownHistoryCount: detectEvidenceChanges(state, submission.id).filter((c) => c.unproven === 'history' && !reassessedUnderCurrentRule(assignment, `${submission.id}:${c.key.split(':')[0]}`)).length,
      snapshotHistoryCount: 0,
      criteria,
      canIncludeExcludeEvidence: false,
      canRecordAssessment: canReview && assignment.status === 'evaluation',
      canRequestEvidence: canReview,
      personId: nominee?.personId,
    };
  }

  const entries = (assignment.shortlist ?? []).filter((e) => e.status !== 'withdrawn');
  const entry =
    entries.find(
      (e) =>
        e.id === target.entryId ||
        (target.personId !== undefined && e.personId === target.personId) ||
        (target.subjectId !== undefined && e.personId === target.subjectId)
    ) ?? undefined;
  if (!entry) return { authorized: false, reason: 'shortlist_candidate_not_found' };
  const role = rubric.roles.find((r) => r.id === entry.roleId);
  if (!role) return { authorized: false, reason: 'rubric_role_not_found' };
  const person = state.people[entry.personId];
  const approved = rubric.status === 'approved';
  const { submission, nominee } = getShortlistProbe(state, assignment, entry, rubric.id);
  const months = getShortlistQualifyingMonths(state, assignment, entry, rubric.id);
  const criteria: InstitutionalEvidenceCriterion[] = rubric.criteria
    .filter((c) => c.roleId === role.id)
    .map((criterion) => {
      const suggestion = suggestShortlistCriterion(state, assignment, entry, criterion, rubric.id);
      const assessment = resolveAssessment(
        state,
        submission.id,
        entry.personId,
        criterion.id,
        'auto',
        rubric.id
      );
      const decisions = entry.evidenceDecisions.filter(
        (d) => !d.criterionId || d.criterionId === criterion.id
      );
      return {
        criterion,
        sourceCitation: sourceCitationFor(state, assignment, criterion),
        suggestedStatus: suggestion.suggestedStatus,
        suggestedConfidence: suggestion.confidence,
        rationaleEn: suggestion.rationaleEn,
        rationaleFr: suggestion.rationaleFr,
        gapsEn: suggestion.gapsEn,
        gapsFr: suggestion.gapsFr,
        evidenceRefs: suggestion.evidenceRefs,
        qualifyingMonths: suggestion.qualifyingMonths ?? months.months,
        qualifyingMonthsIncomplete: months.incomplete,
        assumptionsEn: suggestion.assumptionsEn ?? months.assumptionsEn,
        assumptionsFr: suggestion.assumptionsFr ?? months.assumptionsFr,
        decisions,
        assessment: assessment
          ? {
              id: assessment.id,
              status: assessment.status,
              score: assessment.score,
              rationale: assessment.rationale,
              reviewerName: assessment.reviewerName,
              reviewerRole: assessment.reviewerRole,
              updatedAt: assessment.updatedAt,
            }
          : undefined,
      };
    });
  void nominee;
  return {
    authorized: true,
    assignmentId: assignment.id,
    assignmentReference: assignment.reference,
    workspaceType,
    subjectKey: entry.id,
    subjectId: entry.personId,
    subjectName: person?.fullName ?? entry.personId,
    roleId: role.id,
    roleTitleEn: role.titleEn,
    roleTitleFr: role.titleFr,
    subjectKind: 'candidate',
    shortlistEntryId: entry.id,
    submissionId: submission.id,
    submissionRef: submission.submissionRef,
    snapshotCapturedAt: entry.snapshot.capturedAt,
    evidenceBasisNoteEn: `Authorised public Work Passport fields and public credentials captured in an assignment snapshot on ${entry.snapshot.capturedAt}. Private records, contacts and notes are excluded.`,
    evidenceBasisNoteFr: `Champs publics autorisés du passeport professionnel et titres publics capturés dans un instantané de mission le ${entry.snapshot.capturedAt}. Les dossiers privés, contacts et notes sont exclus.`,
    evidenceChangeCount: detectShortlistEvidenceChanges(state, entry).filter((c) => !c.unproven).length,
    earlierRuleCount: reassessedUnderCurrentRule(assignment, entry.id) ? 0 : detectShortlistEvidenceChanges(state, entry).filter((c) => c.unproven === 'rule').length,
    unknownHistoryCount: reassessedUnderCurrentRule(assignment, entry.id) ? 0 : detectShortlistEvidenceChanges(state, entry).filter((c) => c.unproven === 'history').length,
    snapshotHistoryCount: entry.snapshotHistory.length,
    criteria,
    canIncludeExcludeEvidence: hasInstitutionalPermission(
      state,
      viewerId,
      assignment.buyerOrgId,
      'evidence.review'
    ),
    canRecordAssessment:
      approved &&
      assignment.status === 'evaluation' &&
      hasInstitutionalPermission(state, viewerId, assignment.buyerOrgId, 'assessment.record'),
    canRequestEvidence: canReview,
    personId: entry.personId,
  };
}

interface ShortlistEstimate {
  estimatedScore: number | null;
  weightedContribution: number | null;
  mandatoryGaps: string[];
  evidenceGaps: string[];
  pendingVerifications: number;
  incomplete: boolean;
}

function estimateShortlistEntry(
  state: DemoState,
  assignment: AssignmentRecord,
  entry: AssignmentShortlistEntry,
  rubric: RubricVersion
): ShortlistEstimate {
  const role = rubric.roles.find((r) => r.id === entry.roleId);
  const mandatoryGaps: string[] = [];
  const evidenceGaps: string[] = [];
  let pendingVerifications = 0;
  let incomplete = false;
  let scoreSum = 0;
  if (!role) {
    return {
      estimatedScore: null,
      weightedContribution: null,
      mandatoryGaps,
      evidenceGaps,
      pendingVerifications,
      incomplete: true,
    };
  }
  const criteria = rubric.criteria.filter((c) => c.roleId === role.id);
  for (const criterion of criteria) {
    const suggestion = suggestShortlistCriterion(state, assignment, entry, criterion, rubric.id);
    if (suggestion.suggestedStatus === 'pending_verification') pendingVerifications += 1;
    if (criterion.mandatory) {
      if (suggestion.suggestedStatus !== 'met') mandatoryGaps.push(criterion.titleEn);
      continue;
    }
    let factor: number | null = null;
    if (suggestion.suggestedStatus === 'met') factor = 1;
    else if (suggestion.suggestedStatus === 'partly_met') factor = 0.6;
    else if (suggestion.suggestedStatus === 'pending_verification') factor = 0.6;
    else if (suggestion.suggestedStatus === 'not_met') factor = 0;
    else evidenceGaps.push(criterion.titleEn);
    if (factor === null) incomplete = true;
    else scoreSum += factor * criterion.weightPercent;
  }
  const decimals = rubric.roundingDecimals;
  const factor = 10 ** decimals;
  const estimatedScore = incomplete ? null : Math.round((scoreSum + Number.EPSILON) * factor) / factor;
  const weightedContribution =
    estimatedScore === null
      ? null
      : Math.round(((role.weightPoints * estimatedScore) / 100 + Number.EPSILON) * factor) / factor;
  return {
    estimatedScore,
    weightedContribution,
    mandatoryGaps,
    evidenceGaps,
    pendingVerifications,
    incomplete,
  };
}

export function getInstitutionalReadiness(
  state: DemoState,
  viewerId: PersonaId,
  assignmentId: string,
  targetScorePerPosition = 60
): InstitutionalReadinessProjection | { authorized: false; reason: string } {
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { authorized: false, reason: 'assignment_not_found' };
  const workspaceType = getAssignmentWorkspaceType(state, assignment);
  if (workspaceType === 'procurement') {
    return { authorized: false, reason: 'readiness_private_to_preparing_institution' };
  }
  const allowed =
    (hasInstitutionalPermission(state, viewerId, assignment.buyerOrgId, 'readiness.view') ||
      hasInstitutionalPermission(state, viewerId, assignment.buyerOrgId, 'bid.prepare')) &&
    getAssignmentRole(state, viewerId, assignment) !== null;
  if (!allowed) {
    return { authorized: false, reason: 'readiness_private_to_preparing_institution' };
  }
  const rubric = getActiveRubric(assignment);
  if (!rubric || rubric.status !== 'approved') {
    return { authorized: false, reason: 'approved_rubric_required' };
  }
  const target = Math.min(100, Math.max(0, targetScorePerPosition));
  const roles: InstitutionalReadinessRole[] = [];
  let knownWeightedPoints = 0;
  let recoverableAtTarget = 0;
  let potentialFromAlternatives = 0;
  let vacantPositions = 0;
  let vacantWeight = 0;
  let mandatoryGapCount = 0;
  let pendingVerificationCount = 0;
  const totalPossibleWeight = rubric.roles.reduce((sum, r) => sum + r.weightPoints, 0);

  for (const role of rubric.roles) {
    if (role.kind === 'firm') continue;
    const entries = (assignment.shortlist ?? []).filter(
      (e) => e.roleId === role.id && e.status !== 'withdrawn'
    );
    const current = entries.find((e) => e.status === 'selected') ?? entries[0];
    const alternatives = entries.filter((e) => e.id !== current?.id);
    if (!current) {
      vacantPositions += 1;
      vacantWeight += role.weightPoints;
      recoverableAtTarget += (role.weightPoints * target) / 100;
      roles.push({
        roleId: role.id,
        roleTitleEn: role.titleEn,
        roleTitleFr: role.titleFr,
        weightPoints: role.weightPoints,
        currentEstimatedScore: null,
        currentWeightedContribution: null,
        mandatoryGaps: [],
        evidenceGaps: ['No selected candidate for this role.'],
        pendingVerifications: 0,
        alternatives: alternatives.map((e) => {
          const est = estimateShortlistEntry(state, assignment, e, rubric);
          return {
            entryId: e.id,
            candidateName: state.people[e.personId]?.fullName ?? e.personId,
            estimatedScore: est.estimatedScore,
            estimatedWeightedContribution: est.weightedContribution,
            potentialGain:
              est.weightedContribution === null
                ? null
                : Math.round(est.weightedContribution * 100) / 100,
            noteEn: 'Shortlisted alternative available for this vacant role.',
            noteFr: 'Alternative présélectionnée disponible pour ce rôle vacant.',
          };
        }),
        vacant: true,
      });
      continue;
    }
    const currentEstimate = estimateShortlistEntry(state, assignment, current, rubric);
    if (currentEstimate.weightedContribution !== null) {
      knownWeightedPoints += currentEstimate.weightedContribution;
    }
    const currentScoreForTarget = currentEstimate.estimatedScore ?? 0;
    recoverableAtTarget +=
      (role.weightPoints * Math.max(0, target - currentScoreForTarget)) / 100;
    mandatoryGapCount += currentEstimate.mandatoryGaps.length;
    pendingVerificationCount += currentEstimate.pendingVerifications;
    const altRows = alternatives.map((e) => {
      const est = estimateShortlistEntry(state, assignment, e, rubric);
      let gain: number | null = null;
      if (
        est.estimatedScore !== null &&
        currentEstimate.estimatedScore !== null &&
        est.estimatedScore > currentEstimate.estimatedScore
      ) {
        gain =
          Math.round(
            ((role.weightPoints * (est.estimatedScore - currentEstimate.estimatedScore)) / 100) *
              100
          ) / 100;
        potentialFromAlternatives += gain;
      } else if (est.estimatedScore !== null && currentEstimate.estimatedScore === null) {
        gain = est.weightedContribution;
        if (gain !== null) potentialFromAlternatives += gain;
      }
      return {
        entryId: e.id,
        candidateName: state.people[e.personId]?.fullName ?? e.personId,
        estimatedScore: est.estimatedScore,
        estimatedWeightedContribution: est.weightedContribution,
        potentialGain: gain,
        noteEn:
          est.pendingVerifications > 0
            ? 'Has pending verification. Check before relying on this estimate.'
            : est.incomplete
              ? 'Evidence gap: estimate incomplete.'
              : 'Alternative evidence estimate available.',
        noteFr:
          est.pendingVerifications > 0
            ? 'Vérification en attente. À contrôler avant de se fier à cette estimation.'
            : est.incomplete
              ? 'Lacune de preuve : estimation incomplète.'
              : 'Estimation sur preuve alternative disponible.',
      };
    });
    roles.push({
      roleId: role.id,
      roleTitleEn: role.titleEn,
      roleTitleFr: role.titleFr,
      weightPoints: role.weightPoints,
      currentEntryId: current.id,
      currentCandidateName: state.people[current.personId]?.fullName ?? current.personId,
      currentEstimatedScore: currentEstimate.estimatedScore,
      currentWeightedContribution: currentEstimate.weightedContribution,
      mandatoryGaps: currentEstimate.mandatoryGaps,
      evidenceGaps: currentEstimate.evidenceGaps,
      pendingVerifications: currentEstimate.pendingVerifications,
      alternatives: altRows,
      vacant: false,
    });
  }

  return {
    authorized: true,
    assignmentId: assignment.id,
    assignmentReference: assignment.reference,
    workspaceType,
    rubricVersionNumber: rubric.version,
    totalPossibleWeight,
    knownWeightedPoints: Math.round(knownWeightedPoints * 100) / 100,
    targetScorePerPosition: target,
    recoverableAtTarget: Math.round(recoverableAtTarget * 100) / 100,
    potentialFromAlternatives: Math.round(potentialFromAlternatives * 100) / 100,
    vacantPositions,
    vacantWeight,
    mandatoryGapCount,
    pendingVerificationCount,
    roles,
    disclaimerEn:
      'Private readiness estimate for the preparing institution only. It is not a buyer score, decision or shared export. Vacant positions carry recoverable weight; alternatives must be checked for pending verification.',
    disclaimerFr:
      'Estimation privée de préparation réservée à l’institution. Ce n’est ni une note d’acheteur, ni une décision, ni un export partagé. Les postes vacants portent un poids récupérable ; les alternatives doivent être contrôlées.',
  };
}

export function getInstitutionAnalytics(
  state: DemoState,
  viewerId: PersonaId,
  orgId: string,
  workspaceType: InstitutionWorkspaceType
): InstitutionAnalyticsProjection | { authorized: false; reason: string } {
  if (!hasActiveInstitutionalAccess(state, viewerId, orgId, workspaceType)) {
    return { authorized: false, reason: 'institutional_permission_required' };
  }
  const org = state.organisations.find((o) => o.id === orgId);
  if (!org) return { authorized: false, reason: 'institution_not_found' };
  const assignments = listInstitutionAssignments(state, viewerId, orgId, workspaceType);
  const evaluation = getEvaluationState(state);
  const byStatus: Record<string, number> = {};
  let openMandatoryGaps = 0;
  let pendingVerifications = 0;
  let vacantPositions = 0;
  let weightedPointsAchieved = 0;
  let totalPossibleWeight = 0;
  const decisions: InstitutionAnalyticsProjection['decisions'] = [];
  const audit: InstitutionAnalyticsProjection['audit'] = [];
  const reports: InstitutionAnalyticsProjection['reports'] = [];
  for (const assignment of assignments) {
    byStatus[assignment.status] = (byStatus[assignment.status] ?? 0) + 1;
    // Decisions, reasons and reports name candidates.
    if (lacksCandidateReading(state, viewerId, assignment)) continue;
    const matrix = getInstitutionalMatrix(state, viewerId, assignment.id);
    if (matrix.authorized) {
      openMandatoryGaps += matrix.summary.openMandatoryGaps;
      pendingVerifications += matrix.summary.pendingVerifications;
      vacantPositions += matrix.summary.vacantPositions;
      weightedPointsAchieved += matrix.summary.weightedPointsAchieved;
      totalPossibleWeight += matrix.summary.totalPossibleWeight;
    }
    for (const decision of assignmentDecisions(state, assignment.id)) {
      decisions.push({
        assignmentReference: assignment.reference,
        decision: decision.decision,
        decidedByName: decision.decidedByName,
        decidedAt: decision.decidedAt,
        reason: decision.reason,
      });
    }
    for (const entry of assignment.statusHistory) {
      audit.push({
        at: entry.at,
        assignmentReference: assignment.reference,
        event: `status:${entry.status}`,
        actorName:
          entry.by === 'visitor'
            ? 'Platform'
            : state.people[entry.by]?.fullName ?? entry.by,
        reason: entry.reason,
      });
    }
    const mayViewReports = hasInstitutionalPermission(state, viewerId, orgId, 'reports.view');
    for (const report of evaluation.reports.filter((r) => mayViewReports && r.assignmentId === assignment.id)) {
      reports.push({
        id: report.id,
        assignmentReference: assignment.reference,
        versionNumber: report.versionNumber,
        status: report.status,
        approvedAt: report.approvedAt,
        draft: report.status === 'draft',
        approved: report.status === 'approved',
        superseded: report.status === 'superseded',
      });
    }
  }
  const completed = byStatus.completed ?? 0;
  return {
    authorized: true,
    orgId,
    orgName: org.name,
    workspaceType,
    assignmentsCount: assignments.length,
    byStatus,
    evaluationProgressPercent:
      assignments.length === 0 ? 0 : Math.round((completed / assignments.length) * 100),
    openMandatoryGaps,
    pendingVerifications,
    vacantPositions,
    weightedPointsAchieved: Math.round(weightedPointsAchieved * 100) / 100,
    totalPossibleWeight,
    decisionCount: decisions.length,
    decisions,
    reports,
    audit,
    denominatorsNoteEn:
      'Percentages use the count of institution-scoped assignments visible to this role as the denominator. Weighted points combine only recorded scores; incomplete rows are shown separately.',
    denominatorsNoteFr:
      'Les pourcentages utilisent le nombre de missions visibles par ce rôle comme dénominateur. Les points pondérés ne combinent que les notes consignées ; les lignes incomplètes sont indiquées séparément.',
  };
}

export interface AcademicWorkspaceProjection {
  authorized: true;
  organisation: { id: string; name: string; country: string; city: string };
  roleTitleEn: string;
  roleTitleFr: string;
  permissions: InstitutionalPermission[];
  requests: {
    request: CredentialVerificationRequest;
    ownerName: string;
    credentialTitle: string;
    credentialValidity?: string;
    credentialAuthenticity?: string;
  }[];
  issuedCredentials: {
    id: string;
    ownerId: Exclude<PersonaId, 'visitor'>;
    ownerName: string;
    title: string;
    issuedDate: string;
    expiryDate?: string;
    validity: string;
    visibility: string;
  }[];
  partnerships: {
    partnership: InstitutionalPartnership;
    otherOrgName: string;
    direction: 'lead' | 'partner';
  }[];
  audit: InstitutionalState['audit'];
}

export function getAcademicWorkspaceProjection(
  state: DemoState,
  viewerId: PersonaId,
  orgId: string
): AcademicWorkspaceProjection | { authorized: false; reason: string } {
  if (!hasActiveInstitutionalAccess(state, viewerId, orgId, 'academic')) {
    return { authorized: false, reason: 'academic_not_authorized' };
  }
  const membership = getInstitutionMemberships(state, viewerId).find(
    (m) =>
      m.orgId === orgId &&
      m.workspaceType === 'academic' &&
      m.authorityStatus === 'active'
  );
  if (!membership) return { authorized: false, reason: 'academic_not_authorized' };
  const org = state.organisations.find((o) => o.id === orgId);
  if (!org) return { authorized: false, reason: 'institution_not_found' };
  const inst = getInstitutionalState(state);
  const requests = inst.credentialRequests
    .filter((r) => r.institutionOrgId === orgId)
    .map((request) => {
      const credential = state.credentials.find((c) => c.id === request.credentialId);
      return {
        request,
        ownerName: state.people[request.ownerPersonId]?.fullName ?? request.ownerPersonId,
        credentialTitle: credential?.title ?? 'Credential unavailable',
        credentialValidity: credential?.validity,
        credentialAuthenticity: credential?.authenticity,
      };
    });
  const issuedCredentials = state.credentials
    .filter((c) => c.issuerOrgId === orgId && (c.visibility !== 'private' || c.authenticity === 'issuer_signed'))
    .map((c) => ({
      id: c.id,
      ownerId: c.ownerId,
      ownerName: state.people[c.ownerId]?.fullName ?? c.ownerId,
      title: c.title,
      issuedDate: c.issuedDate,
      expiryDate: c.expiryDate,
      validity: c.validity,
      visibility: c.visibility,
    }));
  const partnerships = inst.partnerships
    .filter((p) => p.leadOrgId === orgId || p.partnerOrgId === orgId)
    .map((partnership) => {
      const otherId =
        partnership.leadOrgId === orgId ? partnership.partnerOrgId : partnership.leadOrgId;
      return {
        partnership,
        otherOrgName: state.organisations.find((o) => o.id === otherId)?.name ?? otherId,
        direction: partnership.leadOrgId === orgId ? ('lead' as const) : ('partner' as const),
      };
    });
  return {
    authorized: true,
    organisation: {
      id: org.id,
      name: org.name,
      country: org.country,
      city: org.city,
    },
    roleTitleEn: membership.roleTitleEn,
    roleTitleFr: membership.roleTitleFr,
    permissions: membership.permissions,
    requests,
    issuedCredentials,
    partnerships,
    audit: inst.audit.filter((a) => a.orgId === orgId),
  };
}

export function reviewCredentialVerification(
  state: DemoState,
  actor: PersonaId,
  requestId: string,
  decision: 'verified' | 'rejected',
  note = ''
): EvaluationResult {
  const inst = getInstitutionalState(state);
  const request = inst.credentialRequests.find((r) => r.id === requestId);
  if (!request) return { nextState: state, error: 'credential_request_not_found' };
  if (
    !hasInstitutionalPermission(state, actor, request.institutionOrgId, 'academic.review') ||
    !hasInstitutionalPermission(state, actor, request.institutionOrgId, 'academic.confirm') ||
    !hasOrgVerificationAuthority(state, request.institutionOrgId, actor)
  ) {
    return { nextState: state, error: 'academic_permission_required' };
  }
  if (request.ownerPersonId === actor) return { nextState: state, error: 'academic_own_record' };
  if (request.status !== 'pending') return { nextState: state, error: 'unchanged' };
  const target = state.credentials.find((c) => c.id === request.credentialId && c.ownerId === request.ownerPersonId);
  if (!withinAwardAuthority(state, request.institutionOrgId, target?.issuerOrgId)) return { nextState: state, error: 'not_awarding_institution' };
  if (decision === 'rejected' && !note.trim()) {
    return { nextState: state, error: 'review_note_required' };
  }
  const nextRequests = inst.credentialRequests.map((r) =>
    r.id === requestId
      ? {
          ...r,
          status: decision,
          reviewedByPersonId: actor,
          reviewedAt: state.currentReferenceDate,
          reviewNote: note.trim() || undefined,
        }
      : r
  );
  let nextState: DemoState = {
    ...state,
    institutional: { ...inst, credentialRequests: nextRequests },
  };
  if (decision === 'verified') {
    nextState = {
      ...nextState,
      credentials: nextState.credentials.map((c) =>
        c.id === request.credentialId && c.ownerId === request.ownerPersonId
          ? { ...c, authenticity: 'issuer_signed' }
          : c
      ),
    };
  }
  const credential = nextState.credentials.find((c) => c.id === request.credentialId);
  return {
    nextState: pushInstitutionalAudit(
      nextState,
      request.institutionOrgId,
      actor,
      'credential_reviewed',
      `Qualification ${decision} for ${credential?.title ?? request.credentialId}; visibility remains controlled by the individual.`
    ),
  };
}

export function issueAcademicCredential(
  state: DemoState,
  actor: PersonaId,
  input: {
    orgId: string;
    recipientPersonId: Exclude<PersonaId, 'visitor'>;
    title: string;
    issuedDate: string;
    expiryDate?: string;
    note?: string;
  }
): EvaluationResult {
  if (!hasInstitutionalPermission(state, actor, input.orgId, 'academic.issue') || !hasOrgIssuingAuthority(state, input.orgId, actor)) {
    return { nextState: state, error: 'academic_permission_required' };
  }
  const org = state.organisations.find((o) => o.id === input.orgId);
  if (!org) return { nextState: state, error: 'institution_not_found' };
  const recipient = state.people[input.recipientPersonId];
  if (!recipient || isOperatorPersona(input.recipientPersonId)) {
    return { nextState: state, error: 'recipient_not_found' };
  }
  if (!input.title.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(input.issuedDate)) {
    return { nextState: state, error: 'academic_record_fields_required' };
  }
  const inst = getInstitutionalState(state);
  const credentialId = `cred-academic-${input.orgId}-${state.credentials.length + 1}`;
  const validity =
    input.expiryDate && input.expiryDate < state.currentReferenceDate ? 'expired' : 'current';
  const newCredential = {
    id: credentialId,
    ownerId: input.recipientPersonId,
    title: input.title.trim(),
    issuerOrgId: input.orgId,
    issuerName: org.name,
    issuedDate: input.issuedDate,
    expiryDate: input.expiryDate,
    authenticity: 'issuer_signed' as const,
    validity: validity as 'current' | 'expired',
    visibility: 'private' as const,
    notes:
      'Issued through the Academic Institution workspace (synthetic). The individual controls sharing and visibility.',
  };
  const request: CredentialVerificationRequest = {
    // Never derived from the length alone: withdrawn requests shrink the list and would let an id repeat.
    id: `cvreq-${inst.credentialRequests.length + 1}-${Math.random().toString(36).slice(2, 8)}`,
    credentialId,
    ownerPersonId: input.recipientPersonId,
    institutionOrgId: input.orgId,
    requestNoteEn: input.note?.trim() || 'Issued by the academic institution in the synthetic prototype.',
    requestNoteFr: input.note?.trim() || 'Émis par l’institution académique dans le prototype synthétique.',
    status: 'verified',
    requestedAt: state.currentReferenceDate,
    reviewedByPersonId: actor,
    reviewedAt: state.currentReferenceDate,
    reviewNote: input.note?.trim() || 'Issued with issuer-signed authenticity.',
    issuedCredentialId: credentialId,
  };
  const nextState: DemoState = {
    ...state,
    credentials: [...state.credentials, newCredential],
    institutional: {
      ...inst,
      credentialRequests: [...inst.credentialRequests, request],
    },
  };
  return {
    nextState: pushInstitutionalAudit(
      nextState,
      input.orgId,
      actor,
      'credential_issued',
      `Issued qualification record "${newCredential.title}" to ${recipient.fullName}; private visibility preserved.`
    ),
    data: { credentialId, requestId: request.id },
  };
}

export function createInstitutionalPartnership(
  state: DemoState,
  actor: PersonaId,
  input: {
    leadOrgId: string;
    partnerOrgId: string;
    scopeEn: string;
    scopeFr: string;
    dataAccess?: InstitutionalPartnership['dataAccess'];
  }
): EvaluationResult {
  if (!hasInstitutionalPermission(state, actor, input.leadOrgId, 'partnerships.manage')) {
    return { nextState: state, error: 'partnership_permission_required' };
  }
  if (!input.scopeEn.trim() || !input.scopeFr.trim()) {
    return { nextState: state, error: 'partnership_scope_required' };
  }
  if (input.leadOrgId === input.partnerOrgId) {
    return { nextState: state, error: 'partnership_same_institution' };
  }
  const lead = state.organisations.find((o) => o.id === input.leadOrgId && o.claimStatus === 'approved');
  const partner = state.organisations.find(
    (o) => o.id === input.partnerOrgId && o.claimStatus === 'approved'
  );
  if (!lead || !partner) return { nextState: state, error: 'partnership_institution_not_found' };
  const inst = getInstitutionalState(state);
  if (
    inst.partnerships.some(
      (p) =>
        p.status === 'active' &&
        ((p.leadOrgId === input.leadOrgId && p.partnerOrgId === input.partnerOrgId) ||
          (p.leadOrgId === input.partnerOrgId && p.partnerOrgId === input.leadOrgId))
    )
  ) {
    return { nextState: state, error: 'partnership_already_active' };
  }
  const partnership: InstitutionalPartnership = {
    id: `partnership-${inst.partnerships.length + 1}`,
    leadOrgId: input.leadOrgId,
    partnerOrgId: input.partnerOrgId,
    scopeEn: input.scopeEn.trim(),
    scopeFr: input.scopeFr.trim(),
    status: 'active',
    dataAccess: input.dataAccess ?? 'public_discovery_only',
    createdAt: state.currentReferenceDate,
    createdByPersonId: actor,
    note: 'Limited to agreed public-discovery or referral collaboration. Grants no access to private records, confidential shortlists or evaluations.',
  };
  const nextState: DemoState = {
    ...state,
    institutional: { ...inst, partnerships: [...inst.partnerships, partnership] },
  };
  return {
    nextState: pushInstitutionalAudit(
      nextState,
      input.leadOrgId,
      actor,
      'partnership_created',
      `Partnership created with ${partner.name}; limited scope, no private records or evaluations shared.`
    ),
    data: { partnershipId: partnership.id },
  };
}

export function updateInstitutionalPartnershipStatus(
  state: DemoState,
  actor: PersonaId,
  partnershipId: string,
  status: InstitutionalPartnership['status']
): EvaluationResult {
  const inst = getInstitutionalState(state);
  const partnership = inst.partnerships.find((p) => p.id === partnershipId);
  if (!partnership) return { nextState: state, error: 'partnership_not_found' };
  const canManage =
    hasInstitutionalPermission(state, actor, partnership.leadOrgId, 'partnerships.manage') ||
    hasInstitutionalPermission(state, actor, partnership.partnerOrgId, 'partnerships.manage');
  if (!canManage) return { nextState: state, error: 'partnership_permission_required' };
  const nextState: DemoState = {
    ...state,
    institutional: {
      ...inst,
      partnerships: inst.partnerships.map((p) =>
        p.id === partnershipId ? { ...p, status } : p
      ),
    },
  };
  return {
    nextState: pushInstitutionalAudit(
      nextState,
      partnership.leadOrgId,
      actor,
      'partnership_status_changed',
      `Partnership status changed to ${status}; private records and evaluations remain excluded.`
    ),
  };
}

/**
 * Domain boundary: a partnership never grants access to another institution's
 * candidate records, shortlists or confidential evaluations.
 */
export function partnershipGrantsPrivateAccess(): false {
  return false;
}
