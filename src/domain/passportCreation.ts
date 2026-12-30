import { getAcademicState } from './academic';
import { hasOrgVerificationAuthority, withinAwardAuthority } from './orgAuthority';
import { getActiveVersion, resolveEffectiveEvidence } from './evidence';
import { contributionFields } from './contribution';
import { findOrganisationByName, normaliseOrgName } from './personalWorkspace';
import { removeWorkRecord } from './onboarding';
import { addWorkRecord, editWorkRecord, WorkRecordInput } from './transitions';
import { hasInstitutionalPermission } from './institutional';
import { hasSkill, sameSkill, uniqueSkills } from './skills';
import { PHOTO_FIXTURES } from './photoFixtures';
import { recordTrust, qualificationTrust, CONFIRMED_STATUSES } from './trustStatus';
import {
  Credential,
  CertificateReview,
  Country,
  CreationStep,
  DemoState,
  ItemKind,
  PassportField,
  VisibilityLevel,
  DraftEvidence,
  DraftLanguage,
  DraftProfile,
  DraftQualification,
  EvidenceKind,
  LanguageProficiency,
  Organisation,
  PassportDraft,
  PersonaId,
  QualificationKind,
  QualificationStatus,
  WorkRecord,
} from './types';

/**
 * Guided Work Passport creation: draft persistence, validation, duplicate control, evidence
 * association and activation. Everything here is synthetic prototype logic. Nothing is uploaded,
 * sent or published until the owner makes an explicit activation choice.
 */

export const CREATION_OWNER = 'jeanne' as const;
export const CREATION_STEPS: CreationStep[] = [
  'profile',
  'experience',
  'education',
  'review',
];
export const CREATION_COUNTRIES: Country[] = ['Uganda', 'Kenya', 'Rwanda', 'Burundi'];
export const QUALIFICATION_KINDS: QualificationKind[] = [
  'degree',
  'diploma',
  'professional',
  'certificate',
  'short_course',
  'other',
];
export const QUALIFICATION_STATUSES: QualificationStatus[] = ['completed', 'in_progress', 'incomplete'];
export const LANGUAGE_LEVELS: LanguageProficiency[] = [
  'basic',
  'conversational',
  'professional',
  'fluent',
  'native',
];
export const EVIDENCE_KINDS: EvidenceKind[] = [
  'certificate',
  'reference_letter',
  'completion_document',
  'portfolio_link',
];

/** Fictional attachments. Choosing one only records a label. No file is read or uploaded. */
export const SAMPLE_EVIDENCE_FILES: { id: string; label: string; kind: Exclude<EvidenceKind, 'portfolio_link'> }[] = [
  { id: 'sample-cert', label: 'sample-certificate.pdf (fictional)', kind: 'certificate' },
  { id: 'sample-ref', label: 'sample-reference-letter.pdf (fictional)', kind: 'reference_letter' },
  { id: 'sample-completion', label: 'sample-project-completion.pdf (fictional)', kind: 'completion_document' },
  { id: 'sample-diploma', label: 'sample-diploma-scan.pdf (fictional)', kind: 'certificate' },
];

/** Recommended defaults. Telephone and date of birth start private. */
export const DEFAULT_FIELDS: Record<PassportField, VisibilityLevel> = {
  headline: 'public',
  location: 'public',
  summary: 'public',
  photo: 'public',
  skills: 'public',
  telephone: 'private',
  dob: 'private',
};

export type FieldErrors = Record<string, string>;

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

/** YYYY-MM, or YYYY when the month is unknown. A month is never invented. */
const isPartialDate = (v: string) => /^\d{4}(-(0[1-9]|1[0-2]))?$/.test(v);

/** True when `end` is certainly before `start`. An unknown month never counts against the owner. */
export function endsBeforeStart(start: string, end: string): boolean {
  const n = Math.min(start.length, end.length);
  return end.slice(0, n) < start.slice(0, n);
}

function isRealDate(v: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/* ------------------------------------------------------------------ Draft lifecycle */

export function initialPassportDraft(state: DemoState): PassportDraft {
  const person = state.people[CREATION_OWNER];
  const registered = !!state.registrant;
  return {
    ownerId: CREATION_OWNER,
    profile: {
      headline: registered ? '' : person.headlineEn,
      country: registered ? '' : person.country,
      city: registered ? '' : person.city,
      summary: registered ? '' : person.bioEn,
      preferredLanguage: state.language,
      telephone: '',
      dateOfBirth: '',
      dobDisplay: 'full',
      photoId: '',
    },
    skills: registered ? [] : [...person.skills],
    qualifications: [],
    languages: [],
    evidence: [],
    certificateReviews: [],
    fields: { ...DEFAULT_FIELDS },
    publishMode: 'public',
    hiddenItems: [],
    currentStep: 'profile',
    visited: ['profile'],
    skipped: [],
    savedAt: state.currentReferenceDate,
  };
}

/** Retired steps resume at Review. Their content (evidence, languages, skills) stays in the draft. */
function migrateSteps(draft: PassportDraft): PassportDraft {
  const known = (x: string) => CREATION_STEPS.includes(x as CreationStep);
  if ([draft.currentStep, ...draft.visited, ...draft.skipped].every(known)) return draft;
  return {
    ...draft,
    currentStep: known(draft.currentStep) ? draft.currentStep : 'review',
    visited: draft.visited.filter(known),
    skipped: draft.skipped.filter(known),
  };
}

/** Upgrades a saved draft (older step lists, activation-time choices) without losing anything. */
export function normalisePassportDraft(draft: PassportDraft): PassportDraft {
  if (draft.fields) return migrateSteps(draft);
  const old = draft as PassportDraft & {
    summaryVisibility?: VisibilityLevel;
    skillsVisibility?: VisibilityLevel;
  };
  const { summaryVisibility, skillsVisibility, ...rest } = old;
  const published = !!draft.activatedAs;
  return migrateSteps({
    ...rest,
    profile: { ...draft.profile, dobDisplay: 'full', photoId: '' },
    qualifications: draft.qualifications.map((q) => ({
      ...q,
      startMonthUnknown: false,
      endMonthUnknown: false,
      skills: q.skills ?? [],
    })),
    certificateReviews: [],
    // What was already activated stays exactly as chosen. Unactivated drafts get the defaults.
    fields: published
      ? {
          ...DEFAULT_FIELDS,
          summary: summaryVisibility ?? 'private',
          skills: skillsVisibility ?? 'private',
          headline: 'public',
          location: 'public',
        }
      : { ...DEFAULT_FIELDS },
    publishMode: draft.activatedAs ?? 'public',
    hiddenItems: [],
  });
}

export function ensurePassportDraft(state: DemoState): DemoState {
  if (state.passportDraft && state.passportDraft.ownerId === CREATION_OWNER) {
    const next = normalisePassportDraft(state.passportDraft);
    return next === state.passportDraft ? state : { ...state, passportDraft: next };
  }
  return { ...state, passportDraft: initialPassportDraft(state) };
}

function withDraft(state: DemoState, fn: (d: PassportDraft) => PassportDraft): DemoState {
  const base = ensurePassportDraft(state);
  const draft = fn(base.passportDraft as PassportDraft);
  return { ...base, passportDraft: { ...draft, savedAt: state.currentReferenceDate } };
}

/** Moves to a step, remembering it so the user resumes exactly there. */
export function setCreationStep(state: DemoState, step: CreationStep): DemoState {
  return withDraft(state, (d) => ({
    ...d,
    currentStep: step,
    visited: d.visited.includes(step) ? d.visited : [...d.visited, step],
    skipped: d.skipped.filter((s) => s !== step),
  }));
}

export function markStepSkipped(state: DemoState, step: CreationStep): DemoState {
  return withDraft(state, (d) => ({
    ...d,
    skipped: d.skipped.includes(step) ? d.skipped : [...d.skipped, step],
  }));
}

/** Explicit "Save draft". Progress is also kept on every change. */
export function saveCreationDraft(state: DemoState): DemoState {
  return withDraft(state, (d) => d);
}

/* ------------------------------------------------------------------ Step 1: profile */

export function validateProfile(profile: DraftProfile, referenceDate: string): FieldErrors {
  const e: FieldErrors = {};
  const headline = profile.headline.trim();
  if (!headline) e.headline = 'headlineRequired';
  else if (headline.length < 5) e.headline = 'headlineShort';
  else if (headline.length > 120) e.headline = 'headlineLong';
  if (!profile.country || !CREATION_COUNTRIES.includes(profile.country as Country)) e.country = 'countryRequired';
  if (!profile.city.trim()) e.city = 'cityRequired';
  if (profile.summary.length > 500) e.summary = 'summaryLong';
  const tel = profile.telephone.trim();
  if (tel) {
    const digits = tel.replace(/\D/g, '');
    if (!/^\+?[\d\s().-]+$/.test(tel) || digits.length < 7 || digits.length > 15) e.telephone = 'telephoneInvalid';
  }
  const dob = profile.dateOfBirth.trim();
  if (dob) {
    if (dob.split('-').length === 3 && dob.split('-').some((part) => !part)) e.dateOfBirth = 'dobIncomplete';
    else if (!isRealDate(dob)) e.dateOfBirth = 'dobInvalid';
    else if (dob > referenceDate) e.dateOfBirth = 'dobFuture';
    else {
      const ref = new Date(`${referenceDate}T00:00:00Z`);
      const b = new Date(`${dob}T00:00:00Z`);
      let age = ref.getUTCFullYear() - b.getUTCFullYear();
      const m = ref.getUTCMonth() - b.getUTCMonth();
      if (m < 0 || (m === 0 && ref.getUTCDate() < b.getUTCDate())) age -= 1;
      if (age < 16) e.dateOfBirth = 'dobTooYoung';
    }
  }
  return e;
}

/**
 * Stores the profile in the draft and mirrors it into the person record. Mirrored values stay
 * private until the owner activates publicly: telephone and date of birth never leave the owner.
 */
export function updateDraftProfile(state: DemoState, patch: Partial<DraftProfile>): DemoState {
  const next = withDraft(state, (d) => ({ ...d, profile: { ...d.profile, ...patch } }));
  const profile = (next.passportDraft as PassportDraft).profile;
  const person = next.people[CREATION_OWNER];
  const headline = profile.headline.trim();
  return {
    ...next,
    people: {
      ...next.people,
      [CREATION_OWNER]: {
        ...person,
        headlineEn: headline || person.headlineEn,
        headlineFr: headline || person.headlineFr,
        bioEn: profile.summary.trim(),
        bioFr: profile.summary.trim(),
        country: (CREATION_COUNTRIES.includes(profile.country as Country) ? profile.country : person.country) as Country,
        city: profile.city.trim() || person.city,
        privatePhone: profile.telephone.trim(),
      },
    },
  };
}

/* ------------------------------------------------------------------ Directory reuse */

export function ensureOrganisation(
  state: DemoState,
  name: string,
  id: string | undefined,
  country: Country,
  city: string
): { organisations: Organisation[]; orgId?: string } {
  const trimmed = name.trim();
  // A picked id counts only while it still matches the written name, so identity and wording cannot diverge.
  // A name that normalises to nothing (punctuation or a legal suffix only) must match exactly.
  const sameName = (other: string) => (normaliseOrgName(trimmed) ? normaliseOrgName(other) === normaliseOrgName(trimmed) : other.trim().normalize() === trimmed.normalize());
  if (id && state.organisations.some((o) => o.id === id && sameName(o.name))) return { organisations: state.organisations, orgId: id };
  if (!trimmed) return { organisations: state.organisations };
  const existing = findOrganisationByName(state.organisations, trimmed);
  if (existing) return { organisations: state.organisations, orgId: existing.id };
  const created: Organisation = {
    id: makeId('org'),
    name: trimmed,
    typeEn: 'Unclaimed Directory Entry',
    typeFr: 'Entrée d’annuaire non revendiquée',
    country,
    city: city || country,
    claimStatus: 'unclaimed',
    representatives: [],
  };
  return { organisations: [...state.organisations, created], orgId: created.id };
}

/* ------------------------------------------------------------------ Step 2: work and projects */

const forceDraft = (input: WorkRecordInput): WorkRecordInput => ({ ...input, visibility: 'private' });

export function findDuplicateWorkRecord(
  state: DemoState,
  ownerId: Exclude<PersonaId, 'visitor'>,
  input: Pick<WorkRecordInput, 'roleTitle' | 'organisationName' | 'startDate'>,
  excludeId?: string
): WorkRecord | undefined {
  const key = (role: string, org: string, start: string) =>
    `${norm(role)}|${normaliseOrgName(org)}|${start}`;
  const target = key(input.roleTitle, input.organisationName, input.startDate);
  return state.workRecords.find((r) => {
    if (r.ownerId !== ownerId || r.id === excludeId) return false;
    const v = getActiveVersion(r);
    return key(v.roleTitle, v.organisationName, v.startDate) === target;
  });
}

/** Adds a private draft record unless an identical one exists, so going back never duplicates. */
export function addDraftWorkRecord(
  state: DemoState,
  ownerId: Exclude<PersonaId, 'visitor'>,
  input: WorkRecordInput,
  origin: WorkRecord['sourceOrigin'] = 'manual'
): { nextState: DemoState; added: boolean } {
  if (findDuplicateWorkRecord(state, ownerId, input)) return { nextState: state, added: false };
  return {
    nextState: addWorkRecord(ensurePassportDraft(state), ownerId, forceDraft(input), origin, false),
    added: true,
  };
}

/** Saves reviewed CV records as private drafts and skips ones already present. */
export function importCvRecords(
  state: DemoState,
  ownerId: Exclude<PersonaId, 'visitor'>,
  inputs: WorkRecordInput[],
  headline?: string
): { nextState: DemoState; added: number; skipped: number } {
  let next = ensurePassportDraft(state);
  let added = 0;
  let skipped = 0;
  for (const input of inputs) {
    const res = addDraftWorkRecord(next, ownerId, input, 'cv_import');
    next = res.nextState;
    if (res.added) added += 1;
    else skipped += 1;
  }
  // The extracted headline only fills an empty headline. It never overwrites what the user typed.
  const draft = next.passportDraft as PassportDraft;
  if (headline && !draft.profile.headline.trim()) next = updateDraftProfile(next, { headline });
  return { nextState: next, added, skipped };
}

export function updateDraftWorkRecord(
  state: DemoState,
  recordId: string,
  input: WorkRecordInput
): { nextState: DemoState; duplicate?: boolean } {
  const record = state.workRecords.find((r) => r.id === recordId);
  if (!record) return { nextState: state };
  const clean = forceDraft(input);
  if (findDuplicateWorkRecord(state, record.ownerId, clean, recordId)) {
    return { nextState: state, duplicate: true };
  }
  const hasActivity =
    state.attestations.some((a) => a.recordId === recordId) ||
    state.invitations.some((i) => i.recordId === recordId);
  if (hasActivity) return { nextState: editWorkRecord(state, recordId, clean).nextState };

  const active = getActiveVersion(record);
  const { organisations, orgId } = ensureOrganisation(
    state,
    clean.organisationName,
    clean.organisationId,
    clean.country,
    clean.location
  );
  return {
    nextState: {
      ...state,
      organisations,
      workRecords: state.workRecords.map((r) =>
        r.id !== recordId
          ? r
          : {
              ...r,
              versions: r.versions.map((v) =>
                v.versionId === active.versionId
                  ? {
                      ...v,
                      engagementType: clean.engagementType,
                      organisationId: orgId,
                      organisationName: clean.organisationName.trim(),
                      roleTitle: clean.roleTitle.trim(),
                      startDate: clean.startDate,
                      endDate: clean.isOngoing ? undefined : clean.endDate,
                      isOngoing: clean.isOngoing,
                      location: clean.location.trim() || clean.country,
                      country: clean.country,
                      sector: clean.sector.trim() || v.sector,
                      description: clean.description.trim(),
                      skills: clean.skills,
                      ...contributionFields(clean),
                    }
                  : v
              ),
            }
      ),
    },
  };
}

/** Removes a draft record and any evidence linked to it. Records with verification activity stay. */
export function removeDraftWorkRecord(
  state: DemoState,
  recordId: string
): { nextState: DemoState; error?: 'record_has_verification' | 'not_found' } {
  const res = removeWorkRecord(state, recordId);
  if (res.error) return { nextState: state, error: res.error };
  return {
    nextState: withDraft(res.nextState, (d) => ({
      ...d,
      evidence: d.evidence.filter((e) => !(e.linkedType === 'work_record' && e.linkedId === recordId)),
    })),
  };
}

/* ------------------------------------------------------------------ Step 3: education */

export interface QualificationInput {
  kind: QualificationKind;
  institutionId?: string;
  institutionName: string;
  title: string;
  field: string;
  startDate: string;
  endDate: string;
  status: QualificationStatus;
  awardDate?: string;
  skills?: string[];
}

/** Blank, or a full date that does not fall before the study began. */
export const awardDateValid = (awardDate = '', startDate = ''): boolean =>
  !awardDate || (/^\d{4}-\d{2}-\d{2}$/.test(awardDate) && awardDate.slice(0, startDate.length) >= startDate);

/** Whether an end of study is earlier than its start. Either may be year-only. */
export const studyEndsBeforeStart = (start: string, end: string): boolean =>
  Boolean(start && end && isPartialDate(start) && isPartialDate(end) && endsBeforeStart(start, end));

export function validateQualification(input: QualificationInput): FieldErrors {
  const e: FieldErrors = {};
  if (!QUALIFICATION_KINDS.includes(input.kind)) e.kind = 'kindRequired';
  if (!input.institutionName.trim()) e.institutionName = 'institutionRequired';
  if (!input.title.trim()) e.title = 'qualificationRequired';
  if ((input.kind === 'degree' || input.kind === 'diploma') && !input.field.trim()) e.field = 'fieldRequired';
  if (input.startDate && !isPartialDate(input.startDate)) e.startDate = 'monthInvalid';
  if (input.endDate && !isPartialDate(input.endDate)) e.endDate = 'monthInvalid';
  if (!e.endDate && input.status === 'completed' && !input.endDate) e.endDate = 'completionRequired';
  if (!e.startDate && !e.endDate && input.startDate && input.endDate && endsBeforeStart(input.startDate, input.endDate)) {
    e.endDate = 'dateOrder';
  }
  if (input.status !== 'in_progress' && !awardDateValid(input.awardDate, input.startDate)) e.awardDate = 'dateOrder';
  return e;
}

/** Stored form of the input. Ongoing studies carry no completion date. */
function qualificationDates(input: QualificationInput) {
  const endDate = input.status === 'in_progress' ? '' : input.endDate;
  return {
    startDate: input.startDate,
    endDate,
    awardDate: input.status === 'in_progress' ? '' : (input.awardDate ?? ''),
    startMonthUnknown: input.startDate.length === 4,
    endMonthUnknown: endDate.length === 4,
  };
}

function qualificationKey(q: Pick<QualificationInput, 'kind' | 'institutionName' | 'title'>) {
  return `${q.kind}|${normaliseOrgName(q.institutionName)}|${norm(q.title)}`;
}

export function addQualification(
  state: DemoState,
  input: QualificationInput
): { nextState: DemoState; errors?: FieldErrors } {
  const errors = validateQualification(input);
  const base = ensurePassportDraft(state);
  const draft = base.passportDraft as PassportDraft;
  if (!Object.keys(errors).length && draft.qualifications.some((q) => qualificationKey(q) === qualificationKey(input))) {
    errors.title = 'duplicate';
  }
  if (Object.keys(errors).length) return { nextState: state, errors };
  const profileCountry = (draft.profile.country || 'Burundi') as Country;
  const { organisations, orgId } = ensureOrganisation(
    base,
    input.institutionName,
    input.institutionId,
    profileCountry,
    draft.profile.city
  );
  const qualification: DraftQualification = {
    id: makeId('q'),
    kind: input.kind,
    institutionId: orgId,
    institutionName: input.institutionName.trim(),
    title: input.title.trim(),
    field: input.field.trim(),
    ...qualificationDates(input),
    status: input.status,
    skills: uniqueSkills(input.skills ?? []),
    visibility: 'private',
  };
  return {
    nextState: withDraft({ ...base, organisations }, (d) => ({
      ...d,
      qualifications: [...d.qualifications, qualification],
    })),
  };
}

export function updateQualification(
  state: DemoState,
  id: string,
  input: QualificationInput
): { nextState: DemoState; errors?: FieldErrors } {
  const base = ensurePassportDraft(state);
  const draft = base.passportDraft as PassportDraft;
  const errors = validateQualification(input);
  if (
    !Object.keys(errors).length &&
    draft.qualifications.some((q) => q.id !== id && qualificationKey(q) === qualificationKey(input))
  ) {
    errors.title = 'duplicate';
  }
  if (Object.keys(errors).length) return { nextState: state, errors };
  const { organisations, orgId } = ensureOrganisation(
    base,
    input.institutionName,
    input.institutionId,
    (draft.profile.country || 'Burundi') as Country,
    draft.profile.city
  );
  const before = draft.qualifications.find((q) => q.id === id);
  if (!before) return { nextState: state };
  const after: DraftQualification = {
    ...before,
    kind: input.kind,
    institutionId: orgId,
    institutionName: input.institutionName.trim(),
    title: input.title.trim(),
    field: input.field.trim(),
    ...qualificationDates(input),
    status: input.status,
    skills: uniqueSkills(input.skills ?? before.skills ?? []),
  };
  // A review covered the earlier claim. A material change needs a fresh one.
  const material = (['kind', 'institutionId', 'institutionName', 'title', 'field', 'startDate', 'endDate', 'awardDate', 'status'] as const).some(
    (k) => (before[k] ?? '') !== (after[k] ?? '')
  );
  // An institution's record is not the holder's to rewrite: the edited entry becomes a separate, unconfirmed claim.
  const nextId = material && heldByInstitution(base, id) ? `${id}-edit-${Math.random().toString(36).slice(2, 8)}` : id;
  const edited = withDraft({ ...base, organisations }, (d) => ({
    ...d,
    evidence: d.evidence.map((e) => (e.linkedType === 'qualification' && e.linkedId === id ? { ...e, linkedId: nextId } : e)),
    hiddenItems: d.hiddenItems.map((x) => (x === id ? nextId : x)),
    qualifications: d.qualifications.map((q) => (q.id === id ? { ...after, id: nextId } : q)),
    certificateReviews: material ? withdrawReviews(d.certificateReviews, (r) => r.qualificationId === id) : d.certificateReviews,
  }));
  const uninvited = withoutInvites(edited, id);
  if (!material) return { nextState: edited };
  // The detached record stops being published; the holder can publish it again from the list.
  if (nextId !== id) return { nextState: withCopy(uninvited, id, (c) => ({ ...c, visibility: 'private' })) };
  // A copy sent to an institution described the earlier claim: restate it, unconfirmed, and drop its requests.
  return {
    nextState: withoutRequests(
      withCopy(uninvited, id, (c) => ({
        ...c, title: after.title, issuerName: after.institutionName, issuerOrgId: orgId, issuedDate: after.awardDate ?? '', startDate: after.startDate, endDate: after.endDate, studyStatus: after.status,
        kind: after.kind === 'short_course' ? 'certificate' : after.kind, authenticity: 'self_uploaded', validity: 'unknown',
      })),
      id
    ),
  };
}

/** A qualification sent for confirmation has a credential copy under the same id; changes must reach it. */
const withCopy = (state: DemoState, id: string, change: (c: Credential) => Credential): DemoState => ({
  ...state,
  credentials: state.credentials.map((c) => (c.id === id && c.ownerId === CREATION_OWNER ? change(c) : c)),
});

const withoutRequests = (state: DemoState, id: string): DemoState =>
  state.institutional
    ? { ...state, institutional: { ...state.institutional, credentialRequests: state.institutional.credentialRequests.filter((r) => r.credentialId !== id) } }
    : state;

const withoutInvites = (state: DemoState, id: string): DemoState =>
  state.institutionInvites ? { ...state, institutionInvites: state.institutionInvites.filter((i) => i.qualificationId !== id) } : state;

/** True once an institution's own record stands behind the credential. */
const heldByInstitution = (state: DemoState, id: string): boolean =>
  getAcademicState(state).records.some((r) => r.credentialId === id) ||
  state.credentials.some((c) => c.id === id && c.authenticity === 'issuer_signed');

export function removeQualification(state: DemoState, id: string): DemoState {
  // The institution's record stays, private, so removing an entry never leaves it published.
  const trimmed = heldByInstitution(state, id)
    ? withCopy(withoutInvites(state, id), id, (c) => ({ ...c, visibility: 'private' }))
    : withoutRequests(
        { ...withoutInvites(state, id), credentials: state.credentials.filter((c) => !(c.id === id && c.ownerId === CREATION_OWNER)) },
        id
      );
  return withDraft(trimmed, (d) => ({
    ...d,
    qualifications: d.qualifications.filter((q) => q.id !== id),
    evidence: d.evidence.filter((e) => !(e.linkedType === 'qualification' && e.linkedId === id)),
    certificateReviews: d.certificateReviews.filter((r) => r.qualificationId !== id),
  }));
}

/* ------------------------------------------------------------------ Step 4: skills and languages */

export function addDraftSkill(state: DemoState, raw: string): { nextState: DemoState; error?: string } {
  const skill = raw.trim().replace(/\s+/g, ' ');
  if (!skill) return { nextState: state, error: 'skillRequired' };
  if (skill.length > 60) return { nextState: state, error: 'skillLong' };
  const draft = ensurePassportDraft(state).passportDraft as PassportDraft;
  if (hasSkill(draft.skills, skill)) return { nextState: state, error: 'skillDuplicate' };
  return { nextState: syncSkills(withDraft(state, (d) => ({ ...d, skills: [...d.skills, skill] }))) };
}

/** Removes a skill that is not tied to a record. Records and qualifications keep their own skills. */
export function removeDraftSkill(state: DemoState, skill: string): DemoState {
  return syncSkills(withDraft(state, (d) => ({ ...d, skills: d.skills.filter((s) => !sameSkill(s, skill)) })));
}

/** Moves a standalone skill from an earlier draft onto one record or qualification. */
export function associateStandaloneSkill(
  state: DemoState,
  skill: string,
  kind: 'work_record' | 'qualification',
  id: string
): DemoState {
  const draft = ensurePassportDraft(state).passportDraft as PassportDraft;
  if (!hasSkill(draft.skills, skill)) return state;
  const exists =
    kind === 'work_record'
      ? state.workRecords.some((r) => r.id === id && r.ownerId === CREATION_OWNER)
      : draft.qualifications.some((q) => q.id === id);
  if (!exists) return state;
  const linked =
    kind === 'work_record'
      ? setRecordSkillLink(state, id, skill, true)
      : withDraft(state, (d) => ({
          ...d,
          qualifications: d.qualifications.map((q) =>
            q.id === id ? { ...q, skills: uniqueSkills([...(q.skills ?? []), skill]) } : q
          ),
        }));
  return removeDraftSkill(linked, skill);
}

function syncSkills(state: DemoState): DemoState {
  const draft = state.passportDraft as PassportDraft;
  return {
    ...state,
    people: { ...state.people, [CREATION_OWNER]: { ...state.people[CREATION_OWNER], skills: draft.skills } },
  };
}

/** Associates a profile skill with one work record (or removes the association). */
export function setRecordSkillLink(
  state: DemoState,
  recordId: string,
  skill: string,
  linked: boolean
): DemoState {
  return {
    ...state,
    workRecords: state.workRecords.map((r) => {
      if (r.id !== recordId) return r;
      return {
        ...r,
        versions: r.versions.map((v) => {
          if (v.versionId !== r.activeVersionId) return v;
          const has = hasSkill(v.skills, skill);
          if (linked && !has) return { ...v, skills: [...v.skills, skill] };
          if (!linked && has) return { ...v, skills: v.skills.filter((s) => !sameSkill(s, skill)) };
          return v;
        }),
      };
    }),
  };
}

export function validateLanguage(
  name: string,
  proficiency: string,
  existing: DraftLanguage[],
  selfId?: string
): FieldErrors {
  const e: FieldErrors = {};
  const n = name.trim();
  if (!n) e.name = 'languageRequired';
  else if (n.length > 40) e.name = 'languageLong';
  else if (existing.some((l) => l.id !== selfId && norm(l.name) === norm(n))) e.name = 'languageDuplicate';
  if (!LANGUAGE_LEVELS.includes(proficiency as LanguageProficiency)) e.proficiency = 'proficiencyRequired';
  return e;
}

export function addLanguage(
  state: DemoState,
  name: string,
  proficiency: LanguageProficiency | ''
): { nextState: DemoState; errors?: FieldErrors } {
  const draft = ensurePassportDraft(state).passportDraft as PassportDraft;
  const errors = validateLanguage(name, proficiency, draft.languages);
  if (Object.keys(errors).length) return { nextState: state, errors };
  const lang: DraftLanguage = {
    id: makeId('lang'),
    name: name.trim(),
    proficiency: proficiency as LanguageProficiency,
    visibility: 'private',
  };
  return { nextState: withDraft(state, (d) => ({ ...d, languages: [...d.languages, lang] })) };
}

export function updateLanguage(
  state: DemoState,
  id: string,
  name: string,
  proficiency: LanguageProficiency | ''
): { nextState: DemoState; errors?: FieldErrors } {
  const draft = ensurePassportDraft(state).passportDraft as PassportDraft;
  const errors = validateLanguage(name, proficiency, draft.languages, id);
  if (Object.keys(errors).length) return { nextState: state, errors };
  return {
    nextState: withDraft(state, (d) => ({
      ...d,
      languages: d.languages.map((l) =>
        l.id === id ? { ...l, name: name.trim(), proficiency: proficiency as LanguageProficiency } : l
      ),
    })),
  };
}

export function removeLanguage(state: DemoState, id: string): DemoState {
  return withDraft(state, (d) => ({ ...d, languages: d.languages.filter((l) => l.id !== id) }));
}

/* ------------------------------------------------------------------ Record evidence */

export interface EvidenceInput {
  kind: EvidenceKind;
  name: string;
  fileLabel?: string;
  url?: string;
  linkedType: 'work_record' | 'qualification';
  linkedId: string;
}

const isUrl = (v: string) => /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(v);

/** `replaceId` names the item being replaced, so it does not count as its own duplicate. */
export function validateEvidence(state: DemoState, input: EvidenceInput, replaceId?: string): FieldErrors {
  const e: FieldErrors = {};
  const draft = ensurePassportDraft(state).passportDraft as PassportDraft;
  if (!EVIDENCE_KINDS.includes(input.kind)) e.kind = 'kindRequired';
  if (!input.name.trim()) e.name = 'evidenceNameRequired';
  if (!input.linkedId) e.linkedId = 'evidenceLinkRequired';
  else {
    const exists =
      input.linkedType === 'work_record'
        ? state.workRecords.some((r) => r.id === input.linkedId && r.ownerId === CREATION_OWNER)
        : draft.qualifications.some((q) => q.id === input.linkedId);
    if (!exists) e.linkedId = 'evidenceLinkMissing';
  }
  const url = input.url?.trim() ?? '';
  if (url && !isUrl(url)) e.url = 'urlInvalid';
  if (input.kind === 'portfolio_link') {
    if (!url) e.url = 'urlRequired';
  } else if (input.kind === 'certificate') {
    if (!input.fileLabel && !url) e.fileLabel = 'fileOrUrlRequired';
  } else if (!input.fileLabel) {
    e.fileLabel = 'fileRequired';
  }
  if (
    !Object.keys(e).length &&
    draft.evidence.some(
      (x) =>
        x.id !== replaceId &&
        x.kind === input.kind &&
        x.linkedType === input.linkedType &&
        x.linkedId === input.linkedId &&
        norm(x.name) === norm(input.name)
    )
  ) {
    e.name = 'evidenceDuplicate';
  }
  return e;
}

function evidenceItem(state: DemoState, input: EvidenceInput, id: string): DraftEvidence {
  return {
    id,
    kind: input.kind,
    name: input.name.trim(),
    fileLabel: input.kind === 'portfolio_link' ? undefined : input.fileLabel || undefined,
    url: input.kind === 'portfolio_link' || input.kind === 'certificate' ? input.url?.trim() || undefined : undefined,
    linkedType: input.linkedType,
    linkedId: input.linkedId,
    visibility: 'private',
    simulated: true,
    addedAt: state.currentReferenceDate,
  };
}

export function addEvidence(
  state: DemoState,
  input: EvidenceInput
): { nextState: DemoState; errors?: FieldErrors } {
  const errors = validateEvidence(state, input);
  if (Object.keys(errors).length) return { nextState: state, errors };
  const item = evidenceItem(state, input, makeId('ev'));
  return { nextState: withDraft(state, (d) => ({ ...d, evidence: [...d.evidence, item] })) };
}

/** Replacing a file or URL withdraws any review of the earlier one. */
export function replaceEvidence(
  state: DemoState,
  id: string,
  input: EvidenceInput
): { nextState: DemoState; errors?: FieldErrors } {
  const errors = validateEvidence(state, input, id);
  if (Object.keys(errors).length) return { nextState: state, errors };
  const item = evidenceItem(state, input, id);
  return {
    nextState: withDraft(state, (d) => {
      const before = d.evidence.find((e) => e.id === id);
      const sameDocument =
        before && before.kind === item.kind && before.fileLabel === item.fileLabel && before.url === item.url;
      return {
        ...d,
        evidence: d.evidence.map((e) => (e.id === id ? item : e)),
        certificateReviews: sameDocument
          ? d.certificateReviews
          : withdrawReviews(d.certificateReviews, (r) => r.evidenceId === id),
      };
    }),
  };
}

export function removeEvidence(state: DemoState, id: string): DemoState {
  return withDraft(state, (d) => ({
    ...d,
    evidence: d.evidence.filter((e) => e.id !== id),
    certificateReviews: withdrawReviews(d.certificateReviews, (r) => r.evidenceId === id),
  }));
}

export function evidenceFor(
  state: DemoState,
  linkedType: DraftEvidence['linkedType'],
  linkedId: string
): DraftEvidence[] {
  return (state.passportDraft?.evidence ?? []).filter(
    (e) => e.linkedType === linkedType && e.linkedId === linkedId
  );
}

/* ------------------------------------------------------------------ Authorised certificate review (simulated) */

function withdrawReviews(list: CertificateReview[], match: (r: CertificateReview) => boolean): CertificateReview[] {
  return list.map((r) => (match(r) && r.status !== 'withdrawn' ? { ...r, status: 'withdrawn' as const } : r));
}

/** Organisations that currently have someone authorised to review this qualification. */
export function certificateReviewOrganisations(state: DemoState, awardingOrgId: string | undefined): Organisation[] {
  const people = Object.keys(state.people) as Exclude<PersonaId, 'visitor'>[];
  return state.organisations.filter((o) =>
    withinAwardAuthority(state, o.id, awardingOrgId) &&
    people.some((p) => p !== CREATION_OWNER && hasInstitutionalPermission(state, p, o.id, 'academic.review'))
  );
}

/** The owner shares ONE certificate item with ONE authorised organisation. */
export function requestCertificateReview(
  state: DemoState,
  evidenceId: string,
  orgId: string
): { nextState: DemoState; error?: 'not_found' | 'not_certificate' | 'not_authorised' | 'already_requested' } {
  const draft = ensurePassportDraft(state).passportDraft as PassportDraft;
  const item = draft.evidence.find((e) => e.id === evidenceId);
  if (!item || item.linkedType !== 'qualification') return { nextState: state, error: 'not_found' };
  if (item.kind !== 'certificate') return { nextState: state, error: 'not_certificate' };
  const awardingOrgId = draft.qualifications.find((q) => q.id === item.linkedId)?.institutionId;
  if (!certificateReviewOrganisations(state, awardingOrgId).some((o) => o.id === orgId)) {
    return { nextState: state, error: 'not_authorised' };
  }
  if (draft.certificateReviews.some((r) => r.evidenceId === evidenceId && r.orgId === orgId && r.status === 'pending')) {
    return { nextState: state, error: 'already_requested' };
  }
  const review: CertificateReview = {
    id: makeId('rev'),
    evidenceId,
    qualificationId: item.linkedId,
    orgId,
    requestedAt: state.currentReferenceDate,
    status: 'pending',
  };
  return { nextState: withDraft(state, (d) => ({ ...d, certificateReviews: [...d.certificateReviews, review] })) };
}

/** The owner can stop sharing at any time. A completed outcome from that share stops counting. */
export function withdrawCertificateReview(state: DemoState, reviewId: string): DemoState {
  return withDraft(state, (d) => ({ ...d, certificateReviews: withdrawReviews(d.certificateReviews, (r) => r.id === reviewId) }));
}

export interface SharedCertificate {
  review: CertificateReview;
  ownerName: string;
  orgName: string;
  evidence: DraftEvidence;
  qualification: Pick<DraftQualification, 'title' | 'institutionName' | 'field' | 'startDate' | 'endDate'>;
}

/** Only the items explicitly shared with an organisation the viewer may review for. */
export function certificatesSharedWith(state: DemoState, viewerId: PersonaId): SharedCertificate[] {
  const draft = state.passportDraft;
  if (!draft?.certificateReviews || viewerId === draft.ownerId) return [];
  const out: SharedCertificate[] = [];
  for (const review of draft.certificateReviews) {
    if (review.status === 'withdrawn') continue;
    if (!hasInstitutionalPermission(state, viewerId, review.orgId, 'academic.review')) continue;
    const evidence = draft.evidence.find((e) => e.id === review.evidenceId);
    const q = draft.qualifications.find((x) => x.id === review.qualificationId);
    if (!evidence || !q || !withinAwardAuthority(state, review.orgId, q.institutionId)) continue;
    out.push({
      review,
      ownerName: state.people[draft.ownerId].fullName,
      orgName: state.organisations.find((o) => o.id === review.orgId)?.name ?? '',
      evidence,
      qualification: {
        title: q.title,
        institutionName: q.institutionName,
        field: q.field,
        startDate: q.startDate,
        endDate: q.endDate,
      },
    });
  }
  return out;
}

/** An academic institution confirms as issuer only through an authorised representative. */
export const mayConfirmAsIssuer = (state: DemoState, viewerId: PersonaId, orgId: string) =>
  !state.organisations.some((o) => o.id === orgId && o.workspaceType === 'academic') || (hasOrgVerificationAuthority(state, orgId, viewerId) && hasInstitutionalPermission(state, viewerId, orgId, 'academic.confirm'));

export function recordCertificateReview(
  state: DemoState,
  viewerId: PersonaId,
  reviewId: string,
  result: { method: 'document_review' | 'issuer_confirmation'; outcome: 'confirmed' | 'not_confirmed'; scope: string }
): { nextState: DemoState; error?: 'not_authorised' | 'not_pending' | 'scope_required' } {
  const shared = certificatesSharedWith(state, viewerId).find((s) => s.review.id === reviewId);
  if (!shared || viewerId === 'visitor') return { nextState: state, error: 'not_authorised' };
  if (shared.review.status !== 'pending') return { nextState: state, error: 'not_pending' };
  if (!result.scope.trim()) return { nextState: state, error: 'scope_required' };
  if (result.method === 'issuer_confirmation' && !mayConfirmAsIssuer(state, viewerId, shared.review.orgId)) return { nextState: state, error: 'not_authorised' };
  return {
    nextState: withDraft(state, (d) => ({
      ...d,
      certificateReviews: d.certificateReviews.map((r) =>
        r.id !== reviewId
          ? r
          : {
              ...r,
              status: 'completed' as const,
              reviewerId: viewerId,
              reviewerName: state.people[viewerId].fullName,
              reviewedAt: state.currentReferenceDate,
              method: result.method,
              outcome: result.outcome,
              scope: result.scope.trim(),
            }
      ),
    })),
  };
}

/* ------------------------------------------------------------------ Visibility */

const activePassport = (state: DemoState) =>
  state.passports.find((p) => p.ownerId === CREATION_OWNER && p.status === 'active');

export function setFieldVisibility(state: DemoState, field: PassportField, value: VisibilityLevel): DemoState {
  return withDraft(state, (d) => ({ ...d, fields: { ...d.fields, [field]: value } }));
}

/** Before publication this is the choice to apply; afterwards it is what the passport currently is. */
export function passportVisibilityChoice(state: DemoState): VisibilityLevel {
  return activePassport(state)?.visibility ?? (ensurePassportDraft(state).passportDraft as PassportDraft).publishMode;
}

export function setPassportVisibilityChoice(state: DemoState, value: VisibilityLevel): DemoState {
  if (!activePassport(state)) return withDraft(state, (d) => ({ ...d, publishMode: value }));
  return {
    ...state,
    passports: state.passports.map((p) => (p.ownerId === CREATION_OWNER ? { ...p, visibility: value } : p)),
  };
}

export function itemVisibilityChoice(state: DemoState, kind: ItemKind, id: string): VisibilityLevel {
  const draft = ensurePassportDraft(state).passportDraft as PassportDraft;
  if (!activePassport(state)) return draft.hiddenItems.includes(id) ? 'private' : 'public';
  const item =
    kind === 'work_record'
      ? state.workRecords.find((r) => r.id === id)
      : kind === 'qualification'
        ? draft.qualifications.find((q) => q.id === id)
        : draft.languages.find((l) => l.id === id);
  return item?.visibility ?? 'private';
}

export function setItemVisibility(state: DemoState, kind: ItemKind, id: string, value: VisibilityLevel): DemoState {
  // Drafts stay private until the owner publishes, so only the intention is stored before that.
  if (!activePassport(state)) {
    return withDraft(state, (d) => ({
      ...d,
      hiddenItems: value === 'private' ? [...new Set([...d.hiddenItems, id])] : d.hiddenItems.filter((x) => x !== id),
    }));
  }
  const set = <T extends { id: string }>(list: T[]) => list.map((x) => (x.id === id ? { ...x, visibility: value } : x));
  if (kind === 'work_record') return { ...state, workRecords: set(state.workRecords) };
  return withDraft(kind === 'qualification' ? withCopy(state, id, (c) => ({ ...c, visibility: value })) : state, (d) =>
    kind === 'qualification' ? { ...d, qualifications: set(d.qualifications) } : { ...d, languages: set(d.languages) }
  );
}

export function setProfilePhoto(state: DemoState, photoId: string): DemoState {
  if (photoId && !PHOTO_FIXTURES.some((p) => p.id === photoId)) return state;
  // The last picture chosen wins.
  const person = state.people[CREATION_OWNER];
  const cleared = person?.photoData ? { ...state, people: { ...state.people, [CREATION_OWNER]: { ...person, photoData: undefined } } } : state;
  return updateDraftProfile(cleared, { photoId });
}

/* ------------------------------------------------------------------ Review and publish */

export interface CreationReview {
  profileErrors: FieldErrors;
  profileComplete: boolean;
  records: WorkRecord[];
  counts: { work: number; qualifications: number; skills: number; languages: number; evidence: number };
}

export function reviewCreation(state: DemoState): CreationReview {
  const draft = ensurePassportDraft(state).passportDraft as PassportDraft;
  const records = state.workRecords.filter((r) => r.ownerId === CREATION_OWNER);
  const profileErrors = validateProfile(draft.profile, state.currentReferenceDate);
  return {
    profileErrors,
    profileComplete: Object.keys(profileErrors).length === 0,
    records,
    counts: {
      work: records.length,
      qualifications: draft.qualifications.length,
      skills: draft.skills.length,
      languages: draft.languages.length,
      evidence: draft.evidence.length,
    },
  };
}

/** Counts for a set of visible records only, so private records are never implied. */
export function trustSummary(state: DemoState, recordIds: string[], qualificationIds: string[]) {
  const statuses = [
    ...recordIds.map((id) => recordTrust(state, id)),
    ...qualificationIds.map((id) => qualificationTrust(state, id).trust),
  ];
  const confirmed = statuses.filter((s) => CONFIRMED_STATUSES.includes(s)).length;
  return { confirmed, selfDeclared: statuses.length - confirmed };
}

export type PublishResult =
  | { ok: true; nextState: DemoState; mode: VisibilityLevel }
  | { ok: false; error: 'profile_incomplete' | 'already_active' };

/** The single Publish action: applies the choices made inline during review. */
export function publishCreatedPassport(state: DemoState): PublishResult {
  const base = ensurePassportDraft(state);
  const draft = base.passportDraft as PassportDraft;
  const passport = base.passports.find((p) => p.ownerId === draft.ownerId);
  if (passport?.status === 'active') return { ok: false, error: 'already_active' };
  if (Object.keys(validateProfile(draft.profile, base.currentReferenceDate)).length) {
    return { ok: false, error: 'profile_incomplete' };
  }
  const mode = draft.publishMode;
  const vis = (id: string): VisibilityLevel => (draft.hiddenItems.includes(id) ? 'private' : 'public');
  return {
    ok: true,
    mode,
    nextState: {
      ...base,
      passports: base.passports.map((p) =>
        p.ownerId === draft.ownerId
          ? { ...p, status: 'active', visibility: mode, activatedAt: p.activatedAt ?? base.currentReferenceDate }
          : p
      ),
      workRecords: base.workRecords.map((r) =>
        r.ownerId === draft.ownerId ? { ...r, visibility: vis(r.id) } : r
      ),
      credentials: base.credentials.map((c) =>
        c.ownerId === draft.ownerId && draft.qualifications.some((q) => q.id === c.id) ? { ...c, visibility: vis(c.id) } : c
      ),
      passportDraft: {
        ...draft,
        qualifications: draft.qualifications.map((q) => ({ ...q, visibility: vis(q.id) })),
        languages: draft.languages.map((l) => ({ ...l, visibility: vis(l.id) })),
        activatedAs: mode,
        currentStep: 'review',
        savedAt: base.currentReferenceDate,
      },
    },
  };
}
