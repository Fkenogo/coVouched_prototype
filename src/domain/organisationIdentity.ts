import type {
  DemoState,
  Language,
  Organisation,
  OrganisationClassification,
  PartnerRelationship,
} from './types';
import { isPartnerAccessSuspended } from './operatorExtended';

export const ORGANISATION_CLASSIFICATION_LABELS: Record<OrganisationClassification, [string, string]> = {
  employer: ['Employer', 'Employeur'],
  academic: ['Academic institution', 'Établissement académique'],
  procurement: ['Procurement authority', 'Autorité d’achats'],
  bidder: ['Bidder organisation', 'Organisation soumissionnaire'],
  recruitment: ['Recruitment agency', 'Agence de recrutement'],
};

/**
 * Canonical organisation classification, independent of whether the organisation
 * also holds a partner relationship. Never relies on the legacy `isPartnerWorkspace` flag.
 */
export function getOrganisationClassification(org: Organisation): OrganisationClassification {
  if (org.isBidderFirm) return 'bidder';
  if (org.workspaceType === 'academic') return 'academic';
  if (org.workspaceType === 'procurement' || (!org.workspaceType && org.id === 'org-glpa')) {
    return 'procurement';
  }
  if (org.workspaceType === 'recruitment') return 'recruitment';
  return 'employer';
}

export function getOrganisationClassificationLabel(
  classification: OrganisationClassification,
  lang: Language
): string {
  const [en, fr] = ORGANISATION_CLASSIFICATION_LABELS[classification];
  return lang === 'fr' ? fr : en;
}

/**
 * True only when the organisation carries an explicit, active partner relationship.
 * Does NOT fall back to the legacy `isPartnerWorkspace` flag.
 */
export function hasPartnerRelationship(org: Organisation | undefined): org is Organisation & {
  partnerRelationship: PartnerRelationship;
} {
  return Boolean(org && org.partnerRelationship?.status === 'active');
}

export function isPartnerOrganisation(state: DemoState, orgId: string): boolean {
  return hasPartnerRelationship(state.organisations.find((o) => o.id === orgId));
}

/**
 * Whether an organisation can use the shared talent/bidder firm workspace projection
 * (`projectPartnerWorkspace`, `addToPartnerShortlist`, `sendPartnerEnquiry`).
 *
 * This preserves bidder firm workspace access without classifying bidder firms as
 * partners or exposing partner-suspension controls on them.
 */
export function hasPartnerOrBidderWorkspace(org: Organisation | undefined): boolean {
  return Boolean(org && (hasPartnerRelationship(org) || org.isBidderFirm));
}

export type PartnerOperationalAccessStatus = 'not_applicable' | 'active' | 'suspended';

export function getPartnerOperationalAccessStatus(
  state: DemoState,
  orgId: string
): PartnerOperationalAccessStatus {
  const org = state.organisations.find((o) => o.id === orgId);
  if (!hasPartnerRelationship(org)) return 'not_applicable';
  return isPartnerAccessSuspended(state, orgId) ? 'suspended' : 'active';
}

/**
 * True only when a genuine partner relationship exists AND its operational access
 * is currently suspended. A stale or injected suspension entry for a non-partner
 * organisation (such as a bidder-only firm) never blocks unrelated workspace access.
 */
export function isPartnerOperationalAccessBlocked(state: DemoState, orgId: string): boolean {
  return isPartnerOrganisation(state, orgId) && isPartnerAccessSuspended(state, orgId);
}

/**
 * Normalises organisations loaded from legacy browser-local saved state:
 * - Never infers a genuine partner relationship from the legacy `isPartnerWorkspace` flag alone.
 * - Preserves an explicit `partnerRelationship` if present, or adopts the authoritative
 *   seed `partnerRelationship` only for organisations that genuinely hold one in the seed.
 * - Clears legacy `isPartnerWorkspace` on organisations without a genuine partner relationship
 *   (so stale saved state cannot reintroduce Kigali as a partner).
 */
export function normaliseOrganisationIdentity(
  savedOrgs: Organisation[],
  seedOrgs: Organisation[]
): Organisation[] {
  const seedById = new Map(seedOrgs.map((o) => [o.id, o]));
  return savedOrgs.map((org) => {
    const seedOrg = seedById.get(org.id);
    const seedRelationship =
      seedOrg && hasPartnerRelationship(seedOrg) ? seedOrg.partnerRelationship : undefined;
    const explicitRelationship = hasPartnerRelationship(org) ? org.partnerRelationship : undefined;
    const partnerRelationship = explicitRelationship ?? seedRelationship;
    if (partnerRelationship) {
      return {
        ...org,
        partnerRelationship: { ...partnerRelationship },
        isPartnerWorkspace: true,
      };
    }
    const { isPartnerWorkspace: _legacy, partnerRelationship: _rel, ...rest } = org;
    return rest;
  });
}

/**
 * Drops stale/inapplicable entries from `partnerAccessSuspended` when the referenced
 * organisation does not have a genuine partner relationship.
 */
export function normalisePartnerAccessSuspended(
  suspendedIds: string[],
  orgs: Organisation[]
): string[] {
  const partnerIds = new Set(orgs.filter(hasPartnerRelationship).map((o) => o.id));
  return Array.from(new Set(suspendedIds.filter((id) => partnerIds.has(id))));
}
