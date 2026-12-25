import {
  Attestation,
  AttestationLifecycleState,
  EffectiveEvidenceCategory,
  EffectiveRecordEvidence,
  Organisation,
  ResolvedAttestation,
  WorkRecord,
  WorkRecordVersion,
} from './types';

export function resolveEffectiveEvidence(
  record: WorkRecord,
  allAttestations: Attestation[],
  organisations: Organisation[],
  referenceDate: string
): EffectiveRecordEvidence {
  const recordAttestations = allAttestations.filter((a) => a.recordId === record.id);

  const resolvedAttestations: ResolvedAttestation[] = recordAttestations.map((att) => {
    if (att.status === 'declined') {
      return {
        attestation: att,
        lifecycleState: 'declined',
        isCurrentlyValid: false,
        statusReasonKey: 'evidence.reason.declined',
      };
    }

    if (att.status === 'clarification_requested') {
      return {
        attestation: att,
        lifecycleState: 'clarification_requested',
        isCurrentlyValid: false,
        statusReasonKey: 'evidence.reason.clarification',
      };
    }

    if (att.status === 'revoked') {
      return {
        attestation: att,
        lifecycleState: 'revoked',
        isCurrentlyValid: false,
        statusReasonKey: 'evidence.reason.revoked',
      };
    }

    if (att.status === 'expired' || (att.expiresAt && att.expiresAt < referenceDate)) {
      return {
        attestation: att,
        lifecycleState: 'expired',
        isCurrentlyValid: false,
        statusReasonKey: 'evidence.reason.expired',
      };
    }

    if (att.versionId !== record.activeVersionId) {
      return {
        attestation: att,
        lifecycleState: 'historical_version',
        isCurrentlyValid: false,
        statusReasonKey: 'evidence.reason.historicalVersion',
      };
    }

    if (att.authorityLostAt) {
      return {
        attestation: att,
        lifecycleState: 'authority_invalidated',
        isCurrentlyValid: false,
        statusReasonKey: 'evidence.reason.authorityInvalidated',
      };
    }

    if (att.sourceType === 'organisation') {
      const org = organisations.find((o) => o.id === att.issuerOrgId);
      const rep = org?.representatives.find((r) => r.personId === att.issuerPersonId);
      if (!org || org.claimStatus !== 'approved' || !rep || rep.authorityStatus !== 'active') {
        return {
          attestation: att,
          lifecycleState: 'authority_invalidated',
          isCurrentlyValid: false,
          statusReasonKey: 'evidence.reason.authorityInvalidated',
        };
      }
    }

    return {
      attestation: att,
      lifecycleState: 'current' as AttestationLifecycleState,
      isCurrentlyValid: true,
      statusReasonKey: 'evidence.reason.current',
    };
  });

  const currentValid = resolvedAttestations.filter((r) => r.isCurrentlyValid);

  let primaryCategory: EffectiveEvidenceCategory = 'self_declared';
  if (currentValid.some((r) => r.attestation.sourceType === 'organisation')) {
    primaryCategory = 'organisation_confirmed';
  } else if (currentValid.some((r) => r.attestation.sourceType === 'supervisor_client' && r.attestation.affirmedRelationship)) {
    primaryCategory = 'supervisor_confirmed';
  } else if (currentValid.some((r) => r.attestation.sourceType === 'peer' || r.attestation.sourceType === 'supervisor_client')) {
    // A relationship only the holder stated counts as a personal confirmation, no more.
    primaryCategory = 'peer_confirmed';
  } else if (
    currentValid.some(
      (r) => r.attestation.sourceType === 'document' || r.attestation.sourceType === 'external'
    )
  ) {
    primaryCategory = 'document_supported';
  }

  const historicalCount = resolvedAttestations.filter(
    (r) => r.lifecycleState === 'historical_version'
  ).length;
  const invalidatedOrExpiredCount = resolvedAttestations.filter(
    (r) =>
      r.lifecycleState === 'expired' ||
      r.lifecycleState === 'revoked' ||
      r.lifecycleState === 'authority_invalidated'
  ).length;

  const needsRenewedConfirmation =
    currentValid.length === 0 && (historicalCount > 0 || invalidatedOrExpiredCount > 0);

  return {
    primaryCategory,
    needsRenewedConfirmation,
    resolvedAttestations,
    activeConfirmedCount: currentValid.length,
    historicalCount,
    invalidatedOrExpiredCount,
  };
}

export function getActiveVersion(record: WorkRecord): WorkRecordVersion {
  return (
    record.versions.find((v) => v.versionId === record.activeVersionId) ??
    record.versions[record.versions.length - 1]
  );
}

const EXACT_MONTH = /^\d{4}-\d{2}$/;

/** True when a record's duration cannot be counted in full because a month is missing. A future year adds nothing either way. */
export function hasImpreciseDates(v: WorkRecordVersion, referenceDate: string): boolean {
  if (!v.startDate || v.startDate.slice(0, 4) > referenceDate.slice(0, 4)) return false;
  return !EXACT_MONTH.test(v.startDate) || (!v.isOngoing && !EXACT_MONTH.test(v.endDate ?? ''));
}

/**
 * Computes distinct calendar months across records without inflating elapsed time
 * when two engagements overlap (e.g. a full-time role and a concurrent project).
 * No month is invented: when `incomplete` is true the count is a lower bound.
 */
export function calculateExperience(
  records: WorkRecord[],
  referenceDate: string
): { months: number; incomplete: boolean } {
  const refYm = referenceDate.slice(0, 7);
  const coveredMonths = new Set<string>();
  let incomplete = false;

  for (const record of records) {
    const v = getActiveVersion(record);
    if (hasImpreciseDates(v, referenceDate)) incomplete = true;
    if (!v.startDate || !EXACT_MONTH.test(v.startDate)) continue;
    let endYm = v.isOngoing
      ? refYm
      : v.endDate && EXACT_MONTH.test(v.endDate)
        ? v.endDate
        : v.startDate;
    // Months that have not happened yet are not elapsed work.
    if (endYm > refYm) endYm = refYm;

    const [sy, sm] = v.startDate.split('-').map(Number);
    const [ey, em] = endYm.split('-').map(Number);
    if (sy > ey || (sy === ey && sm > em)) continue;

    let y = sy;
    let m = sm;
    let guard = 0;
    while ((y < ey || (y === ey && m <= em)) && guard < 600) {
      coveredMonths.add(`${y}-${String(m).padStart(2, '0')}`);
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
      guard += 1;
    }
  }

  return { months: coveredMonths.size, incomplete };
}

export function calculateUniqueElapsedMonths(records: WorkRecord[], referenceDate: string): number {
  return calculateExperience(records, referenceDate).months;
}

/**
 * The most months the records could cover if every year-only date were read as widely as possible
 * (January for a start, December for an end, never past the reference date). Used only to decide
 * whether incomplete dates could change a threshold result. Never shown as experience.
 */
export function calculateMaxPossibleMonths(records: WorkRecord[], referenceDate: string): number {
  const widen = (value: string | undefined, month: string) => (value && /^\d{4}$/.test(value) ? `${value}-${month}` : value);
  return calculateExperience(
    records.map((r) => ({
      ...r,
      versions: r.versions.map((v) => ({ ...v, startDate: widen(v.startDate, '01') ?? '', endDate: widen(v.endDate, '12') })),
    })),
    referenceDate
  ).months;
}
