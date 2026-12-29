import { recordConcernsOrg } from './orgAuthority';
/**
 * What an employer organisation adds to the shared talent tools: verification access, representative
 * nomination and the recruitment outcome. Identity and representative checks are simulated.
 */
import type { DemoState, PersonaId, RepresentativeNomination, Attestation, WorkRecord } from './types';
import type { RecruitmentOutcome } from './bidderTypes';
import { conflictBlock, hasInstitutionalPermissionRaw, isAccountActive } from './evaluation';
import { hasOrgIssuingAuthority, hasOrgVerificationAuthority, withAuthorityLost } from './orgAuthority';
import { hasPartnerRelationship } from './organisationIdentity';
import { isEmployer } from './permissions';
import { orgVerificationItems } from './projections';
import { findBidderAssignment, firmCan, getBidderState, teamPlan } from './bidder';

type Id = Exclude<PersonaId, 'visitor'>;
type Result = { nextState: DemoState; error?: string };
const fail = (state: DemoState, error: string): Result => ({ nextState: state, error });

const memberships = (state: DemoState, personId: PersonaId, orgId: string) =>
  (state.institutional?.memberships ?? []).filter((m) => m.personId === personId && m.orgId === orgId);

/** Who may open the verification workspace, answer in it and issue from it. */
export function employerAccess(state: DemoState, actor: PersonaId, orgId: string) {
  const org = state.organisations.find((o) => o.id === orgId);
  const approved = Boolean(org && org.claimStatus === 'approved' && isEmployer(state, orgId) && isAccountActive(state, actor));
  const member = approved && memberships(state, actor, orgId).some((m) => m.authorityStatus === 'active');
  const respond = approved && hasOrgVerificationAuthority(state, orgId, actor);
  const issue = approved && hasOrgIssuingAuthority(state, orgId, actor);
  const view = respond || issue || (member && (['verification.view', 'verification.respond', 'records.issue'] as const).some((p) => hasInstitutionalPermissionRaw(state, actor, orgId, p)));
  const rep = org?.representatives.find((r) => r.personId === actor && r.authorityStatus === 'active');
  return { member, view, respond, issue, representative: Boolean(rep) };
}

export const listVerificationRequests = (state: DemoState, actor: PersonaId, orgId: string) =>
  employerAccess(state, actor, orgId).view ? orgVerificationItems(state, orgId) : [];

export const listOrgConfirmations = (state: DemoState, actor: PersonaId, orgId: string): Attestation[] =>
  employerAccess(state, actor, orgId).view ? state.attestations.filter((a) => a.issuerOrgId === orgId) : [];

/** The kind of confirmation, so a personal reply is never read as the organisation's own. */
export function confirmationKind(a: Pick<Attestation, 'sourceType' | 'issuerOrgId'>): 'official' | 'professional' | 'personal' {
  if (a.sourceType === 'organisation' && a.issuerOrgId) return 'official';
  return a.sourceType === 'peer' ? 'personal' : 'professional';
}

/** The record holder sends their own record to an organisation for official confirmation. */
export function requestOrganisationVerification(state: DemoState, actor: PersonaId, recordId: string, orgId: string): Result {
  const record: WorkRecord | undefined = state.workRecords.find((r) => r.id === recordId);
  if (!record || record.ownerId !== actor) return fail(state, 'record_not_yours');
  if (!state.organisations.some((o) => o.id === orgId && !hasPartnerRelationship(o))) return fail(state, 'organisation_not_found');
  // An employer is asked only about work the record says was done for it.
  if (isEmployer(state, orgId) && (record.versions.find((v) => v.versionId === record.activeVersionId)?.organisationId !== orgId || !recordConcernsOrg(state, record, orgId))) return fail(state, 'record_names_another_organisation');
  if (record.sharedWithOrgIds.includes(orgId)) return fail(state, 'already_requested');
  return { nextState: { ...state, workRecords: state.workRecords.map((r) => (r.id === recordId ? { ...r, sharedWithOrgIds: [...r.sharedWithOrgIds, orgId] } : r)) } };
}

// ---------- Representatives ----------

const manages = (state: DemoState, actor: PersonaId, orgId: string) => hasInstitutionalPermissionRaw(state, actor, orgId, 'manage.representatives');

export const listNominations = (state: DemoState, orgId: string) => (state.repNominations ?? []).filter((n) => n.orgId === orgId);

/** A request only. Authority appears after the separate, simulated coVouched check. */
export function nominateRepresentative(
  state: DemoState,
  actor: PersonaId,
  orgId: string,
  input: { personId: Id; canVerifyRecords: boolean; canIssueOffers: boolean }
): Result {
  if (actor === 'visitor' || !manages(state, actor, orgId)) return fail(state, 'org_admin_required');
  // A suspension is lifted where it was imposed, never by asking for authority again.
  if (state.organisations.find((o) => o.id === orgId)?.representatives.some((r) => r.personId === input.personId && r.authorityStatus === 'suspended')) return fail(state, 'representative_suspended');
  if (input.personId === actor) return fail(state, 'org_own_access');
  const held = memberships(state, input.personId, orgId).find((m) => m.authorityStatus === 'active');
  if (!held) return fail(state, 'nominee_not_member');
  if (!input.canVerifyRecords && !input.canIssueOffers) return fail(state, 'nominee_needs_power');
  if (listNominations(state, orgId).some((n) => n.personId === input.personId && n.status === 'pending')) return fail(state, 'already_requested');
  const nomination: RepresentativeNomination = {
    id: `nom-${(state.repNominations?.length ?? 0) + 1}`, orgId, personId: input.personId, nominatedByPersonId: actor,
    roleTitle: held.roleTitleEn, canVerifyRecords: input.canVerifyRecords, canIssueOffers: input.canIssueOffers,
    status: 'pending', requestedAt: state.currentReferenceDate,
  };
  return { nextState: { ...state, repNominations: [...(state.repNominations ?? []), nomination] } };
}

/**
 * Stands in for coVouched checking the nomination outside the organisation. It is reachable only from
 * the prototype controls, never from a workspace screen.
 */
export function simulateAuthorityCheck(state: DemoState, nominationId: string, approve: boolean): Result {
  const nomination = state.repNominations?.find((n) => n.id === nominationId && n.status === 'pending');
  const org = state.organisations.find((o) => o.id === nomination?.orgId);
  if (!nomination || !org || org.claimStatus !== 'approved') return fail(state, 'nomination_not_found');
  // Circumstances may have changed since the request was made.
  if (approve && org.representatives.some((r) => r.personId === nomination.personId && r.authorityStatus === 'suspended')) return fail(state, 'representative_suspended');
  if (approve && (!memberships(state, nomination.personId, org.id).some((m) => m.authorityStatus === 'active') || !manages(state, nomination.nominatedByPersonId, org.id))) {
    return fail(state, 'nomination_no_longer_valid');
  }
  const person = state.people[nomination.personId];
  const entry = {
    personId: nomination.personId, personName: person.fullName, roleTitle: nomination.roleTitle, authorityStatus: 'active' as const,
    canVerifyRecords: nomination.canVerifyRecords, canIssueOffers: nomination.canIssueOffers, canManageRepresentatives: false,
    scopeNote: `Recognised after a simulated authority check for ${org.name}.`, updatedAt: state.currentReferenceDate,
  };
  return {
    nextState: {
      ...state,
      repNominations: state.repNominations!.map((n) => (n.id === nominationId ? { ...n, status: approve ? 'approved' : 'declined', decidedAt: state.currentReferenceDate } : n)),
      organisations: approve
        ? state.organisations.map((o) => (o.id === org.id ? { ...o, representatives: [...o.representatives.filter((r) => r.personId !== nomination.personId), entry] } : o))
        : state.organisations,
    },
  };
}

/** Removing authority needs no external check. Restoring it needs a new nomination. */
export function revokeRepresentative(state: DemoState, actor: PersonaId, orgId: string, personId: Id): Result {
  if (!manages(state, actor, orgId)) return fail(state, 'org_admin_required');
  if (personId === actor) return fail(state, 'org_own_access');
  // Only live authority is removed: turning a suspension into a removal would let it be requested again.
  if (state.organisations.find((o) => o.id === orgId)?.representatives.some((r) => r.personId === personId && r.authorityStatus === 'suspended')) return fail(state, 'representative_suspended');
  const next: DemoState = {
    ...state,
    organisations: state.organisations.map((o) => (o.id === orgId ? { ...o, representatives: o.representatives.map((r) => (r.personId === personId && r.authorityStatus === 'active' ? { ...r, authorityStatus: 'revoked' as const, updatedAt: state.currentReferenceDate } : r)) } : o)),
  };
  // A request made before the removal cannot later restore the authority.
  const nominations = next.repNominations?.map((n) => (n.orgId === orgId && n.personId === personId && n.status === 'pending' ? { ...n, status: 'declined' as const, decidedAt: state.currentReferenceDate } : n));
  return { nextState: withAuthorityLost({ ...next, repNominations: nominations }, orgId, personId) };
}

// ---------- Recruitment outcome ----------

export const getOutcome = (state: DemoState, actor: PersonaId, assignmentId: string): RecruitmentOutcome | undefined => {
  const meta = findBidderAssignment(state, actor, assignmentId);
  return meta && firmCan(state, actor, meta.orgId, 'decision.record', 'reports.view') ? getBidderState(state).outcomes?.find((o) => o.assignmentId === assignmentId) : undefined;
};

/** Records the employer's decision and closes the assignment. It changes nothing on anyone's Work Passport. */
export function recordOutcome(
  state: DemoState,
  actor: PersonaId,
  assignmentId: string,
  input: { result: RecruitmentOutcome['result']; personId?: Id; note: string }
): Result {
  const meta = findBidderAssignment(state, actor, assignmentId);
  if (!meta || actor === 'visitor' || !isEmployer(state, meta.orgId)) return fail(state, 'assignment_not_found');
  if (!firmCan(state, actor, meta.orgId, 'decision.record')) return fail(state, 'institutional_permission_required');
  const conflicted = conflictBlock(state, actor, assignmentId);
  if (conflicted) return fail(state, conflicted);
  if (meta.stage === 'completed' || meta.stage === 'archived') return fail(state, 'assignment_closed');
  if (!input.note.trim()) return fail(state, 'outcome_reason_required');
  if (input.result === 'selected' && !teamPlan(state, actor, assignmentId).some((r) => r.candidates.some((c) => c.personId === input.personId))) {
    return fail(state, 'outcome_needs_applicant');
  }
  const b = getBidderState(state);
  const outcome: RecruitmentOutcome = {
    assignmentId, orgId: meta.orgId, result: input.result, personId: input.result === 'selected' ? input.personId : undefined,
    note: input.note.trim(), at: state.currentReferenceDate, byPersonId: actor,
  };
  return {
    nextState: {
      ...state,
      bidder: {
        ...b,
        outcomes: [...(b.outcomes ?? []), outcome],
        assignments: b.assignments.map((a) => (a.id === assignmentId ? { ...a, stage: 'completed' as const, closedAt: state.currentReferenceDate } : a)),
      },
    },
  };
}
