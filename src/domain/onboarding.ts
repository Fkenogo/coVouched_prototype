import { DemoState, PersonaId } from './types';
import { createInitialDemoState } from './fixtures';

/** The single persona slot used for simulated new-account registration. */
export const REGISTRANT_PERSONA = 'jeanne' as const;

export type RegisterOutcome =
  | { outcome: 'created'; nextState: DemoState }
  | { outcome: 'returning'; personaId: Exclude<PersonaId, 'visitor'>; hasActivePassport: boolean }
  | { outcome: 'slot_in_use'; existingName: string };

export const isValidEmail = (email: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

const norm = (s: string) => s.trim().toLowerCase();

/**
 * Simulated registration. No real account or authentication exists.
 * - Email already known (a registrant or fixture person) -> returning user, no new account.
 * - Registrant slot already used by a different email -> slot_in_use (caller may reset the slot).
 * - Otherwise the entered name and email become the demo registrant's account.
 */
export function registerDemoAccount(
  state: DemoState,
  input: { fullName: string; email: string }
): RegisterOutcome {
  const email = norm(input.email);
  if (state.registrant && norm(state.registrant.email) === email) {
    const pp = state.passports.find((p) => p.ownerId === REGISTRANT_PERSONA);
    return {
      outcome: 'returning',
      personaId: REGISTRANT_PERSONA,
      hasActivePassport: pp?.status === 'active',
    };
  }
  for (const person of Object.values(state.people)) {
    if (person.id === REGISTRANT_PERSONA && !state.registrant) continue;
    if (person.privateEmail && norm(person.privateEmail) === email) {
      const pp = state.passports.find((p) => p.ownerId === person.id);
      return { outcome: 'returning', personaId: person.id, hasActivePassport: pp?.status === 'active' };
    }
  }
  if (state.registrant) {
    return { outcome: 'slot_in_use', existingName: state.registrant.fullName };
  }
  const base = state.people[REGISTRANT_PERSONA];
  return {
    outcome: 'created',
    nextState: {
      ...state,
      registrant: {
        fullName: input.fullName.trim(),
        email: input.email.trim(),
        registeredAt: state.currentReferenceDate,
      },
      people: {
        ...state.people,
        [REGISTRANT_PERSONA]: {
          ...base,
          fullName: input.fullName.trim(),
          privateEmail: input.email.trim(),
          headlineEn: 'New Work Passport owner',
          headlineFr: 'Nouveau titulaire de passeport professionnel',
          bioEn: '',
          bioFr: '',
          sectorEn: 'Not specified',
          sectorFr: 'Non précisé',
          skills: [],
          interests: [],
          availability: 'not_currently_seeking',
          roleSummaryEn: 'Newly registered · building a Work Passport',
          roleSummaryFr: 'Nouvelle inscription · constitution du passeport',
        },
      },
    },
  };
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
  const { registrant: _removed, ...rest } = state;
  void _removed;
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
