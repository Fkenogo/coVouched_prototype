/**
 * Organisation administration: profile, members and access, billing contact.
 * Only a member holding 'manage.representatives' may change anything or see members and billing.
 * Billing is synthetic: nothing is charged and no subscription is enforced.
 */
import type { AccessProfile, DemoState, InstitutionMembership, InstitutionalPermission, PersonaId, OrganisationSettings } from './types';
import type { InstitutionalAuditEntry } from './institutionalTypes';
import { withAuthorityLost } from './orgAuthority';
import { getInstitutionalState, getInstitutionMemberships, hasInstitutionalPermission } from './institutional';

export const ORG_ADMIN = 'manage.representatives' as const;

export const canAdministerOrganisation = (state: DemoState, actor: PersonaId, orgId: string) =>
  hasInstitutionalPermission(state, actor, orgId, ORG_ADMIN);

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
  return {
    org,
    admin,
    profile: settings.profile,
    billingContact: admin ? settings.billingContact : undefined,
    members: admin ? institutional.memberships.filter((m) => m.orgId === orgId) : [],
    invitations: admin ? (state.orgInvitations ?? []).filter((i) => i.orgId === orgId) : [],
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

export function addInvitation(
  state: DemoState,
  actor: PersonaId,
  orgId: string,
  input: { name: string; email: string; profile: AccessProfile }
): Result {
  if (!canAdministerOrganisation(state, actor, orgId)) return { nextState: state, error: 'org_admin_required' };
  const name = input.name.trim();
  const email = input.email.trim();
  if (!name) return { nextState: state, error: 'org_invite_name_required' };
  if (!EMAIL.test(email)) return { nextState: state, error: 'org_email_invalid' };
  const all = state.orgInvitations ?? [];
  if (all.some((i) => i.orgId === orgId && i.email.toLowerCase() === email.toLowerCase())) return { nextState: state, error: 'org_invite_duplicate' };
  const invitation = {
    id: `invite-${Math.max(0, ...all.map((i) => Number(i.id.split('-')[1]))) + 1}`,
    orgId,
    name,
    email,
    profile: input.profile,
    invitedAt: state.currentReferenceDate,
  };
  return { nextState: audited({ ...state, orgInvitations: [...all, invitation] }, actor, orgId, 'org_invitation_added', input.profile) };
}

export function cancelInvitation(state: DemoState, actor: PersonaId, invitationId: string): Result {
  const target = state.orgInvitations?.find((i) => i.id === invitationId);
  if (!target || !canAdministerOrganisation(state, actor, target.orgId)) return { nextState: state, error: 'org_admin_required' };
  const next = { ...state, orgInvitations: state.orgInvitations!.filter((i) => i.id !== invitationId) };
  return { nextState: audited(next, actor, target.orgId, 'org_invitation_cancelled', target.profile) };
}

const ACCESS_AREAS: [InstitutionalPermission[], string, string][] = [
  [['manage.representatives'], 'Manages members and organisation', 'Gère les membres et l’organisation'],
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
