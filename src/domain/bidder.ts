import type { ImportItem } from './agencyTypes';
/**
 * The bidding firm's workspace. Requirements, shortlist and assessment are the shared team-evaluation
 * engine; this module adds what only a firm has: a private candidate pool, approaches to candidates,
 * a proposed team, and reports it keeps.
 *
 * Unclaimed CV drafts are never written into the shared people or passport lists. They are added to a
 * copy of the state for the owning firm (`firmView`) and removed again before anything is saved
 * (`stripFirmView`), so no other screen can reach them.
 */
import type { DemoState, InstitutionalPermission, PersonaId, VisibilityLevel, Credential, WorkRecord, Person, Passport } from './types';
import type { AssignmentRecord, CandidateShare, EvaluationState, RubricRole, RubricVersion } from './evaluationTypes';
import type { AssignmentStage, BidderAssignment, BidderReport, BidderState, CvDraft, CvProfile, Engagement, EngagementStatus, Opportunity, RequestKind } from './bidderTypes';
import { getEvaluationState, findAssignment, getActiveRubric, hasInstitutionalPermissionRaw, createBidExercise, addExerciseNominee, replaceExerciseNominee, canAccessBidExercise, dependency, dependencyReadable, buyerEvidenceCount, conflictBlock, getAssignmentWorkspaceType } from './evaluation';
import { createTeamEvaluation, putTeamAssignment, addTeamMember, removeTeamMember, withdrawBidderNomination, passportAccess, canRead, getTeamMatrix, mandatoryText, type TeamMatrixRow } from './teamEvaluation';
import { previewTeamReport } from './teamReport';
import { getCandidateDashboard } from './candidateDashboard';
import { checkPassword } from './onboarding';
import { findOrganisationByName } from './personalWorkspace';
import { ensureOrganisation } from './passportCreation';
import { isListedPublicly, publicPerson } from './passportPublic';
import { isEmployer, isRecruitmentAgency, runsTalentTools } from './permissions';
import { isPartnerOperationalAccessBlocked } from './organisationIdentity';

type Id = Exclude<PersonaId, 'visitor'>;
export type BidderResult = { nextState: DemoState; error?: string; data?: unknown };
const fail = (state: DemoState, error: string): BidderResult => ({ nextState: state, error });
const ok = (nextState: DemoState, data?: unknown): BidderResult => ({ nextState, data });

export const getBidderState = (state: DemoState): BidderState =>
  state.bidder ?? { assignments: [], opportunities: [], drafts: [], engagements: [], preferences: [], reports: [] };
const put = (state: DemoState, patch: Partial<BidderState>): DemoState => ({ ...state, bidder: { ...getBidderState(state), ...patch } });

/** Membership of this firm or recruitment agency that is active now. Every command and screen starts here. */
export const isFirmMember = (state: DemoState, actor: PersonaId, orgId: string) =>
  runsTalentTools(state, orgId) &&
  !(isRecruitmentAgency(state, orgId) && isPartnerOperationalAccessBlocked(state, orgId)) &&
  (state.institutional?.memberships ?? []).some((m) => m.personId === actor && m.orgId === orgId && m.authorityStatus === 'active');

export const firmCan = (state: DemoState, actor: PersonaId, orgId: string, ...permissions: InstitutionalPermission[]) =>
  isFirmMember(state, actor, orgId) && permissions.some((p) => hasInstitutionalPermissionRaw(state, actor, orgId, p));

/** Reading the firm's assessments, notes and candidate responses. */
export const canSeeAssessments = (state: DemoState, actor: PersonaId, orgId: string) =>
  firmCan(state, actor, orgId, 'assessment.record', 'shortlist.manage', 'reports.view', 'assignments.manage');
export const canSeePool = (state: DemoState, actor: PersonaId, orgId: string) =>
  firmCan(state, actor, orgId, 'discovery.search', 'shortlist.manage', 'passports.intake');

// ---------- The firm's view of its own private candidates ----------

const CV_SHARE = 'cvshare-';
export const SEARCH_SCOPE = '__search__';

function draftPerson(d: CvDraft): Person {
  return {
    id: d.id, fullName: d.fullName, headlineEn: d.headline, headlineFr: d.headline,
    country: d.country || ('' as Person['country']), city: d.city, sectorEn: '', sectorFr: '', bioEn: '', bioFr: '',
    availability: 'not_currently_seeking', skills: d.skills, interests: [], personalisationEnabled: false,
    privateEmail: d.email, privatePhone: d.phone, roleSummaryEn: 'Private CV-derived draft', roleSummaryFr: 'Brouillon privé issu d’un CV',
  };
}

/** A record with no start date cannot be dated, so it is kept on the draft but not used in matching. */
export const usableRecords = (p: CvProfile) => p.records.filter((r) => r.startDate && r.roleTitle);

function draftRecords(state: DemoState, ownerId: Id, p: CvProfile & { country: CvProfile['country'] }, visibility: VisibilityLevel): WorkRecord[] {
  return usableRecords(p).map((r) => ({
    id: `wr-${ownerId}-${r.tempId}`,
    ownerId,
    visibility,
    activeVersionId: `wr-${ownerId}-${r.tempId}-v1`,
    sharedWithOrgIds: [],
    sourceOrigin: 'cv_import' as const,
    versions: [{
      versionId: `wr-${ownerId}-${r.tempId}-v1`, versionNumber: 1, engagementType: 'employment' as const,
      organisationName: r.organisationName, organisationId: r.organisationId, roleTitle: r.roleTitle,
      startDate: r.startDate, endDate: r.isOngoing ? undefined : r.endDate || r.startDate, isOngoing: r.isOngoing,
      location: r.location, country: (p.country || 'Burundi') as Person['country'], sector: '', description: r.description, skills: [],
      createdAt: state.currentReferenceDate,
    }],
  }));
}

const draftCredentials = (ownerId: Id, p: CvProfile, visibility: VisibilityLevel): Credential[] =>
  p.qualifications.map((q) => ({
    id: `cred-${ownerId}-${q.tempId}`, ownerId, title: q.title, issuerName: q.institutionName || '—',
    issuedDate: q.year ? `${q.year}-01-01` : '', authenticity: 'self_uploaded', validity: 'unknown', visibility,
  }));

const activeDraft = (d: CvDraft) => d.status === 'draft' || d.status === 'claim_sent';

/**
 * The state as this firm sees it: its unclaimed drafts appear as people whose records are shared only
 * with the firm's own assignments. A claimed holder who chose to keep sharing is added the same way.
 */
export function firmView(state: DemoState, orgId: string): DemoState {
  const b = getBidderState(state);
  // Already-added drafts are skipped, so viewing a view adds nothing twice.
  const drafts = b.drafts.filter((d) => d.orgId === orgId && activeDraft(d) && !(d.id in state.people));
  const sharing = b.drafts.filter((d) => d.orgId === orgId && d.status === 'claimed' && d.firmShare && !getEvaluationState(state).candidateShares.some((s) => s.id.startsWith(CV_SHARE) && s.personId === d.id));
  if (!drafts.length && !sharing.length) return state;
  const evaluation = getEvaluationState(state);
  // A procuring institution holds CV records only for submissions it received outside coVouched.
  const received = evaluation.assignments.filter((a) => a.buyerOrgId === orgId && getAssignmentWorkspaceType(state, a) === 'procurement').map((a) => a.id);
  const scopes = [SEARCH_SCOPE, ...b.assignments.filter((a) => a.orgId === orgId).map((a) => a.id), ...received];
  const passports: Passport[] = drafts.map((d) => ({ id: `pp-${d.id}`, ownerId: d.id, status: 'active', visibility: 'private', activatedAt: d.createdAt }));
  const records = drafts.flatMap((d) => draftRecords(state, d.id, d, 'private'));
  const credentials = drafts.flatMap((d) => draftCredentials(d.id, d, 'private'));
  const shares: CandidateShare[] = [...drafts, ...sharing].flatMap((d) =>
    scopes.map((assignmentId) => ({
      id: `${CV_SHARE}${assignmentId}-${d.id}`,
      assignmentId,
      personId: d.id,
      recordIds: (d.status === 'claimed' ? state.workRecords : records).filter((r) => r.ownerId === d.id && (d.status !== 'claimed' || d.sharedRefIds?.includes(r.id))).map((r) => r.id),
      credentialIds: (d.status === 'claimed' ? state.credentials : credentials).filter((c) => c.ownerId === d.id && (d.status !== 'claimed' || d.sharedRefIds?.includes(c.id))).map((c) => c.id),
      status: 'granted' as const,
      requestedAt: d.createdAt,
      respondedAt: d.createdAt,
      requestedByPersonId: d.createdByPersonId,
      purposeEn: 'Firm’s own private candidate draft',
      purposeFr: 'Brouillon privé du cabinet',
    }))
  );
  return {
    ...state,
    people: { ...state.people, ...Object.fromEntries(drafts.map((d) => [d.id, draftPerson(d)])) },
    passports: [...state.passports, ...passports],
    workRecords: [...state.workRecords, ...records],
    credentials: [...state.credentials, ...credentials],
    evaluation: { ...evaluation, candidateShares: [...evaluation.candidateShares, ...shares] },
  };
}

/** Removes what `firmView` added, keeping every change made through it. */
export function stripFirmView(view: DemoState): DemoState {
  const hidden = new Set(getBidderState(view).drafts.filter((d) => d.status !== 'claimed').map((d) => d.id));
  const evaluation: EvaluationState = getEvaluationState(view);
  const added = evaluation.candidateShares.some((s) => s.id.startsWith(CV_SHARE));
  if (!hidden.size && !added) return view;
  return {
    ...view,
    people: Object.fromEntries(Object.entries(view.people).filter(([id]) => !hidden.has(id as Id))) as DemoState['people'],
    passports: view.passports.filter((p) => !hidden.has(p.ownerId)),
    workRecords: view.workRecords.filter((r) => !hidden.has(r.ownerId)),
    credentials: view.credentials.filter((c) => !hidden.has(c.ownerId)),
    evaluation: { ...evaluation, candidateShares: evaluation.candidateShares.filter((s) => !s.id.startsWith(CV_SHARE)) },
  };
}

/** Runs an engine command on the firm's view and returns state that is safe to keep. */
function onView(state: DemoState, orgId: string, command: (view: DemoState) => BidderResult): BidderResult {
  const res = command(firmView(state, orgId));
  return res.error ? fail(state, res.error) : ok(stripFirmView(res.nextState), res.data);
}

// ---------- Assignments ----------

export const listBidderAssignments = (state: DemoState, actor: PersonaId, orgId: string) =>
  isFirmMember(state, actor, orgId) ? getBidderState(state).assignments.filter((a) => a.orgId === orgId) : [];

export function findBidderAssignment(state: DemoState, actor: PersonaId, id: string): BidderAssignment | undefined {
  const meta = getBidderState(state).assignments.find((a) => a.id === id);
  return meta && isFirmMember(state, actor, meta.orgId) ? meta : undefined;
}

export const isOpen = (a: BidderAssignment) => a.stage === 'preparing';

/** An assignment the actor may still change with one of these permissions. */
function editable(state: DemoState, actor: PersonaId, assignmentId: string, ...permissions: InstitutionalPermission[]) {
  const meta = findBidderAssignment(state, actor, assignmentId);
  if (!meta) return { error: 'assignment_not_found' as const };
  if (!firmCan(state, actor, meta.orgId, ...permissions)) return { error: 'institutional_permission_required' as const };
  if (meta.stage === 'completed' || meta.stage === 'archived') return { error: 'assignment_closed' as const };
  const conflicted = isEmployer(state, meta.orgId) ? conflictBlock(state, actor, meta.id) : null;
  if (conflicted) return { error: conflicted };
  return { meta };
}

export interface NewAssignment {
  orgId: string;
  title: string;
  clientName: string;
  clientOrgId?: string;
  deadline: string;
}

function addMeta(state: DemoState, actor: Id, id: string, input: NewAssignment, extra: Partial<BidderAssignment>): DemoState {
  const meta: BidderAssignment = {
    id, orgId: input.orgId, clientName: input.clientName.trim(), clientOrgId: input.clientOrgId, deadline: input.deadline,
    entry: 'independent', stage: 'preparing', createdAt: state.currentReferenceDate, createdByPersonId: actor, ...extra,
  };
  return put(state, { assignments: [...getBidderState(state).assignments, meta] });
}

/** A client name picked from, or added to, the organisation library. Choosing one grants nothing. */
function libraryEntry(state: DemoState, name: string, id?: string) {
  if (!name.trim()) return { state, orgId: undefined };
  const { organisations, orgId } = ensureOrganisation(state, name, id ?? findOrganisationByName(state.organisations, name)?.id, 'Burundi', '');
  return { state: { ...state, organisations }, orgId };
}

export function createIndependentAssignment(state: DemoState, actor: PersonaId, input: NewAssignment): BidderResult {
  if (actor === 'visitor' || !firmCan(state, actor, input.orgId, 'assignments.manage')) return fail(state, 'institutional_permission_required');
  if (!input.title.trim() || !input.clientName.trim()) return fail(state, 'assignment_fields_required');
  const created = createTeamEvaluation(state, actor, { orgId: input.orgId, workspaceType: isRecruitmentAgency(state, input.orgId) ? 'recruitment' : 'organisation', title: input.title.trim() });
  if (created.error) return fail(state, created.error);
  const id = (created.data as { assignmentId: string }).assignmentId;
  const client = libraryEntry(created.nextState, input.clientName, input.clientOrgId);
  return ok(addMeta(client.state, actor, id, { ...input, clientOrgId: client.orgId }, {}), { assignmentId: id });
}

/** Buyer assignments the firm may prepare a team against: open for submissions with approved requirements. */
export function openBuyerAssignments(state: DemoState, actor: PersonaId, orgId: string): AssignmentRecord[] {
  // Bidding against a buyer is a consulting firm's activity, not an agency's.
  if (isRecruitmentAgency(state, orgId) || isEmployer(state, orgId) || !firmCan(state, actor, orgId, 'bid.prepare', 'readiness.view')) return [];
  const taken = new Set(getBidderState(state).assignments.filter((a) => a.orgId === orgId).map((a) => a.linkedAssignmentId));
  return getEvaluationState(state).assignments.filter(
    (a) => a.workspaceType !== 'organisation' && a.buyerOrgId !== orgId && ['approved', 'receiving_submissions'].includes(a.status) &&
      getActiveRubric(a)?.status === 'approved' && !taken.has(a.id)
  );
}

/** The expert positions and requirements of an approved rubric. Firm and financial parts are not copied. */
function expertRubric(source: RubricVersion, assignmentId: string, at: string, by: Id): RubricVersion {
  const roles: RubricRole[] = source.roles.filter((r) => r.kind !== 'firm');
  return {
    ...source,
    id: `rubric-${assignmentId}-v1`,
    assignmentId,
    version: 1,
    status: 'approved',
    createdAt: at,
    createdBy: by,
    approvedAt: source.approvedAt ?? at,
    approvedBy: source.approvedBy,
    lockedAt: at,
    scoringMode: source.scoringMode ?? (roles.some((r) => r.weightPoints > 0) ? 'weighted' : 'compliance_only'),
    roles,
    criteria: source.criteria.filter((c) => roles.some((r) => r.id === c.roleId)),
    amendments: [],
  };
}

export function createLinkedAssignment(state: DemoState, actor: PersonaId, orgId: string, buyerAssignmentId: string): BidderResult {
  if (actor === 'visitor' || !firmCan(state, actor, orgId, 'assignments.manage') || !firmCan(state, actor, orgId, 'bid.prepare')) {
    return fail(state, 'institutional_permission_required');
  }
  const source = findAssignment(state, buyerAssignmentId);
  const rubric = source && getActiveRubric(source);
  if (!source || rubric?.status !== 'approved') return fail(state, 'approved_rubric_required');
  if (getBidderState(state).assignments.some((a) => a.orgId === orgId && a.linkedAssignmentId === source.id)) return fail(state, 'assignment_already_linked');

  // Carry on with the firm's existing exercise for this buyer assignment if there is one.
  let next = state;
  let exerciseId = getEvaluationState(state).bidExercises.find((e) => e.assignmentId === source.id && e.bidderOrgId === orgId && canAccessBidExercise(state, actor, e))?.id;
  if (!exerciseId) {
    const exercise = createBidExercise(next, actor, { assignmentId: source.id });
    if (exercise.error) return fail(state, exercise.error);
    next = exercise.nextState;
    exerciseId = (exercise.data as { exerciseId: string }).exerciseId;
  }
  const created = createTeamEvaluation(next, actor, { orgId, workspaceType: 'organisation', title: source.titleEn, externalReference: source.reference });
  if (created.error) return fail(state, created.error);
  const id = (created.data as { assignmentId: string }).assignmentId;
  const firm = findAssignment(created.nextState, id)!;
  const copy = expertRubric(rubric, id, state.currentReferenceDate, actor);
  next = putTeamAssignment(
    created.nextState,
    { ...firm, titleFr: source.titleFr, linkedBuyerAssignmentId: source.id, rubricVersions: [copy], activeRubricVersionId: copy.id, status: 'evaluation' },
    actor,
    'requirements_linked',
    `${source.reference} v${rubric.version}`
  );
  const buyerName = next.organisations.find((o) => o.id === source.buyerOrgId)?.name ?? '';
  const exercise = getEvaluationState(next).bidExercises.find((e) => e.id === exerciseId)!;
  const stage: AssignmentStage = exercise.status === 'submitted' ? 'submitted' : 'preparing';
  return ok(
    addMeta(next, actor, id, { orgId, title: source.titleEn, clientName: buyerName, clientOrgId: source.buyerOrgId, deadline: source.submissionsDeadline },
      { entry: 'linked', linkedAssignmentId: source.id, linkedRubricVersion: rubric.version, exerciseId, stage }),
    { assignmentId: id }
  );
}

/** Whether the buyer has approved a newer version of the requirements since they were copied. */
export function buyerRequirementsChanged(state: DemoState, meta: BidderAssignment): boolean {
  const source = meta.linkedAssignmentId ? findAssignment(state, meta.linkedAssignmentId) : undefined;
  return Boolean(source && getActiveRubric(source)?.version !== meta.linkedRubricVersion);
}

const STAGE_MOVES: Record<AssignmentStage, AssignmentStage[]> = {
  preparing: ['submitted', 'completed', 'archived'],
  submitted: ['completed', 'archived'],
  completed: ['archived'],
  archived: [],
};

export function setAssignmentStage(state: DemoState, actor: PersonaId, assignmentId: string, stage: AssignmentStage): BidderResult {
  const meta = findBidderAssignment(state, actor, assignmentId);
  if (!meta) return fail(state, 'assignment_not_found');
  if (!firmCan(state, actor, meta.orgId, 'assignments.manage')) return fail(state, 'institutional_permission_required');
  if (!STAGE_MOVES[meta.stage].includes(stage)) return fail(state, 'stage_not_allowed');
  // A linked assignment is submitted only through the buyer's authorised snapshot.
  if (stage === 'submitted' && meta.entry === 'linked') return fail(state, 'submit_through_buyer_snapshot');
  // Closing a vacancy is a decision about its applicants, so a declared conflict blocks it too.
  if (isEmployer(state, meta.orgId) && stage !== 'preparing') {
    const conflicted = conflictBlock(state, actor, meta.id);
    if (conflicted) return fail(state, conflicted);
  }
  return ok(put(state, {
    assignments: getBidderState(state).assignments.map((a) => (a.id === meta.id ? { ...a, stage, closedAt: stage === 'preparing' ? undefined : state.currentReferenceDate } : a)),
  }));
}

// ---------- Opportunities ----------

export const listOpportunities = (state: DemoState, actor: PersonaId, orgId: string) =>
  isFirmMember(state, actor, orgId) ? getBidderState(state).opportunities.filter((o) => o.orgId === orgId) : [];

export function addOpportunity(state: DemoState, actor: PersonaId, input: { orgId: string; title: string; clientName: string; deadline: string; note: string }): BidderResult {
  if (actor === 'visitor' || !firmCan(state, actor, input.orgId, 'assignments.manage')) return fail(state, 'institutional_permission_required');
  if (!input.title.trim() || !input.clientName.trim()) return fail(state, 'assignment_fields_required');
  const all = getBidderState(state).opportunities;
  const item: Opportunity = { ...input, title: input.title.trim(), clientName: input.clientName.trim(), id: `opp-${all.length + 1}`, status: 'open', createdByPersonId: actor };
  return ok(put(state, { opportunities: [...all, item] }));
}

export function progressOpportunity(state: DemoState, actor: PersonaId, id: string, action: 'progress' | 'dismiss'): BidderResult {
  const item = getBidderState(state).opportunities.find((o) => o.id === id);
  if (!item || !firmCan(state, actor, item.orgId, 'assignments.manage')) return fail(state, 'institutional_permission_required');
  if (item.status !== 'open') return fail(state, 'stage_not_allowed');
  let next = state;
  let assignmentId: string | undefined;
  if (action === 'progress') {
    const created = createIndependentAssignment(state, actor, { orgId: item.orgId, title: item.title, clientName: item.clientName, deadline: item.deadline });
    if (created.error) return created;
    next = created.nextState;
    assignmentId = (created.data as { assignmentId: string }).assignmentId;
  }
  const status = action === 'progress' ? 'progressed' : 'dismissed';
  return ok(put(next, { opportunities: getBidderState(next).opportunities.map((o) => (o.id === id ? { ...o, status, assignmentId } : o)) }), { assignmentId });
}

// ---------- Saved Work Passports ----------

export type CandidateSource = 'public' | 'shared' | 'cv';

export interface SavedRef {
  id: string;
  personId: Id;
  expertise: string;
  addedAt: string;
}

export const listSaved = (state: DemoState, actor: PersonaId, orgId: string): SavedRef[] =>
  canSeePool(state, actor, orgId)
    ? state.partnerShortlists.filter((s) => s.partnerOrgId === orgId).map((s) => ({ id: s.id, personId: s.ownerId, expertise: s.assignmentLabel, addedAt: s.addedAt }))
    : [];

/** How the firm may know this person now, or null when it may not read them at all. */
export function candidateSource(view: DemoState, orgId: string, personId: Id): CandidateSource | null {
  const b = getBidderState(view);
  const draft = b.drafts.find((d) => d.id === personId);
  if (draft && draft.orgId === orgId && activeDraft(draft)) return 'cv';
  if (draft && activeDraft(draft)) return null;
  if (isListedPublicly(view, personId)) return 'public';
  const mine = new Set(b.assignments.filter((a) => a.orgId === orgId).map((a) => a.id));
  const active = view.passports.some((p) => p.ownerId === personId && p.status === 'active');
  const shared = getEvaluationState(view).candidateShares.some(
    (s) => s.personId === personId && s.status === 'granted' && (mine.has(s.assignmentId) || (s.id.startsWith(CV_SHARE) && draft?.orgId === orgId))
  );
  return active && shared ? 'shared' : null;
}

/** A saved entry is a reference. What can be read through it is decided each time it is opened. */
export function saveWorkPassport(state: DemoState, actor: PersonaId, orgId: string, personId: Id, expertise = ''): BidderResult {
  if (actor === 'visitor' || !firmCan(state, actor, orgId, 'shortlist.manage')) return fail(state, 'institutional_permission_required');
  const view = firmView(state, orgId);
  if (!candidateSource(view, orgId, personId)) return fail(state, 'passport_not_available');
  if (state.partnerShortlists.some((s) => s.partnerOrgId === orgId && s.ownerId === personId)) return fail(state, 'already_saved');
  const passport = view.passports.find((p) => p.ownerId === personId)!;
  return ok({
    ...state,
    partnerShortlists: [
      { id: `saved-${orgId}-${personId}`, partnerOrgId: orgId, assignmentLabel: expertise.trim(), passportId: passport.id, ownerId: personId, addedByPersonId: actor, addedAt: state.currentReferenceDate },
      ...state.partnerShortlists,
    ],
  });
}

export function updateSaved(state: DemoState, actor: PersonaId, orgId: string, savedId: string, expertise: string | null): BidderResult {
  if (!firmCan(state, actor, orgId, 'shortlist.manage')) return fail(state, 'institutional_permission_required');
  return ok({
    ...state,
    partnerShortlists:
      expertise === null
        ? state.partnerShortlists.filter((s) => !(s.id === savedId && s.partnerOrgId === orgId))
        : state.partnerShortlists.map((s) => (s.id === savedId && s.partnerOrgId === orgId ? { ...s, assignmentLabel: expertise } : s)),
  });
}

// ---------- External CVs ----------

export const listDrafts = (state: DemoState, actor: PersonaId, orgId: string) =>
  canSeePool(state, actor, orgId) ? getBidderState(state).drafts.filter((d) => d.orgId === orgId) : [];

/**
 * A published passport that may be the same person. Only public listings are compared, so this can
 * never reveal that a private passport exists. A matching name alone never merges anything.
 */
export function possibleDuplicate(state: DemoState, profile: Pick<CvProfile, 'fullName'>): CvDraft['duplicate'] {
  const name = profile.fullName.trim().toLowerCase();
  for (const passport of state.passports) {
    if (!isListedPublicly(state, passport.ownerId)) continue;
    const person = state.people[passport.ownerId];
    if (!person) continue;
    if (name && person.fullName.toLowerCase() === name) return { passportId: passport.id };
  }
  return undefined;
}

export function saveCvDraft(
  state: DemoState,
  actor: PersonaId,
  orgId: string,
  input: { profile: CvProfile; sourceFile: string; notInterpreted: string[]; draftId?: string; keepSeparate?: boolean }
): BidderResult {
  if (actor === 'visitor' || !firmCan(state, actor, orgId, 'passports.intake')) return fail(state, 'institutional_permission_required');
  const profile = { ...input.profile, fullName: input.profile.fullName.trim(), email: input.profile.email.trim().toLowerCase() };
  if (!profile.fullName) return fail(state, 'name_required');
  const all = getBidderState(state).drafts;
  const existing = input.draftId ? all.find((d) => d.id === input.draftId && d.orgId === orgId) : undefined;
  if (input.draftId && (!existing || !activeDraft(existing))) return fail(state, 'draft_not_editable');
  if (!existing) {
    // An email address identifies a candidate. In an agency, namesakes with different addresses are different people,
    // and a name alone can be overruled by a person deciding they are different.
    const agency = isRecruitmentAgency(state, orgId);
    const held = all.filter((d) => d.orgId === orgId && activeDraft(d));
    const sameEmail = profile.email ? held.find((d) => d.email === profile.email) : undefined;
    const sameName = agency && input.keepSeparate
      ? undefined
      : held.find((d) => d.fullName.toLowerCase() === profile.fullName.toLowerCase() && !(agency && profile.email && d.email && d.email !== profile.email));
    const match = sameEmail ?? sameName;
    if (match) return { nextState: state, error: 'draft_already_exists', data: { matchDraftId: match.id, sameEmail: Boolean(sameEmail) } };
  }
  const found = possibleDuplicate(state, profile);
  const duplicate = found && (input.keepSeparate || existing?.duplicate?.resolution) ? { ...found, resolution: 'kept_separate' as const } : found;
  if (duplicate && !duplicate.resolution) return { nextState: state, error: 'possible_duplicate', data: { duplicate } };
  // Ids start high so they cannot meet the ids given to invited members.
  const sequence = Math.max(900, getBidderState(state).draftSequence ?? 0, ...all.map((d) => Number(d.id.slice(7)))) + 1;
  const draft: CvDraft = existing
    ? { ...existing, ...profile, duplicate }
    : {
        ...profile, id: `member-${sequence}`, orgId, sourceFile: input.sourceFile, notInterpreted: input.notInterpreted,
        createdAt: state.currentReferenceDate, createdByPersonId: actor, status: 'draft', duplicate,
      };
  return ok(put(state, { drafts: existing ? all.map((d) => (d.id === draft.id ? draft : d)) : [...all, draft], ...(existing ? {} : { draftSequence: sequence }) }), { draftId: draft.id });
}

/** Removes a draft's personal data and every reference the firm held to it. */
function eraseDraft(state: DemoState, actor: PersonaId, draft: CvDraft, keep: Partial<CvDraft>): DemoState {
  const b = getBidderState(state);
  const blank: CvProfile = { fullName: draft.fullName, email: '', phone: '', headline: '', country: '', city: '', languages: [], skills: [], records: [], qualifications: [] };
  let next = put(state, { drafts: b.drafts.map((d) => (d.id === draft.id ? { ...d, ...blank, notInterpreted: [], ...keep } : d)) });
  const evaluation = getEvaluationState(next);
  next = {
    ...next,
    partnerShortlists: next.partnerShortlists.filter((s) => !(s.ownerId === draft.id && s.partnerOrgId === draft.orgId)),
    evaluation: {
      ...evaluation,
      assignments: evaluation.assignments.map((a) =>
        a.buyerOrgId === draft.orgId
          ? {
              ...a,
              shortlist: (a.shortlist ?? []).map((e) => (e.personId === draft.id ? { ...e, status: 'withdrawn' as const, snapshot: { ...e.snapshot, items: [] }, snapshotHistory: [] } : e)),
              teamEvaluations: (a.teamEvaluations ?? []).map((run) =>
                run.snapshot.items.some((i) => i.ownerPersonId === draft.id) ? { ...run, snapshot: { ...run.snapshot, items: [] }, evidenceSeen: {}, results: [] } : run
              ),
            }
          : a
      ),
    },
  };
  for (const assignment of evaluation.assignments) {
    if (assignment.buyerOrgId !== draft.orgId) continue;
    for (const entry of assignment.shortlist ?? []) {
      if (entry.personId === draft.id && entry.status !== 'withdrawn') {
        next = withdrawBidderNomination(next, actor, assignment.id, entry);
      }
    }
  }
  // Kept reports fall back to names and outcomes; the CV's details are removed with the draft.
  return put(next, { reports: getBidderState(next).reports.map((r) => (r.people.some((x) => x.personId === draft.id) ? { ...r, detail: r.summary } : r)) });
}

export function deleteCvDraft(state: DemoState, actor: PersonaId, orgId: string, draftId: string): BidderResult {
  const draft = getBidderState(state).drafts.find((d) => d.id === draftId && d.orgId === orgId);
  if (!draft || !firmCan(state, actor, orgId, 'passports.intake')) return fail(state, 'institutional_permission_required');
  if (!activeDraft(draft)) return fail(state, 'draft_not_editable');
  // Erasing an applicant changes that vacancy, so a member conflicted on it may not do it.
  if (isEmployer(state, orgId) && getEvaluationState(state).assignments.some((a) => a.shortlist?.some((e) => e.personId === draftId) && conflictBlock(state, actor, a.id))) {
    return fail(state, 'reviewer_conflict');
  }
  const next = eraseDraft(state, actor, draft, {});
  return ok(forgetImported(put(next, { drafts: getBidderState(next).drafts.filter((d) => d.id !== draftId) }), draft));
}

export function sendClaimInvitation(state: DemoState, actor: PersonaId, orgId: string, draftId: string): BidderResult {
  const draft = getBidderState(state).drafts.find((d) => d.id === draftId && d.orgId === orgId);
  if (!draft || !firmCan(state, actor, orgId, 'passports.intake')) return fail(state, 'institutional_permission_required');
  if (!activeDraft(draft)) return fail(state, 'draft_not_editable');
  if (!/^\S+@\S+\.\S+$/.test(draft.email)) return fail(state, 'email_required');
  const code = Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[byte % 32]).join('');
  const claimReference = draft.claimReference ?? `CLM-${state.currentReferenceDate.slice(0, 4)}-${code}`;
  return ok(
    put(state, { drafts: getBidderState(state).drafts.map((d) => (d.id === draft.id ? { ...d, status: 'claim_sent', claimReference, claimSentAt: state.currentReferenceDate } : d)) }),
    { reference: claimReference }
  );
}

/** What the invited person is shown: the draft's own fields, and which firm prepared it. Nothing the firm thinks of them. */
export function readClaim(state: DemoState, reference: string, email: string): { error: string } | { firmName: string; profile: CvProfile } {
  const draft = getBidderState(state).drafts.find((d) => d.claimReference === reference.trim().toUpperCase());
  // The same answer for an unknown reference and a wrong address, so neither can be probed.
  if (!draft || draft.status !== 'claim_sent' || draft.email !== email.trim().toLowerCase()) return { error: 'claim_not_found' };
  const { fullName, email: mail, phone, headline, country, city, languages, skills, records, qualifications } = draft;
  return {
    firmName: state.organisations.find((o) => o.id === draft.orgId)?.name ?? '',
    profile: { fullName, email: mail, phone, headline, country, city, languages, skills, records, qualifications },
  };
}

export function respondToClaim(
  state: DemoState,
  reference: string,
  input: { email: string; password: string; accept: boolean; profile?: CvProfile; visibility?: VisibilityLevel | 'firm' }
): BidderResult & { personId?: Id } {
  const read = readClaim(state, reference, input.email);
  if ('error' in read) return fail(state, read.error);
  const draft = getBidderState(state).drafts.find((d) => d.claimReference === reference.trim().toUpperCase())!;
  if (!input.accept) return ok(forgetImported(eraseDraft(state, draft.id, draft, { status: 'declined', fullName: '', sourceFile: '', claimReference: undefined }), draft));
  if (!checkPassword(input.password).ok) return fail(state, 'invite_password_weak');
  const profile = input.profile ?? read.profile;
  if (!profile.fullName.trim()) return fail(state, 'name_required');
  if (Object.values(state.people).some((p) => p.privateEmail.toLowerCase() === draft.email) || state.registrant?.email.toLowerCase() === draft.email) {
    return fail(state, 'invite_email_in_use');
  }
  const choice = input.visibility ?? 'private';
  const visibility: VisibilityLevel = choice === 'public' ? 'public' : 'private';
  const person: Person = { ...draftPerson({ ...draft, ...profile }), email: undefined, roleSummaryEn: '', roleSummaryFr: '', privateEmail: draft.email, claimedLanguages: profile.languages.map((x) => x.trim()).filter(Boolean) } as Person;
  let next: DemoState = {
    ...state,
    activePersona: draft.id,
    people: { ...state.people, [draft.id]: person },
    passports: [...state.passports, { id: `pp-${draft.id}`, ownerId: draft.id, status: 'active', visibility, activatedAt: state.currentReferenceDate }],
    // Claiming confirms ownership only: every record stays self-declared, with no attestation.
    workRecords: [...state.workRecords, ...draftRecords(state, draft.id, profile, visibility)],
    credentials: [...state.credentials, ...draftCredentials(draft.id, profile, visibility)],
  };
  const sharedRefIds = choice === 'firm' ? [...next.workRecords, ...next.credentials].filter((x) => x.ownerId === draft.id).map((x) => x.id) : [];
  next = put(next, {
    // A pre-claim simulation cannot become the account holder's response.
    engagements: getBidderState(next).engagements.map((engagement) =>
      engagement.personId === draft.id && ['awaiting', 'interested', 'confirmed'].includes(engagement.status)
        ? {
            ...engagement,
            status: 'not_contacted',
            enquiryId: undefined,
            participationEnquiryId: undefined,
            history: [...engagement.history, {
              at: state.currentReferenceDate,
              byPersonId: draft.id,
              status: 'not_contacted',
              note: 'Claimed a Work Passport. A new participation request is required.',
            }],
          }
        : engagement
    ),
    drafts: getBidderState(next).drafts.map((d) =>
      d.id === draft.id ? { ...d, fullName: profile.fullName.trim(), email: '', phone: '', headline: '', country: '', city: '', languages: [], skills: [], records: [], qualifications: [], notInterpreted: [], status: 'claimed', claimedAt: state.currentReferenceDate, firmShare: choice === 'firm', sharedRefIds, claimVisibility: choice } : d
    ),
  });
  return { ...ok(askRepresentation(next, draft, draft.id)), personId: draft.id };
}

/** Import history keeps the row, not the person, once a draft is deleted or declined. Rows are matched by id or email, never by name. */
function forgetImported(state: DemoState, draft: CvDraft): DemoState {
  if (!state.agency) return state;
  const email = draft.email.trim().toLowerCase();
  const forget = (i: ImportItem): ImportItem => {
    if (i.draftId === draft.id || (email && i.pending?.profile.email.trim().toLowerCase() === email)) {
      return { ...i, name: '', sourceFile: '', pending: undefined, matchDraftId: undefined, status: i.status === 'possible_duplicate' ? 'skipped' : i.status };
    }
    return i.matchDraftId === draft.id ? { ...i, matchDraftId: undefined } : i;
  };
  return { ...state, agency: { ...state.agency, batches: state.agency.batches.map((b) => (b.orgId === draft.orgId ? { ...b, items: b.items.map(forget) } : b)) } };
}

/** An agency that prepared a draft asks, once it is claimed. The owner answers this separately. */
function askRepresentation(state: DemoState, draft: CvDraft, personId: Id): DemoState {
  const agency = state.agency;
  if (!agency || !isRecruitmentAgency(state, draft.orgId) || agency.representations.some((r) => r.orgId === draft.orgId && r.personId === personId && (r.status === 'pending' || r.status === 'active'))) return state;
  return {
    ...state,
    agency: {
      ...agency,
      representations: [...agency.representations, { id: `rep-claim-${draft.id}`, orgId: draft.orgId, personId, status: 'pending', message: state.language === 'fr' ? 'Pouvons-nous vous représenter ? C’est distinct de la revendication de votre Passeport.' : 'May we represent you? This is separate from claiming your Work Passport.', requestedAt: state.currentReferenceDate, requestedByPersonId: draft.createdByPersonId }],
    },
  };
}

/** Claiming an agency draft into an account the person already has. Entries arrive private and self-declared. */
export function claimWithAccount(state: DemoState, actor: PersonaId, reference: string): BidderResult {
  const draft = getBidderState(state).drafts.find((d) => d.claimReference === reference.trim().toUpperCase());
  const mine = actor === 'visitor' ? undefined : state.people[actor];
  // One answer for an unknown reference and for someone else's invitation.
  if (actor === 'visitor' || !mine || !draft || draft.status !== 'claim_sent' || !isRecruitmentAgency(state, draft.orgId) || mine.privateEmail.toLowerCase() !== draft.email) return fail(state, 'claim_not_found');
  const erased = eraseDraft(state, actor, draft, { status: 'claimed', claimedAt: state.currentReferenceDate, claimVisibility: 'private' });
  // The account may already hold entries numbered like the draft's, so ids carry the draft too.
  const keyed: CvDraft = {
    ...draft,
    records: draft.records.map((r) => ({ ...r, tempId: `${draft.id}-${r.tempId}` })),
    qualifications: draft.qualifications.map((q) => ({ ...q, tempId: `${draft.id}-${q.tempId}` })),
  };
  return ok(askRepresentation({
    ...erased,
    workRecords: [...erased.workRecords, ...draftRecords(erased, actor, keyed, 'private')],
    credentials: [...erased.credentials, ...draftCredentials(actor, keyed, 'private')],
  }, draft, actor));
}

/** Firms this person let keep using their reviewed records. Only the holder sees or ends it. */
export const firmSharesOf = (state: DemoState, holder: PersonaId) =>
  getBidderState(state).drafts.filter((d) => d.id === holder && d.status === 'claimed' && d.firmShare);

export function revokeFirmShare(state: DemoState, actor: PersonaId, draftId: string): BidderResult {
  if (!firmSharesOf(state, actor).some((d) => d.id === draftId)) return fail(state, 'share_not_authorized');
  return ok(put(state, { drafts: getBidderState(state).drafts.map((d) => (d.id === draftId ? { ...d, firmShare: false, sharedRefIds: [] } : d)) }));
}

// ---------- Shortlist and proposed team ----------

export function shortlistCandidate(state: DemoState, actor: PersonaId, assignmentId: string, roleId: string, personId: Id): BidderResult {
  const { meta, error } = editable(state, actor, assignmentId, 'shortlist.manage');
  if (!meta) return fail(state, error!);
  return onView(state, meta.orgId, (view) => {
    if (!candidateSource(view, meta.orgId, personId)) return fail(view, 'passport_not_available');
    return addTeamMember(view, actor, assignmentId, roleId, personId);
  });
}

export function removeCandidate(state: DemoState, actor: PersonaId, assignmentId: string, memberKey: string): BidderResult {
  const { meta, error } = editable(state, actor, assignmentId, 'shortlist.manage');
  if (!meta) return fail(state, error!);
  return onView(state, meta.orgId, (view) => removeTeamMember(view, actor, assignmentId, memberKey));
}

export type Eligibility = 'eligible' | 'provisional' | 'ineligible' | 'not_evaluated';

export interface RankedCandidate {
  personId: Id;
  memberKey: string;
  name: string;
  eligibility: Eligibility;
  score: number | null;
  met: number;
  total: number;
  reviewed: boolean;
  /** Mandatory requirements not met, and those still awaiting evidence or confirmation. */
  gaps: string[];
  missing: string[];
  unverified: string[];
}

/** Mandatory eligibility is judged on its own; a weighted score never overrides it. */
export function eligibilityOf(row: TeamMatrixRow): RankedCandidate {
  const mandatory = row.cells.filter((c) => c.criterion.mandatory);
  const titles = (...statuses: string[]) => mandatory.filter((c) => statuses.includes(c.status)).map((c) => c.criterion.titleEn);
  const gaps = titles('not_met', 'partly_met');
  const missing = titles('not_evidenced');
  const unverified = titles('pending_verification');
  const current = Boolean(row.evaluation) && !row.stale && !row.changes.length;
  return {
    personId: row.member.personId!,
    memberKey: row.member.key,
    name: row.member.name,
    eligibility: !current ? 'not_evaluated' : gaps.length ? 'ineligible' : missing.length || unverified.length || mandatory.some((c) => c.status === 'not_evaluated') ? 'provisional' : 'eligible',
    score: row.score,
    met: mandatory.filter((c) => c.status === 'met' || c.status === 'not_applicable').length,
    total: mandatory.length,
    reviewed: mandatory.length ? row.mandatory.reviewed : row.cells.length > 0 && row.cells.every((cell) => cell.decided),
    gaps,
    missing,
    unverified,
  };
}

const ELIGIBILITY_ORDER: Eligibility[] = ['eligible', 'provisional', 'not_evaluated', 'ineligible'];

export interface RolePlan {
  role: RubricRole;
  candidates: RankedCandidate[];
  /** Up to three candidates who are not ruled out, in preference order. */
  preferred: RankedCandidate[];
  adjusted?: { reason: string; byPersonId: Id; at: string };
  engagements: Engagement[];
  confirmed?: RankedCandidate;
  stage: 'vacant' | 'identified' | 'evaluated' | 'eligible' | 'confirmed' | 'ready';
  /** Who to approach next: the highest preference not already declined, unavailable or being asked. */
  next?: RankedCandidate;
  actions: ('discover' | 'evaluate' | 'approach' | 'await' | 'confirm' | 'resolve_gaps' | 'ineligible_confirmed')[];
}

const participationEnquiryId = (engagement: Engagement) =>
  engagement.participationEnquiryId ??
  (engagement.kinds.includes('participation') ? engagement.enquiryId : undefined);

/** Whether the person was ever asked to take part, as opposed to only for evidence or clarification. */
export const askedToParticipate = (e: Engagement) =>
  Boolean(participationEnquiryId(e)) || e.history.some((h) => h.kinds?.includes('participation'));

/** Only a participation request can establish interest in the proposed role. */
export function engagementStatus(state: DemoState, e: Engagement): EngagementStatus {
  if (!['awaiting', 'interested', 'confirmed'].includes(e.status) || !hasAccount(state, e.personId)) return e.status;
  const enquiryId = participationEnquiryId(e);
  const answer = state.enquiries.find((item) => item.id === enquiryId && item.toPersonId === e.personId)?.status;
  if (answer === 'accepted') return e.status === 'confirmed' ? 'confirmed' : 'interested';
  if (answer === 'declined') return 'declined';
  return enquiryId || e.status === 'awaiting' ? 'awaiting' : 'not_contacted';
}

export function teamPlan(state: DemoState, actor: PersonaId, assignmentId: string): RolePlan[] {
  const meta = findBidderAssignment(state, actor, assignmentId);
  if (!meta || !canSeeAssessments(state, actor, meta.orgId)) return [];
  const view = firmView(state, meta.orgId);
  const matrix = getTeamMatrix(view, actor, assignmentId);
  if (!matrix.authorized) return [];
  const b = getBidderState(state);
  return matrix.roles.map(({ role, rows }) => {
    const candidates = rows
      .filter((r) => r.member.personId)
      .map(eligibilityOf)
      .sort((a, c) =>
        ELIGIBILITY_ORDER.indexOf(a.eligibility) - ELIGIBILITY_ORDER.indexOf(c.eligibility) ||
        (c.score ?? -1) - (a.score ?? -1) || c.met - a.met || a.name.localeCompare(c.name));
    const suitable = candidates.filter((c) => c.eligibility === 'eligible' || c.eligibility === 'provisional');
    const preference = b.preferences.filter((p) => p.assignmentId === assignmentId && p.roleId === role.id).at(-1);
    const place = (c: RankedCandidate) => {
      const i = preference?.order.indexOf(c.personId) ?? -1;
      return i < 0 ? Number.MAX_SAFE_INTEGER : i;
    };
    const preferred = [...suitable].sort((a, c) => place(a) - place(c)).slice(0, 3);
    const engagements = b.engagements
      .filter((e) => e.assignmentId === assignmentId && e.roleId === role.id)
      .map((e) => ({ ...e, status: engagementStatus(state, e) }));
    const statusOf = (id: Id) => engagements.find((e) => e.personId === id)?.status ?? 'not_contacted';
    const confirmed = candidates.find((c) => statusOf(c.personId) === 'confirmed');
    const next = confirmed ? undefined : preferred.find((c) => statusOf(c.personId) === 'not_contacted');
    const stage: RolePlan['stage'] = !candidates.length
      ? 'vacant'
      : confirmed
        ? confirmed.eligibility === 'eligible' && confirmed.reviewed ? 'ready' : 'confirmed'
        : suitable.some((c) => c.eligibility === 'eligible')
          ? 'eligible'
          : candidates.some((c) => c.eligibility !== 'not_evaluated') ? 'evaluated' : 'identified';
    const actions: RolePlan['actions'] = [];
    if (!candidates.length || (candidates.every((c) => c.eligibility === 'ineligible'))) actions.push('discover');
    if (candidates.some((c) => c.eligibility === 'not_evaluated')) actions.push('evaluate');
    if (confirmed) {
      if (confirmed.eligibility === 'ineligible' || confirmed.eligibility === 'not_evaluated') actions.push('ineligible_confirmed');
      else if (confirmed.eligibility === 'provisional' || !confirmed.reviewed) actions.push('resolve_gaps');
    } else if (engagements.some((e) => e.status === 'interested')) actions.push('confirm');
    else if (engagements.some((e) => e.status === 'awaiting')) actions.push('await');
    else if (next) actions.push('approach');
    return {
      role, candidates, preferred, engagements, confirmed, stage, next, actions,
      adjusted: preference ? { reason: preference.reason, byPersonId: preference.byPersonId, at: preference.at } : undefined,
    };
  });
}

export function teamCounts(plan: RolePlan[]) {
  return {
    roles: plan.length,
    ready: plan.filter((r) => r.stage === 'ready').length,
    confirmed: plan.filter((r) => r.confirmed).length,
    vacant: plan.filter((r) => r.stage === 'vacant').length,
    awaiting: plan.flatMap((r) => r.engagements).filter((e) => e.status === 'awaiting').length,
    withGaps: plan.filter((r) => r.stage !== 'ready' && r.stage !== 'vacant').length,
  };
}

export function setPreferenceOrder(state: DemoState, actor: PersonaId, assignmentId: string, roleId: string, order: Id[], reason: string): BidderResult {
  const { meta, error } = editable(state, actor, assignmentId, 'shortlist.manage');
  if (!meta) return fail(state, error!);
  if (!reason.trim()) return fail(state, 'preference_reason_required');
  const role = teamPlan(state, actor, assignmentId).find((r) => r.role.id === roleId);
  const allowed = new Set(role?.candidates.filter((c) => c.eligibility === 'eligible' || c.eligibility === 'provisional').map((c) => c.personId));
  if (!order.length || order.some((id) => !allowed.has(id))) return fail(state, 'preference_requires_suitable');
  const all = getBidderState(state).preferences;
  const next = put(state, { preferences: [...all, { assignmentId, roleId, order, reason: reason.trim(), byPersonId: actor as Id, at: state.currentReferenceDate }] });
  const record = findAssignment(next, assignmentId)!;
  return ok(putTeamAssignment(next, record, actor, 'preference_adjusted', `${role!.role.titleEn}: ${reason.trim()}`));
}

// ---------- Approaches to candidates ----------

/** Real accounts receive a request under Requests; an unclaimed draft has no account to receive it. */
export const hasAccount = (state: DemoState, personId: Id) => Boolean(state.people[personId]) && state.passports.some((p) => p.ownerId === personId && p.status === 'active');

export function sendCandidateRequest(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  roleId: string,
  personId: Id,
  input: { kinds: RequestKind[]; message: string }
): BidderResult {
  const { meta, error } = editable(state, actor, assignmentId, 'clarification.request');
  if (!meta) return fail(state, error!);
  if (actor === 'visitor') return fail(state, 'institutional_permission_required');
  if (!input.kinds.length || !input.message.trim()) return fail(state, 'request_fields_required');
  const record = findAssignment(state, assignmentId)!;
  if (!(record.shortlist ?? []).some((e) => e.roleId === roleId && e.personId === personId && e.status !== 'withdrawn')) return fail(state, 'shortlist_first');
  const b = getBidderState(state);
  const existing = b.engagements.find((e) => e.assignmentId === assignmentId && e.roleId === roleId && e.personId === personId);
  const current = existing && engagementStatus(state, existing);
  if (current === 'declined' || current === 'unavailable') return fail(state, 'candidate_has_declined');
  let next = state;
  let enquiryId: string | undefined;
  if (hasAccount(state, personId)) {
    const role = getActiveRubric(record)?.roles.find((r) => r.id === roleId);
    const org = state.organisations.find((o) => o.id === meta.orgId)!;
    enquiryId = `enq-${meta.orgId}-${state.enquiries.length + 1}`;
    next = {
      ...state,
      enquiries: [
        {
          id: enquiryId, fromPersonId: actor, fromName: state.people[actor]!.fullName, partnerOrgId: org.id, partnerOrgName: org.name,
          toPersonId: personId, toName: state.people[personId].fullName,
          purpose: `${input.kinds.join(', ')} — ${record.titleEn} (${role?.titleEn ?? roleId})`,
          message: input.message.trim(), status: 'pending', createdAt: state.currentReferenceDate,
        },
        ...state.enquiries,
      ],
    };
  }
  const participationId = input.kinds.includes('participation')
    ? enquiryId
    : existing && participationEnquiryId(existing);
  const entry = { at: state.currentReferenceDate, byPersonId: actor, status: 'awaiting' as const, note: input.message.trim(), kinds: input.kinds, enquiryId };
  const engagement: Engagement = existing
    ? {
        ...existing,
        // A confirmed member stays confirmed when asked for more evidence.
        status: !input.kinds.includes('participation') && (current === 'confirmed' || current === 'interested') ? current : 'awaiting',
        kinds: input.kinds, message: input.message.trim(), enquiryId, participationEnquiryId: participationId, history: [...existing.history, entry],
      }
    : {
        id: `eng-${b.engagements.length + 1}`, orgId: meta.orgId, assignmentId, roleId, personId, status: 'awaiting',
        kinds: input.kinds, message: input.message.trim(), enquiryId, participationEnquiryId: participationId, history: [entry],
      };
  return ok(put(next, { engagements: existing ? b.engagements.map((e) => (e.id === existing.id ? engagement : e)) : [...b.engagements, engagement] }));
}

/**
 * Records a reply (here a simulation of one received outside coVouched) or confirms participation.
 * Confirmation needs interest first, and only one person can be confirmed for a position.
 */
export function recordResponse(state: DemoState, actor: PersonaId, engagementId: string, status: EngagementStatus, note: string): BidderResult {
  const b = getBidderState(state);
  const target = b.engagements.find((e) => e.id === engagementId);
  if (!target) return fail(state, 'request_not_found');
  const { meta, error } = editable(state, actor, target.assignmentId, status === 'confirmed' ? 'shortlist.manage' : 'clarification.request');
  if (!meta) return fail(state, error!);
  const current = engagementStatus(state, target);
  if (current === 'declined' || current === 'unavailable') return fail(state, 'candidate_has_declined');
  if (status === 'interested') {
    if (hasAccount(state, target.personId)) return fail(state, 'candidate_must_answer');
    if (!target.history.some((event) => event.kinds?.includes('participation'))) return fail(state, 'interest_required_before_confirmation');
  }
  if (status === 'confirmed') {
    // A request sent before the person had an account is not their answer: ask again.
    if (hasAccount(state, target.personId) && !participationEnquiryId(target)) return fail(state, 'candidate_must_answer');
    if (current !== 'interested') return fail(state, 'interest_required_before_confirmation');
    const role = teamPlan(state, actor, target.assignmentId).find((r) => r.role.id === target.roleId);
    if (role?.confirmed) return fail(state, 'role_already_confirmed');
    const candidate = role?.candidates.find((c) => c.personId === target.personId);
    if (!candidate || (candidate.eligibility !== 'eligible' && candidate.eligibility !== 'provisional')) return fail(state, 'candidate_not_eligible');
  }
  if (status === 'not_contacted' || status === 'awaiting') return fail(state, 'stage_not_allowed');
  return ok(put(state, {
    engagements: b.engagements.map((e) =>
      e.id === engagementId
        ? { ...e, status, history: [...e.history, { at: state.currentReferenceDate, byPersonId: actor as Id, status, note: note.trim() }] }
        : e
    ),
  }));
}

/** Enquiries that are not part of an approach to a candidate, including requests an approach has since replaced. */
export function listGeneralEnquiries(state: DemoState, actor: PersonaId, orgId: string) {
  if (!canSeeAssessments(state, actor, orgId)) return [];
  const taken = new Set(getBidderState(state).engagements.flatMap((e) => [e.enquiryId, e.participationEnquiryId, ...e.history.map((h) => h.enquiryId)]));
  return state.enquiries.filter((e) => e.partnerOrgId === orgId && !taken.has(e.id));
}

export const listEngagements = (state: DemoState, actor: PersonaId, orgId: string) =>
  canSeeAssessments(state, actor, orgId)
    ? getBidderState(state).engagements.filter((e) => e.orgId === orgId).map((e) => ({ ...e, status: engagementStatus(state, e) }))
    : [];

// ---------- Linked submission ----------

/** A confirmed member who is still shortlisted and not ruled out. Nobody else may be submitted. */
const submittable = (r: RolePlan) => (r.confirmed && (r.confirmed.eligibility === 'eligible' || r.confirmed.eligibility === 'provisional') ? r.confirmed : undefined);

type Nominated = { roleId: string; personId?: PersonaId; displayName: string; hasWorkPassport: boolean };

/**
 * How a confirmed member is named to the buyer: with their Work Passport only when the buyer would
 * actually receive evidence from it. A share with the firm alone never counts.
 */
const nomineeFor = (state: DemoState, meta: BidderAssignment, roleId: string, member: RankedCandidate) =>
  meta.linkedAssignmentId && buyerEvidenceCount(state, meta.linkedAssignmentId, roleId, member.personId) > 0
    ? { displayName: member.name, personId: member.personId, hasWorkPassport: true }
    : { displayName: member.name, personId: undefined, hasWorkPassport: false, alternativeEvidenceNote: 'No Work Passport evidence authorised for this buyer.' };

const isMemberOf = (nominee: Nominated, expected: ReturnType<typeof nomineeFor>) =>
  nominee.displayName === expected.displayName && nominee.personId === expected.personId && nominee.hasWorkPassport === expected.hasWorkPassport;

/**
 * Why an exercise belonging to one of the firm's assignments may not be submitted. Checked by the
 * submission command itself, so a nominee left behind by a later change cannot reach the buyer.
 */
export function submissionBlock(state: DemoState, actor: PersonaId, exerciseId: string): string | null {
  const meta = getBidderState(state).assignments.find((a) => a.exerciseId === exerciseId);
  if (!meta) return null;
  if (meta.stage === 'completed' || meta.stage === 'archived') return 'assignment_closed';
  const plan = teamPlan(state, actor, meta.id);
  if (!plan.length) return 'institutional_permission_required';
  const exercise = getEvaluationState(state).bidExercises.find((e) => e.id === exerciseId)!;
  const unconfirmed = exercise.nominees.some((n) => {
    if (n.status === 'replaced') return false;
    const role = plan.find((r) => r.role.id === n.roleId);
    const member = role && submittable(role);
    return !member || !isMemberOf(n, nomineeFor(state, meta, n.roleId, member));
  });
  return unconfirmed ? 'nominees_not_confirmed' : null;
}

export type NomineeStanding = 'confirmed' | 'earlier' | 'replaced' | 'submitted';

/**
 * How each nominee on a linked assignment's bid record stands against team preparation. Returns
 * undefined when the reader may not see assessments, because then nothing may be claimed either way.
 * A submitted record is history: later changes in the team do not relabel it.
 */
export function nomineeStandings(state: DemoState, actor: PersonaId, assignmentId: string): Record<string, NomineeStanding> | undefined {
  const meta = getBidderState(state).assignments.find((a) => a.id === assignmentId);
  const exercise = meta && getEvaluationState(state).bidExercises.find((e) => e.id === meta.exerciseId);
  if (!meta || !exercise || !canSeeAssessments(state, actor, meta.orgId)) return undefined;
  const plan = teamPlan(state, actor, meta.id);
  if (!plan.length) return undefined;
  return Object.fromEntries(exercise.nominees.map((n): [string, NomineeStanding] => {
    if (n.status === 'replaced') return [n.id, 'replaced'];
    if (exercise.status === 'submitted') return [n.id, 'submitted'];
    const role = plan.find((r) => r.role.id === n.roleId);
    const member = role && submittable(role);
    return [n.id, member && isMemberOf(n, nomineeFor(state, meta, n.roleId, member)) ? 'confirmed' : 'earlier'];
  }));
}

/**
 * Puts the confirmed team into the firm's submission exercise. Nothing is sent: the existing
 * authorised-snapshot step does that. Rankings, alternatives, notes and unshared drafts stay behind.
 */
export function prepareSubmission(state: DemoState, actor: PersonaId, assignmentId: string): BidderResult {
  const { meta, error } = editable(state, actor, assignmentId, 'bid.prepare');
  if (!meta) return fail(state, error!);
  if (!meta.exerciseId) return fail(state, 'submission_not_linked');
  const plan = teamPlan(state, actor, assignmentId);
  if (!plan.length) return fail(state, 'institutional_permission_required');
  const confirmed = plan.flatMap((r) => { const c = submittable(r); return c ? [{ role: r.role, expected: nomineeFor(state, meta, r.role.id, c) }] : []; });
  const current = getEvaluationState(state).bidExercises.find((e) => e.id === meta.exerciseId)!;
  if (current.status === 'submitted') return fail(state, 'bid_already_submitted');
  // Anyone no longer in the confirmed team comes out of the draft first.
  const stale = new Set(current.nominees.filter((n) => n.status !== 'replaced' && !confirmed.some((c) => c.role.id === n.roleId && isMemberOf(n, c.expected))).map((n) => n.id));
  if (!confirmed.length && !stale.size) return fail(state, 'nominees_required');
  const evaluation = getEvaluationState(state);
  let next: DemoState = stale.size
    ? { ...state, evaluation: { ...evaluation, bidExercises: evaluation.bidExercises.map((e) => (e.id === current.id ? { ...e, nominees: e.nominees.map((n) => (stale.has(n.id) ? { ...n, status: 'replaced' as const } : n)) } : e)) } }
    : state;
  let added = 0;
  // Of those added, the ones replacing an old entry for the same person: updated, not swapped.
  let updated = 0;
  for (const { role, expected } of confirmed) {
    const exercise = getEvaluationState(next).bidExercises.find((e) => e.id === meta.exerciseId)!;
    const held = exercise.nominees.find((n) => n.roleId === role.id && n.status !== 'replaced');
    if (held && isMemberOf(held, expected)) continue;
    const res = held
      ? replaceExerciseNominee(next, actor, meta.exerciseId, held.id, expected)
      : addExerciseNominee(next, actor, meta.exerciseId, { roleId: role.id, ...expected });
    if (res.error) return fail(state, res.error);
    next = res.nextState;
    added++;
    if (current.nominees.some((n) => stale.has(n.id) && n.roleId === role.id && n.displayName === expected.displayName)) updated++;
  }
  return ok(next, { added: added - updated, removed: stale.size - updated, updated });
}

/** Marks a linked assignment submitted once its authorised snapshot exists. */
export function syncSubmittedStage(state: DemoState): DemoState {
  const submitted = new Set(getEvaluationState(state).bidExercises.filter((e) => e.status === 'submitted').map((e) => e.id));
  const all = getBidderState(state).assignments;
  if (!all.some((a) => a.stage === 'preparing' && a.exerciseId && submitted.has(a.exerciseId))) return state;
  return put(state, { assignments: all.map((a) => (a.stage === 'preparing' && a.exerciseId && submitted.has(a.exerciseId) ? { ...a, stage: 'submitted', closedAt: state.currentReferenceDate } : a)) });
}

// ---------- Reports ----------

const STAGE_TEXT: Record<RolePlan['stage'], string> = {
  vacant: 'Vacant', identified: 'Candidates identified, not evaluated', evaluated: 'Evaluated, no fully eligible candidate',
  eligible: 'Eligible candidate, not confirmed', confirmed: 'Confirmed, requirements outstanding', ready: 'Ready',
};
const ELIGIBILITY_TEXT: Record<Eligibility, string> = { eligible: 'eligible', provisional: 'provisional', ineligible: 'mandatory requirement not met', not_evaluated: 'not evaluated' };

const readingFor = (state: DemoState, actor: PersonaId, orgId: string): DemoState => ({
  ...state,
  institutional: {
    ...state.institutional!,
    memberships: state.institutional!.memberships.map((m) => (m.personId === actor && m.orgId === orgId ? { ...m, permissions: [...m.permissions, 'reports.view' as const] } : m)),
  },
});

export function createBidderReport(state: DemoState, actor: PersonaId, assignmentId: string, kind: BidderReport['kind']): BidderResult {
  const meta = findBidderAssignment(state, actor, assignmentId);
  if (!meta || actor === 'visitor') return fail(state, 'assignment_not_found');
  if (meta.stage === 'completed' || meta.stage === 'archived') return fail(state, 'assignment_closed');
  if (!firmCan(state, actor, meta.orgId, 'report.create')) return fail(state, 'institutional_permission_required');
  const conflicted = isEmployer(state, meta.orgId) ? conflictBlock(state, actor, meta.id) : null;
  if (conflicted) return fail(state, conflicted);
  // Writing a report reads what goes into it. The author gains that for this composition only: the copy is never saved,
  // and opening the saved report still needs permission to view reports.
  const composing = readingFor(state, actor, meta.orgId);
  const view = firmView(composing, meta.orgId);
  const plan = teamPlan(composing, actor, assignmentId);
  if (!plan.length) return fail(state, 'approved_rubric_required');
  const record = findAssignment(state, assignmentId)!;
  const counts = teamCounts(plan);
  const head = [
    `# ${kind === 'team' ? 'Proposed team' : isEmployer(state, record.buyerOrgId) ? 'Applicant assessment (private to the organisation)' : isRecruitmentAgency(state, record.buyerOrgId) ? 'Internal candidate assessment (private to the agency)' : 'Internal team assessment (private to the firm)'} — ${record.titleEn}`,
    `${isEmployer(state, record.buyerOrgId) ? 'Employer' : 'Client'}: ${meta.clientName} · Reference: ${record.reference} · Deadline: ${meta.deadline || 'not set'} · Prepared: ${state.currentReferenceDate}`,
    `Synthetic data. ${counts.ready} of ${counts.roles} positions ready; ${counts.vacant} vacant.`,
  ];
  const lines: string[] = [];
  for (const r of plan) {
    lines.push('', `## ${r.role.titleEn} — ${STAGE_TEXT[r.stage]}`);
    if (kind === 'team') {
      lines.push(r.confirmed ? `- ${r.confirmed.name}: participation confirmed; ${ELIGIBILITY_TEXT[r.confirmed.eligibility]}` : '- No confirmed team member.');
      continue;
    }
    if (!r.candidates.length) lines.push('- No candidate shortlisted.');
    for (const c of r.candidates) {
      const rank = r.preferred.findIndex((p) => p.personId === c.personId);
      const reply = r.engagements.find((e) => e.personId === c.personId)?.status ?? 'not_contacted';
      lines.push(`- ${rank >= 0 ? `Preference ${rank + 1}: ` : ''}${c.name} — ${ELIGIBILITY_TEXT[c.eligibility]}; mandatory ${c.met}/${c.total}; score ${c.score ?? 'not recorded'}; ${c.reviewed ? 'reviewed' : 'not fully reviewed'}; response: ${reply.replace(/_/g, ' ')}`);
    }
    if (r.adjusted) lines.push(`- Preference order adjusted: ${r.adjusted.reason}`);
  }
  const summary = [...head, ...lines].join('\n');
  let detail = summary;
  if (kind === 'internal') {
    const full = previewTeamReport(view, actor, assignmentId);
    if (!full.ok) return fail(state, full.error ?? 'report_unavailable');
    const gaps = plan.flatMap((r) => r.candidates.flatMap((c) => [
      ...c.gaps.map((g) => `- ${c.name} (${r.role.titleEn}): not met — ${g}`),
      ...c.missing.map((g) => `- ${c.name} (${r.role.titleEn}): evidence missing — ${g}`),
      ...c.unverified.map((g) => `- ${c.name} (${r.role.titleEn}): unverified — ${g}`),
    ]));
    detail = [summary, '', '## Mandatory requirements and evidence gaps', ...(gaps.length ? gaps : ['- None recorded.']), '', full.content!].join('\n');
  }
  const matrix = getTeamMatrix(view, actor, assignmentId);
  const people = !matrix.authorized ? [] : matrix.roles.flatMap((r) => r.rows).flatMap(({ member, evaluation }) => {
    const included = kind === 'internal' || plan.some((p) => p.role.id === member.roleId && p.confirmed?.personId === member.personId);
    if (!member.personId || !included) return [];
    const appendix = kind === 'internal' ? getCandidateDashboard(view, actor, assignmentId, member.key)?.records ?? [] : [];
    const items = [...(evaluation?.snapshot.items ?? []), ...appendix.map((row) => row.item)];
    const personId = member.personId;
    return [{
      personId,
      roleId: member.roleId,
      refIds: [...new Set(items.map((item) => item.refId))],
      dependencies: items.map((item) => dependency(item, personId, member.roleId, !member.submitted)),
    }];
  });
  const b = getBidderState(state);
  const version = b.reports.filter((x) => x.assignmentId === assignmentId && x.kind === kind).length + 1;
  const report: BidderReport = { id: `bidrep-${b.reports.length + 1}`, orgId: meta.orgId, assignmentId, kind, version, createdAt: state.currentReferenceDate, createdByPersonId: actor, summary, detail, people };
  return ok(put(state, { reports: [...b.reports, report] }), { reportId: report.id });
}

export const listReports = (state: DemoState, actor: PersonaId, orgId: string, assignmentId?: string) =>
  firmCan(state, actor, orgId, 'reports.view')
    ? getBidderState(state).reports
        .filter((report) => report.orgId === orgId && (!assignmentId || report.assignmentId === assignmentId))
        .map(({ id, kind, version, createdAt, createdByPersonId }) => ({ id, kind, version, createdAt, createdByPersonId }))
    : [];

/**
 * A kept report as it was written. If any evidence it used may no longer be read, only its outcome
 * summary is shown; the stored report is not rewritten.
 */
export function readBidderReport(state: DemoState, actor: PersonaId, reportId: string): { content: string; restricted: boolean; report: BidderReport } | null {
  const report = getBidderState(state).reports.find((r) => r.id === reportId);
  if (!report || !firmCan(state, actor, report.orgId, 'reports.view')) return null;
  // Recusal removes reading, as it does in the evaluation matrix; a declared conflict does not.
  if (isEmployer(state, report.orgId) && conflictBlock(state, actor, report.assignmentId) === 'reviewer_recused') return null;
  const view = firmView(state, report.orgId);
  const record = findAssignment(view, report.assignmentId);
  if (!record) return null;
  const readable = report.people.every((p) => {
    if (!view.people[p.personId] || !canRead(passportAccess(view, record, p.personId, p.roleId))) return false;
    // Historical reports without evidence provenance retain their outcome summary.
    return p.dependencies?.every((item) => dependencyReadable(view, record.id, item)) ?? p.refIds.length === 0;
  });
  return { content: readable ? report.detail : report.summary, restricted: !readable, report: readable ? report : { ...report, detail: report.summary, people: [] } };
}

export function exportBidderReport(state: DemoState, actor: PersonaId, reportId: string): { error: string } | { filename: string; content: string } {
  const read = readBidderReport(state, actor, reportId);
  if (!read || !firmCan(state, actor, read.report.orgId, 'report.export')) return { error: 'institutional_permission_required' };
  // As in evaluation: a conflicted member may read, but not take a copy away.
  const conflicted = isEmployer(state, read.report.orgId) ? conflictBlock(state, actor, getBidderState(state).reports.find((r) => r.id === reportId)!.assignmentId) : null;
  if (conflicted) return { error: conflicted };
  return { filename: `${read.report.assignmentId}-${read.report.kind}-v${read.report.version}.md`, content: read.content };
}

/** For display only: what a listed or permitted person shows. */
export const candidateHeadline = (view: DemoState, personId: Id) => {
  const person = view.people[personId];
  if (!person) return '';
  return isListedPublicly(view, personId) ? publicPerson(view, person).headlineEn : person.headlineEn;
};

export { mandatoryText };
