import type { DemoState, PersonaId } from './types';

export type StaffRole = 'admin' | 'support' | 'commercial';
export type StaffId = 'operator-support' | 'operator-commercial';
export type CaseStatus = 'open' | 'investigating' | 'resolved';
export interface ExtendedOperations {
  staff: { id: StaffId; role: StaffRole; enabled: boolean }[];
  cases: { id: string; titleEn: string; titleFr: string; status: CaseStatus; personId: Exclude<PersonaId, 'visitor'> }[];
  commercialRequests: { id: string; offerId: string; organisationId: string; status: 'pending' | 'approved' | 'declined' }[];
  partnerOnboardingPaused: boolean;
}

export const isOperatorPersona = (id: PersonaId) => id === 'operator' || id === 'operator-support' || id === 'operator-commercial';

export function getExtendedOperations(state: DemoState): ExtendedOperations {
  return state.operatorOps?.extended ?? {
    staff: [
      { id: 'operator-support', role: 'support', enabled: true },
      { id: 'operator-commercial', role: 'commercial', enabled: true },
    ],
    cases: [
      { id: 'SUP-001', titleEn: 'Account access recovery request', titleFr: 'Demande de récupération de compte', status: 'open', personId: 'grace' },
      { id: 'SUP-002', titleEn: 'Verification clarification dispute', titleFr: 'Contestation d’une clarification', status: 'investigating', personId: 'aline' },
    ],
    commercialRequests: [
      { id: 'COM-001', offerId: 'enterprise', organisationId: 'org-northfield', status: 'pending' },
    ],
    partnerOnboardingPaused: false,
  };
}

export function operatorRole(state: DemoState, actor: PersonaId): StaffRole | null {
  if (actor === 'operator') return 'admin';
  return getExtendedOperations(state).staff.find(s => s.id === actor && s.enabled)?.role ?? null;
}

export type ExtendedCommand =
  | { kind: 'staff'; id: StaffId; role: StaffRole; enabled: boolean; reason: string }
  | { kind: 'case'; id: string; status: CaseStatus; reason: string }
  | { kind: 'commercial'; id: string; status: 'approved' | 'declined'; reason: string }
  | { kind: 'configuration'; paused: boolean; reason: string }
  | { kind: 'representative'; id: string; verify: boolean; issue: boolean; reason: string }
  | { kind: 'organisation'; id: string; decision: 'approved' | 'declined'; reason: string };

export function applyExtendedCommand(state: DemoState, actor: PersonaId, command: ExtendedCommand):
  { nextState: DemoState; error?: string; target?: string } {
  const role = state.operatorOps?.suspended.includes(actor as Exclude<PersonaId, 'visitor'>) ? null : operatorRole(state, actor);
  const permitted = role === 'admin' || (role === 'support' && command.kind === 'case') ||
    (role === 'commercial' && command.kind === 'commercial');
  if (!permitted) return { nextState: state, error: 'denied' };
  if (!command.reason.trim()) return { nextState: state, error: 'reason' };
  const ext = getExtendedOperations(state);
  let next = { ...ext };
  let updated = state;
  let target = '';
  if (command.kind === 'staff') {
    if (!ext.staff.some(s => s.id === command.id) || !['admin','support','commercial'].includes(command.role)) return { nextState: state, error: 'target' };
    target = command.id;
    next.staff = ext.staff.map(s => s.id === command.id ? { ...s, role: command.role, enabled: command.enabled } : s);
  } else if (command.kind === 'case') {
    if (!ext.cases.some(c => c.id === command.id) || !['open','investigating','resolved'].includes(command.status)) return { nextState: state, error: 'target' };
    target = command.id;
    next.cases = ext.cases.map(c => c.id === command.id ? { ...c, status: command.status } : c);
  } else if (command.kind === 'commercial') {
    if (!ext.commercialRequests.some(c => c.id === command.id && c.status === 'pending') || !['approved','declined'].includes(command.status)) return { nextState: state, error: 'target' };
    target = command.id;
    next.commercialRequests = ext.commercialRequests.map(c => c.id === command.id ? { ...c, status: command.status } : c);
  } else if (command.kind === 'configuration') {
    target = 'partner-onboarding';
    next.partnerOnboardingPaused = command.paused;
  } else if (command.kind === 'representative') {
    const org = state.organisations.find(o => o.id === command.id && o.claimStatus === 'approved' && !o.isPartnerWorkspace);
    const person = org?.claimSubmittedBy && state.people[org.claimSubmittedBy];
    if (!org || !person || isOperatorPersona(person.id) || !org.claimEvidenceNote?.trim() ||
      org.representatives.some(r => r.personId === person.id) || (!command.verify && !command.issue))
      return { nextState: state, error: 'target' };
    target = org.id;
    updated = { ...state, organisations: state.organisations.map(o => o.id === org.id ? {
      ...o, representatives: [...o.representatives, {
        personId: person.id, personName: person.fullName, roleTitle: 'Delegated representative',
        authorityStatus: 'active' as const, canVerifyRecords: command.verify, canIssueOffers: command.issue,
        canManageRepresentatives: false, scopeNote: 'Synthetic operator-reviewed delegation',
        updatedAt: state.currentReferenceDate,
      }]
    } : o) };
  } else {
    const org = state.organisations.find(o => o.id === command.id && o.claimStatus === 'under_review' && !o.isPartnerWorkspace);
    if (!org || !org.claimEvidenceNote?.trim() || !['approved','declined'].includes(command.decision)) return { nextState: state, error: 'target' };
    target = org.id;
    // Claim approval establishes the directory status only. Representatives retain separate authority.
    updated = { ...state, organisations: state.organisations.map(o => o.id === org.id
      ? { ...o, claimStatus: command.decision, claimDeclineReason: command.decision === 'declined' ? command.reason.trim() : undefined } : o) };
  }
  return { nextState: { ...updated, operatorOps: { ...state.operatorOps!, extended: next } }, target };
}
