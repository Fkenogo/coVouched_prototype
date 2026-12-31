// COU-OP-TRUST-001: Trust & Safety read projections (experience prototype).
// Every record is projected from an existing source (verification invitations, organisation claims,
// representative authority, support cases) or from labelled prototype matters. Nothing is copied
// into a second store, and no private note, document, contact detail or passport content is read.
import { canOperate } from './operator';
import { getExtendedOperations, type CasePriority, type OperatorPermission, type SupportCase } from './operatorExtended';
import { PROTOTYPE_TRUST_MATTERS } from './operatorTrustFixtures';
import { hasPartnerRelationship } from './organisationIdentity';
import type { DemoState, InvitationStatus, Organisation, PersonaId } from './types';

export type TrustTabId = 'verification' | 'claims' | 'credentials' | 'disputes' | 'moderation';
export type TrustViewTabId = 'summary' | TrustTabId;

export interface Text {
  en: string;
  fr: string;
}

const t = (en: string, fr: string): Text => ({ en, fr });

export const TRUST_STATUSES = {
  awaiting_response: { label: t('Awaiting response', 'En attente de réponse'), closed: false },
  pending_review: { label: t('Pending review', 'En attente d’examen'), closed: false },
  under_review: { label: t('Under review', 'En cours d’examen'), closed: false },
  issuer_query: { label: t('Issuer query', 'Question à l’émetteur'), closed: false },
  open: { label: t('Open', 'Ouvert'), closed: false },
  investigating: { label: t('Investigating', 'En cours d’enquête'), closed: false },
  escalated: { label: t('Escalated', 'Escaladé'), closed: false },
  disputed: { label: t('Disputed', 'Contesté'), closed: false },
  referred: { label: t('Referred', 'Transmis'), closed: false },
  authority_withheld: { label: t('Authority not active', 'Autorité non active'), closed: false },
  completed: { label: t('Completed', 'Terminé'), closed: true },
  approved: { label: t('Approved', 'Approuvé'), closed: true },
  declined: { label: t('Declined', 'Refusé'), closed: true },
  unsuccessful: { label: t('Unsuccessful', 'Sans succès'), closed: true },
  resolved: { label: t('Resolved', 'Résolu'), closed: true },
} as const;

export type TrustStatusId = keyof typeof TRUST_STATUSES;

export interface TrustHistoryEntry {
  date: string;
  text: Text;
}

/** A prototype-only matter as authored in the fixtures. */
export interface TrustMatter {
  ref: string;
  /** One matter may be listed in more than one tab; it keeps one reference. */
  tabs: TrustTabId[];
  category: Text;
  subject: Text;
  status: TrustStatusId;
  priority: CasePriority;
  raisedAt: string;
  reason: Text;
  personId?: Exclude<PersonaId, 'visitor'>;
  orgId?: string;
  partnerOrgId?: string;
  issuerName?: string;
  relatedRefs?: string[];
  posting?: { title: Text; summary: Text };
  history: TrustHistoryEntry[];
}

export interface TrustRecord extends TrustMatter {
  source: 'verification_request' | 'organisation_record' | 'support_case' | 'prototype';
  supportCaseId?: string;
  personLabel?: string;
  orgName?: string;
  ownerName?: string;
  /** Whole days open at the demo reference date; null once closed. */
  waitingDays: number | null;
  exception: boolean;
}

export const TRUST_TABS: { id: TrustTabId; label: Text; permission: OperatorPermission }[] = [
  { id: 'verification', label: t('Verification activity', 'Activité de vérification'), permission: 'support.view' },
  { id: 'claims', label: t('Claims & authority', 'Demandes et autorité'), permission: 'organisations.view' },
  { id: 'credentials', label: t('Credential integrity', 'Intégrité des titres'), permission: 'support.view' },
  { id: 'disputes', label: t('Reports & disputes', 'Signalements et litiges'), permission: 'support.view' },
  { id: 'moderation', label: t('Moderation', 'Modération'), permission: 'support.view' },
];

export const TRUST_SUMMARY_TAB: { id: 'summary'; label: Text } = {
  id: 'summary',
  label: t('Summary', 'Résumé'),
};

export function getPermittedTrustTabs(state: DemoState, actor: PersonaId): TrustTabId[] {
  return TRUST_TABS.filter((tab) => canOperate(state, actor, tab.permission)).map((tab) => tab.id);
}

/** Contextual Trust & Safety tabs including the permission-aware Summary landing tab. */
export function getPermittedTrustViewTabs(state: DemoState, actor: PersonaId): TrustViewTabId[] {
  const operational = getPermittedTrustTabs(state, actor);
  if (!operational.length) return [];
  return ['summary', ...operational];
}

export type TrustStatusFilter = 'all' | 'unresolved' | TrustStatusId;

/** Each summary card opens its tab with exactly the filter its number counts. */
export const TRUST_CARDS: { tab: TrustTabId; label: Text; filter: TrustStatusFilter }[] = [
  { tab: 'verification', label: t('Pending verifications', 'Vérifications en attente'), filter: 'awaiting_response' },
  { tab: 'claims', label: t('Claims awaiting review', 'Demandes à examiner'), filter: 'pending_review' },
  { tab: 'credentials', label: t('Credential concerns', 'Préoccupations sur des titres'), filter: 'unresolved' },
  { tab: 'disputes', label: t('Open disputes', 'Litiges ouverts'), filter: 'unresolved' },
  { tab: 'moderation', label: t('Moderation cases', 'Dossiers de modération'), filter: 'unresolved' },
];

export const NEEDS_ATTENTION_LIMIT = 8;
/** Support cases that belong to moderation rather than disputes: account restoration requests. */
const MODERATION_SUPPORT_CASES: Record<string, Text> = {
  'SUP-007': t('Account restriction appeal', 'Recours contre une restriction de compte'),
};

const daysBetween = (from: string, to: string) =>
  Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000));

const INVITATION_STATUS: Record<InvitationStatus, TrustStatusId> = {
  pending: 'awaiting_response',
  clarification_requested: 'awaiting_response',
  confirmed: 'completed',
  declined: 'unsuccessful',
  expired: 'unsuccessful',
  cancelled: 'unsuccessful',
};

const INVITATION_CATEGORY = {
  organisation: t('Employment verification', 'Vérification d’emploi'),
  supervisor_client: t('Professional reference', 'Référence professionnelle'),
  peer: t('Peer confirmation', 'Confirmation par un pair'),
};

function invitationMatters(state: DemoState): { matter: TrustMatter; source: TrustRecord['source'] }[] {
  return state.invitations.map((inv) => {
    const lapsed = inv.status === 'pending' && inv.expiresAt < state.currentReferenceDate;
    const status = lapsed ? 'unsuccessful' : INVITATION_STATUS[inv.status];
    return {
      source: 'verification_request',
      matter: {
        ref: inv.id.toUpperCase(),
        tabs: ['verification'],
        category: INVITATION_CATEGORY[inv.sourceType],
        subject: INVITATION_CATEGORY[inv.sourceType],
        status,
        priority: 'normal',
        raisedAt: inv.createdAt,
        personId: inv.invitedById,
        orgId: inv.intendedVerifierOrgId,
        // Verifier comments and record contents are deliberately not projected.
        reason: TRUST_STATUSES[status].label,
        history: [
          { date: inv.createdAt, text: t('Verification requested.', 'Vérification demandée.') },
          ...(inv.respondedAt
            ? [{ date: inv.respondedAt, text: t('Response received.', 'Réponse reçue.') }]
            : []),
        ],
      },
    };
  });
}

const CLAIM_STATUS: Partial<Record<Organisation['claimStatus'], TrustStatusId>> = {
  requested: 'pending_review',
  under_review: 'pending_review',
  approved: 'approved',
  declined: 'declined',
};

const CLAIM_ACTION: Record<string, Text> = {
  directory_created: t('Directory entry created', 'Fiche d’annuaire créée'),
  submitted: t('Claim submitted', 'Demande soumise'),
  evidence_added: t('Supporting information added', 'Informations ajoutées'),
  approved: t('Claim approved', 'Demande approuvée'),
  declined: t('Claim declined', 'Demande refusée'),
  appealed: t('Appeal noted', 'Recours noté'),
};

const claimRef = (orgId: string) => `CLM-${orgId.replace(/^org-/, '').toUpperCase()}`;

function claimMatters(state: DemoState): { matter: TrustMatter; source: TrustRecord['source'] }[] {
  const out: { matter: TrustMatter; source: TrustRecord['source'] }[] = [];
  for (const org of state.organisations) {
    const status = CLAIM_STATUS[org.claimStatus];
    if (!status) continue;
    const history = org.claimHistory ?? [];
    const submitted = [...history].reverse().find((h) => h.action === 'submitted');
    out.push({
      source: 'organisation_record',
      matter: {
        ref: claimRef(org.id),
        tabs: ['claims'],
        category: t('Organisation claim', 'Demande d’organisation'),
        subject: t(org.name, org.name),
        status,
        priority: status === 'pending_review' ? 'high' : 'low',
        raisedAt: (submitted ?? history[0])?.date ?? state.currentReferenceDate,
        orgId: org.id,
        partnerOrgId: hasPartnerRelationship(org) ? org.id : undefined,
        reason:
          status === 'pending_review'
            ? t('A claim is waiting for an authorised decision.', 'Une demande attend une décision autorisée.')
            : TRUST_STATUSES[status].label,
        history: history.map((h) => ({ date: h.date, text: CLAIM_ACTION[h.action] ?? t(h.action, h.action) })),
      },
    });
    for (const rep of org.representatives) {
      if (rep.authorityStatus === 'active') continue;
      out.push({
        source: 'organisation_record',
        matter: {
          ref: `AUT-${org.id.replace(/^org-/, '').toUpperCase()}-${rep.personId.toUpperCase()}`,
          tabs: ['claims'],
          category: t('Representative authority', 'Autorité de représentation'),
          subject: t(`Representative of ${org.name}`, `Représentant de ${org.name}`),
          status: 'authority_withheld',
          priority: 'normal',
          raisedAt: rep.updatedAt,
          orgId: org.id,
          personId: rep.personId,
          reason:
            rep.authorityStatus === 'suspended'
              ? t('Representative authority is suspended.', 'L’autorité de représentation est suspendue.')
              : t('Representative authority was revoked.', 'L’autorité de représentation a été révoquée.'),
          history: [{ date: rep.updatedAt, text: t('Authority status last changed.', 'Dernier changement du statut d’autorité.') }],
        },
      });
    }
  }
  return out;
}

function caseMatter(c: SupportCase): TrustMatter | null {
  const moderation = MODERATION_SUPPORT_CASES[c.id];
  if (!moderation && c.category !== 'verification') return null;
  return {
    ref: c.id,
    tabs: [moderation ? 'moderation' : 'disputes'],
    category: moderation ?? t('Verification dispute', 'Litige de vérification'),
    subject: t(c.titleEn, c.titleFr),
    status: c.status,
    priority: c.priority,
    raisedAt: c.createdAt,
    personId: c.personId,
    orgId: c.organisationId,
    partnerOrgId: c.partnerOrgId,
    reason: t(c.descriptionEn, c.descriptionFr),
    history: [],
  };
}

/** Prototype matters with any recorded prototype outcomes applied. */
function prototypeMatters(state: DemoState): TrustMatter[] {
  return PROTOTYPE_TRUST_MATTERS.map((matter) => {
    const outcomes = state.trustDemo?.outcomes[matter.ref] ?? [];
    if (!outcomes.length) return matter;
    return {
      ...matter,
      status: outcomes[outcomes.length - 1].status,
      history: [
        ...matter.history,
        ...outcomes.map((o) => ({
          date: o.date,
          text: t(
            `${TRUST_STATUSES[o.status].label.en}: ${o.note}`,
            `${TRUST_STATUSES[o.status].label.fr} : ${o.note}`
          ),
        })),
      ],
    };
  });
}

/** All records this operator may see. Every count, list and lookup is derived from this one set. */
export function projectTrustRecords(state: DemoState, actor: PersonaId): TrustRecord[] {
  const tabs = getPermittedTrustTabs(state, actor);
  if (!tabs.length) return [];
  const canSupport = canOperate(state, actor, 'support.view');
  const canAccounts = canOperate(state, actor, 'accounts.view');
  const canOrgs = canOperate(state, actor, 'organisations.view');
  const cases = canSupport ? getExtendedOperations(state).cases : [];

  const sources: { matter: TrustMatter; source: TrustRecord['source'] }[] = [
    ...(canSupport ? invitationMatters(state) : []),
    ...claimMatters(state),
    ...(canSupport
      ? [
          ...prototypeMatters(state).map((matter) => ({ matter, source: 'prototype' as const })),
          ...cases
            .map(caseMatter)
            .filter((m): m is TrustMatter => m !== null)
            .map((matter) => ({ matter, source: 'support_case' as const })),
        ]
      : []),
  ];

  return sources
    .map(({ matter, source }): TrustRecord => {
      const person = matter.personId ? state.people[matter.personId] : undefined;
      const org = matter.orgId ? state.organisations.find((o) => o.id === matter.orgId) : undefined;
      const supportCase = source === 'support_case' ? cases.find((c) => c.id === matter.ref) : undefined;
      const closed = TRUST_STATUSES[matter.status].closed;
      return {
        ...matter,
        tabs: matter.tabs.filter((tab) => tabs.includes(tab)),
        source,
        supportCaseId: supportCase?.id,
        personLabel: person && canAccounts ? person.fullName : undefined,
        orgName: org && canOrgs ? org.name : undefined,
        ownerName: supportCase?.assignedTo ? state.people[supportCase.assignedTo]?.fullName : undefined,
        history: supportCase
          ? supportCase.notes.map((n) => ({ date: n.at, text: t(n.body, n.body) }))
          : matter.history,
        waitingDays: closed ? null : daysBetween(matter.raisedAt, state.currentReferenceDate),
        exception: !closed && (matter.priority === 'high' || matter.status === 'disputed' || matter.status === 'escalated'),
      };
    })
    .filter((record) => record.tabs.length > 0);
}

const PRIORITY_RANK: Record<CasePriority, number> = { high: 0, normal: 1, low: 2 };

const byUrgency = (a: TrustRecord, b: TrustRecord) =>
  Number(TRUST_STATUSES[a.status].closed) - Number(TRUST_STATUSES[b.status].closed) ||
  PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
  a.raisedAt.localeCompare(b.raisedAt) ||
  a.ref.localeCompare(b.ref);

export function filterTrustRecords(
  records: TrustRecord[],
  tab: TrustTabId,
  filters: { status?: TrustStatusFilter; priority?: CasePriority | 'all'; query?: string; lang?: 'en' | 'fr' } = {}
): TrustRecord[] {
  const { status = 'all', priority = 'all', query = '', lang = 'en' } = filters;
  const needle = query.trim().toLocaleLowerCase();
  return records
    .filter((r) => r.tabs.includes(tab))
    .filter((r) =>
      status === 'all' ? true : status === 'unresolved' ? !TRUST_STATUSES[r.status].closed : r.status === status
    )
    .filter((r) => priority === 'all' || r.priority === priority)
    .filter(
      (r) =>
        !needle ||
        [r.ref, r.subject[lang], r.category[lang], TRUST_STATUSES[r.status].label[lang]]
          .join(' ')
          .toLocaleLowerCase()
          .includes(needle)
    )
    .sort(byUrgency);
}

export function countTrustCards(records: TrustRecord[]) {
  return TRUST_CARDS.map((card) => ({
    ...card,
    count: filterTrustRecords(records, card.tab, { status: card.filter }).length,
  }));
}

/** Unresolved matters that need an operator: high priority, escalated, disputed or awaiting review. */
export function projectTrustNeedsAttention(records: TrustRecord[], limit = NEEDS_ATTENTION_LIMIT) {
  const items = records
    .filter(
      (r) =>
        !TRUST_STATUSES[r.status].closed &&
        (r.priority === 'high' || r.status === 'escalated' || r.status === 'disputed' || r.status === 'pending_review')
    )
    .sort(byUrgency);
  return { items: items.slice(0, limit), total: items.length };
}

// ---------------------------------------------------------------- prototype outcomes

export type TrustOutcomeStatus = 'investigating' | 'referred' | 'resolved';

export interface TrustDemoState {
  outcomes: Record<string, { status: TrustOutcomeStatus; note: string; date: string; actor: PersonaId }[]>;
}

/** Records a bounded outcome on a prototype-only matter. Changes no account, record, claim or credential. */
export function recordTrustOutcome(
  state: DemoState,
  actor: PersonaId,
  ref: string,
  status: TrustOutcomeStatus,
  note: string
): { nextState: DemoState; error?: string; targetLabel?: string; previous?: TrustStatusId } {
  if (!canOperate(state, actor, 'support.manage') || !canOperate(state, actor, 'support.view')) {
    return { nextState: state, error: 'denied' };
  }
  if (!note.trim()) return { nextState: state, error: 'reason' };
  const matter = prototypeMatters(state).find((m) => m.ref === ref);
  if (!matter || !['investigating', 'referred', 'resolved'].includes(status)) return { nextState: state, error: 'target' };
  // Verification records are oversight only: no operator outcome, whatever their source.
  if (matter.tabs.includes('verification')) return { nextState: state, error: 'target' };
  if (TRUST_STATUSES[matter.status].closed || matter.status === status) return { nextState: state, error: 'unchanged' };
  const outcomes = state.trustDemo?.outcomes ?? {};
  return {
    targetLabel: matter.subject.en,
    previous: matter.status,
    nextState: {
      ...state,
      trustDemo: {
        outcomes: {
          ...outcomes,
          [ref]: [...(outcomes[ref] ?? []), { status, note: note.trim(), date: state.currentReferenceDate, actor }],
        },
      },
    },
  };
}
