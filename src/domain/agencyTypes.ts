/** Records a recruitment agency and its represented individuals share. Synthetic data only. */
import type { CvProfile } from './bidderTypes';
import type { PersonaId } from './types';

type Person = Exclude<PersonaId, 'visitor'>;

/** Non-exclusive. Accepted only by the Work Passport owner; either side may end it. */
export interface Representation {
  id: string;
  orgId: string;
  personId: Person;
  status: 'pending' | 'active' | 'declined' | 'ended';
  message: string;
  requestedAt: string;
  requestedByPersonId: Person;
  respondedAt?: string;
  endedAt?: string;
  endedBy?: 'agency' | 'individual';
}

export interface AgencyClient {
  id: string;
  orgId: string;
  /** Set when the client is in the organisation library. It grants that organisation nothing. */
  clientOrgId?: string;
  name: string;
  contactName: string;
  contactEmail: string;
  note: string;
}

/** A role offered to a represented person. Interest in it is not consent to share evidence. */
export interface AgencyOpportunity {
  id: string;
  orgId: string;
  personId: Person;
  title: string;
  clientName: string;
  message: string;
  assignmentId?: string;
  /** Set when this offers a published opportunity; earlier offers have none. */
  postingId?: string;
  status: 'awaiting' | 'interested' | 'declined';
  sentAt: string;
  sentByPersonId: Person;
  respondedAt?: string;
}

/** The individual's permission to be presented to one identified client for one assignment. */
export interface Presentation {
  id: string;
  orgId: string;
  assignmentId: string;
  personId: Person;
  status: 'awaiting' | 'granted' | 'declined' | 'withdrawn';
  requestedAt: string;
  respondedAt?: string;
  requestedByPersonId?: Person;
  /** Client name when it may be disclosed to the individual; empty when the client is confidential. */
  recipientName?: string;
  /** True when the recipient is a confidential client whose name stays withheld. */
  recipientConfidential?: boolean;
  postingId?: string;
  opportunityTitle?: string;
  assignmentTitleEn?: string;
  assignmentTitleFr?: string;
  /** The specific act consented to: presentation to that recipient for that assignment. */
  consentScope?: 'present_to_recipient';
}

export interface AgencyRecommendation {
  assignmentId: string;
  personId: Person;
  note: string;
  byPersonId: Person;
  at: string;
}

export interface ClientReport {
  id: string;
  orgId: string;
  assignmentId: string;
  version: number;
  createdAt: string;
  createdByPersonId: Person;
  content: string;
  /** The language it was prepared in. */
  lang: 'en' | 'fr';
  people: Person[];
  sharedAt?: string;
}

export interface ImportItem {
  key: string;
  sourceFile: string;
  name: string;
  /** Held only while a possible duplicate awaits a decision. */
  pending?: { profile: CvProfile; notInterpreted: string[] };
  status: 'imported' | 'possible_duplicate' | 'already_held' | 'skipped' | 'no_name';
  draftId?: Person;
  /** The held draft an undecided row shares a name with. Deleting that draft leaves this row alone. */
  matchDraftId?: Person;
  /** Waiting because of a shared name with a held draft, even after that draft is gone. */
  nameOnly?: boolean;
}

export interface ImportBatch {
  id: string;
  orgId: string;
  name: string;
  source: 'cv_collection' | 'database';
  createdAt: string;
  createdByPersonId: Person;
  items: ImportItem[];
}

export interface AgencyState {
  representations: Representation[];
  clients: AgencyClient[];
  opportunities: AgencyOpportunity[];
  presentations: Presentation[];
  recommendations: AgencyRecommendation[];
  clientReports: ClientReport[];
  batches: ImportBatch[];
}
