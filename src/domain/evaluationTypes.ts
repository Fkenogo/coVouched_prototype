import type { ContributionRole, EngagementType, ScopeField } from './types';
import type { InstitutionWorkspaceType, PersonaId, WorkRecord } from './types';

export type ProcurementType =
  | 'technical_consultancy'
  | 'institutional_services'
  | 'recruitment_role'
  | 'staged_utility_review';

export type EvaluationMethod =
  | 'technical_only'
  | 'mandatory_then_weighted'
  | 'quality_cost'
  | 'staged_technical_financial';

export type AssignmentStatus =
  | 'draft'
  | 'approved'
  | 'receiving_submissions'
  | 'evaluation'
  | 'approval'
  | 'completed';

export type RubricStatus = 'draft' | 'approved' | 'superseded';

export type CriterionCategory =
  | 'qualification'
  | 'registration'
  | 'general_experience'
  | 'specific_experience'
  | 'sector_project'
  | 'firm_experience'
  | 'methodology'
  | 'work_plan'
  | 'deliverables';

export type CriterionScoringRule =
  | 'pass_fail'
  | 'threshold_months'
  | 'points_scale'
  | 'weighted_score';

export type EvidenceAssessmentStatus =
  | 'met'
  | 'partly_met'
  | 'not_met'
  | 'not_evidenced'
  | 'pending_verification'
  | 'not_applicable';

export type EvidenceConfidence =
  | 'self_declared'
  | 'document_supplied'
  | 'independently_confirmed'
  | 'unverified_registration';

export type ReviewerRole = 'evaluator' | 'chair' | 'approver';
export type PanelMemberStatus = 'assigned' | 'recused' | 'replaced';

export type SubmissionStatus =
  | 'submitted'
  | 'late_rejected'
  | 'eligible'
  | 'ineligible'
  | 'withdrawn';

export type BidPrepStatus = 'preparing' | 'ready' | 'submitted';
export type ReportStatus = 'draft' | 'approved' | 'superseded';

export type EvidenceRefType =
  | 'work_passport_record'
  | 'credential'
  | 'submission_document'
  | 'alternative_evidence';

/** Where a team requirement came from in the source text. */
export interface TeamSource {
  docName: string;
  section?: string;
  line?: number;
  quote: string;
}

export type TeamCriterionKind = 'qualification' | 'registration' | 'experience';

export interface TeamDraftCriterion {
  id: string;
  kind: TeamCriterionKind;
  text: string;
  /** null until the source or a reviewer says so. Never inferred. */
  mandatory: boolean | null;
  months: number | null;
  /** Terms a passport record or qualification title is matched against. Editable. */
  keywords: string[];
  weightPercent: number | null;
  /** Contribution the requirement asks for. Met only when that contribution is confirmed. */
  contributionRoles?: ContributionRole[];
  /** Engagement types the requirement asks for, e.g. consultancy. */
  engagementTypes?: EngagementType[];
  /** The source allows a reviewer to accept related experience, with a reason. */
  allowRelatedExperience?: boolean;
  source: TeamSource;
}

export interface TeamDraftRole {
  id: string;
  title: string;
  weightPoints: number | null;
  responsibilities: string[];
  source: TeamSource;
  criteria: TeamDraftCriterion[];
}

export interface TeamRequirementDraft {
  docIds: string[];
  roles: TeamDraftRole[];
  /** Scoring rules exactly as supplied. */
  scoringNotes: string[];
}

export interface TeamCriterionResult {
  criterionId: string;
  suggestedStatus: EvidenceAssessmentStatus;
  confidence: EvidenceConfidence | 'none';
  rationaleEn: string;
  rationaleFr: string;
  gapsEn: string[];
  gapsFr: string[];
  evidenceRefs: EvidenceReference[];
  qualifyingMonths?: number;
}

/** One run of the evaluation for one proposed member. Earlier versions are kept. */
export interface TeamEvaluation {
  memberKey: string;
  version: number;
  rubricVersionId: string;
  rubricVersionNumber: number;
  evaluatedAt: string;
  evaluatedByPersonId: PersonaId;
  reason?: string;
  snapshot: EvidenceSnapshot;
  results: TeamCriterionResult[];
  /** Certificate standing when this run was made. */
  standingSeen?: Record<string, string>;
  /** Stored certificate fields behind each record when this run was made, by record id. Runs saved before 2026-12-24 have none. */
  evidenceSeen?: Record<string, { stored: string }>;
  /** Set on runs made since attached files stopped affecting evidence. */
  evidenceRules?: 2;
  /** Changes since a submitted bid that this run was made in knowledge of. */
  acknowledged?: string[];
}

/** A named proposed person with no Work Passport. Listed, never evaluated. */
export interface AwaitingPassportMember {
  id: string;
  roleId: string;
  name: string;
  addedAt: string;
}

export interface TeamAuditEntry {
  dependsOn?: EvidenceDependency[];
  at: string;
  byPersonId: PersonaId;
  action: string;
  detail: string;
  /** The reviewer acknowledged, before saving, that evidence had been withdrawn or superseded. */
  /** `state` identifies the evidence state the acknowledgement covered. Entries saved before 2026-12-24 have none. */
  evidenceAcknowledged?: { withdrawn: number; superseded: number; state?: string };
}

export interface RubricRole {
  id: string;
  titleEn: string;
  titleFr: string;
  keyExpertRef: string;
  kind: 'expert' | 'firm';
  weightPoints: number;
  maxScore: number;
  vacantTreatment: 'zero_contribution' | 'not_scored_requires_decision';
  responsibilities?: string[];
}

export interface SourceReference {
  page?: string;
  section?: string;
  quote?: string;
  docId?: string;
}

export type SourceDocumentCategory =
  | 'tor'
  | 'procurement_instructions'
  | 'evaluation_schedule'
  | 'amendment'
  | 'other';

export type SourceDocumentFormat = 'pdf' | 'docx' | 'txt' | 'csv' | 'unsupported';

export type DocumentExtractionStatus =
  | 'extracted'
  | 'partial'
  | 'scanned_or_unreadable'
  | 'empty'
  | 'unsupported'
  | 'failed'
  | 'manual';

export interface ExtractedDocumentSection {
  pageNumber?: number;
  section?: string;
  text: string;
}

export interface AssignmentSourceDocument {
  id: string;
  assignmentId: string;
  name: string;
  category: SourceDocumentCategory;
  format: SourceDocumentFormat;
  version: number;
  sizeBytes: number;
  uploadedAt: string;
  uploadedByPersonId: PersonaId;
  extractionStatus: DocumentExtractionStatus;
  extractionNoteEn: string;
  extractionNoteFr: string;
  extractedText: string;
  sections: ExtractedDocumentSection[];
  truncated?: boolean;
  isSample?: boolean;
  isPublishedChange?: boolean;
}

export type ProposedRequirementStatus = 'pending' | 'accepted' | 'rejected' | 'edited';

export type AmbiguityFlag =
  | 'missing_role_weight'
  | 'conflicting_role_weight'
  | 'missing_criterion_weight'
  | 'missing_max_points'
  | 'missing_threshold'
  | 'ambiguous_mandatory'
  | 'missing_evidence_rule'
  | 'invalid_numeric_value';

export type NumericRequirementField =
  | 'roleWeightPoints'
  | 'weightPercent'
  | 'maxPoints'
  | 'minimumThresholdMonths';

export interface ProposedRequirementItem {
  id: string;
  roleKey: string;
  roleTitleEn: string;
  roleTitleFr: string;
  roleKind: 'expert' | 'firm';
  roleWeightPoints: number | null;
  category: CriterionCategory;
  mandatory: boolean | null;
  titleEn: string;
  titleFr: string;
  descriptionEn: string;
  descriptionFr: string;
  minimumThresholdMonths?: number;
  thresholdTextEn?: string;
  thresholdTextFr?: string;
  maxPoints: number | null;
  weightPercent: number | null;
  scoringRule: CriterionScoringRule;
  acceptableEvidenceEn: string;
  acceptableEvidenceFr: string;
  sourceDocId: string;
  sourceDocName: string;
  sourceSection?: string;
  sourcePage?: string;
  sourceQuote?: string;
  ambiguityFlags: AmbiguityFlag[];
  invalidNumericFields?: NumericRequirementField[];
  reviewStatus: ProposedRequirementStatus;
}

export interface GeneratedInstrumentDraft {
  id: string;
  assignmentId: string;
  sourceDocIds: string[];
  createdAt: string;
  createdByPersonId: PersonaId;
  hasTechnicalFinancialStages: boolean | null;
  detectedStagesNoteEn?: string;
  detectedStagesNoteFr?: string;
  items: ProposedRequirementItem[];
  appliedToRubricVersionId?: string;
}

export interface RubricCriterion {
  id: string;
  roleId: string;
  category: CriterionCategory;
  titleEn: string;
  titleFr: string;
  descriptionEn: string;
  descriptionFr: string;
  mandatory: boolean;
  allowNotApplicable?: boolean;
  minimumThresholdMonths?: number;
  thresholdTextEn?: string;
  thresholdTextFr?: string;
  maxPoints: number;
  weightPercent: number;
  capPoints?: number;
  scoringRule: CriterionScoringRule;
  acceptableEvidenceEn: string;
  acceptableEvidenceFr: string;
  sourceRef: SourceReference;
  relevanceKeywords?: string[];
  /** How many relevanceKeywords a record or title must contain. Default 1. */
  keywordMinimum?: number;
  /** 1 bachelor, 2 master, 3 doctorate. A lower degree does not satisfy it. */
  minimumDegreeLevel?: number;
  /** Contribution the requirement asks for. Met only when that contribution is confirmed. */
  contributionRoles?: ContributionRole[];
  /** Engagement types the requirement asks for, e.g. consultancy. */
  engagementTypes?: EngagementType[];
  /** The source allows a reviewer to accept related experience, with a reason. */
  allowRelatedExperience?: boolean;
  /** The text names no specific subject, so matching alone never returns "met". */
  requiresReview?: boolean;
  extractedSuggestion?: boolean;
}

export interface RubricAmendment {
  id: string;
  versionFrom: number;
  versionTo: number;
  reason: string;
  authority: string;
  affectedSubmissionIds: string[];
  requiresReassessment: boolean;
  createdAt: string;
  createdBy: PersonaId;
}

export interface RubricVersion {
  id: string;
  assignmentId: string;
  version: number;
  status: RubricStatus;
  createdAt: string;
  createdBy: PersonaId;
  approvedAt?: string;
  approvedBy?: PersonaId;
  lockedAt?: string;
  supersededAt?: string;
  roundingDecimals: number;
  /** compliance_only: the source gave no weights, so no numeric score exists. */
  scoringMode?: 'weighted' | 'compliance_only';
  roles: RubricRole[];
  criteria: RubricCriterion[];
  amendments: RubricAmendment[];
}

export interface ConflictDeclaration {
  hasConflict: boolean;
  note: string;
  declaredAt: string;
}

export interface PanelMember {
  id: string;
  assignmentId: string;
  personId: PersonaId;
  panelRole: ReviewerRole;
  status: PanelMemberStatus;
  assignedAt: string;
  conflictDeclaration?: ConflictDeclaration;
  recusedAt?: string;
  recusalReason?: string;
  replacedByPersonId?: PersonaId;
}

export interface Clarification {
  id: string;
  assignmentId: string;
  submissionId: string;
  nominationId?: string;
  scope: 'criteria' | 'nominee' | 'evidence' | 'document' | 'financial';
  question: string;
  requestedByPersonId: PersonaId;
  requestedAt: string;
  allowed: boolean;
  ruleReasonEn: string;
  ruleReasonFr: string;
  status: 'requested' | 'responded' | 'closed' | 'rejected';
  responseText?: string;
  respondedByPersonId?: PersonaId;
  respondedAt?: string;
  preservesOriginal: boolean;
  /** An external bidder's answer, entered by an officer rather than sent by the bidder. */
  recordedByOfficer?: boolean;
}

export interface FinancialGate {
  restricted: boolean;
  openingStage: 'not_applicable' | 'restricted' | 'conditions_met' | 'opened';
  conditionsEn: string;
  conditionsFr: string;
  openedAt?: string;
  openedByPersonId?: PersonaId;
}

export interface AssignmentRules {
  lateSubmissionsAllowed: boolean;
  /** Formal procedure: nobody is assessed until submissions have closed. */
  assessAfterClose?: boolean;
  clarificationsAllowed: boolean;
  nomineeReplacementBeforeDeadlineOnly: boolean;
  postDeadlineDocumentReplacement: boolean;
}

export interface EvidenceDocument {
  id: string;
  title: string;
  docType:
    | 'cv'
    | 'certificate'
    | 'registration'
    | 'methodology'
    | 'work_plan'
    | 'deliverables'
    | 'firm_profile'
    | 'financial'
    | 'reference'
    | 'other';
  fileName: string;
  issuedAt?: string;
  verificationStatus: EvidenceConfidence;
  noteEn?: string;
  noteFr?: string;
}

export interface EvidenceSnapshotField {
  engagementType?: EngagementType;
  contributionRoles?: ContributionRole[];
  contributionDescription?: string;
  /** Fields and roles confirmed by someone when the snapshot was taken. */
  confirmedFields?: ScopeField[];
  confirmedRoles?: ContributionRole[];
  /** Confirmed by an organisation, supervisor or client; only these count towards requirements. */
  datesVouched?: boolean;
  vouchedRoles?: ContributionRole[];
    /** Independent confirmations behind this item when it was captured. Absent on earlier snapshots. */
    backingIds?: string[];
  sources?: import('./contribution').EvidenceSourceKey[];
  skills?: string[];
  inProgress?: boolean;
  academic?: boolean;
  /** Set on credential items captured since attached files stopped setting a standing. */
  standingRule?: 2;
  roleTitle?: string;
  organisationName?: string;
  startDate?: string;
  endDate?: string;
  isOngoing?: boolean;
  title?: string;
  issuerName?: string;
  validity?: string;
  issuedDate?: string;
  expiryDate?: string;
  sector?: string;
  description?: string;
}

export interface EvidenceSnapshotItem {
  key: string;
  evidenceType: EvidenceRefType;
  refId: string;
  ownerPersonId?: Exclude<PersonaId, 'visitor'>;
  versionId?: string;
  label: string;
  capturedAt: string;
  verificationSource: EvidenceConfidence;
  scope: string;
  fields: EvidenceSnapshotField;
}

export interface EvidenceSnapshot {
  capturedAt: string;
  rubricVersionId: string;
  items: EvidenceSnapshotItem[];
  closedAt?: string;
}

export interface Nominee {
  id: string;
  roleId: string;
  displayName: string;
  personId?: Exclude<PersonaId, 'visitor'>;
  hasWorkPassport: boolean;
  status: 'nominated' | 'replaced' | 'withdrawn';
  replacedByNomineeId?: string;
  alternativeEvidence?: string;
  evidenceScopeNote?: string;
  submittedDocs: EvidenceDocument[];
}

export interface BidSubmission {
  id: string;
  assignmentId: string;
  bidderOrgId: string;
  bidderNameEn: string;
  bidderNameFr: string;
  submissionRef: string;
  versionNumber: number;
  previousSubmissionId?: string;
  status: SubmissionStatus;
  receivedAt: string;
  deadlineStatus: 'on_time' | 'late';
  submittedByPersonId: PersonaId;
  nominees: Nominee[];
  firmEvidence: EvidenceDocument[];
  proposal: {
    methodologySummary: string;
    workPlanSummary: string;
    deliverablesSummary: string;
    documents: EvidenceDocument[];
  };
  completenessChecks: {
    id: string;
    labelEn: string;
    labelFr: string;
    complete: boolean;
    mandatory: boolean;
    noteEn?: string;
    noteFr?: string;
  }[];
  eligibilityStatus: 'pending' | 'eligible' | 'ineligible' | 'missing_evidence';
  eligibilityReasonsEn: string[];
  eligibilityReasonsFr: string[];
  financial: {
    sealed: boolean;
    summary?: string;
    amountLabel?: string;
  };
  snapshot: EvidenceSnapshot;
  sourceExerciseId?: string;
  isAuthorisedSnapshot: boolean;
  /** `external` was received outside coVouched and entered by the institution. Absent means submitted here. */
  channel?: 'external';
  /** When an officer entered an external submission; `receivedAt` is when the institution received it. */
  recordedAt?: string;
  clarificationIds: string[];
}

export interface EvidenceReference {
  id: string;
  type: EvidenceRefType;
  refId: string;
  label: string;
  versionId?: string;
  ownerPersonId?: Exclude<PersonaId, 'visitor'>;
  dates?: string;
  verificationSource: EvidenceConfidence;
  scope: string;
  snapshotSummary: string;
}

/** One piece of evidence a reviewer had in front of them when writing a note or decision. */
export interface EvidenceDependency {
  key: string;
  refId: string;
  evidenceType: EvidenceSnapshotItem['evidenceType'];
  ownerPersonId?: string;
  personId: string;
  roleId: string;
  /** Read from the person’s passport rather than from a submitted bid, so it also needs their permission to evaluate. */
  viaPassport: boolean;
  /** The item carried contribution detail. */
  contribution: boolean;
}

export interface CriterionAssessment {
  dependsOn?: EvidenceDependency[];
  /** Certificate standing this decision was made on, by credential id. */
  standingSeen?: Record<string, string>;
  id: string;
  assignmentId: string;
  submissionId: string;
  rubricVersionId: string;
  subjectId: string;
  criterionId: string;
  reviewerId: PersonaId | 'consensus';
  reviewerName: string;
  reviewerRole: ReviewerRole | 'consensus';
  status: EvidenceAssessmentStatus;
  evidenceRefs: EvidenceReference[];
  rationale: string;
  gapsEn?: string[];
  gapsFr?: string[];
  score: number | null;
  updatedAt: string;
  overrideOfAssessmentId?: string;
  overrideReason?: string;
  authorityNote?: string;
  /** The team evaluation run this decision was made on. */
  evaluationVersion?: number;
  /** The team member entry the decision belongs to. */
  memberKey?: string;
}

export interface EvidenceMatchSuggestion {
  suggestedStatus: EvidenceAssessmentStatus;
  confidence: EvidenceConfidence | 'none';
  evidenceRefs: EvidenceReference[];
  rationaleEn: string;
  rationaleFr: string;
  gapsEn: string[];
  gapsFr: string[];
  qualifyingMonths?: number;
  assumptionsEn?: string[];
  assumptionsFr?: string[];
}

export interface CandidateShare {
  /** The holder agreed to contribution fields on records that are not public. */
  includesContribution?: boolean;
  id: string;
  assignmentId: string;
  personId: Exclude<PersonaId, 'visitor'>;
  recordIds: string[];
  credentialIds: string[];
  status: 'requested' | 'granted' | 'declined' | 'revoked';
  requestedAt: string;
  respondedAt?: string;
  purposeEn: string;
  purposeFr: string;
  /** The proposed position, processed once the holder grants access. */
  roleId?: string;
  requestedByPersonId?: PersonaId;
  /** Sent by private invitation: the holder chooses what to share. */
  holderSelects?: boolean;
  /** Ended because the application behind it was withdrawn, not by a refusal of this access. */
  endedByWithdrawal?: boolean;
  /** Where consent was given to a particular version of a record, a later edit is not read. */
  recordVersions?: Record<string, string>;
}

export interface EvaluationEvidenceRequest {
  id: string;
  assignmentId: string;
  submissionId?: string;
  nominationId?: string;
  targetPersonId: Exclude<PersonaId, 'visitor'>;
  requestedByPersonId: PersonaId;
  requestedByName: string;
  requestedByOrg: string;
  criterionLabel: string;
  question: string;
  createdAt: string;
  status: 'pending' | 'responded' | 'declined';
  responseText?: string;
  respondedAt?: string;
  relatedRecordId?: string;
}

export interface Reassessment {
  id: string;
  assignmentId: string;
  submissionId: string;
  reason: string;
  detectedAt: string;
  requestedByPersonId?: PersonaId;
  status: 'available' | 'opened' | 'resolved' | 'dismissed';
  originalSnapshotPreserved: true;
  changedEvidence: {
    key: string;
    label: string;
    oldSummary: string;
    newSummary: string;
  }[];
  newSubmissionVersionId?: string;
  dismissedReason?: string;
}

export interface ReportMatrixRow {
  dependsOn?: EvidenceDependency[];
  submissionId: string;
  bidderNameEn: string;
  bidderNameFr: string;
  submissionVersion: number;
  roleId: string;
  roleTitleEn: string;
  roleTitleFr: string;
  subjectId: string;
  subjectName: string;
  criterionId: string;
  criterionTitleEn: string;
  criterionTitleFr: string;
  mandatory: boolean;
  assessmentStatus: EvidenceAssessmentStatus | 'not_assessed';
  evidenceStatus: EvidenceConfidence | 'none';
  evidenceRefs: string[];
  rationale: string;
  score: number | null;
  maxPoints: number;
  weightPercent: number;
  weightedContribution: number | null;
  clarificationOutstanding: boolean;
  reviewerName: string;
  reviewerRole: string;
}

export interface ReportComplianceRow {
  dependsOn?: EvidenceDependency[];
  submissionId: string;
  bidderNameEn: string;
  bidderNameFr: string;
  submissionVersion: number;
  nomineeName?: string;
  roleTitleEn?: string;
  criterionTitleEn: string;
  status: EvidenceAssessmentStatus | 'not_assessed';
  mandatory: boolean;
  noteEn: string;
  noteFr: string;
}

export interface ReportPanelDecision {
  dependsOn?: EvidenceDependency[];
  /** Absent on drafts made before versions were recorded. */
  submissionId?: string;
  reviewerName: string;
  reviewerRole: string;
  subjectId: string;
  criterionId: string;
  status: EvidenceAssessmentStatus;
  score: number | null;
  rationale: string;
  updatedAt: string;
  overrideReason?: string;
}

export interface FinalDecision {
  dependsOn?: EvidenceDependency[];
  id: string;
  assignmentId: string;
  decision:
    | 'award_recommendation'
    | 'shortlist_recommendation'
    | 'not_progress'
    | 'request_clarification'
    | 'deferred';
  reason: string;
  decidedByPersonId: PersonaId;
  decidedByName: string;
  decidedAt: string;
  authorityNote: string;
  isHumanAction: true;
}

export interface ReportApproval {
  dependsOn?: EvidenceDependency[];
  role: ReviewerRole;
  personId: PersonaId;
  personName: string;
  approvedAt: string;
  note: string;
}

export interface EvaluationReport {
  noteDependsOn?: EvidenceDependency[];
  id: string;
  assignmentId: string;
  rubricVersionId: string;
  rubricVersionNumber: number;
  versionNumber: number;
  status: ReportStatus;
  note: string;
  createdAt: string;
  createdByPersonId: PersonaId;
  approvedAt?: string;
  approvedByPersonId?: PersonaId;
  supersededAt?: string;
  supersededById?: string;
  rows: ReportMatrixRow[];
  compliance: ReportComplianceRow[];
  submissionVersions: {
    submissionId: string;
    bidderNameEn: string;
    bidderNameFr: string;
    versionNumber: number;
    receivedAt: string;
  }[];
  clarifications: {
    id: string;
    question: string;
    response: string;
    status: string;
  }[];
  panelDecisions: ReportPanelDecision[];
  finalDecision?: FinalDecision;
  approvals: ReportApproval[];
  /** The bids and shortlist snapshots the draft was built from. Approval needs them unchanged. */
  basis?: string;
}

export interface BidExerciseNominee {
  id: string;
  roleId: string;
  displayName: string;
  personId?: Exclude<PersonaId, 'visitor'>;
  hasWorkPassport: boolean;
  status: 'candidate' | 'selected' | 'alternative' | 'replaced';
  alternativeEvidenceNote?: string;
  internalNote?: string;
  submittedDocs: EvidenceDocument[];
}

export interface NomineeClarification {
  id: string;
  exerciseId: string;
  nomineeId: string;
  question: string;
  sentAt: string;
  status: 'draft' | 'sent' | 'answered';
  answer?: string;
  answeredAt?: string;
}

export interface BidExercise {
  id: string;
  assignmentId: string;
  bidderOrgId: string;
  bidderNameEn: string;
  bidderNameFr: string;
  ownerPersonId: PersonaId;
  titleEn: string;
  titleFr: string;
  status: BidPrepStatus;
  createdAt: string;
  updatedAt: string;
  internalNotes: string;
  nominees: BidExerciseNominee[];
  alternatives: BidExerciseNominee[];
  firmDocuments?: EvidenceDocument[];
  clarifications: NomineeClarification[];
  submittedSubmissionId?: string;
  authorisedByPersonId?: PersonaId;
  authorisedAt?: string;
}

export interface CommercialProposal {
  id: string;
  titleEn: string;
  titleFr: string;
  descriptionEn: string;
  descriptionFr: string;
  status: 'proposal_under_review';
  coreRemainsFree: true;
  priceApproved: false;
}

export interface EvaluationOperatorFlag {
  id: string;
  assignmentId: string;
  reason: string;
  actor: PersonaId;
  date: string;
  time: string;
}

export interface SampleTorDocument {
  id: string;
  titleEn: string;
  titleFr: string;
  summaryEn: string;
  summaryFr: string;
  sourceLabel: string;
  proposedRoles?: RubricRole[];
  sections: {
    reference: string;
    textEn: string;
    textFr: string;
  }[];
  proposedRequirements: RubricCriterion[];
}

export interface EvaluationState {
  assignments: AssignmentRecord[];
  submissions: BidSubmission[];
  assessments: CriterionAssessment[];
  reports: EvaluationReport[];
  reassessments: Reassessment[];
  evidenceRequests: EvaluationEvidenceRequest[];
  candidateShares: CandidateShare[];
  bidExercises: BidExercise[];
  commercialProposals: CommercialProposal[];
  operatorFlags: EvaluationOperatorFlag[];
  sampleTorDocuments: SampleTorDocument[];
}

export interface ShortlistEvidenceDecision {
  id: string;
  criterionId?: string;
  refId: string;
  decision: 'included' | 'excluded';
  reason: string;
  byPersonId: PersonaId;
  at: string;
}

export interface AssignmentShortlistEntry {
  id: string;
  assignmentId: string;
  roleId: string;
  personId: Exclude<PersonaId, 'visitor'>;
  addedByPersonId: PersonaId;
  addedAt: string;
  note?: string;
  status: 'selected' | 'shortlisted' | 'withdrawn';
  snapshot: EvidenceSnapshot;
  snapshotHistory: EvidenceSnapshot[];
  evidenceDecisions: ShortlistEvidenceDecision[];
}

export interface ShortlistShareRow {
  roleTitleEn: string;
  roleTitleFr: string;
  candidateName: string;
  status: 'selected' | 'shortlisted';
  publicHeadlineEn: string;
  publicHeadlineFr: string;
  mandatoryGaps: string[];
  evidenceGaps: string[];
  pendingVerifications: number;
}

export interface ShortlistShare {
  id: string;
  assignmentId: string;
  sharedWithOrgId: string;
  sharedByPersonId: PersonaId;
  sharedAt: string;
  versionNumber?: number;
  rubricVersionId?: string;
  rubricVersionNumber?: number;
  scope: 'shortlist_summary';
  note: string;
  includesPrivateNotes: false;
  includesPrivateEstimates: false;
  capturedRows?: ShortlistShareRow[];
  revoked?: boolean;
  revokedAt?: string;
}

/** A reviewer's acceptance of related experience toward one requirement, where the rubric permits it. */
export interface RelatedExperienceAcceptance {
  memberKey: string;
  criterionId: string;
  recordId: string;
  versionId?: string;
  reason: string;
  byPersonId: PersonaId;
  at: string;
}

export interface ReportPerson {
  personId: Exclude<PersonaId, 'visitor'>;
  roleId: string;
  nomineeId?: string;
  rubricVersionId?: string;
  refs: { refId: string; contribution: boolean }[];
}

export interface TeamReportRecord {
  dependsOn?: EvidenceDependency[];
  /** The part of `dependsOn` that was readable when approved: what the report detail can rest on. */
  detailDependsOn?: EvidenceDependency[];
  version: number;
  approvedAt: string;
  approvedBy: PersonaId;
  note: string;
  submissionId?: string;
  memberKeys: string[];
  /** Whose evidence the detail used, so permission can be checked again on every read. */
  people: ReportPerson[];
  /** Results only. Shown once any of that evidence may no longer be read. */
  summary: string;
  detail: string;
}

export interface AssignmentRecord {
  /** Set on a firm's own team evaluation that follows a buyer's requirements. */
  linkedBuyerAssignmentId?: string;
  teamReports?: TeamReportRecord[];
  relatedExperience?: RelatedExperienceAcceptance[];
  id: string;
  reference: string;
  /** The institution's own reference, if it gave one. */
  externalReference?: string;
  /** Private requests as the institution sees them: the address it typed, never who it belongs to. */
  privateInvitations?: { email: string; roleId: string; sentAt: string }[];
  titleEn: string;
  titleFr: string;
  buyerOrgId: string;
  workspaceType?: InstitutionWorkspaceType;
  clientOrgId?: string;
  procurementType: ProcurementType;
  evaluationMethod: EvaluationMethod;
  ownerPersonId: PersonaId;
  authorisedParticipantIds: PersonaId[];
  createdAt: string;
  updatedAt: string;
  submissionsDeadline: string;
  clarificationDeadline: string;
  torTitle: string;
  torText: string;
  torSourceDoc: string;
  submissionInstructions: string;
  stageDescriptionEn: string;
  stageDescriptionFr: string;
  status: AssignmentStatus;
  rubricVersions: RubricVersion[];
  activeRubricVersionId?: string;
  panel: PanelMember[];
  clarifications: Clarification[];
  financialGate: FinancialGate;
  rules: AssignmentRules;
  decisions: FinalDecision[];
  statusHistory: {
    status: AssignmentStatus;
    at: string;
    by: PersonaId;
    reason?: string;
  }[];
  sourceDocuments?: AssignmentSourceDocument[];
  instrumentDraft?: GeneratedInstrumentDraft;
  shortlist?: AssignmentShortlistEntry[];
  shortlistShares?: ShortlistShare[];
  /** Removed entries, kept so text written about their evidence can still be checked. */
  removedShortlist?: AssignmentShortlistEntry[];
  teamDraft?: TeamRequirementDraft;
  teamEvaluations?: TeamEvaluation[];
  awaitingPassport?: AwaitingPassportMember[];
  teamAudit?: TeamAuditEntry[];
}

export interface RoleCalculation {
  roleId: string;
  roleTitleEn: string;
  roleTitleFr: string;
  weightPoints: number;
  maxScore: number;
  subjectId: string;
  subjectName: string;
  vacant: boolean;
  vacantTreatment: RubricRole['vacantTreatment'];
  mandatoryResults: {
    criterionId: string;
    titleEn: string;
    titleFr: string;
    status: EvidenceAssessmentStatus | 'not_assessed';
    gap: boolean;
  }[];
  mandatoryStatus:
    | 'eligible'
    | 'mandatory_not_met'
    | 'missing_evidence'
    | 'pending_verification'
    | 'not_assessed';
  criterionResults: {
    criterionId: string;
    titleEn: string;
    titleFr: string;
    status: EvidenceAssessmentStatus | 'not_assessed';
    score: number | null;
    maxPoints: number;
    weightPercent: number;
    weightedContribution: number | null;
    reviewerId: PersonaId | 'consensus' | 'none';
    rationale: string;
  }[];
  nomineeScore: number | null;
  weightedContribution: number | null;
  incomplete: boolean;
}

export interface SubmissionCalculation {
  submissionId: string;
  bidderNameEn: string;
  bidderNameFr: string;
  rubricVersionId: string;
  reviewerScope: PersonaId | 'consensus' | 'auto';
  roles: RoleCalculation[];
  totalScore: number | null;
  totalPossible: number;
  incomplete: boolean;
  mandatoryEligible: boolean;
  notesEn: string[];
  notesFr: string[];
}

export interface EvidenceChange {
  key: string;
  label: string;
  oldSummary: string;
  newSummary: string;
  recordId?: string;
  /** What is confirmed now, so a later change is told apart from one already reassessed. */
  scope?: string;
  /** A lapsed confirmation, a changed credential, or evidence that can no longer be read: report approval waits. */
  holdsApproval?: boolean;
  /** Edited values the summaries do not name, so a second edit is not taken for one already reassessed. */
  detail?: string;
  /** Edited, not lost: nothing was withdrawn. */
  edited?: boolean;
  /** Only the evidence rule changed since the snapshot. The holder changed nothing; a reassessment is still needed. */
  /** Why a difference is not a proven change: the rule moved, or the saved history cannot say what happened. */
  unproven?: 'rule' | 'history';
}

export interface QualifyingMonthsResult {
  months: number;
  /** Some matching records give only a year, so months is a lower bound. Thresholds are unchanged. */
  incomplete: boolean;
  includedRecordIds: string[];
  overlappingMonthsCountedOnce: true;
  assumptionsEn: string[];
  assumptionsFr: string[];
}

export type WorkRecordLike = WorkRecord;
