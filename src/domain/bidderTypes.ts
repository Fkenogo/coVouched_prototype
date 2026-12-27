/** Records a bidding firm holds. All are private to the firm named in `orgId`. Synthetic data only. */
import type { EvidenceDependency } from './evaluationTypes';
import type { Country, PersonaId, VisibilityLevel } from './types';

type Person = Exclude<PersonaId, 'visitor'>;

export type AssignmentStage = 'preparing' | 'submitted' | 'completed' | 'archived';

export interface BidderAssignment {
  /** The firm's own team evaluation on the shared engine. */
  id: string;
  orgId: string;
  clientName: string;
  clientOrgId?: string;
  deadline: string;
  entry: 'independent' | 'linked';
  /** Set for linked assignments: the buyer's assignment and the firm's submission exercise. */
  linkedAssignmentId?: string;
  linkedRubricVersion?: number;
  exerciseId?: string;
  stage: AssignmentStage;
  createdAt: string;
  createdByPersonId: Person;
  closedAt?: string;
}

export interface Opportunity {
  id: string;
  orgId: string;
  title: string;
  clientName: string;
  deadline: string;
  note: string;
  status: 'open' | 'progressed' | 'dismissed';
  assignmentId?: string;
  createdByPersonId: Person;
}

export interface CvRecord {
  tempId: string;
  organisationName: string;
  organisationId?: string;
  roleTitle: string;
  startDate: string; // YYYY-MM, YYYY, or '' when the CV does not say
  endDate: string;
  isOngoing: boolean;
  location: string;
  description: string;
  /** The line of the source file this came from; '' when typed by a reviewer. */
  sourceLine: string;
}

export interface CvQualification {
  tempId: string;
  kind: 'degree' | 'certificate' | 'registration';
  title: string;
  institutionName: string;
  year: string;
  sourceLine: string;
}

/** What a CV says, as reviewed. Missing values stay empty. */
export interface CvProfile {
  fullName: string;
  email: string;
  phone: string;
  headline: string;
  country: Country | '';
  city: string;
  languages: string[];
  skills: string[];
  records: CvRecord[];
  qualifications: CvQualification[];
}

export interface CvDraft extends CvProfile {
  id: Person;
  orgId: string;
  sourceFile: string;
  /** Lines the extraction could not place. Kept so a reviewer can read them; never guessed at. */
  notInterpreted: string[];
  createdAt: string;
  createdByPersonId: Person;
  status: 'draft' | 'claim_sent' | 'claimed' | 'declined';
  duplicate?: { passportId: string; resolution?: 'kept_separate' };
  claimReference?: string;
  claimSentAt?: string;
  claimedAt?: string;
  /** The holder chose to keep sharing their reviewed records with this firm. */
  firmShare?: boolean;
  /** Exactly what the holder agreed to share when claiming. Anything added later is not included. */
  sharedRefIds?: string[];
  claimVisibility?: VisibilityLevel | 'firm';
}

export type EngagementStatus = 'not_contacted' | 'awaiting' | 'interested' | 'confirmed' | 'declined' | 'unavailable';
export type RequestKind = 'interest' | 'availability' | 'participation' | 'evidence' | 'clarification';

export interface Engagement {
  id: string;
  orgId: string;
  assignmentId: string;
  roleId: string;
  personId: Person;
  status: EngagementStatus;
  kinds: RequestKind[];
  message: string;
  /** Set when the person has an account and receives it under Requests. */
  enquiryId?: string;
  participationEnquiryId?: string;
  history: { at: string; byPersonId: Person; status: EngagementStatus; note: string; kinds?: RequestKind[]; enquiryId?: string }[];
}

export interface Preference {
  assignmentId: string;
  roleId: string;
  order: Person[];
  reason: string;
  byPersonId: Person;
  at: string;
}

export interface BidderReport {
  id: string;
  orgId: string;
  assignmentId: string;
  /** `internal` carries rankings and alternatives; `team` only the confirmed team. */
  kind: 'internal' | 'team';
  version: number;
  createdAt: string;
  createdByPersonId: Person;
  /** Names and outcomes, readable even after evidence is withdrawn. */
  summary: string;
  detail: string;
  people: { personId: Person; roleId: string; refIds: string[]; dependencies?: EvidenceDependency[] }[];
}

export interface BidderState {
  assignments: BidderAssignment[];
  opportunities: Opportunity[];
  drafts: CvDraft[];
  /** Highest draft number ever issued. Ids are never reused, even after a draft is deleted. */
  draftSequence?: number;
  engagements: Engagement[];
  preferences: Preference[];
  reports: BidderReport[];
  /** Employer recruitment results, one per assignment. */
  outcomes?: RecruitmentOutcome[];
}

export interface RecruitmentOutcome {
  assignmentId: string;
  orgId: string;
  result: 'selected' | 'no_appointment' | 'cancelled';
  personId?: Person;
  note: string;
  at: string;
  byPersonId: Person;
}
