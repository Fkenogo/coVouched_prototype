/**
 * One opportunity, published by an employer or a recruitment agency. Synthetic data only.
 * Not to be confused with `bidderTypes.Opportunity` (a firm's private bid pipeline) or
 * `agencyTypes.AgencyOpportunity` (a targeted offer, which may now point at a posting).
 */
import type { Country, PersonaId } from './types';

type Person = Exclude<PersonaId, 'visitor'>;

export type OpportunityType = 'employment' | 'consultancy' | 'project' | 'internship' | 'temporary';
export type WorkArrangement = 'remote' | 'hybrid' | 'onsite';
export type RequirementKind = 'qualification' | 'field' | 'certification' | 'role' | 'experience' | 'sector' | 'skill' | 'language' | 'availability';
export type QualificationLevel = 'certificate' | 'diploma' | 'bachelor' | 'master' | 'doctorate';

export interface Requirement {
  id: string;
  kind: RequirementKind;
  /** A name, or for `experience` the number of years, or for `qualification` a level. */
  value: string;
  /** Languages only. Shown to applicants; a passport level is not compared automatically. */
  level?: string;
  mandatory: boolean;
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
}
