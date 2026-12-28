import { isAccountActive } from './evaluation';
import { CREATION_OWNER, updateQualification } from './passportCreation';
import { qualificationStanding, requestQualificationVerification, type QualificationStanding, type DeclaredQualificationInput } from './academic';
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
  /** Date of award, where known. */
  date: string;
  startDate: string;
  endDate: string;
  studyStatus: DraftQualification['status'];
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
        startDate: c.startDate ?? draft?.startDate ?? '', endDate: c.endDate ?? draft?.endDate ?? '', studyStatus: c.studyStatus ?? draft?.status ?? 'completed',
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
      issuerOrgId: q.institutionId ?? findOrganisationByName(state.organisations, q.institutionName)?.id, date: q.awardDate ?? '',
      startDate: q.startDate, endDate: q.endDate, studyStatus: q.status,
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
      issuedDate: item.date, startDate: item.startDate, endDate: item.endDate, studyStatus: item.studyStatus, authenticity: 'self_uploaded', validity: 'unknown', visibility: item.visibility,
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

/** Edits a guided-creation entry from the consolidated list, keeping what that form does not ask. */
export function updateListedEntry(state: DemoState, id: string, input: DeclaredQualificationInput): { nextState: DemoState; error?: string } {
  const before = state.passportDraft?.qualifications.find((q) => q.id === id);
  if (!before || !isAccountActive(state, CREATION_OWNER) || state.passportDraft?.ownerId !== CREATION_OWNER) return { nextState: state, error: 'credential_request_not_found' };
  const sameType = input.kind === before.kind || (before.kind === 'short_course' && input.kind === 'certificate');
  // The form asks for no study period on a professional entry, so what is stored stays.
  const asked = input.kind !== 'professional';
  const res = updateQualification(state, id, {
    kind: sameType ? before.kind : (input.kind as DraftQualification['kind']),
    institutionId: input.institutionName.trim() === before.institutionName ? before.institutionId : undefined,
    institutionName: input.institutionName, title: input.title, field: input.field ?? before.field, skills: before.skills,
    startDate: asked ? (input.startDate ?? '') : before.startDate, endDate: input.ongoing ? '' : asked ? (input.endDate ?? '') : before.endDate || input.awardedDate.slice(0, 7), awardDate: input.awardedDate,
    status: input.ongoing ? 'in_progress' : before.status === 'in_progress' ? 'completed' : before.status,
  });
  return res.errors ? { nextState: state, error: res.errors.endDate === 'dateOrder' || res.errors.awardDate ? 'study_dates_order' : 'academic_record_fields_required' } : { nextState: res.nextState };
}
