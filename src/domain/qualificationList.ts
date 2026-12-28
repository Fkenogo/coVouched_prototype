import { qualificationStanding, requestQualificationVerification, type QualificationStanding } from './academic';
import type { AcademicKind } from './academicTypes';
import { findOrganisationByName } from './personalWorkspace';
import { qualificationTrust } from './trustStatus';
import { Credential, DemoState, DraftQualification, PersonaId, VisibilityLevel } from './types';

/**
 * One presentation of a person's qualifications over the two existing stores (institution credentials
 * and guided-creation entries), matched by id. No data is migrated; engineering must reconcile them.
 */
type Holder = Exclude<PersonaId, 'visitor'>;

export type QualificationCategory = 'academic' | 'professional' | 'unrecorded';

export interface QualificationItem {
  id: string;
  title: string;
  institutionName: string;
  issuerOrgId?: string;
  date: string;
  kind?: AcademicKind | DraftQualification['kind'];
  category: QualificationCategory;
  standing: QualificationStanding;
  /** Whether the record still holds. A confirmation says nothing once revoked or expired. */
  validity?: Credential['validity'];
  visibility: VisibilityLevel;
  credential?: Credential;
  draft?: DraftQualification;
}

/** From the recorded type only. A title never decides it. */
const categoryOf = (kind: QualificationItem['kind']): QualificationCategory =>
  kind === undefined ? 'unrecorded' : kind === 'professional' ? 'professional' : 'academic';

const draftOf = (state: DemoState, owner: Holder) =>
  state.passportDraft?.ownerId === owner ? state.passportDraft : undefined;

export function qualificationList(state: DemoState, owner: Holder): QualificationItem[] {
  const drafts = draftOf(state, owner)?.qualifications ?? [];
  const items: QualificationItem[] = state.credentials
    .filter((c) => c.ownerId === owner)
    .map((c) => {
      const draft = drafts.find((q) => q.id === c.id);
      const kind = c.kind ?? draft?.kind;
      return {
        id: c.id, title: c.title, institutionName: c.issuerName, issuerOrgId: c.issuerOrgId, date: c.issuedDate,
        kind, category: categoryOf(kind), standing: qualificationStanding(state, c), visibility: c.visibility,
        validity: c.validity !== 'revoked' && c.expiryDate && c.expiryDate < state.currentReferenceDate ? 'expired' : c.validity,
        credential: c, draft,
      };
    });
  for (const q of drafts) {
    if (items.some((i) => i.id === q.id)) continue;
    const reviewed = qualificationTrust(state, q.id).trust === 'certificate_verified';
    items.push({
      id: q.id, title: q.title, institutionName: q.institutionName,
      issuerOrgId: q.institutionId ?? findOrganisationByName(state.organisations, q.institutionName)?.id, date: q.endDate,
      kind: q.kind, category: categoryOf(q.kind), standing: reviewed ? 'institution_confirmed' : 'declared',
      visibility: q.visibility, draft: q,
    });
  }
  return items;
}

/** Only a registered, approved academic institution can answer a confirmation request. */
export const canConfirm = (state: DemoState, orgId?: string): boolean =>
  state.organisations.some((o) => o.id === orgId && o.workspaceType === 'academic' && o.claimStatus === 'approved');

/** Records held as credentials that the holder has published, beyond the guided-creation entries. */
export function publishedCredentials(state: DemoState, owner: Holder): QualificationItem[] {
  return qualificationList(state, owner).filter((i) => i.credential && !i.draft && i.visibility === 'public');
}

export function setQualificationVisibility(state: DemoState, owner: Holder, id: string, visibility: VisibilityLevel): DemoState {
  const item = qualificationList(state, owner).find((i) => i.id === id);
  if (!item) return state;
  const draft = draftOf(state, owner);
  return {
    ...state,
    credentials: state.credentials.map((c) => (c.id === id && c.ownerId === owner ? { ...c, visibility } : c)),
    ...(draft && item.draft
      ? { passportDraft: { ...draft, qualifications: draft.qualifications.map((q) => (q.id === id ? { ...q, visibility } : q)) } }
      : {}),
  };
}

/** Asks the awarding institution to confirm. A guided-creation entry gets its credential record first, under the same id. */
export function requestConfirmation(state: DemoState, owner: Holder, id: string, orgId: string, note = '') {
  const item = qualificationList(state, owner).find((i) => i.id === id);
  let next = state;
  if (item?.draft && !item.credential) {
    const credential: Credential = {
      id, ownerId: owner, title: item.title, issuerName: item.institutionName, issuerOrgId: item.issuerOrgId,
      issuedDate: item.date, authenticity: 'self_uploaded', validity: 'unknown', visibility: item.visibility,
      kind: item.draft.kind === 'short_course' ? 'certificate' : item.draft.kind,
    };
    next = { ...state, credentials: [...state.credentials, credential] };
  }
  const res = requestQualificationVerification(next, owner, id, orgId, note);
  return res.error ? { ...res, nextState: state } : res;
}

/** Records that the holder wants this institution invited. No message is sent and no authority follows. */
export function inviteInstitution(state: DemoState, owner: Holder, id: string): DemoState {
  const item = qualificationList(state, owner).find((i) => i.id === id);
  const invites = state.institutionInvites ?? [];
  if (!item || canConfirm(state, item.issuerOrgId) || invites.some((i) => i.qualificationId === id)) return state;
  return {
    ...state,
    institutionInvites: [
      ...invites,
      { qualificationId: id, ownerId: owner, institutionName: item.institutionName, status: 'recorded_not_sent', at: state.currentReferenceDate },
    ],
  };
}
