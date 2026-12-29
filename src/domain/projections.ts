import { accessRequestsOf } from './privacy';
import { publishedCredentials, qualificationList, type QualificationItem } from './qualificationList';
import { hasDetailAccess, isDiscoverable, minimumSummary, summaryDetails, summaryShows, viewAsPublic } from './privacy';
import { mayViewOrgRecords, recordConcernsOrg } from './orgAuthority';
import { hasInstitutionalPermission } from './institutional';
import type { InstitutionalPermission } from './types';
import { membershipEnded } from './permissions';
import { isListedPublicly } from './passportPublic';
import { FieldStatus, fieldStatuses, rolesOf, versionForViewer } from './contribution';
import { searchOrganisations } from './personalWorkspace';
import {
  PublicLanguage,
  PublicQualification,
  publicBirth,
  publicLanguages,
  publicPerson,
  publicPhoto,
  publicQualifications,
  publicTelephone,
} from './passportPublic';
import { recordTrust, CONFIRMED_STATUSES, TrustStatus } from './trustStatus';
import { sameSkill, uniqueSkills } from './skills';
import { isPlatformAccountActive } from './operator';
import { isOperatorPersona, isPartnerAccessSuspended } from './operatorExtended';
import { hasPartnerOrBidderWorkspace, hasPartnerRelationship, isPartnerOperationalAccessBlocked } from './organisationIdentity';
import { getActiveVersion, resolveEffectiveEvidence, calculateExperience } from './evidence';
import {
  Attestation,
  AvailabilityStatus,
  CollaborationEnquiry,
  Country,
  DemoState,
  EffectiveEvidenceCategory,
  EffectiveRecordEvidence,
  Organisation,
  OrgRepresentative,
  PartnerBatch,
  PartnerDraftItem,
  PartnerShortlistItem,
  Passport,
  Person,
  PersonaId,
  Recommendation,
  SkillEndorsement,
  VerificationInvitation,
  WorkRecord,
  WorkRecordVersion,
  ContributionRole,
  EngagementType,
} from './types';

export interface AuthorizedWorkspaces {
  personalAvailable: boolean;
  organisations: { org: Organisation; rep: OrgRepresentative }[];
  partners: Organisation[];
}

export function getAuthorizedWorkspaces(
  state: DemoState,
  viewerId: PersonaId
): AuthorizedWorkspaces {
  if (viewerId === 'visitor' || isOperatorPersona(viewerId) || !isPlatformAccountActive(state, viewerId)) {
    return { personalAvailable: false, organisations: [], partners: [] };
  }
  const person = state.people[viewerId];
  const organisations: { org: Organisation; rep: OrgRepresentative }[] = [];

  for (const org of state.organisations) {
    if (hasPartnerRelationship(org) || org.claimStatus !== 'approved') continue;
    const rep = org.representatives.find(
      (r) => r.personId === viewerId && r.authorityStatus === 'active'
    );
    if (rep) {
      organisations.push({ org, rep });
    }
  }

  const partners = state.organisations.filter(
    (org) =>
      hasPartnerRelationship(org) &&
      person.partnerOrgId === org.id &&
      !isPartnerOperationalAccessBlocked(state, org.id)
  );

  return {
    personalAvailable: true,
    organisations,
    partners,
  };
}

export interface PublicSearchFilters {
  country: Country | 'all';
  sector: string | 'all';
  skill: string | 'all';
  availability: AvailabilityStatus | 'all';
  evidenceSource: EffectiveEvidenceCategory | 'all';
}

export interface PublicPassportSummary {
  passportId: string;
  ownerId: Exclude<PersonaId, 'visitor'>;
  fullName: string;
  headlineEn: string;
  headlineFr: string;
  country: Country;
  city: string;
  sectorEn: string;
  sectorFr: string;
  availability?: AvailabilityStatus;
  skills: string[];
  photo?: string;
  visibility: Passport['visibility'];
  /** False when a private holder accepts no access requests. */
  acceptsRequests: boolean;
  /** The signed-in viewer's standing with a private passport. */
  access: 'none' | 'pending' | 'approved';
  summaryEn: string;
  summaryFr: string;
  representedBy: string[];
  /** Counted over visible records and qualifications only. */
  trust: { confirmed: number; selfDeclared: number };
  hasPublicClaims: boolean;
  publicRecordCount: number;
  uniqueMonths: number;
  /** Some dates give only a year, so uniqueMonths is a lower bound. */
  monthsIncomplete: boolean;
  /** Latest visible work and first visible qualification, for the Discover card. */
  work?: { roleTitle: string; organisationName: string };
  qualification?: { title: string; institutionName: string };
  evidenceCategories: EffectiveEvidenceCategory[];
  matchReasons: string[];
}

export interface PublicWorkRecordView {
  recordId: string;
  activeVersion: WorkRecordVersion;
  evidence: EffectiveRecordEvidence;
  trust: TrustStatus;
  versionCount: number;
  fields: FieldStatus[];
}

export interface PublicPassportDetail {
  authorized: true;
  passportId: string;
  ownerId: Exclude<PersonaId, 'visitor'>;
  fullName: string;
  headlineEn: string;
  headlineFr: string;
  country: Country;
  city: string;
  sectorEn: string;
  sectorFr: string;
  bioEn: string;
  bioFr: string;
  availability: AvailabilityStatus;
  skills: string[];
  photo?: string;
  /** Present only when the owner explicitly made it public. */
  telephone?: string;
  birth?: { date: string } | { age: number };
  uniqueMonths: number;
  /** Some dates give only a year, so uniqueMonths is a lower bound. */
  monthsIncomplete: boolean;
  records: PublicWorkRecordView[];
  qualifications: PublicQualification[];
  languages: PublicLanguage[];
  /** Institution credentials the holder published that are not guided-creation entries. */
  credentials: QualificationItem[];
  endorsements: SkillEndorsement[];
  recommendations: Recommendation[];
}

export interface DeniedProjection {
  authorized: false;
  reasonCode:
    | 'private_passport'
    | 'unclaimed_draft'
    | 'wrong_verifier'
    | 'org_not_authorized'
    | 'partner_not_authorized'
    | 'share_revoked'
    | 'share_expired'
    | 'share_not_found'
    | 'invitation_not_found';
}

/** Declined, withdrawn and cancelled requests all return the card to the restricted state. */
const accessStateOf = (state: DemoState, passportId: string): 'none' | 'pending' | 'approved' => {
  const mine = accessRequestsOf(state).filter((r) => r.passportId === passportId && r.requesterId === state.activePersona);
  return mine.some((r) => r.status === 'approved') ? 'approved' : mine.some((r) => r.status === 'pending') ? 'pending' : 'none';
};

export function projectPublicSearch(
  state: DemoState,
  query: string,
  filters: PublicSearchFilters
): PublicPassportSummary[] {
  const q = query.trim().toLowerCase();
  const results: PublicPassportSummary[] = [];

  for (const passport of state.passports) {
    if (!isDiscoverable(state, passport)) continue;
    const open = passport.visibility === 'public';
    const owner = passport.ownerId;
    const full = publicPerson(viewAsPublic(state, owner), state.people[owner]);
    const card = summaryDetails(state, passport);
    const minimum = minimumSummary(state, owner);
    const allRecords = state.workRecords.filter((r) => r.ownerId === owner && r.visibility === 'public');
    // Records added on an existing passport are credentials, not guided entries: both are searchable once published.
    const allQualifications = [
      ...publicQualifications(state, owner),
      ...(open || summaryShows(passport, 'records') ? publishedCredentials(state, owner) : []).map((c) => ({
        title: c.title,
        institutionName: c.institutionName,
        field: '',
        skills: [] as string[],
        trust: (c.standing.startsWith('institution_') && c.validity === 'current' ? 'organisation_confirmed' : 'self_declared') as TrustStatus,
        validity: c.validity === 'revoked' || c.validity === 'expired' ? c.validity : undefined,
      })),
    ];

    // Matching and filtering read only what this viewer could open: everything public on a public
    // passport, and nothing beyond the summary card on a private one.
    const person = {
      ...full,
      ...minimum,
      sectorEn: open ? full.sectorEn : '',
      sectorFr: open ? full.sectorFr : '',
      availability: open ? full.availability : card.availability,
      skills: open ? full.skills : card.skills,
    };
    const publicRecords = open || summaryShows(passport, 'records') ? allRecords : [];
    const recentRecords = open || summaryShows(passport, 'recentWork') ? allRecords : [];
    const qualifications = open || summaryShows(passport, 'records') ? allQualifications : [];

    if (filters.country !== 'all' && person.country !== filters.country) {
      continue;
    }
    if (
      filters.sector !== 'all' &&
      person.sectorEn !== filters.sector &&
      person.sectorFr !== filters.sector
    ) {
      continue;
    }
    if (filters.availability !== 'all' && person.availability !== filters.availability) {
      continue;
    }
    // The one record and one qualification a private card shows are all a viewer may match on.
    const latest = (summaryShows(passport, 'recentWork') ? recentRecords : [])
      .map((r) => getActiveVersion(r))
      .sort((a, b) => Number(b.isOngoing) - Number(a.isOngoing) || b.startDate.localeCompare(a.startDate))[0];
    const qualification = summaryShows(passport, 'records') ? qualifications.find((x) => !x.validity) : undefined;
    const searchableSkills = open
      ? uniqueSkills([
          ...person.skills,
          ...publicRecords.flatMap((r) => getActiveVersion(r).skills),
          ...qualifications.flatMap((x) => x.skills),
        ])
      : card.skills;
    if (filters.skill !== 'all' && !searchableSkills.some((s) => sameSkill(s, filters.skill))) {
      continue;
    }

    const recordEvidences = publicRecords.map((r) =>
      resolveEffectiveEvidence(r, state.attestations, state.organisations, state.currentReferenceDate)
    );
    const categories = open ? Array.from(new Set(recordEvidences.map((e) => e.primaryCategory))) : [];

    if (filters.evidenceSource !== 'all' && !categories.includes(filters.evidenceSource)) {
      continue;
    }

    const matchReasons: string[] = [];
    if (q) {
      if (person.fullName.toLowerCase().includes(q)) {
        matchReasons.push(`name:${person.fullName}`);
      }
      if (
        person.headlineEn.toLowerCase().includes(q) ||
        person.headlineFr.toLowerCase().includes(q)
      ) {
        matchReasons.push(`headline`);
      }
      if (
        person.city.toLowerCase().includes(q) ||
        person.country.toLowerCase().includes(q)
      ) {
        matchReasons.push(`location:${person.city}, ${person.country}`);
      }
      for (const s of searchableSkills) {
        if (s.toLowerCase().includes(q)) {
          matchReasons.push(`skill:${s}`);
          break;
        }
      }
      for (const v of open ? publicRecords.map((r) => getActiveVersion(r)) : latest ? [latest] : []) {
        if (v.organisationName.toLowerCase().includes(q)) {
          matchReasons.push(`org:${v.organisationName}`);
          break;
        }
        if (v.roleTitle.toLowerCase().includes(q) || (open && v.description.toLowerCase().includes(q))) {
          matchReasons.push(`role:${v.roleTitle}`);
          break;
        }
      }
      for (const x of open ? qualifications : qualification ? [qualification] : []) {
        if (`${x.title} ${x.institutionName} ${open ? x.field : ''}`.toLowerCase().includes(q)) {
          matchReasons.push(`qualification:${x.title}`);
          break;
        }
      }
      if (matchReasons.length === 0) {
        continue;
      }
    } else {
      if (filters.country !== 'all') matchReasons.push(`location:${person.country}`);
      if (filters.skill !== 'all') matchReasons.push(`skill:${filters.skill}`);
      if (filters.evidenceSource !== 'all') matchReasons.push(`evidence:${filters.evidenceSource}`);
    }
    const counted = summaryShows(passport, 'records') ? publicRecords : [];
    const countedQualifications = summaryShows(passport, 'records') ? qualifications : [];
    const statuses = [
      ...counted.map((r) => recordTrust(state, r.id)),
      ...countedQualifications.map((x) => x.trust),
    ];
    const confirmed = statuses.filter((s) => CONFIRMED_STATUSES.includes(s)).length;

    results.push({
      work: latest && { roleTitle: latest.roleTitle, organisationName: latest.organisationName },
      qualification: qualification && { title: qualification.title, institutionName: qualification.institutionName },
      passportId: passport.id,
      ownerId: person.id,
      ...minimum,
      ...card,
      visibility: passport.visibility,
      acceptsRequests: passport.detailAccess !== 'closed',
      access: accessStateOf(state, passport.id),
      sectorEn: person.sectorEn,
      sectorFr: person.sectorFr,
      trust: { confirmed, selfDeclared: statuses.length - confirmed },
      hasPublicClaims:
        statuses.length > 0 ||
        card.skills.length > 0 ||
        !!minimum.headlineEn ||
        !!card.summaryEn ||
        (open && publicLanguages(state, person.id).length > 0),
      publicRecordCount: counted.length,
      ...experienceFields(counted, state.currentReferenceDate),
      evidenceCategories: categories,
      matchReasons,
    });
  }

  return results;
}

export function projectPublicPassport(
  state: DemoState,
  passportId: string,
  viewerId: PersonaId
): PublicPassportDetail | DeniedProjection {
  const passport = state.passports.find((p) => p.id === passportId);
  if (passport && (isOperatorPersona(passport.ownerId) || !isPlatformAccountActive(state, passport.ownerId))) {
    return { authorized: false, reasonCode: 'private_passport' };
  }
  if (!passport) {
    return { authorized: false, reasonCode: 'unclaimed_draft' };
  }
  if (passport.status === 'unclaimed_draft' || passport.status === 'inactive') {
    if (viewerId !== passport.ownerId) {
      return { authorized: false, reasonCode: 'unclaimed_draft' };
    }
  }
  if (passport.visibility === 'private' && viewerId !== passport.ownerId) {
    if (!hasDetailAccess(state, passport.id, viewerId)) {
      return { authorized: false, reasonCode: 'private_passport' };
    }
    state = viewAsPublic(state, passport.ownerId);
  }

  const person = { ...publicPerson(state, state.people[passport.ownerId]), ...minimumSummary(state, passport.ownerId) };
  const publicRecords = state.workRecords.filter(
    (r) => r.ownerId === person.id && r.visibility === 'public'
  );

  // Strictly strip private credentials, private contacts, verification correspondence, and partner drafts
  return {
    authorized: true,
    passportId: passport.id,
    ownerId: person.id,
    fullName: person.fullName,
    headlineEn: person.headlineEn,
    headlineFr: person.headlineFr,
    country: person.country,
    city: person.city,
    sectorEn: person.sectorEn,
    sectorFr: person.sectorFr,
    bioEn: person.bioEn,
    bioFr: person.bioFr,
    availability: person.availability,
    skills: person.skills,
    photo: person.photo,
    telephone: publicTelephone(state, person.id),
    birth: publicBirth(state, person.id),
    ...experienceFields(publicRecords, state.currentReferenceDate),
    qualifications: publicQualifications(state, person.id),
    languages: publicLanguages(state, person.id),
    credentials: publishedCredentials(state, person.id).map(({ credential: _c, draft: _d, ...shown }) => shown),
    records: publicRecords.map((r) => ({
      recordId: r.id,
      fields: fieldStatuses(state, r),
      activeVersion: getActiveVersion(r),
      evidence: resolveEffectiveEvidence(
        r,
        state.attestations,
        state.organisations,
        state.currentReferenceDate
      ),
      trust: recordTrust(state, r.id),
      versionCount: r.versions.length,
    })),
    endorsements: state.endorsements.filter(
      (e) => e.recipientPersonId === person.id && e.visibility === 'public'
    ),
    recommendations: state.recommendations.filter(
      (rec) => rec.recipientPersonId === person.id && rec.visibility === 'public'
    ),
  };
}

const experienceFields = (records: WorkRecord[], referenceDate: string) => {
  const e = calculateExperience(records, referenceDate);
  return { uniqueMonths: e.months, monthsIncomplete: e.incomplete };
};

export interface OwnerPassportProjection {
  person: Person;
  passport: Passport;
  records: {
    record: WorkRecord;
    activeVersion: WorkRecordVersion;
    evidence: EffectiveRecordEvidence;
  }[];
  credentials: DemoState['credentials'];
  uniqueMonths: number;
  /** Some dates give only a year, so uniqueMonths is a lower bound. */
  monthsIncomplete: boolean;
  endorsements: SkillEndorsement[];
  recommendations: Recommendation[];
}

/** False for people who only act for an institution; they are never given a passport implicitly. */
export const hasPersonalPassport = (state: DemoState, ownerId: Exclude<PersonaId, 'visitor'>): boolean =>
  state.passports.some((p) => p.ownerId === ownerId);

/** Only call when hasPersonalPassport(state, ownerId) is true. */
export function projectOwnerPassport(
  state: DemoState,
  ownerId: Exclude<PersonaId, 'visitor'>
): OwnerPassportProjection {
  const person = state.people[ownerId];
  const passport = state.passports.find((p) => p.ownerId === ownerId)!;
  const records = state.workRecords
    .filter((r) => r.ownerId === ownerId)
    .map((record) => ({
      record,
      activeVersion: getActiveVersion(record),
      evidence: resolveEffectiveEvidence(
        record,
        state.attestations,
        state.organisations,
        state.currentReferenceDate
      ),
    }));

  return {
    person,
    passport,
    records,
    credentials: state.credentials.filter((c) => c.ownerId === ownerId),
    ...experienceFields(records.map((r) => r.record), state.currentReferenceDate),
    endorsements: state.endorsements.filter((e) => e.recipientPersonId === ownerId),
    recommendations: state.recommendations.filter((r) => r.recipientPersonId === ownerId),
  };
}

export interface InvitedVerifierProjection {
  authorized: true;
  invitation: VerificationInvitation;
  requesterName: string;
  targetVersion: WorkRecordVersion;
  isExpired: boolean;
  isCurrentVersion: boolean;
  scopedContent: {
    roleTitle?: string;
    organisationName?: string;
    dates?: string;
    description?: string;
    skills?: string[];
    engagementType?: EngagementType;
    contributionRoles?: ContributionRole[];
    contributionDescription?: string;
  };
}

export function projectInvitedVerifier(
  state: DemoState,
  invitationId: string,
  viewerId: PersonaId
): InvitedVerifierProjection | DeniedProjection {
  const invitation = state.invitations.find((inv) => inv.id === invitationId);
  if (!invitation) {
    return { authorized: false, reasonCode: 'invitation_not_found' };
  }
  if (viewerId !== invitation.intendedVerifierId && viewerId !== invitation.invitedById) {
    return { authorized: false, reasonCode: 'wrong_verifier' };
  }

  const record = state.workRecords.find((r) => r.id === invitation.recordId);
  const version = record?.versions.find((v) => v.versionId === invitation.versionId);
  if (!record || !version) {
    return { authorized: false, reasonCode: 'invitation_not_found' };
  }

  const isExpired =
    invitation.status === 'expired' || invitation.expiresAt < state.currentReferenceDate;
  const requester = state.people[invitation.invitedById];

  const scopedContent: InvitedVerifierProjection['scopedContent'] = {};
  if (invitation.scopeFields.includes('roleTitle')) scopedContent.roleTitle = version.roleTitle;
  if (invitation.scopeFields.includes('organisationName'))
    scopedContent.organisationName = version.organisationName;
  if (invitation.scopeFields.includes('dates'))
    scopedContent.dates = version.isOngoing
      ? `${version.startDate} — ongoing`
      : `${version.startDate} — ${version.endDate ?? ''}`;
  if (invitation.scopeFields.includes('description'))
    scopedContent.description = version.description;
  if (invitation.scopeFields.includes('skills')) scopedContent.skills = version.skills;
  if (invitation.scopeFields.includes('engagementType')) scopedContent.engagementType = version.engagementType;
  if (invitation.scopeFields.includes('contributionRoles')) scopedContent.contributionRoles = rolesOf(version);
  if (invitation.scopeFields.includes('contributionDescription')) scopedContent.contributionDescription = version.contributionDescription;

  return {
    authorized: true,
    invitation,
    requesterName: requester.fullName,
    targetVersion: version,
    isExpired,
    isCurrentVersion: record.activeVersionId === version.versionId,
    scopedContent,
  };
}

export type OrgRequestDecisionState =
  | 'pending'
  | 'confirmed'
  | 'declined'
  | 'clarification_requested'
  | 'needs_new_decision';

export interface OrgSharedVerificationItem {
  record: WorkRecord;
  ownerName: string;
  activeVersion: WorkRecordVersion;
  evidence: EffectiveRecordEvidence;
  latestOrgAttestation?: Attestation;
  decisionState: OrgRequestDecisionState;
  isAlreadyProcessed: boolean;
  needsReviewFlag: boolean;
  requestedScopeSummary: string;
}

export interface OrganisationWorkspaceProjection {
  authorized: true;
  organisation: Organisation;
  representative: Organisation['representatives'][number];
  sharedRecordsForVerification: OrgSharedVerificationItem[];
  issuedOffers: DemoState['orgIssuedOffers'];
  issuedAttestations: Attestation[];
}

/** Records sent to this organisation for confirmation. Callers decide who may see them. */
export function orgVerificationItems(state: DemoState, orgId: string): OrgSharedVerificationItem[] {
  return state.workRecords
    .filter((r) => r.sharedWithOrgIds.includes(orgId) && recordConcernsOrg(state, r, orgId))
    .map((record): OrgSharedVerificationItem => {
      // Sharing a record with an organisation does not add contribution fields to what it sees.
      const activeVersion = versionForViewer(state, record);
      const evidence = resolveEffectiveEvidence(
        record,
        state.attestations,
        state.organisations,
        state.currentReferenceDate
      );
      const orgAtts = state.attestations.filter(
        (a) => a.recordId === record.id && a.issuerOrgId === orgId
      );
      const latestOrgAttestation = orgAtts[0];

      let decisionState: OrgRequestDecisionState = 'pending';
      let isAlreadyProcessed = false;
      let needsReviewFlag = false;

      if (latestOrgAttestation) {
        if (latestOrgAttestation.versionId !== record.activeVersionId) {
          decisionState = 'needs_new_decision';
          needsReviewFlag = true;
        } else if (
          latestOrgAttestation.status === 'expired' ||
          latestOrgAttestation.status === 'revoked' ||
          (latestOrgAttestation.expiresAt &&
            latestOrgAttestation.expiresAt < state.currentReferenceDate)
        ) {
          decisionState = 'needs_new_decision';
          needsReviewFlag = true;
        } else if (latestOrgAttestation.status === 'clarification_requested') {
          decisionState = 'clarification_requested';
          needsReviewFlag = true;
        } else if (latestOrgAttestation.status === 'confirmed') {
          decisionState = 'confirmed';
          isAlreadyProcessed = true;
        } else if (latestOrgAttestation.status === 'declined') {
          decisionState = 'declined';
          isAlreadyProcessed = true;
        }
      }

      return {
        record,
        ownerName: state.people[record.ownerId].fullName,
        activeVersion,
        evidence,
        latestOrgAttestation,
        decisionState,
        isAlreadyProcessed,
        needsReviewFlag,
        requestedScopeSummary: `${activeVersion.roleTitle} · ${activeVersion.startDate}–${
          activeVersion.isOngoing ? 'Ongoing' : activeVersion.endDate ?? ''
        }`,
      };
    });
}

export function projectOrganisationWorkspace(
  state: DemoState,
  orgId: string,
  viewerId: PersonaId
): OrganisationWorkspaceProjection | DeniedProjection {
  const org = state.organisations.find((o) => o.id === orgId && !hasPartnerRelationship(o));
  if (!org || viewerId === 'visitor' || isOperatorPersona(viewerId) || !isPlatformAccountActive(state, viewerId)) {
    return { authorized: false, reasonCode: 'org_not_authorized' };
  }

  const rep = org.representatives.find((r) => r.personId === viewerId);
  if (org.claimStatus !== 'approved' || !rep || rep.authorityStatus !== 'active') {
    return { authorized: false, reasonCode: 'org_not_authorized' };
  }
  if (org.workspaceType === 'organisation' && !mayViewOrgRecords(state, orgId, viewerId)) {
    return { authorized: false, reasonCode: 'org_not_authorized' };
  }

  const sharedRecords = orgVerificationItems(state, orgId);

  return {
    authorized: true,
    organisation: org,
    representative: rep,
    sharedRecordsForVerification: sharedRecords,
    issuedOffers: state.orgIssuedOffers.filter((o) => o.orgId === orgId),
    issuedAttestations: state.attestations.filter((a) => a.issuerOrgId === orgId),
  };
}

export interface PartnerShortlistEntryProjection {
  item: PartnerShortlistItem;
  ownerFullName: string;
  publicDetail: PublicPassportDetail | null;
  isCurrentlyDiscoverable: boolean;
}

export interface PartnerWorkspaceProjection {
  authorized: true;
  partnerOrg: Organisation;
  batches: PartnerBatch[];
  drafts: PartnerDraftItem[];
  shortlist: PartnerShortlistEntryProjection[];
  enquiries: CollaborationEnquiry[];
}

export function projectPartnerWorkspace(
  state: DemoState,
  partnerOrgId: string,
  viewerId: PersonaId
): PartnerWorkspaceProjection | DeniedProjection {
  if (viewerId === 'visitor' || isOperatorPersona(viewerId) || !isPlatformAccountActive(state, viewerId)) {
    return { authorized: false, reasonCode: 'partner_not_authorized' };
  }
  const person = state.people[viewerId];
  const org = state.organisations.find((o) => o.id === partnerOrgId && hasPartnerOrBidderWorkspace(o));
  if (!org || person.partnerOrgId !== partnerOrgId || isPartnerOperationalAccessBlocked(state, partnerOrgId) || membershipEnded(state, viewerId, partnerOrgId)) {
    return { authorized: false, reasonCode: 'partner_not_authorized' };
  }

  const shortlist: PartnerShortlistEntryProjection[] = (state.partnerShortlists ?? [])
    .filter((s) => s.partnerOrgId === partnerOrgId)
    .map((item) => {
      const detail = projectPublicPassport(state, item.passportId, 'visitor');
      return {
        item,
        ownerFullName: state.people[item.ownerId]?.fullName ?? '',
        publicDetail: detail.authorized ? detail : null,
        isCurrentlyDiscoverable: detail.authorized,
      };
    });

  // Staff with a membership see candidate material only as their permissions allow.
  const member = (state.institutional?.memberships ?? []).some((m) => m.personId === viewerId && m.orgId === partnerOrgId);
  const may = (...ps: InstitutionalPermission[]) => !member || ps.some((p) => hasInstitutionalPermission(state, viewerId, partnerOrgId, p));
  const intake = may('passports.intake');
  const candidates = may('shortlist.manage', 'clarification.request');

  return {
    authorized: true,
    partnerOrg: org,
    batches: intake ? state.partnerBatches.filter((b) => b.partnerOrgId === partnerOrgId) : [],
    drafts: intake ? state.partnerDrafts.filter((d) => d.partnerOrgId === partnerOrgId) : [],
    shortlist: candidates ? shortlist : [],
    enquiries: candidates ? state.enquiries.filter((e) => e.partnerOrgId === partnerOrgId) : [],
  };
}

export interface ShareRecipientProjection {
  authorized: true;
  label: string;
  ownerName: string;
  ownerHeadlineEn: string;
  ownerHeadlineFr: string;
  country: Country;
  city: string;
  expiresAt?: string;
  /** Only the holder's own qualifications named in the grant. Certificates and files are never included. */
  qualifications: QualificationItem[];
  records: PublicWorkRecordView[];
  recommendations: Recommendation[];
}

export function projectShareRecipient(
  state: DemoState,
  shareToken: string
): ShareRecipientProjection | DeniedProjection {
  const grant = state.shareGrants.find((g) => g.token === shareToken);
  if (!grant) {
    return { authorized: false, reasonCode: 'share_not_found' };
  }
  if (grant.revoked || !isPlatformAccountActive(state, grant.ownerId)) {
    return { authorized: false, reasonCode: 'share_revoked' };
  }
  if (grant.expiresAt && grant.expiresAt < state.currentReferenceDate) {
    return { authorized: false, reasonCode: 'share_expired' };
  }

  const owner = publicPerson(state, state.people[grant.ownerId]);
  const selectedRecords = state.workRecords
    .filter((r) => r.ownerId === grant.ownerId && grant.recordIds.includes(r.id))
    .map((r) => ({
      recordId: r.id,
      activeVersion: versionForViewer(state, r, grant.includesContribution),
      fields: fieldStatuses(state, r, Boolean(grant.includesContribution) || (r.visibility === 'public' && isListedPublicly(state, r.ownerId))),
      evidence: resolveEffectiveEvidence(
        r,
        state.attestations,
        state.organisations,
        state.currentReferenceDate
      ),
      trust: recordTrust(state, r.id),
      versionCount: r.versions.length,
    }));

  // Strictly excludes private credentials, contact details, and internal verification notes
  return {
    authorized: true,
    label: grant.label,
    ownerName: owner.fullName,
    ownerHeadlineEn: owner.headlineEn,
    ownerHeadlineFr: owner.headlineFr,
    country: owner.country,
    city: owner.city,
    expiresAt: grant.expiresAt,
    records: selectedRecords,
    qualifications: qualificationList(state, grant.ownerId)
      .filter((q) => grant.credentialIds?.includes(q.id))
      .map(({ credential: _c, draft: _d, ...shown }) => shown),
    recommendations: grant.includeRecommendations
      ? state.recommendations.filter(
          (rec) => rec.recipientPersonId === grant.ownerId && rec.visibility === 'public'
        )
      : [],
  };
}

export interface ForYouSuggestion {
  passportId: string;
  personId: Exclude<PersonaId, 'visitor'>;
  fullName: string;
  headlineEn: string;
  headlineFr: string;
  country: Country;
  city: string;
  availability: AvailabilityStatus;
  explanationEn: string;
  explanationFr: string;
}

export function projectForYouSuggestions(
  state: DemoState,
  viewerId: PersonaId
): ForYouSuggestion[] {
  if (viewerId === 'visitor' || isOperatorPersona(viewerId) || !isPlatformAccountActive(state, viewerId)) return [];
  const viewer = state.people[viewerId];
  if (!viewer.personalisationEnabled) return [];

  const suggestions: ForYouSuggestion[] = [];
  for (const passport of state.passports) {
    if (isOperatorPersona(passport.ownerId) || !isPlatformAccountActive(state, passport.ownerId)) continue;
    if (passport.status !== 'active' || passport.visibility !== 'public') continue;
    if (passport.ownerId === viewerId) continue;

    const candidate = publicPerson(state, state.people[passport.ownerId]);
    const candidatePublicRecords = state.workRecords.filter(
      (r) => r.ownerId === candidate.id && r.visibility === 'public'
    );
    if (candidatePublicRecords.length === 0) continue;

    const reasonsEn: string[] = [];
    const reasonsFr: string[] = [];

    if (
      candidate.availability === 'open_to_collaboration' ||
      candidate.availability === 'open_to_consultancy'
    ) {
      if (viewer.id === 'grace' && candidate.id === 'kevin') {
        reasonsEn.push(
          'Complementary capabilities: your Field Operations & Procurement work pairs with his public Mobile & Print Information Design availability.'
        );
        reasonsFr.push(
          'Compétences complémentaires : votre expérience en opérations de terrain s’associe à sa disponibilité en design d’information mobile et imprimé.'
        );
      } else if (viewer.id === 'kevin' && candidate.id === 'grace') {
        reasonsEn.push(
          'Complementary capabilities: your public field-guide design focus matches her Kigali logistics & operations consultancy availability.'
        );
        reasonsFr.push(
          'Compétences complémentaires : votre design de guides de terrain complète son conseil en logistique et opérations à Kigali.'
        );
      } else if (viewer.id === 'grace' && candidate.id === 'aline') {
        reasonsEn.push(
          'Regional & bilingual overlap: public communications work across Burundi & Rwanda matches your bilingual project delivery interest.'
        );
        reasonsFr.push(
          'Recoupement régional et bilingue : sa communication publique au Burundi et au Rwanda rejoint votre intérêt pour la livraison de projets bilingues.'
        );
      } else {
        reasonsEn.push(
          `Publicly open to collaboration${candidate.sectorEn ? ` in ${candidate.sectorEn}` : ''} (${candidate.city}, ${candidate.country}).`
        );
        reasonsFr.push(
          `Ouvert publiquement aux collaborations${candidate.sectorFr ? ` dans le secteur « ${candidate.sectorFr} »` : ''} (${candidate.city}, ${candidate.country}).`
        );
      }
    }

    if (reasonsEn.length === 0) {
      reasonsEn.push(`Public work record${candidate.sectorEn ? ` in ${candidate.sectorEn}` : ''} (${candidate.country}).`);
      reasonsFr.push(`Expérience publique${candidate.sectorFr ? ` dans le secteur « ${candidate.sectorFr} »` : ''} (${candidate.country}).`);
    }

    suggestions.push({
      passportId: passport.id,
      personId: candidate.id,
      fullName: candidate.fullName,
      headlineEn: candidate.headlineEn,
      headlineFr: candidate.headlineFr,
      country: candidate.country,
      city: candidate.city,
      availability: candidate.availability,
      explanationEn: reasonsEn[0],
      explanationFr: reasonsFr[0],
    });
  }

  return suggestions;
}

export function suggestMatchingOrganisations(
  organisations: Organisation[],
  inputName: string
): Organisation[] {
  return searchOrganisations(organisations, inputName);
}
