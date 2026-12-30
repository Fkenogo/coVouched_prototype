/**
 * What a recruitment agency has that a consulting firm does not: representation accepted by the
 * individual, clients, offers, permission to present, and bulk import. Matching, CV drafts,
 * shortlisting and evaluation are the shared engine in `bidder.ts`.
 *
 * Representation grants no editing, verification or sharing authority. Nothing here writes to a
 * person's Work Passport, and nothing here makes the agency a verifier.
 */
import { reveals } from './textMatch';
import type { DemoState, InstitutionalPermission, PersonaId, Language } from './types';
import type { AgencyState, AgencyClient, ClientReport, ImportBatch, ImportItem, Representation } from './agencyTypes';
import type { CvProfile } from './bidderTypes';
import { candidateSource, findBidderAssignment, firmCan, firmView, getBidderState, saveCvDraft, sendClaimInvitation, type BidderResult } from './bidder';
import { findAssignment } from './evaluation';
import { isRecruitmentAgency } from './permissions';
import { isListedPublicly, listedPerson } from './passportPublic';

type Id = Exclude<PersonaId, 'visitor'>;
const fail = (state: DemoState, error: string): BidderResult => ({ nextState: state, error });
const ok = (nextState: DemoState, data?: unknown): BidderResult => ({ nextState, data });

const EMPTY: AgencyState = { representations: [], clients: [], opportunities: [], presentations: [], recommendations: [], clientReports: [], batches: [] };
export const getAgencyState = (state: DemoState): AgencyState => state.agency ?? EMPTY;
const put = (state: DemoState, patch: Partial<AgencyState>): DemoState => ({ ...state, agency: { ...getAgencyState(state), ...patch } });
// Random, so that removing a record can never hand its id to a later one.
const newId = (prefix: string) => `${prefix}-${Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('')}`;

export const agencyCan = (state: DemoState, actor: PersonaId, orgId: string, ...permissions: InstitutionalPermission[]) =>
  isRecruitmentAgency(state, orgId) && firmCan(state, actor, orgId, ...permissions);

/** Anyone who may work with the talent database may read who is in it. */
export const canSeeTalent = (state: DemoState, actor: PersonaId, orgId: string) =>
  agencyCan(state, actor, orgId, 'talent.manage', 'representation.manage', 'discovery.search', 'shortlist.manage', 'passports.intake');

export const hasOwnAccount = (state: DemoState, personId: Id) =>
  Boolean(state.people[personId]) && state.passports.some((p) => p.ownerId === personId && p.status === 'active') &&
  !getBidderState(state).drafts.some((d) => d.id === personId && d.status !== 'claimed');

// ---------- Representation ----------

export const listRepresentations = (state: DemoState, actor: PersonaId, orgId: string) =>
  canSeeTalent(state, actor, orgId) ? getAgencyState(state).representations.filter((r) => r.orgId === orgId) : [];

export const liveRepresentation = (state: DemoState, orgId: string, personId: Id) =>
  getAgencyState(state).representations.find((r) => r.orgId === orgId && r.personId === personId && (r.status === 'pending' || r.status === 'active'));

export const isRepresented = (state: DemoState, orgId: string, personId: Id) => liveRepresentation(state, orgId, personId)?.status === 'active';

export function requestRepresentation(state: DemoState, actor: PersonaId, orgId: string, personId: Id, message = ''): BidderResult {
  if (actor === 'visitor' || !agencyCan(state, actor, orgId, 'representation.manage')) return fail(state, 'institutional_permission_required');
  if (personId === actor) return fail(state, 'representation_self');
  if (liveRepresentation(state, orgId, personId)) return fail(state, 'representation_exists');
  // A request reaches only an account holder the agency can already see. It never reveals a private passport.
  const source = candidateSource(firmView(state, orgId), orgId, personId);
  const claimedFromUs = getBidderState(state).drafts.some((d) => d.id === personId && d.orgId === orgId && d.status === 'claimed');
  const saved = state.partnerShortlists.some((s) => s.partnerOrgId === orgId && s.ownerId === personId);
  const formerly = getAgencyState(state).representations.some((r) => r.orgId === orgId && r.personId === personId);
  if (!hasOwnAccount(state, personId) || !(source === 'public' || source === 'shared' || claimedFromUs || saved || formerly)) return fail(state, 'passport_not_available');
  const all = getAgencyState(state).representations;
  const entry: Representation = { id: newId('rep'), orgId, personId, status: 'pending', message: message.trim(), requestedAt: state.currentReferenceDate, requestedByPersonId: actor };
  return ok(put(state, { representations: [...all, entry] }), { representationId: entry.id });
}

/** Only the Work Passport owner can accept or decline. */
export function respondToRepresentation(state: DemoState, actor: PersonaId, id: string, accept: boolean): BidderResult {
  const found = getAgencyState(state).representations.find((r) => r.id === id);
  if (!found || found.personId !== actor) return fail(state, 'representation_owner_only');
  if (found.status !== 'pending') return fail(state, 'stage_not_allowed');
  return ok(put(state, { representations: getAgencyState(state).representations.map((r) => (r.id === id ? { ...r, status: accept ? 'active' : 'declined', respondedAt: state.currentReferenceDate } : r)) }));
}

/** Either side may end it. Offers awaiting a reply close and permissions to present are withdrawn. */
export function endRepresentation(state: DemoState, actor: PersonaId, id: string): BidderResult {
  const a = getAgencyState(state);
  const found = a.representations.find((r) => r.id === id);
  if (!found || (found.status !== 'active' && found.status !== 'pending')) return fail(state, 'stage_not_allowed');
  const own = found.personId === actor;
  if (!own && !agencyCan(state, actor, found.orgId, 'representation.manage')) return fail(state, 'institutional_permission_required');
  const at = state.currentReferenceDate;
  const theirs = (x: { orgId: string; personId: Id }) => x.orgId === found.orgId && x.personId === found.personId;
  return ok(put(state, {
    representations: a.representations.map((r) => (r.id === id ? { ...r, status: 'ended', endedAt: at, endedBy: own ? 'individual' : 'agency' } : r)),
    opportunities: a.opportunities.filter((o) => !(theirs(o) && o.status === 'awaiting')),
    presentations: a.presentations.map((p) => (theirs(p) && (p.status === 'granted' || p.status === 'awaiting') ? { ...p, status: 'withdrawn', respondedAt: at } : p)),
  }));
}

export const myRepresentations = (state: DemoState, holder: PersonaId) => getAgencyState(state).representations.filter((r) => r.personId === holder);
export const myAgencyOpportunities = (state: DemoState, holder: PersonaId) => getAgencyState(state).opportunities.filter((o) => o.personId === holder);
export const myPresentations = (state: DemoState, holder: PersonaId) => getAgencyState(state).presentations.filter((p) => p.personId === holder);
export const pendingAgencyCount = (state: DemoState, holder: PersonaId) =>
  myRepresentations(state, holder).filter((r) => r.status === 'pending').length +
  myAgencyOpportunities(state, holder).filter((o) => o.status === 'awaiting').length +
  myPresentations(state, holder).filter((p) => p.status === 'awaiting').length;

/** The earlier partner drafts may be changed only by members who may take in passports. */
export function mayEditPartnerDraft(state: DemoState, actor: PersonaId, draftId: string): boolean {
  const draft = state.partnerDrafts.find((d) => d.id === draftId);
  return Boolean(draft && agencyCan(state, actor, draft.partnerOrgId, 'passports.intake'));
}

// ---------- Opportunities ----------

/**
 * The client name as a candidate may read it: empty where the assignment serves a confidential
 * opportunity. The application link is checked too, so re-pointing a posting does not unmask it.
 */
export function clientShownToCandidate(state: DemoState, assignmentId: string, name: string): string {
  const hub = state.opportunityHub;
  const linked = new Set(hub?.applications.filter((a) => a.assignmentId === assignmentId).map((a) => a.postingId));
  if (hub?.confidentialAssignments?.includes(assignmentId)) return '';
  return hub?.postings.some((p) => p.confidential && (p.assignmentId === assignmentId || linked.has(p.id))) ? '' : name;
}

/** Every name a masked client goes by here: today's record, and the name an assignment was opened under. */
export function confidentialNames(state: DemoState, orgId: string, clientId: string | undefined, assignmentId: string | undefined): string[] {
  const hub = state.opportunityHub;
  const linked = new Set(hub?.applications.filter((a) => assignmentId && a.assignmentId === assignmentId).map((a) => a.postingId));
  const ids = new Set([clientId, ...(hub?.postings.filter((p) => p.orgId === orgId && p.confidential && ((assignmentId && p.assignmentId === assignmentId) || linked.has(p.id))).map((p) => p.clientId) ?? [])]);
  const meta = getBidderState(state).assignments.find((a) => a.id === assignmentId && a.orgId === orgId);
  return [
    ...(meta ? [meta.clientName] : []),
    ...getAgencyState(state).clients.filter((c) => c.orgId === orgId && (ids.has(c.id) || (meta?.clientOrgId && c.clientOrgId === meta.clientOrgId))).map((c) => c.name),
  ];
}

export const listAgencyOpportunities = (state: DemoState, actor: PersonaId, orgId: string) =>
  agencyCan(state, actor, orgId, 'clarification.request', 'representation.manage', 'shortlist.manage') ? getAgencyState(state).opportunities.filter((o) => o.orgId === orgId) : [];

export function offerOpportunity(
  state: DemoState, actor: PersonaId, orgId: string, personIds: Id[],
  input: { title: string; clientName: string; message: string; assignmentId?: string; postingId?: string }
): BidderResult {
  if (actor === 'visitor' || !agencyCan(state, actor, orgId, 'clarification.request')) return fail(state, 'institutional_permission_required');
  if (!personIds.length || !input.title.trim() || !input.message.trim()) return fail(state, 'request_fields_required');
  if (personIds.some((id) => !isRepresented(state, orgId, id))) return fail(state, 'representation_required');
  // An offer can only point to this organisation's own open opportunity.
  const posting = state.opportunityHub?.postings.find((p) => p.id === input.postingId && p.orgId === orgId && p.status === 'published' && p.closingDate >= state.currentReferenceDate);
  if (input.postingId && !posting) return fail(state, 'posting_not_available');
  // A confidential client is never named to a candidate, whichever way the offer is made.
  const masked = Boolean(posting?.confidential) || Boolean(input.assignmentId && !clientShownToCandidate(state, input.assignmentId, 'shown'));
  if (masked && [input.title, input.message].some((t) => confidentialNames(state, orgId, posting?.clientId, input.assignmentId).some((n) => reveals(t, n)))) return fail(state, 'posting_names_client');
  const clientName = masked ? '' : input.clientName.trim();
  const all = [...getAgencyState(state).opportunities];
  for (const personId of personIds) {
    if (all.some((o) => o.orgId === orgId && o.personId === personId && (input.postingId ? o.postingId === input.postingId : o.title === input.title.trim()) && o.status === 'awaiting')) continue;
    all.push({
      id: newId('opp'), orgId, personId, title: input.title.trim(), clientName, message: input.message.trim(),
      assignmentId: input.assignmentId, postingId: input.postingId, status: 'awaiting', sentAt: state.currentReferenceDate, sentByPersonId: actor,
    });
  }
  return ok(put(state, { opportunities: all }));
}

export function respondToOpportunity(state: DemoState, actor: PersonaId, id: string, interested: boolean): BidderResult {
  const found = getAgencyState(state).opportunities.find((o) => o.id === id);
  if (!found || found.personId !== actor) return fail(state, 'representation_owner_only');
  if (found.status !== 'awaiting' || !isRepresented(state, found.orgId, found.personId)) return fail(state, 'stage_not_allowed');
  return ok(put(state, { opportunities: getAgencyState(state).opportunities.map((o) => (o.id === id ? { ...o, status: interested ? 'interested' : 'declined', respondedAt: state.currentReferenceDate } : o)) }));
}

// ---------- Clients ----------

export const listClients = (state: DemoState, actor: PersonaId, orgId: string) =>
  agencyCan(state, actor, orgId, 'clients.manage', 'assignments.manage', 'reports.view') ? getAgencyState(state).clients.filter((c) => c.orgId === orgId) : [];

export function saveClient(state: DemoState, actor: PersonaId, orgId: string, input: Omit<AgencyClient, 'id' | 'orgId'> & { id?: string }): BidderResult {
  if (!agencyCan(state, actor, orgId, 'clients.manage')) return fail(state, 'institutional_permission_required');
  const name = input.name.trim();
  if (!name) return fail(state, 'name_required');
  const all = getAgencyState(state).clients;
  if (all.some((c) => c.orgId === orgId && c.id !== input.id && c.name.toLowerCase() === name.toLowerCase())) return fail(state, 'client_exists');
  if (input.id && !all.some((c) => c.id === input.id && c.orgId === orgId)) return fail(state, 'institutional_permission_required');
  // A renamed client loses the old organisation link.
  const previous = all.find((c) => c.id === input.id);
  const clientOrgId = (previous && previous.name.toLowerCase() !== name.toLowerCase() ? undefined : input.clientOrgId) ?? state.organisations.find((o) => o.name.toLowerCase() === name.toLowerCase())?.id;
  const client: AgencyClient = { ...input, name, clientOrgId, id: input.id ?? newId('client'), orgId };
  return ok(put(state, { clients: input.id ? all.map((c) => (c.id === input.id ? client : c)) : [...all, client] }));
}

// ---------- Presentation consent, recommendation and client report ----------

const onShortlist = (state: DemoState, assignmentId: string, personId: Id) =>
  (findAssignment(state, assignmentId)?.shortlist ?? []).some((e) => e.personId === personId && e.status !== 'withdrawn');

export const presentationFor = (state: DemoState, assignmentId: string, personId: Id) =>
  getAgencyState(state).presentations.filter((p) => p.assignmentId === assignmentId && p.personId === personId).at(-1);

export function requestPresentation(state: DemoState, actor: PersonaId, assignmentId: string, personId: Id): BidderResult {
  const meta = findBidderAssignment(state, actor, assignmentId);
  if (!meta || !agencyCan(state, actor, meta.orgId, 'clarification.request', 'share.client')) return fail(state, 'institutional_permission_required');
  if (closed(meta.stage)) return fail(state, 'assignment_closed');
  if (!onShortlist(state, assignmentId, personId)) return fail(state, 'shortlist_first');
  if (!hasOwnAccount(state, personId)) return fail(state, 'claim_required');
  const current = presentationFor(state, assignmentId, personId);
  if (current?.status === 'awaiting' || current?.status === 'granted') return fail(state, 'already_requested');
  const context = presentationContext(state, meta, assignmentId);
  const all = getAgencyState(state).presentations;
  return ok(put(state, { presentations: [...all, {
    id: newId('pres'), orgId: meta.orgId, assignmentId, personId, status: 'awaiting', requestedAt: state.currentReferenceDate,
    requestedByPersonId: actor as Id, ...context, consentScope: 'present_to_recipient' as const,
  }] }));
}

/** The recipient and opportunity the individual is asked to consent to, fixed when requested. */
function presentationContext(state: DemoState, meta: NonNullable<ReturnType<typeof findBidderAssignment>>, assignmentId: string) {
  const hub = state.opportunityHub;
  const posting = hub?.postings.find((p) => p.orgId === meta.orgId && p.assignmentId === assignmentId)
    ?? hub?.postings.find((p) => p.orgId === meta.orgId && hub.applications.some((a) => a.assignmentId === assignmentId && a.postingId === p.id));
  const client = posting?.clientId ? getAgencyState(state).clients.find((c) => c.id === posting.clientId && c.orgId === meta.orgId) : undefined;
  const fallbackName = client?.name ?? meta.clientName;
  const masked = Boolean(posting?.confidential) || Boolean(hub?.confidentialAssignments?.includes(assignmentId))
    || Boolean(fallbackName && clientShownToCandidate(state, assignmentId, fallbackName) === '');
  const assignment = findAssignment(state, assignmentId);
  return {
    recipientName: masked ? '' : fallbackName,
    recipientConfidential: masked,
    postingId: posting?.id,
    opportunityTitle: posting?.title ?? '',
    assignmentTitleEn: assignment?.titleEn ?? '',
    assignmentTitleFr: assignment?.titleFr ?? '',
  };
}

/** The individual grants, declines or later withdraws permission to be presented. */
export function respondToPresentation(state: DemoState, actor: PersonaId, id: string, status: 'granted' | 'declined' | 'withdrawn'): BidderResult {
  const found = getAgencyState(state).presentations.find((p) => p.id === id);
  if (!found || found.personId !== actor) return fail(state, 'representation_owner_only');
  if (status === 'withdrawn' ? found.status !== 'granted' : found.status !== 'awaiting') return fail(state, 'stage_not_allowed');
  return ok(put(state, { presentations: getAgencyState(state).presentations.map((p) => (p.id === id ? { ...p, status, respondedAt: state.currentReferenceDate } : p)) }));
}

export const recommendationFor = (state: DemoState, assignmentId: string, personId: Id) =>
  getAgencyState(state).recommendations.find((r) => r.assignmentId === assignmentId && r.personId === personId);

/** A recommendation to the client. It is not a hiring decision. */
export function setRecommended(state: DemoState, actor: PersonaId, assignmentId: string, personId: Id, note: string | null): BidderResult {
  const meta = findBidderAssignment(state, actor, assignmentId);
  if (!meta || actor === 'visitor' || !agencyCan(state, actor, meta.orgId, 'shortlist.manage')) return fail(state, 'institutional_permission_required');
  if (closed(meta.stage)) return fail(state, 'assignment_closed');
  if (note !== null && !onShortlist(state, assignmentId, personId)) return fail(state, 'shortlist_first');
  const rest = getAgencyState(state).recommendations.filter((r) => !(r.assignmentId === assignmentId && r.personId === personId));
  return ok(put(state, { recommendations: note === null ? rest : [...rest, { assignmentId, personId, note: note.trim(), byPersonId: actor, at: state.currentReferenceDate }] }));
}

/** Came only through applications that have all been withdrawn. */
const withdrewApplication = (state: DemoState, assignmentId: string, personId: Id) => {
  const own = state.opportunityHub?.applications.filter((a) => a.assignmentId === assignmentId && a.personId === personId) ?? [];
  return own.length > 0 && own.every((a) => a.status === 'withdrawn');
};

/** Recommended, still shortlisted, permission granted now and no withdrawn application. */
export const presentable = (state: DemoState, assignmentId: string): Id[] =>
  getAgencyState(state).recommendations
    .filter((r) => r.assignmentId === assignmentId && !withdrewApplication(state, assignmentId, r.personId) && onShortlist(state, assignmentId, r.personId) && presentationFor(state, assignmentId, r.personId)?.status === 'granted')
    .map((r) => r.personId);

export const listClientReports = (state: DemoState, actor: PersonaId, assignmentId: string) => {
  const meta = findBidderAssignment(state, actor, assignmentId);
  if (!meta || !agencyCan(state, actor, meta.orgId, 'reports.view')) return [];
  // A report that is out of date keeps its history entry but no longer shows its contents.
  return getAgencyState(state).clientReports
    .filter((r) => r.assignmentId === assignmentId)
    .map((r) => (reportProblem(state, r) ? { ...r, content: '' } : r));
};

/** Why a stored report may no longer be read or released: a permission or a record's visibility changed. */
function reportProblem(state: DemoState, report: ClientReport): string | null {
  if (report.people.some((p) => presentationFor(state, report.assignmentId, p)?.status !== 'granted')) return 'permission_withdrawn';
  // Removed from the shortlist or no longer recommended.
  const current = presentable(state, report.assignmentId);
  if (report.people.some((p) => !current.includes(p))) return 'report_out_of_date';
  const meta = getBidderState(state).assignments.find((a) => a.id === report.assignmentId);
  return meta && reportText(state, report.assignmentId, meta.clientName, report.people, report.lang) === report.content ? null : 'report_out_of_date';
}

const closed = (stage: string) => stage === 'completed' || stage === 'archived';

function reportText(state: DemoState, assignmentId: string, clientName: string, people: Id[], lang: Language) {
  const t = (en: string, fr: string) => (lang === 'fr' ? fr : en);
  const assignment = findAssignment(state, assignmentId)!;
  const lines = [`# ${t('Candidate recommendations', 'Recommandations de candidats')}: ${t(assignment.titleEn, assignment.titleFr)}`, `${t('Client', 'Client')}: ${clientName}`, `Date: ${state.currentReferenceDate}`, '',
    t('Synthetic data. A recommendation is not a hiring decision. Self-declared information has not been verified.', 'Données fictives. Une recommandation n’est pas une décision d’embauche. Les informations déclarées n’ont pas été vérifiées.'), ''];
  for (const id of people) {
    // Only a published headline may reach a client.
    const person = listedPerson(state, state.people[id]);
    const headline = t(person.headlineEn, person.headlineFr || person.headlineEn);
    lines.push(`## ${person.fullName}`, ...(headline ? [headline] : []));
    const note = recommendationFor(state, assignmentId, id)?.note;
    if (note) lines.push(`${t('Agency note', 'Note de l’agence')}: ${note}`);
    // Only what the public may read. Representation and permission to present open no private evidence.
    const records = isListedPublicly(state, id) ? state.workRecords.filter((r) => r.ownerId === id && r.visibility === 'public') : [];
    for (const r of records) {
      const v = r.versions.find((x) => x.versionId === r.activeVersionId) ?? r.versions.at(-1)!;
      const confirmed = state.attestations.some((t) => t.recordId === r.id && t.versionId === v.versionId && t.status === 'confirmed');
      lines.push(`- ${v.roleTitle}, ${v.organisationName} (${confirmed ? t('independently confirmed', 'confirmé par un tiers') : t('self-declared', 'déclaré')})`);
    }
    if (!records.length) lines.push(t('- No public work record. Private evidence is not included.', '- Aucune expérience publique. Les justificatifs privés ne sont pas inclus.'));
    lines.push('');
  }
  return lines.join('\n');
}

export function createClientReport(state: DemoState, actor: PersonaId, assignmentId: string): BidderResult {
  const meta = findBidderAssignment(state, actor, assignmentId);
  if (!meta || actor === 'visitor' || !agencyCan(state, actor, meta.orgId, 'report.create')) return fail(state, 'institutional_permission_required');
  if (closed(meta.stage)) return fail(state, 'assignment_closed');
  const people = presentable(state, assignmentId);
  if (!people.length) return fail(state, 'nothing_presentable');
  const all = getAgencyState(state).clientReports;
  const version = all.filter((r) => r.assignmentId === assignmentId).length + 1;
  return ok(put(state, { clientReports: [...all, { id: newId('crep'), orgId: meta.orgId, assignmentId, version, createdAt: state.currentReferenceDate, createdByPersonId: actor, content: reportText(state, assignmentId, meta.clientName, people, state.language), lang: state.language, people }] }));
}

/** Sharing and export both re-check that everyone named still permits it. */
export function releaseClientReport(state: DemoState, actor: PersonaId, id: string, how: 'share' | 'export'): BidderResult {
  const report = getAgencyState(state).clientReports.find((r) => r.id === id);
  if (how === 'export' && report && !agencyCan(state, actor, report.orgId, 'reports.view')) return fail(state, 'institutional_permission_required');
  if (!report || !agencyCan(state, actor, report.orgId, how === 'share' ? 'share.client' : 'report.export')) return fail(state, 'institutional_permission_required');
  const meta = getBidderState(state).assignments.find((a) => a.id === report.assignmentId);
  if (how === 'share' && meta && closed(meta.stage)) return fail(state, 'assignment_closed');
  const problem = reportProblem(state, report);
  if (problem) return fail(state, problem);
  if (how === 'export') return ok(state, { filename: `recommendations-v${report.version}.md`, content: report.content });
  return ok(put(state, { clientReports: getAgencyState(state).clientReports.map((r) => (r.id === id ? { ...r, sharedAt: state.currentReferenceDate } : r)) }));
}

// ---------- Bulk import: a batch of the same private CV drafts ----------

export const listBatches = (state: DemoState, actor: PersonaId, orgId: string): ImportBatch[] =>
  agencyCan(state, actor, orgId, 'passports.intake', 'talent.manage') ? getAgencyState(state).batches.filter((b) => b.orgId === orgId) : [];

export function importBatch(
  state: DemoState, actor: PersonaId, orgId: string,
  input: { name: string; source: ImportBatch['source']; rows: { sourceFile: string; profile: CvProfile; notInterpreted: string[] }[] }
): BidderResult {
  if (actor === 'visitor' || !agencyCan(state, actor, orgId, 'passports.intake')) return fail(state, 'institutional_permission_required');
  if (!input.rows.length) return fail(state, 'import_empty');
  let current = state;
  const items: ImportItem[] = input.rows.map((row, i) => {
    // Only an unresolved duplicate keeps the imported details; otherwise they live on the draft alone.
    const item = { key: `item-${i + 1}`, sourceFile: row.sourceFile, name: row.profile.fullName };
    const res = saveCvDraft(current, actor, orgId, row);
    if (!res.error) {
      current = res.nextState;
      return { ...item, status: 'imported', draftId: (res.data as { draftId: Id }).draftId };
    }
    const pending = { profile: row.profile, notInterpreted: row.notInterpreted };
    if (res.error === 'possible_duplicate') return { ...item, status: 'possible_duplicate', pending };
    if (res.error !== 'draft_already_exists') return { ...item, status: 'no_name' };
    const { matchDraftId, sameEmail } = res.data as { matchDraftId: Id; sameEmail: boolean };
    // The same email is the same candidate. A shared name alone waits for a person to decide.
    return sameEmail ? { ...item, status: 'already_held', draftId: matchDraftId } : { ...item, status: 'possible_duplicate', pending, matchDraftId, nameOnly: true };
  });
  const all = getAgencyState(current).batches;
  const batch: ImportBatch = { id: newId('batch'), orgId, name: input.name.trim() || 'Import', source: input.source, createdAt: state.currentReferenceDate, createdByPersonId: actor, items };
  return ok(put(current, { batches: [...all, batch] }), { batchId: batch.id });
}

export function resolveImportDuplicate(state: DemoState, actor: PersonaId, batchId: string, key: string, keep: boolean): BidderResult {
  const batch = getAgencyState(state).batches.find((b) => b.id === batchId);
  const item = batch?.items.find((i) => i.key === key && i.status === 'possible_duplicate' && i.pending);
  if (!batch || !item || !agencyCan(state, actor, batch.orgId, 'passports.intake')) return fail(state, 'institutional_permission_required');
  let current = state;
  // A skipped row holds nobody: nothing about the person is kept in the history.
  let patch: Partial<ImportItem> = { status: 'skipped', name: '', sourceFile: '', pending: undefined, matchDraftId: undefined };
  if (keep) {
    const res = saveCvDraft(state, actor, batch.orgId, { ...item.pending!, sourceFile: item.sourceFile, keepSeparate: true });
    if (res.error) return res;
    current = res.nextState;
    patch = { status: 'imported', pending: undefined, matchDraftId: undefined, draftId: (res.data as { draftId: Id }).draftId };
  }
  return ok(put(current, { batches: getAgencyState(current).batches.map((b) => (b.id === batchId ? { ...b, items: b.items.map((i) => (i.key === key ? { ...i, ...patch } : i)) } : b)) }));
}

/** Sends the selected drafts their claim invitation. Importing alone sends nothing and creates no representation. */
export function inviteDrafts(state: DemoState, actor: PersonaId, orgId: string, draftIds: string[]): BidderResult {
  if (!draftIds.length) return fail(state, 'import_empty');
  let current = state;
  for (const id of draftIds) {
    const res = sendClaimInvitation(current, actor, orgId, id);
    if (res.error) return fail(state, res.error);
    current = res.nextState;
  }
  return ok(current, { sent: draftIds.length });
}
