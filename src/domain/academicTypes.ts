/** Academic Institution prototype records. Every identity and authority check is simulated. */
import type { PersonaId } from './types';

type Id = Exclude<PersonaId, 'visitor'>;

export type AcademicKind = 'degree' | 'diploma' | 'professional' | 'certificate' | 'other';

/** draft (imported) → approved → issued → claimed. Declined, revoked: kept, never deleted. */
export type AcademicRecordStatus = 'draft' | 'approved' | 'issued' | 'claimed' | 'declined' | 'revoked';

export interface AcademicRecordEvent {
  at: string;
  byPersonId: PersonaId;
  event: 'imported' | 'created' | 'approved' | 'issued' | 'invited' | 'claimed' | 'declined' | 'corrected' | 'revoked';
  /** For a correction: what the record said before. */
  note?: string;
}

export interface AcademicRecord {
  id: string;
  orgId: string;
  /** 'issue' creates a new record for the holder; 'confirm' is an institution-initiated confirmation of a past award. */
  purpose: 'issue' | 'confirm';
  title: string;
  kind: AcademicKind;
  holderName: string;
  holderEmail: string;
  studentRef: string;
  awardedDate: string;
  expiryDate?: string;
  cohortId?: string;
  status: AcademicRecordStatus;
  /** Set when an invitation is sent. The holder associates the record only by accepting it. */
  claimReference?: string;
  /** Set only by the holder accepting. */
  holderPersonId?: Id;
  credentialId?: string;
  history: AcademicRecordEvent[];
}

export interface GraduateCohort {
  id: string;
  orgId: string;
  name: string;
  programme: string;
  period: string;
  partnershipId?: string;
  createdAt: string;
}

export type EnquiryTopic = 'clarification' | 'missing_evidence' | 'correction' | 'onboarding' | 'partnership';

export interface AcademicEnquiry {
  id: string;
  orgId: string;
  topic: EnquiryTopic;
  requestId?: string;
  recordId?: string;
  cohortId?: string;
  partnershipId?: string;
  /** The individual who may read and answer it. Absent for partnership or programme correspondence. */
  personId?: Id;
  counterparty: string;
  status: 'open' | 'answered' | 'closed';
  messages: { at: string; from: 'institution' | 'other'; authorName: string; text: string }[];
}

export interface AcademicState {
  records: AcademicRecord[];
  cohorts: GraduateCohort[];
  enquiries: AcademicEnquiry[];
}
