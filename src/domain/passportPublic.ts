import { DemoState, DraftLanguage, DraftQualification, Person, PersonaId } from './types';

/**
 * Visibility gating for information collected in the guided Work Passport creation journey.
 * Pure, dependency-free helpers so projections can use them without import cycles.
 *
 * Rules:
 * - Telephone, date of birth, account email and evidence are NEVER part of any public view.
 * - The summary, the skills list, each qualification and each language are public only when the
 *   owner chose so at activation. A person without a creation draft (seeded demo personas) is
 *   unaffected.
 */
export interface PublicQualification {
  id: string;
  kind: DraftQualification['kind'];
  institutionName: string;
  title: string;
  field: string;
  startDate: string;
  endDate: string;
  status: DraftQualification['status'];
}

export interface PublicLanguage {
  id: string;
  name: string;
  proficiency: DraftLanguage['proficiency'];
}

export function draftOwnedBy(state: DemoState, ownerId: Exclude<PersonaId, 'visitor'>) {
  return state.passportDraft && state.passportDraft.ownerId === ownerId ? state.passportDraft : undefined;
}

export function publicBio(state: DemoState, person: Person): { bioEn: string; bioFr: string } {
  const draft = draftOwnedBy(state, person.id);
  if (draft && draft.summaryVisibility !== 'public') return { bioEn: '', bioFr: '' };
  return { bioEn: person.bioEn, bioFr: person.bioFr };
}

export function publicSkills(state: DemoState, person: Person): string[] {
  const draft = draftOwnedBy(state, person.id);
  if (draft && draft.skillsVisibility !== 'public') return [];
  return person.skills;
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
    }));
}

export function publicLanguages(state: DemoState, ownerId: Exclude<PersonaId, 'visitor'>): PublicLanguage[] {
  const draft = draftOwnedBy(state, ownerId);
  if (!draft) return [];
  return draft.languages
    .filter((l) => l.visibility === 'public')
    .map((l) => ({ id: l.id, name: l.name, proficiency: l.proficiency }));
}
