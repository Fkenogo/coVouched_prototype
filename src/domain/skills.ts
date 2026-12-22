import { getActiveVersion } from './evidence';
import { ESCO_SKILLS } from './skillTaxonomyData';
import { DemoState, Language, PersonaId } from './types';

/**
 * Shared skill suggestions: a small ESCO subset (see skillTaxonomyData.ts) plus free-text custom
 * skills. Skills are stored as plain labels; taxonomy ids never reach the interface.
 */
export const normaliseSkill = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, "'")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

const BY_LABEL = new Map<string, string>();
for (const s of ESCO_SKILLS) {
  BY_LABEL.set(normaliseSkill(s.en), s.id);
  BY_LABEL.set(normaliseSkill(s.fr), s.id);
}

/** The same concept in English and French counts as one skill. */
export const skillKey = (label: string) => BY_LABEL.get(normaliseSkill(label)) ?? normaliseSkill(label);
export const sameSkill = (a: string, b: string) => skillKey(a) === skillKey(b);
export const hasSkill = (list: readonly string[], skill: string) => list.some((x) => sameSkill(x, skill));

export function uniqueSkills(list: readonly string[]): string[] {
  const out: string[] = [];
  for (const s of list) if (s.trim() && !hasSkill(out, s)) out.push(s);
  return out;
}

/** Matches either language, returns labels in the reader's language, prefix matches first. */
export function searchSkills(
  query: string,
  lang: Language,
  exclude: readonly string[] = [],
  limit = 8,
  extra: readonly string[] = []
): string[] {
  const q = normaliseSkill(query);
  if (!q) return [];
  const scored: { label: string; score: number }[] = [];
  const consider = (label: string, haystacks: string[]) => {
    const hs = haystacks.map(normaliseSkill);
    const score = hs.some((h) => h.startsWith(q)) ? 0 : hs.some((h) => h.includes(` ${q}`)) ? 1 : hs.some((h) => h.includes(q)) ? 2 : -1;
    if (score >= 0 && !hasSkill(exclude, label)) scored.push({ label, score });
  };
  for (const s of extra) consider(s, [s]);
  for (const s of ESCO_SKILLS) consider(lang === 'fr' ? s.fr : s.en, [s.en, s.fr]);
  scored.sort((a, b) => a.score - b.score || a.label.localeCompare(b.label));
  return uniqueSkills(scored.map((x) => x.label)).slice(0, limit);
}

export interface SkillSuggestion {
  label: string;
  /** Title of the owner's own record or qualification the suggestion comes from. */
  source: string;
}

/** Taxonomy labels that appear as whole words in a piece of the owner's own text. */
function mentioned(text: string, lang: Language): string[] {
  const hay = ` ${normaliseSkill(text).replace(/[^a-z0-9']+/g, ' ')} `;
  return ESCO_SKILLS.filter((s) =>
    [s.en, s.fr].some((label) => hay.includes(` ${normaliseSkill(label).replace(/[^a-z0-9']+/g, ' ').trim()} `))
  ).map((s) => (lang === 'fr' ? s.fr : s.en));
}

/**
 * Suggestions from the owner's OWN work records, qualifications and skills. Only call this for the
 * signed-in owner: it reads private records. Nothing is ever added automatically.
 */
export function ownerSkillSuggestions(
  state: DemoState,
  ownerId: Exclude<PersonaId, 'visitor'>,
  lang: Language,
  exclude: readonly string[] = [],
  limit = 8
): SkillSuggestion[] {
  const out: SkillSuggestion[] = [];
  const add = (label: string, source: string) => {
    if (!hasSkill(exclude, label) && !out.some((o) => sameSkill(o.label, label))) out.push({ label, source });
  };
  const draft = state.passportDraft?.ownerId === ownerId ? state.passportDraft : undefined;
  for (const r of state.workRecords) {
    if (r.ownerId !== ownerId) continue;
    const v = getActiveVersion(r);
    for (const s of v.skills) add(s, v.roleTitle);
    for (const s of mentioned(`${v.roleTitle} ${v.description}`, lang)) add(s, v.roleTitle);
  }
  for (const q of draft?.qualifications ?? []) {
    for (const s of q.skills ?? []) add(s, q.title);
    for (const s of mentioned(`${q.title} ${q.field}`, lang)) add(s, q.title);
  }
  for (const s of draft?.skills ?? []) add(s, '');
  return out.slice(0, limit);
}
