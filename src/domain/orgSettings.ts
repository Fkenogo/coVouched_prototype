/**
 * Organisation administration: profile, members and access, billing contact.
 * Only a member holding 'manage.representatives' may change anything or see members and billing.
 * Billing is synthetic: nothing is charged and no subscription is enforced.
 */
import type { DemoState, InstitutionMembership, InstitutionalPermission, InstitutionWorkspaceType, OrganisationInvitation, Person, PersonaId, OrganisationSettings } from './types';
import type { InstitutionalAuditEntry } from './institutionalTypes';
import { withAuthorityLost } from './orgAuthority';
import { EMPLOYER_ONLY, isBidderFirm, isEmployer, isRecruitmentAgency, permissionsFor, runsTalentTools } from './permissions';
import { checkPassword } from './onboarding';
import { getInstitutionalState, getInstitutionMemberships, hasInstitutionalPermission } from './institutional';

export const ORG_ADMIN = 'manage.representatives' as const;

export const canAdministerOrganisation = (state: DemoState, actor: PersonaId, orgId: string) =>
  hasInstitutionalPermission(state, actor, orgId, ORG_ADMIN);

const activeMembership = (state: DemoState, actor: PersonaId, orgId: string) =>
  getInstitutionMemberships(state, actor).find((m) => m.orgId === orgId && m.authorityStatus === 'active');

/** Invitations are delegable on their own; an administrator may always invite. */
export const canInviteMembers = (state: DemoState, actor: PersonaId, orgId: string) =>
  canAdministerOrganisation(state, actor, orgId) || hasInstitutionalPermission(state, actor, orgId, 'members.invite');

/**
 * What this person may give to or take from someone in a workspace of this type: what they hold
 * themselves. A delegated inviter can never pass on administration or the power to invite.
 */
export function delegablePermissions(state: DemoState, actor: PersonaId, orgId: string, type: InstitutionWorkspaceType, forPerson?: PersonaId): InstitutionalPermission[] {
  // Bid preparation also needs a partner-firm profile, which an invitation does not create.
  // Someone who already holds it keeps it listed, so that it can always be taken away.
  const firmStaff = isBidderFirm(state, orgId) || Boolean(forPerson && forPerson !== 'visitor' && (state.people[forPerson]?.partnerOrgId === orgId ||
    getInstitutionMemberships(state, forPerson).some((m) => m.orgId === orgId && m.workspaceType === type && m.permissions.includes('bid.prepare'))));
  const admin = canAdministerOrganisation(state, actor, orgId);
  if (!admin && !canInviteMembers(state, actor, orgId)) return [];
  return permissionsFor(type)
    .map((d) => d.id)
    .filter((id) => id !== 'bid.prepare' || firmStaff)
    .filter((id) => id !== 'passports.intake' || runsTalentTools(state, orgId))
    .filter((id) => !EMPLOYER_ONLY.includes(id) || isEmployer(state, orgId))
    .filter((id) =>
      admin
        ? id === 'members.invite' || hasInstitutionalPermission(state, actor, orgId, id)
        : id !== 'members.invite' && id !== ORG_ADMIN && hasInstitutionalPermission(state, actor, orgId, id)
    );
}

const isMember = (state: DemoState, actor: PersonaId, orgId: string) =>
  getInstitutionMemberships(state, actor).some((m) => m.orgId === orgId && m.authorityStatus === 'active');

export function getOrganisationSettings(state: DemoState, actor: PersonaId, orgId: string) {
  const org = state.organisations.find((o) => o.id === orgId);
  if (!org || !isMember(state, actor, orgId)) return null;
  const admin = canAdministerOrganisation(state, actor, orgId);
  const stored = state.orgSettings?.[orgId];
  const settings: OrganisationSettings = {
    profile: stored?.profile ?? { displayName: org.name, contactEmail: '', address: '' },
    billingContact: stored?.billingContact ?? { name: '', email: '' },
  };
  const institutional = getInstitutionalState(state);
  const canInvite = canInviteMembers(state, actor, orgId);
  return {
    org,
    admin,
    canInvite,
    workspaceType: activeMembership(state, actor, orgId)!.workspaceType,
    profile: settings.profile,
    billingContact: admin ? settings.billingContact : undefined,
    members: admin ? institutional.memberships.filter((m) => m.orgId === orgId) : [],
    invitations: (state.orgInvitations ?? []).filter((i) => i.orgId === orgId && (admin || (canInvite && i.invitedByPersonId === actor))),
    audit: admin ? institutional.audit.filter((a) => a.orgId === orgId && a.action.startsWith('org_')) : [],
  };
}

type Result = { nextState: DemoState; error?: string };

function audited(state: DemoState, actor: PersonaId, orgId: string, action: InstitutionalAuditEntry['action'], detail: string): DemoState {
  const institutional = getInstitutionalState(state);
  return {
    ...state,
    institutional: {
      ...institutional,
      audit: [
        ...institutional.audit,
        { id: `instaudit-org-${institutional.audit.length + 1}`, orgId, at: state.currentReferenceDate, byPersonId: actor as InstitutionMembership['personId'], action, detail },
      ],
    },
  };
}

const EMAIL = /^\S+@\S+\.\S+$/;

export function saveOrganisationProfile(state: DemoState, actor: PersonaId, orgId: string, profile: OrganisationSettings['profile']): Result {
  if (!canAdministerOrganisation(state, actor, orgId)) return { nextState: state, error: 'org_admin_required' };
  if (!profile.displayName.trim()) return { nextState: state, error: 'org_name_required' };
  if (profile.contactEmail && !EMAIL.test(profile.contactEmail)) return { nextState: state, error: 'org_email_invalid' };
  const current = getOrganisationSettings(state, actor, orgId)!;
  // The registered organisation name is verified identity; only the display details change here.
  const next = { ...state, orgSettings: { ...state.orgSettings, [orgId]: { profile, billingContact: current.billingContact! } } };
  return { nextState: audited(next, actor, orgId, 'org_profile_saved', profile.displayName) };
}

export function saveBillingContact(state: DemoState, actor: PersonaId, orgId: string, billingContact: OrganisationSettings['billingContact']): Result {
  if (!canAdministerOrganisation(state, actor, orgId)) return { nextState: state, error: 'org_admin_required' };
  if (billingContact.email && !EMAIL.test(billingContact.email)) return { nextState: state, error: 'org_email_invalid' };
  const current = getOrganisationSettings(state, actor, orgId)!;
  const next = { ...state, orgSettings: { ...state.orgSettings, [orgId]: { profile: current.profile, billingContact } } };
  return { nextState: audited(next, actor, orgId, 'org_billing_contact_saved', billingContact.name) };
}

/** Suspend or restore a member, or give and remove the administrator permission. */
export function setMemberAccess(
  state: DemoState,
  actor: PersonaId,
  membershipId: string,
  change: { suspended?: boolean; admin?: boolean }
): Result {
  const institutional = getInstitutionalState(state);
  const target = institutional.memberships.find((m) => m.id === membershipId);
  if (!target || !canAdministerOrganisation(state, actor, target.orgId)) return { nextState: state, error: 'org_admin_required' };
  // Nobody changes their own access, so an organisation cannot lock out its last administrator.
  if (target.personId === actor) return { nextState: state, error: 'org_own_access' };
  if (target.authorityStatus === 'revoked') return { nextState: state, error: 'org_member_revoked' };
  const next: InstitutionMembership = {
    ...target,
    authorityStatus: change.suspended === undefined ? target.authorityStatus : change.suspended ? 'suspended' : 'active',
    permissions:
      change.admin === undefined
        ? target.permissions
        : [...target.permissions.filter((p) => p !== ORG_ADMIN), ...(change.admin ? [ORG_ADMIN] : [])],
    updatedAt: state.currentReferenceDate,
  };
  let nextState: DemoState = { ...state, institutional: { ...institutional, memberships: institutional.memberships.map((m) => (m.id === membershipId ? next : m)) } };
  // Representative authority follows the membership. A suspension made elsewhere is left as it is.
  if (change.suspended !== undefined) {
    const [from, to] = change.suspended ? (['active', 'suspended'] as const) : (['suspended', 'active'] as const);
    nextState = {
      ...nextState,
      organisations: nextState.organisations.map((o) =>
        o.id === target.orgId
          ? {
              ...o,
              representatives: o.representatives.map((r) =>
                r.personId === target.personId && r.authorityStatus === from && (change.suspended || r.suspendedWithMembership)
                  ? { ...r, authorityStatus: to, suspendedWithMembership: change.suspended, updatedAt: state.currentReferenceDate }
                  : r
              ),
            }
          : o
      ),
    };
    if (change.suspended) nextState = withAuthorityLost(nextState, target.orgId, target.personId);
  }
  const what = change.suspended !== undefined ? (change.suspended ? 'suspended' : 'restored') : change.admin ? 'made administrator' : 'administrator removed';
  return { nextState: audited(nextState, actor, target.orgId, 'org_member_access_changed', `${state.people[target.personId]?.fullName ?? target.personId}: ${what}`) };
}

/** Save a member's role title and permissions. Status is never changed here. */
export function updateMemberAccess(
  state: DemoState,
  actor: PersonaId,
  membershipId: string,
  change: { roleTitle?: string; permissions: InstitutionalPermission[] }
): Result {
  const institutional = getInstitutionalState(state);
  const target = institutional.memberships.find((m) => m.id === membershipId);
  if (!target || !canAdministerOrganisation(state, actor, target.orgId)) return { nextState: state, error: 'org_admin_required' };
  if (target.personId === actor) return { nextState: state, error: 'org_own_access' };
  if (target.authorityStatus === 'revoked') return { nextState: state, error: 'org_member_revoked' };
  const roleTitle = change.roleTitle?.trim();
  if (change.roleTitle !== undefined && !roleTitle) return { nextState: state, error: 'org_role_required' };
  const wanted = [...new Set(change.permissions)];
  const added = wanted.filter((p) => !target.permissions.includes(p));
  const removed = target.permissions.filter((p) => !wanted.includes(p));
  const delegable = delegablePermissions(state, actor, target.orgId, target.workspaceType, target.personId);
  if ([...added, ...removed].some((p) => !delegable.includes(p))) return { nextState: state, error: 'org_permission_not_delegable' };
  const next: InstitutionMembership = {
    ...target,
    ...(roleTitle && roleTitle !== target.roleTitleEn && roleTitle !== target.roleTitleFr ? { roleTitleEn: roleTitle, roleTitleFr: roleTitle } : {}),
    permissions: wanted,
    updatedAt: state.currentReferenceDate,
  };
  const nextState: DemoState = { ...state, institutional: { ...institutional, memberships: institutional.memberships.map((m) => (m.id === membershipId ? next : m)) } };
  return { nextState: audited(nextState, actor, target.orgId, 'org_member_access_changed', `${state.people[target.personId]?.fullName ?? target.personId}: access edited (+${added.length}, -${removed.length})`) };
}

export function addInvitation(
  state: DemoState,
  actor: PersonaId,
  orgId: string,
  input: { name: string; roleTitle?: string; permissions: InstitutionalPermission[] }
): Result {
  if (!canInviteMembers(state, actor, orgId)) return { nextState: state, error: 'org_invite_not_allowed' };
  const name = input.name.trim();
  if (!name) return { nextState: state, error: 'org_invite_name_required' };
  const { workspaceType } = activeMembership(state, actor, orgId)!;
  const permissions = [...new Set(input.permissions)];
  const delegable = delegablePermissions(state, actor, orgId, workspaceType);
  if (permissions.some((p) => !delegable.includes(p))) return { nextState: state, error: 'org_permission_not_delegable' };
  const all = state.orgInvitations ?? [];
  if (all.some((i) => i.orgId === orgId && i.name.toLowerCase() === name.toLowerCase())) return { nextState: state, error: 'org_invite_duplicate' };
  // Random, so a reference can neither be guessed nor issued twice.
  const code = Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[byte % 32]).join('');
  const invitation: OrganisationInvitation = {
    id: `invite-${code}`,
    orgId,
    name,
    reference: `INV-${state.currentReferenceDate.slice(0, 4)}-${code}`,
    roleTitle: input.roleTitle?.trim() || 'Member',
    permissions,
    workspaceType,
    invitedByPersonId: actor,
    invitedAt: state.currentReferenceDate,
  };
  return { nextState: audited({ ...state, orgInvitations: [...all, invitation] }, actor, orgId, 'org_invitation_added', invitation.reference) };
}

export function cancelInvitation(state: DemoState, actor: PersonaId, invitationId: string): Result {
  const target = state.orgInvitations?.find((i) => i.id === invitationId);
  if (!target || !canInviteMembers(state, actor, target.orgId) || (!canAdministerOrganisation(state, actor, target.orgId) && target.invitedByPersonId !== actor)) {
    return { nextState: state, error: 'org_invite_not_allowed' };
  }
  const next = { ...state, orgInvitations: state.orgInvitations!.filter((i) => i.id !== invitationId) };
  return { nextState: audited(next, actor, target.orgId, 'org_invitation_cancelled', target.reference) };
}

/**
 * The invitee supplies their own sign-in details. This creates a demo person and membership holding
 * the invited permissions, provided the inviter could still give them. The password is not stored.
 */
export function acceptInvitation(
  state: DemoState,
  reference: string,
  input: { email: string; password: string }
): Result & { personId?: PersonaId } {
  const invitation = state.orgInvitations?.find((i) => i.reference === reference.trim().toUpperCase());
  if (!invitation) return { nextState: state, error: 'invite_not_found' };
  const email = input.email.trim().toLowerCase();
  if (!EMAIL.test(email)) return { nextState: state, error: 'org_email_invalid' };
  if (!checkPassword(input.password).ok) return { nextState: state, error: 'invite_password_weak' };
  if (Object.values(state.people).some((p) => p.privateEmail.toLowerCase() === email) || state.registrant?.email.toLowerCase() === email) {
    return { nextState: state, error: 'invite_email_in_use' };
  }
  const { orgId, invitedByPersonId: inviter, workspaceType } = invitation;
  const delegable = delegablePermissions(state, inviter, orgId, workspaceType);
  if (!canInviteMembers(state, inviter, orgId) || invitation.permissions.some((p) => !delegable.includes(p))) {
    return { nextState: state, error: 'invite_no_longer_authorised' };
  }
  const institutional = getInstitutionalState(state);
  // Numbers from 800 are taken by seeded second-firm staff and claimed candidates.
  const n = Math.max(0, ...Object.keys(state.people).map((id) => Number(/^member-(\d+)$/.exec(id)?.[1] ?? 0)).filter((x) => x < 800)) + 1;
  const personId = `member-${n}` as const;
  const person: Person = {
    id: personId, fullName: invitation.name, headlineEn: invitation.roleTitle, headlineFr: invitation.roleTitle,
    country: 'Burundi', city: '', sectorEn: '', sectorFr: '', bioEn: '', bioFr: '', availability: 'not_currently_seeking',
    skills: [], interests: [], personalisationEnabled: false, privateEmail: email, privatePhone: '', roleSummaryEn: '', roleSummaryFr: '',
    // Staff who join a consulting firm work for that firm: no second organisation or profile is needed.
    ...(isBidderFirm(state, orgId) || isRecruitmentAgency(state, orgId) ? { partnerOrgId: orgId } : {}),
  };
  const membership: InstitutionMembership = {
    id: `mem-${personId}`, personId, orgId, workspaceType,
    roleTitleEn: invitation.roleTitle, roleTitleFr: invitation.roleTitle, permissions: [...invitation.permissions],
    authorityStatus: 'active', scopeNoteEn: 'Joined by invitation.', scopeNoteFr: 'A rejoint sur invitation.',
    updatedAt: state.currentReferenceDate,
  };
  const next: DemoState = {
    ...state,
    activePersona: personId,
    people: { ...state.people, [personId]: person },
    institutional: { ...institutional, memberships: [...institutional.memberships, membership] },
    orgInvitations: state.orgInvitations!.filter((i) => i.id !== invitation.id),
  };
  return { nextState: audited(next, personId, orgId, 'org_invitation_accepted', invitation.reference), personId };
}

const ACCESS_AREAS: [InstitutionalPermission[], string, string][] = [
  [['manage.representatives'], 'Manages members and organisation', 'Gère les membres et l’organisation'],
  [['verification.respond', 'records.issue'], 'Handles verification and records', 'Traite les vérifications et dossiers'],
  [['verification.view'], 'Views verification requests', 'Consulte les demandes de vérification'],
  [['assignments.manage', 'panel.manage'], 'Manages evaluations', 'Gère les évaluations'],
  [['assessment.record'], 'Assesses candidates', 'Évalue les candidats'],
  [['decision.record', 'report.approve'], 'Records decisions or approves reports', 'Consigne les décisions ou approuve les rapports'],
  [['academic.review', 'academic.issue'], 'Handles academic records', 'Traite les dossiers académiques'],
];

/** Plain-language reading of what a membership already permits. It changes nothing. */
export function accessSummary(permissions: InstitutionalPermission[], lang: 'en' | 'fr'): string {
  const areas = ACCESS_AREAS.filter(([keys]) => keys.some((k) => permissions.includes(k))).map(([, en, fr]) => (lang === 'fr' ? fr : en));
  return areas.join(' · ') || (lang === 'fr' ? 'Consultation limitée' : 'Limited viewing');
}
