import { findOrganisationByName } from './personalWorkspace';
import type { WorkRecord } from './types';
/**
 * Who may confirm records for an organisation. Membership and representative entries are two
 * records of the same person: a suspension in either one removes the authority.
 */
import type { DemoState, PersonaId } from './types';
import { isEmployer } from './permissions';
import { isAccountActive } from './evaluation';

function hasOrgAuthority(state: DemoState, orgId: string | undefined, personId: PersonaId, power: 'canVerifyRecords' | 'canIssueOffers'): boolean {
  const org = state.organisations.find((o) => o.id === orgId);
  const rep = org?.representatives.find((r) => r.personId === personId);
  if (!org || org.claimStatus !== 'approved' || !rep || rep.authorityStatus !== 'active' || !rep[power]) return false;
  if (!isAccountActive(state, personId)) return false;
  const held = (state.institutional?.memberships ?? []).filter((m) => m.orgId === orgId && m.personId === personId);
  if (held.some((m) => m.authorityStatus !== 'active')) return false;
  // In an employer organisation, a representative who is also a member acts only while that permission is delegated to them.
  const needed = power === 'canVerifyRecords' ? 'verification.respond' : 'records.issue';
  return !held.length || !isEmployer(state, org.id) || held.some((m) => m.permissions.includes(needed));
}
/** In an employer organisation, a member sees requests and offers only with a delegated records permission. */
export function mayViewOrgRecords(state: DemoState, orgId: string, personId: PersonaId): boolean {
  if (!isAccountActive(state, personId)) return false;
  const held = (state.institutional?.memberships ?? []).filter((m) => m.orgId === orgId && m.personId === personId);
  if (held.some((m) => m.authorityStatus !== 'active')) return false;
  return !held.length || !isEmployer(state, orgId) || held.some((m) => ['verification.view', 'verification.respond', 'records.issue'].some((p) => (m.permissions as string[]).includes(p)));
}

/**
 * Whether a shared record is this organisation's to see and answer. Work linked to another claimed
 * organisation is not; nor is work an employer is linked to but whose name has since been changed.
 */
export function recordConcernsOrg(state: DemoState, record: WorkRecord, orgId: string): boolean {
  const version = record.versions.find((v) => v.versionId === record.activeVersionId);
  const linked = version?.organisationId;
  if (!linked) return true;
  if (linked !== orgId) return !state.organisations.some((o) => o.id === linked && o.claimStatus === 'approved');
  return !isEmployer(state, orgId) || findOrganisationByName(state.organisations, version.organisationName)?.id === orgId;
}

export const hasOrgVerificationAuthority = (state: DemoState, orgId: string | undefined, personId: PersonaId) =>
  hasOrgAuthority(state, orgId, personId, 'canVerifyRecords');
export const hasOrgIssuingAuthority = (state: DemoState, orgId: string | undefined, personId: PersonaId) =>
  hasOrgAuthority(state, orgId, personId, 'canIssueOffers');

/**
 * An academic institution is responsible only for the qualifications it awarded: in that capacity it
 * confirms or reviews nothing else. Compares directory identities, never display names. Organisations
 * of other types are not limited by this rule.
 */
export const withinAwardAuthority = (state: DemoState, orgId: string, awardingOrgId: string | undefined) =>
  awardingOrgId === orgId || !state.organisations.some((o) => o.id === orgId && o.workspaceType === 'academic');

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
