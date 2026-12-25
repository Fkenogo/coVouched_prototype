import { resolveEffectiveEvidence } from './evidence';
import { hasInstitutionalPermission } from './institutional';
import { DemoState, EffectiveEvidenceCategory } from './types';

/**
 * The status of one record or qualification. A file, a URL, a connection, an endorsement or a
 * recommendation never confirms or verifies anything.
 */
export type TrustStatus =
  | 'self_declared'
  | 'evidence_attached'
  | 'document_supported'
  | 'certificate_provided'
  | 'organisation_confirmed'
  | 'supervisor_confirmed'
  | 'peer_confirmed'
  | 'certificate_verified';

export const CONFIRMED_STATUSES: TrustStatus[] = [
  'organisation_confirmed',
  'supervisor_confirmed',
  'peer_confirmed',
  'certificate_verified',
];

export interface ReviewSummary {
  orgName: string;
  reviewedAt: string;
  method: 'document_review' | 'issuer_confirmation';
  outcome: 'confirmed' | 'not_confirmed';
  scope: string;
}

export interface QualificationTrust {
  trust: TrustStatus;
  review?: ReviewSummary;
}

const evidenceOf = (state: DemoState, linkedType: 'work_record' | 'qualification', linkedId: string) =>
  (state.passportDraft?.evidence ?? []).filter((e) => e.linkedType === linkedType && e.linkedId === linkedId);

export function qualificationTrust(state: DemoState, id: string): QualificationTrust {
  const evidence = evidenceOf(state, 'qualification', id);
  const done = (state.passportDraft?.certificateReviews ?? []).filter(
    (r) =>
      r.qualificationId === id &&
      r.status === 'completed' &&
      evidence.some((e) => e.id === r.evidenceId) &&
      // A review stops counting if the reviewer no longer holds that authority.
      hasInstitutionalPermission(state, r.reviewerId!, r.orgId, 'academic.review')
  );
  const verified = done.find((r) => r.method === 'issuer_confirmation' && r.outcome === 'confirmed');
  const shown = verified ?? done[done.length - 1];
  const review: ReviewSummary | undefined = shown && {
    orgName: state.organisations.find((o) => o.id === shown.orgId)?.name ?? '',
    reviewedAt: shown.reviewedAt!,
    method: shown.method!,
    outcome: shown.outcome!,
    scope: shown.scope ?? '',
  };
  const trust: TrustStatus = verified
    ? 'certificate_verified'
    : evidence.some((e) => e.kind === 'certificate')
      ? 'certificate_provided'
      : evidence.length
        ? 'evidence_attached'
        : 'self_declared';
  return { trust, review };
}

export function recordTrust(state: DemoState, recordId: string): TrustStatus {
  const record = state.workRecords.find((r) => r.id === recordId);
  if (!record) return 'self_declared';
  const category: EffectiveEvidenceCategory = resolveEffectiveEvidence(
    record,
    state.attestations,
    state.organisations,
    state.currentReferenceDate
  ).primaryCategory;
  if (category !== 'self_declared') return category;
  return evidenceOf(state, 'work_record', recordId).length ? 'evidence_attached' : 'self_declared';
}
