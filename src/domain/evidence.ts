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
  } else if (currentValid.some((r) => r.attestation.sourceType === 'supervisor_client')) {
    primaryCategory = 'supervisor_confirmed';
  } else if (currentValid.some((r) => r.attestation.sourceType === 'peer')) {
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

/**
 * Computes distinct calendar months across records without inflating elapsed time
 * when two engagements overlap (e.g. a full-time role and a concurrent project).
 */
export function calculateUniqueElapsedMonths(
  records: WorkRecord[],
  referenceDate: string
): number {
  const refYm = referenceDate.slice(0, 7);
  const coveredMonths = new Set<string>();

  for (const record of records) {
    const v = getActiveVersion(record);
    if (!v.startDate || !/^\d{4}-\d{2}$/.test(v.startDate)) continue;
    const endYm = v.isOngoing
      ? refYm
      : v.endDate && /^\d{4}-\d{2}$/.test(v.endDate)
        ? v.endDate
        : v.startDate;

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

  return coveredMonths.size;
}
