import { academicAccess, getAcademicState, enquiriesOfPerson, recordsOfferedTo } from './academic';
import { getAgencyState, myAgencyOpportunities, myPresentations, myRepresentations, clientShownToCandidate } from './agency';
import { getBidderState } from './bidder';
import { listCandidateEvaluationRequests } from './evaluation';
import { getInstitutionalState } from './institutional';
import { accessRequestsOf } from './privacy';
import { DemoState, PersonaId } from './types';

/**
 * One index of everything waiting on, or sent by, an individual. It only lists: each kind keeps its
 * own consent command, so answering one never answers another.
 */
export type RequestType =
  | 'work_verification'
  | 'qualification_confirmation'
  | 'institution_record'
  | 'correction'
  | 'representation'
  | 'opportunity'
  | 'presentation'
  | 'connection'
  | 'enquiry'
  | 'participation'
  | 'candidate_evidence'
  | 'access';

export interface RequestItem {
  id: string;
  type: RequestType;
  direction: 'received' | 'sent';
  pending: boolean;
  status: string;
  /** The other party, as already shown to this person elsewhere. */
  who: string;
  /** A confidential recipient descriptor to localise at display time rather than a client name. */
  confidentialWho?: boolean;
  detail: string;
  at: string;
}

export function requestItems(state: DemoState, me: PersonaId): RequestItem[] {
  if (me === 'visitor') return [];
  const name = (id: PersonaId) => (id === 'visitor' ? '' : (state.people[id]?.fullName ?? ''));
  const org = (id: string) => state.organisations.find((o) => o.id === id)?.name ?? id;
  const items: RequestItem[] = [];
  const add = (
    type: RequestType,
    direction: RequestItem['direction'],
    id: string,
    status: string,
    pending: boolean,
    who: string,
    detail: string,
    at: string,
    confidentialWho = false
  ) => items.push({ type, direction, id, status, pending, who, ...(confidentialWho ? { confidentialWho: true } : {}), detail, at });

  for (const i of state.invitations) {
    const open = i.status === 'pending' || i.status === 'clarification_requested';
    const expired = i.expiresAt < state.currentReferenceDate;
    if (i.intendedVerifierId === me) add('work_verification', 'received', i.id, i.status, open && !expired, name(i.invitedById), i.relationshipLabel, i.createdAt);
    if (i.invitedById === me) add('work_verification', 'sent', i.id, i.status, open && !expired, i.intendedVerifierName, i.relationshipLabel, i.createdAt);
  }
  for (const r of getInstitutionalState(state).credentialRequests.filter((x) => x.ownerPersonId === me)) {
    const title = state.credentials.find((c) => c.id === r.credentialId)?.title ?? '';
    add('qualification_confirmation', 'sent', r.id, r.status, r.status === 'pending' || r.status === 'clarification_requested', org(r.institutionOrgId), title, r.requestedAt);
  }
  // An authorised representative without a workspace answers these from Requests, so they count as theirs.
  for (const o of state.organisations.filter((x) => x.workspaceType === 'academic')) {
    const access = academicAccess(state, me, o.id);
    if (access.member || !access.confirm) continue;
    for (const r of getInstitutionalState(state).credentialRequests.filter((x) => x.institutionOrgId === o.id && x.status === 'pending' && x.ownerPersonId !== me)) {
      add('qualification_confirmation', 'received', r.id, r.status, true, name(r.ownerPersonId), state.credentials.find((c) => c.id === r.credentialId)?.title ?? '', r.requestedAt);
    }
  }
  for (const r of recordsOfferedTo(state, me)) add('institution_record', 'received', r.id, r.status, true, org(r.orgId), r.title, r.awardedDate);
  for (const r of getAcademicState(state).records.filter((x) => x.holderPersonId === me)) {
    add('institution_record', 'received', r.id, r.status, false, org(r.orgId), r.title, r.awardedDate);
  }
  for (const e of enquiriesOfPerson(state, me)) {
    const last = e.messages[e.messages.length - 1];
    add('correction', e.messages[0]?.from === 'institution' ? 'received' : 'sent', e.id, e.status, e.status === 'open', org(e.orgId), last?.text ?? '', last?.at ?? '');
  }
  for (const r of myRepresentations(state, me)) add('representation', 'received', r.id, r.status, r.status === 'pending', org(r.orgId), r.message, r.requestedAt);
  for (const o of myAgencyOpportunities(state, me)) add('opportunity', 'received', o.id, o.status, o.status === 'awaiting', org(o.orgId), o.title, o.sentAt);
  for (const p of myPresentations(state, me)) {
    const client = p.recipientName ?? clientShownToCandidate(state, p.assignmentId, getBidderState(state).assignments.find((a) => a.id === p.assignmentId)?.clientName ?? '');
    const confidential = Boolean(p.recipientConfidential || (!client && p.recipientName === ''));
    const recipient = confidential ? 'Confidential hiring client' : client;
    const what = p.opportunityTitle || p.assignmentTitleEn || '';
    add('presentation', 'received', p.id, p.status, p.status === 'awaiting', org(p.orgId), what ? `${recipient} · ${what}` : recipient, p.requestedAt ?? getAgencyState(state).presentations.find((x) => x.id === p.id)?.requestedAt ?? '', confidential);
  }
  for (const r of state.relationships) {
    if (r.status === 'suggested') continue;
    if (r.toPersonId === me) add('connection', 'received', r.id, r.status, r.status === 'pending', name(r.fromPersonId), r.sharedContext, r.createdAt);
    else if (r.fromPersonId === me) add('connection', 'sent', r.id, r.status, r.status === 'pending', name(r.toPersonId), r.sharedContext, r.createdAt);
  }
  const participation = new Set(
    getBidderState(state).engagements.flatMap((e) => [e.participationEnquiryId, ...e.history.filter((h) => h.kinds?.includes('participation')).map((h) => h.enquiryId)])
  );
  for (const e of state.enquiries) {
    const type = participation.has(e.id) ? 'participation' : 'enquiry';
    // Once answered it leaves the panel, so History has to keep what was said.
    if (e.toPersonId === me) add(type, 'received', e.id, e.status, e.status === 'pending', e.partnerOrgName ?? e.fromName, e.status === 'pending' ? e.purpose : `${e.purpose} — ${e.message}`, e.createdAt);
    if (e.fromPersonId === me) add(type, 'sent', e.id, e.status, e.status === 'pending', e.toName, e.purpose, e.createdAt);
  }
  const evaluation = listCandidateEvaluationRequests(state, me);
  for (const s of evaluation.shares) add('candidate_evidence', 'received', s.id, s.status, s.status === 'requested', '', s.purposeEn, s.requestedAt);
  for (const r of evaluation.evidenceRequests) add('candidate_evidence', 'received', r.id, r.status, r.status === 'pending', r.requestedByOrg, r.question, r.createdAt);
  for (const r of accessRequestsOf(state)) {
    const open = r.status === 'pending';
    if (r.ownerId === me) add('access', 'received', r.id, r.status, open, name(r.requesterId), r.purpose, r.createdAt);
    if (r.requesterId === me) add('access', 'sent', r.id, r.status, open, name(r.ownerId), r.purpose, r.createdAt);
  }
  return items.sort((a, b) => b.at.localeCompare(a.at));
}

/** What is waiting on this person's answer. */
export const pendingRequests = (state: DemoState, me: PersonaId): RequestItem[] =>
  requestItems(state, me).filter((i) => i.direction === 'received' && i.pending);
