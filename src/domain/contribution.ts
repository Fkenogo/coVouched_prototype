/**
 * Contribution roles on work records, and which fields of a record have actually been confirmed.
 * A document is supporting material and a confirmed record does not confirm every field.
 */
import { getActiveVersion, resolveEffectiveEvidence } from './evidence';
import { isListedPublicly } from './passportPublic';
import type {
  Attestation,
  ContributionRole,
  DemoState,
  Language,
  ScopeField,
  VerifierRelationship,
  WorkRecord,
  WorkRecordVersion,
} from './types';

export const CONTRIBUTION_ROLES: ContributionRole[] = [
  'lead',
  'supervisor',
  'specialist',
  'coordinator',
  'advisor',
  'collaborator',
  'team_member',
  'support',
  'independent_contributor',
];

export const SCOPE_FIELDS: ScopeField[] = [
  'roleTitle',
  'organisationName',
  'dates',
  'engagementType',
  'description',
  'skills',
  'contributionRoles',
  'contributionDescription',
];

const ROLE_LABELS: Record<ContributionRole, [string, string]> = {
  lead: ['Lead', 'Responsable principal'],
  supervisor: ['Supervisor', 'Superviseur'],
  specialist: ['Specialist', 'Spécialiste'],
  coordinator: ['Coordinator', 'Coordination'],
  advisor: ['Advisor', 'Conseil'],
  collaborator: ['Collaborator', 'Collaboration'],
  team_member: ['Team member', 'Membre de l’équipe'],
  support: ['Support', 'Appui'],
  independent_contributor: ['Independent contributor', 'Contribution indépendante'],
};

const FIELD_LABELS: Record<ScopeField, [string, string]> = {
  roleTitle: ['Role title', 'Intitulé du poste'],
  organisationName: ['Organisation', 'Organisation'],
  dates: ['Dates', 'Dates'],
  engagementType: ['Engagement type', 'Type d’engagement'],
  description: ['Work description', 'Description du travail'],
  skills: ['Skills', 'Compétences'],
  contributionRoles: ['Contribution roles', 'Rôles de contribution'],
  contributionDescription: ['Contribution description', 'Description de la contribution'],
};

const pick = (pair: [string, string], lang: Language) => pair[lang === 'fr' ? 1 : 0];
export const roleLabel = (role: ContributionRole, lang: Language) => pick(ROLE_LABELS[role], lang);
export const fieldLabel = (field: ScopeField, lang: Language) => pick(FIELD_LABELS[field], lang);

type ContributionInput = Pick<WorkRecordVersion, 'contributionRole' | 'additionalContributionRoles' | 'contributionDescription'>;

/** Primary first, without repeats. */
export function rolesOf(v: ContributionInput): ContributionRole[] {
  const all = [v.contributionRole, ...(v.additionalContributionRoles ?? [])].filter((r): r is ContributionRole => Boolean(r));
  return all.filter((r, i) => all.indexOf(r) === i);
}

/** The stored form: empty values are left off so older records stay exactly as they were. */
export function contributionFields(input: ContributionInput): ContributionInput {
  const roles = rolesOf(input);
  const primary = input.contributionRole;
  const additional = roles.filter((r) => r !== primary);
  const description = input.contributionDescription?.trim();
  return {
    contributionRole: primary,
    additionalContributionRoles: additional.length ? additional : undefined,
    contributionDescription: description || undefined,
  };
}

const SUGGESTIONS: [ContributionRole, RegExp][] = [
  ['lead', /\b(lead|leader|led|head|chief|director|manager|managed|chef|dirigé|responsable)\b/i],
  ['supervisor', /\b(supervis\w*|supervised|encadr\w*)\b/i],
  ['specialist', /\b(specialist|expert|engineer|analyst|spécialiste|ingénieur|analyste)\b/i],
  ['coordinator', /\b(coordinat\w*|coordonn\w*|coordination)\b/i],
  ['advisor', /\b(advis\w*|adviser|conseil(ler|lère)?)\b/i],
  ['collaborator', /\b(collaborat\w*)\b/i],
  ['support', /\b(support\w*|assistant\w*|appui)\b/i],
];

/** Offered to the holder, who decides. Nothing is saved or verified from a suggestion. */
export function suggestContributionRoles(title: string, description: string): ContributionRole[] {
  const text = `${title} ${description}`;
  return SUGGESTIONS.filter(([, pattern]) => pattern.test(text)).map(([role]) => role);
}

/** Only fields the record actually has can be confirmed. */
export function confirmableFields(version: WorkRecordVersion, asked: ScopeField[]): ScopeField[] {
  return asked.filter((f) => {
    if (f === 'contributionRoles') return rolesOf(version).length > 0;
    if (f === 'contributionDescription') return Boolean(version.contributionDescription);
    if (f === 'skills') return version.skills.length > 0;
    return true;
  });
}

/**
 * What an attestation confirmed. Earlier ones did not record it: the matching invitation says what
 * was asked. Without one, an organisation's own confirmation covers the facts it was shown (role
 * title, organisation, dates); for any other confirmation no field is taken as confirmed.
 */
export function confirmedFieldsOf(att: Attestation, state: Pick<DemoState, 'invitations'>): ScopeField[] {
  if (att.confirmedFields) return att.confirmedFields;
  const inv = state.invitations.find(
    (i) => i.recordId === att.recordId && i.versionId === att.versionId && i.intendedVerifierId === att.issuerPersonId && i.status === 'confirmed'
  );
  return inv ? inv.scopeFields.filter((f) => f !== 'contributionRoles' && f !== 'contributionDescription') : att.sourceType === 'organisation' && att.issuerOrgId && att.issuerPersonId
      ? ['roleTitle', 'organisationName', 'dates']
      : [];
}

export function currentConfirmations(state: DemoState, record: WorkRecord): Attestation[] {
  return resolveEffectiveEvidence(record, state.attestations, state.organisations, state.currentReferenceDate)
    .resolvedAttestations.filter((r) => r.isCurrentlyValid)
    .map((r) => r.attestation);
}

/**
 * The confirmations that can carry a requirement: an organisation, supervisor or client. A peer's is
 * shown with its source but does not count as independent.
 */
export function independentConfirmations(state: DemoState, record: WorkRecord): Attestation[] {
  return currentConfirmations(state, record).filter(isIndependent);
}

/** An organisation's own confirmation, or a supervisor or client relationship the verifier affirmed. */
export const isIndependent = (a: Attestation) =>
  a.sourceType === 'organisation' || (a.sourceType === 'supervisor_client' && Boolean(a.affirmedRelationship));

export function datesConfirmedOn(state: DemoState, record: WorkRecord): boolean {
  return independentConfirmations(state, record).some((a) => confirmedFieldsOf(a, state).includes('dates'));
}

/** Fields whose change must go through re-verification: confirmed, or waiting for an answer. */
export function lockedFields(state: DemoState, record: WorkRecord): Set<ScopeField> {
  const fields = currentConfirmations(state, record).flatMap((a) => confirmedFieldsOf(a, state));
  const pending = state.invitations
    .filter((i) => i.recordId === record.id && i.versionId === record.activeVersionId && (i.status === 'pending' || i.status === 'clarification_requested'))
    .flatMap((i) => i.scopeFields);
  return new Set([...fields, ...pending]);
}

export type EvidenceSourceKey =
  | 'self_declared'
  | 'document_supplied'
  | 'peer_vouched'
  | 'client_vouched'
  | 'supervisor_vouched'
  | 'supervisor_client_vouched'
  | 'relationship_unaffirmed'
  | 'organisation_vouched';

const SOURCE_LABELS: Record<EvidenceSourceKey, [string, string]> = {
  self_declared: ['Self-declared', 'Déclaré par la personne'],
  document_supplied: ['Document supplied', 'Document fourni'],
  peer_vouched: ['Peer-vouched', 'Attesté par un pair'],
  client_vouched: ['Client-vouched', 'Attesté par un client'],
  supervisor_vouched: ['Supervisor-vouched', 'Attesté par un superviseur'],
  supervisor_client_vouched: ['Supervisor/client-vouched', 'Attesté par un superviseur ou client'],
  relationship_unaffirmed: ['Personal confirmation (relationship not affirmed)', 'Attestation personnelle (lien non déclaré par le vérificateur)'],
  organisation_vouched: ['Organisation-vouched', 'Attesté par l’organisation'],
};

export const sourceLabel = (key: EvidenceSourceKey, lang: Language) => pick(SOURCE_LABELS[key], lang);

export function sourceOf(att: { sourceType: Attestation['sourceType']; affirmedRelationship?: 'supervisor' | 'client' }): EvidenceSourceKey {
  if (att.sourceType === 'organisation') return 'organisation_vouched';
  if (att.sourceType === 'peer') return 'peer_vouched';
  if (att.sourceType === 'supervisor_client') {
    return att.affirmedRelationship === 'client' ? 'client_vouched' : att.affirmedRelationship === 'supervisor' ? 'supervisor_vouched' : 'relationship_unaffirmed';
  }
  return 'document_supplied';
}

export interface FieldStatus {
  field: ScopeField;
  /** Set on the per-role lines. */
  role?: ContributionRole;
  status: 'confirmed' | 'awaiting' | 'self_declared';
  sources: EvidenceSourceKey[];
}

/** One line per field, and one per contribution role. */
export function fieldStatuses(state: DemoState, record: WorkRecord, includeContribution = true): FieldStatus[] {
  const version = getActiveVersion(record);
  const confirmations = currentConfirmations(state, record).filter((a) => sourceOf(a) !== 'document_supplied');
  const pending = state.invitations.filter(
    (i) => i.recordId === record.id && i.versionId === version.versionId && (i.status === 'pending' || i.status === 'clarification_requested') && i.expiresAt >= state.currentReferenceDate
  );
  const line = (field: ScopeField, role?: ContributionRole): FieldStatus => {
    const sources = confirmations
      .filter((a) => {
        if (!confirmedFieldsOf(a, state).includes(field)) return false;
        if (role) return (a.confirmedRoles ?? []).includes(role);
        // Skills added after the confirmation are not covered by it.
        if (field === 'skills' && a.confirmedSkills) return version.skills.every((s) => a.confirmedSkills!.includes(s));
        return true;
      })
      .map(sourceOf);
    const status = sources.length ? 'confirmed' : pending.some((i) => i.scopeFields.includes(field)) ? 'awaiting' : 'self_declared';
    return { field, role, status, sources: sources.filter((s, i) => sources.indexOf(s) === i) };
  };
  return confirmableFields(version, SCOPE_FIELDS)
    .filter((f) => includeContribution || (f !== 'contributionRoles' && f !== 'contributionDescription'))
    .flatMap((f) => (f === 'contributionRoles' ? rolesOf(version).map((r) => line(f, r)) : [line(f)]));
}

export function fieldStatusText(s: FieldStatus, lang: Language): string {
  const name = s.role ? `${lang === 'fr' ? 'Contribution comme' : 'Contribution as'} ${roleLabel(s.role, lang)}` : fieldLabel(s.field, lang);
  const state =
    s.status === 'confirmed'
      ? `${lang === 'fr' ? 'confirmé' : 'confirmed'} (${s.sources.map((k) => sourceLabel(k, lang)).join(', ')})`
      : s.status === 'awaiting'
        ? lang === 'fr' ? 'en attente de confirmation' : 'awaiting confirmation'
        : sourceLabel('self_declared', lang).toLowerCase();
  return `${name}: ${state}`;
}

/** Contribution fields are dropped from a record that is not public unless the grant included them. */
export function versionForViewer(state: DemoState, record: WorkRecord, granted?: boolean): WorkRecordVersion {
  const version = getActiveVersion(record);
  if (granted || (record.visibility === 'public' && isListedPublicly(state, record.ownerId))) return version;
  const { contributionRole: _r, additionalContributionRoles: _a, contributionDescription: _d, ...rest } = version;
  return rest;
}
