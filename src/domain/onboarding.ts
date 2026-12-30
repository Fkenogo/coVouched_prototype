import { DemoState, PersonaId } from './types';
import { createInitialDemoState } from './fixtures';

/** The single persona slot used for simulated new-account registration. */
export const REGISTRANT_PERSONA = 'jeanne' as const;

export type RegisterOutcome =
  | { outcome: 'created'; nextState: DemoState }
  | { outcome: 'duplicate_email' }
  | { outcome: 'slot_in_use'; existingName: string };

export const isValidEmail = (email: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

export interface PasswordChecks {
  minLength: boolean;
  hasLetter: boolean;
  hasNumber: boolean;
}
export const PASSWORD_MIN_LENGTH = 8;

export function checkPassword(password: string): PasswordChecks & { ok: boolean } {
  const minLength = password.length >= PASSWORD_MIN_LENGTH;
  const hasLetter = /[A-Za-z\u00C0-\u024F]/.test(password);
  const hasNumber = /\d/.test(password);
  return { minLength, hasLetter, hasNumber, ok: minLength && hasLetter && hasNumber };
}

/**
 * SIMULATED digest (cyrb53 over salt + password). It exists only so the prototype never keeps a
 * readable password. It is NOT cryptographically secure and must not be used for real accounts.
 */
export function simulatedDigest(password: string, salt: string): string {
  const str = `${salt}:${password}`;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

const norm = (s: string) => s.trim().toLowerCase();

export type RegistrantStage = 'no_passport' | 'drafting' | 'active';

/** Where a signed-in registrant stands. An account always exists independently of a passport. */
export function registrantStage(state: DemoState): RegistrantStage {
  const pp = state.passports.find((p) => p.ownerId === REGISTRANT_PERSONA);
  if (pp?.status === 'active') return 'active';
  const hasRecords = state.workRecords.some((r) => r.ownerId === REGISTRANT_PERSONA);
  if (state.registrant?.passportStarted || hasRecords) return 'drafting';
  // Seeded demo persona Jeanne (no registrant) keeps her original fixture behaviour.
  return state.registrant ? 'no_passport' : 'drafting';
}

/**
 * Simulated account registration (name, email, password only). No real account or authentication
 * exists. Does not create a passport. The caller signs the new account in.
 */
export function registerDemoAccount(
  state: DemoState,
  input: { fullName: string; email: string; password: string }
): RegisterOutcome {
  const email = norm(input.email);
  if (state.registrant && norm(state.registrant.email) === email) return { outcome: 'duplicate_email' };
  for (const person of Object.values(state.people)) {
    if (person.id === REGISTRANT_PERSONA && !state.registrant) continue;
    if (person.privateEmail && norm(person.privateEmail) === email) return { outcome: 'duplicate_email' };
  }
  if (state.registrant) return { outcome: 'slot_in_use', existingName: state.registrant.fullName };
  const base = state.people[REGISTRANT_PERSONA];
  const salt = `s${state.currentReferenceDate}-${email.length}-${input.fullName.length}`;
  return {
    outcome: 'created',
    nextState: {
      ...state,
      registrant: {
        fullName: input.fullName.trim(),
        email: input.email.trim(),
        registeredAt: state.currentReferenceDate,
        passwordSalt: salt,
        passwordDigest: simulatedDigest(input.password, salt),
        passportStarted: false,
      },
      people: {
        ...state.people,
        [REGISTRANT_PERSONA]: {
          ...base,
          fullName: input.fullName.trim(),
          privateEmail: input.email.trim(),
          privatePhone: '',
          headlineEn: 'New coVouched member',
          headlineFr: 'Nouveau membre coVouched',
          bioEn: '',
          bioFr: '',
          sectorEn: 'Not specified',
          sectorFr: 'Non précisé',
          skills: [],
          interests: [],
          availability: 'not_currently_seeking',
          roleSummaryEn: 'Registered account · no Work Passport yet',
          roleSummaryFr: 'Compte créé · pas encore de passeport',
        },
      },
    },
  };
}

export type SignInResult =
  | { ok: true; personaId: typeof REGISTRANT_PERSONA; stage: RegistrantStage }
  | { ok: false; reason: 'invalid_credentials' };

/** Simulated sign-in. Same message for unknown email and wrong password. */
export function signInDemoAccount(
  state: DemoState,
  input: { email: string; password: string }
): SignInResult {
  const r = state.registrant;
  if (
    !r ||
    !r.passwordSalt ||
    !r.passwordDigest ||
    norm(r.email) !== norm(input.email) ||
    simulatedDigest(input.password, r.passwordSalt) !== r.passwordDigest
  ) {
    return { ok: false, reason: 'invalid_credentials' };
  }
  return { ok: true, personaId: REGISTRANT_PERSONA, stage: registrantStage(state) };
}

/** The user chose "Create your Work Passport". Until now no passport content exists. */
export function startWorkPassport(state: DemoState): DemoState {
  if (!state.registrant) return state;
  return { ...state, registrant: { ...state.registrant, passportStarted: true } };
}

/**
 * Clears only the registrant slot (the registrant's account, passport, records, requests and
 * share links) back to its seeded state. Every other persona and workspace is untouched.
 */
export function resetRegistrantSlot(state: DemoState): DemoState {
  const fresh = createInitialDemoState();
  const recordIds = new Set(
    state.workRecords.filter((r) => r.ownerId === REGISTRANT_PERSONA).map((r) => r.id)
  );
  const { registrant: _removed, passportDraft: _draft, ...rest } = state;
  void _removed;
  void _draft;
  return {
    ...rest,
    people: { ...state.people, [REGISTRANT_PERSONA]: fresh.people[REGISTRANT_PERSONA] },
    passports: state.passports.map((p) =>
      p.ownerId === REGISTRANT_PERSONA
        ? fresh.passports.find((f) => f.ownerId === REGISTRANT_PERSONA) ?? p
        : p
    ),
    workRecords: state.workRecords.filter((r) => r.ownerId !== REGISTRANT_PERSONA),
    attestations: state.attestations.filter((a) => !recordIds.has(a.recordId)),
    invitations: state.invitations.filter(
      (i) => !recordIds.has(i.recordId) && i.invitedById !== REGISTRANT_PERSONA
    ),
    shareGrants: state.shareGrants.filter((g) => g.ownerId !== REGISTRANT_PERSONA),
    enquiries: state.enquiries.filter(
      (e) => e.fromPersonId !== REGISTRANT_PERSONA && e.toPersonId !== REGISTRANT_PERSONA
    ),
    // Invitations and requests addressed to the previous person must not reach the next one.
    partnerDrafts: [
      ...state.partnerDrafts.filter((x) => x.intendedPersonId !== REGISTRANT_PERSONA),
      ...fresh.partnerDrafts.filter((x) => x.intendedPersonId === REGISTRANT_PERSONA),
    ],
    partnerShortlists: state.partnerShortlists.filter((x) => x.ownerId !== REGISTRANT_PERSONA),
    // Permissions and grants were given by the previous person, so they end with their account.
    // Stored snapshots, assessments and reports are history and stay as they were.
    evaluationPermissions: state.evaluationPermissions?.filter((p) => p.personId !== REGISTRANT_PERSONA),
    evaluation: state.evaluation && {
      ...state.evaluation,
      candidateShares: state.evaluation.candidateShares.filter((s) => s.personId !== REGISTRANT_PERSONA),
      evidenceRequests: state.evaluation.evidenceRequests.filter((r) => r.targetPersonId !== REGISTRANT_PERSONA),
    },
    opportunityHub: state.opportunityHub && {
      ...state.opportunityHub,
      applications: state.opportunityHub.applications.filter((a) => a.personId !== REGISTRANT_PERSONA),
      saved: state.opportunityHub.saved.filter((s) => s.personId !== REGISTRANT_PERSONA),
      invitations: state.opportunityHub.invitations?.filter((i) => i.personId !== REGISTRANT_PERSONA),
      recommendationsOff: state.opportunityHub.recommendationsOff.filter((id) => id !== REGISTRANT_PERSONA),
    },
    relationships: state.relationships.filter((r) => r.fromPersonId !== REGISTRANT_PERSONA && r.toPersonId !== REGISTRANT_PERSONA),
    // The slot is reused: nothing viewed, requested or noted under the previous person carries over.
    passportViews: state.passportViews?.filter((v) => v.viewerId !== REGISTRANT_PERSONA && state.passports.find((p) => p.id === v.passportId)?.ownerId !== REGISTRANT_PERSONA),
    accessRequests: state.accessRequests?.filter((r) => r.requesterId !== REGISTRANT_PERSONA && r.ownerId !== REGISTRANT_PERSONA),
    institutionInvites: state.institutionInvites?.filter((i) => i.ownerId !== REGISTRANT_PERSONA),
    academic: state.academic && {
      ...state.academic,
      records: state.academic.records.filter((r) => r.holderPersonId !== REGISTRANT_PERSONA),
      enquiries: state.academic.enquiries.filter((e) => e.personId !== REGISTRANT_PERSONA),
    },
    institutional: state.institutional && {
      ...state.institutional,
      credentialRequests: state.institutional.credentialRequests.filter((r) => r.ownerPersonId !== REGISTRANT_PERSONA),
    },
    agency: state.agency && {
      ...state.agency,
      representations: state.agency.representations.filter((r) => r.personId !== REGISTRANT_PERSONA),
      opportunities: state.agency.opportunities.filter((r) => r.personId !== REGISTRANT_PERSONA),
      presentations: state.agency.presentations.filter((r) => r.personId !== REGISTRANT_PERSONA),
      recommendations: state.agency.recommendations.filter((r) => r.personId !== REGISTRANT_PERSONA),
    },
    endorsements: state.endorsements.filter((e) => e.recipientPersonId !== REGISTRANT_PERSONA && e.endorserPersonId !== REGISTRANT_PERSONA),
    recommendations: state.recommendations.filter((r) => r.recipientPersonId !== REGISTRANT_PERSONA && r.authorPersonId !== REGISTRANT_PERSONA),
    orgIssuedOffers: state.orgIssuedOffers.filter((o) => o.recipientPersonId !== REGISTRANT_PERSONA),
    credentials: [
      ...state.credentials.filter((c) => c.ownerId !== REGISTRANT_PERSONA),
      ...fresh.credentials.filter((c) => c.ownerId === REGISTRANT_PERSONA),
    ],
  };
}

/**
 * Removes a record from a passport. Records that already carry verification activity
 * (invitations or confirmations) cannot be silently deleted.
 */
export function removeWorkRecord(
  state: DemoState,
  recordId: string
): { nextState: DemoState; error?: 'record_has_verification' | 'not_found' } {
  const record = state.workRecords.find((r) => r.id === recordId);
  if (!record) return { nextState: state, error: 'not_found' };
  const hasActivity =
    state.attestations.some((a) => a.recordId === recordId) ||
    state.invitations.some((i) => i.recordId === recordId);
  if (hasActivity) return { nextState: state, error: 'record_has_verification' };
  return {
    nextState: { ...state, workRecords: state.workRecords.filter((r) => r.id !== recordId) },
  };
}

export function setPersonHeadline(
  state: DemoState,
  personId: Exclude<PersonaId, 'visitor'>,
  headline: string
): DemoState {
  const h = headline.trim();
  if (!h) return state;
  return {
    ...state,
    people: {
      ...state.people,
      [personId]: { ...state.people[personId], headlineEn: h, headlineFr: h },
    },
  };
}

export function summariseVisibility(state: DemoState, ownerId: Exclude<PersonaId, 'visitor'>) {
  const records = state.workRecords.filter((r) => r.ownerId === ownerId);
  const publicCount = records.filter((r) => r.visibility === 'public').length;
  return { total: records.length, publicCount, privateCount: records.length - publicCount };
}
