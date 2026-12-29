/**
 * The one opportunity engine for employers and recruitment agencies. Publication, matching,
 * applications and manual shortlisting are free. Evaluation reuses the assignment engine.
 *
 * Matching reads only what the public may read, never private passports or records. A person's view
 * of a posting is `publicPosting`: it never carries the client of a confidential posting.
 */
import type { DemoState, InstitutionalPermission, PersonaId } from './types';
import type {
  Application, ApplicationStatus, OpportunityState, OpportunityType, Posting, PostingInput,
  QualificationLevel, Requirement, RequirementKind, WorkArrangement,
} from './opportunityTypes';
import { createIndependentAssignment, findBidderAssignment, firmCan, getBidderState, isOpen, listSaved, shortlistCandidate, teamPlan, type BidderResult } from './bidder';
import { confidentialNames, getAgencyState, offerOpportunity } from './agency';
import { findAssignment, getActiveRubric, getEvaluationState, latestAnsweredShare, recordStamp } from './evaluation';
import { isPartnerAccessSuspended } from './operatorExtended';
import { addManualDocumentText } from './documentIntake';
import { approveTeamRequirements, draftTeamRequirements } from './teamEvaluation';
import { parseTeamRequirements } from './teamTor';
import { isEmployer, isRecruitmentAgency } from './permissions';
import { has, norm, reveals } from './textMatch';
import { isListedPublicly } from './passportPublic';
import { projectPublicPassport, type PublicPassportDetail } from './projections';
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
export const REQUIREMENT_KINDS: [RequirementKind, string, string][] = [
  ['qualification', 'Qualification level', 'Niveau de qualification'], ['field', 'Field of study', 'Domaine d’études'],
  ['certification', 'Professional certification', 'Certification professionnelle'], ['role', 'Relevant role', 'Poste pertinent'],
  ['experience', 'Minimum years of experience', 'Années d’expérience minimales'], ['sector', 'Industry sector', 'Secteur d’activité'],
  ['skill', 'Skill', 'Compétence'], ['language', 'Language', 'Langue'], ['availability', 'Availability', 'Disponibilité'],
];
export const QUALIFICATION_LEVELS: [QualificationLevel, string, string][] = [
  ['certificate', 'Certificate', 'Certificat'], ['diploma', 'Diploma', 'Diplôme'], ['bachelor', 'Bachelor’s degree', 'Licence'], ['master', 'Master’s degree', 'Master'], ['doctorate', 'Doctorate', 'Doctorat'],
];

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
    ...input.requirements.flatMap((r) => [r.value, r.level]), ...assignmentTitles(state, input.assignmentId),
  ], input.assignmentId);

const serving = (state: DemoState, assignmentId: string, clientId: string) =>
  ({ [assignmentId]: clientId, ...getOpportunityState(state).assignmentClients });

const masking = (state: DemoState, assignmentId: string) => [...new Set([...(getOpportunityState(state).confidentialAssignments ?? []), assignmentId])];

function problem(state: DemoState, orgId: string, input: PostingInput, publishing: boolean): string | null {
  if (!input.title.trim()) return 'posting_title_required';
  if (namesClient(state, orgId, input)) return 'posting_names_client';
  if (input.clientId && input.assignmentId && !assignmentFitsClient(state, orgId, input.clientId, input.assignmentId)) return 'assignment_client_mismatch';
  if (!publishing) return null;
  if (!input.description.trim() || !input.closingDate || (!input.country && input.arrangement !== 'remote')) return 'posting_fields_required';
  if (!input.requirements.some((r) => r.value.trim())) return 'posting_requirement_required';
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
    requirements: input.requirements.filter((r) => r.value.trim()).map((r, i) => ({ ...r, id: `req-${i + 1}`, value: r.value.trim() })),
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
    ? { ...existing, ...next }
    : { ...next, id: newId('post'), orgId, status: 'draft', createdAt: state.currentReferenceDate, createdByPersonId: actor };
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
  const { clientId: _c, clientAuthorised: _a, assignmentId: _s, confidential, network: _n, status: _st, createdByPersonId: _by, createdAt: _at, publishedAt: _pa, closedAt: _ca, ...shown } = p;
  const agency = isRecruitmentAgency(state, p.orgId);
  return {
    ...shown,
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
const taking = (state: DemoState, p: Posting) => postingStanding(state, p) === 'open' && !isPartnerAccessSuspended(state, p.orgId);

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

export type RequirementStatus = 'confirmed' | 'declared' | 'unknown';
export interface RequirementMatch { requirement: Requirement; status: RequirementStatus; evidence?: string }


const LEVELS: [QualificationLevel, RegExp][] = [
  ['doctorate', /\b(phd|doctorate|doctorat|doctor of)\b/i], ['master', /\b(master|msc|mba)\b/i],
  ['bachelor', /\b(bachelor|bsc|ba|licence)\b/i], ['diploma', /\b(diploma|diplome)\b/i], ['certificate', /\b(certificate|certificat)\b/i],
];
const rank = (level: string) => QUALIFICATION_LEVELS.findIndex(([id]) => id === level);
/** The passport records no level field, so it is read from the award's title and nothing else. */
const levelOf = (title: string) => LEVELS.find(([, re]) => re.test(norm(title)))?.[0];

function matchOne(view: PublicPassportDetail, r: Requirement): RequirementMatch {
  const found = (evidence: string, confirmed = false): RequirementMatch => ({ requirement: r, status: confirmed ? 'confirmed' : 'declared', evidence });
  const unknown: RequirementMatch = { requirement: r, status: 'unknown' };
  // An institution's own issue or confirmation is the only thing called confirmed.
  const awards = [
    ...view.credentials.filter((c) => c.validity !== 'revoked' && c.validity !== 'expired' && c.studyStatus !== 'in_progress')
      .map((c) => ({ title: c.title, field: '', professional: c.category === 'professional', confirmed: c.standing?.startsWith('institution_') ?? false })),
    ...view.qualifications.filter((q) => !q.validity && q.status !== 'in_progress')
      .map((q) => ({ title: q.title, field: q.field, professional: q.kind === 'professional', confirmed: q.trust === 'organisation_confirmed' })),
  ];
  // Where several awards satisfy it, a confirmed one is the one reported.
  const best = (list: typeof awards) => [...list].sort((a, b) => Number(b.confirmed) - Number(a.confirmed))[0];
  const versions = view.records.map((x) => ({ ...x.activeVersion, confirmed: x.trust === 'organisation_confirmed' }));
  switch (r.kind) {
    case 'skill': {
      const skill = view.skills.find((s) => norm(s) === norm(r.value));
      return skill ? found(skill) : unknown;
    }
    case 'qualification': {
      const a = best(awards.filter((x) => !x.professional && levelOf(x.title) && rank(levelOf(x.title)!) >= rank(r.value)));
      return a ? found(a.title, a.confirmed) : unknown;
    }
    case 'field': {
      const a = best(awards.filter((x) => has(`${x.title} ${x.field}`, r.value)));
      return a ? found(a.title, a.confirmed) : unknown;
    }
    case 'certification': {
      const a = best(awards.filter((x) => x.professional && has(x.title, r.value)));
      return a ? found(a.title, a.confirmed) : unknown;
    }
    case 'role': {
      const v = versions.find((x) => has(x.roleTitle, r.value));
      return v ? found(v.roleTitle, v.confirmed) : unknown;
    }
    case 'sector': {
      const sector = [view.sectorEn, view.sectorFr, ...versions.map((v) => v.sector)].find((s) => s && has(s, r.value));
      return sector ? found(sector) : unknown;
    }
    case 'language': {
      const l = view.languages.find((x) => norm(x.name) === norm(r.value));
      return l ? found([l.name, l.proficiency].filter(Boolean).join(' · ')) : unknown;
    }
    case 'experience':
      // Fewer public months never proves less experience: other records may be private.
      return view.uniqueMonths >= Number(r.value) * 12 ? found(`${view.uniqueMonths}`) : unknown;
    case 'availability':
      return view.availability === r.value ? found(view.availability) : unknown;
  }
}

export interface Relevance { matches: RequirementMatch[]; allMandatoryShown: boolean }

/** Kinds that say something about the work. Availability or years alone never make a recommendation. */
const SUBSTANTIVE: RequirementKind[] = ['skill', 'qualification', 'field', 'certification', 'role', 'sector'];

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
  const matches = requirements.map((r) => matchOne(view, r));
  if (!matches.some((m) => m.status !== 'unknown' && SUBSTANTIVE.includes(m.requirement.kind))) return null;
  return { matches, allMandatoryShown: matches.every((m) => !m.requirement.mandatory || m.status !== 'unknown') };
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

/** The posting's requirements written as the job description the assignment engine reads. */
export function requirementsText(p: Pick<Posting, 'title' | 'description' | 'requirements'>): string {
  const line = (r: Requirement) => {
    const must = r.mandatory ? 'Mandatory' : 'Desirable';
    const level = QUALIFICATION_LEVELS.find(([id]) => id === r.value)?.[1];
    const text = r.kind === 'experience' ? `At least ${r.value} years of relevant experience`
      : r.kind === 'qualification' ? `${level ?? r.value} or higher`
      : r.kind === 'field' ? `Qualification in ${r.value}`
      : r.kind === 'skill' ? `Demonstrated skill in ${r.value}`
      : r.kind === 'language' ? `${r.value} language${r.level ? ` (${r.level})` : ''}`
      : `${REQUIREMENT_KINDS.find(([id]) => id === r.kind)![1]}: ${r.value}`;
    return `- ${must}: ${text}`;
  };
  const of = (kinds: RequirementKind[]) => p.requirements.filter((r) => kinds.includes(r.kind)).map(line);
  const section = (name: string, lines: string[]) => (lines.length ? [`${name}:`, ...lines] : []);
  return ['Section 4 Position', '', `Role: ${p.title}`,
    ...section('Qualifications', of(['qualification', 'field', 'certification'])),
    ...section('Experience', of(['experience', 'role', 'sector', 'skill', 'language', 'availability']))].join('\n');
}

/**
 * Chargeable: structured evaluation of shortlisted applicants. No unit is deducted in the prototype.
 * The applicants move into a recruitment assignment with exactly what they chose to share.
 */
export function activateEvaluation(
  state: DemoState, actor: PersonaId, postingId: string,
  input: { assignmentId?: string; deadline?: string }
): Result {
  const p = findPosting(state, postingId);
  if (!p || actor === 'visitor' || !['services.authorise', 'assignments.manage', 'shortlist.manage', 'applications.review'].every((x) => publisherCan(state, actor, p.orgId, x as InstitutionalPermission))) return fail(state, 'institutional_permission_required');
  const waiting = getOpportunityState(state).applications.filter((a) => a.postingId === postingId && a.status === 'shortlisted' && !a.assignmentId);
  if (!waiting.length) return fail(state, 'nothing_to_evaluate');
  let next = state;
  let assignmentId = input.assignmentId || p.assignmentId;
  if (!assignmentId) {
    // Creating the assignment approves these requirements as its rubric.
    if (!['tor.manage', 'rubric.edit', 'rubric.approve'].every((x) => publisherCan(state, actor, p.orgId, x as InstitutionalPermission))) return fail(state, 'institutional_permission_required');
    const client = clientOf(state, p);
    const publisher = state.organisations.find((o) => o.id === p.orgId)!;
    const made = createIndependentAssignment(next, actor, {
      orgId: p.orgId, title: p.title, clientName: client?.name ?? publisher.name,
      clientOrgId: client ? client.clientOrgId : p.orgId, deadline: input.deadline || p.closingDate,
    });
    if (made.error) return made;
    assignmentId = (made.data as { assignmentId: string }).assignmentId;
    const doc = addManualDocumentText(made.nextState, actor, assignmentId, { name: `Opportunity_${p.id}.txt`, category: 'tor', text: requirementsText(p) });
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
  return ok(editPosting(next, postingId, { assignmentId }), { assignmentId, moved: waiting.length });
}

/** Where an applicant on an assignment came from, kept beside the evaluation. */
export const assignmentOrigins = (state: DemoState, actor: PersonaId, assignmentId: string) => {
  const meta = findBidderAssignment(state, actor, assignmentId);
  if (!meta || !publisherCan(state, actor, meta.orgId, 'applications.review')) return [];
  return getOpportunityState(state).applications.filter((a) => a.assignmentId === assignmentId && a.orgId === meta.orgId)
    .map((a) => ({ applicationId: a.id, personId: a.personId, postingId: a.postingId, title: findPosting(state, a.postingId)?.title ?? '', consentAt: a.consentAt, withdrawn: a.status === 'withdrawn' }));
};

// ---------- Job description intake (synthetic extraction) ----------

export const SAMPLE_OPPORTUNITY_JD = `Role: Monitoring and Reporting Officer
Qualifications:
- Mandatory: Bachelor degree in Communications
Experience:
- Mandatory: At least 3 years of experience in grant reporting
- Mandatory: Skill: Grant Reporting
- Desirable: Skill: Community Outreach
- Desirable: French language`;

const LANGUAGE_NAMES = ['English', 'French', 'Kirundi', 'Kinyarwanda', 'Swahili'];

/** A first reading of pasted or uploaded text. The publisher reviews and amends it before publishing. */
export function extractRequirements(text: string): { title: string; requirements: Requirement[] } {
  const title = (/^\s*(?:role|title|poste)\s*:\s*(.+)$/im.exec(text)?.[1] ?? '').trim();
  const role = parseTeamRequirements(text, 'posting').roles[0];
  const lines = role?.criteria.map((c) => c.text) ?? [];
  const source = text.split('\n').filter((l) => /^\s*[-*•]/.test(l));
  const requirements = (source.length ? source : lines).map((raw, i): Requirement => {
    const mandatory = !/desirable|souhaitable/i.test(raw);
    const body = raw.replace(/^\s*[-*•]\s*/, '').replace(/^(mandatory|desirable|obligatoire|souhaitable)\s*:\s*/i, '').trim();
    const make = (kind: RequirementKind, value: string): Requirement => ({ id: `req-${i + 1}`, kind, value, mandatory });
    const years = /(\d+)\s*(?:years|ans)/i.exec(body);
    if (years) return make('experience', years[1]);
    const language = LANGUAGE_NAMES.find((l) => has(body, l));
    if (language) return make('language', language);
    const skill = /^(?:skill|compétence)\s*:\s*(.+)$/i.exec(body);
    if (skill) return make('skill', skill[1]);
    const level = levelOf(body);
    if (level) return make('qualification', level);
    if (/certifi|registered|registration/i.test(body)) return make('certification', body);
    return make('skill', body);
  });
  // "Bachelor degree in X" also names the field.
  for (const raw of source) {
    const field = /(?:degree|licence)\s+in\s+(.+)$/i.exec(raw)?.[1]?.trim();
    if (field) requirements.push({ id: `req-${requirements.length + 1}`, kind: 'field', value: field, mandatory: !/desirable|souhaitable/i.test(raw) });
  }
  return { title, requirements };
}
