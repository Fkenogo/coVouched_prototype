/**
 * Academic institution commands: verification, records, graduate onboarding and enquiries.
 * Official confirmation and issuance need BOTH a delegated permission and established
 * representative authority. Identity, authority and delivery are simulated.
 */
import { awardDateValid, studyEndsBeforeStart } from './passportCreation';
import type { AcademicEnquiry, AcademicKind, AcademicRecord, AcademicRecordEvent, AcademicState, EnquiryTopic, GraduateCohort } from './academicTypes';
import type { CredentialVerificationRequest, InstitutionalPartnership, InstitutionalAuditEntry } from './institutionalTypes';
import type { Credential, DemoState, InstitutionalPermission, Person, PersonaId } from './types';
import { getInstitutionalState, hasInstitutionalPermission } from './institutional';
import { isAccountActive } from './evaluation';
import { hasOrgIssuingAuthority, hasOrgVerificationAuthority, withinAwardAuthority } from './orgAuthority';
import { findOrganisationByName } from './personalWorkspace';
import { checkPassword } from './onboarding';

type Id = Exclude<PersonaId, 'visitor'>;
export type AcademicResult = { nextState: DemoState; error?: string; data?: { id?: string; personId?: Id; count?: number } };
const fail = (state: DemoState, error: string): AcademicResult => ({ nextState: state, error });
const done = (nextState: DemoState, data?: AcademicResult['data']): AcademicResult => ({ nextState, data });

const EMPTY: AcademicState = { records: [], cohorts: [], enquiries: [] };
export const getAcademicState = (state: DemoState): AcademicState => state.academic ?? EMPTY;
const put = (state: DemoState, patch: Partial<AcademicState>): DemoState => ({ ...state, academic: { ...getAcademicState(state), ...patch } });
const can = (state: DemoState, actor: PersonaId, orgId: string, p: InstitutionalPermission) => hasInstitutionalPermission(state, actor, orgId, p);

const memberships = (state: DemoState, actor: PersonaId, orgId: string) =>
  getInstitutionalState(state).memberships.filter((m) => m.orgId === orgId && m.personId === actor);

/**
 * What a person may do for an institution. A representative who is not a member may answer scoped
 * requests (the lightweight route); a member also needs the delegated permission.
 */
export function academicAccess(state: DemoState, actor: PersonaId, orgId: string) {
  const held = memberships(state, actor, orgId);
  const member = held.some((m) => m.authorityStatus === 'active' && m.workspaceType === 'academic') && isAccountActive(state, actor);
  const lapsed = held.length > 0 && !member;
  const verifier = !lapsed && hasOrgVerificationAuthority(state, orgId, actor);
  const issuer = !lapsed && hasOrgIssuingAuthority(state, orgId, actor);
  const has = (p: InstitutionalPermission) => member && can(state, actor, orgId, p);
  return {
    member,
    representative: verifier || issuer,
    review: has('academic.review'),
    confirm: verifier && (!held.length || has('academic.confirm')),
    issue: issuer && has('academic.issue'),
    cohorts: has('academic.cohorts'),
    invite: has('academic.invite'),
    partnerships: has('partnerships.manage'),
  };
}

function audit(state: DemoState, actor: PersonaId, orgId: string, action: InstitutionalAuditEntry['action'], detail: string): DemoState {
  const inst = getInstitutionalState(state);
  return { ...state, institutional: { ...inst, audit: [...inst.audit, { id: `instaudit-aca-${inst.audit.length + 1}`, orgId, at: state.currentReferenceDate, byPersonId: actor, action, detail }] } };
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL = /^\S+@\S+\.\S+$/;
const emailOf = (state: DemoState, actor: PersonaId) => (actor === 'visitor' ? '' : (state.people[actor]?.privateEmail ?? '').toLowerCase());
// Removal shortens lists, so a count alone would hand out an id twice.
const freshId = (prefix: string, list: unknown[]) => `${prefix}-${list.length + 1}-${Math.random().toString(36).slice(2, 8)}`;
const nextId = (prefix: string, list: { id: string }[]) => `${prefix}-${list.length + 1}`;
const event = (state: DemoState, actor: PersonaId, e: AcademicRecordEvent['event'], note?: string): AcademicRecordEvent => ({ at: state.currentReferenceDate, byPersonId: actor, event: e, note });

export const recordExpired = (state: DemoState, r: Pick<AcademicRecord, 'expiryDate'>) => Boolean(r.expiryDate && r.expiryDate < state.currentReferenceDate);

/* ------------------------------------------------------------------ qualification standing */

export type QualificationStanding = 'declared' | 'institution_confirmed' | 'institution_issued' | 'document_reviewed';

/** One reading of where a qualification's standing comes from, so the four are never confused. */
export function qualificationStanding(state: DemoState, credential: Credential): QualificationStanding {
  const record = getAcademicState(state).records.find((r) => r.credentialId === credential.id);
  if (record) return record.purpose === 'issue' ? 'institution_issued' : 'institution_confirmed';
  if (getInstitutionalState(state).credentialRequests.some((r) => r.credentialId === credential.id && r.status === 'verified')) return 'institution_confirmed';
  if (credential.authenticity === 'issuer_signed') return 'institution_confirmed';
  return credential.authenticity === 'authentic_copy' ? 'document_reviewed' : 'declared';
}

/* ------------------------------------------------------------------ individual-initiated verification */

export interface DeclaredQualificationInput {
  title: string;
  institutionName: string;
  /** Date of award (YYYY-MM-DD), where known. */
  awardedDate: string;
  kind?: AcademicKind;
  /** Period of study (YYYY or YYYY-MM). Not asked for professional credentials. */
  startDate?: string;
  endDate?: string;
  ongoing?: boolean;
  /** Field of study, asked only where a guided entry needs one. */
  field?: string;
}

/** The stored fields, or the reason the input is not accepted. Nothing missing is filled in. */
function declaredFields(state: DemoState, input: DeclaredQualificationInput) {
  const studied = input.kind !== 'professional';
  const startDate = studied ? (input.startDate ?? '') : '';
  const ongoing = studied && Boolean(input.ongoing);
  const endDate = studied && !ongoing ? (input.endDate ?? '') : '';
  const awardedDate = ongoing ? '' : input.awardedDate;
  if (!input.title.trim() || !input.institutionName.trim()) return { error: 'academic_record_fields_required' };
  if (!awardedDate && !endDate && !ongoing) return { error: 'academic_record_fields_required' };
  if ([startDate, endDate].some((d) => d && !/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(d))) return { error: 'academic_record_fields_required' };
  if (studyEndsBeforeStart(startDate, endDate) || !awardDateValid(awardedDate, startDate)) return { error: 'study_dates_order' };
  // The stated institution takes its directory identity here; authority checks then use the identity only.
  const awarding = findOrganisationByName(state.organisations, input.institutionName);
  return {
    fields: {
      title: input.title.trim(), issuerName: input.institutionName.trim(), issuerOrgId: awarding?.id, issuedDate: awardedDate, kind: input.kind,
      startDate, endDate, studyStatus: ongoing ? ('in_progress' as const) : ('completed' as const),
    },
  };
}

export function declareQualification(state: DemoState, actor: PersonaId, input: DeclaredQualificationInput): AcademicResult {
  if (actor === 'visitor' || !isAccountActive(state, actor)) return fail(state, 'account_required');
  const res = declaredFields(state, input);
  if (!res.fields) return fail(state, res.error);
  const id = freshId('cred-declared', state.credentials);
  const credential: Credential = { id, ownerId: actor, ...res.fields, authenticity: 'self_uploaded', validity: 'unknown', visibility: 'private' };
  return done({ ...state, credentials: [...state.credentials, credential] }, { id });
}

/** True only for an entry the holder wrote and no institution has put its name to. */
export const holderCanEdit = (state: DemoState, c: Credential): boolean =>
  c.authenticity === 'self_uploaded' && c.validity !== 'revoked' && !getAcademicState(state).records.some((r) => r.credentialId === c.id);

export function updateDeclaredQualification(state: DemoState, actor: PersonaId, id: string, input: DeclaredQualificationInput): AcademicResult {
  if (actor === 'visitor' || !isAccountActive(state, actor)) return fail(state, 'account_required');
  const before = state.credentials.find((c) => c.id === id && c.ownerId === actor);
  if (!before || !holderCanEdit(state, before)) return fail(state, 'credential_request_not_found');
  const res = declaredFields(state, input);
  if (!res.fields) return fail(state, res.error);
  const after: Credential = { ...before, ...res.fields };
  // Requests and invitations described the earlier claim.
  const changed = (['title', 'issuerName', 'issuedDate', 'kind', 'startDate', 'endDate'] as const).some((k) => (before[k] ?? '') !== (after[k] ?? '')) || (before.studyStatus ?? 'completed') !== after.studyStatus;
  const inst = getInstitutionalState(state);
  // Validity spoke about the earlier claim. A lapsed award stays lapsed.
  if (changed && after.validity === 'current') after.validity = 'unknown';
  return done(
    {
      ...state,
      credentials: state.credentials.map((c) => (c === before ? after : c)),
      ...(changed
        ? {
            institutional: { ...inst, credentialRequests: inst.credentialRequests.filter((r) => r.credentialId !== id) },
            // A question about a withdrawn request has nothing left to answer.
            academic: state.academic && { ...state.academic, enquiries: state.academic.enquiries.map((q) => (inst.credentialRequests.some((r) => r.id === q.requestId && r.credentialId === id) ? { ...q, status: 'closed' as const } : q)) },
            institutionInvites: (state.institutionInvites ?? []).filter((x) => x.qualificationId !== id),
          }
        : {}),
    },
    { id }
  );
}

export function requestQualificationVerification(state: DemoState, actor: PersonaId, credentialId: string, orgId: string, note: string): AcademicResult {
  const credential = state.credentials.find((c) => c.id === credentialId && c.ownerId === actor);
  if (actor === 'visitor' || !credential) return fail(state, 'credential_request_not_found');
  if (!state.organisations.some((o) => o.id === orgId && o.workspaceType === 'academic' && o.claimStatus === 'approved')) return fail(state, 'institution_not_found');
  if (!withinAwardAuthority(state, orgId, credential.issuerOrgId)) return fail(state, 'not_awarding_institution');
  // Confirmation says an award was made, so it waits until the study is finished.
  if ((credential.studyStatus ?? 'completed') !== 'completed') return fail(state, 'qualification_not_completed');
  const inst = getInstitutionalState(state);
  if (inst.credentialRequests.some((r) => r.credentialId === credentialId && r.institutionOrgId === orgId && (r.status === 'pending' || r.status === 'clarification_requested' || r.status === 'verified'))) return fail(state, 'already_requested');
  const text = note.trim() || 'Please confirm this qualification.';
  const request: CredentialVerificationRequest = {
    id: freshId('cvreq-req', inst.credentialRequests), credentialId, ownerPersonId: actor, institutionOrgId: orgId,
    requestNoteEn: text, requestNoteFr: note.trim() || 'Merci de confirmer cette qualification.', status: 'pending', requestedAt: state.currentReferenceDate,
  };
  return done({ ...state, institutional: { ...inst, credentialRequests: [...inst.credentialRequests, request] } }, { id: request.id });
}

/**
 * Confirm, decline or ask for clarification; declining and asking need a note. A request about an award
 * the institution did not make allows none of these: it can only be returned to the individual.
 */
export function answerVerificationRequest(state: DemoState, actor: PersonaId, requestId: string, decision: Exclude<CredentialVerificationRequest['status'], 'pending'>, note = ''): AcademicResult {
  const inst = getInstitutionalState(state);
  const request = inst.credentialRequests.find((r) => r.id === requestId);
  if (!request) return fail(state, 'credential_request_not_found');
  const access = academicAccess(state, actor, request.institutionOrgId);
  const returning = decision === 'not_awarding_institution';
  if (returning || decision === 'clarification_requested' ? !(access.review || access.confirm) : !access.confirm) return fail(state, 'academic_authority_required');
  if (request.ownerPersonId === actor) return fail(state, 'academic_own_record');
  if (request.status !== 'pending' && request.status !== 'clarification_requested') return fail(state, 'unchanged');
  const credential = state.credentials.find((c) => c.id === request.credentialId && c.ownerId === request.ownerPersonId);
  if (!credential) return fail(state, 'credential_request_not_found');
  const ours = withinAwardAuthority(state, request.institutionOrgId, credential.issuerOrgId);
  if (returning && ours) return fail(state, 'unchanged');
  if (!returning && !ours) return fail(state, 'not_awarding_institution');
  if (decision === 'verified' && (credential.studyStatus ?? 'completed') !== 'completed') return fail(state, 'qualification_not_completed');
  if (!returning && decision !== 'verified' && !note.trim()) return fail(state, 'review_note_required');
  let next: DemoState = {
    ...state,
    institutional: {
      ...inst,
      credentialRequests: inst.credentialRequests.map((r) => (r.id === requestId ? { ...r, status: decision, reviewedByPersonId: actor, reviewedAt: state.currentReferenceDate, reviewNote: note.trim() || undefined } : r)),
    },
  };
  if (decision === 'verified') next = { ...next, credentials: next.credentials.map((c) => (c.id === credential.id ? { ...c, authenticity: 'issuer_signed' as const, issuerOrgId: request.institutionOrgId, validity: c.validity === 'unknown' ? ('current' as const) : c.validity } : c)) };
  if (decision === 'clarification_requested') {
    next = addEnquiry(next, {
      orgId: request.institutionOrgId, topic: 'clarification', requestId, personId: request.ownerPersonId,
      counterparty: state.people[request.ownerPersonId]?.fullName ?? '', text: note.trim(), from: 'institution', authorName: state.people[actor as Id].fullName,
    });
  }
  return done(audit(next, actor, request.institutionOrgId, 'credential_reviewed', returning ? `Qualification request returned, not awarded by this institution: ${credential.title}.` : `Qualification request ${decision.replace('_', ' ')}: ${credential.title}.`));
}

/* ------------------------------------------------------------------ records */

export interface RecordInput {
  orgId: string;
  purpose: AcademicRecord['purpose'];
  title: string;
  kind: AcademicKind;
  holderName: string;
  holderEmail: string;
  studentRef: string;
  awardedDate: string;
  expiryDate?: string;
  cohortId?: string;
}

/** Only professional qualifications and certificates can lapse. */
export const mayExpire = (kind: AcademicKind) => kind === 'professional' || kind === 'certificate';

export function recordProblems(state: DemoState, r: AcademicRecord | RecordInput): string[] {
  const out: string[] = [];
  if (!r.holderName.trim() || !r.title.trim() || !EMAIL.test(r.holderEmail) || !DATE.test(r.awardedDate)) out.push('incomplete');
  const id = 'id' in r ? r.id : undefined;
  const others = getAcademicState(state).records.filter((x) => x.orgId === r.orgId && x.id !== id && x.status !== 'revoked' && x.status !== 'declined');
  const sameAward = (x: AcademicRecord) => x.title.trim().toLowerCase() === r.title.trim().toLowerCase() && ((r.studentRef && x.studentRef === r.studentRef) || (Boolean(r.holderEmail) && x.holderEmail.toLowerCase() === r.holderEmail.toLowerCase()));
  // In a draft batch the first of a repeated pair stands; later ones are flagged.
  const mine = id ? Number(id.split('-').pop()) : Infinity;
  if (others.some((x) => sameAward(x) && (x.status !== 'draft' || Number(x.id.split('-').pop()) < mine))) out.push('duplicate');
  return out;
}

function newRecord(state: DemoState, actor: PersonaId, input: RecordInput, how: 'imported' | 'created'): AcademicRecord {
  return {
    ...input,
    id: nextId('acr', getAcademicState(state).records),
    title: input.title.trim(), holderName: input.holderName.trim(), holderEmail: input.holderEmail.trim().toLowerCase(), studentRef: input.studentRef.trim(),
    expiryDate: mayExpire(input.kind) ? input.expiryDate || undefined : undefined,
    status: 'draft', history: [event(state, actor, how)],
  };
}

const patchRecord = (state: DemoState, id: string, patch: (r: AcademicRecord) => AcademicRecord) =>
  put(state, { records: getAcademicState(state).records.map((r) => (r.id === id ? patch(r) : r)) });
const findRecord = (state: DemoState, id: string) => getAcademicState(state).records.find((r) => r.id === id);
/** Issuing needs the issue permission; a record that confirms an award also needs the confirm one. */
const mayAward = (state: DemoState, actor: PersonaId, r: Pick<AcademicRecord, 'orgId' | 'purpose'>) => {
  const a = academicAccess(state, actor, r.orgId);
  return a.issue && (r.purpose !== 'confirm' || a.confirm);
};
const ownRecord = (state: DemoState, actor: PersonaId, r: AcademicRecord) => r.holderPersonId === actor || r.holderEmail === emailOf(state, actor);

export function approveRecord(state: DemoState, actor: PersonaId, id: string): AcademicResult {
  const r = findRecord(state, id);
  if (!r) return fail(state, 'record_not_found');
  if (!mayAward(state, actor, r)) return fail(state, 'academic_authority_required');
  if (ownRecord(state, actor, r)) return fail(state, 'academic_own_record');
  if (r.status !== 'draft') return fail(state, 'unchanged');
  const problems = recordProblems(state, r);
  if (problems.length) return fail(state, `record_${problems[0]}`);
  return done(patchRecord(state, id, (x) => ({ ...x, status: 'approved', history: [...x.history, event(state, actor, 'approved')] })));
}

export function issueRecord(state: DemoState, actor: PersonaId, id: string): AcademicResult {
  const r = findRecord(state, id);
  if (!r) return fail(state, 'record_not_found');
  if (!mayAward(state, actor, r)) return fail(state, 'academic_authority_required');
  if (ownRecord(state, actor, r)) return fail(state, 'academic_own_record');
  if (r.status !== 'approved') return fail(state, 'record_not_approved');
  const next = patchRecord(state, id, (x) => ({ ...x, status: 'issued', history: [...x.history, event(state, actor, 'issued')] }));
  return done(audit(next, actor, r.orgId, 'credential_issued', `Issued "${r.title}" for ${r.holderName}; private until the holder accepts.`));
}

/** One person, one award, without a cohort: create, approve and issue in one step. */
export function issueSingleRecord(state: DemoState, actor: PersonaId, input: RecordInput): AcademicResult {
  if (!mayAward(state, actor, input)) return fail(state, 'academic_authority_required');
  const problems = recordProblems(state, input);
  if (problems.length) return fail(state, `record_${problems[0]}`);
  const record = newRecord(state, actor, input, 'created');
  let res = approveRecord(put(state, { records: [...getAcademicState(state).records, record] }), actor, record.id);
  if (!res.error) res = issueRecord(res.nextState, actor, record.id);
  return res.error ? fail(state, res.error) : done(res.nextState, { id: record.id });
}

/** Sends (simulates) the invitation through which the holder associates the record. */
export function inviteHolder(state: DemoState, actor: PersonaId, id: string): AcademicResult {
  const r = findRecord(state, id);
  if (!r) return fail(state, 'record_not_found');
  if (!academicAccess(state, actor, r.orgId).invite) return fail(state, 'academic_permission_required');
  if (r.status !== 'issued') return fail(state, 'record_not_issued');
  if (r.claimReference) return fail(state, 'already_requested');
  const code = Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[byte % 32]).join('');
  const reference = `ACA-${state.currentReferenceDate.slice(0, 4)}-${code}`;
  return done(patchRecord(state, id, (x) => ({ ...x, claimReference: reference, history: [...x.history, event(state, actor, 'invited')] })), { id: reference });
}

/** Invitations delivered to this account's email. Delivery only: nothing is associated until accepted. */
export const recordsOfferedTo = (state: DemoState, actor: PersonaId) =>
  actor === 'visitor' ? [] : getAcademicState(state).records.filter((r) => r.status === 'issued' && r.claimReference && r.holderEmail === emailOf(state, actor));

/**
 * The holder accepts or declines. For a confirmation, they may name the qualification already on their
 * Work Passport that it confirms; nothing is matched by name for them.
 */
export function respondToRecord(state: DemoState, actor: PersonaId, id: string, accept: boolean, linkCredentialId?: string): AcademicResult {
  const r = recordsOfferedTo(state, actor).find((x) => x.id === id);
  if (actor === 'visitor' || !r || !isAccountActive(state, actor)) return fail(state, 'record_not_found');
  if (!accept) return done(patchRecord(state, id, (x) => ({ ...x, status: 'declined', history: [...x.history, event(state, actor, 'declined')] })));
  const org = state.organisations.find((o) => o.id === r.orgId)!;
  let credentials = state.credentials;
  let credentialId = linkCredentialId;
  // An institution's record is of an award made, whatever the holder had said about still studying.
  const official = { studyStatus: 'completed' as const, kind: r.kind, issuerOrgId: org.id, issuerName: org.name, authenticity: 'issuer_signed' as const, validity: recordExpired(state, r) ? ('expired' as const) : ('current' as const) };
  if (linkCredentialId) {
    const target = credentials.find((c) => c.id === linkCredentialId && c.ownerId === actor);
    if (target && (target.validity === 'revoked' || !withinAwardAuthority(state, r.orgId, target.issuerOrgId))) return fail(state, 'credential_not_linkable');
    if (r.purpose !== 'confirm' || !target || getAcademicState(state).records.some((x) => x.credentialId === linkCredentialId)) return fail(state, 'credential_request_not_found');
    credentials = credentials.map((c) => (c.id === linkCredentialId ? { ...c, title: r.title, issuedDate: r.awardedDate, expiryDate: r.expiryDate, ...official } : c));
  } else {
    credentialId = `cred-${r.id}`;
    credentials = [...credentials, { id: credentialId, ownerId: actor, title: r.title, issuedDate: r.awardedDate, expiryDate: r.expiryDate, visibility: 'private', ...official }];
  }
  const next = patchRecord({ ...state, credentials }, id, (x) => ({ ...x, status: 'claimed', holderPersonId: actor, credentialId, history: [...x.history, event(state, actor, 'claimed')] }));
  return done(next, { id: credentialId });
}

/** A new individual establishes an account from the invitation, then holds the record. */
export function claimAcademicRecord(state: DemoState, input: { reference: string; email: string; password: string }): AcademicResult {
  const email = input.email.trim().toLowerCase();
  const r = getAcademicState(state).records.find((x) => x.claimReference === input.reference.trim().toUpperCase() && x.holderEmail === email && x.status === 'issued');
  if (!r) return fail(state, 'invite_not_found');
  if (!checkPassword(input.password).ok) return fail(state, 'invite_password_weak');
  if (Object.values(state.people).some((p) => p.privateEmail.toLowerCase() === email) || state.registrant?.email.toLowerCase() === email) return fail(state, 'invite_email_in_use');
  // Numbers from 900 are kept for graduates, clear of invited members and claimed candidates.
  const n = Math.max(899, ...Object.keys(state.people).map((k) => Number(/^member-(\d+)$/.exec(k)?.[1] ?? 0))) + 1;
  const personId = `member-${n}` as const;
  const person: Person = {
    id: personId, fullName: r.holderName, headlineEn: 'Graduate', headlineFr: 'Diplômé', country: 'Uganda', city: '', sectorEn: '', sectorFr: '', bioEn: '', bioFr: '',
    availability: 'not_currently_seeking', skills: [], interests: [], personalisationEnabled: false, privateEmail: email, privatePhone: '', roleSummaryEn: '', roleSummaryFr: '',
  };
  const withAccount: DemoState = {
    ...state,
    activePersona: personId,
    people: { ...state.people, [personId]: person },
    passports: [...state.passports, { id: `pp-${personId}`, ownerId: personId, status: 'active', visibility: 'private', activatedAt: state.currentReferenceDate }],
  };
  const res = respondToRecord(withAccount, personId, r.id, true);
  return res.error ? fail(state, res.error) : done(res.nextState, { personId });
}

/** A correction keeps what the record said before. */
export function correctRecord(state: DemoState, actor: PersonaId, id: string, input: { title: string; awardedDate: string; reason: string }): AcademicResult {
  const r = findRecord(state, id);
  if (!r) return fail(state, 'record_not_found');
  if (!mayAward(state, actor, r)) return fail(state, 'academic_authority_required');
  if (ownRecord(state, actor, r)) return fail(state, 'academic_own_record');
  if (r.status === 'revoked') return fail(state, 'unchanged');
  if (!input.title.trim() || !DATE.test(input.awardedDate) || !input.reason.trim()) return fail(state, 'academic_record_fields_required');
  const before = `${r.title} (${r.awardedDate}) — ${input.reason.trim()}`;
  let next = patchRecord(state, id, (x) => ({ ...x, title: input.title.trim(), awardedDate: input.awardedDate, history: [...x.history, event(state, actor, 'corrected', before)] }));
  next = { ...next, credentials: next.credentials.map((c) => (c.id === r.credentialId ? { ...c, title: input.title.trim(), issuedDate: input.awardedDate } : c)) };
  return done(audit(next, actor, r.orgId, 'academic_record_corrected', `Corrected "${input.title.trim()}" for ${r.holderName}; earlier wording kept.`));
}

/** Revocation marks the record and the holder's copy. Nothing is deleted. */
export function revokeRecord(state: DemoState, actor: PersonaId, id: string, reason: string): AcademicResult {
  const r = findRecord(state, id);
  if (!r) return fail(state, 'record_not_found');
  if (!mayAward(state, actor, r)) return fail(state, 'academic_authority_required');
  if (ownRecord(state, actor, r)) return fail(state, 'academic_own_record');
  if (r.status !== 'issued' && r.status !== 'claimed') return fail(state, 'unchanged');
  if (!reason.trim()) return fail(state, 'review_note_required');
  let next = patchRecord(state, id, (x) => ({ ...x, status: 'revoked', history: [...x.history, event(state, actor, 'revoked', reason.trim())] }));
  next = { ...next, credentials: next.credentials.map((c) => (c.id === r.credentialId ? { ...c, validity: 'revoked' as const } : c)) };
  return done(audit(next, actor, r.orgId, 'academic_record_revoked', `Revoked "${r.title}" for ${r.holderName}: ${reason.trim()}`));
}

/* ------------------------------------------------------------------ graduate cohorts */

export function createCohort(state: DemoState, actor: PersonaId, input: Omit<GraduateCohort, 'id' | 'createdAt'>): AcademicResult {
  if (!academicAccess(state, actor, input.orgId).cohorts) return fail(state, 'academic_permission_required');
  if (!input.name.trim() || !input.programme.trim() || !input.period.trim()) return fail(state, 'cohort_fields_required');
  if (input.partnershipId && !getInstitutionalState(state).partnerships.some((p) => p.id === input.partnershipId && (p.leadOrgId === input.orgId || p.partnerOrgId === input.orgId))) return fail(state, 'partnership_not_found');
  const cohort: GraduateCohort = { ...input, name: input.name.trim(), programme: input.programme.trim(), period: input.period.trim(), id: nextId('cohort', getAcademicState(state).cohorts), createdAt: state.currentReferenceDate };
  return done(put(state, { cohorts: [...getAcademicState(state).cohorts, cohort] }), { id: cohort.id });
}

export const SAMPLE_GRADUATE_CSV = `name,email,student_ref,qualification,type,awarded
Sandra Atim,sandra.atim@example.com,HSI-26-101,Diploma in Business Management,diploma,2026-12-05
Brian Okello,brian.okello@example.com,HSI-26-102,Diploma in Business Management,diploma,2026-12-05
Ruth Nakato,,HSI-26-103,Diploma in Business Management,diploma,2026-12-05
Sandra Atim,sandra.atim@example.com,HSI-26-101,Diploma in Business Management,diploma,2026-12-05`;

const KINDS: AcademicKind[] = ['degree', 'diploma', 'professional', 'certificate', 'other'];

/** ponytail: comma-split only; the sample format has no quoted fields. */
export function parseGraduateCsv(text: string): Omit<RecordInput, 'orgId' | 'purpose' | 'cohortId'>[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines[0]?.toLowerCase().startsWith('name,')) lines.shift();
  return lines.map((line) => {
    const [holderName = '', holderEmail = '', studentRef = '', title = '', kind = '', awardedDate = ''] = line.split(',').map((v) => v.trim());
    return { holderName, holderEmail, studentRef, title, kind: KINDS.find((k) => k === kind.toLowerCase()) ?? 'other', awardedDate };
  });
}

/** Imported rows are private drafts: nothing is published and no account is created. */
export function importGraduates(state: DemoState, actor: PersonaId, cohortId: string, text: string): AcademicResult {
  const cohort = getAcademicState(state).cohorts.find((c) => c.id === cohortId);
  if (!cohort) return fail(state, 'cohort_not_found');
  if (!academicAccess(state, actor, cohort.orgId).cohorts) return fail(state, 'academic_permission_required');
  const rows = parseGraduateCsv(text);
  if (!rows.length) return fail(state, 'import_empty');
  let next = state;
  for (const row of rows) {
    const record = newRecord(next, actor, { ...row, orgId: cohort.orgId, purpose: 'issue', cohortId }, 'imported');
    next = put(next, { records: [...getAcademicState(next).records, record] });
  }
  return done(audit(next, actor, cohort.orgId, 'graduates_imported', `Imported ${rows.length} graduate row(s) into ${cohort.name}.`), { count: rows.length });
}

/** Lets a person correct an incomplete imported row, or drop a duplicate draft. */
export function fixDraftRecord(state: DemoState, actor: PersonaId, id: string, change: { holderEmail?: string; remove?: boolean }): AcademicResult {
  const r = findRecord(state, id);
  if (!r || r.status !== 'draft') return fail(state, 'record_not_found');
  if (!academicAccess(state, actor, r.orgId).cohorts) return fail(state, 'academic_permission_required');
  // A removed draft was never issued; it is kept as declined so the import stays traceable.
  return done(patchRecord(state, id, (x) => (change.remove ? { ...x, status: 'declined', history: [...x.history, event(state, actor, 'declined', 'Removed from the draft batch.')] } : { ...x, holderEmail: (change.holderEmail ?? '').trim().toLowerCase() })));
}

/** Applies one step to every eligible record of a cohort; reports how many moved. */
export function cohortStep(state: DemoState, actor: PersonaId, cohortId: string, step: 'approve' | 'issue' | 'invite'): AcademicResult {
  const run = step === 'approve' ? approveRecord : step === 'issue' ? issueRecord : inviteHolder;
  const from = step === 'approve' ? 'draft' : step === 'issue' ? 'approved' : 'issued';
  let next = state;
  let count = 0;
  let blocked: string | undefined;
  for (const r of getAcademicState(state).records.filter((x) => x.cohortId === cohortId && x.status === from && !(step === 'invite' && x.claimReference))) {
    const res = run(next, actor, r.id);
    if (res.error) blocked = res.error;
    else { next = res.nextState; count += 1; }
  }
  return count ? done(next, { count }) : fail(state, blocked ?? 'nothing_eligible');
}

export function cohortProgress(state: DemoState, cohortId: string) {
  const rows = getAcademicState(state).records.filter((r) => r.cohortId === cohortId && r.status !== 'declined');
  const n = (f: (r: AcademicRecord) => boolean) => rows.filter(f).length;
  return {
    total: rows.length,
    draft: n((r) => r.status === 'draft'),
    approved: n((r) => r.status === 'approved'),
    issued: n((r) => r.status === 'issued' || r.status === 'claimed'),
    invited: n((r) => Boolean(r.claimReference)),
    claimed: n((r) => r.status === 'claimed'),
    problems: n((r) => r.status === 'draft' && recordProblems(state, r).length > 0),
  };
}

/* ------------------------------------------------------------------ partnerships */

export function addPartnership(state: DemoState, actor: PersonaId, input: { orgId: string; kind: NonNullable<InstitutionalPartnership['kind']>; partnerName: string; purpose: string }): AcademicResult {
  if (!academicAccess(state, actor, input.orgId).partnerships) return fail(state, 'academic_permission_required');
  if (!input.partnerName.trim() || !input.purpose.trim()) return fail(state, 'partnership_scope_required');
  const inst = getInstitutionalState(state);
  const p: InstitutionalPartnership = {
    id: nextId('partnership-aca', inst.partnerships), leadOrgId: input.orgId, partnerOrgId: '', partnerName: input.partnerName.trim(), kind: input.kind,
    scopeEn: input.purpose.trim(), scopeFr: input.purpose.trim(), status: 'pending', dataAccess: 'public_discovery_only',
    createdAt: state.currentReferenceDate, createdByPersonId: actor, note: 'Grants no access to academic records, graduate information or verification.',
  };
  return done(audit({ ...state, institutional: { ...inst, partnerships: [...inst.partnerships, p] } }, actor, input.orgId, 'partnership_created', `Partnership recorded: ${p.partnerName}.`), { id: p.id });
}

export const partnershipsOf = (state: DemoState, orgId: string) => getInstitutionalState(state).partnerships.filter((p) => p.leadOrgId === orgId || p.partnerOrgId === orgId);
export const partnerNameOf = (state: DemoState, orgId: string, p: InstitutionalPartnership) =>
  p.partnerName ?? state.organisations.find((o) => o.id === (p.leadOrgId === orgId ? p.partnerOrgId : p.leadOrgId))?.name ?? '';

/* ------------------------------------------------------------------ enquiries */

function addEnquiry(state: DemoState, input: Omit<AcademicEnquiry, 'id' | 'messages' | 'status'> & { text: string; from: 'institution' | 'other'; authorName: string }): DemoState {
  const { text, from, authorName, ...rest } = input;
  const list = getAcademicState(state).enquiries;
  return put(state, { enquiries: [...list, { ...rest, id: nextId('aenq', list), status: from === 'institution' ? 'answered' : 'open', messages: [{ at: state.currentReferenceDate, from, authorName, text }] }] });
}

/** Which topics a member may read and answer. */
export function mayHandleTopic(state: DemoState, actor: PersonaId, orgId: string, topic: EnquiryTopic): boolean {
  const a = academicAccess(state, actor, orgId);
  if (topic === 'partnership') return a.partnerships;
  if (topic === 'onboarding') return a.cohorts || a.invite;
  return a.review || a.confirm || a.issue;
}

export const listEnquiries = (state: DemoState, actor: PersonaId, orgId: string) =>
  getAcademicState(state).enquiries.filter((e) => e.orgId === orgId && mayHandleTopic(state, actor, orgId, e.topic) && (academicAccess(state, actor, orgId).member || Boolean(e.requestId)));
export const enquiriesOfPerson = (state: DemoState, actor: PersonaId) => getAcademicState(state).enquiries.filter((e) => e.personId === actor);

/** The holder raises a correction on their own record. */
export function raiseCorrection(state: DemoState, actor: PersonaId, recordId: string, text: string): AcademicResult {
  const r = findRecord(state, recordId);
  if (actor === 'visitor' || !r || r.holderPersonId !== actor) return fail(state, 'record_not_found');
  if (!text.trim()) return fail(state, 'review_note_required');
  const name = state.people[actor].fullName;
  return done(addEnquiry(state, { orgId: r.orgId, topic: 'correction', recordId, personId: actor, counterparty: name, text: text.trim(), from: 'other', authorName: name }));
}

export function replyEnquiry(state: DemoState, actor: PersonaId, enquiryId: string, text: string): AcademicResult {
  const e = getAcademicState(state).enquiries.find((x) => x.id === enquiryId);
  if (actor === 'visitor' || !e || !text.trim()) return fail(state, 'enquiry_not_found');
  const fromPerson = e.personId === actor;
  if (!fromPerson && (!mayHandleTopic(state, actor, e.orgId, e.topic) || (!academicAccess(state, actor, e.orgId).member && !e.requestId))) return fail(state, 'academic_permission_required');
  const message = { at: state.currentReferenceDate, from: fromPerson ? ('other' as const) : ('institution' as const), authorName: state.people[actor].fullName, text: text.trim() };
  let next = put(state, { enquiries: getAcademicState(state).enquiries.map((x) => (x.id === enquiryId ? { ...x, status: fromPerson ? 'open' : 'answered', messages: [...x.messages, message] } : x)) });
  // The holder's answer returns a request awaiting clarification to the review queue.
  if (fromPerson && e.requestId) {
    const inst = getInstitutionalState(next);
    next = { ...next, institutional: { ...inst, credentialRequests: inst.credentialRequests.map((r) => (r.id === e.requestId && r.status === 'clarification_requested' ? { ...r, status: 'pending' as const } : r)) } };
  }
  return done(next);
}

/* ------------------------------------------------------------------ overview */

const hasAcademicDuty = (state: DemoState, actor: PersonaId, orgId: string) => {
  const a = academicAccess(state, actor, orgId);
  return a.review || a.confirm || a.issue || a.cohorts || a.invite;
};

export function academicOverview(state: DemoState, actor: PersonaId, orgId: string) {
  if (!academicAccess(state, actor, orgId).member) return null;
  const requests = getInstitutionalState(state).credentialRequests.filter((r) => r.institutionOrgId === orgId);
  const { records, cohorts } = getAcademicState(state);
  const mine = records.filter((r) => r.orgId === orgId);
  const programmes = cohorts.filter((c) => c.orgId === orgId).map((c) => ({ cohort: c, progress: cohortProgress(state, c.id) }));
  return {
    pending: requests.filter((r) => r.status === 'pending').length,
    clarification: requests.filter((r) => r.status === 'clarification_requested').length,
    confirmed: requests.filter((r) => r.status === 'verified').length + mine.filter((r) => r.purpose === 'confirm' && r.status === 'claimed').length,
    issued: mine.filter((r) => r.purpose === 'issue' && (r.status === 'issued' || r.status === 'claimed')).length,
    awaitingClaim: mine.filter((r) => r.purpose === 'issue' && r.status === 'issued').length,
    activeProgrammes: programmes.filter((p) => p.progress.total === 0 || p.progress.claimed < p.progress.total).length,
    drafts: mine.filter((r) => r.status === 'draft').length,
    programmes,
    enquiries: listEnquiries(state, actor, orgId).filter((e) => e.status === 'open').length,
    activity: hasAcademicDuty(state, actor, orgId) ? getInstitutionalState(state).audit.filter((a) => a.orgId === orgId).slice(-5).reverse() : [],
  };
}
