export type Language = 'en' | 'fr';

export type FontPreset = 'instrument-ibm' | 'geist' | 'bricolage-inter';

export type Country = 'Uganda' | 'Kenya' | 'Rwanda' | 'Burundi';

export type EngagementType =
  | 'employment'
  | 'contract'
  | 'consultancy'
  | 'freelance'
  | 'project'
  | 'internship'
  | 'volunteer'
  | 'learning';

export type VisibilityLevel = 'public' | 'private';

/** How a person took part. Separate from job title and engagement type. */
export type ContributionRole =
  | 'lead'
  | 'supervisor'
  | 'specialist'
  | 'coordinator'
  | 'advisor'
  | 'collaborator'
  | 'team_member'
  | 'support'
  | 'independent_contributor';

/** The work record fields a verifier can be asked to confirm. */
export type ScopeField =
  | 'roleTitle'
  | 'organisationName'
  | 'dates'
  | 'description'
  | 'skills'
  | 'engagementType'
  | 'contributionRoles'
  | 'contributionDescription';

/** How the verifier knows the work, where the invitation recorded it. */
export type VerifierRelationship = 'supervisor' | 'client' | 'peer' | 'organisation';

export type PassportStatus = 'unclaimed_draft' | 'inactive' | 'active';

export type AvailabilityStatus =
  | 'open_to_consultancy'
  | 'open_to_collaboration'
  | 'open_to_roles'
  | 'not_currently_seeking';

export type EvidenceSourceType =
  | 'organisation'
  | 'supervisor_client'
  | 'peer'
  | 'external'
  | 'document'
  | 'self_declaration';

export type AttestationStatus =
  | 'confirmed'
  | 'declined'
  | 'clarification_requested'
  | 'expired'
  | 'revoked';

export type InvitationStatus =
  | 'pending'
  | 'confirmed'
  | 'declined'
  | 'clarification_requested'
  | 'expired'
  | 'cancelled';

export type OrgClaimStatus =
  | 'unclaimed'
  | 'requested'
  | 'under_review'
  | 'approved'
  | 'declined';

export type RepAuthorityStatus = 'active' | 'suspended' | 'revoked';

export type RelationshipType =
  | 'supervisor_to_report'
  | 'report_to_supervisor'
  | 'collaborator'
  | 'client_to_consultant';

export type RelationshipStatus = 'suggested' | 'pending' | 'accepted' | 'declined';

export type EnquiryStatus = 'pending' | 'accepted' | 'declined' | 'ignored';

export type CredentialValidity = 'current' | 'expired' | 'revoked' | 'unknown';

export type PersonaId =
  | 'visitor'
  /** A person who joined a workspace by accepting a demo invitation. */
  | `member-${number}`
  | 'aline'
  | 'daniel'
  | 'grace'
  | 'kevin'
  | 'mariam'
  | 'samuel'
  | 'jeanne'
  | 'olivier'
  | 'esther'
  | 'amina'
  | 'peter'
  | 'claire'
  | 'operator'
  | 'operator-support'
  | 'operator-commercial'
  | 'buyer'
  | 'buyer-evaluator'
  | 'buyer-approver'
  | 'bidder'
  | 'agency-admin'
  | 'bank-admin'
  | 'bank-verifier'
  | 'bank-evaluator'
  | 'academic-admin'
  | 'academic-registrar'
  | 'academic-staff'
  | 'academic-dean'
  | 'hr';

export interface Person {
  id: Exclude<PersonaId, 'visitor'>;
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
  interests: string[];
  personalisationEnabled: boolean;
  /** A picture the holder chose on this device, as a small data URL. Prototype storage only. */
  photoData?: string;
  /** Private contact email - MUST NEVER appear in public projections */
  privateEmail: string;
  /** Private phone - MUST NEVER appear in public projections */
  privatePhone: string;
  roleSummaryEn: string;
  roleSummaryFr: string;
  partnerOrgId?: string;
  /** Language names the holder reviewed when claiming a CV draft. A CV states no level, so none is kept. */
  claimedLanguages?: string[];
}

export interface Passport {
  id: string;
  ownerId: Exclude<PersonaId, 'visitor'>;
  status: PassportStatus;
  visibility: VisibilityLevel;
  activatedAt?: string;
  /** Holder's choice of optional summary-card details; absent entries follow the passport visibility. */
  summaryFields?: Partial<Record<SummaryField, boolean>>;
  /** Whether people may request the detailed view of a private passport. Defaults to 'request'. */
  detailAccess?: DetailAccess;
}

export type SummaryField = 'summary' | 'skills' | 'availability' | 'recentWork' | 'records' | 'representation';
export type DetailAccess = 'request' | 'closed';

export interface AccessRequest {
  id: string;
  passportId: string;
  ownerId: Exclude<PersonaId, 'visitor'>;
  requesterId: Exclude<PersonaId, 'visitor'>;
  purpose: string;
  status: 'pending' | 'approved' | 'declined' | 'withdrawn' | 'cancelled';
  createdAt: string;
  respondedAt?: string;
}

export interface WorkRecordVersion {
  versionId: string;
  versionNumber: number;
  engagementType: EngagementType;
  organisationId?: string;
  organisationName: string;
  roleTitle: string;
  startDate: string; // YYYY-MM
  endDate?: string; // YYYY-MM
  isOngoing: boolean;
  location: string;
  country: Country;
  sector: string;
  description: string;
  skills: string[];
  /** Optional. Absent on earlier records; never filled in on the holder's behalf. */
  contributionRole?: ContributionRole;
  additionalContributionRoles?: ContributionRole[];
  contributionDescription?: string;
  createdAt: string;
  materialChangeNote?: string;
}

export interface WorkRecord {
  id: string;
  ownerId: Exclude<PersonaId, 'visitor'>;
  visibility: VisibilityLevel;
  activeVersionId: string;
  versions: WorkRecordVersion[];
  /** Explicit org IDs this record has been shared with for verification */
  sharedWithOrgIds: string[];
  sourceOrigin: 'manual' | 'cv_import' | 'org_issued' | 'partner_draft';
}

export interface Attestation {
  id: string;
  recordId: string;
  versionId: string;
  sourceType: Exclude<EvidenceSourceType, 'self_declaration'>;
  issuerPersonId?: Exclude<PersonaId, 'visitor'>;
  issuerName: string;
  issuerOrgId?: string;
  issuerOrgName?: string;
  relationshipLabel: string;
  scopeSummary: string;
  relationship?: VerifierRelationship;
  /** What the verifier said they were to this engagement. The holder's own label never fills it. */
  affirmedRelationship?: 'supervisor' | 'client';
  /** The issuer lost the organisation authority behind this confirmation. It never comes back. */
  authorityLostAt?: string;
  /** Exactly what was confirmed. Absent on earlier attestations. */
  confirmedFields?: ScopeField[];
  confirmedRoles?: ContributionRole[];
  confirmedSkills?: string[];
  status: AttestationStatus;
  comment?: string;
  issuedAt: string;
  expiresAt?: string;
  revokedAt?: string;
  revocationReason?: string;
}

export interface VerificationInvitation {
  id: string;
  recordId: string;
  versionId: string;
  invitedById: Exclude<PersonaId, 'visitor'>;
  intendedVerifierId: Exclude<PersonaId, 'visitor'>;
  intendedVerifierName: string;
  intendedVerifierOrgId?: string;
  sourceType: 'organisation' | 'supervisor_client' | 'peer';
  relationshipLabel: string;
  relationship?: VerifierRelationship;
  scopeFields: ScopeField[];
  status: InvitationStatus;
  createdAt: string;
  expiresAt: string;
  respondedAt?: string;
  responseNote?: string;
}

export interface Credential {
  /** Set only from an institution’s record. Absent means the type was never recorded. */
  kind?: import('./academicTypes').AcademicKind;
  id: string;
  ownerId: Exclude<PersonaId, 'visitor'>;
  title: string;
  issuerOrgId?: string;
  issuerName: string;
  issuedDate: string;
  expiryDate?: string;
  authenticity: 'authentic_copy' | 'issuer_signed' | 'self_uploaded';
  validity: CredentialValidity;
  visibility: VisibilityLevel;
  notes?: string;
  /** Period of study as the holder declared it (YYYY or YYYY-MM). `issuedDate` is the separate award date. */
  startDate?: string;
  endDate?: string;
  /** Absent means the award was completed. */
  studyStatus?: QualificationStatus;
}

export type WorkspaceMode =
  | 'personal'
  | 'organisation'
  | 'recruitment'
  | 'academic'
  | 'procurement'
  | 'operator';

export type InstitutionWorkspaceType =
  | 'organisation'
  | 'recruitment'
  | 'academic'
  | 'procurement';

export type InstitutionalPermission =
  | 'academic.confirm'
  | 'academic.cohorts'
  | 'academic.invite'
  | 'assignments.manage'
  | 'tor.manage'
  | 'rubric.edit'
  | 'rubric.approve'
  | 'members.invite'
  | 'verification.view'
  | 'verification.respond'
  | 'records.issue'
  | 'shortlist.manage'
  | 'discovery.search'
  | 'evidence.review'
  | 'assessment.record'
  | 'clarification.request'
  | 'clarification.manage'
  | 'panel.manage'
  | 'decision.record'
  | 'report.create'
  | 'report.approve'
  | 'report.export'
  | 'reassess.manage'
  | 'readiness.view'
  | 'bid.prepare'
  | 'passports.intake'
  | 'share.client'
  | 'talent.manage'
  | 'representation.manage'
  | 'clients.manage'
  | 'partnerships.manage'
  | 'verify.records'
  | 'issue.records'
  | 'manage.representatives'
  | 'academic.review'
  | 'academic.issue'
  | 'opportunities.manage'
  | 'opportunities.publish'
  | 'applications.review'
  | 'services.authorise'
  | 'reports.view';

export interface OrganisationSettings {
  profile: { displayName: string; contactEmail: string; address: string };
  billingContact: { name: string; email: string };
}

/** A role offered in a demo invitation. A label only: it grants no permission. */

/** Synthetic pending invitation. It grants nothing until accepted with its reference. */
export interface OrganisationInvitation {
  id: string;
  orgId: string;
  name: string;
  /** Generated; the invitee quotes it when accepting. */
  reference: string;
  roleTitle: string;
  permissions: InstitutionalPermission[];
  workspaceType: InstitutionWorkspaceType;
  invitedByPersonId: PersonaId;
  invitedAt: string;
  /** Kept only on invitations saved by the earlier form, which asked for it. */
  email?: string;
}

export interface InstitutionMembership {
  id: string;
  personId: Exclude<PersonaId, 'visitor'>;
  orgId: string;
  workspaceType: InstitutionWorkspaceType;
  roleTitleEn: string;
  roleTitleFr: string;
  authorityStatus: RepAuthorityStatus;
  permissions: InstitutionalPermission[];
  scopeNoteEn: string;
  scopeNoteFr: string;
  updatedAt: string;
}

export interface OrgRepresentative {
  personId: Exclude<PersonaId, 'visitor'>;
  personName: string;
  roleTitle: string;
  authorityStatus: RepAuthorityStatus;
  canVerifyRecords: boolean;
  canIssueOffers: boolean;
  canManageRepresentatives: boolean;
  /** Set when a membership suspension, not a separate decision, suspended this entry. */
  suspendedWithMembership?: boolean;
  scopeNote: string;
  updatedAt: string;
}

export interface ClaimHistoryEntry {
  id: string;
  date: string;
  action: 'directory_created' | 'submitted' | 'evidence_added' | 'approved' | 'declined' | 'appealed';
  actorName?: string;
  note: string;
}

/** An administrator's request that a member be recognised as a representative. It grants nothing by itself. */
export interface RepresentativeNomination {
  id: string;
  orgId: string;
  personId: Exclude<PersonaId, 'visitor'>;
  nominatedByPersonId: Exclude<PersonaId, 'visitor'>;
  roleTitle: string;
  canVerifyRecords: boolean;
  canIssueOffers: boolean;
  status: 'pending' | 'approved' | 'declined';
  requestedAt: string;
  decidedAt?: string;
}

export type OrganisationClassification =
  | 'employer'
  | 'academic'
  | 'procurement'
  | 'bidder'
  | 'recruitment';

export interface PartnerRelationship {
  status: 'active';
  /** Scope of operational access governed by this partner relationship. */
  scope: 'partner_workspace';
  establishedAt?: string;
  noteEn?: string;
  noteFr?: string;
}

export interface Organisation {
  /** A consulting firm that uses the bidder workspace. */
  isBidderFirm?: boolean;
  id: string;
  name: string;
  typeEn: string;
  typeFr: string;
  country: Country;
  city: string;
  /**
   * Explicit partner relationship record, separate from canonical organisation
   * identity and classification. Only organisations with an established partner
   * relationship carry this record.
   */
  partnerRelationship?: PartnerRelationship;
  /**
   * Legacy compatibility flag. Do not use as the sole authority for
   * organisation classification or partner relationship status.
   */
  isPartnerWorkspace?: boolean;
  workspaceType?: InstitutionWorkspaceType;
  claimStatus: OrgClaimStatus;
  claimSubmittedBy?: Exclude<PersonaId, 'visitor'>;
  claimEvidenceNote?: string;
  claimDeclineReason?: string;
  appealNote?: string;
  claimHistory?: ClaimHistoryEntry[];
  representatives: OrgRepresentative[];
}

export interface OrgIssuedRecordOffer {
  id: string;
  orgId: string;
  orgName: string;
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
  status: 'pending_acceptance' | 'accepted' | 'declined';
  createdAt: string;
}

export interface Relationship {
  id: string;
  fromPersonId: Exclude<PersonaId, 'visitor'>;
  toPersonId: Exclude<PersonaId, 'visitor'>;
  type: RelationshipType;
  sharedContext: string;
  status: RelationshipStatus;
  createdAt: string;
  respondedAt?: string;
}

export interface SkillEndorsement {
  id: string;
  recipientPersonId: Exclude<PersonaId, 'visitor'>;
  endorserPersonId: Exclude<PersonaId, 'visitor'>;
  endorserName: string;
  skill: string;
  observedContext: string;
  visibility: VisibilityLevel;
  issuedAt: string;
}

export interface Recommendation {
  id: string;
  recipientPersonId: Exclude<PersonaId, 'visitor'>;
  authorPersonId: Exclude<PersonaId, 'visitor'>;
  authorName: string;
  authorRole: string;
  context: string;
  body: string;
  visibility: VisibilityLevel;
  issuedAt: string;
}

export interface CollaborationEnquiry {
  id: string;
  fromPersonId: Exclude<PersonaId, 'visitor'>;
  fromName: string;
  partnerOrgId?: string;
  partnerOrgName?: string;
  toPersonId: Exclude<PersonaId, 'visitor'>;
  toName: string;
  purpose: string;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
  respondedAt?: string;
}

export interface ShareGrant {
  id: string;
  ownerId: Exclude<PersonaId, 'visitor'>;
  label: string;
  token: string;
  recordIds: string[];
  /** Qualifications the holder ticked for this link. */
  credentialIds?: string[];
  includeRecommendations: boolean;
  /** The holder chose to include contribution roles on records that are not public. */
  includesContribution?: boolean;
  expiresAt?: string;
  revoked: boolean;
  revokedAt?: string;
  createdAt: string;
}

export interface PartnerDraftItem {
  id: string;
  batchId: string;
  partnerOrgId: string;
  intendedPersonId: Exclude<PersonaId, 'visitor'>;
  intendedName: string;
  intendedEmail: string;
  sourceLabel: string;
  country: Country;
  sector: string;
  headline: string;
  extractedRecords: {
    tempId: string;
    engagementType: EngagementType;
    organisationName: string;
    roleTitle: string;
    startDate: string;
    endDate?: string;
    isOngoing: boolean;
    location: string;
    description: string;
    skills: string[];
    uncertainFields: string[];
  }[];
  duplicateCandidateId?: string;
  duplicateStatus: 'none' | 'unresolved_duplicate' | 'resolved_merged' | 'resolved_separate';
  invitationToken?: string;
  invitationStatus: 'not_sent' | 'sent' | 'claimed' | 'declined' | 'expired';
  invitationExpiresAt?: string;
  retentionExpiresAt: string;
  deletedAt?: string;
}

export interface PartnerBatch {
  id: string;
  partnerOrgId: string;
  title: string;
  createdByPersonId: Exclude<PersonaId, 'visitor'>;
  consentConfirmed: boolean;
  consentBasisNote: string;
  consentConfirmedAt?: string;
  createdAt: string;
}

export interface PartnerShortlistItem {
  id: string;
  partnerOrgId: string;
  assignmentLabel: string;
  passportId: string;
  ownerId: Exclude<PersonaId, 'visitor'>;
  addedByPersonId: Exclude<PersonaId, 'visitor'>;
  note?: string;
  addedAt: string;
}

export interface DemoRegistrant {
  fullName: string;
  email: string;
  registeredAt: string;
  /** SIMULATED credential check only: salted non-cryptographic digest. The password itself is never stored. */
  passwordSalt?: string;
  passwordDigest?: string;
  /** True once the person has chosen "Create your Work Passport". Accounts exist without one. */
  passportStarted?: boolean;
}


/* ------------------------------------------------------------------ Passport creation draft */

export type QualificationKind = 'degree' | 'diploma' | 'professional' | 'certificate' | 'short_course' | 'other';
export type QualificationStatus = 'completed' | 'in_progress' | 'incomplete';
export type LanguageProficiency = 'basic' | 'conversational' | 'professional' | 'fluent' | 'native';
export type EvidenceKind = 'certificate' | 'reference_letter' | 'completion_document' | 'portfolio_link';
export type CreationStep = 'profile' | 'experience' | 'education' | 'review';
/** Passport fields whose visibility the owner controls one by one. Account email is never eligible. */
export type PassportField = 'headline' | 'location' | 'summary' | 'photo' | 'telephone' | 'dob' | 'skills';
export type ItemKind = 'work_record' | 'qualification' | 'language';

export interface DraftProfile {
  headline: string;
  country: Country | '';
  city: string;
  /** Short professional summary. Appears on the passport only if the owner chooses so at activation. */
  summary: string;
  preferredLanguage: Language;
  /** Private unless the owner chooses otherwise. */
  telephone: string;
  /** YYYY-MM-DD; empty parts while the picker is incomplete. Private unless the owner chooses otherwise. */
  dateOfBirth: string;
  /** When the date of birth is public: show the full date or only the age. */
  dobDisplay: 'full' | 'age';
  /** Id of a fictional picture fixture, or ''. No file is ever uploaded or read. */
  photoId: string;
}

export interface DraftQualification {
  id: string;
  kind: QualificationKind;
  institutionId?: string;
  institutionName: string;
  title: string;
  field: string;
  startDate: string; // YYYY-MM, or YYYY when the month is unknown; optional
  endDate: string; // same format; required when completed
  startMonthUnknown: boolean;
  endMonthUnknown: boolean;
  /** Date of award (YYYY-MM-DD), where known. Never replaces the period of study. */
  awardDate?: string;
  skills: string[];
  status: QualificationStatus;
  /** Always self-declared until appropriately confirmed. */
  visibility: VisibilityLevel;
}

export interface DraftLanguage {
  id: string;
  name: string;
  proficiency: LanguageProficiency;
  visibility: VisibilityLevel;
}

export interface DraftEvidence {
  id: string;
  kind: EvidenceKind;
  name: string;
  /** Simulated file label. No file is ever uploaded or read. */
  fileLabel?: string;
  url?: string;
  linkedType: 'work_record' | 'qualification';
  linkedId: string;
  /** Evidence is private by default and never makes a record confirmed. */
  visibility: 'private';
  simulated: true;
  addedAt: string;
}

export interface CertificateReview {
  id: string;
  evidenceId: string;
  qualificationId: string;
  /** The one organisation this evidence item was explicitly shared with. */
  orgId: string;
  requestedAt: string;
  status: 'pending' | 'completed' | 'withdrawn';
  reviewerId?: Exclude<PersonaId, 'visitor'>;
  reviewerName?: string;
  reviewedAt?: string;
  /** Looking at a document is not the same as confirming it with the issuer. */
  method?: 'document_review' | 'issuer_confirmation';
  scope?: string;
  outcome?: 'confirmed' | 'not_confirmed';
}

export interface PassportDraft {
  ownerId: Exclude<PersonaId, 'visitor'>;
  profile: DraftProfile;
  skills: string[];
  qualifications: DraftQualification[];
  languages: DraftLanguage[];
  evidence: DraftEvidence[];
  certificateReviews: CertificateReview[];
  /** Visibility per field. Has effect only while the passport is active and public. */
  fields: Record<PassportField, VisibilityLevel>;
  /** Before publication: the passport-level choice applied on publish. */
  publishMode: VisibilityLevel;
  /** Before publication: records, qualifications and languages the owner turned off. */
  hiddenItems: string[];
  currentStep: CreationStep;
  visited: CreationStep[];
  skipped: CreationStep[];
  savedAt: string;
  /** Set once the passport was activated through the creation journey. */
  activatedAs?: 'private' | 'public';
}

export interface DemoState {
  /** Recently opened passports, kept only while personalisation is on. */
  passportViews?: { viewerId: PersonaId; passportId: string }[];
  accessRequests?: AccessRequest[];
  institutionInvites?: { qualificationId: string; ownerId: Exclude<PersonaId, 'visitor'>; institutionName: string; status: 'recorded_not_sent'; at: string }[];
  /** Published opportunities, applications and recommendation preferences. */
  opportunityHub?: import('./opportunityTypes').OpportunityState;
  /** Recruitment agency records: representation, clients, offers and presentation consent. */
  agency?: import('./agencyTypes').AgencyState;
  orgSettings?: Record<string, OrganisationSettings>;
  /** Demo invitations awaiting a reply that never comes: see OrganisationInvitation. */
  orgInvitations?: OrganisationInvitation[];
  repNominations?: RepresentativeNomination[];
  /** Holders who let a procuring institution evaluate their published records when proposed. */
  evaluationPermissions?: EvaluationPermission[];
  /** Guided passport creation draft for the single registrant slot. */
  passportDraft?: PassportDraft;
  /** Simulated new-account registrant occupying the single demo registrant slot (persona `jeanne`). */
  registrant?: DemoRegistrant;
  operatorOps?: import('./operator').OperatorOperations;
  /** Trust & Safety prototype outcomes (COU-OP-TRUST-001). Synthetic demonstration state only. */
  trustDemo?: import('./operatorTrust').TrustDemoState;
  /** Operations prototype outcomes and service notices (COU-OP-OPS-001). Synthetic demonstration state only. */
  opsDemo?: import('./operatorOps').OpsDemoState;
  /** Commercial prototype simulated records and audit events (COU-OP-COM-001-P1). Synthetic only. */
  commercialDemo?: import('./operatorCommercial').CommercialDemoState;
  /** Bidding firms' private assignment, candidate and report records. */
  bidder?: import('./bidderTypes').BidderState;
  evaluation?: import('./evaluationTypes').EvaluationState;
  institutional?: import('./institutionalTypes').InstitutionalState;
  academic?: import('./academicTypes').AcademicState;
  schemaVersion?: string;
  activePersona: PersonaId;
  language: Language;
  fontPreset: FontPreset;
  offlineCachingEnabled: boolean;
  currentReferenceDate: string; // YYYY-MM-DD deterministic clock for demo
  people: Record<Exclude<PersonaId, 'visitor'>, Person>;
  passports: Passport[];
  workRecords: WorkRecord[];
  attestations: Attestation[];
  invitations: VerificationInvitation[];
  credentials: Credential[];
  organisations: Organisation[];
  orgIssuedOffers: OrgIssuedRecordOffer[];
  relationships: Relationship[];
  endorsements: SkillEndorsement[];
  recommendations: Recommendation[];
  enquiries: CollaborationEnquiry[];
  shareGrants: ShareGrant[];
  partnerBatches: PartnerBatch[];
  partnerDrafts: PartnerDraftItem[];
  partnerShortlists: PartnerShortlistItem[];
}

export type EffectiveEvidenceCategory =
  | 'organisation_confirmed'
  | 'supervisor_confirmed'
  | 'peer_confirmed'
  | 'document_supported'
  | 'self_declared';

export type AttestationLifecycleState =
  | 'current'
  | 'historical_version'
  | 'expired'
  | 'revoked'
  | 'authority_invalidated'
  | 'declined'
  | 'clarification_requested';

export interface ResolvedAttestation {
  attestation: Attestation;
  lifecycleState: AttestationLifecycleState;
  isCurrentlyValid: boolean;
  statusReasonKey: string;
}

export interface EffectiveRecordEvidence {
  primaryCategory: EffectiveEvidenceCategory;
  needsRenewedConfirmation: boolean;
  resolvedAttestations: ResolvedAttestation[];
  activeConfirmedCount: number;
  historicalCount: number;
  invalidatedOrExpiredCount: number;
}

/** Separate from public visibility: a published passport alone is not permission to evaluate. */
export interface EvaluationPermission {
  personId: Exclude<PersonaId, 'visitor'>;
  status: 'active' | 'withdrawn';
  updatedAt: string;
}
