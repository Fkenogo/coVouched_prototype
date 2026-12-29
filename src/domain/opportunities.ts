/**
 * The one opportunity engine for employers and recruitment agencies. Publication, matching,
 * applications and manual shortlisting are free. Evaluation reuses the assignment engine.
 *
 * Matching reads only what the public may read, never private passports or records. A person's view
 * of a posting is `publicPosting`: it never carries the client of a confidential posting.
 */
import type { DemoState, InstitutionalPermission, PersonaId } from './types';
import type {
  Application, ApplicationStatus, NeedLevel, OpportunityHandover, OpportunityState, OpportunityType, Posting, PostingInput,
  Requirement, RequirementKind, WorkArrangement,
} from './opportunityTypes';
import {
  AVAILABILITY_OPTIONS, CONTRIBUTION_ROLE_OPTIONS, ENGAGEMENT_OPTIONS, EVIDENCE_OPTIONS, PROFICIENCIES,
  QUALIFICATION_LEVELS, REQUIREMENT_GROUPS, REQUIREMENT_KINDS, VERIFICATION_OPTIONS,
  groupOf, isActiveRequirement, isRestrictedKind, levelOf, matchRequirement, needOf, optionLabel,
  type RequirementMatch,
} from './opportunityRequirements';
import type { PublicPassportDetail } from './projections';
import { createIndependentAssignment, findBidderAssignment, firmCan, getBidderState, isOpen, listSaved, shortlistCandidate, teamPlan, type BidderResult } from './bidder';
import { confidentialNames, getAgencyState, offerOpportunity } from './agency';
import { findAssignment, getActiveRubric, getEvaluationState, latestAnsweredShare, recordStamp } from './evaluation';
import { isPartnerOperationalAccessBlocked } from './organisationIdentity';
import { addManualDocumentText } from './documentIntake';
import { approveTeamRequirements, draftTeamRequirements } from './teamEvaluation';
import { parseTeamRequirements } from './teamTor';
import { isEmployer, isRecruitmentAgency } from './permissions';
import { has, norm, reveals } from './textMatch';
import { isListedPublicly } from './passportPublic';
import { projectPublicPassport } from './projections';
import { sendPartnerEnquiry, sendCollaborationEnquiry } from './transitions';
import { isPlatformAccountActive } from './operator';

type Id = Exclude<PersonaId, 'visitor'>;
type Result = BidderResult;
const fail = (state: DemoState, error: string): Result => ({ nextState: state, error });
const ok = (nextState: DemoState, data?: unknown): Result => ({ nextState, data });

const EMPTY: OpportunityState = { postings: [], applications: [], saved: [], recommendationsOff: [] };
export const getOpportunityState = (state: DemoState): OpportunityState => state.opportunityHub ?? EMPTY;
const put = (state: DemoState, patch: Partial<OpportunityState>): DemoState => ({ ...state, opportunityHub: { ...getOpportunityState(state), ...patch } });
const newId = (prefix: string) => `${prefix}-${Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('')}`;

export const OPPORTUNITY_TYPES: [OpportunityType, string, string][] = [
  ['employment', 'Employment', 'Emploi'], ['consultancy', 'Consultancy', 'Consultance'], ['project', 'Project assignment', 'Mission de projet'],
  ['internship', 'Internship', 'Stage'], ['temporary', 'Temporary engagement', 'Engagement temporaire'],
];
export const ARRANGEMENTS: [WorkArrangement, string, string][] = [['onsite', 'On-site', 'Sur site'], ['hybrid', 'Hybrid', 'Hybride'], ['remote', 'Remote', 'À distance']];

export const APPLICATION_STATUSES: Record<ApplicationStatus, [string, string]> = {
  received: ['Received', 'Reçue'], under_consideration: ['Under consideration', 'À l’étude'], shortlisted: ['Shortlisted', 'Présélectionnée'],
  closed: ['Closed', 'Close'], withdrawn: ['Withdrawn', 'Retirée'],
};

/** Consumption reference recorded in the assignment. No per-service rate is recorded anywhere. */
export const UNIT_REFERENCE = { usdPerUnit: 0.2, minimumUnits: 25, topUpUsd: 5 };
export const CHARGEABLE_SERVICES: { id: string; en: string; fr: string; units?: number }[] = [
  { id: 'cv_extraction', en: 'Institutional CV extraction for evaluation', fr: 'Extraction institutionnelle de CV pour évaluation' },
  { id: 'advanced_matching', en: 'Advanced publisher-initiated matching and analysis', fr: 'Mise en correspondance et analyse avancées à l’initiative du publieur' },
  { id: 'evaluation', en: 'Structured candidate evaluation', fr: 'Évaluation structurée des candidats' },
  { id: 'reporting', en: 'Advanced reporting and API processing', fr: 'Rapports avancés et traitement par API' },
];

// ---------- Publisher side ----------

export const isPublisher = (state: DemoState, orgId: string) =>
  state.organisations.some((o) => o.id === orgId && o.claimStatus === 'approved') && (isEmployer(state, orgId) || isRecruitmentAgency(state, orgId));

export const publisherCan = (state: DemoState, actor: PersonaId, orgId: string, ...permissions: InstitutionalPermission[]) =>
  isPublisher(state, orgId) && firmCan(state, actor, orgId, ...permissions);

export const canSeeOpportunities = (state: DemoState, actor: PersonaId, orgId: string) =>
  (['opportunities.manage', 'opportunities.publish', 'applications.review'] as const).some((p) => publisherCan(state, actor, orgId, p));

export const findPosting = (state: DemoState, id: string) => getOpportunityState(state).postings.find((p) => p.id === id);

export const listPostings = (state: DemoState, actor: PersonaId, orgId: string) =>
  canSeeOpportunities(state, actor, orgId) ? getOpportunityState(state).postings.filter((p) => p.orgId === orgId) : [];

export type PostingStanding = 'draft' | 'open' | 'expired' | 'closed';
export const postingStanding = (state: DemoState, p: Posting): PostingStanding =>
  p.status !== 'published' ? p.status : p.closingDate < state.currentReferenceDate ? 'expired' : 'open';

const clientOf = (state: DemoState, p: Pick<Posting, 'orgId' | 'clientId'>) => getAgencyState(state).clients.find((c) => c.id === p.clientId && c.orgId === p.orgId);

/** True when text would give away a confidential client, under any name it goes by here. */
function mentionsClient(state: DemoState, orgId: string, clientId: string | undefined, texts: (string | undefined)[], assignmentId?: string): boolean {
  const names = confidentialNames(state, orgId, clientId, assignmentId);
  return texts.some((t) => t && names.some((n) => reveals(t, n)));
}

const assignmentTitles = (state: DemoState, id: string | undefined) => {
  const a = id ? findAssignment(state, id) : undefined;
  return a ? [a.titleEn, a.titleFr] : [];
};

/** An agency's assignment serves one client. An opportunity for another may not feed it. */
export function assignmentFitsClient(state: DemoState, orgId: string, clientId: string | undefined, assignmentId: string): boolean {
  const meta = getBidderState(state).assignments.find((a) => a.id === assignmentId && a.orgId === orgId);
  if (!meta || !isRecruitmentAgency(state, orgId)) return Boolean(meta);
  const client = clientOf(state, { orgId, clientId });
  const recorded = getOpportunityState(state).assignmentClients?.[assignmentId];
  if (recorded) return recorded === clientId;
  return Boolean(client && (meta.clientName === client.name || (client.clientOrgId && meta.clientOrgId === client.clientOrgId)));
}

const namesClient = (state: DemoState, orgId: string, input: PostingInput) =>
  Boolean(input.confidential) && mentionsClient(state, orgId, input.clientId, [
    input.title, input.description, input.city, input.duration, input.remuneration,
    ...input.requirements.flatMap((r) => [r.value, r.level, r.sourceText, r.reviewNote?.en, r.reviewNote?.fr]),
    ...assignmentTitles(state, input.assignmentId),
  ], input.assignmentId);

const serving = (state: DemoState, assignmentId: string, clientId: string) =>
  ({ [assignmentId]: clientId, ...getOpportunityState(state).assignmentClients });

const masking = (state: DemoState, assignmentId: string) => [...new Set([...(getOpportunityState(state).confidentialAssignments ?? []), assignmentId])];

/** Structured, trimmed requirement rows with explicit need level and group; test the same on every path. */
export function cleanRequirementList(list: Requirement[]): Requirement[] {
  return list.filter((r) => r.value.trim()).map((r, i) => {
    const need = needOf(r);
    return {
      ...r, id: `req-${i + 1}`, value: r.value.trim(), need, mandatory: need === 'mandatory',
      group: groupOf(r), level: r.level?.trim() || undefined, sourceText: r.sourceText?.trim() || undefined,
    };
  });
}

function problem(state: DemoState, orgId: string, input: PostingInput, publishing: boolean): string | null {
  if (!input.title.trim()) return 'posting_title_required';
  if (input.requirements.some((r) => isRestrictedKind(r.kind))) return 'posting_restricted_requirement';
  if (namesClient(state, orgId, input)) return 'posting_names_client';
  if (input.clientId && input.assignmentId && !assignmentFitsClient(state, orgId, input.clientId, input.assignmentId)) return 'assignment_client_mismatch';
  if (!publishing) return null;
  if (!input.description.trim() || !input.closingDate || (!input.country && input.arrangement !== 'remote')) return 'posting_fields_required';
  if (input.requirements.some((r) => r.unconfirmed)) return 'posting_unconfirmed_requirement';
  if (!input.requirements.some(isActiveRequirement)) return 'posting_requirement_required';
  if (input.closingDate < state.currentReferenceDate) return 'posting_closing_passed';
  if (isRecruitmentAgency(state, orgId)) {
    if (!clientOf(state, { orgId, clientId: input.clientId })) return 'posting_client_required';
    if (!input.clientAuthorised) return 'posting_client_authorisation_required';
  }
  return null;
}

function clean(state: DemoState, orgId: string, input: PostingInput): PostingInput {
  const agency = isRecruitmentAgency(state, orgId);
  return {
    title: input.title.trim(), description: input.description.trim(), type: input.type, country: input.country, city: input.city.trim(), arrangement: input.arrangement,
    requirements: cleanRequirementList(input.requirements),
    startDate: input.startDate || undefined, duration: input.duration?.trim() || undefined, remuneration: input.remuneration?.trim() || undefined,
    closingDate: input.closingDate, network: input.network,
    // An employer publishes for itself only: it has no client to name.
    clientId: agency ? input.clientId : undefined, confidential: agency ? Boolean(input.confidential) : undefined,
    clientAuthorised: agency ? Boolean(input.clientAuthorised) : undefined, assignmentId: input.assignmentId || undefined,
  };
}

/** Creating or amending. A published posting stays published and must still be complete. */
export function savePosting(state: DemoState, actor: PersonaId, orgId: string, input: PostingInput, id?: string): Result {
  if (actor === 'visitor' || !publisherCan(state, actor, orgId, 'opportunities.manage')) return fail(state, 'institutional_permission_required');
  const existing = id ? findPosting(state, id) : undefined;
  if (id && existing?.orgId !== orgId) return fail(state, 'institutional_permission_required');
  if (existing?.status === 'closed') return fail(state, 'posting_closed');
  // Changing what is already published is publishing.
  if (existing?.status === 'published' && !publisherCan(state, actor, orgId, 'opportunities.publish')) return fail(state, 'institutional_permission_required');
  if ((input.clientId || existing?.clientId) && !publisherCan(state, actor, orgId, 'clients.manage')) return fail(state, 'institutional_permission_required');
  const next = clean(state, orgId, input);
  if (next.assignmentId && !getBidderState(state).assignments.some((a) => a.id === next.assignmentId && a.orgId === orgId)) return fail(state, 'assignment_not_found');
  const wrong = problem(state, orgId, next, existing?.status === 'published');
  if (wrong) return fail(state, wrong);
  const posting: Posting = existing
    ? {
        ...existing, ...next,
        version: (existing.version ?? 1) + 1,
        requirementVersion: (existing.requirementVersion ?? 1) + (JSON.stringify(existing.requirements) !== JSON.stringify(next.requirements) ? 1 : 0),
      }
    : { ...next, id: newId('post'), orgId, status: 'draft', createdAt: state.currentReferenceDate, createdByPersonId: actor, version: 1, requirementVersion: 1 };
  const all = getOpportunityState(state).postings;
  const patch: Partial<OpportunityState> = { postings: existing ? all.map((p) => (p.id === posting.id ? posting : p)) : [...all, posting] };
  if (posting.confidential && posting.assignmentId) patch.confidentialAssignments = masking(state, posting.assignmentId);
  if (posting.clientId && posting.assignmentId) patch.assignmentClients = serving(state, posting.assignmentId, posting.clientId);
  return ok(put(state, patch), { postingId: posting.id });
}

function editPosting(state: DemoState, id: string, patch: Partial<Posting>): DemoState {
  return put(state, { postings: getOpportunityState(state).postings.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
}

export function publishPosting(state: DemoState, actor: PersonaId, id: string): Result {
  const p = findPosting(state, id);
  if (!p || !publisherCan(state, actor, p.orgId, 'opportunities.publish')) return fail(state, 'institutional_permission_required');
  if (p.clientId && !publisherCan(state, actor, p.orgId, 'clients.manage')) return fail(state, 'institutional_permission_required');
  if (p.status !== 'draft') return fail(state, 'stage_not_allowed');
  const wrong = problem(state, p.orgId, p, true);
  return wrong ? fail(state, wrong) : ok(editPosting(state, id, { status: 'published', publishedAt: state.currentReferenceDate }));
}

/** Ends new applications. Undecided applications close; shortlisted ones stay with the publisher. */
export function closePosting(state: DemoState, actor: PersonaId, id: string): Result {
  const p = findPosting(state, id);
  if (!p || actor === 'visitor' || !publisherCan(state, actor, p.orgId, 'opportunities.publish')) return fail(state, 'institutional_permission_required');
  if (p.status !== 'published') return fail(state, 'stage_not_allowed');
  const next = editPosting(state, id, { status: 'closed', closedAt: state.currentReferenceDate });
  const applications = getOpportunityState(next).applications.map((a) =>
    a.postingId === id && (a.status === 'received' || a.status === 'under_consideration') ? moved(state, a, 'closed', actor) : a);
  return ok(put(next, { applications }));
}

// ---------- What a person may see of a posting ----------

export interface PublicPosting extends Omit<PostingInput, 'clientId' | 'clientAuthorised' | 'assignmentId' | 'confidential' | 'network'> {
  id: string;
  orgId: string;
  publisherName: string;
  publisherType: 'employer' | 'agency';
  /** null when there is none, or it is confidential. */
  hiringClient: string | null;
  confidential: boolean;
  standing: PostingStanding;
}

export function publicPosting(state: DemoState, p: Posting): PublicPosting {
  const { clientId: _c, clientAuthorised: _a, assignmentId: _s, confidential, network: _n, status: _st, createdByPersonId: _by, createdAt: _at, publishedAt: _pa, closedAt: _ca, version: _v, requirementVersion: _rv, ...shown } = p;
  const agency = isRecruitmentAgency(state, p.orgId);
  return {
    ...shown,
    // Only ordinary, specified requirements reach applicants. Not specified and restricted rows never do.
    requirements: p.requirements.filter(isActiveRequirement),
    publisherName: state.organisations.find((o) => o.id === p.orgId)?.name ?? p.orgId,
    publisherType: agency ? 'agency' : 'employer',
    hiringClient: agency && !confidential ? (clientOf(state, p)?.name ?? null) : null,
    confidential: Boolean(confidential),
    standing: postingStanding(state, p),
  };
}

const targetedAt = (state: DemoState, personId: PersonaId, postingId: string) =>
  getAgencyState(state).opportunities.some((o) => o.personId === personId && o.postingId === postingId && o.orgId === findPosting(state, postingId)?.orgId && o.status !== 'declined') ||
  (getOpportunityState(state).invitations ?? []).some((i) => i.personId === personId && i.postingId === postingId);

/** Published, within its deadline, and from a publisher that is not suspended. */
const taking = (state: DemoState, p: Posting) => postingStanding(state, p) === 'open' && !isPartnerOperationalAccessBlocked(state, p.orgId);

/** Open to this person: on the network, or sent to them. */
export const openTo = (state: DemoState, p: Posting, me: PersonaId) => taking(state, p) && (p.network || targetedAt(state, me, p.id));

export const browsePostings = (state: DemoState, me: PersonaId): PublicPosting[] =>
  getOpportunityState(state).postings.filter((p) => p.network && taking(state, p))
    .sort((a, b) => a.closingDate.localeCompare(b.closingDate)).map((p) => publicPosting(state, p));

export const myInvitations = (state: DemoState, me: PersonaId) =>
  (getOpportunityState(state).invitations ?? []).filter((i) => i.personId === me);

export function toggleSaved(state: DemoState, actor: PersonaId, postingId: string): Result {
  const p = findPosting(state, postingId);
  const all = getOpportunityState(state).saved;
  const held = all.some((s) => s.personId === actor && s.postingId === postingId);
  // A draft, or one sent only to others, cannot be saved. A saved one can always be removed.
  if (actor === 'visitor' || !p || (!held && !openTo(state, p, actor))) return fail(state, 'posting_not_available');
  const kept = all.filter((s) => !(s.personId === actor && s.postingId === postingId));
  return ok(put(state, { saved: kept.length < all.length ? kept : [...all, { personId: actor, postingId }] }));
}

// ---------- Matching ----------

export type { RequirementMatch, RequirementStatus } from './opportunityRequirements';
export interface Relevance { matches: RequirementMatch[]; allMandatoryShown: boolean }

/** Kinds that say something about the work. Availability or years alone never make a recommendation. */
const SUBSTANTIVE: RequirementKind[] = ['skill', 'qualification', 'field', 'certification', 'role', 'sector', 'project', 'contribution_role', 'engagement', 'language', 'verification'];

export const recommendationsEnabled = (state: DemoState, me: PersonaId) =>
  me !== 'visitor' && Boolean(state.people[me]?.personalisationEnabled) && !getOpportunityState(state).recommendationsOff.includes(me);

export function setOpportunityRecommendations(state: DemoState, actor: PersonaId, on: boolean): DemoState {
  if (actor === 'visitor') return state;
  const off = getOpportunityState(state).recommendationsOff.filter((id) => id !== actor);
  return put(state, { recommendationsOff: on ? off : [...off, actor] });
}

/** A published, public, active passport of someone who wants recommendations; otherwise nothing is read. */
export function eligibleView(state: DemoState, me: PersonaId): PublicPassportDetail | null {
  if (me === 'visitor' || !recommendationsEnabled(state, me) || !isListedPublicly(state, me) || !isPlatformAccountActive(state, me)) return null;
  const passport = state.passports.find((p) => p.ownerId === me && p.status === 'active')!;
  const view = projectPublicPassport(state, passport.id, 'visitor');
  return view.authorized ? view : null;
}

function relevanceOf(view: PublicPassportDetail, requirements: Requirement[]): Relevance | null {
  // Not specified rows never affect matching. Restricted rows are excluded before this point too.
  const active = requirements.filter(isActiveRequirement);
  const matches = active.map((r) => matchRequirement(view, r));
  if (!matches.some((m) => m.status === 'met' && SUBSTANTIVE.includes(m.requirement.kind))) return null;
  return { matches, allMandatoryShown: matches.every((m) => needOf(m.requirement) !== 'mandatory' || m.status === 'met') };
}

const member = (state: DemoState, personId: PersonaId, orgId: string) =>
  (state.institutional?.memberships ?? []).some((m) => m.personId === personId && m.orgId === orgId && m.authorityStatus === 'active');

export function recommendedPostings(state: DemoState, me: PersonaId): { posting: PublicPosting; relevance: Relevance }[] {
  const view = eligibleView(state, me);
  if (!view) return [];
  return browsePostings(state, me).filter((p) => !member(state, me, p.orgId))
    .flatMap((posting) => {
      const relevance = relevanceOf(view, posting.requirements);
      return relevance ? [{ posting, relevance }] : [];
    });
}

/** Why this posting may or may not be relevant, from the reader's own public passport. */
export function relevanceFor(state: DemoState, me: PersonaId, postingId: string): Relevance | null {
  const view = eligibleView(state, me);
  const p = findPosting(state, postingId);
  return view && p ? relevanceOf(view, p.requirements) : null;
}

/** Counts only. No names, and nothing about who has or has not applied. */
export function potentialMatches(state: DemoState, actor: PersonaId, postingId: string): { all: number; some: number } | null {
  const p = findPosting(state, postingId);
  if (!p || !canSeeOpportunities(state, actor, p.orgId) || !p.network || postingStanding(state, p) !== 'open') return null;
  const counts = { all: 0, some: 0 };
  for (const passport of state.passports) {
    if (member(state, passport.ownerId, p.orgId)) continue;
    const view = eligibleView(state, passport.ownerId);
    const relevance = view && relevanceOf(view, p.requirements);
    if (relevance) counts[relevance.allMandatoryShown ? 'all' : 'some'] += 1;
  }
  return counts;
}

// ---------- Applications ----------

export const myApplications = (state: DemoState, me: PersonaId) => getOpportunityState(state).applications.filter((a) => a.personId === me);
/** An application that still stands. Only a withdrawn one may be replaced. */
export const standingApplication = (state: DemoState, me: PersonaId, postingId: string) =>
  myApplications(state, me).find((a) => a.postingId === postingId && a.status !== 'withdrawn');

/** What the applicant may choose to share: their own records and institution-held credentials. */
export const shareableEvidence = (state: DemoState, me: PersonaId) => ({
  records: state.workRecords.filter((r) => r.ownerId === me),
  credentials: state.credentials.filter((c) => c.ownerId === me && c.validity !== 'revoked'),
});

export function applyToPosting(
  state: DemoState, actor: PersonaId, postingId: string,
  input: { message: string; recordIds: string[]; credentialIds: string[]; contact: boolean; consent: boolean }
): Result {
  if (actor === 'visitor' || !state.passports.some((p) => p.ownerId === actor && p.status === 'active') || !isPlatformAccountActive(state, actor)) return fail(state, 'application_passport_required');
  const p = findPosting(state, postingId);
  if (!p || !openTo(state, p, actor)) return fail(state, 'posting_not_available');
  if (member(state, actor, p.orgId)) return fail(state, 'application_own_organisation');
  if (!input.consent) return fail(state, 'application_consent_required');
  if (standingApplication(state, actor, postingId)) return fail(state, 'already_applied');
  const own = shareableEvidence(state, actor);
  const shared = {
    recordIds: own.records.filter((r) => input.recordIds.includes(r.id)).map((r) => r.id),
    credentialIds: own.credentials.filter((c) => input.credentialIds.includes(c.id)).map((c) => c.id),
    contact: input.contact,
    // The version consented to. A later edit is not part of this application.
    recordVersions: Object.fromEntries(own.records.filter((r) => input.recordIds.includes(r.id)).map((r) => [r.id, recordStamp(state, r.id)])),
  };
  const application: Application = {
    id: newId('app'), postingId, orgId: p.orgId, personId: actor, status: 'received', message: input.message.trim(), shared,
    consentAt: state.currentReferenceDate, history: [{ at: state.currentReferenceDate, status: 'received', byPersonId: actor }],
  };
  return ok(put(state, { applications: [...getOpportunityState(state).applications, application] }), { applicationId: application.id });
}

/** Whether a shared record still reads as it did when the applicant consented to share it. */
export const sharedUnchanged = (state: DemoState, a: Application, recordId: string) => {
  const version = a.shared.recordVersions?.[recordId];
  return !version || recordStamp(state, recordId) === version;
};

const moved = (state: DemoState, a: Application, status: ApplicationStatus, by: Id): Application =>
  ({ ...a, status, history: [...a.history, { at: state.currentReferenceDate, status, byPersonId: by }] });
const replace = (state: DemoState, next: Application) =>
  put(state, { applications: getOpportunityState(state).applications.map((a) => (a.id === next.id ? next : a)) });

/** Voluntary. It also ends the access the application gave to any assignment. */
export function withdrawApplication(state: DemoState, actor: PersonaId, id: string): Result {
  const a = getOpportunityState(state).applications.find((x) => x.id === id);
  if (!a || actor === 'visitor' || a.personId !== actor) return fail(state, 'application_owner_only');
  if (a.status === 'withdrawn') return fail(state, 'stage_not_allowed');
  let next = replace(state, moved(state, a, 'withdrawn', actor));
  const evaluation = getEvaluationState(next);
  const own = `appshare-${a.id}`;
  // Where another application of theirs still feeds the same assignment, only this one's grant goes.
  const other = a.assignmentId && getOpportunityState(next).applications.some((x) => x.id !== a.id && x.personId === a.personId && x.assignmentId === a.assignmentId && x.status !== 'withdrawn');
  next = {
    ...next,
    evaluation: {
      ...evaluation,
      candidateShares: other
        ? evaluation.candidateShares.filter((s) => s.id !== own)
        : evaluation.candidateShares.map((s) => (s.id === own && s.status === 'granted' ? { ...s, status: 'revoked' as const, respondedAt: state.currentReferenceDate, endedByWithdrawal: true } : s)),
    },
  };
  return ok(next);
}

/** Application content, for the publisher's reviewers only. A withdrawn application shows none of it. */
export function listApplications(state: DemoState, actor: PersonaId, postingId: string): Application[] {
  const p = findPosting(state, postingId);
  if (!p || !publisherCan(state, actor, p.orgId, 'applications.review')) return [];
  return getOpportunityState(state).applications.filter((a) => a.postingId === postingId && a.orgId === p.orgId)
    .map((a) => (a.status === 'withdrawn' ? { ...a, message: '', shared: { recordIds: [], credentialIds: [], contact: false } } : a));
}

export function setApplicationStatus(state: DemoState, actor: PersonaId, id: string, status: 'under_consideration' | 'shortlisted' | 'closed'): Result {
  const a = getOpportunityState(state).applications.find((x) => x.id === id);
  if (!a || actor === 'visitor' || !publisherCan(state, actor, a.orgId, 'applications.review') || (status === 'shortlisted' && !publisherCan(state, actor, a.orgId, 'shortlist.manage'))) return fail(state, 'institutional_permission_required');
  if (!['under_consideration', 'shortlisted', 'closed'].includes(status) || a.status === 'withdrawn' || a.status === status) return fail(state, 'stage_not_allowed');
  return ok(replace(state, moved(state, a, status, actor)));
}

// ---------- Invitations and targeted offers ----------

/** Saved Work Passport holders whose passport is public: seeing a private one is not permission to contact. */
export const invitable = (state: DemoState, actor: PersonaId, orgId: string): Id[] =>
  [...new Set(listSaved(state, actor, orgId).map((s) => s.personId as Id))].filter((id) => isListedPublicly(state, id) && !member(state, id, orgId));

export function inviteToPosting(state: DemoState, actor: PersonaId, postingId: string, personIds: Id[], message: string): Result {
  const p = findPosting(state, postingId);
  if (!p || actor === 'visitor' || !publisherCan(state, actor, p.orgId, 'clarification.request')) return fail(state, 'institutional_permission_required');
  if (postingStanding(state, p) !== 'open') return fail(state, 'posting_not_available');
  if (!personIds.length || !message.trim()) return fail(state, 'request_fields_required');
  const allowed = invitable(state, actor, p.orgId);
  if (personIds.some((id) => !allowed.includes(id))) return fail(state, 'invitation_not_permitted');
  if (p.confidential && mentionsClient(state, p.orgId, p.clientId, [message], p.assignmentId)) return fail(state, 'posting_names_client');
  const all = getOpportunityState(state).invitations ?? [];
  let next = state;
  const added: NonNullable<OpportunityState['invitations']> = [];
  for (const personId of personIds) {
    if (all.some((i) => i.postingId === postingId && i.personId === personId)) continue;
    // The existing enquiry channels carry the message, with their own contact rules.
    if (isRecruitmentAgency(state, p.orgId)) {
      const sent = sendPartnerEnquiry(next, p.orgId, actor, personId, p.title, message);
      if (sent.errorKey) return fail(state, 'invitation_not_permitted');
      next = sent.nextState;
    } else next = sendCollaborationEnquiry(next, actor, personId, p.title, message);
    added.push({ postingId, personId, message: message.trim(), at: state.currentReferenceDate, byPersonId: actor });
  }
  return ok(put(next, { invitations: [...all, ...added] }), { sent: added.length });
}

/** Offers an existing opportunity to represented talent through the existing offer command. */
export function offerPosting(state: DemoState, actor: PersonaId, postingId: string, personIds: Id[], message: string): Result {
  const p = findPosting(state, postingId);
  if (!p || !publisherCan(state, actor, p.orgId, 'clarification.request') || postingStanding(state, p) !== 'open') return fail(state, p ? 'posting_not_available' : 'institutional_permission_required');
  if (p.confidential && mentionsClient(state, p.orgId, p.clientId, [message], p.assignmentId)) return fail(state, 'posting_names_client');
  const shown = publicPosting(state, p);
  return offerOpportunity(state, actor, p.orgId, personIds, { title: p.title, clientName: shown.hiringClient ?? '', message, assignmentId: p.assignmentId, postingId });
}

// ---------- Evaluation handover ----------

const needLabel = (need: NeedLevel) => (need === 'mandatory' ? 'Mandatory' : need === 'desirable' ? 'Desirable' : 'Not specified');

/** Readable, structured line for one requirement, used in the handover preview and rubric source text. */
export function requirementLine(r: Requirement): string {
  const value = r.kind === 'qualification' ? optionLabel('en', QUALIFICATION_LEVELS, r.value)
    : r.kind === 'language' ? `${r.value}${r.level ? ` (${optionLabel('en', PROFICIENCIES as unknown as [string, string, string][], norm(r.level))})` : ''}`
    : r.kind === 'contribution_role' ? optionLabel('en', CONTRIBUTION_ROLE_OPTIONS, r.value)
    : r.kind === 'engagement' ? optionLabel('en', ENGAGEMENT_OPTIONS, r.value)
    : r.kind === 'availability' ? optionLabel('en', AVAILABILITY_OPTIONS, r.value)
    : r.kind === 'evidence' ? optionLabel('en', EVIDENCE_OPTIONS, r.value)
    : r.kind === 'verification' ? optionLabel('en', VERIFICATION_OPTIONS, r.value)
    : r.value;
  const text = r.kind === 'experience' ? `At least ${r.value} years of relevant experience`
    : r.kind === 'qualification' ? `${value} or higher`
    : r.kind === 'field' ? `Qualification in ${value}`
    : r.kind === 'skill' ? `Demonstrated skill in ${value}`
    : r.kind === 'language' ? `${value} language`
    : r.kind === 'role' ? `Relevant role: ${value}`
    : r.kind === 'sector' ? `Industry sector: ${value}`
    : r.kind === 'certification' ? `Professional certification: ${value}`
    : r.kind === 'project' ? `Project or assignment experience: ${value}`
    : r.kind === 'contribution_role' ? `Contribution role: ${value}`
    : r.kind === 'engagement' ? `Engagement type: ${value}`
    : r.kind === 'availability' ? `Availability: ${value}`
    : r.kind === 'available_from' ? `Available from: ${value}`
    : r.kind === 'evidence' ? `Supporting evidence: ${value}`
    : r.kind === 'verification' ? `Verification: ${value}`
    : `${REQUIREMENT_KINDS.find(([id]) => id === r.kind)![1]}: ${value}`;
  return `${needLabel(needOf(r))}: ${text}`;
}

/**
 * The posting's structured requirements written in the format the existing assignment rubric importer
 * reads. The importer stays the one rubric parser; no separate scoring engine is introduced.
 */
export function requirementsText(p: Pick<Posting, 'title' | 'description' | 'requirements'>): string {
  const active = p.requirements.filter(isActiveRequirement);
  const line = (r: Requirement) => `- ${requirementLine(r)}`;
  const kindsOf = (groups: string[]) => active.filter((r) => groups.includes(groupOf(r)));
  const section = (name: string, rows: Requirement[]) => (rows.length ? [`${name}:`, ...rows.map(line)] : []);
  const qualifications = kindsOf(['education', 'skills_languages', 'evidence', 'verification']);
  const experience = kindsOf(['experience', 'projects', 'availability']);
  return ['Section 4 Position', '', `Role: ${p.title}`,
    ...section('Qualifications', qualifications),
    ...section('Experience', experience)].join('\n');
}

export interface EvaluationHandoverPreview {
  postingId: string;
  postingTitle: string;
  postingVersion: number;
  requirementVersion: number;
  requirements: Requirement[];
  lines: string[];
  applicationIds: string[];
  personIds: Id[];
  publisherOrgId: string;
  publisherName: string;
  clientId?: string;
  clientName?: string;
  confidential: boolean;
  recipientLabel: string;
  assignmentId?: string;
  existingRubric?: { id: string; version: number };
  requirementsChanged: boolean;
}

/** Reviewable, side-effect-free handover summary shown before a publisher approves activation. */
export function previewEvaluationHandover(
  state: DemoState, actor: PersonaId, postingId: string, input: { assignmentId?: string; createNew?: boolean } = {}
): EvaluationHandoverPreview | null {
  const p = findPosting(state, postingId);
  if (!p || !canSeeOpportunities(state, actor, p.orgId)) return null;
  const waiting = getOpportunityState(state).applications.filter((a) => a.postingId === postingId && a.status === 'shortlisted' && !a.assignmentId);
  const publisher = state.organisations.find((o) => o.id === p.orgId);
  const client = clientOf(state, p);
  const active = p.requirements.filter(isActiveRequirement).map((r) => ({ ...r }));
  const assignmentId = input.createNew ? undefined : (input.assignmentId || p.assignmentId);
  const handover = assignmentId ? (getOpportunityState(state).handovers ?? []).filter((h) => h.assignmentId === assignmentId).at(-1) : undefined;
  const assignmentRecord = assignmentId ? findAssignment(state, assignmentId) : undefined;
  const rubric = assignmentRecord ? getActiveRubric(assignmentRecord) : undefined;
  return {
    postingId: p.id, postingTitle: p.title, postingVersion: p.version ?? 1, requirementVersion: p.requirementVersion ?? 1,
    requirements: active, lines: active.map(requirementLine), applicationIds: waiting.map((a) => a.id), personIds: waiting.map((a) => a.personId as Id),
    publisherOrgId: p.orgId, publisherName: publisher?.name ?? p.orgId,
    clientId: p.clientId, clientName: client?.name, confidential: Boolean(p.confidential),
    recipientLabel: client ? (p.confidential ? 'Confidential hiring client' : client.name) : (publisher?.name ?? p.orgId),
    assignmentId, existingRubric: rubric ? { id: rubric.id, version: rubric.version } : undefined,
    requirementsChanged: Boolean(handover && (handover.requirementVersion !== (p.requirementVersion ?? 1) || JSON.stringify(handover.requirements) !== JSON.stringify(active))),
  };
}

/**
 * Chargeable: structured evaluation of shortlisted applicants. No unit is deducted in the prototype.
 * The publisher reviews the handover, then the applicants move into a recruitment assignment with
 * exactly what they chose to share. The structured requirements, versions, publisher, client,
 * provenance and consent are frozen beside the assignment. Later posting edits never change them.
 */
export function activateEvaluation(
  state: DemoState, actor: PersonaId, postingId: string,
  input: { assignmentId?: string; deadline?: string; reviewed?: boolean; createNew?: boolean }
): Result {
  const p = findPosting(state, postingId);
  if (!p || actor === 'visitor' || !['services.authorise', 'assignments.manage', 'shortlist.manage', 'applications.review'].every((x) => publisherCan(state, actor, p.orgId, x as InstitutionalPermission))) return fail(state, 'institutional_permission_required');
  const waiting = getOpportunityState(state).applications.filter((a) => a.postingId === postingId && a.status === 'shortlisted' && !a.assignmentId);
  if (!waiting.length) return fail(state, 'nothing_to_evaluate');
  if (input.reviewed !== true) return fail(state, 'handover_review_required');
  const activeRequirements = p.requirements.filter(isActiveRequirement).map((r) => ({ ...r }));
  let next = state;
  let assignmentId = input.createNew ? undefined : (input.assignmentId || p.assignmentId);
  // A rubric already built from older requirements is never silently rewritten.
  if (assignmentId) {
    const existing = findBidderAssignment(next, actor, assignmentId);
    if (existing && existing.orgId === p.orgId && !assignmentFitsClient(next, p.orgId, p.clientId, assignmentId)) {
      return fail(state, 'assignment_client_mismatch');
    }
    const prior = (getOpportunityState(next).handovers ?? []).filter((h) => h.assignmentId === assignmentId).at(-1);
    if (prior && (prior.requirementVersion !== (p.requirementVersion ?? 1) || JSON.stringify(prior.requirements) !== JSON.stringify(activeRequirements))) {
      return fail(state, 'posting_requirements_changed');
    }
  }
  if (!assignmentId) {
    // Creating the assignment approves these structured requirements as its rubric.
    if (!['tor.manage', 'rubric.edit', 'rubric.approve'].every((x) => publisherCan(state, actor, p.orgId, x as InstitutionalPermission))) return fail(state, 'institutional_permission_required');
    const client = clientOf(state, p);
    const publisher = state.organisations.find((o) => o.id === p.orgId)!;
    const made = createIndependentAssignment(next, actor, {
      orgId: p.orgId, title: p.title, clientName: client?.name ?? publisher.name,
      clientOrgId: client ? client.clientOrgId : p.orgId, deadline: input.deadline || p.closingDate,
    });
    if (made.error) return made;
    assignmentId = (made.data as { assignmentId: string }).assignmentId;
    const doc = addManualDocumentText(made.nextState, actor, assignmentId, { name: `Opportunity_${p.id}.txt`, category: 'tor', text: requirementsText({ ...p, requirements: activeRequirements }) });
    if (doc.error) return fail(state, doc.error);
    const drafted = draftTeamRequirements(doc.nextState, actor, assignmentId, [findAssignment(doc.nextState, assignmentId)!.sourceDocuments!.at(-1)!.id]);
    if (drafted.error) return fail(state, drafted.error);
    const approved = approveTeamRequirements(drafted.nextState, actor, assignmentId, { complianceOnly: true, amendmentReason: '' });
    if (approved.error) return fail(state, approved.error);
    next = approved.nextState;
  }
  const meta = findBidderAssignment(next, actor, assignmentId);
  if (!meta || meta.orgId !== p.orgId) return fail(state, 'assignment_not_found');
  if (!isOpen(meta)) return fail(state, 'assignment_closed');
  const rubric = getActiveRubric(findAssignment(next, assignmentId)!);
  if (rubric?.status !== 'approved') return fail(state, 'approved_rubric_required');
  if (!assignmentFitsClient(next, p.orgId, p.clientId, assignmentId)) return fail(state, 'assignment_client_mismatch');
  if (p.confidential && mentionsClient(next, p.orgId, p.clientId, assignmentTitles(next, assignmentId), assignmentId)) return fail(state, 'posting_names_client');
  // An earlier refusal or withdrawal of access is not overridden by an application.
  const refused = waiting.some((a) => {
    const answer = latestAnsweredShare(next, assignmentId!, a.personId);
    // Withdrawing an application withdraws that consent alone. Any other refusal or revocation stands.
    return answer && answer.status !== 'granted' && !answer.endedByWithdrawal;
  });
  if (refused) return fail(state, 'applicant_declined_access');
  if (p.confidential) next = put(next, { confidentialAssignments: masking(next, assignmentId) });
  if (p.clientId) next = put(next, { assignmentClients: serving(next, assignmentId, p.clientId) });
  const roleId = rubric.roles.find((r) => r.kind !== 'firm')!.id;
  for (const a of waiting) {
    const evaluation = getEvaluationState(next);
    // The applicant's own choice is the whole of what the assignment may read beyond nothing.
    next = {
      ...next,
      evaluation: {
        ...evaluation,
        candidateShares: [...evaluation.candidateShares, {
          id: `appshare-${a.id}`, assignmentId, personId: a.personId, credentialIds: a.shared.credentialIds,
          // A record edited since the application is no longer what was consented to.
          recordIds: a.shared.recordIds.filter((id) => sharedUnchanged(next, a, id)), recordVersions: a.shared.recordVersions,
          status: 'granted', requestedAt: a.consentAt, respondedAt: a.consentAt, holderSelects: true,
          purposeEn: `Application ${a.id} to opportunity ${p.id}`, purposeFr: `Candidature ${a.id} à l’opportunité ${p.id}`,
        }],
      },
    };
    const already = teamPlan(next, actor, assignmentId).some((r) => r.candidates.some((c) => c.personId === a.personId));
    if (!already) {
      const listed = shortlistCandidate(next, actor, assignmentId, roleId, a.personId);
      if (listed.error) return fail(state, listed.error);
      next = listed.nextState;
    }
    next = replace(next, { ...a, assignmentId });
  }
  const publisher = state.organisations.find((o) => o.id === p.orgId);
  const client = clientOf(state, p);
  const handover: OpportunityHandover = {
    id: newId('handover'), postingId, postingTitle: p.title,
    postingVersion: p.version ?? 1, requirementVersion: p.requirementVersion ?? 1,
    requirements: activeRequirements,
    applicationIds: waiting.map((a) => a.id),
    publisherOrgId: p.orgId, publisherName: publisher?.name ?? p.orgId,
    clientId: p.clientId, clientName: client?.name, confidential: Boolean(p.confidential),
    assignmentId, rubricId: rubric.id, rubricVersion: rubric.version,
    provenance: waiting.map((a) => ({ applicationId: a.id, personId: a.personId as Id, consentAt: a.consentAt, shared: JSON.parse(JSON.stringify(a.shared)) as Application['shared'] })),
    createdByPersonId: actor as Id, createdAt: state.currentReferenceDate,
    approvedByPersonId: actor as Id, approvedAt: state.currentReferenceDate,
  };
  next = editPosting(next, postingId, { assignmentId });
  next = put(next, { handovers: [...(getOpportunityState(next).handovers ?? []), handover] });
  return ok(next, { assignmentId, moved: waiting.length, handoverId: handover.id });
}

/** Frozen handover records for an assignment; reviewers read the exact requirements used for the rubric. */
export const listHandovers = (state: DemoState, actor: PersonaId, assignmentId: string) => {
  const meta = findBidderAssignment(state, actor, assignmentId);
  if (!meta || !publisherCan(state, actor, meta.orgId, 'applications.review')) return [];
  return (getOpportunityState(state).handovers ?? []).filter((h) => h.assignmentId === assignmentId);
};

/** Where an applicant on an assignment came from, kept beside the evaluation. */
export const assignmentOrigins = (state: DemoState, actor: PersonaId, assignmentId: string) => {
  const meta = findBidderAssignment(state, actor, assignmentId);
  if (!meta || !publisherCan(state, actor, meta.orgId, 'applications.review')) return [];
  const handovers = (getOpportunityState(state).handovers ?? []).filter((h) => h.assignmentId === assignmentId);
  return getOpportunityState(state).applications.filter((a) => a.assignmentId === assignmentId && a.orgId === meta.orgId)
    .map((a) => {
      const h = handovers.find((x) => x.applicationIds.includes(a.id)) ?? handovers.at(-1);
      return {
        applicationId: a.id, personId: a.personId, postingId: a.postingId, title: findPosting(state, a.postingId)?.title ?? '',
        consentAt: a.consentAt, withdrawn: a.status === 'withdrawn',
        handoverId: h?.id, postingVersion: h?.postingVersion, requirementVersion: h?.requirementVersion,
      };
    });
};

// ---------- Job description intake (synthetic extraction) ----------

export const SAMPLE_OPPORTUNITY_JD = `Role: Monitoring and Reporting Officer
Qualifications:
- Mandatory: Bachelor degree in Communications
Experience:
- Mandatory: At least 3 years of experience in grant reporting
- Mandatory: Skill: Grant Reporting
- Desirable: Skill: Community Outreach
- Desirable: French language
- Desirable: Project: Baseline survey
- Desirable: Evidence: Certificate
- Desirable: Verification: Confirmed record
- Desirable: Available from: 2027-02-01
- Desirable: Experience with similar programmes or equivalent
- Age under 45`;

const LANGUAGE_NAMES = ['English', 'French', 'Kirundi', 'Kinyarwanda', 'Swahili'];
const AMBIGUOUS = /\bor equivalent\b|\bor similar\b|\brelated field\b|\betc\.?\b|\band\/or\b|\b\d+(?:\.\d+)?\s*(?:-|–|to)\s*\d+(?:\.\d+)?\s*(?:years?|ans?)\b/i;
const RESTRICTED_LINE = /\b(?:age[d]?\s*[:=]?\s*(?:under|over|between|below|above)\b|(?:under|over)\s+\d+\s+years\b|(?:gender|sex)\s*[:=]\s*(?:male|female|man|woman|any|other)\b|(?:male|female|man|woman)\s+(?:only|candidates?|applicants?|required)\b|(?:must|should)\s+be\s+(?:male|female|a\s+man|a\s+woman)\b|marital status|religion|pregnan\w*|date of birth)\b/i;
const NEED_PREFIX = /^(mandatory|obligatoire|desirable|souhaitable|preferred|souhaité|not specified|non précisé)\s*[:—–-]\s*/i;

function optionFromLine<T extends string>(line: string, options: [T, string, string][]): T | null {
  const l = norm(line);
  let found: T | null = null;
  for (const [id, en, fr] of options) {
    if (l.includes(norm(en)) || l.includes(norm(fr)) || l.includes(norm(id.replace(/_/g, ' ')))) found = id;
  }
  return found;
}

function proficiencyFromLine(line: string): string | undefined {
  const l = norm(line);
  const pairs: [string, RegExp][] = [
    ['native', /\b(native|langue maternelle)\b/], ['fluent', /\b(fluent|courant)\b/], ['professional', /\b(professional|professionnel)\b/],
    ['conversational', /\b(conversational|conversationnel)\b/], ['basic', /\b(basic|notions)\b/],
  ];
  return pairs.find(([, re]) => re.test(l))?.[0];
}

interface ExtractedRequirement extends Requirement { group: NonNullable<Requirement['group']> }

/**
 * A first reading of pasted or uploaded text. Structured values are filled only when a line maps
 * clearly; uncertain lines stay unconfirmed suggestions (need: not specified) for the publisher to
 * confirm, amend or remove. Restricted personal attributes are ignored and reported separately.
 */
export function extractRequirements(text: string): { title: string; requirements: Requirement[]; ignored: { text: string; reason: 'restricted' }[] } {
  const rawLines = text.replace(/\r\n?/g, '\n').split('\n');
  let title = '';
  const requirements: ExtractedRequirement[] = [];
  const ignored: { text: string; reason: 'restricted' }[] = [];
  const push = (r: Omit<ExtractedRequirement, 'id' | 'mandatory' | 'need'> & { need: NeedLevel; mandatory?: boolean }) => {
    requirements.push({ ...r, id: `req-${requirements.length + 1}`, mandatory: r.need === 'mandatory', group: r.group ?? groupOf({ kind: r.kind }) });
  };
  const unconfirmed = (body: string, group: ExtractedRequirement['group'], en: string, fr: string) => push({
    kind: 'other', value: body.trim(), need: 'not_specified', mandatory: false, group, unconfirmed: true, sourceText: body.trim(), reviewNote: { en, fr },
  });

  for (const raw of rawLines) {
    let line = raw.trim();
    if (!line) continue;
    const titleMatch = /^(?:role|title|poste)\s*:\s*(.+)$/i.exec(line);
    if (titleMatch && !title) { title = titleMatch[1].trim(); continue; }
    // Headings are context only; they never become requirements by themselves.
    if (!/^[-*•]/.test(line) && /^[A-Za-zÀ-ÿ &/]+:\s*$/.test(line)) continue;
    line = line.replace(/^[-*•]\s*/, '');
    if (RESTRICTED_LINE.test(line)) { ignored.push({ text: line, reason: 'restricted' }); continue; }
    const need: NeedLevel = /^(desirable|souhaitable|preferred|souhaité)\s*[:—–-]/i.test(line) ? 'desirable' : 'mandatory';
    const body = line.replace(NEED_PREFIX, '').trim();
    if (!body) continue;
    if (AMBIGUOUS.test(body)) {
      unconfirmed(body, 'experience', 'Ambiguous line: confirm a structured value and need level, or remove it.', 'Ligne ambiguë : confirmez une valeur structurée et un niveau, ou retirez-la.');
      continue;
    }
    const explicit = (label: RegExp) => {
      const m = label.exec(body);
      return m ? m[1].trim() : null;
    };
    let rest: string | null;
    if ((rest = explicit(/^(?:qualification|degree|diploma level)\s*[:—–-]\s*(.+)$/i))) {
      const raw = rest;
      const lvl = levelOf(raw) ?? (QUALIFICATION_LEVELS.some(([id]) => norm(id) === norm(raw)) ? norm(raw) : null);
      if (lvl) push({ kind: 'qualification', value: lvl, need, group: 'education' });
      else unconfirmed(body, 'education', 'Qualification level not recognised: confirm or remove.', 'Niveau de qualification non reconnu : confirmez ou retirez.');
      continue;
    }
    if ((rest = explicit(/^(?:field(?: of study)?|domaine(?: d’études)?)\s*[:—–-]\s*(.+)$/i))) { push({ kind: 'field', value: rest, need, group: 'education' }); continue; }
    if ((rest = explicit(/^(?:professional )?certification\s*[:—–-]\s*(.+)$/i))) { push({ kind: 'certification', value: rest, need, group: 'education' }); continue; }
    if ((rest = explicit(/^(?:relevant )?role\s*[:—–-]\s*(.+)$/i))) { push({ kind: 'role', value: rest, need, group: 'experience' }); continue; }
    if ((rest = explicit(/^(?:industry )?sector\s*[:—–-]\s*(.+)$/i))) { push({ kind: 'sector', value: rest, need, group: 'experience' }); continue; }
    if ((rest = explicit(/^(?:skill|competency|compétence)\s*[:—–-]\s*(.+)$/i))) { push({ kind: 'skill', value: rest, need, group: 'skills_languages' }); continue; }
    if ((rest = explicit(/^(?:project|assignment)\s*[:—–-]\s*(.+)$/i))) { push({ kind: 'project', value: rest, need, group: 'projects' }); continue; }
    if ((rest = explicit(/^contribution role\s*[:—–-]\s*(.+)$/i))) {
      const id = optionFromLine(rest, CONTRIBUTION_ROLE_OPTIONS);
      if (id) push({ kind: 'contribution_role', value: id, need, group: 'experience' });
      else unconfirmed(body, 'experience', 'Contribution role not recognised: choose a structured option or remove.', 'Rôle de contribution non reconnu : choisissez une option structurée ou retirez.');
      continue;
    }
    if ((rest = explicit(/^engagement(?: type)?\s*[:—–-]\s*(.+)$/i))) {
      const id = optionFromLine(rest, ENGAGEMENT_OPTIONS);
      if (id) push({ kind: 'engagement', value: id, need, group: 'availability' });
      else unconfirmed(body, 'availability', 'Engagement type not recognised: choose a structured option or remove.', 'Type d’engagement non reconnu : choisissez une option structurée ou retirez.');
      continue;
    }
    if ((rest = explicit(/^(?:availability|disponibilité)\s*[:—–-]\s*(.+)$/i))) {
      const id = optionFromLine(rest, AVAILABILITY_OPTIONS);
      if (id) push({ kind: 'availability', value: id, need, group: 'availability' });
      else unconfirmed(body, 'availability', 'Availability not recognised: choose a structured option or remove.', 'Disponibilité non reconnue : choisissez une option structurée ou retirez.');
      continue;
    }
    if ((rest = explicit(/^(?:available from|disponible à partir du)\s*[:—–-]\s*(.+)$/i))) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(rest)) push({ kind: 'available_from', value: rest, need, group: 'availability' });
      else unconfirmed(body, 'availability', 'Date not in YYYY-MM-DD form: confirm or remove.', 'Date non au format AAAA-MM-JJ : confirmez ou retirez.');
      continue;
    }
    if ((rest = explicit(/^(?:supporting )?evidence\s*[:—–-]\s*(.+)$/i))) {
      const id = optionFromLine(rest, EVIDENCE_OPTIONS);
      if (id) push({ kind: 'evidence', value: id, need, group: 'evidence' });
      else unconfirmed(body, 'evidence', 'Evidence type not recognised: choose a structured option or remove.', 'Type de justificatif non reconnu : choisissez une option structurée ou retirez.');
      continue;
    }
    if ((rest = explicit(/^verification(?: requirement)?\s*[:—–-]\s*(.+)$/i))) {
      const id = optionFromLine(rest, VERIFICATION_OPTIONS);
      if (id) push({ kind: 'verification', value: id, need, group: 'verification' });
      else unconfirmed(body, 'verification', 'Verification requirement not recognised: choose a structured option or remove.', 'Exigence de vérification non reconnue : choisissez une option structurée ou retirez.');
      continue;
    }
    const years = /(\d+(?:\.\d+)?)\s*(?:years?|ans?)\b/i.exec(body);
    if (years) {
      push({ kind: 'experience', value: years[1], need, group: 'experience' });
      continue;
    }
    const language = LANGUAGE_NAMES.find((l) => new RegExp(`\\b${l}\\b`, 'i').test(body));
    if (language) {
      const level = proficiencyFromLine(body);
      push({ kind: 'language', value: language, level, need, group: 'skills_languages' });
      continue;
    }
    const level = levelOf(body);
    if (level) {
      push({ kind: 'qualification', value: level, need, group: 'education' });
      const field = /(?:degree|diploma|licence|master|bachelor)\s+(?:in|en)\s+(.+)$/i.exec(body)?.[1]?.trim();
      if (field) push({ kind: 'field', value: field.replace(/[.;]+$/, ''), need, group: 'education' });
      continue;
    }
    if (/certifi|registered|registration|chartered/i.test(body)) {
      push({ kind: 'certification', value: body.replace(/[.;]+$/, ''), need, group: 'education' });
      continue;
    }
    unconfirmed(body, 'experience', 'Could not map this line to a structured field: confirm with a structured value or remove.', 'Impossible de rattacher cette ligne à un champ structuré : confirmez avec une valeur structurée ou retirez.');
  }
  return {
    title,
    requirements: requirements.map((r, i) => ({ ...r, id: `req-${i + 1}` })),
    ignored,
  };
}
