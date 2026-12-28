import { isListedPublicly } from './passportPublic';
import { qualificationTrust } from './trustStatus';
import type { EvidenceConfidence } from './evaluationTypes';
import type { DemoState, PersonaId } from './types';

/**
 * The one place where qualifications and registrations become evaluation evidence.
 * Seeded credentials and guided-passport qualifications are reconciled by id.
 * An item is returned only if it is public on a published public passport, or named in a share
 * grant for this assignment. Certificates and other files are never part of the result.
 */
export interface AuthorisedCredential {
  id: string;
  title: string;
  issuerName: string;
  validity: 'current' | 'expired' | 'revoked' | 'unknown';
  issuedDate: string;
  expiryDate?: string;
  verificationSource: EvidenceConfidence;
  inProgress: boolean;
  /** A degree or diploma by the owner's own choice: never read as a professional registration from its title. */
  academic?: boolean;
  scope: string;
}

export function authorisedCredentials(
  state: DemoState,
  personId: Exclude<PersonaId, 'visitor'>,
  grantedIds: string[] = []
): AuthorisedCredential[] {
  const listed = isListedPublicly(state, personId);
  const allowed = (id: string, visibility: string) =>
    grantedIds.includes(id) || (listed && visibility === 'public');
  const scope = (id: string) =>
    grantedIds.includes(id)
      ? 'Explicit assignment share grant'
      : 'Public Work Passport field (permitted purpose)';
  const byId = new Map<string, AuthorisedCredential>();
  for (const c of state.credentials) {
    if (c.ownerId !== personId || !allowed(c.id, c.visibility)) continue;
    byId.set(c.id, {
      id: c.id,
      title: c.title,
      issuerName: attributedIssuer(state, c),
      validity: c.validity,
      // Both stores report the same date: the award date, else the end of study.
      issuedDate: c.issuedDate || c.endDate || '',
      expiryDate: c.expiryDate,
      verificationSource:
        c.validity !== 'current'
          ? 'self_declared'
          : c.authenticity === 'issuer_signed'
            ? 'independently_confirmed'
            : 'document_supplied',
      inProgress: (c.studyStatus ?? 'completed') !== 'completed',
      // Of the recorded types only a professional qualification may be read as a registration from its title.
      academic: c.kind !== undefined && c.kind !== 'professional' ? true : undefined,
      scope: scope(c.id),
    });
  }
  const draft = state.passportDraft?.ownerId === personId ? state.passportDraft : undefined;
  for (const q of draft?.qualifications ?? []) {
    if (byId.has(q.id) || !allowed(q.id, q.visibility)) continue;
    // Only a completed review counts here. An attached file is private to the holder, so its
    // presence must not set the standing an evaluator sees.
    const { trust, review } = qualificationTrust(state, q.id);
    const completed = q.status === 'completed';
    byId.set(q.id, {
      id: q.id,
      title: q.field && !q.title.toLowerCase().includes(q.field.toLowerCase()) ? `${q.title} (${q.field})` : q.title,
      issuerName: q.institutionName,
      validity: completed ? 'current' : 'unknown',
      issuedDate: q.awardDate || q.endDate,
      verificationSource: !completed
        ? 'self_declared'
        : trust === 'certificate_verified'
          ? 'independently_confirmed'
          : review?.method === 'document_review' && review.outcome === 'confirmed'
            ? 'document_supplied'
            : 'self_declared',
      inProgress: !completed,
      academic: q.kind === 'degree' || q.kind === 'diploma',
      scope: scope(q.id),
    });
  }
  return Array.from(byId.values());
}

/** The stated institution, naming who confirmed it (✓) when that was a different organisation. */
export function attributedIssuer(state: DemoState, c: { issuerName: string; issuerOrgId?: string; authenticity: string }): string {
  const by = c.authenticity === 'issuer_signed' ? state.organisations.find((o) => o.id === c.issuerOrgId)?.name : undefined;
  return by && by !== c.issuerName ? `${c.issuerName} (✓ ${by})` : c.issuerName;
}
