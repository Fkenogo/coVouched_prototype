/**
 * Team evaluation: proposed team members against team requirements, using only the
 * Work Passport evidence the institution is permitted to read. Matching, snapshots and
 * change detection are the shared evaluation functions; nothing here ranks or awards.
 */
import { isEmployer } from './permissions';
import {
  dependency,
  dependencyReadable,
  currentStanding,
  standingOf,
  unprovenStanding,
  textWithheld,
  captureInstitutionalSnapshot, contributionPermitted, fromPassport, nomineeRefused, withdrawnKeys,
  conflictBlock,
  createAssignmentDraft,
  detectShortlistEvidenceChanges,
  detectChangesInSnapshot,
  detectEvidenceChanges,
  isWithdrawn,
  WITHHELD,
  submittedItemsAsNow,
  withPermittedContribution,
  findAssignment,
  firmClosed,
  getActiveRubric,
  getAssignmentRole,
  getAssignmentWorkspaceType,
  assessmentDeferred,
  getCurrentSubmissions,
  getEvaluationState,
  latestAnsweredShare,
  getPanelMember,
  hasInstitutionalPermissionRaw,
  respondToCandidateShare,
  revokeCandidateShare,
  suggestEvidenceMatch,
  suggestShortlistCriterion,
  type EvaluationResult,
} from './evaluation';
import { createInstitutionalAssignment } from './institutional';
import { isListedPublicly, publicPerson } from './passportPublic';
import { degreeLevel, keywordMinimum, needsReview, parseTeamRequirements, requiredContribution } from './teamTor';
import type {
  EvidenceSnapshot,
  EvidenceSnapshotItem,
  EvidenceDependency,
  EvidenceChange,
  AssignmentRecord,
  AssignmentShortlistEntry,
  AwaitingPassportMember,
  BidSubmission,
  CandidateShare,
  CriterionAssessment,
  EvidenceAssessmentStatus,
  EvidenceReference,
  Nominee,
  RubricCriterion,
  RubricRole,
  RubricVersion,
  TeamDraftCriterion,
  TeamDraftRole,
  TeamEvaluation,
  TeamRequirementDraft,
} from './evaluationTypes';
import type { DemoState, InstitutionWorkspaceType, PersonaId } from './types';
import { authorisedCredentials } from './qualificationEvidence';
import { runsTalentTools } from './permissions';

type Person = Exclude<PersonaId, 'visitor'>;
const fail = (state: DemoState, error: string): EvaluationResult => ({ nextState: state, error });

/** Identifies an acknowledged evidence state in the audit without keeping what it said (32-bit FNV-1a). */
const digest = (token: string) => [...token].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0, 0x811c9dc5).toString(16).padStart(8, '0');

export function putTeamAssignment(state: DemoState, assignment: AssignmentRecord, by: PersonaId, action: string, detail: string, dependsOn?: EvidenceDependency[], acknowledged?: EvidenceNotice | null): DemoState {
  const evaluation = getEvaluationState(state);
  const next: AssignmentRecord = {
    ...assignment,
    updatedAt: state.currentReferenceDate,
    teamAudit: [...(assignment.teamAudit ?? []), { at: state.currentReferenceDate, byPersonId: by, action, detail, dependsOn, evidenceAcknowledged: acknowledged ? { withdrawn: acknowledged.withdrawn, superseded: acknowledged.superseded, state: digest(acknowledged.token) } : undefined }],
  };
  return { ...state, evaluation: { ...evaluation, assignments: evaluation.assignments.map((a) => (a.id === next.id ? next : a)) } };
}

/**
 * The viewer must hold a role on the assignment and an active membership permission in its organisation.
 * Every caller changes or exports the evaluation, so a conflicted person is refused here.
 */
function gate(state: DemoState, actor: PersonaId, assignmentId: string, ...permissions: string[]): { assignment?: AssignmentRecord; error?: string } {
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { error: 'assignment_not_found' };
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return { error: conflicted };
  // Reading and exporting stay possible on a closed assignment; changing it does not.
  if (firmClosed(state, assignmentId) && !permissions.some((p) => p === 'report.export' || p === 'report.create')) return { error: 'assignment_closed' };
  if (!getAssignmentRole(state, actor, assignment)) return { error: 'assignment_not_authorized' };
  if (!permissions.some((p) => hasInstitutionalPermissionRaw(state, actor, assignment.buyerOrgId, p))) {
    return { error: 'institutional_permission_required' };
  }
  return { assignment };
}

/** Why this reviewer may not evaluate or decide, if anything. Applies to people on the panel. */
/** Whether the reviewer controls may be offered at all. The recording actions check the same things again. */
export const mayReview = (state: DemoState, actor: PersonaId, assignmentId: string) =>
  !gate(state, actor, assignmentId, 'assessment.record').error && !reviewerBlock(state, actor, assignmentId);

export function reviewerBlock(state: DemoState, actor: PersonaId, assignmentId: string): string | null {
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return conflicted;
  const assignment = findAssignment(state, assignmentId);
  const member = assignment && getPanelMember(assignment, actor);
  if (!member || member.status === 'replaced') return null;
  return member.conflictDeclaration ? null : 'conflict_declaration_required';
}

export function listTeamEvaluations(state: DemoState, viewerId: PersonaId, orgId: string, workspaceType: InstitutionWorkspaceType): AssignmentRecord[] {
  return getEvaluationState(state).assignments.filter(
    (a) =>
      a.buyerOrgId === orgId &&
      getAssignmentWorkspaceType(state, a) === workspaceType &&
      getAssignmentRole(state, viewerId, a) !== null &&
      (state.institutional?.memberships ?? []).some((m) => m.personId === viewerId && m.orgId === orgId && m.authorityStatus === 'active')
  );
}

/** System reference, unique across the whole register and never reissued while the record exists. */
function nextEvaluationReference(state: DemoState): string {
  const year = state.currentReferenceDate.slice(0, 4);
  const used = getEvaluationState(state).assignments.map((a) => Number(/^EV-\d{4}-(\d+)$/i.exec(a.reference)?.[1] ?? 0));
  return `EV-${year}-${String(Math.max(0, ...used) + 1).padStart(4, '0')}`;
}

export function createTeamEvaluation(
  state: DemoState,
  actor: PersonaId,
  input: { orgId: string; workspaceType: InstitutionWorkspaceType; title: string; externalReference?: string }
): EvaluationResult {
  if (!hasInstitutionalPermissionRaw(state, actor, input.orgId, 'assignments.manage')) return fail(state, 'institutional_permission_required');
  const reference = nextEvaluationReference(state);
  const res =
    input.workspaceType === 'procurement'
      ? createAssignmentDraft(state, actor, {
          reference,
          titleEn: input.title,
          buyerOrgId: input.orgId,
          procurementType: 'technical_consultancy',
          evaluationMethod: 'technical_only',
          submissionsDeadline: '2027-06-30',
        })
      : createInstitutionalAssignment(state, actor, {
          orgId: input.orgId,
          workspaceType: input.workspaceType,
          reference,
          titleEn: input.title,
        });
  if (res.error) return res;
  const assignmentId = (res.data as { assignmentId: string }).assignmentId;
  const assignment = findAssignment(res.nextState, assignmentId)!;
  const externalReference = input.externalReference?.trim() || undefined;
  return { nextState: putTeamAssignment(res.nextState, { ...assignment, externalReference }, actor, 'created', assignment.reference), data: { assignmentId } };
}

// ---------- Requirements ----------

/** Extracts from attached source documents, or keeps an empty draft for manual entry. */
export function draftTeamRequirements(state: DemoState, actor: PersonaId, assignmentId: string, docIds: string[]): EvaluationResult {
  const { assignment, error } = gate(state, actor, assignmentId, 'rubric.edit');
  if (!assignment) return fail(state, error!);
  if (assignment.linkedBuyerAssignmentId) return fail(state, 'linked_requirements_fixed');
  const roles: TeamDraftRole[] = [];
  const scoringNotes: string[] = [];
  for (const doc of (assignment.sourceDocuments ?? []).filter((d) => docIds.includes(d.id))) {
    const parsed = parseTeamRequirements(doc.extractedText, doc.name);
    for (const role of parsed.roles) {
      if (!roles.some((r) => r.id === role.id)) roles.push(role);
    }
    scoringNotes.push(...parsed.scoringNotes);
  }
  if (docIds.length && !roles.length) return fail(state, 'no_team_roles_found');
  const teamDraft: TeamRequirementDraft = { docIds, roles, scoringNotes };
  return { nextState: putTeamAssignment(state, { ...assignment, teamDraft }, actor, 'requirements_extracted', `${roles.length} role(s)`), data: { roleCount: roles.length } };
}

export function saveTeamDraft(state: DemoState, actor: PersonaId, assignmentId: string, draft: TeamRequirementDraft): EvaluationResult {
  const { assignment, error } = gate(state, actor, assignmentId, 'rubric.edit');
  if (!assignment) return fail(state, error!);
  if (assignment.linkedBuyerAssignmentId) return fail(state, 'linked_requirements_fixed');
  return { nextState: putTeamAssignment(state, { ...assignment, teamDraft: draft }, actor, 'requirements_edited', 'Draft corrected by reviewer') };
}

/** Starts an amendment from the locked version. The locked version itself is never edited. */
export function amendTeamRequirements(state: DemoState, actor: PersonaId, assignmentId: string): EvaluationResult {
  const { assignment, error } = gate(state, actor, assignmentId, 'rubric.edit');
  if (!assignment) return fail(state, error!);
  if (assignment.linkedBuyerAssignmentId) return fail(state, 'linked_requirements_fixed');
  const rubric = getActiveRubric(assignment);
  if (!rubric || rubric.status !== 'approved') return fail(state, 'approved_rubric_required');
  const teamDraft: TeamRequirementDraft = {
    docIds: assignment.teamDraft?.docIds ?? [],
    scoringNotes: assignment.teamDraft?.scoringNotes ?? [],
    roles: rubric.roles
      .filter((r) => r.kind !== 'firm')
      .map((r) => ({
        id: r.id,
        title: r.titleEn,
        weightPoints: r.weightPoints || null,
        responsibilities: r.responsibilities ?? [],
        source: { docName: `v${rubric.version}`, quote: r.titleEn },
        criteria: rubric.criteria
          .filter((c) => c.roleId === r.id)
          .map((c) => ({
            id: c.id,
            kind: c.category === 'qualification' || c.category === 'registration' ? c.category : ('experience' as const),
            text: c.titleEn,
            mandatory: c.mandatory,
            months: c.minimumThresholdMonths ?? null,
            keywords: c.relevanceKeywords ?? [],
            weightPercent: c.weightPercent || null,
            contributionRoles: c.contributionRoles,
            engagementTypes: c.engagementTypes,
            allowRelatedExperience: c.allowRelatedExperience,
            source: { docName: `v${rubric.version}`, section: c.sourceRef.section, quote: c.sourceRef.quote ?? c.titleEn },
          })),
      })),
  };
  return { nextState: putTeamAssignment(state, { ...assignment, teamDraft }, actor, 'amendment_started', `from v${rubric.version}`) };
}

export function teamDraftIssues(draft: TeamRequirementDraft, complianceOnly: boolean): string[] {
  const issues: string[] = [];
  if (!draft.roles.length) issues.push('roles_required');
  for (const role of draft.roles) {
    if (!role.title.trim()) issues.push('role_title_required');
    if (!role.criteria.length) issues.push(`criteria_required:${role.title}`);
    if (role.criteria.some((c) => !c.text.trim())) issues.push(`criterion_text_required:${role.title}`);
    if (role.criteria.some((c) => c.mandatory === null)) issues.push(`mandatory_unconfirmed:${role.title}`);
    if (role.criteria.some((c) => c.months !== null && !(c.months > 0))) issues.push(`months_invalid:${role.title}`);
    const outOfRange = (w: number | null) => w !== null && !(w >= 0 && w <= 100);
    if (!complianceOnly && ((role.weightPoints !== null && !(role.weightPoints >= 0)) || role.criteria.some((c) => outOfRange(c.weightPercent)))) {
      issues.push(`weight_out_of_range:${role.title}`);
    }
  }
  if (!complianceOnly && hasAnyWeight(draft)) {
    for (const role of draft.roles) {
      const total = role.criteria.reduce((s, c) => s + (c.weightPercent ?? 0), 0);
      if (!role.weightPoints || role.weightPoints <= 0) issues.push(`role_weight_missing:${role.title}`);
      if (Math.abs(total - 100) > 0.001) issues.push(`criterion_weights_not_100:${role.title}`);
    }
  }
  return issues;
}

export function hasAnyWeight(draft: TeamRequirementDraft): boolean {
  return draft.roles.some((r) => r.weightPoints !== null || r.criteria.some((c) => c.weightPercent !== null));
}

export function toRubricCriterion(role: TeamDraftRole, c: TeamDraftCriterion, weighted: boolean): RubricCriterion {
  const scopedExperience = c.kind === 'experience' && c.keywords.length > 0;
  const category = c.kind === 'experience' ? (scopedExperience ? 'specific_experience' : 'general_experience') : c.kind;
  const keywords = c.kind === 'qualification' && !c.keywords.length ? ['bachelor', 'master', 'bsc', 'msc', 'phd', 'diploma', 'diplôme', 'licence'] : c.keywords;
  return {
    id: c.id,
    roleId: role.id,
    category,
    mandatory: c.mandatory === true,
    titleEn: c.text.trim(),
    titleFr: c.text.trim(),
    descriptionEn: c.text.trim(),
    descriptionFr: c.text.trim(),
    minimumThresholdMonths: c.months ?? undefined,
    maxPoints: 100,
    weightPercent: weighted ? (c.weightPercent ?? 0) : 0,
    scoringRule: c.months ? 'threshold_months' : weighted && c.weightPercent ? 'weighted_score' : 'pass_fail',
    acceptableEvidenceEn: '',
    acceptableEvidenceFr: '',
    sourceRef: { section: c.source.section, page: c.source.line ? `line ${c.source.line}` : undefined, quote: c.source.quote },
    relevanceKeywords: keywords,
    keywordMinimum: c.keywords.length ? keywordMinimum(c.keywords) : 1,
    ...(c.kind === 'experience'
      ? {
          // The reviewer's choice wins, including an empty one.
          contributionRoles: c.contributionRoles ?? requiredContribution(c.text).contributionRoles,
          engagementTypes: c.engagementTypes ?? requiredContribution(c.text).engagementTypes,
          allowRelatedExperience: c.allowRelatedExperience ?? false,
        }
      : {}),
    minimumDegreeLevel: c.kind === 'qualification' ? degreeLevel(c.text) : undefined,
    requiresReview: needsReview(c.kind, c.text, c.keywords, c.months),
  };
}

/** Human approval. Locks a new version; earlier versions stay as history. */
export function approveTeamRequirements(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  input: { complianceOnly: boolean; amendmentReason?: string }
): EvaluationResult {
  const { assignment, error } = gate(state, actor, assignmentId, 'rubric.approve');
  if (!assignment) return fail(state, error!);
  const draft = assignment.teamDraft;
  if (!draft) return fail(state, 'draft_required');
  const issues = teamDraftIssues(draft, input.complianceOnly);
  if (issues.length) return fail(state, issues[0]);
  const previous = getActiveRubric(assignment);
  if (previous?.status === 'approved' && !input.amendmentReason?.trim()) return fail(state, 'amendment_reason_required');
  const version = previous?.status === 'approved' ? previous.version + 1 : 1;
  const weighted = !input.complianceOnly && hasAnyWeight(draft);
  const roles: RubricRole[] = draft.roles.map((r) => ({
    id: r.id,
    titleEn: r.title.trim(),
    titleFr: r.title.trim(),
    keyExpertRef: r.title.trim(),
    kind: 'expert',
    weightPoints: weighted ? (r.weightPoints ?? 0) : 0,
    maxScore: 100,
    vacantTreatment: 'not_scored_requires_decision',
    responsibilities: r.responsibilities,
  }));
  const rubric: RubricVersion = {
    id: `rubric-${assignmentId}-v${version}`,
    assignmentId,
    version,
    status: 'approved',
    createdAt: state.currentReferenceDate,
    createdBy: actor,
    approvedAt: state.currentReferenceDate,
    approvedBy: actor,
    lockedAt: state.currentReferenceDate,
    roundingDecimals: 2,
    scoringMode: weighted ? 'weighted' : 'compliance_only',
    roles,
    // Criterion ids are versioned so decisions on an earlier version can never carry over.
    criteria: draft.roles.flatMap((r) => r.criteria.map((c) => toRubricCriterion(r, { ...c, id: version === 1 ? c.id : `${c.id.split('@')[0]}@v${version}` }, weighted))),
    amendments:
      previous?.status === 'approved'
        ? [
            ...previous.amendments,
            {
              id: `amend-${assignmentId}-v${version}`,
              versionFrom: previous.version,
              versionTo: version,
              reason: input.amendmentReason!.trim(),
              authority: actor,
              affectedSubmissionIds: [],
              requiresReassessment: true,
              createdAt: state.currentReferenceDate,
              createdBy: actor,
            },
          ]
        : [],
  };
  const others = assignment.rubricVersions
    .filter((r) => r.status !== 'draft')
    .map((r) => (r.status === 'approved' ? { ...r, status: 'superseded' as const, supersededAt: state.currentReferenceDate } : r));
  // Only an officer closes submissions: an amendment leaves an open period open.
  const status = assignment.status === 'receiving_submissions' ? assignment.status : 'evaluation';
  const next: AssignmentRecord = {
    ...assignment,
    teamDraft: undefined,
    rubricVersions: [...others, rubric],
    activeRubricVersionId: rubric.id,
    status,
    stageDescriptionEn: 'Team evaluation: requirements are locked and proposed members are evaluated one at a time.',
    stageDescriptionFr: 'Évaluation d’équipe : les exigences sont verrouillées et les membres proposés sont évalués un à un.',
    statusHistory: [...assignment.statusHistory, { status, at: state.currentReferenceDate, by: actor, reason: `Requirements v${version} approved.` }],
  };
  return { nextState: putTeamAssignment(state, next, actor, 'requirements_approved', `v${version}, ${rubric.scoringMode}`), data: { version } };
}

// ---------- Team membership and access ----------

export type PassportAccess = 'public' | 'allowed' | 'granted' | 'requested' | 'declined' | 'withdrawn' | 'unavailable' | 'none';

export function latestShare(state: DemoState, assignmentId: string, personId: PersonaId): CandidateShare | undefined {
  return getEvaluationState(state).candidateShares.filter((s) => s.assignmentId === assignmentId && s.personId === personId).at(-1);
}

export const evaluationPermission = (state: DemoState, personId: PersonaId) => (state.evaluationPermissions ?? []).find((p) => p.personId === personId);

/**
 * A procuring institution needs a grant for this evaluation or the holder's standing permission;
 * publishing a passport is not enough. Declined, withdrawn and unpublished always close access.
 */
export function passportAccess(state: DemoState, assignment: AssignmentRecord, personId: Person, roleId?: string): PassportAccess {
  if (!roleId) {
    // Overall view, for finding someone: the best standing across the positions they were asked about.
    const asked = getEvaluationState(state).candidateShares.filter((s) => s.assignmentId === assignment.id && s.personId === personId && s.roleId);
    const each = [...new Set(asked.map((s) => s.roleId!))].map((id) => passportAccess(state, assignment, personId, id));
    const best = (['granted', 'allowed', 'public'] as const).find((a) => each.includes(a));
    if (best) return best;
  }
  if (!state.passports.some((p) => p.ownerId === personId && p.status === 'active')) return 'unavailable';
  // A pending private invitation is never shown: it would tie an email address to a person.
  const shares = getEvaluationState(state).candidateShares.filter(
    (s) => s.assignmentId === assignment.id && s.personId === personId && !(s.holderSelects && s.status === 'requested')
  );
  const forRole = shares.filter((s) => !roleId || !s.roleId || s.roleId === roleId);
  // A position nobody asked about has no answer of its own. A refusal elsewhere still closes it,
  // but a grant for another position never opens it.
  const own = forRole.some((s) => s.status !== 'requested');
  const share = forRole.at(-1);
  // The holder's last answer stands until they give another; asking again changes nothing.
  const answered = latestAnsweredShare(state, assignment.id, personId, roleId);
  const elsewhere = own || !roleId ? undefined : latestAnsweredShare(state, assignment.id, personId);
  const refusedElsewhere = elsewhere && (elsewhere.status === 'declined' || elsewhere.status === 'revoked') ? elsewhere : undefined;
  const standing = answered ?? refusedElsewhere;
  const answer = standing?.status;
  // A refused private request blocks, but says nothing: the institution only ever had an address.
  // So what is shown comes only from requests made by name, as if the private one never existed.
  if (answer === 'declined' && standing!.holderSelects) {
    const named = (own ? forRole : shares).filter((s) => !s.holderSelects);
    if (named.at(-1)?.status === 'requested') return 'requested';
    const last = named.filter((s) => s.status !== 'requested').at(-1)?.status;
    return last === 'declined' ? 'declined' : last === 'revoked' ? 'withdrawn' : 'none';
  }
  if (answer === 'granted') return 'granted';
  if (answer === 'declined' || answer === 'revoked') {
    return share?.status === 'requested' ? 'requested' : answer === 'declined' ? 'declined' : 'withdrawn';
  }
  const listed = isListedPublicly(state, personId);
  if (getAssignmentWorkspaceType(state, assignment) !== 'procurement') {
    if (listed) return 'public';
  } else {
    const permission = evaluationPermission(state, personId);
    if (listed && permission?.status === 'active') return 'allowed';
    if (listed && permission?.status === 'withdrawn' && !share) return 'withdrawn';
  }
  return share?.status === 'requested' ? 'requested' : 'none';
}

export const canRead = (access: PassportAccess) => access === 'public' || access === 'allowed' || access === 'granted';

export function submittedTeams(state: DemoState, assignmentId: string): BidSubmission[] {
  return getCurrentSubmissions(getEvaluationState(state).submissions, assignmentId);
}

/**
 * Finds published public passports by name. A procurement institution must type the name it was
 * given (three letters or more) and can then only ask for access; it cannot browse.
 */
export function findTeamCandidates(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  query: string
): { personId: Person; fullName: string; headline: string; access: PassportAccess }[] {
  const { assignment } = gate(state, actor, assignmentId, 'shortlist.manage', 'assignments.manage');
  if (!assignment || submittedTeams(state, assignmentId).length) return [];
  const q = query.trim().toLowerCase();
  const procurement = getAssignmentWorkspaceType(state, assignment) === 'procurement';
  if (procurement && q.length < 3) return [];
  return state.passports
    .filter((p) => p.ownerId !== actor && isListedPublicly(state, p.ownerId))
    .map((p) => p.ownerId)
    .filter((id) => state.people[id]?.fullName.toLowerCase().includes(q))
    .map((id) => ({
      personId: id,
      fullName: state.people[id].fullName,
      headline: publicPerson(state, state.people[id]).headlineEn,
      access: passportAccess(state, assignment, id),
    }));
}

const purpose = (assignment: AssignmentRecord) => ({
  purposeEn: `Team evaluation ${assignment.reference}: ${assignment.titleEn}`,
  purposeFr: `Évaluation d’équipe ${assignment.reference} : ${assignment.titleFr}`,
});

const withShare = (state: DemoState, share: Omit<CandidateShare, 'id' | 'status' | 'requestedAt'>): DemoState => {
  const evaluation = getEvaluationState(state);
  const id = `share-${share.assignmentId}-${share.personId}-${evaluation.candidateShares.length + 1}`;
  return { ...state, evaluation: { ...evaluation, candidateShares: [...evaluation.candidateShares, { ...share, id, status: 'requested', requestedAt: state.currentReferenceDate }] } };
};

export function requestPassportAccess(state: DemoState, actor: PersonaId, assignmentId: string, personId: Person, roleId?: string): EvaluationResult {
  const { assignment, error } = gate(state, actor, assignmentId, 'shortlist.manage', 'assignments.manage', 'clarification.request');
  if (!assignment) return fail(state, error!);
  if (!isListedPublicly(state, personId)) return fail(state, 'passport_not_available');
  if (['allowed', 'granted', 'requested'].includes(passportAccess(state, assignment, personId, roleId))) return fail(state, 'access_already_requested');
  const next = withShare(state, {
    assignmentId,
    personId,
    // The person is asked for their public records only. Private records are never requested.
    recordIds: state.workRecords.filter((r) => r.ownerId === personId && r.visibility === 'public').map((r) => r.id),
    credentialIds: state.credentials.filter((c) => c.ownerId === personId && c.visibility === 'public').map((c) => c.id),
    roleId,
    requestedByPersonId: actor,
    ...purpose(assignment),
  });
  return { nextState: putTeamAssignment(next, assignment, actor, 'access_requested', state.people[personId].fullName) };
}

/**
 * Asks the holder of a passport that is not listed, by the email address the institution already has.
 * The answer is the same whether or not a passport exists, so this cannot be used to find one.
 */
export function invitePrivatePassport(state: DemoState, actor: PersonaId, assignmentId: string, roleId: string, email: string): EvaluationResult {
  const { assignment, error } = gate(state, actor, assignmentId, 'shortlist.manage', 'assignments.manage');
  if (!assignment) return fail(state, error!);
  if (submittedTeams(state, assignmentId).length) return fail(state, 'submitted_team_is_fixed');
  if (!getActiveRubric(assignment)?.roles.some((r) => r.id === roleId)) return fail(state, 'rubric_role_not_found');
  const address = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return fail(state, 'email_required');
  const sent = assignment.privateInvitations ?? [];
  if (sent.some((i) => i.email === address && i.roleId === roleId)) return { nextState: state };
  const holder = Object.values(state.people).find((p) => p.privateEmail.toLowerCase() === address && p.id !== actor);
  let next = state;
  // Only unlisted passports: a listed one is found by name, and matching it here would name its address.
  if (holder && !isListedPublicly(state, holder.id) && state.passports.some((p) => p.ownerId === holder.id && p.status === 'active')) {
    next = withShare(state, { assignmentId, personId: holder.id, recordIds: [], credentialIds: [], roleId, requestedByPersonId: actor, holderSelects: true, ...purpose(assignment) });
  }
  const invited: AssignmentRecord = { ...assignment, privateInvitations: [...sent, { email: address, roleId, sentAt: state.currentReferenceDate }] };
  return { nextState: putTeamAssignment(next, invited, actor, 'private_invitation_sent', address) };
}

export function setEvaluationPermission(state: DemoState, actor: PersonaId, allowed: boolean): EvaluationResult {
  if (actor === 'visitor' || !state.passports.some((p) => p.ownerId === actor && p.status === 'active')) return fail(state, 'work_passport_required');
  const others = (state.evaluationPermissions ?? []).filter((p) => p.personId !== actor);
  return { nextState: { ...state, evaluationPermissions: [...others, { personId: actor, status: allowed ? 'active' : 'withdrawn', updatedAt: state.currentReferenceDate }] } };
}

export function addTeamMember(state: DemoState, actor: PersonaId, assignmentId: string, roleId: string, personId: Person): EvaluationResult {
  const { assignment, error } = gate(state, actor, assignmentId, 'shortlist.manage', 'assignments.manage');
  if (!assignment) return fail(state, error!);
  if (submittedTeams(state, assignmentId).length) return fail(state, 'submitted_team_is_fixed');
  const rubric = getActiveRubric(assignment);
  if (!rubric || rubric.status !== 'approved') return fail(state, 'approved_rubric_required');
  if (!rubric.roles.some((r) => r.id === roleId && r.kind !== 'firm')) return fail(state, 'rubric_role_not_found');
  if (!state.passports.some((p) => p.ownerId === personId)) return fail(state, 'work_passport_required');
  if (!canRead(passportAccess(state, assignment, personId, roleId))) return fail(state, 'passport_access_required');
  const shortlist = assignment.shortlist ?? [];
  if (shortlist.some((e) => e.roleId === roleId && e.personId === personId && e.status !== 'withdrawn')) return fail(state, 'already_in_team');
  const entry: AssignmentShortlistEntry = {
    id: `sl-${assignmentId}-${roleId}-${personId}-${shortlist.length + 1}`,
    assignmentId,
    roleId,
    personId,
    addedByPersonId: actor,
    addedAt: state.currentReferenceDate,
    status: 'shortlisted',
    // Nothing is read from the passport until the explicit Evaluate action.
    snapshot: { capturedAt: state.currentReferenceDate, rubricVersionId: rubric.id, items: [] },
    snapshotHistory: [],
    evidenceDecisions: [],
  };
  return { nextState: putTeamAssignment(state, { ...assignment, shortlist: [...shortlist, entry] }, actor, 'member_added', `${state.people[personId].fullName} → ${roleId}`), data: { memberKey: entry.id } };
}

/** Evaluates proposed members that are authorised and not yet evaluated. Never repeats an evaluation. */
export function processPendingEvaluations(state: DemoState, actor: PersonaId, assignmentId: string): EvaluationResult {
  const assignment = findAssignment(state, assignmentId);
  if (!assignment || submittedTeams(state, assignmentId).length) return { nextState: state, data: { evaluated: 0 } };
  let next = state;
  let evaluated = 0;
  for (const member of teamMembers(state, assignment)) {
    if (!member.hasPassport || evaluationsFor(assignment, member.key).length) continue;
    // A refusal (no access, conflict, undeclared reviewer) leaves the member waiting.
    const res = evaluateTeamMember(next, actor, assignmentId, member.key);
    if (!res.error) {
      next = res.nextState;
      evaluated += 1;
    }
  }
  return { nextState: next, data: { evaluated } };
}

/** Proposing an authorised candidate: added to the position and evaluated at once. */
export function nominateTeamMember(state: DemoState, actor: PersonaId, assignmentId: string, roleId: string, personId: Person): EvaluationResult {
  const added = addTeamMember(state, actor, assignmentId, roleId, personId);
  if (added.error) return added;
  return { nextState: processPendingEvaluations(added.nextState, actor, assignmentId).nextState, data: added.data };
}

/** The holder's answer. A grant processes the position they were proposed for, in the requester's name. */
export function respondToTeamShare(
  state: DemoState,
  actor: PersonaId,
  shareId: string,
  decision: 'granted' | 'declined' | 'revoked',
  selection?: { recordIds: string[]; credentialIds: string[]; includeContribution?: boolean }
): EvaluationResult {
  if (decision === 'revoked') return revokeCandidateShare(state, actor, shareId);
  const share = getEvaluationState(state).candidateShares.find((s) => s.id === shareId);
  if (!share || share.personId !== actor) return fail(state, share ? 'share_not_authorized' : 'share_not_found');
  let current = state;
  if (decision === 'granted' && share.holderSelects) {
    const recordIds = selection?.recordIds ?? [];
    const credentialIds = selection?.credentialIds ?? [];
    if (!recordIds.length && !credentialIds.length) return fail(state, 'choose_evidence_to_share');
    const own = (id: string, list: { id: string; ownerId: string }[]) => list.some((x) => x.id === id && x.ownerId === actor);
    if (!recordIds.every((id) => own(id, state.workRecords)) || !credentialIds.every((id) => own(id, state.credentials))) return fail(state, 'share_not_authorized');
    const evaluation = getEvaluationState(state);
    current = { ...state, evaluation: { ...evaluation, candidateShares: evaluation.candidateShares.map((s) => (s.id === shareId ? { ...s, recordIds, credentialIds, recordVersions: undefined } : s)) } };
  }
  if (decision === 'granted') {
    const evaluation = getEvaluationState(current);
    const includesContribution = Boolean(selection?.includeContribution);
    current = { ...current, evaluation: { ...evaluation, candidateShares: evaluation.candidateShares.map((s) => (s.id === shareId ? { ...s, includesContribution } : s)) } };
  }
  const answered = respondToCandidateShare(current, actor, shareId, decision);
  if (answered.error || decision !== 'granted' || !share.roleId || !share.requestedByPersonId) return answered;
  const nominated = nominateTeamMember(answered.nextState, share.requestedByPersonId, share.assignmentId, share.roleId, share.personId);
  // The answer stands even if the position can no longer be filled.
  return nominated.error ? answered : { nextState: nominated.nextState };
}

export function addAwaitingPassport(state: DemoState, actor: PersonaId, assignmentId: string, roleId: string, name: string): EvaluationResult {
  const { assignment, error } = gate(state, actor, assignmentId, 'shortlist.manage', 'assignments.manage');
  if (!assignment) return fail(state, error!);
  if (submittedTeams(state, assignmentId).length) return fail(state, 'submitted_team_is_fixed');
  if (!name.trim()) return fail(state, 'name_required');
  if (!getActiveRubric(assignment)?.roles.some((r) => r.id === roleId)) return fail(state, 'rubric_role_not_found');
  const item: AwaitingPassportMember = { id: `await-${assignmentId}-${(assignment.teamAudit?.length ?? 0) + 1}`, roleId, name: name.trim(), addedAt: state.currentReferenceDate };
  return { nextState: putTeamAssignment(state, { ...assignment, awaitingPassport: [...(assignment.awaitingPassport ?? []), item] }, actor, 'awaiting_passport_added', `${item.name} → ${roleId}`) };
}

export function removeTeamMember(state: DemoState, actor: PersonaId, assignmentId: string, key: string): EvaluationResult {
  const { assignment, error } = gate(state, actor, assignmentId, 'shortlist.manage', 'assignments.manage');
  if (!assignment) return fail(state, error!);
  if (submittedTeams(state, assignmentId).length) return fail(state, 'submitted_team_is_fixed');
  const entry = assignment.shortlist?.find((item) => item.id === key && item.status !== 'withdrawn');
  const nextState = putTeamAssignment(
    state,
    {
      ...assignment,
      awaitingPassport: (assignment.awaitingPassport ?? []).filter((member) => member.id !== key),
      // Keep the withdrawn entry and its assessment history.
      shortlist: (assignment.shortlist ?? []).map((item) => item.id === key ? { ...item, status: 'withdrawn' as const } : item),
    },
    actor,
    'member_removed',
    key
  );
  return { nextState: entry ? withdrawBidderNomination(nextState, actor, assignmentId, entry) : nextState };
}

/** End active nomination state when a shortlist entry is withdrawn, including CV erasure. */
export function withdrawBidderNomination(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  entry: { roleId: string; personId: Person }
): DemoState {
  const bidder = state.bidder;
  if (!bidder?.assignments.some((item) => item.id === assignmentId)) return state;

  const sameRole = (item: { assignmentId: string; roleId: string }) =>
    item.assignmentId === assignmentId && item.roleId === entry.roleId;
  const preference = bidder.preferences.filter(sameRole).at(-1);
  const preferences = preference?.order.includes(entry.personId)
    ? [...bidder.preferences, {
        ...preference,
        order: preference.order.filter((personId) => personId !== entry.personId),
        reason: 'Removed from the shortlist.',
        byPersonId: actor as Person,
        at: state.currentReferenceDate,
      }]
    : bidder.preferences;
  return {
    ...state,
    bidder: {
      ...bidder,
      engagements: bidder.engagements.map((engagement) =>
        sameRole(engagement) && engagement.personId === entry.personId
          ? {
              ...engagement,
              status: 'not_contacted',
              enquiryId: undefined,
              participationEnquiryId: undefined,
              history: [...engagement.history, {
                at: state.currentReferenceDate,
                byPersonId: actor as Person,
                status: 'not_contacted',
                note: 'Removed from the shortlist.',
              }],
            }
          : engagement
      ),
      preferences,
    },
  };
}

// ---------- Evaluate ----------

export interface TeamMember {
  key: string;
  roleId: string;
  name: string;
  personId?: Person;
  hasPassport: boolean;
  submitted: boolean;
  bidderName?: string;
  submissionId: string;
  subjectId: string;
}

export function teamMembers(state: DemoState, assignment: AssignmentRecord, submissionId?: string): TeamMember[] {
  const submissions = submittedTeams(state, assignment.id);
  if (submissions.length) {
    const submission = submissions.find((s) => s.id === submissionId) ?? submissions[0];
    return submission.nominees
      .filter((n) => n.status === 'nominated')
      .map((n) => ({
        key: `${submission.id}:${n.id}`,
        roleId: n.roleId,
        name: n.displayName,
        personId: n.personId,
        hasPassport: n.hasWorkPassport && Boolean(n.personId),
        submitted: true,
        bidderName: submission.bidderNameEn,
        submissionId: submission.id,
        subjectId: n.id,
      }));
  }
  return [
    ...(assignment.shortlist ?? [])
      .filter((e) => e.status !== 'withdrawn')
      .map((e) => ({
        key: e.id,
        roleId: e.roleId,
        name: state.people[e.personId]?.fullName ?? e.personId,
        personId: e.personId,
        hasPassport: true,
        submitted: false,
        submissionId: `shortlist-${assignment.id}-${e.personId}`,
        subjectId: e.personId as string,
      })),
    ...(assignment.awaitingPassport ?? []).map((m) => ({
      key: m.id,
      roleId: m.roleId,
      name: m.name,
      hasPassport: false,
      submitted: false,
      submissionId: '',
      subjectId: m.id,
    })),
  ];
}

/** Whether the institution may open this member's records now. A submitted bid carries its own authorisation. */
export function memberAccess(state: DemoState, assignment: AssignmentRecord, member: TeamMember): PassportAccess | 'submitted' | 'no_passport' {
  if (!member.hasPassport || !member.personId) return 'no_passport';
  return member.submitted ? 'submitted' : passportAccess(state, assignment, member.personId, member.roleId);
}

function submittedNominee(state: DemoState, member: TeamMember): { submission: BidSubmission; nominee: Nominee } {
  const submission = getEvaluationState(state).submissions.find((s) => s.id === member.submissionId)!;
  return { submission, nominee: submission.nominees.find((n) => n.id === member.subjectId)! };
}

export function evaluationsFor(assignment: AssignmentRecord, key: string): TeamEvaluation[] {
  return (assignment.teamEvaluations ?? []).filter((e) => e.memberKey === key);
}

/** The explicit evaluation action. Each run is a new version; earlier runs are kept. */
export interface EvidenceNotice {
  withdrawn: number;
  superseded: number;
  /** Changes whenever the affected evidence does, so an earlier acknowledgement no longer counts. */
  token: string;
}

/** A certificate as stored: a credential, or else an education entry from the holder's passport. */
function certificateState(state: DemoState, personId: string, id: string): string {
  const c = state.credentials.find((x) => x.ownerId === personId && x.id === id);
  if (c) return JSON.stringify([c.title, c.issuerName, c.issuedDate, c.expiryDate, c.validity, c.authenticity, ...(c.startDate || c.endDate || c.studyStatus ? [c.kind, c.startDate, c.endDate, c.studyStatus] : [])]);
  const q = state.passportDraft?.ownerId === personId ? state.passportDraft.qualifications.find((x) => x.id === id) : undefined;
  return q ? JSON.stringify([q.kind, q.title, q.field, q.institutionName, q.startDate, q.endDate, q.startMonthUnknown, q.endMonthUnknown, q.status]) : '';
}

/**
 * What an evaluation run keeps about its evidence that the snapshot does not. It is never handed to a viewer.
 * Attached files are private to the holder and cannot be shared, so nothing about them is read here.
 */
function evidenceState(state: DemoState, personId: string, item: EvidenceSnapshotItem) {
  return { stored: item.evidenceType === 'credential' ? certificateState(state, personId, item.refId) : '' };
}

/** Whether evidence differs from what was captured, including details that change no standing. */
function materiallyEdited(state: DemoState, personId: string, item: EvidenceSnapshotItem, seen: ReturnType<typeof evidenceState> | undefined): boolean {
  if (seen && seen.stored !== evidenceState(state, personId, item).stored) return true;
  if (item.evidenceType !== 'credential') return false;
  // Submitted bids and runs saved without the captured state still hold these in the snapshot.
  const credential = authorisedCredentials(state, personId as Person, [item.refId]).find((c) => c.id === item.refId);
  if (!credential) return false;
  // An absent expiry date is not kept in saved data, so it is compared whether or not the key is there.
  return (['issuerName', 'issuedDate'] as const).some((k) => item.fields[k] !== undefined && credential[k] !== item.fields[k]) || (credential.expiryDate || '') !== (item.fields.expiryDate || '');
}

/** Reasons for reassessment that come from the rules an evaluation was saved under, not from the holder. */
export const RULE_HOLDS = ['baseline_unknown', 'earlier_rule', 'history_unknown'];
export const onlyRuleHold = (changes: string[]) => changes.length > 0 && changes.every((c) => RULE_HOLDS.includes(c));

/** A run saved under the current rule vouches for its items, including those that predate the item marker. */
const runItems = (run: TeamEvaluation): EvidenceSnapshotItem[] =>
  run.evidenceRules ? run.snapshot.items.map((i) => ({ ...i, fields: { ...i.fields, standingRule: 2 as const } })) : run.snapshot.items;

/** Education evidence an older run cannot vouch for: its state was not captured (the snapshot holds no start date, kind or field). */
function unrebuildable(state: DemoState, personId: string, run: TeamEvaluation): string[] {
  if (run.evidenceRules || state.passportDraft?.ownerId !== personId) return [];
  const education = new Set(state.passportDraft.qualifications.map((q) => q.id));
  return run.snapshot.items
    .filter((i) => i.evidenceType === 'credential' && education.has(i.refId) && !state.credentials.some((c) => c.ownerId === personId && c.id === i.refId))
    .filter(() => !run.evidenceSeen)
    .map((i) => i.refId);
}

/**
 * Evidence this evaluation has used or been sent that has since been withdrawn or superseded, including
 * revoked certificates and lapsed confirmations. With a member
 * key, that person in that position; without one, the whole evaluation, removed members and earlier bid
 * versions included. It reports counts only.
 */
export function evidenceNotice(state: DemoState, assignmentId: string, memberKey?: string): EvidenceNotice | null {
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return null;
  const submissions = getEvaluationState(state).submissions.filter((s) => s.assignmentId === assignmentId);
  const current = submittedTeams(state, assignmentId);
  const entries = [...(assignment.shortlist ?? []), ...(assignment.removedShortlist ?? [])];
  const used: { item: EvidenceSnapshotItem; personId: string; roleId: string; submitted: boolean; earlierBid: boolean; seen?: ReturnType<typeof evidenceState> }[] = [];
  for (const s of submissions) {
    const earlierBid = !current.some((c) => c.id === s.id);
    for (const n of s.nominees) {
      for (const item of s.snapshot.items.filter((i) => i.key.startsWith(`${n.id}:`))) used.push({ item, personId: n.personId ?? '', roleId: n.roleId, submitted: true, earlierBid });
    }
  }
  for (const run of assignment.teamEvaluations ?? []) {
    const entry = entries.find((e) => e.id === run.memberKey);
    const nominee = submissions.flatMap((s) => s.nominees.map((n) => ({ key: `${s.id}:${n.id}`, n }))).find((x) => x.key === run.memberKey)?.n;
    const roleId = entry?.roleId ?? nominee?.roleId;
    if (!roleId) continue;
    for (const item of runItems(run)) used.push({ item, personId: entry?.personId ?? nominee!.personId ?? '', roleId, submitted: Boolean(nominee), earlierBid: false, seen: run.evidenceSeen?.[item.refId] });
  }
  const member = memberKey ? teamMembers(state, assignment, memberKey.split(':')[0]).find((m) => m.key === memberKey) : undefined;
  if (memberKey && !member) return null;
  const sent = new Set(used.filter((u) => u.submitted && !u.earlierBid).map((u) => `${u.personId}|${u.item.refId}|${u.item.versionId}`));
  // Each entry also keeps what the evidence looks like now, so a later change voids an acknowledgement.
  const found = new Map<string, 'withdrawn' | 'superseded'>();
  const seen = new Map<string, string>();
  for (const u of used) {
    if (!u.personId || (member && (u.personId !== member.personId || u.roleId !== member.roleId))) continue;
    const id = `${u.personId}|${u.item.refId}|${u.item.versionId}`;
    const key = `${u.roleId}|${id}`;
    if (found.get(key) === 'withdrawn') continue;
    if (!dependencyReadable(state, assignmentId, dependency(u.item, u.personId, u.roleId, !u.submitted))) {
      found.set(key, 'withdrawn');
      seen.set(key, '');
      continue;
    }
    // A change of rule alone is not something that happened to the evidence, so there is nothing to acknowledge.
    const change = detectChangesInSnapshot(state, { capturedAt: u.item.capturedAt, items: [u.item] } as EvidenceSnapshot, assignmentId, u.roleId).find((c) => !c.unproven);
    const replaced = u.earlierBid && !sent.has(id);
    const edited = materiallyEdited(state, u.personId, u.item, u.seen);
    if (!change && !replaced && !edited) continue;
    // A lapsed confirmation or a certificate that is no longer valid has been withdrawn, not replaced.
    const lapsed = change?.holdsApproval && !change.edited && (u.item.evidenceType !== 'credential' || /:(revoked|expired|suspended)/.test(currentStanding(state, u.item)));
    found.set(key, lapsed ? 'withdrawn' : 'superseded');
    // The change summary leaves out fields such as the expiry date, so affected evidence is read in full.
    const full = evidenceState(state, u.personId, u.item);
    seen.set(key, `${change?.newSummary ?? ''}${change?.scope ?? ''}${full.stored}${replaced ? current.map((c) => c.id).join() : ''}`);
  }
  if (!found.size) return null;
  // Counted once per record version, however many positions rest on it.
  const ids = (state: 'withdrawn' | 'superseded') => new Set([...found].filter(([, v]) => v === state).map(([k]) => k.slice(k.indexOf('|') + 1)));
  const withdrawn = ids('withdrawn');
  return {
    withdrawn: withdrawn.size,
    superseded: [...ids('superseded')].filter((id) => !withdrawn.has(id)).length,
    token: [...found].map(([k, v]) => `${v}:${k}:${seen.get(k)}`).sort().join(';'),
  };
}

/** A note about affected evidence is saved only with an acknowledgement of exactly what is affected now. */
function noteCheck(state: DemoState, assignmentId: string, memberKey: string | undefined, note: string, acknowledged?: string) {
  const notice = note.trim() ? evidenceNotice(state, assignmentId, memberKey) : null;
  return { notice, error: notice && notice.token !== acknowledged ? 'evidence_acknowledgement_required' : undefined };
}

export function evaluateTeamMember(state: DemoState, actor: PersonaId, assignmentId: string, key: string, reason = '', acknowledged?: string): EvaluationResult {
  const { assignment, error } = gate(state, actor, assignmentId, 'assessment.record');
  if (!assignment) return fail(state, error!);
  const blocked = reviewerBlock(state, actor, assignmentId);
  if (blocked) return fail(state, blocked);
  const rubric = getActiveRubric(assignment);
  if (!rubric || rubric.status !== 'approved') return fail(state, 'approved_rubric_required');
  if (assessmentDeferred(state, assignment)) return fail(state, 'assessment_after_close');
  const member = teamMembers(state, assignment, key.split(':')[0]).find((m) => m.key === key);
  if (!member) return fail(state, 'member_not_found');
  const access = memberAccess(state, assignment, member);
  if (access === 'no_passport') return fail(state, 'work_passport_required');
  if (access !== 'submitted' && !canRead(access)) return fail(state, 'passport_access_required');
  const previous = evaluationsFor(assignment, key);
  if (previous.length && !reason.trim()) return fail(state, 'reassessment_reason_required');

  const noted = noteCheck(state, assignmentId, key, reason, acknowledged);
  if (noted.error) return fail(state, noted.error);

  const criteria = rubric.criteria.filter((c) => c.roleId === member.roleId);
  let snapshot: TeamEvaluation['snapshot'];
  let results: TeamEvaluation['results'];
  if (member.submitted) {
    const { submission, nominee } = submittedNominee(state, member);
    const items = submission.snapshot.items.filter((i) =>
      i.key.startsWith(`${nominee.id}:`) || (!i.key.includes(':') && i.ownerPersonId === member.personId)
    );
    snapshot = { ...submission.snapshot, items: submittedItemsAsNow(state, assignmentId, nominee, items) };
    results = criteria.map((c) => ({ criterionId: c.id, ...pick(suggestEvidenceMatch(state, submission, nominee, c)) }));
  } else {
    snapshot = captureInstitutionalSnapshot(state, assignmentId, member.personId!, rubric.id, member.roleId);
    const entry = (assignment.shortlist ?? []).find((e) => e.id === key)!;
    results = criteria.map((c) => ({ criterionId: c.id, ...pick(suggestShortlistCriterion(state, assignment, { ...entry, snapshot, evidenceDecisions: [] }, c, rubric.id)) }));
  }
  const run: TeamEvaluation = {
    memberKey: key,
    version: previous.length + 1,
    rubricVersionId: rubric.id,
    rubricVersionNumber: rubric.version,
    evaluatedAt: state.currentReferenceDate,
    evaluatedByPersonId: actor,
    reason: reason.trim() || undefined,
    snapshot,
    results,
    standingSeen: Object.fromEntries(snapshot.items.filter((i) => i.evidenceType === 'credential').map((i) => [i.refId, currentStanding(state, i)])),
  };
  run.evidenceRules = 2;
  run.evidenceSeen = Object.fromEntries(snapshot.items.map((i) => [i.refId, evidenceState(state, member.personId!, i)]));
  if (member.submitted) run.acknowledged = detectEvidenceChanges(state, member.submissionId!).map(changeKey);
  const dependsOn = run.snapshot.items.map((i) => dependency(i, member.personId!, member.roleId, !member.submitted));
  const next: AssignmentRecord = {
    ...assignment,
    teamEvaluations: [...(assignment.teamEvaluations ?? []), run],
  };
  return { nextState: putTeamAssignment(state, next, actor, previous.length ? 'reassessed' : 'evaluated', `${member.name} v${run.version}${run.reason ? `: ${run.reason}` : ''}`, dependsOn, noted.notice), data: { version: run.version } };
}

function pick(s: ReturnType<typeof suggestEvidenceMatch>) {
  const { suggestedStatus, confidence, rationaleEn, rationaleFr, gapsEn, gapsFr, evidenceRefs, qualifyingMonths } = s;
  return { suggestedStatus, confidence, rationaleEn, rationaleFr, gapsEn, gapsFr, evidenceRefs, qualifyingMonths };
}

/** The evaluator's decision on one requirement. A reason is always recorded; earlier decisions are kept. */
export function recordTeamDecision(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  key: string,
  criterionId: string,
  input: { status: EvidenceAssessmentStatus; rationale: string; score?: number | null; acknowledged?: string }
): EvaluationResult {
  const { assignment, error } = gate(state, actor, assignmentId, 'assessment.record');
  if (!assignment) return fail(state, error!);
  const blocked = reviewerBlock(state, actor, assignmentId);
  if (blocked) return fail(state, blocked);
  if (!input.rationale.trim()) return fail(state, 'assessment_rationale_required');
  const asked = getActiveRubric(assignment)?.criteria.find((c) => c.id === criterionId);
  // Having contributed as an individual does not make a mandatory leadership requirement irrelevant.
  if (input.status === 'not_applicable' && asked?.mandatory && asked.contributionRoles?.length) return fail(state, 'mandatory_contribution_applies');
  const rubric = getActiveRubric(assignment);
  const criterion = rubric?.criteria.find((c) => c.id === criterionId);
  const member = teamMembers(state, assignment, key.split(':')[0]).find((m) => m.key === key);
  if (!rubric || !criterion || !member || criterion.roleId !== member.roleId) return fail(state, 'criterion_not_found');
  const run = evaluationsFor(assignment, key).filter((e) => e.rubricVersionId === rubric.id).at(-1);
  if (!run) return fail(state, 'evaluate_first');
  // The matrix would not count a decision on a run that has to be repeated, so it is not accepted.
  if (member.personId && (unrebuildable(state, member.personId, run).length || runItems(run).some((i) => unprovenStanding(state, i)))) return fail(state, 'reassessment_required');
  const access = memberAccess(state, assignment, member);
  if (access !== 'submitted' && (access === 'no_passport' || !canRead(access))) return fail(state, 'passport_access_required');
  let score: number | null = null;
  if (input.score !== undefined && input.score !== null) {
    if (rubric.scoringMode === 'compliance_only' || !(criterion.weightPercent > 0)) return fail(state, 'no_scoring_rule');
    if (!Number.isFinite(input.score) || input.score < 0 || input.score > criterion.maxPoints) return fail(state, 'score_out_of_range');
    score = input.score;
  }
  const noted = noteCheck(state, assignmentId, key, input.rationale, input.acknowledged);
  if (noted.error) return fail(state, noted.error);
  const evaluation = getEvaluationState(state);
  const prior = decisionsFor(state, member, criterionId).at(-1);
  const result = run.results.find((r) => r.criterionId === criterionId);
  const panel = getPanelMember(assignment, actor);
  const dependsOn = run.snapshot.items.map((i) => dependency(i, member.personId!, member.roleId, !member.submitted));
  const assessment: CriterionAssessment = {
    dependsOn,
    id: `assess-${assignmentId}-${evaluation.assessments.length + 1}`,
    assignmentId,
    submissionId: member.submissionId,
    rubricVersionId: rubric.id,
    subjectId: member.subjectId,
    criterionId,
    reviewerId: actor,
    reviewerName: state.people[actor as Person]?.fullName ?? actor,
    reviewerRole: panel?.panelRole ?? 'evaluator',
    status: input.status,
    evidenceRefs: (result?.evidenceRefs ?? []).filter((r) => dependsOn.every((d) => d.refId !== r.refId || dependencyReadable(state, assignmentId, d))),
    rationale: input.rationale.trim(),
    score,
    updatedAt: state.currentReferenceDate,
    overrideOfAssessmentId: prior?.id,
    overrideReason: prior ? input.rationale.trim() : undefined,
    evaluationVersion: run.version,
    memberKey: key,
  };
  const withDecision = { ...state, evaluation: { ...evaluation, assessments: [...evaluation.assessments, assessment] } };
  return { nextState: putTeamAssignment(withDecision, assignment, actor, prior ? 'decision_corrected' : 'decision_recorded', `${member.name}: ${criterion.titleEn} = ${input.status}`, dependsOn, noted.notice) };
}

export function decisionsFor(state: DemoState, member: TeamMember, criterionId: string): CriterionAssessment[] {
  return getEvaluationState(state).assessments.filter(
    (a) => a.submissionId === member.submissionId && a.subjectId === member.subjectId && a.criterionId === criterionId
  );
}

// ---------- Matrix ----------

export interface TeamCell {
  criterion: RubricCriterion;
  status: EvidenceAssessmentStatus | 'not_evaluated';
  decided: boolean;
  result?: TeamEvaluation['results'][number];
  decision?: CriterionAssessment;
  history: CriterionAssessment[];
  /** Evidence the viewer may still open. */
  evidence: EvidenceReference[];
  /** References captured earlier that are no longer shared. Contents are not shown. */
  withheld: number;
}

export interface TeamMatrixRow {
  /** Evidence in the snapshot that may no longer be read. It is never listed. */
  withheldRefs: string[];
  member: TeamMember;
  access: ReturnType<typeof memberAccess>;
  evaluation?: TeamEvaluation;
  stale: boolean;
  changes: string[];
  cells: TeamCell[];
  /** Only with a weighted rubric and every weighted requirement scored by a reviewer. */
  score: number | null;
  /** Role weight applied to the score; only when both exist. */
  weightedScore: number | null;
  mandatory: { status: MandatoryStatus; met: number; total: number; reviewed: boolean };
  /** Distinct permitted evidence items behind the results, and how many are independently confirmed. */
  evidenceCount: number;
  confirmedCount: number;
}

export type MandatoryStatus = 'met' | 'not_met' | 'review' | 'not_evaluated' | 'none';

function mandatorySummary(cells: TeamCell[]): TeamMatrixRow['mandatory'] {
  const required = cells.filter((c) => c.criterion.mandatory);
  const met = required.filter((c) => c.status === 'met' || c.status === 'not_applicable').length;
  const status: MandatoryStatus = !required.length
    ? 'none'
    : required.some((c) => c.status === 'not_evaluated')
      ? 'not_evaluated'
      : required.some((c) => c.status === 'not_met' || c.status === 'not_evidenced')
        ? 'not_met'
        : met === required.length
          ? 'met'
          : 'review';
  return { status, met, total: required.length, reviewed: required.length > 0 && required.every((c) => c.decided) };
}

export type MatrixSubmission = Pick<BidSubmission, 'id' | 'submissionRef' | 'versionNumber' | 'bidderOrgId' | 'bidderNameEn' | 'bidderNameFr' | 'status'>;

export { WITHHELD };

/** Stored reasons are shown as written; the withheld notice is shown in one language. */
export const reasonText = (text: string, lang: 'en' | 'fr') => (text === WITHHELD ? WITHHELD.split(' · ')[lang === 'fr' ? 1 : 0] : text);

interface Withdrawn {
  /** Whole items no longer readable. */
  refs: Set<string>;
  /** Items still readable, less their contribution fields. */
  contribution: Set<string>;
  /** Runs, as `memberKey#version`, that used something since withdrawn. */
  runs: Set<string>;
  names: Set<string>;
}

/**
 * What any evaluation of this assignment used that may no longer be read, per person and position.
 * A whole item, or only its contribution fields.
 */
function withdrawnEvidence(state: DemoState, assignment: AssignmentRecord, rubricVersionId: string): Map<string, Withdrawn> {
  const found = new Map<string, Withdrawn>();
  for (const run of assignment.teamEvaluations ?? []) {
    const entry = (assignment.shortlist ?? []).find((e) => e.id === run.memberKey);
    const [submissionId, nomineeId] = run.memberKey.split(':');
    const nominee = entry ? undefined : getEvaluationState(state).submissions.find((s) => s.id === submissionId)?.nominees.find((n) => n.id === nomineeId);
    const personId = entry?.personId ?? nominee?.personId;
    const roleId = entry?.roleId ?? nominee?.roleId;
    if (!personId || !roleId) continue;
    const items = run.snapshot.items;
    let gone: Set<string>;
    if (nominee) {
      const keys = withdrawnKeys(state, assignment.id, roleId, items);
      // A nominee who has not agreed takes their Passport results with them, as a withdrawal does.
      const refused = nomineeRefused(state, assignment.id, personId, roleId);
      gone = new Set(items.filter((i) => keys.has(i.key) || (refused && fromPassport(i))).map((i) => i.refId));
    } else if (!canRead(passportAccess(state, assignment, personId, roleId))) {
      gone = new Set(items.map((i) => i.refId));
    } else {
      const now = new Set(captureInstitutionalSnapshot(state, assignment.id, personId, rubricVersionId, roleId).items.map((i) => i.refId));
      gone = new Set(items.filter((i) => !now.has(i.refId)).map((i) => i.refId));
    }
    const contribution = new Set<string>();
    for (const i of items) {
      if ((i.fields.contributionRoles?.length || i.fields.contributionDescription) && !contributionPermitted(state, assignment.id, personId, roleId, i.refId)) contribution.add(i.refId);
    }
    if (!gone.size && !contribution.size) continue;
    const key = `${personId}:${roleId}`;
    const entryFound = found.get(key) ?? { refs: new Set<string>(), contribution: new Set<string>(), runs: new Set<string>(), names: new Set<string>() };
    gone.forEach((r) => entryFound.refs.add(r));
    contribution.forEach((r) => entryFound.contribution.add(r));
    entryFound.runs.add(`${run.memberKey}#${run.version}`);
    entryFound.names.add(nominee?.displayName ?? state.people[personId]?.fullName ?? personId);
    found.set(key, entryFound);
  }
  return found;
}

/** The assignment as the matrix may hand it on: no stored snapshots, results or withheld free text. */
function redactedAssignment(state: DemoState, assignment: AssignmentRecord, withdrawn: Map<string, Withdrawn>): AssignmentRecord {
  const names = [...withdrawn.values()].flatMap((w) => [...w.names]);
  const refs = new Set([...withdrawn.values()].flatMap((w) => [...w.refs]));
  return {
    ...assignment,
    teamEvaluations: undefined,
    removedShortlist: undefined,
    shortlist: assignment.shortlist?.map((e) => ({ ...e, snapshot: { ...e.snapshot, items: [] }, snapshotHistory: [], evidenceDecisions: [] })),
    relatedExperience: assignment.relatedExperience?.filter((a) => !refs.has(a.recordId)),
    teamAudit: assignment.teamAudit?.map((a) => {
      if (a.dependsOn) {
        const held = textWithheld(state, assignment.id, a.dependsOn, () => false);
        return held ? { ...a, detail: WITHHELD, dependsOn: undefined } : { ...a, dependsOn: undefined };
      }
      const name = names.find((n) => a.detail.startsWith(`${n}:`) || a.detail.startsWith(`${n} v`));
      if (name) return { ...a, detail: `${name}: ${WITHHELD}` };
      return names.length && a.action === 'evaluation_approved' ? { ...a, detail: WITHHELD } : a;
    }),
    teamReports: assignment.teamReports?.map((r) => ({ ...r, note: textWithheld(state, assignment.id, r.dependsOn, () => names.length > 0) ? WITHHELD : r.note, summary: '', detail: '', people: [], dependsOn: undefined, detailDependsOn: undefined })),
  };
}

export interface TeamMatrix {
  authorized: true;
  assignment: AssignmentRecord;
  rubric?: RubricVersion;
  /** Identity of each submitted team only; its evidence is reached through the rows. */
  submissions: MatrixSubmission[];
  /** `awaiting` lists unanswered requests: a name for a listed passport, the typed address for a private one. */
  roles: { role: RubricRole; rows: TeamMatrixRow[]; awaiting: string[] }[];
}

const changeKey = (c: EvidenceChange) => JSON.stringify([c.key, c.newSummary, c.scope ?? '', ...(c.detail ? [c.detail] : [])]);

/** What a fresh capture would contain now, compared with what was evaluated. */
function evidenceChanges(state: DemoState, assignment: AssignmentRecord, member: TeamMember, run: TeamEvaluation): { changes: string[]; withheld: Set<string>; restood: Set<string> } {
  // Certificates whose standing is no longer what this run used.
  const restoodIn = (now: EvidenceSnapshotItem[]) =>
    new Set(
      run.snapshot.items
        .filter((i) => {
          if (i.evidenceType !== 'credential') return false;
          // Upgrades count too; a certificate that can no longer be read is handled as a withdrawal.
          if (!dependencyReadable(state, assignment.id, dependency(i, member.personId!, member.roleId, !member.submitted))) return false;
          const seen = run.standingSeen?.[i.refId];
          const live = currentStanding(state, i);
          return (seen !== undefined && live !== 'gone' && live !== seen) || now.some((n) => n.key === i.key && standingOf(n) !== standingOf(i));
        })
        .map((i) => i.refId)
    );
  if (member.submitted) {
    const { submission, nominee } = submittedNominee(state, member);
    const restood = restoodIn(submittedItemsAsNow(state, assignment.id, nominee, submission.snapshot.items.filter((i) => run.snapshot.items.some((r) => r.key === i.key))));
    const changed = detectEvidenceChanges(state, member.submissionId).filter((c) => run.snapshot.items.some((i) => i.key === c.key));
    return {
      // Re-evaluating acknowledges a change to a submitted bid; withdrawn evidence still needs attention.
      // The label of a withdrawn item is not repeated.
      changes: [...new Set([
        ...changed.filter((c) => isWithdrawn(c) || !c.unproven && !run.acknowledged?.includes(changeKey(c))).map((c) => (isWithdrawn(c) ? 'withheld' : c.label)),
        ...run.snapshot.items.filter((i) => restood.has(i.refId) && !changed.some((c) => isWithdrawn(c) && c.recordId === i.refId)).map((i) => i.label),
      ])],
      withheld: new Set(changed.filter(isWithdrawn).map((c) => c.recordId ?? '')),
      restood,
    };
  }
  const access = memberAccess(state, assignment, member);
  if (access !== 'no_passport' && access !== 'submitted' && !canRead(access)) {
    return { changes: ['access_lost'], withheld: new Set(run.snapshot.items.map((i) => i.refId)), restood: new Set() };
  }
  const entry = (assignment.shortlist ?? []).find((e) => e.id === member.key)!;
  const detected = detectShortlistEvidenceChanges(state, { ...entry, snapshot: run.snapshot });
  const now = captureInstitutionalSnapshot(state, assignment.id, member.personId!, run.rubricVersionId, member.roleId);
  const before = new Map(run.snapshot.items.map((i) => [i.key, i]));
  const added = now.items.filter((i) => !before.has(i.key));
  const reverified = now.items.filter((i) => before.has(i.key) && before.get(i.key)!.verificationSource !== i.verificationSource);
  const permitted = new Set(now.items.map((i) => i.refId));
  const withheld = new Set(run.snapshot.items.filter((i) => !permitted.has(i.refId)).map((i) => i.refId));
  // Labels of withheld items are not repeated.
  const changed = new Set([
    ...detected.filter((c) => !withheld.has(c.recordId ?? '') && !isWithdrawn(c)).map((c) => c.label),
    ...reverified.map((i) => i.label),
  ]);
  const restood = restoodIn(now.items);
  for (const i of run.snapshot.items) if (restood.has(i.refId) && !withheld.has(i.refId)) changed.add(i.label);
  const changes = [...changed, ...added.map((i) => `+ ${i.label}`), ...Array.from(withheld, () => 'withheld')];
  return { changes, withheld, restood };
}

function awaitingAccess(state: DemoState, assignment: AssignmentRecord, roleId: string): string[] {
  // Only the holder's own grant takes an address off the list. Anything the buyer did must not,
  // or adding someone by name would confirm whether an address is theirs.
  const granted = new Set(
    getEvaluationState(state)
      .candidateShares.filter((s) => s.assignmentId === assignment.id && s.holderSelects && s.status === 'granted' && s.roleId === roleId)
      .map((s) => state.people[s.personId].privateEmail.toLowerCase())
  );
  const invited = (assignment.privateInvitations ?? []).filter((i) => i.roleId === roleId && !granted.has(i.email)).map((i) => i.email);
  // Named requests are judged among themselves: a private answer must not change this list.
  const named = getEvaluationState(state).candidateShares.filter((s) => s.assignmentId === assignment.id && !s.holderSelects);
  const requested = named
    .filter((s) => s.roleId === roleId && s.status === 'requested')
    .filter((s) => named.filter((x) => x.personId === s.personId).at(-1) === s && passportAccess(state, assignment, s.personId, roleId) !== 'granted')
    .map((s) => state.people[s.personId].fullName);
  return [...invited, ...requested];
}

export function getTeamMatrix(
  state: DemoState,
  viewerId: PersonaId,
  assignmentId: string,
  submissionId?: string
): TeamMatrix | { authorized: false; reason: string } {
  const assignment = findAssignment(state, assignmentId);
  if (!assignment) return { authorized: false, reason: 'assignment_not_found' };
  if (
    !getAssignmentRole(state, viewerId, assignment) ||
    !(state.institutional?.memberships ?? []).some((m) => m.personId === viewerId && m.orgId === assignment.buyerOrgId && m.authorityStatus === 'active')
  ) {
    return { authorized: false, reason: 'assignment_not_authorized' };
  }
  // A consulting firm's assessments are read only by staff with an assessing, shortlisting or reporting permission.
  if (runsTalentTools(state, assignment.buyerOrgId) && !['assessment.record', 'shortlist.manage', 'reports.view', 'assignments.manage'].some((p) => hasInstitutionalPermissionRaw(state, viewerId, assignment.buyerOrgId, p))) {
    return { authorized: false, reason: 'institutional_permission_required' };
  }
  const rubric = getActiveRubric(assignment);
  const approved = rubric?.status === 'approved' ? rubric : undefined;
  const members = teamMembers(state, assignment, submissionId);
  const withdrawn = approved ? withdrawnEvidence(state, assignment, approved.id) : new Map<string, Withdrawn>();
  const roles = (approved?.roles ?? [])
    .filter((r) => r.kind !== 'firm')
    .map((role) => ({
      role,
      awaiting: awaitingAccess(state, assignment, role.id),
      rows: members
        .filter((m) => m.roleId === role.id)
        .map((member): TeamMatrixRow => {
          const runs = evaluationsFor(assignment, member.key);
          const latest = runs.at(-1);
          const stale = Boolean(latest && latest.rubricVersionId !== approved!.id);
          const run = stale ? undefined : latest;
          const found = run ? evidenceChanges(state, assignment, member, run) : { changes: [], withheld: new Set<string>(), restood: new Set<string>() };
          // Unverifiable evidence is not relied on: it is treated like a certificate whose standing changed.
          const unknown = run && member.personId ? unrebuildable(state, member.personId, run).filter((id) => !found.withheld.has(id)) : [];
          // An entry the holder has also edited since is a real change, and stays listed as one.
          // Unaltered entries whose saved standing differs from today's for no reason that can be shown.
          const unprovenIn = (saved: TeamEvaluation) =>
            runItems(saved).flatMap((item) => {
              const why = unprovenStanding(state, item);
              return why && !found.withheld.has(item.refId) && !materiallyEdited(state, member.personId!, item, saved.evidenceSeen?.[item.refId]) ? [{ item, why }] : [];
            });
          const unproven = run ? unprovenIn(run) : [];
          const earlier = unproven.map((u) => u.item);
          if (unknown.length || earlier.length) {
            [...unknown, ...earlier.map((i) => i.refId)].forEach((id) => found.restood.add(id));
            // The standing moved because the rule did, so it is not listed as a changed record.
            const stillChanged = new Set(run!.snapshot.items.filter((i) => found.restood.has(i.refId) && !earlier.includes(i) && !unknown.includes(i.refId)).map((i) => i.label));
            const relabelled = new Set(earlier.map((i) => i.label).filter((label) => !stillChanged.has(label)));
            found.changes = found.changes.filter((c) => !relabelled.has(c));
            if (unknown.length) found.changes.push('baseline_unknown');
            if (unproven.some((u) => u.why === 'rule')) found.changes.push('earlier_rule');
            if (unproven.some((u) => u.why === 'history')) found.changes.push('history_unknown');
          }
          // New requirements need a new evaluation anyway, but do not answer what the last one could not.
          if (stale && latest && unprovenIn(latest).some((u) => u.why === 'history')) found.changes.push('history_unknown');
          const gone = withdrawn.get(`${member.personId}:${member.roleId}`);
          const used = (version: number | undefined) => Boolean(gone?.runs.has(`${member.key}#${version}`));
          const affected = Boolean(run && used(run.version));
          const withheld = new Set([...found.withheld, ...(affected ? run!.snapshot.items.filter((i) => gone!.refs.has(i.refId)).map((i) => i.refId) : [])]);
          // An affected result stays flagged until it is evaluated again on what may still be read.
          const changes = affected && !found.changes.length ? ['withheld'] : found.changes;
          /** Whether this requirement's result rested, or could have rested, on something withdrawn. */
          const tainted = (criterion: RubricCriterion, refs: { refId: string }[]) =>
            found.changes.includes('access_lost') || refs.some((r) => found.restood.has(r.refId)) || (affected && (Boolean(criterion.contributionRoles?.length) || refs.some((r) => gone!.refs.has(r.refId) || gone!.contribution.has(r.refId))));
          const cells = approved!.criteria
            .filter((c) => c.roleId === role.id)
            .map((criterion): TeamCell => {
              const stored = run?.results.find((r) => r.criterionId === criterion.id);
              const lost = tainted(criterion, stored?.evidenceRefs ?? []);
              const result = lost ? undefined : stored;
              const allHistory = member.hasPassport ? decisionsFor(state, member, criterion.id) : [];
              // Restricted history stays stored; what is handed on carries no withheld explanation.
              const history = allHistory
                .filter((d) => !(criterion.contributionRoles?.length && used(d.evaluationVersion)))
                .map((d) => ({ ...d, evidenceRefs: d.evidenceRefs.filter((r) => !withheld.has(r.refId) && !gone?.refs.has(r.refId) && !gone?.contribution.has(r.refId)) }))
                .map((d) =>
                  textWithheld(state, assignmentId, d.dependsOn, () => Boolean(gone))
                    ? {
                        ...d,
                        rationale: WITHHELD,
                        overrideReason: d.overrideReason ? WITHHELD : undefined,
                      }
                    : d)
                // What a decision rested on is for judging it here, not for handing on.
                .map((d) => ({ ...d, dependsOn: undefined, standingSeen: undefined }));
              // A decision counts only for the evaluation run it was made on.
              // Only a decision made for this member entry, run and requirements version counts.
              const decision = !run || lost ? undefined : history.filter((d) => d.memberKey === member.key && d.evaluationVersion === run.version && d.rubricVersionId === approved!.id).at(-1);
              const refs = stored?.evidenceRefs ?? [];
              return {
                criterion,
                status: decision?.status ?? result?.suggestedStatus ?? 'not_evaluated',
                decided: Boolean(decision),
                result,
                decision,
                history,
                evidence: refs.filter((r) => !withheld.has(r.refId)),
                withheld: refs.filter((r) => withheld.has(r.refId)).length,
              };
            });
          const weighted = cells.filter((c) => c.criterion.weightPercent > 0);
          const score =
            approved!.scoringMode !== 'compliance_only' && !(affected || found.restood.size || found.changes.includes('access_lost')) && weighted.length && weighted.every((c) => c.decision && c.decision.score !== null)
              ? Math.round(weighted.reduce((s, c) => s + (c.decision!.score! / c.criterion.maxPoints) * c.criterion.weightPercent, 0) * 100) / 100
              : null;
          // Only what supports a requirement counts; refs listed against an unmet one are not evidence for it.
          const supporting = cells.filter((c) => c.status === 'met' || c.status === 'partly_met' || c.status === 'pending_verification');
          const items = run?.snapshot.items.filter((i) => supporting.some((c) => c.evidence.some((e) => e.refId === i.refId))) ?? [];
          return {
            member,
            withheldRefs: [...withheld],
            access: memberAccess(state, assignment, member),
            // Whoever reads the matrix gets only what this position may still see.
            evaluation: run && {
              ...run,
              reason: affected ? undefined : run.reason,
              acknowledged: undefined,
              standingSeen: undefined,
              evidenceSeen: undefined,
              results: run.results.filter((r) => cells.some((c) => c.criterion.id === r.criterionId && c.result)),
              snapshot: {
                ...run.snapshot,
                items: withPermittedContribution(state, assignmentId, member.personId, member.roleId, run.snapshot.items.filter((i) => !withheld.has(i.refId))),
              },
            },
            stale,
            changes,
            cells,
            score,
            weightedScore: score === null || !(role.weightPoints > 0) ? null : Math.round(score * role.weightPoints) / 100,
            mandatory: mandatorySummary(cells),
            evidenceCount: items.length,
            confirmedCount: items.filter((i) => i.verificationSource === 'independently_confirmed').length,
          };
        }),
    }));
  return {
    authorized: true,
    assignment: redactedAssignment(state, assignment, withdrawn),
    rubric: approved,
    submissions: submittedTeams(state, assignmentId).map(({ id, submissionRef, versionNumber, bidderOrgId, bidderNameEn, bidderNameFr, status }) => ({ id, submissionRef, versionNumber, bidderOrgId, bidderNameEn, bidderNameFr, status })),
    roles,
  };
}

// ---------- Summaries and filters ----------

export type MatrixFilter = 'all' | 'vacant' | 'gaps' | 'pending' | 'compliant';

/** An assessment counts while it is evaluated, current and its evidence may still be read. */
const isCurrent = (row: TeamMatrixRow) =>
  Boolean(row.evaluation) && !row.stale && !row.changes.length && (row.access === 'submitted' || (row.access !== 'no_passport' && canRead(row.access)));
const openGaps = (row: TeamMatrixRow) =>
  isCurrent(row) ? row.cells.filter((c) => c.criterion.mandatory && (c.status === 'not_met' || c.status === 'not_evidenced' || c.status === 'partly_met')).length : 0;

export function rowMatchesFilter(row: TeamMatrixRow, filter: MatrixFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'vacant') return false; // vacancies are positions, not rows
  if (filter === 'gaps') return openGaps(row) > 0;
  if (filter === 'pending') return isCurrent(row) && row.cells.some((c) => c.status === 'pending_verification');
  return isCurrent(row) && row.mandatory.status === 'met';
}

/** Totals for one submission (or the proposed team). Nothing unavailable is counted as zero. */
export function summariseTeamMatrix(matrix: TeamMatrix) {
  const weighted = matrix.rubric?.scoringMode !== 'compliance_only';
  const weight = (r: RubricRole) => (weighted ? r.weightPoints : 0);
  const rows = matrix.roles.flatMap((r) => r.rows);
  const vacant = matrix.roles.filter((r) => !r.rows.length);
  // With several candidates for a position nobody is chosen, so none of their points are added.
  const scored = matrix.roles.filter((r) => r.rows.length === 1 && isCurrent(r.rows[0]) && r.rows[0].weightedScore !== null);
  return {
    weighted,
    positions: matrix.roles.length,
    availableWeight: matrix.roles.reduce((s, r) => s + weight(r.role), 0),
    points: scored.length ? Math.round(scored.reduce((s, r) => s + r.rows[0].weightedScore!, 0) * 100) / 100 : null,
    scoredPositions: scored.length,
    comparedPositions: matrix.roles.filter((r) => r.rows.length > 1).length,
    vacantPositions: vacant.length,
    vacantWeight: vacant.reduce((s, r) => s + weight(r.role), 0),
    nominees: rows.length,
    assessedNominees: rows.filter(isCurrent).length,
    fullyCompliant: rows.filter((r) => rowMatchesFilter(r, 'compliant')).length,
    compliantUnreviewed: rows.filter((r) => rowMatchesFilter(r, 'compliant') && !r.mandatory.reviewed).length,
    openGaps: rows.reduce((s, r) => s + openGaps(r), 0),
    nomineesWithGaps: rows.filter((r) => rowMatchesFilter(r, 'gaps')).length,
    pendingVerification: rows.filter((r) => rowMatchesFilter(r, 'pending')).length,
  };
}

/** The same figures as the cards, for the screen's exports. */
function summaryLines(matrix: TeamMatrix, employer = false): [string, string][] {
  const s = summariseTeamMatrix(matrix);
  return [
    ...(s.weighted
      ? ([['Weighted points', s.points === null ? '' : `${s.points} of ${s.availableWeight} (${s.scoredPositions} of ${s.positions} positions scored)`]] as [string, string][])
      : []),
    [employer ? 'Fully compliant applicants' : 'Fully compliant nominees', `${s.fullyCompliant} of ${s.nominees}`],
    ['Open mandatory gaps', String(s.openGaps)],
    [employer ? 'Applicants pending verification' : 'Nominees pending verification', String(s.pendingVerification)],
    ['Vacant positions', `${s.vacantPositions} of ${s.positions}`],
    ...(s.weighted ? ([['Vacant weight', `${s.vacantWeight} of ${s.availableWeight}`]] as [string, string][]) : []),
  ];
}

// ---------- Report ----------

export const csv = (value: unknown) => {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^\s*[=+\-@]|^[\t\r]/.test(text)) text = `'${text}`; // no spreadsheet formulas from imported text
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** Team matrix, reviewer rationale, rubric version, evidence references and audit history. Nothing else. */
export function exportTeamMatrix(
  state: DemoState,
  viewerId: PersonaId,
  assignmentId: string,
  format: 'csv' | 'markdown',
  submissionId?: string,
  allowed: string[] = ['report.export']
): { ok: boolean; error?: string; filename?: string; content?: string; mime?: string } {
  const gated = gate(state, viewerId, assignmentId, ...allowed);
  if (!gated.assignment) return { ok: false, error: gated.error };
  const matrix = getTeamMatrix(state, viewerId, assignmentId, submissionId);
  if (!matrix.authorized) return { ok: false, error: matrix.reason };
  if (!matrix.rubric) return { ok: false, error: 'approved_rubric_required' };
  const { assignment, rubric } = matrix;
  const name = (id: PersonaId | 'consensus') => (id === 'consensus' ? id : state.people[id as Person]?.fullName ?? id);
  const employer = isEmployer(state, assignment.buyerOrgId);
  const header = [employer ? 'Position' : 'Role', employer ? 'Applicant' : 'Nominee', 'State', 'Requirement', 'Mandatory', 'Result', 'Basis', 'Verification', 'Score', 'Reviewer rationale', 'Reviewer', 'Evidence references', 'Evaluation version', 'Previous decisions'];
  const lines: string[][] = [];
  for (const { role, rows } of matrix.roles) {
    if (!rows.length) lines.push([role.titleEn, '', employer ? 'vacant position' : 'vacant role', '', '', '', '', '', '', '', '', '', '', '']);
    for (const row of rows) {
      const stateLabel =
        row.access === 'no_passport' ? 'awaiting Work Passport' : row.changes.includes('access_lost') ? 'access withdrawn' : row.stale ? 'requirements changed: evaluate again' : onlyRuleHold(row.changes) ? (row.changes.includes('baseline_unknown') ? 'older evaluation cannot be checked: reassessment needed' : row.changes.includes('history_unknown') ? 'review status cannot be confirmed for this older evaluation: reassessment needed' : 'saved under an earlier evidence rule: reassessment needed') : row.changes.length ? 'evidence changed: reassessment needed' : row.evaluation ? 'evaluated' : 'not evaluated';
      for (const cell of row.cells) {
        lines.push([
          role.titleEn,
          row.member.name,
          stateLabel,
          cell.criterion.titleEn,
          cell.criterion.mandatory ? 'yes' : 'no',
          cell.status,
          cell.decided ? 'reviewer decision' : cell.result ? 'suggestion, not yet reviewed' : '',
          cell.result?.confidence ?? '',
          cell.decision?.score === null || cell.decision?.score === undefined ? '' : String(cell.decision.score),
          cell.decision?.rationale ?? '',
          cell.decision ? name(cell.decision.reviewerId) : '',
          [...cell.evidence.map((r) => `${r.refId}${r.versionId ? ` (${r.versionId})` : ''}: ${r.label}`), ...(cell.withheld ? [`${cell.withheld} reference(s) withheld: no longer shared`] : [])].join(' | '),
          row.evaluation ? String(row.evaluation.version) : '',
          cell.history.filter((d) => d.id !== cell.decision?.id).map((d) => `${d.status} — ${d.rationale} (${name(d.reviewerId)}, ${d.updatedAt})`).join(' | '),
        ]);
      }
    }
  }
  const summary: string[][] = matrix.roles.flatMap(({ role, rows }) => {
    const weight = rubric.scoringMode !== 'compliance_only' && role.weightPoints > 0 ? String(role.weightPoints) : '';
    const waiting = matrix.roles.find((r) => r.role.id === role.id)!.awaiting;
    if (!rows.length) return [[role.titleEn, weight, waiting.length ? `Vacant; awaiting access: ${waiting.join(', ')}` : 'Vacant', '', '', '', '']];
    return rows.map((row) => [
      role.titleEn,
      weight,
      row.member.name,
      !row.member.hasPassport
        ? 'Awaiting Work Passport'
        : [
            mandatoryText(row, 'en'),
            row.evaluation && !row.mandatory.reviewed ? 'suggestion, not reviewed' : '',
            row.changes.includes('access_lost') ? 'access withdrawn' : onlyRuleHold(row.changes) ? (row.changes.includes('baseline_unknown') ? 'older evaluation cannot be checked: evaluate again' : row.changes.includes('history_unknown') ? 'review status cannot be confirmed for this older evaluation: evaluate again' : 'saved under an earlier evidence rule: evaluate again') : row.stale || row.changes.length ? 'changed: evaluate again' : '',
          ]
            .filter(Boolean)
            .join('; '),
      evidenceText(row, 'en'),
      row.score === null ? '' : String(row.score),
      row.weightedScore === null ? '' : String(row.weightedScore),
    ]);
  });
  const audit = (assignment.teamAudit ?? []).map((a) => [a.at, name(a.byPersonId), a.action, a.evidenceAcknowledged ? `${a.detail} [evidence change acknowledged: ${a.evidenceAcknowledged.withdrawn} withdrawn, ${a.evidenceAcknowledged.superseded} superseded]` : a.detail]);
  const scoring = rubric.scoringMode === 'compliance_only' ? 'Compliance only: no numeric scores' : 'Weighted: scores entered by reviewers';
  const bidder = matrix.submissions.length ? (matrix.submissions.find((s) => s.id === submissionId) ?? matrix.submissions[0]).bidderNameEn : employer ? 'Shortlisted applicants' : 'Proposed team';
  const meta = [
    [employer ? 'Applicant assessment matrix (synthetic prototype)' : 'Team Evaluation Matrix (synthetic prototype)', ''],
    ['Reference', assignment.reference],
    ...(assignment.externalReference ? [['Institution reference', assignment.externalReference]] : []),
    ['Assignment', assignment.titleEn],
    [employer ? 'Assessed' : 'Team', bidder],
    ['Requirements version', `v${rubric.version} approved ${rubric.approvedAt} by ${name(rubric.approvedBy!)}`],
    ['Scoring', scoring],
    ['Exported', `${state.currentReferenceDate} by ${name(viewerId)}`],
    ['Note', employer ? 'Shortlisted applicants only. No ranking or automatic hiring decision.' : 'Team members only. No ranking, award or hiring decision.'],
    ...summaryLines(matrix, employer),
  ];
  const summaryHeader = employer ? ['Position', ...SUMMARY_HEADER.slice(1)] : SUMMARY_HEADER;
  const content =
    format === 'csv'
      ? [...meta, [], summaryHeader, ...summary, [], ['Requirement detail'], header, ...lines, [], ['Audit date', 'By', 'Action', 'Detail'], ...audit].map((l) => l.map(csv).join(',')).join('\n')
      : [
          `# ${meta[0][0]}`,
          ...meta.slice(1).map(([k, v]) => `- ${k}: ${v}`),
          '',
          '## Matrix',
          mdTable(summaryHeader, summary),
          '',
          '## Requirement detail',
          mdTable(header, lines),
          '',
          '## Audit history',
          mdTable(['Date', 'By', 'Action', 'Detail'], audit),
        ].join('\n');
  return {
    ok: true,
    filename: `${assignment.reference}-team-matrix.${format === 'csv' ? 'csv' : 'md'}`,
    content,
    mime: format === 'csv' ? 'text/csv;charset=utf-8' : 'text/markdown;charset=utf-8',
  };
}

const SUMMARY_HEADER = ['Role', 'Weight', 'Candidate', 'Mandatory compliance', 'Evidence', 'Score', 'Weighted score'];

export function mandatoryText(row: TeamMatrixRow, lang: 'en' | 'fr'): string {
  const { status, met, total } = row.mandatory;
  const label = {
    met: ['Met', 'Satisfait'],
    not_met: ['Not met', 'Non satisfait'],
    review: ['Needs review', 'À examiner'],
    not_evaluated: ['Not evaluated', 'Non évalué'],
    none: ['None required', 'Aucune exigence obligatoire'],
  }[status][lang === 'fr' ? 1 : 0];
  return status === 'none' || status === 'not_evaluated' ? label : `${label} (${met} ${lang === 'fr' ? 'sur' : 'of'} ${total})`;
}

export function evidenceText(row: TeamMatrixRow, lang: 'en' | 'fr'): string {
  if (!row.evaluation) return '';
  const n = row.evidenceCount;
  return lang === 'fr' ? `${n} élément(s), ${row.confirmedCount} confirmé(s)` : `${n} item(s), ${row.confirmedCount} confirmed`;
}

export function mdTable(header: string[], rows: string[][]): string {
  const cell = (v: string) => v.replace(/\|/g, '\\|').replace(/\n/g, ' ');
  return [header, header.map(() => '---'), ...rows].map((r) => `| ${r.map(cell).join(' | ')} |`).join('\n');
}

/** Counts one related record toward a requirement, only where the approved rubric permits it. */
export function acceptRelatedExperience(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  key: string,
  criterionId: string,
  recordId: string,
  reason: string,
  acknowledged?: string
): EvaluationResult {
  const { assignment, error } = gate(state, actor, assignmentId, 'assessment.record');
  if (!assignment) return fail(state, error!);
  const blocked = reviewerBlock(state, actor, assignmentId);
  if (blocked) return fail(state, blocked);
  if (!reason.trim()) return fail(state, 'assessment_rationale_required');
  const criterion = getActiveRubric(assignment)?.criteria.find((c) => c.id === criterionId);
  if (!criterion?.allowRelatedExperience) return fail(state, 'related_experience_not_permitted');
  const member = teamMembers(state, assignment, key.split(':')[0]).find((m) => m.key === key);
  if (!member || criterion.roleId !== member.roleId) return fail(state, 'criterion_not_found');
  const access = memberAccess(state, assignment, member);
  if (access !== 'submitted' && (access === 'no_passport' || !canRead(access))) return fail(state, 'passport_access_required');
  const run = evaluationsFor(assignment, key).filter((e) => e.rubricVersionId === assignment.activeRubricVersionId).at(-1);
  const item = run?.snapshot.items.find((i) => i.refId === recordId && i.evidenceType === 'work_passport_record');
  if (!item) return fail(state, 'evaluate_first');
  const others = (assignment.relatedExperience ?? []).filter((r) => !(r.memberKey === key && r.criterionId === criterionId && r.recordId === recordId));
  const noted = noteCheck(state, assignmentId, key, reason, acknowledged);
  if (noted.error) return fail(state, noted.error);
  const relatedExperience = [...others, { memberKey: key, criterionId, recordId, versionId: item.versionId, reason: reason.trim(), byPersonId: actor, at: state.currentReferenceDate }];
  return { nextState: putTeamAssignment(state, { ...assignment, relatedExperience }, actor, 'related_experience_accepted', `${member.name}: ${criterion.titleEn} — ${reason.trim()}`, [dependency(item, member.personId!, member.roleId, !member.submitted)], noted.notice) };
}

/**
 * The earlier build also saved the holder's private files beside each run. They were never part of the
 * evidence, so they are dropped from saved data; the runs, decisions and history stay as they are.
 */
export function withoutSavedFileDetails(state: DemoState): DemoState {
  const evaluation = state.evaluation;
  if (!evaluation) return state;
  return {
    ...state,
    evaluation: {
      ...evaluation,
      assignments: evaluation.assignments.map((a) =>
        a.teamEvaluations
          ? {
              ...a,
              teamEvaluations: a.teamEvaluations.map((run) =>
                run.evidenceSeen
                  ? { ...run, evidenceSeen: Object.fromEntries(Object.entries(run.evidenceSeen).map(([id, { stored }]) => [id, { stored }])) }
                  : run
              ),
            }
          : a
      ),
    },
  };
}
