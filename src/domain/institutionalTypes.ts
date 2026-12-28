import type { InstitutionMembership, InstitutionalPermission, InstitutionWorkspaceType, PersonaId } from './types';
import type { AssignmentShortlistEntry, EvidenceAssessmentStatus, EvidenceConfidence, EvidenceReference, RubricCriterion, RubricVersion } from './evaluationTypes';

export interface InstitutionalPartnership {
  id: string;
  leadOrgId: string;
  partnerOrgId: string;
  scopeEn: string;
  scopeFr: string;
  status: 'active' | 'pending' | 'suspended';
  dataAccess: 'public_discovery_only' | 'referral_only';
  createdAt: string;
  createdByPersonId: PersonaId;
  note: string;
  /** Academic register: how the relationship arose, and the partner's name when it is not a listed organisation. */
  kind?: 'agency_introduction' | 'direct' | 'professional_body';
  partnerName?: string;
}

export interface CredentialVerificationRequest {
  id: string;
  credentialId: string;
  ownerPersonId: Exclude<PersonaId, 'visitor'>;
  institutionOrgId: string;
  requestNoteEn: string;
  requestNoteFr: string;
  status: 'pending' | 'verified' | 'rejected' | 'clarification_requested' | 'not_awarding_institution';
  requestedAt: string;
  reviewedByPersonId?: PersonaId;
  reviewedAt?: string;
  reviewNote?: string;
  issuedCredentialId?: string;
}

export interface InstitutionalAuditEntry {
  id: string;
  orgId: string;
  at: string;
  byPersonId: PersonaId;
  action:
    | 'credential_reviewed'
    | 'credential_issued'
    | 'academic_record_corrected'
    | 'academic_record_revoked'
    | 'graduates_imported'
    | 'partnership_created'
    | 'partnership_status_changed'
    | 'shortlist_shared'
    | 'shortlist_share_revoked'
    | 'snapshot_reassessed'
    | 'rubric_approved'
    | 'assignment_created'
    | 'org_profile_saved'
    | 'org_billing_contact_saved'
    | 'org_member_access_changed'
    | 'org_invitation_added'
    | 'org_invitation_cancelled'
    | 'org_invitation_accepted';
  detail: string;
}

export interface InstitutionalState {
  memberships: InstitutionMembership[];
  partnerships: InstitutionalPartnership[];
  credentialRequests: CredentialVerificationRequest[];
  audit: InstitutionalAuditEntry[];
}

export interface InstitutionWorkspaceContext {
  membershipId: string;
  personId: Exclude<PersonaId, 'visitor'>;
  orgId: string;
  orgName: string;
  workspaceType: InstitutionWorkspaceType;
  roleTitleEn: string;
  roleTitleFr: string;
  permissions: InstitutionalPermission[];
  scopeNoteEn: string;
  scopeNoteFr: string;
}

export interface InstitutionalCandidateSummary {
  personId: Exclude<PersonaId, 'visitor'>;
  passportId: string;
  fullName: string;
  headlineEn: string;
  headlineFr: string;
  country: string;
  city: string;
  sectorEn: string;
  sectorFr: string;
  availability: string;
  headlineSkills: string[];
  qualificationTitles: string[];
  registrationTitles: string[];
  relevantMonths: number;
  relevantMonthsIncomplete: boolean;
  /** Upper bound used only to decide whether incomplete dates could change a threshold result. */
  relevantMonthsMaximum: number;
  /** Set by a minimum-experience search: kept although the documented months fall short. */
  experienceUncertain?: boolean;
  evidenceConfidence: EvidenceConfidence | 'none';
  verificationStatus: 'confirmed' | 'document_supplied' | 'pending_verification' | 'self_declared' | 'none';
  mandatoryMet: number;
  mandatoryTotal: number;
  score: number | null;
  scoreAvailable: boolean;
  missingEvidenceCount: number;
  isCurrentlyDiscoverable: boolean;
  matchReasons: string[];
}

export interface InstitutionalDiscoveryFilters {
  query?: string;
  roleId?: string;
  country?: string | 'all';
  qualification?: string | 'all';
  registration?: string | 'all';
  minRelevantMonths?: number;
  /** Exclude people whose documented months fall short even if year-only dates could make up the difference. */
  documentedExperienceOnly?: boolean;
  mandatoryMetMin?: number;
  evidenceConfidence?: EvidenceConfidence | 'all';
  verificationStatus?: 'confirmed' | 'document_supplied' | 'pending_verification' | 'self_declared' | 'none' | 'all';
  availability?: string | 'all';
  /** Private assignment score filters apply only to the private shortlist when an approved rubric and sufficient evidence exist. */
  minScore?: number;
  maxScore?: number;
}

export interface InstitutionalMatrixRow {
  key: string;
  roleId: string;
  roleTitleEn: string;
  roleTitleFr: string;
  roleWeightPoints: number;
  subjectKind: 'candidate' | 'firm' | 'nominee' | 'vacant';
  subjectId: string;
  subjectName: string;
  personId?: Exclude<PersonaId, 'visitor'>;
  submissionId?: string;
  shortlistEntryId?: string;
  benchCount: number;
  mandatoryCompliantCount: number;
  mandatoryTotal: number;
  mandatoryStatus: 'eligible' | 'mandatory_not_met' | 'missing_evidence' | 'pending_verification' | 'not_assessed';
  mandatoryGapCount: number;
  pendingVerificationCount: number;
  evidenceStatus: EvidenceConfidence | 'none';
  score: number | null;
  weightedContribution: number | null;
  incomplete: boolean;
  outstandingActions: string[];
  vacant: boolean;
  hasGaps: boolean;
  hasPendingVerification: boolean;
  fullyCompliant: boolean;
  qualifiesForScoreFilter: boolean;
}

export interface InstitutionalMatrixSummary {
  weightedPointsAchieved: number;
  totalPossibleWeight: number;
  fullyCompliantCount: number;
  roleCount: number;
  openMandatoryGaps: number;
  pendingVerifications: number;
  vacantPositions: number;
  vacantWeight: number;
  incompleteCount: number;
  scoredRowCount: number;
  completeScoreRowCount: number;
}

export type InstitutionalMatrixFilter = 'all' | 'vacant' | 'has_gaps' | 'pending_verification' | 'fully_compliant';

export interface SubmissionMatrixSummary {
  submissionId: string;
  bidderOrgId: string;
  bidderName: string;
  versionNumber: number;
  weightedPointsAchieved: number;
  totalPossibleWeight: number;
  completeRoleCount: number;
  totalRoleCount: number;
  vacantPositions: number;
  openMandatoryGaps: number;
  pendingVerifications: number;
  fullyCompliantCount: number;
}

export interface InstitutionalMatrixResult {
  authorized: true;
  assignmentId: string;
  assignmentReference: string;
  workspaceType: InstitutionWorkspaceType;
  rubricVersionId?: string;
  rubricVersionNumber?: number;
  rubricStatus?: RubricVersion['status'];
  rows: InstitutionalMatrixRow[];
  summary: InstitutionalMatrixSummary;
  submissionSummaries?: SubmissionMatrixSummary[];
}

export interface InstitutionalEvidenceCriterion {
  criterion: RubricCriterion;
  sourceCitation: {
    section?: string;
    page?: string;
    quote?: string;
    documentName?: string;
  };
  suggestedStatus: EvidenceAssessmentStatus;
  suggestedConfidence: EvidenceConfidence | 'none';
  rationaleEn: string;
  rationaleFr: string;
  gapsEn: string[];
  gapsFr: string[];
  evidenceRefs: EvidenceReference[];
  qualifyingMonths?: number;
  qualifyingMonthsIncomplete?: boolean;
  assumptionsEn: string[];
  assumptionsFr: string[];
  decisions: AssignmentShortlistEntry['evidenceDecisions'];
  assessment?: {
    id: string;
    status: EvidenceAssessmentStatus;
    score: number | null;
    rationale: string;
    reviewerName: string;
    reviewerRole: string;
    updatedAt: string;
  };
}

export interface InstitutionalEvidenceReview {
  authorized: true;
  assignmentId: string;
  assignmentReference: string;
  workspaceType: InstitutionWorkspaceType;
  subjectKey: string;
  subjectId: string;
  subjectName: string;
  roleId: string;
  roleTitleEn: string;
  roleTitleFr: string;
  subjectKind: 'candidate' | 'firm' | 'nominee';
  shortlistEntryId?: string;
  submissionId?: string;
  submissionRef?: string;
  snapshotCapturedAt?: string;
  evidenceBasisNoteEn: string;
  evidenceBasisNoteFr: string;
  evidenceChangeCount: number;
  /** Items saved under an earlier evidence rule and not yet reassessed. Not changes made by the holder. */
  earlierRuleCount: number;
  /** Older items whose review status at the time cannot be established. */
  unknownHistoryCount: number;
  snapshotHistoryCount: number;
  criteria: InstitutionalEvidenceCriterion[];
  canIncludeExcludeEvidence: boolean;
  canRecordAssessment: boolean;
  canRequestEvidence: boolean;
  personId?: Exclude<PersonaId, 'visitor'>;
}

export interface InstitutionalReadinessRole {
  roleId: string;
  roleTitleEn: string;
  roleTitleFr: string;
  weightPoints: number;
  currentEntryId?: string;
  currentCandidateName?: string;
  currentEstimatedScore: number | null;
  currentWeightedContribution: number | null;
  mandatoryGaps: string[];
  evidenceGaps: string[];
  pendingVerifications: number;
  alternatives: {
    entryId: string;
    candidateName: string;
    estimatedScore: number | null;
    estimatedWeightedContribution: number | null;
    potentialGain: number | null;
    noteEn: string;
    noteFr: string;
  }[];
  vacant: boolean;
}

export interface InstitutionalReadinessProjection {
  authorized: true;
  assignmentId: string;
  assignmentReference: string;
  workspaceType: InstitutionWorkspaceType;
  rubricVersionNumber?: number;
  totalPossibleWeight: number;
  knownWeightedPoints: number;
  targetScorePerPosition: number;
  recoverableAtTarget: number;
  potentialFromAlternatives: number;
  vacantPositions: number;
  vacantWeight: number;
  mandatoryGapCount: number;
  pendingVerificationCount: number;
  roles: InstitutionalReadinessRole[];
  disclaimerEn: string;
  disclaimerFr: string;
}

export interface SharedShortlistPreview {
  id: string;
  versionNumber: number;
  rubricVersionNumber?: number;
  assignmentReference: string;
  sharedAt: string;
  sharedWithOrgName: string;
  scope: 'shortlist_summary';
  note: string;
  includesPrivateNotes: false;
  includesPrivateEstimates: false;
  revoked: boolean;
  revokedAt?: string;
  rows: {
    roleTitleEn: string;
    roleTitleFr: string;
    candidateName: string;
    status: 'selected' | 'shortlisted';
    publicHeadlineEn: string;
    publicHeadlineFr: string;
    mandatoryGaps: string[];
    evidenceGaps: string[];
    pendingVerifications: number;
  }[];
}

export interface InstitutionAnalyticsProjection {
  authorized: true;
  orgId: string;
  orgName: string;
  workspaceType: InstitutionWorkspaceType;
  assignmentsCount: number;
  byStatus: Record<string, number>;
  evaluationProgressPercent: number;
  openMandatoryGaps: number;
  pendingVerifications: number;
  vacantPositions: number;
  weightedPointsAchieved: number;
  totalPossibleWeight: number;
  decisionCount: number;
  decisions: {
    assignmentReference: string;
    decision: string;
    decidedByName: string;
    decidedAt: string;
    reason: string;
  }[];
  reports: {
    id: string;
    assignmentReference: string;
    versionNumber: number;
    status: string;
    approvedAt?: string;
    draft: boolean;
    approved: boolean;
    superseded: boolean;
  }[];
  audit: {
    at: string;
    assignmentReference: string;
    event: string;
    actorName: string;
    reason?: string;
  }[];
  denominatorsNoteEn: string;
  denominatorsNoteFr: string;
}

export interface ExperienceExclusion {
  personId: Exclude<PersonaId, 'visitor'>;
  fullName: string;
  documentedMonths: number;
  maximumMonths: number;
}
