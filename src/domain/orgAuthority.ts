/**
 * Who may confirm records for an organisation. Membership and representative entries are two
 * records of the same person: a suspension in either one removes the authority.
 */
import type { DemoState, PersonaId } from './types';

function hasOrgAuthority(state: DemoState, orgId: string | undefined, personId: PersonaId, power: 'canVerifyRecords' | 'canIssueOffers'): boolean {
  const org = state.organisations.find((o) => o.id === orgId);
  const rep = org?.representatives.find((r) => r.personId === personId);
  if (!org || org.claimStatus !== 'approved' || !rep || rep.authorityStatus !== 'active' || !rep[power]) return false;
  return !(state.institutional?.memberships ?? []).some((m) => m.orgId === orgId && m.personId === personId && m.authorityStatus !== 'active');
}
export const hasOrgVerificationAuthority = (state: DemoState, orgId: string | undefined, personId: PersonaId) =>
  hasOrgAuthority(state, orgId, personId, 'canVerifyRecords');
export const hasOrgIssuingAuthority = (state: DemoState, orgId: string | undefined, personId: PersonaId) =>
  hasOrgAuthority(state, orgId, personId, 'canIssueOffers');

/** Marks every confirmation this person issued for the organisation. Restoring them later leaves the mark. */
export function withAuthorityLost(state: DemoState, orgId: string, personId: PersonaId): DemoState {
  const lost = (a: DemoState['attestations'][number]) =>
    a.issuerOrgId === orgId && a.issuerPersonId === personId && a.status === 'confirmed' && !a.authorityLostAt;
  if (!state.attestations.some(lost)) return state;
  return { ...state, attestations: state.attestations.map((a) => (lost(a) ? { ...a, authorityLostAt: state.currentReferenceDate } : a)) };
}

/** Applies suspensions recorded before confirmations carried the mark. */
export function reconcileAuthority(state: DemoState): DemoState {
  const lapsed = [
    ...state.organisations.flatMap((o) => o.representatives.filter((r) => r.authorityStatus !== 'active').map((r) => [o.id, r.personId] as const)),
    ...(state.institutional?.memberships ?? []).filter((m) => m.authorityStatus !== 'active').map((m) => [m.orgId, m.personId] as const),
  ];
  return lapsed.reduce((s, [orgId, personId]) => withAuthorityLost(s, orgId, personId), state);
}
