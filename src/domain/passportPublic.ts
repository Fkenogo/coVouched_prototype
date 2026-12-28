import { qualificationStanding } from './academic';
import { getActiveVersion } from './evidence';
import { uniqueSkills } from './skills';
import { photoSrc } from './photoFixtures';
import { qualificationTrust, QualificationTrust } from './trustStatus';
import { Country, DemoState, DraftLanguage, DraftQualification, PassportField, Person, PersonaId } from './types';

/**
 * Visibility gating for information collected in the guided Work Passport creation journey.
 * Every projection shown to someone other than the owner must read through these helpers.
 *
 * Rules:
 * - Account email, evidence files, certificate URLs and evidence names are NEVER part of any view.
 * - Each field, qualification and language is shown only when the owner left it public. Telephone and
 *   date of birth are private unless explicitly made public.
 * - A person without a creation draft (seeded demo personas) is unaffected.
 */
export interface PublicQualification extends QualificationTrust {
  id: string;
  kind: DraftQualification['kind'];
  institutionName: string;
  title: string;
  field: string;
  startDate: string;
  endDate: string;
  status: DraftQualification['status'];
  skills: string[];
  /** Set when the institution's record no longer holds. */
  validity?: 'revoked' | 'expired';
  awardDate?: string;
  /** Beside a confirmation, the period the holder declared, which the institution did not state. */
  declaredPeriod?: { startDate: string; endDate: string; status: DraftQualification['status'] };
}

export interface PublicLanguage {
  id: string;
  name: string;
  proficiency?: DraftLanguage['proficiency'];
}

export function draftOwnedBy(state: DemoState, ownerId: Exclude<PersonaId, 'visitor'>) {
  return state.passportDraft && state.passportDraft.ownerId === ownerId ? state.passportDraft : undefined;
}

export function isFieldPublic(state: DemoState, ownerId: Exclude<PersonaId, 'visitor'>, field: PassportField): boolean {
  const draft = draftOwnedBy(state, ownerId);
  if (!draft) return field !== 'telephone' && field !== 'dob';
  return draft.fields[field] === 'public';
}

/** Registration stores placeholders such as "Not specified"; those are never shown to anyone. */
export const providedText = (v: string) => (/^(not specified|unspecified( sector)?|non précisée?|non spécifiée?)?$/i.test(v.trim()) ? '' : v);

/** Published and public: the condition for showing any record or skill to people without a grant. */
export const isListedPublicly = (state: DemoState, ownerId: Exclude<PersonaId, 'visitor'>): boolean =>
  state.passports.some((p) => p.ownerId === ownerId && p.status === 'active' && p.visibility === 'public');

/** Skills carried by records and qualifications that are visible on a published, public passport. */
function recordSkills(state: DemoState, ownerId: Exclude<PersonaId, 'visitor'>): string[] {
  return [
    ...state.workRecords
      .filter((r) => r.ownerId === ownerId && r.visibility === 'public')
      .flatMap((r) => getActiveVersion(r).skills),
    ...publicQualifications(state, ownerId).flatMap((q) => q.skills),
  ];
}

/**
 * The person as an institution's candidate list may show them. A passport that is no longer public
 * leaves the name only: its headline and location were visible because it was public.
 */
export function listedPerson(state: DemoState, person: Person): Person {
  const shown = publicPerson(state, person);
  if (isListedPublicly(state, person.id)) return shown;
  return { ...shown, headlineEn: '', headlineFr: '', city: '', country: '' as Country, sectorEn: '', sectorFr: '', bioEn: '', bioFr: '' };
}

/** The person as others may see them: hidden fields are emptied, never merely styled away. */
export function publicPerson(state: DemoState, person: Person): Person {
  const show = (f: PassportField) => isFieldPublic(state, person.id, f);
  return {
    ...person,
    headlineEn: show('headline') ? person.headlineEn : '',
    headlineFr: show('headline') ? person.headlineFr : '',
    city: show('location') ? person.city : '',
    country: show('location') ? person.country : ('' as Country),
    bioEn: show('summary') ? person.bioEn : '',
    bioFr: show('summary') ? person.bioFr : '',
    skills: isListedPublicly(state, person.id)
      ? uniqueSkills([...recordSkills(state, person.id), ...(show('skills') ? person.skills : [])])
      : [],
    sectorEn: providedText(person.sectorEn),
    sectorFr: providedText(person.sectorFr),
    privateEmail: '',
    privatePhone: '',
  };
}

export const publicSkills = (state: DemoState, person: Person): string[] => publicPerson(state, person).skills;

export function publicPhoto(state: DemoState, ownerId: Exclude<PersonaId, 'visitor'>): string | undefined {
  const draft = draftOwnedBy(state, ownerId);
  // A chosen photograph is part of the minimum summary; it has no visibility setting of its own.
  return state.people[ownerId]?.photoData || (draft && draft.fields.photo === 'public' ? photoSrc(draft.profile.photoId) : undefined);
}

export function publicTelephone(state: DemoState, ownerId: Exclude<PersonaId, 'visitor'>): string | undefined {
  const draft = draftOwnedBy(state, ownerId);
  if (!draft || draft.fields.telephone !== 'public') return undefined;
  const tel = draft.profile.telephone.trim();
  // A half-typed edit after publication is never published.
  const digits = tel.replace(/\D/g, '').length;
  return /^\+?[\d\s().-]+$/.test(tel) && digits >= 7 && digits <= 15 ? tel : undefined;
}

export function ageOn(dateOfBirth: string, referenceDate: string): number {
  const [y, m, d] = dateOfBirth.split('-').map(Number);
  const [ry, rm, rd] = referenceDate.split('-').map(Number);
  return ry - y - (rm < m || (rm === m && rd < d) ? 1 : 0);
}

export function publicBirth(
  state: DemoState,
  ownerId: Exclude<PersonaId, 'visitor'>
): { date: string } | { age: number } | undefined {
  const draft = draftOwnedBy(state, ownerId);
  if (!draft || draft.fields.dob !== 'public') return undefined;
  const dob = draft.profile.dateOfBirth;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return undefined;
  return draft.profile.dobDisplay === 'age' ? { age: ageOn(dob, state.currentReferenceDate) } : { date: dob };
}

/** The institution's answer on the credential copy wins over what the draft entry knows. */
function standingOf(state: DemoState, ownerId: Exclude<PersonaId, 'visitor'>, id: string): Partial<PublicQualification> & QualificationTrust {
  const own = qualificationTrust(state, id);
  const copy = state.credentials.find((c) => c.id === id && c.ownerId === ownerId);
  if (!copy) return own;
  const validity = copy.validity === 'revoked' ? 'revoked' : copy.validity === 'expired' || (copy.expiryDate && copy.expiryDate < state.currentReferenceDate) ? 'expired' : undefined;
  if (validity) return { trust: 'self_declared', validity };
  if (!qualificationStanding(state, copy).startsWith('institution_')) return own;
  // Only what the institution itself states is shown beside its confirmation. Fields it never saw
  // (field of study, start date, skills, a certificate review) are left out.
  return {
    trust: 'organisation_confirmed',
    title: copy.title,
    institutionName: copy.issuerName,
    endDate: '',
    startDate: '',
    awardDate: copy.issuedDate,
    declaredPeriod: { startDate: copy.startDate ?? '', endDate: copy.endDate ?? '', status: copy.studyStatus ?? 'completed' },
    field: '',
    skills: [],
    kind: copy.kind ?? draftOwnedBy(state, ownerId)?.qualifications.find((q) => q.id === id)?.kind,
    review: undefined,
  };
}

export function publicQualifications(
  state: DemoState,
  ownerId: Exclude<PersonaId, 'visitor'>
): PublicQualification[] {
  const draft = draftOwnedBy(state, ownerId);
  if (!draft) return [];
  return draft.qualifications
    .filter((q) => q.visibility === 'public')
    .map((q) => ({
      id: q.id,
      kind: q.kind,
      institutionName: q.institutionName,
      title: q.title,
      field: q.field,
      startDate: q.startDate,
      endDate: q.endDate,
      status: q.status,
      awardDate: q.awardDate,
      skills: q.skills ?? [],
      ...standingOf(state, ownerId, q.id),
    }));
}

export function publicLanguages(state: DemoState, ownerId: Exclude<PersonaId, 'visitor'>): PublicLanguage[] {
  const draft = draftOwnedBy(state, ownerId);
  if (!draft) {
    const claimed = isListedPublicly(state, ownerId) ? (state.people[ownerId]?.claimedLanguages ?? []) : [];
    return claimed.map((name, i) => ({ id: `lang-${ownerId}-${i + 1}`, name }));
  }
  return draft.languages
    .filter((l) => l.visibility === 'public')
    .map((l) => ({ id: l.id, name: l.name, proficiency: l.proficiency }));
}
