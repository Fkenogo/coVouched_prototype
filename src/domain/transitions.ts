import { recordConcernsOrg } from './orgAuthority';
import { hasInstitutionalPermission } from './institutional';
import { hasOrgIssuingAuthority, hasOrgVerificationAuthority, withAuthorityLost } from './orgAuthority';
import { canRequestConnection, findOrganisationByName } from './personalWorkspace';
import { getExtendedOperations } from './operatorExtended';
import { hasPartnerOrBidderWorkspace, hasPartnerRelationship, isPartnerOperationalAccessBlocked, isPartnerOrganisation } from './organisationIdentity';
import { getActiveVersion } from './evidence';
import { contributionFields, confirmableFields, fieldLabel, lockedFields, rolesOf } from './contribution';
import {
  Attestation,
  AvailabilityStatus,
  ContributionRole,
  ScopeField,
  VerifierRelationship,
  Country,
  DemoState,
  EngagementType,
  OrgClaimStatus,
  Organisation,
  PartnerDraftItem,
  PartnerShortlistItem,
  PersonaId,
  RelationshipType,
  RepAuthorityStatus,
  ShareGrant,
  VisibilityLevel,
  WorkRecord,
  WorkRecordVersion,
} from './types';

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

export interface WorkRecordInput {
  engagementType: EngagementType;
  organisationId?: string;
  organisationName: string;
  roleTitle: string;
  startDate: string;
  endDate?: string;
  isOngoing: boolean;
  location: string;
  country: Country;
  sector: string;
  description: string;
  skills: string[];
  contributionRole?: ContributionRole;
  additionalContributionRoles?: ContributionRole[];
  contributionDescription?: string;
  visibility: VisibilityLevel;
  materialChangeNote?: string;
}

/** Engagement types that may be self-directed, with no formal employer or issuing body. */
export const ORG_OPTIONAL_TYPES: WorkRecordInput['engagementType'][] = [
  'consultancy',
  'freelance',
  'project',
  'volunteer',
  'learning',
];

export function validateWorkRecordInput(input: WorkRecordInput): string | null {
  if (!input.roleTitle.trim()) return 'validation.roleRequired';
  if (!input.organisationName.trim() && !ORG_OPTIONAL_TYPES.includes(input.engagementType)) {
    return 'validation.orgRequired';
  }
  const dateError = workDateError(input);
  if (dateError) return dateError;
  if (!input.description.trim()) return 'validation.descriptionRequired';
  return null;
}

export function workDateError(input: { startDate: string; endDate?: string; isOngoing: boolean }): string | null {
  // YYYY-MM, or YYYY when the month is unknown. A month is never invented.
  const partial = /^\d{4}(-(0[1-9]|1[0-2]))?$/;
  if (!input.startDate || !partial.test(input.startDate)) {
    return 'validation.startDateRequired';
  }
  if (!input.isOngoing) {
    if (!input.endDate || !partial.test(input.endDate)) {
      return 'validation.endDateRequired';
    }
    // Only compare what both sides state: an unknown month never counts against the owner.
    const n = Math.min(input.startDate.length, input.endDate.length);
    if (input.endDate.slice(0, n) < input.startDate.slice(0, n)) {
      return 'validation.dateOrderInvalid';
    }
  }
  return null;
}

const firstDateError = (records: { startDate: string; endDate?: string; isOngoing: boolean }[]) =>
  records.map(workDateError).find(Boolean) ?? null;

const dropOngoingEnd = <T extends { endDate?: string; isOngoing: boolean }>(rec: T): T =>
  rec.isOngoing ? { ...rec, endDate: undefined } : rec;

export function addWorkRecord(
  state: DemoState,
  ownerId: Exclude<PersonaId, 'visitor'>,
  input: WorkRecordInput,
  sourceOrigin: WorkRecord['sourceOrigin'] = 'manual',
  shareWithMatchedOrg = true
): DemoState {
  const versionId = makeId('wrv');
  const recordId = makeId('wr');
  const version: WorkRecordVersion = {
    versionId,
    versionNumber: 1,
    engagementType: input.engagementType,
    organisationId: input.organisationId,
    organisationName: input.organisationName.trim(),
    roleTitle: input.roleTitle.trim(),
    startDate: input.startDate,
    endDate: input.isOngoing ? undefined : input.endDate,
    isOngoing: input.isOngoing,
    location: input.location.trim() || input.country,
    country: input.country,
    sector: input.sector.trim() || state.people[ownerId].sectorEn,
    description: input.description.trim(),
    skills: input.skills,
    ...contributionFields(input),
    createdAt: state.currentReferenceDate,
  };

  let organisations = state.organisations;
  let orgId = input.organisationId;
  if (!orgId && input.organisationName.trim()) {
    const existing = findOrganisationByName(organisations, input.organisationName);
    if (existing) {
      orgId = existing.id;
      version.organisationId = orgId;
    } else {
      const newOrg: Organisation = {
        id: makeId('org'),
        name: input.organisationName.trim(),
        typeEn: 'Unclaimed Directory Entry',
        typeFr: 'Entrée d’annuaire non revendiquée',
        country: input.country,
        city: input.location.trim() || input.country,
        claimStatus: 'unclaimed',
        representatives: [],
      };
      organisations = [...organisations, newOrg];
      orgId = newOrg.id;
      version.organisationId = orgId;
    }
  }

  const newRecord: WorkRecord = {
    id: recordId,
    ownerId,
    visibility: input.visibility,
    activeVersionId: versionId,
    versions: [version],
    sharedWithOrgIds: shareWithMatchedOrg && orgId ? [orgId] : [],
    sourceOrigin,
  };

  return {
    ...state,
    organisations,
    workRecords: [newRecord, ...state.workRecords],
  };
}

/**
 * Updates a work record. Material edits (roleTitle, organisationName, dates,
 * engagementType) generate a new WorkRecordVersion so existing attestations stay
 * attached to the original version and never auto-confirm the edited facts.
 */
export function editWorkRecord(
  state: DemoState,
  recordId: string,
  input: WorkRecordInput
): { nextState: DemoState; createdNewVersion: boolean } {
  const existing = state.workRecords.find((r) => r.id === recordId);
  if (!existing) return { nextState: state, createdNewVersion: false };

  const active = getActiveVersion(existing);
  // A caller that does not handle contributions keeps what the record already says.
  const contribution = contributionFields({ ...contributionFields(active), ...input });
  // Description, skills and contributions become material once someone confirmed them or was asked to.
  const locked = lockedFields(state, existing);
  const differs = (a: unknown, b: unknown) => JSON.stringify(a ?? null) !== JSON.stringify(b ?? null);
  const scopedChange =
    (locked.has('description') && active.description !== input.description.trim()) ||
    (locked.has('skills') && differs([...active.skills].sort(), [...input.skills].sort())) ||
    (locked.has('contributionRoles') && differs(rolesOf(active).sort(), rolesOf(contribution).sort())) ||
    (locked.has('contributionDescription') && differs(active.contributionDescription, contribution.contributionDescription));
  const isMaterialChange =
    scopedChange ||
    active.roleTitle !== input.roleTitle.trim() ||
    active.organisationName !== input.organisationName.trim() ||
    active.startDate !== input.startDate ||
    (active.endDate ?? '') !== (input.isOngoing ? '' : input.endDate ?? '') ||
    active.isOngoing !== input.isOngoing ||
    active.engagementType !== input.engagementType;

  if (!isMaterialChange) {
    const updatedVersion: WorkRecordVersion = {
      ...active,
      location: input.location.trim(),
      country: input.country,
      sector: input.sector.trim(),
      description: input.description.trim(),
      skills: input.skills,
      ...contribution,
    };
    return {
      createdNewVersion: false,
      nextState: {
        ...state,
        workRecords: state.workRecords.map((r) =>
          r.id === recordId
            ? {
                ...r,
                visibility: input.visibility,
                versions: r.versions.map((v) =>
                  v.versionId === active.versionId ? updatedVersion : v
                ),
              }
            : r
        ),
      },
    };
  }

  const newVersionId = makeId('wrv');
  const nextVersion: WorkRecordVersion = {
    versionId: newVersionId,
    versionNumber: existing.versions.length + 1,
    engagementType: input.engagementType,
    organisationId: input.organisationId ?? active.organisationId,
    organisationName: input.organisationName.trim(),
    roleTitle: input.roleTitle.trim(),
    startDate: input.startDate,
    endDate: input.isOngoing ? undefined : input.endDate,
    isOngoing: input.isOngoing,
    location: input.location.trim(),
    country: input.country,
    sector: input.sector.trim(),
    description: input.description.trim(),
    skills: input.skills,
    ...contribution,
    createdAt: state.currentReferenceDate,
    materialChangeNote: input.materialChangeNote?.trim() || 'Material details updated',
  };

  return {
    createdNewVersion: true,
    nextState: {
      ...state,
      workRecords: state.workRecords.map((r) =>
        r.id === recordId
          ? {
              ...r,
              visibility: input.visibility,
              activeVersionId: newVersionId,
              versions: [...r.versions, nextVersion],
            }
          : r
      ),
    },
  };
}

export function setPassportVisibilityAndActivate(
  state: DemoState,
  ownerId: Exclude<PersonaId, 'visitor'>,
  visibility: VisibilityLevel,
  activate: boolean
): DemoState {
  return {
    ...state,
    passports: state.passports.map((p) =>
      p.ownerId === ownerId
        ? {
            ...p,
            visibility,
            status: activate ? 'active' : p.status,
            activatedAt: activate ? p.activatedAt ?? state.currentReferenceDate : p.activatedAt,
          }
        : p
    ),
  };
}

export function setRecordVisibility(
  state: DemoState,
  recordId: string,
  visibility: VisibilityLevel
): DemoState {
  return {
    ...state,
    workRecords: state.workRecords.map((r) =>
      r.id === recordId ? { ...r, visibility } : r
    ),
  };
}

export function inviteVerifier(
  state: DemoState,
  params: {
    recordId: string;
    invitedById: Exclude<PersonaId, 'visitor'>;
    intendedVerifierId: Exclude<PersonaId, 'visitor'>;
    sourceType: 'organisation' | 'supervisor_client' | 'peer';
    relationshipLabel: string;
    scopeFields: ScopeField[];
    relationship?: VerifierRelationship;
    expiresAt: string;
  }
): DemoState {
  const record = state.workRecords.find((r) => r.id === params.recordId);
  if (!record) return state;

  const verifier = state.people[params.intendedVerifierId];
  const newInv = {
    id: makeId('inv'),
    recordId: record.id,
    versionId: record.activeVersionId,
    invitedById: params.invitedById,
    intendedVerifierId: params.intendedVerifierId,
    intendedVerifierName: verifier.fullName,
    sourceType: params.sourceType,
    relationshipLabel: params.relationshipLabel,
    scopeFields: params.scopeFields,
    relationship: params.relationship,
    status: 'pending' as const,
    createdAt: state.currentReferenceDate,
    expiresAt: params.expiresAt,
  };

  return {
    ...state,
    invitations: [newInv, ...state.invitations],
  };
}

export function respondToVerificationInvitation(
  state: DemoState,
  invitationId: string,
  responderId: PersonaId,
  decision: 'confirmed' | 'declined' | 'clarification_requested',
  note?: string,
  /** What the verifier ticked. Omitted means everything that was asked and is on the record. */
  /** `affirmation` is the verifier's own statement of what they were to the engagement. */
  selection?: { fields?: ScopeField[]; roles?: ContributionRole[]; affirmation?: 'supervisor' | 'client' | 'colleague' }
): { nextState: DemoState; errorKey?: string } {
  const inv = state.invitations.find((i) => i.id === invitationId);
  if (!inv) return { nextState: state, errorKey: 'error.invitationNotFound' };
  if (inv.intendedVerifierId !== responderId) {
    return { nextState: state, errorKey: 'error.wrongVerifier' };
  }
  if (inv.status === 'expired' || inv.expiresAt < state.currentReferenceDate) {
    return { nextState: state, errorKey: 'error.invitationExpired' };
  }
  if (inv.status !== 'pending' && inv.status !== 'clarification_requested') {
    return { nextState: state, errorKey: 'error.invitationAlreadyResponded' };
  }

  const verifier = state.people[inv.intendedVerifierId];
  const record = state.workRecords.find((r) => r.id === inv.recordId);
  const version = record?.versions.find((v) => v.versionId === inv.versionId);

  if (record?.ownerId === responderId) return { nextState: state, errorKey: 'error.ownRecord' };
  // Authority is checked when answering, not when the invitation was sent.
  if (inv.sourceType === 'organisation' && !hasOrgVerificationAuthority(state, version?.organisationId, responderId)) {
    return { nextState: state, errorKey: 'error.orgUnauthorized' };
  }
  if (inv.sourceType === 'organisation' && decision === 'confirmed' && record && version?.organisationId &&
    !recordConcernsOrg(state, { ...record, activeVersionId: inv.versionId }, version.organisationId)) {
    return { nextState: state, errorKey: 'error.recordNotSharedWithOrg' };
  }
  const affirms = inv.sourceType === 'supervisor_client' && decision === 'confirmed';
  if (affirms && !['supervisor', 'client', 'colleague'].includes(selection?.affirmation ?? '')) {
    return { nextState: state, errorKey: 'error.affirmRelationship' };
  }
  const affirmed = affirms && selection!.affirmation !== 'colleague' ? (selection!.affirmation as 'supervisor' | 'client') : undefined;
  // Someone who says they were a colleague gives a peer confirmation, whatever the holder chose.
  const sourceType = affirms && !affirmed ? ('peer' as const) : inv.sourceType;

  const asked = version ? confirmableFields(version, inv.scopeFields) : [];
  let confirmed = selection?.fields ? asked.filter((f) => selection.fields!.includes(f)) : asked;
  let roles: ContributionRole[] = [];
  if (version && confirmed.includes('contributionRoles')) {
    roles = rolesOf(version).filter((r) => !selection?.roles || selection.roles.includes(r));
    if (!roles.length) confirmed = confirmed.filter((f) => f !== 'contributionRoles');
  }
  if (decision === 'confirmed' && !confirmed.length) return { nextState: state, errorKey: 'error.nothingConfirmed' };

  const newAttestation: Attestation = {
    id: makeId('att'),
    recordId: inv.recordId,
    versionId: inv.versionId,
    sourceType,
    issuerPersonId: verifier.id,
    issuerName: verifier.fullName,
    issuerOrgId: inv.sourceType === 'organisation' ? version?.organisationId : undefined,
    issuerOrgName: inv.sourceType === 'organisation' ? version?.organisationName : undefined,
    relationshipLabel: inv.relationshipLabel,
    scopeSummary: `Scoped facts (${(decision === 'confirmed' ? confirmed : inv.scopeFields).map((f) => fieldLabel(f, 'en')).join(', ')})`,
    relationship: affirmed ?? (sourceType === 'peer' ? 'peer' : inv.relationship),
    ...(affirmed ? { affirmedRelationship: affirmed } : {}),
    ...(decision === 'confirmed'
      ? { confirmedFields: confirmed, confirmedRoles: roles, confirmedSkills: confirmed.includes('skills') ? [...(version?.skills ?? [])] : [] }
      : {}),
    status: decision,
    comment: note?.trim() || undefined,
    issuedAt: state.currentReferenceDate,
  };

  return {
    nextState: {
      ...state,
      invitations: state.invitations.map((i) =>
        i.id === invitationId
          ? {
              ...i,
              status: decision,
              respondedAt: state.currentReferenceDate,
              responseNote: note?.trim() || undefined,
            }
          : i
      ),
      attestations: [newAttestation, ...state.attestations],
    },
  };
}

export function expireOrRevokeAttestation(
  state: DemoState,
  attestationId: string,
  action: 'expire' | 'revoke',
  reason?: string
): DemoState {
  return {
    ...state,
    attestations: state.attestations.map((att) =>
      att.id === attestationId
        ? action === 'expire'
          ? {
              ...att,
              status: 'expired',
              expiresAt: state.currentReferenceDate,
            }
          : {
              ...att,
              status: 'revoked',
              revokedAt: state.currentReferenceDate,
              revocationReason: reason?.trim() || 'Revoked in demo lifecycle walkthrough',
            }
        : att
    ),
  };
}

export function orgRespondToSharedRecord(
  state: DemoState,
  orgId: string,
  repPersonId: Exclude<PersonaId, 'visitor'>,
  recordId: string,
  decision: 'confirmed' | 'declined' | 'clarification_requested',
  note?: string,
  allowReReview = false
): { nextState: DemoState; errorKey?: string } {
  const org = state.organisations.find((o) => o.id === orgId && !hasPartnerRelationship(o));
  const rep = org?.representatives.find((r) => r.personId === repPersonId);
  if (!org || !rep || !hasOrgVerificationAuthority(state, orgId, repPersonId)) {
    return { nextState: state, errorKey: 'error.orgUnauthorized' };
  }
  const record = state.workRecords.find((r) => r.id === recordId);
  if (!record || !record.sharedWithOrgIds.includes(orgId)) {
    return { nextState: state, errorKey: 'error.recordNotSharedWithOrg' };
  }
  if (record.ownerId === repPersonId) return { nextState: state, errorKey: 'error.ownRecord' };
  if (!recordConcernsOrg(state, record, orgId)) return { nextState: state, errorKey: 'error.recordNotSharedWithOrg' };

  const latestOnActive = state.attestations.find(
    (a) =>
      a.recordId === record.id &&
      a.versionId === record.activeVersionId &&
      a.issuerOrgId === orgId
  );
  if (
    latestOnActive &&
    (latestOnActive.status === 'confirmed' || latestOnActive.status === 'declined') &&
    !allowReReview
  ) {
    return { nextState: state, errorKey: 'error.alreadyProcessedNeedsReview' };
  }

  const newAttestation: Attestation = {
    id: makeId('att'),
    recordId: record.id,
    versionId: record.activeVersionId,
    sourceType: 'organisation',
    issuerPersonId: repPersonId,
    issuerName: rep.personName,
    issuerOrgId: org.id,
    issuerOrgName: org.name,
    relationshipLabel: rep.roleTitle,
    scopeSummary:
      note?.trim() ||
      (decision === 'confirmed'
        ? `Confirmed by ${org.name} delegated representative`
        : decision === 'declined'
          ? `Declined by ${org.name} delegated representative`
          : `Clarification requested by ${org.name}`),
    // The representative is shown, and confirms, the role title, organisation and dates.
    ...(decision === 'confirmed' ? { confirmedFields: ['roleTitle', 'organisationName', 'dates'] as ScopeField[] } : {}),
    status: decision,
    comment: note?.trim() || undefined,
    issuedAt: state.currentReferenceDate,
  };

  return {
    nextState: {
      ...state,
      attestations: [newAttestation, ...state.attestations],
    },
  };
}

export function orgConfirmSharedRecord(
  state: DemoState,
  orgId: string,
  repPersonId: Exclude<PersonaId, 'visitor'>,
  recordId: string,
  note?: string
): { nextState: DemoState; errorKey?: string } {
  return orgRespondToSharedRecord(state, orgId, repPersonId, recordId, 'confirmed', note, false);
}

export function toggleRepAuthority(
  state: DemoState,
  orgId: string,
  repPersonId: Exclude<PersonaId, 'visitor'>,
  nextStatus: RepAuthorityStatus
): DemoState {
  const next: DemoState = {
    ...state,
    organisations: state.organisations.map((org) =>
      org.id === orgId
        ? {
            ...org,
            representatives: org.representatives.map((r) =>
              r.personId === repPersonId
                ? { ...r, authorityStatus: nextStatus, suspendedWithMembership: false, updatedAt: state.currentReferenceDate }
                : r
            ),
          }
        : org
    ),
  };
  return nextStatus === 'active' ? next : withAuthorityLost(next, orgId, repPersonId);
}

export function submitOrgClaim(
  state: DemoState,
  orgId: string,
  submittedBy: Exclude<PersonaId, 'visitor'>,
  evidenceNote: string
): DemoState {
  return {
    ...state,
    organisations: state.organisations.map((org) =>
      org.id === orgId
        ? {
            ...org,
            claimStatus: 'under_review' as OrgClaimStatus,
            claimSubmittedBy: submittedBy,
            claimEvidenceNote: evidenceNote.trim(),
            appealNote: org.claimStatus === 'declined' ? evidenceNote.trim() : org.appealNote,
            claimHistory: [
              ...(org.claimHistory ?? []),
              {
                id: `claim-${org.id}-${(org.claimHistory?.length ?? 0) + 1}`,
                date: state.currentReferenceDate,
                action: org.claimStatus === 'declined' ? ('appealed' as const) : ('submitted' as const),
                actorName: state.people[submittedBy]?.fullName,
                note: evidenceNote.trim() || 'Claim submitted for operational review.',
              },
            ],
          }
        : org
    ),
  };
}

export function issueOrgRecordOffer(
  state: DemoState,
  params: {
    orgId: string;
    issuedByPersonId: Exclude<PersonaId, 'visitor'>;
    recipientPersonId: Exclude<PersonaId, 'visitor'>;
    engagementType: EngagementType;
    roleTitle: string;
    startDate: string;
    endDate?: string;
    isOngoing: boolean;
    location: string;
    country: Country;
    sector: string;
    description: string;
    skills: string[];
  }
): { nextState: DemoState; errorKey?: string } {
  const org = state.organisations.find((o) => o.id === params.orgId && !hasPartnerRelationship(o));
  if (!org || !hasOrgIssuingAuthority(state, params.orgId, params.issuedByPersonId)) {
    return { nextState: state, errorKey: 'error.orgUnauthorized' };
  }
  if (params.recipientPersonId === params.issuedByPersonId) return { nextState: state, errorKey: 'error.ownRecord' };
  const offerDateError = workDateError(params);
  if (offerDateError) return { nextState: state, errorKey: offerDateError };

  return {
    nextState: {
      ...state,
      orgIssuedOffers: [
        {
          id: makeId('offer'),
          orgId: org.id,
          orgName: org.name,
          issuedByPersonId: params.issuedByPersonId,
          recipientPersonId: params.recipientPersonId,
          engagementType: params.engagementType,
          roleTitle: params.roleTitle,
          startDate: params.startDate,
          endDate: params.isOngoing ? undefined : params.endDate,
          isOngoing: params.isOngoing,
          location: params.location,
          country: params.country,
          sector: params.sector,
          description: params.description,
          skills: params.skills,
          status: 'pending_acceptance',
          createdAt: state.currentReferenceDate,
        },
        ...state.orgIssuedOffers,
      ],
    },
  };
}

export function respondToOrgOffer(
  state: DemoState,
  offerId: string,
  personId: Exclude<PersonaId, 'visitor'>,
  accept: boolean
): DemoState {
  const offer = state.orgIssuedOffers.find((o) => o.id === offerId && o.recipientPersonId === personId);
  if (!offer || offer.status !== 'pending_acceptance') return state;

  let nextState: DemoState = {
    ...state,
    orgIssuedOffers: state.orgIssuedOffers.map((o) =>
      o.id === offerId ? { ...o, status: accept ? 'accepted' : 'declined' } : o
    ),
  };

  if (accept) {
    const versionId = makeId('wrv');
    const recordId = makeId('wr');
    const org = state.organisations.find((o) => o.id === offer.orgId);
    const rep = org?.representatives.find((r) => r.personId === offer.issuedByPersonId);
    const newRecord: WorkRecord = {
      id: recordId,
      ownerId: personId,
      visibility: 'public',
      activeVersionId: versionId,
      sharedWithOrgIds: [offer.orgId],
      sourceOrigin: 'org_issued',
      versions: [
        {
          versionId,
          versionNumber: 1,
          engagementType: offer.engagementType,
          organisationId: offer.orgId,
          organisationName: offer.orgName,
          roleTitle: offer.roleTitle,
          startDate: offer.startDate,
          endDate: offer.endDate,
          isOngoing: offer.isOngoing,
          location: offer.location,
          country: offer.country,
          sector: offer.sector,
          description: offer.description,
          skills: offer.skills,
          createdAt: state.currentReferenceDate,
        },
      ],
    };

    const att: Attestation = {
      id: makeId('att'),
      recordId,
      versionId,
      sourceType: 'organisation',
      issuerPersonId: offer.issuedByPersonId,
      issuerName: rep?.personName ?? offer.orgName,
      issuerOrgId: offer.orgId,
      issuerOrgName: offer.orgName,
      relationshipLabel: rep?.roleTitle ?? 'Authorised representative',
      scopeSummary: 'Organisation-issued record accepted by passport owner.',
      // An organisation confirms the engagement facts, not contribution roles or skills.
      confirmedFields: ['roleTitle', 'organisationName', 'dates', 'engagementType'],
      status: 'confirmed',
      issuedAt: state.currentReferenceDate,
    };

    nextState = {
      ...nextState,
      workRecords: [newRecord, ...nextState.workRecords],
      // No confirmation when the issuer has since lost authority, or issued the offer to themselves.
      attestations: offer.issuedByPersonId !== personId && hasOrgIssuingAuthority(state, offer.orgId, offer.issuedByPersonId) ? [att, ...nextState.attestations] : nextState.attestations,
    };
  }

  return nextState;
}

export function requestRelationship(
  state: DemoState,
  fromPersonId: Exclude<PersonaId, 'visitor'>,
  toPersonId: Exclude<PersonaId, 'visitor'>,
  type: RelationshipType,
  sharedContext: string
): DemoState {
  // No self-requests and no duplicates: ignore the call when the check fails.
  if (!canRequestConnection(state, fromPersonId, toPersonId).ok) return state;
  return {
    ...state,
    relationships: [
      {
        id: makeId('rel'),
        fromPersonId,
        toPersonId,
        type,
        sharedContext: sharedContext.trim(),
        status: 'pending',
        createdAt: state.currentReferenceDate,
      },
      ...state.relationships.filter(
        (r) => !(r.status === 'suggested' && r.fromPersonId === fromPersonId && r.toPersonId === toPersonId)
      ),
    ],
  };
}

export function respondToRelationship(
  state: DemoState,
  relId: string,
  accept: boolean
): DemoState {
  return {
    ...state,
    relationships: state.relationships.map((r) =>
      r.id === relId
        ? {
            ...r,
            status: accept ? 'accepted' : 'declined',
            respondedAt: state.currentReferenceDate,
          }
        : r
    ),
  };
}

export function addEndorsementOrRecommendation(
  state: DemoState,
  kind: 'endorsement' | 'recommendation',
  params: {
    authorId: Exclude<PersonaId, 'visitor'>;
    recipientId: Exclude<PersonaId, 'visitor'>;
    skillOrTitle: string;
    context: string;
    body?: string;
    visibility: VisibilityLevel;
  }
): DemoState {
  const author = state.people[params.authorId];
  // No self-endorsement or self-recommendation, and no repeat endorsement of the same skill.
  if (params.authorId === params.recipientId) return state;
  const connected = state.relationships.some(
    (r) => r.status === 'accepted' && [r.fromPersonId, r.toPersonId].includes(params.authorId) && [r.fromPersonId, r.toPersonId].includes(params.recipientId)
  );
  if (isPrivateHolder(state, params.recipientId) && !connected) return state;
  if (
    kind === 'endorsement' &&
    state.endorsements.some(
      (e) =>
        e.endorserPersonId === params.authorId &&
        e.recipientPersonId === params.recipientId &&
        e.skill.trim().toLowerCase() === params.skillOrTitle.trim().toLowerCase()
    )
  ) {
    return state;
  }
  if (kind === 'endorsement') {
    return {
      ...state,
      endorsements: [
        {
          id: makeId('end'),
          recipientPersonId: params.recipientId,
          endorserPersonId: params.authorId,
          endorserName: author.fullName,
          skill: params.skillOrTitle,
          observedContext: params.context.trim(),
          visibility: params.visibility,
          issuedAt: state.currentReferenceDate,
        },
        ...state.endorsements,
      ],
    };
  }

  return {
    ...state,
    recommendations: [
      {
        id: makeId('rec'),
        recipientPersonId: params.recipientId,
        authorPersonId: params.authorId,
        authorName: author.fullName,
        authorRole: author.headlineEn,
        context: params.context.trim(),
        body: (params.body ?? '').trim(),
        visibility: params.visibility,
        issuedAt: state.currentReferenceDate,
      },
      ...state.recommendations,
    ],
  };
}

const isPrivateHolder = (state: DemoState, personId: PersonaId) =>
  state.passports.some((p) => p.ownerId === personId && p.status === 'active' && p.visibility === 'private');

export function sendCollaborationEnquiry(
  state: DemoState,
  fromPersonId: Exclude<PersonaId, 'visitor'>,
  toPersonId: Exclude<PersonaId, 'visitor'>,
  purpose: string,
  message: string
): DemoState {
  // Seeing a private passport, even with approval, is not permission to contact its holder.
  if (isPrivateHolder(state, toPersonId)) return state;
  const from = state.people[fromPersonId];
  const to = state.people[toPersonId];
  return {
    ...state,
    enquiries: [
      {
        id: makeId('enq'),
        fromPersonId,
        fromName: from.fullName,
        toPersonId,
        toName: to.fullName,
        purpose: purpose.trim(),
        message: message.trim(),
        status: 'pending',
        createdAt: state.currentReferenceDate,
      },
      ...state.enquiries,
    ],
  };
}

export function respondToEnquiry(
  state: DemoState,
  actor: PersonaId,
  enquiryId: string,
  status: 'accepted' | 'declined' | 'ignored'
): DemoState {
  const enquiry = state.enquiries.find((item) => item.id === enquiryId);
  if (actor === 'visitor' || enquiry?.toPersonId !== actor || enquiry.status !== 'pending') return state;
  return {
    ...state,
    enquiries: state.enquiries.map((e) =>
      e.id === enquiryId ? { ...e, status, respondedAt: state.currentReferenceDate } : e
    ),
  };
}

export function updatePersonalisationSettings(
  state: DemoState,
  personId: Exclude<PersonaId, 'visitor'>,
  personalisationEnabled: boolean,
  availability?: AvailabilityStatus
): DemoState {
  return {
    ...state,
    // Turning personalisation off also forgets what was opened.
    passportViews: personalisationEnabled ? state.passportViews : (state.passportViews ?? []).filter((v) => v.viewerId !== personId),
    people: {
      ...state.people,
      [personId]: {
        ...state.people[personId],
        personalisationEnabled,
        availability: availability ?? state.people[personId].availability,
      },
    },
  };
}

export function createShareGrant(
  state: DemoState,
  ownerId: Exclude<PersonaId, 'visitor'>,
  label: string,
  recordIds: string[],
  includeRecommendations: boolean,
  expiresAt?: string,
  includesContribution = false,
  credentialIds: string[] = []
): { nextState: DemoState; grant: ShareGrant } {
  const grant: ShareGrant = {
    id: makeId('share'),
    ownerId,
    label: label.trim(),
    token: `cv-share-${Math.random().toString(36).slice(2, 9)}`,
    recordIds,
    credentialIds,
    includeRecommendations,
    includesContribution,
    expiresAt: expiresAt || undefined,
    revoked: false,
    createdAt: state.currentReferenceDate,
  };

  return {
    grant,
    nextState: {
      ...state,
      shareGrants: [grant, ...state.shareGrants],
    },
  };
}

export function revokeShareGrant(state: DemoState, grantId: string): DemoState {
  return {
    ...state,
    shareGrants: state.shareGrants.map((g) =>
      g.id === grantId ? { ...g, revoked: true, revokedAt: state.currentReferenceDate } : g
    ),
  };
}

// --- Partner Safeguards (Journey I & Check N) ---

/** A firm member with a recorded membership also needs it active and allowing team work. */
const lacksFirmAccess = (state: DemoState, personId: PersonaId, orgId: string) =>
  (state.institutional?.memberships ?? []).some((m) => m.personId === personId && m.orgId === orgId) &&
  !hasInstitutionalPermission(state, personId, orgId, 'shortlist.manage');

export function stageSyntheticPartnerBatch(
  state: DemoState,
  partnerOrgId: string,
  operatorId: Exclude<PersonaId, 'visitor'>,
  title: string,
  consentConfirmed: boolean,
  consentBasisNote: string,
  customExtractedRecords?: PartnerDraftItem['extractedRecords'],
  initialDuplicateStatus: PartnerDraftItem['duplicateStatus'] = 'unresolved_duplicate'
): { nextState: DemoState; errorKey?: string; batchId?: string; draftId?: string } {
  if (getExtendedOperations(state).partnerOnboardingPaused) return { nextState: state, errorKey: 'error.partnerOnboardingPaused' };
  if (!isPartnerOrganisation(state, partnerOrgId) || isPartnerOperationalAccessBlocked(state, partnerOrgId)) return { nextState: state, errorKey: 'partner.denied' };
  if (!consentConfirmed) {
    return { nextState: state, errorKey: 'error.partnerConsentRequired' };
  }
  const partnerPerson = state.people[operatorId];
  if (!partnerPerson || partnerPerson.partnerOrgId !== partnerOrgId || lacksFirmAccess(state, operatorId, partnerOrgId)) {
    return { nextState: state, errorKey: 'partner.denied' };
  }

  const batchId = makeId('batch');
  const draftId = makeId('draft');
  const extractedRecords = customExtractedRecords ?? [
    {
      tempId: makeId('tmp'),
      engagementType: 'contract',
      organisationName: 'Programme Santé Gitega',
      roleTitle: 'Superviseure de campagne vaccinale',
      startDate: '2025-09',
      endDate: '2026-06',
      isOngoing: false,
      location: 'Gitega',
      description: 'Coordination logistique de 8 équipes mobiles de vaccination.',
      skills: ['Community Training', 'Field Data Collection'],
      uncertainFields: ['endDate'],
    },
  ];

  const stagedDateError = firstDateError(extractedRecords);
  if (stagedDateError) return { nextState: state, errorKey: stagedDateError };

  const newDraft: PartnerDraftItem = {
    id: draftId,
    batchId,
    partnerOrgId,
    intendedPersonId: 'jeanne',
    intendedName: 'Jeanne Habimana (Staged Batch)',
    intendedEmail: 'jeanne.habimana@example.com',
    sourceLabel: 'Synthetic_Batch_Field_Health_2026.csv',
    country: 'Burundi',
    sector: 'Community Health & Training',
    headline: 'Coordinatrice de santé communautaire',
    duplicateCandidateId: initialDuplicateStatus === 'unresolved_duplicate' ? 'draft-jeanne-primary' : undefined,
    duplicateStatus: initialDuplicateStatus,
    invitationToken: `invite-${Math.random().toString(36).slice(2, 8)}`,
    invitationStatus: 'not_sent',
    retentionExpiresAt: '2027-02-15',
    extractedRecords: extractedRecords.map(dropOngoingEnd),
  };

  return {
    batchId,
    draftId,
    nextState: {
      ...state,
      partnerBatches: [
        {
          id: batchId,
          partnerOrgId,
          title: title.trim() || 'Synthetic Partner Cohort',
          createdByPersonId: operatorId,
          consentConfirmed: true,
          consentBasisNote: consentBasisNote.trim() || 'Simulated partner consent confirmed',
          consentConfirmedAt: state.currentReferenceDate,
          createdAt: state.currentReferenceDate,
        },
        ...state.partnerBatches,
      ],
      partnerDrafts: [newDraft, ...state.partnerDrafts],
    },
  };
}

export function updatePartnerDraftRecord(
  state: DemoState,
  draftId: string,
  tempId: string,
  patch: Partial<PartnerDraftItem['extractedRecords'][number]>
): DemoState {
  return {
    ...state,
    partnerDrafts: state.partnerDrafts.map((d) =>
      d.id === draftId
        ? {
            ...d,
            extractedRecords: d.extractedRecords.map((rec) =>
              rec.tempId === tempId ? dropOngoingEnd({ ...rec, ...patch }) : rec
            ),
          }
        : d
    ),
  };
}

export function resolvePartnerDuplicate(
  state: DemoState,
  draftId: string,
  resolution: 'resolved_merged' | 'resolved_separate'
): DemoState {
  const target = state.partnerDrafts.find((d) => d.id === draftId);
  if (!target) return state;

  return {
    ...state,
    partnerDrafts: state.partnerDrafts.map((d) => {
      if (d.id === draftId) {
        return { ...d, duplicateStatus: resolution };
      }
      if (target.duplicateCandidateId && d.id === target.duplicateCandidateId) {
        return {
          ...d,
          duplicateStatus: resolution,
          deletedAt: resolution === 'resolved_merged' ? state.currentReferenceDate : d.deletedAt,
        };
      }
      return d;
    }),
  };
}

export function sendPartnerInvitation(
  state: DemoState,
  draftId: string,
  operatorId?: PersonaId
): { nextState: DemoState; errorKey?: string } {
  const draft = state.partnerDrafts.find((d) => d.id === draftId);
  if (!draft || draft.deletedAt) {
    return { nextState: state, errorKey: 'error.draftUnavailable' };
  }
  const draftDateError = firstDateError(draft.extractedRecords);
  if (draftDateError) return { nextState: state, errorKey: draftDateError };
  if (isPartnerOperationalAccessBlocked(state, draft.partnerOrgId)) {
    return { nextState: state, errorKey: 'partner.denied' };
  }
  if (operatorId !== undefined) {
    if (operatorId === 'visitor' || state.people[operatorId].partnerOrgId !== draft.partnerOrgId || lacksFirmAccess(state, operatorId, draft.partnerOrgId)) {
      return { nextState: state, errorKey: 'partner.denied' };
    }
  }
  if (draft.duplicateStatus === 'unresolved_duplicate') {
    return { nextState: state, errorKey: 'error.resolveDuplicatesFirst' };
  }
  const batch = state.partnerBatches.find((b) => b.id === draft.batchId);
  if (!batch?.consentConfirmed) {
    return { nextState: state, errorKey: 'error.partnerConsentRequired' };
  }

  return {
    nextState: {
      ...state,
      partnerDrafts: state.partnerDrafts.map((d) =>
        d.id === draftId
          ? {
              ...d,
              invitationStatus: 'sent',
              invitationToken: d.invitationToken ?? `invite-${d.intendedPersonId}-${makeId('tok')}`,
              invitationExpiresAt: '2027-01-15',
            }
          : d
      ),
    },
  };
}

/**
 * Pure validation & draft lookup for an individual claiming a partner invitation.
 * Never mutates state or auto-activates a passport on token entry.
 */
export function validatePartnerInvitationForCandidate(
  state: DemoState,
  token: string,
  claimingPersonId: PersonaId
): { ok: true; draft: PartnerDraftItem } | { ok: false; errorKey: string } {
  const cleanToken = token.trim();
  const draft = state.partnerDrafts.find((d) => d.invitationToken === cleanToken);
  if (!draft || draft.deletedAt) {
    return { ok: false, errorKey: 'error.invitationNotFound' };
  }
  const batch = state.partnerBatches.find((b) => b.id === draft.batchId);
  if (!batch?.consentConfirmed) {
    return { ok: false, errorKey: 'error.partnerConsentRequired' };
  }
  if (draft.duplicateStatus === 'unresolved_duplicate') {
    return { ok: false, errorKey: 'error.resolveDuplicatesFirst' };
  }
  if (draft.invitationStatus === 'not_sent') {
    return { ok: false, errorKey: 'error.invitationNotSent' };
  }
  if (draft.invitationStatus === 'claimed') {
    return { ok: false, errorKey: 'error.invitationAlreadyUsed' };
  }
  if (draft.invitationStatus === 'declined') {
    return { ok: false, errorKey: 'error.invitationDeclined' };
  }
  if (
    draft.invitationStatus === 'expired' ||
    (draft.invitationExpiresAt && draft.invitationExpiresAt < state.currentReferenceDate)
  ) {
    return { ok: false, errorKey: 'error.invitationExpired' };
  }
  if (claimingPersonId === 'visitor' || claimingPersonId !== draft.intendedPersonId) {
    return { ok: false, errorKey: 'error.wrongPersonInvite' };
  }

  return { ok: true, draft };
}

export function completePartnerCandidateClaim(
  state: DemoState,
  token: string,
  claimingPersonId: PersonaId,
  reviewedRecords: PartnerDraftItem['extractedRecords'],
  chosenVisibility: VisibilityLevel
): { nextState: DemoState; errorKey?: string } {
  const check = validatePartnerInvitationForCandidate(state, token, claimingPersonId);
  if (!check.ok) {
    return { nextState: state, errorKey: check.errorKey };
  }

  const { draft } = check;
  const claimDateError = firstDateError(reviewedRecords);
  if (claimDateError) return { nextState: state, errorKey: claimDateError };
  let nextState: DemoState = {
    ...state,
    partnerDrafts: state.partnerDrafts.map((d) =>
      d.id === draft.id ? { ...d, invitationStatus: 'claimed' } : d
    ),
    passports: state.passports.map((p) =>
      p.ownerId === draft.intendedPersonId
        ? {
            ...p,
            status: 'active',
            visibility: chosenVisibility,
            activatedAt: state.currentReferenceDate,
          }
        : p
    ),
  };

  // A passport draft the holder has not reviewed and published stays private: claiming activates
  // only what was reviewed on the claim screen.
  const unsubmitted = state.passportDraft;
  const alreadyActive = state.passports.some((p) => p.ownerId === draft.intendedPersonId && p.status === 'active');
  if (unsubmitted && unsubmitted.ownerId === draft.intendedPersonId && !unsubmitted.activatedAs && !alreadyActive) {
    const hide = <X extends object>(list: X[]) => list.map((x) => ({ ...x, visibility: 'private' as const }));
    nextState = {
      ...nextState,
      passportDraft: {
        ...unsubmitted,
        fields: Object.fromEntries(Object.keys(unsubmitted.fields).map((k) => [k, 'private'])) as typeof unsubmitted.fields,
        qualifications: hide(unsubmitted.qualifications),
        languages: hide(unsubmitted.languages),
      },
      workRecords: nextState.workRecords.map((r) => (r.ownerId === draft.intendedPersonId ? { ...r, visibility: 'private' } : r)),
    };
  }

  for (const rec of reviewedRecords) {
    nextState = addWorkRecord(
      nextState,
      draft.intendedPersonId,
      {
        engagementType: rec.engagementType,
        organisationName: rec.organisationName,
        roleTitle: rec.roleTitle,
        startDate: rec.startDate,
        endDate: rec.endDate,
        isOngoing: rec.isOngoing,
        location: rec.location,
        country: draft.country,
        sector: draft.sector,
        description: rec.description,
        skills: rec.skills,
        visibility: chosenVisibility,
      },
      'partner_draft',
      false
    );
  }

  return { nextState };
}

export function claimPartnerDraftByToken(
  state: DemoState,
  token: string,
  claimingPersonId: PersonaId,
  chosenVisibility: VisibilityLevel
): { nextState: DemoState; errorKey?: string } {
  const check = validatePartnerInvitationForCandidate(state, token, claimingPersonId);
  if (!check.ok) {
    return { nextState: state, errorKey: check.errorKey };
  }
  return completePartnerCandidateClaim(
    state,
    token,
    claimingPersonId,
    check.draft.extractedRecords,
    chosenVisibility
  );
}

export function deletePartnerDraft(state: DemoState, draftId: string): DemoState {
  return {
    ...state,
    partnerDrafts: state.partnerDrafts.map((d) =>
      d.id === draftId ? { ...d, deletedAt: state.currentReferenceDate } : d
    ),
  };
}

// --- Partner Shortlist & Purpose-Specific Enquiries (Proposed v0.2.4 Walkthrough) ---

export function addToPartnerShortlist(
  state: DemoState,
  partnerOrgId: string,
  operatorId: PersonaId,
  passportId: string,
  assignmentLabel: string,
  note?: string
): { nextState: DemoState; errorKey?: string } {
  if (operatorId === 'visitor') {
    return { nextState: state, errorKey: 'partner.denied' };
  }
  const person = state.people[operatorId];
  const org = state.organisations.find((o) => o.id === partnerOrgId && hasPartnerOrBidderWorkspace(o));
  if (!org || !person || person.partnerOrgId !== partnerOrgId || lacksFirmAccess(state, operatorId, partnerOrgId) || isPartnerOperationalAccessBlocked(state, partnerOrgId)) {
    return { nextState: state, errorKey: 'partner.denied' };
  }

  const passport = state.passports.find((p) => p.id === passportId);
  if (!passport || passport.status !== 'active' || passport.visibility !== 'public') {
    return { nextState: state, errorKey: 'error.shortlistPublicOnly' };
  }

  const existing = (state.partnerShortlists ?? []).find(
    (s) => s.partnerOrgId === partnerOrgId && s.passportId === passportId
  );
  if (existing) {
    return {
      nextState: {
        ...state,
        partnerShortlists: state.partnerShortlists.map((s) =>
          s.id === existing.id
            ? {
                ...s,
                assignmentLabel: assignmentLabel.trim() || s.assignmentLabel,
                note: note !== undefined ? note.trim() || undefined : s.note,
              }
            : s
        ),
      },
    };
  }

  const newEntry: PartnerShortlistItem = {
    id: makeId('sl'),
    partnerOrgId,
    assignmentLabel:
      assignmentLabel.trim() || 'Great Lakes Bilingual Health & Logistics Roster (Fictional)',
    passportId,
    ownerId: passport.ownerId,
    addedByPersonId: operatorId,
    note: note?.trim() || undefined,
    addedAt: state.currentReferenceDate,
  };

  return {
    nextState: {
      ...state,
      partnerShortlists: [newEntry, ...(state.partnerShortlists ?? [])],
    },
  };
}

export function removeFromPartnerShortlist(
  state: DemoState,
  partnerOrgId: string,
  operatorId: PersonaId,
  shortlistId: string
): { nextState: DemoState; errorKey?: string } {
  if (operatorId === 'visitor') {
    return { nextState: state, errorKey: 'partner.denied' };
  }
  const person = state.people[operatorId];
  if (!person || person.partnerOrgId !== partnerOrgId || lacksFirmAccess(state, operatorId, partnerOrgId) || isPartnerOperationalAccessBlocked(state, partnerOrgId)) {
    return { nextState: state, errorKey: 'partner.denied' };
  }

  return {
    nextState: {
      ...state,
      partnerShortlists: (state.partnerShortlists ?? []).filter(
        (s) => !(s.id === shortlistId && s.partnerOrgId === partnerOrgId)
      ),
    },
  };
}

export function sendPartnerEnquiry(
  state: DemoState,
  partnerOrgId: string,
  operatorId: PersonaId,
  toPersonId: Exclude<PersonaId, 'visitor'>,
  purpose: string,
  message: string
): { nextState: DemoState; errorKey?: string } {
  if (operatorId === 'visitor') {
    return { nextState: state, errorKey: 'partner.denied' };
  }
  const operator = state.people[operatorId];
  const org = state.organisations.find((o) => o.id === partnerOrgId && hasPartnerOrBidderWorkspace(o));
  if (!org || !operator || operator.partnerOrgId !== partnerOrgId || lacksFirmAccess(state, operatorId, partnerOrgId) || isPartnerOperationalAccessBlocked(state, partnerOrgId)) {
    return { nextState: state, errorKey: 'partner.denied' };
  }

  const recipientPassport = state.passports.find((p) => p.ownerId === toPersonId);
  if (
    !recipientPassport ||
    recipientPassport.status !== 'active' ||
    recipientPassport.visibility !== 'public'
  ) {
    return { nextState: state, errorKey: 'error.enquiryPublicOnly' };
  }

  if (!purpose.trim() || !message.trim()) {
    return { nextState: state, errorKey: 'error.enquiryFieldsRequired' };
  }

  const to = state.people[toPersonId];
  return {
    nextState: {
      ...state,
      enquiries: [
        {
          id: makeId('enq'),
          fromPersonId: operatorId,
          fromName: operator.fullName,
          partnerOrgId: org.id,
          partnerOrgName: org.name,
          toPersonId,
          toName: to.fullName,
          purpose: purpose.trim(),
          message: message.trim(),
          status: 'pending',
          createdAt: state.currentReferenceDate,
        },
        ...state.enquiries,
      ],
    },
  };
}
