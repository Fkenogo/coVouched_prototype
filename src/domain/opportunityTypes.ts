/**
 * One opportunity, published by an employer or a recruitment agency. Synthetic data only.
 * Not to be confused with `bidderTypes.Opportunity` (a firm's private bid pipeline) or
 * `agencyTypes.AgencyOpportunity` (a targeted offer, which may now point at a posting).
 */
import type { Country, PersonaId } from './types';

type Person = Exclude<PersonaId, 'visitor'>;

export type OpportunityType = 'employment' | 'consultancy' | 'project' | 'internship' | 'temporary';
export type WorkArrangement = 'remote' | 'hybrid' | 'onsite';

/**
 * Candidate requirement kinds. `age` and `gender` exist only so a stored/imported restricted
 * attribute can be identified and excluded: they are locked out of the form, publication and matching.
 */
export type RequirementKind =
  | 'qualification' | 'field' | 'certification' | 'role' | 'experience' | 'sector' | 'skill' | 'language'
  | 'project' | 'contribution_role' | 'engagement' | 'availability' | 'available_from'
  | 'evidence' | 'verification' | 'other' | 'age' | 'gender';

export type QualificationLevel = 'certificate' | 'diploma' | 'bachelor' | 'master' | 'doctorate';
export type NeedLevel = 'not_specified' | 'mandatory' | 'desirable';

/** The eight candidate-requirement groups shown in the shared structured form. */
export type RequirementGroupId =
  | 'experience' | 'projects' | 'education' | 'skills_languages' | 'evidence' | 'verification' | 'availability' | 'restricted_eligibility';

export type VerificationKind = 'confirmed_record' | 'confirmed_qualification' | 'institution_issued_credential';

export interface Requirement {
  id: string;
  kind: RequirementKind;
  /** Structured value: years for experience, level for qualification, label for selections, etc. */
  value: string;
  /** Languages only: required proficiency (`LanguageProficiency`). Not inferred from a name. */
  level?: string;
  /** Compatibility mirror: true only when `need` is mandatory (or legacy records with no need). */
  mandatory: boolean;
  /** Mandatory / desirable / not specified. Missing on legacy rows: derived from `mandatory`. */
  need?: NeedLevel;
  /** Group the row belongs to. Derived from `kind` when absent. */
  group?: RequirementGroupId;
  /** Synthetic extraction could not determine this safely. Must be confirmed or removed before publishing. */
  unconfirmed?: boolean;
  /** The source phrase for an unconfirmed extraction suggestion. */
  sourceText?: string;
  /** Why an extraction suggestion is uncertain. */
  reviewNote?: { en: string; fr: string };
  /** Numeric/date comparison direction where relevant. */
  operator?: 'at_least' | 'at_most' | 'by';
}

export interface PostingInput {
  title: string;
  description: string;
  type: OpportunityType;
  country: Country | '';
  city: string;
  arrangement: WorkArrangement;
  requirements: Requirement[];
  startDate?: string;
  duration?: string;
  remuneration?: string;
  closingDate: string;
  /** Recommended to eligible public Work Passports and listed for everyone to browse. */
  network: boolean;
  /** Recruitment agencies only. */
  clientId?: string;
  confidential?: boolean;
  /** Synthetic: the agency states the client authorised it. Nothing checks it here. */
  clientAuthorised?: boolean;
  /** An existing recruitment assignment that shortlisted applicants move into. */
  assignmentId?: string;
}

export interface Posting extends PostingInput {
  id: string;
  orgId: string;
  status: 'draft' | 'published' | 'closed';
  createdAt: string;
  createdByPersonId: Person;
  publishedAt?: string;
  closedAt?: string;
  /** Every save increments this. Handovers preserve the exact version they used. */
  version?: number;
  /** Increments only when candidate requirements change. Later edits never rewrite a handover. */
  requirementVersion?: number;
}

export type ApplicationStatus = 'received' | 'under_consideration' | 'shortlisted' | 'closed' | 'withdrawn';

export interface Application {
  id: string;
  postingId: string;
  /** The publisher. Only its members, and the applicant, may read this. */
  orgId: string;
  personId: Person;
  status: ApplicationStatus;
  message: string;
  /** Exactly what the applicant ticked. Nothing added later is included. */
  shared: { recordIds: string[]; credentialIds: string[]; contact: boolean; recordVersions?: Record<string, string> };
  consentAt: string;
  history: { at: string; status: ApplicationStatus; byPersonId: Person }[];
  assignmentId?: string;
}

/** Immutable record of the structured requirements handed over to an evaluation assignment. */
export interface OpportunityHandover {
  id: string;
  postingId: string;
  postingTitle: string;
  postingVersion: number;
  requirementVersion: number;
  /** Frozen copy of the structured requirements at handover time. */
  requirements: Requirement[];
  applicationIds: string[];
  publisherOrgId: string;
  publisherName: string;
  /** Internal record for the agency. Never exposed through public posting projections. */
  clientId?: string;
  clientName?: string;
  confidential: boolean;
  assignmentId: string;
  rubricId: string;
  rubricVersion: number;
  provenance: { applicationId: string; personId: Person; consentAt: string; shared: Application['shared'] }[];
  createdByPersonId: Person;
  createdAt: string;
  approvedByPersonId: Person;
  approvedAt: string;
}

export interface OpportunityState {
  postings: Posting[];
  applications: Application[];
  /** Assignments that have served a confidential client. The name stays masked even if the link is removed. */
  confidentialAssignments?: string[];
  /** Which agency client each fed assignment serves. Set once; a rename does not change it. */
  assignmentClients?: Record<string, string>;
  saved: { personId: Person; postingId: string }[];
  /** Selected individuals approached through the existing enquiry channels. */
  invitations?: { postingId: string; personId: Person; message: string; at: string; byPersonId: Person }[];
  /** People who turned opportunity recommendations off. */
  recommendationsOff: Person[];
  /** Evaluation handovers, with frozen requirement snapshots and provenance. */
  handovers?: OpportunityHandover[];
}
