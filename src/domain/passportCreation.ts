import { getActiveVersion, resolveEffectiveEvidence } from './evidence';
import { findOrganisationByName, normaliseOrgName } from './personalWorkspace';
import { removeWorkRecord } from './onboarding';
import { addWorkRecord, editWorkRecord, WorkRecordInput } from './transitions';
import {
  Country,
  CreationStep,
  DemoState,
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
  'skills',
  'evidence',
  'review',
];
export const CREATION_COUNTRIES: Country[] = ['Uganda', 'Kenya', 'Rwanda', 'Burundi'];
export const QUALIFICATION_KINDS: QualificationKind[] = [
  'degree',
  'diploma',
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
];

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

const isMonth = (v: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(v);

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
    },
    skills: registered ? [] : [...person.skills],
    qualifications: [],
    languages: [],
    evidence: [],
    summaryVisibility: 'private',
    skillsVisibility: 'private',
    currentStep: 'profile',
    visited: ['profile'],
    skipped: [],
    savedAt: state.currentReferenceDate,
  };
}

export function ensurePassportDraft(state: DemoState): DemoState {
  if (state.passportDraft && state.passportDraft.ownerId === CREATION_OWNER) return state;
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
    if (!isRealDate(dob)) e.dateOfBirth = 'dobInvalid';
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

function ensureOrganisation(
  state: DemoState,
  name: string,
  id: string | undefined,
  country: Country,
  city: string
): { organisations: Organisation[]; orgId?: string } {
  const trimmed = name.trim();
  if (id && state.organisations.some((o) => o.id === id)) return { organisations: state.organisations, orgId: id };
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
}

export function validateQualification(input: QualificationInput): FieldErrors {
  const e: FieldErrors = {};
  if (!QUALIFICATION_KINDS.includes(input.kind)) e.kind = 'kindRequired';
  if (!input.institutionName.trim()) e.institutionName = 'institutionRequired';
  if (!input.title.trim()) e.title = 'qualificationRequired';
  if ((input.kind === 'degree' || input.kind === 'diploma') && !input.field.trim()) e.field = 'fieldRequired';
  if (input.startDate && !isMonth(input.startDate)) e.startDate = 'monthInvalid';
  if (input.endDate && !isMonth(input.endDate)) e.endDate = 'monthInvalid';
  if (!e.endDate && input.status === 'completed' && !input.endDate) e.endDate = 'completionRequired';
  if (!e.startDate && !e.endDate && input.startDate && input.endDate && input.endDate < input.startDate) {
    e.endDate = 'dateOrder';
  }
  return e;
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
    startDate: input.startDate,
    endDate: input.endDate,
    status: input.status,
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
  return {
    nextState: withDraft({ ...base, organisations }, (d) => ({
      ...d,
      qualifications: d.qualifications.map((q) =>
        q.id === id
          ? {
              ...q,
              kind: input.kind,
              institutionId: orgId,
              institutionName: input.institutionName.trim(),
              title: input.title.trim(),
              field: input.field.trim(),
              startDate: input.startDate,
              endDate: input.endDate,
              status: input.status,
            }
          : q
      ),
    })),
  };
}

export function removeQualification(state: DemoState, id: string): DemoState {
  return withDraft(state, (d) => ({
    ...d,
    qualifications: d.qualifications.filter((q) => q.id !== id),
    evidence: d.evidence.filter((e) => !(e.linkedType === 'qualification' && e.linkedId === id)),
  }));
}

/* ------------------------------------------------------------------ Step 4: skills and languages */

export function addDraftSkill(state: DemoState, raw: string): { nextState: DemoState; error?: string } {
  const skill = raw.trim().replace(/\s+/g, ' ');
  if (!skill) return { nextState: state, error: 'skillRequired' };
  if (skill.length > 60) return { nextState: state, error: 'skillLong' };
  const draft = ensurePassportDraft(state).passportDraft as PassportDraft;
  if (draft.skills.some((s) => norm(s) === norm(skill))) return { nextState: state, error: 'skillDuplicate' };
  return { nextState: syncSkills(withDraft(state, (d) => ({ ...d, skills: [...d.skills, skill] }))) };
}

export function removeDraftSkill(state: DemoState, skill: string): DemoState {
  const next = withDraft(state, (d) => ({ ...d, skills: d.skills.filter((s) => norm(s) !== norm(skill)) }));
  // Removing a skill also removes its association with the owner's work records.
  return syncSkills({
    ...next,
    workRecords: next.workRecords.map((r) =>
      r.ownerId !== CREATION_OWNER
        ? r
        : {
            ...r,
            versions: r.versions.map((v) =>
              v.versionId === r.activeVersionId
                ? { ...v, skills: v.skills.filter((s) => norm(s) !== norm(skill)) }
                : v
            ),
          }
    ),
  });
}

function syncSkills(state: DemoState): DemoState {
  const draft = state.passportDraft as PassportDraft;
  return {
    ...state,
    people: { ...state.people, [CREATION_OWNER]: { ...state.people[CREATION_OWNER], skills: draft.skills } },
  };
}

/** Skills used in the owner's records that are not yet on the passport skills list. */
export function suggestedSkillsFromRecords(state: DemoState): string[] {
  const draft = ensurePassportDraft(state).passportDraft as PassportDraft;
  const have = new Set(draft.skills.map(norm));
  const out: string[] = [];
  for (const r of state.workRecords) {
    if (r.ownerId !== CREATION_OWNER) continue;
    for (const s of getActiveVersion(r).skills) {
      if (!have.has(norm(s)) && !out.some((o) => norm(o) === norm(s))) out.push(s);
    }
  }
  return out;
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
          const has = v.skills.some((s) => norm(s) === norm(skill));
          if (linked && !has) return { ...v, skills: [...v.skills, skill] };
          if (!linked && has) return { ...v, skills: v.skills.filter((s) => norm(s) !== norm(skill)) };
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

/* ------------------------------------------------------------------ Step 5: evidence */

export interface EvidenceInput {
  kind: EvidenceKind;
  name: string;
  fileLabel?: string;
  url?: string;
  linkedType: 'work_record' | 'qualification';
  linkedId: string;
}

export function validateEvidence(state: DemoState, input: EvidenceInput): FieldErrors {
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
  if (input.kind === 'portfolio_link') {
    if (!input.url?.trim()) e.url = 'urlRequired';
    else if (!/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(input.url.trim())) e.url = 'urlInvalid';
  } else if (!input.fileLabel) {
    e.fileLabel = 'fileRequired';
  }
  if (
    !Object.keys(e).length &&
    draft.evidence.some(
      (x) =>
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

export function addEvidence(
  state: DemoState,
  input: EvidenceInput
): { nextState: DemoState; errors?: FieldErrors } {
  const errors = validateEvidence(state, input);
  if (Object.keys(errors).length) return { nextState: state, errors };
  const item: DraftEvidence = {
    id: makeId('ev'),
    kind: input.kind,
    name: input.name.trim(),
    fileLabel: input.kind === 'portfolio_link' ? undefined : input.fileLabel,
    url: input.kind === 'portfolio_link' ? input.url?.trim() : undefined,
    linkedType: input.linkedType,
    linkedId: input.linkedId,
    visibility: 'private',
    simulated: true,
    addedAt: state.currentReferenceDate,
  };
  return { nextState: withDraft(state, (d) => ({ ...d, evidence: [...d.evidence, item] })) };
}

export function removeEvidence(state: DemoState, id: string): DemoState {
  return withDraft(state, (d) => ({ ...d, evidence: d.evidence.filter((e) => e.id !== id) }));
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

/* ------------------------------------------------------------------ Standing and review */

/** self_declared: the owner's own statement. evidence_attached: private evidence is linked, still
 *  not confirmed. confirmed: at least one valid confirmation from someone else. */
export type RecordStanding = 'self_declared' | 'evidence_attached' | 'confirmed';

export function workRecordStanding(state: DemoState, recordId: string): RecordStanding {
  const record = state.workRecords.find((r) => r.id === recordId);
  if (!record) return 'self_declared';
  const ev = resolveEffectiveEvidence(record, state.attestations, state.organisations, state.currentReferenceDate);
  if (ev.activeConfirmedCount > 0) return 'confirmed';
  return evidenceFor(state, 'work_record', recordId).length > 0 ? 'evidence_attached' : 'self_declared';
}

/** Qualifications have no confirmation path yet in this prototype, so they are never "confirmed". */
export function qualificationStanding(state: DemoState, id: string): RecordStanding {
  return evidenceFor(state, 'qualification', id).length > 0 ? 'evidence_attached' : 'self_declared';
}

export interface CreationReview {
  profileErrors: FieldErrors;
  profileComplete: boolean;
  records: WorkRecord[];
  counts: { work: number; qualifications: number; skills: number; languages: number; evidence: number };
  standings: { selfDeclared: number; evidenceAttached: number; confirmed: number };
}

export function reviewCreation(state: DemoState): CreationReview {
  const draft = ensurePassportDraft(state).passportDraft as PassportDraft;
  const records = state.workRecords.filter((r) => r.ownerId === CREATION_OWNER);
  const profileErrors = validateProfile(draft.profile, state.currentReferenceDate);
  const stands = [
    ...records.map((r) => workRecordStanding(state, r.id)),
    ...draft.qualifications.map((q) => qualificationStanding(state, q.id)),
  ];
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
    standings: {
      selfDeclared: stands.filter((s) => s === 'self_declared').length,
      evidenceAttached: stands.filter((s) => s === 'evidence_attached').length,
      confirmed: stands.filter((s) => s === 'confirmed').length,
    },
  };
}

/* ------------------------------------------------------------------ Step 6: activation */

export interface ActivationChoice {
  /** No default. Activation is refused until the owner picks one explicitly. */
  mode?: 'private' | 'public';
  publicRecordIds: string[];
  publicQualificationIds: string[];
  publicLanguageIds: string[];
  showSummary: boolean;
  showSkills: boolean;
}

export const EMPTY_ACTIVATION_CHOICE: ActivationChoice = {
  publicRecordIds: [],
  publicQualificationIds: [],
  publicLanguageIds: [],
  showSummary: false,
  showSkills: false,
};

export type ActivationResult =
  | { ok: true; nextState: DemoState }
  | { ok: false; error: 'choice_required' | 'profile_incomplete' | 'already_active' };

export function activateCreatedPassport(state: DemoState, choice: ActivationChoice): ActivationResult {
  if (!choice.mode) return { ok: false, error: 'choice_required' };
  const base = ensurePassportDraft(state);
  const draft = base.passportDraft as PassportDraft;
  const passport = base.passports.find((p) => p.ownerId === draft.ownerId);
  if (passport?.status === 'active') return { ok: false, error: 'already_active' };
  if (Object.keys(validateProfile(draft.profile, base.currentReferenceDate)).length) {
    return { ok: false, error: 'profile_incomplete' };
  }
  const pub = choice.mode === 'public';
  const vis = (isPublic: boolean) => (pub && isPublic ? ('public' as const) : ('private' as const));
  return {
    ok: true,
    nextState: {
      ...base,
      passports: base.passports.map((p) =>
        p.ownerId === draft.ownerId
          ? {
              ...p,
              status: 'active',
              visibility: pub ? 'public' : 'private',
              activatedAt: p.activatedAt ?? base.currentReferenceDate,
            }
          : p
      ),
      workRecords: base.workRecords.map((r) =>
        r.ownerId === draft.ownerId ? { ...r, visibility: vis(choice.publicRecordIds.includes(r.id)) } : r
      ),
      passportDraft: {
        ...draft,
        qualifications: draft.qualifications.map((q) => ({
          ...q,
          visibility: vis(choice.publicQualificationIds.includes(q.id)),
        })),
        languages: draft.languages.map((l) => ({
          ...l,
          visibility: vis(choice.publicLanguageIds.includes(l.id)),
        })),
        summaryVisibility: vis(choice.showSummary),
        skillsVisibility: vis(choice.showSkills),
        activatedAs: choice.mode,
        currentStep: 'review',
        savedAt: base.currentReferenceDate,
      },
    },
  };
}

/** What a stranger would see, computed from the choice. Used to explain before activation. */
export function previewVisibility(state: DemoState, choice: ActivationChoice) {
  const draft = ensurePassportDraft(state).passportDraft as PassportDraft;
  const pub = choice.mode === 'public';
  return {
    anyoneCanFind: pub,
    records: pub ? state.workRecords.filter((r) => r.ownerId === draft.ownerId && choice.publicRecordIds.includes(r.id)) : [],
    qualifications: pub ? draft.qualifications.filter((q) => choice.publicQualificationIds.includes(q.id)) : [],
    languages: pub ? draft.languages.filter((l) => choice.publicLanguageIds.includes(l.id)) : [],
    showSummary: pub && choice.showSummary && !!draft.profile.summary.trim(),
    showSkills: pub && choice.showSkills && draft.skills.length > 0,
  };
}
