import { getActiveVersion } from './evidence';
import { TANOVA_SKILLS } from './skillTanovaData';
import { ESCO_SKILLS } from './skillTaxonomyData';
import { DemoState, Language, PersonaId } from './types';

/**
 * Shared skill suggestions from two libraries (skillTaxonomyData.ts: ESCO subset, English and French;
 * skillTanovaData.ts: Tanova, English) plus free-text custom skills. Skills are stored as the plain
 * label the person chose; concept keys never reach the interface or saved data.
 */
export const normaliseSkill = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, "'")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

/** One concept from either library. `key` is internal and stable; it is never shown or saved. */
export interface SkillConcept {
  key: string;
  en: string;
  /** Absent where no French label exists; the English label is then used and marked in the picker. */
  fr?: string;
  /** Search terms only. They never make two saved labels count as the same skill. */
  aliases: string[];
  category?: string;
  related: string[];
}

function buildConcepts(): SkillConcept[] {
  const esco: SkillConcept[] = ESCO_SKILLS.map((s) => ({ key: `esco:${s.id}`, en: s.en, fr: s.fr, aliases: [], related: [] }));
  const escoByEn = new Map(esco.map((c) => [c.en, c]));
  const keyOf = new Map(TANOVA_SKILLS.map((s) => [s.id, (s.esco && escoByEn.get(s.esco)?.key) || `tanova:${s.id}`]));
  const out = [...esco];
  for (const s of TANOVA_SKILLS) {
    const related = s.related.map((r) => keyOf.get(r)!);
    const same = s.esco ? escoByEn.get(s.esco) : undefined;
    if (same) {
      same.aliases = [...(s.name === same.en ? [] : [s.name]), ...s.aliases];
      same.category = s.category;
      same.related = related;
    } else {
      out.push({ key: keyOf.get(s.id)!, en: s.name, aliases: s.aliases, category: s.category, related });
    }
  }
  return out;
}

export const SKILL_CONCEPTS: readonly SkillConcept[] = buildConcepts();
const BY_KEY = new Map(SKILL_CONCEPTS.map((c) => [c.key, c]));

/** Canonical labels (and, for merged concepts, the other library's name) identify a concept. */
const BY_LABEL = new Map<string, string>();
for (const c of SKILL_CONCEPTS) {
  BY_LABEL.set(normaliseSkill(c.en), c.key);
  if (c.fr) BY_LABEL.set(normaliseSkill(c.fr), c.key);
}
for (const s of TANOVA_SKILLS) if (s.esco) BY_LABEL.set(normaliseSkill(s.name), BY_LABEL.get(normaliseSkill(s.esco))!);

const labelOf = (c: SkillConcept, lang: Language) => (lang === 'fr' && c.fr ? c.fr : c.en);

/** True when a French reader is being shown a label that only exists in English. */
export const isEnglishOnlySkill = (label: string) => {
  const c = BY_KEY.get(BY_LABEL.get(normaliseSkill(label)) ?? '');
  return !!c && !c.fr;
};

/** Concepts linked to ones already chosen, offered for explicit selection only. */
export function relatedSkills(selected: readonly string[], lang: Language, limit = 4): string[] {
  const out: string[] = [];
  for (const s of selected) {
    for (const key of BY_KEY.get(skillKey(s))?.related ?? []) {
      const label = labelOf(BY_KEY.get(key)!, lang);
      if (!hasSkill(selected, label) && !hasSkill(out, label)) out.push(label);
    }
  }
  return out.slice(0, limit);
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

/**
 * Matches either language and known aliases, and returns labels in the reader's language.
 * Order: exact name or alias, start of name or alias, start of a word, anywhere in the name.
 * Aliases are not matched mid-word, so short abbreviations do not flood the list.
 */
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
  const consider = (label: string, names: string[], aliases: string[] = []) => {
    const ns = names.map(normaliseSkill);
    const all = [...ns, ...aliases.map(normaliseSkill)];
    const score = all.includes(q)
      ? 0
      : all.some((h) => h.startsWith(q))
        ? 1
        : all.some((h) => h.includes(` ${q}`))
          ? 2
          : ns.some((h) => h.includes(q))
            ? 3
            : -1;
    if (score >= 0 && !hasSkill(exclude, label)) scored.push({ label, score });
  };
  for (const s of extra) consider(s, [s]);
  for (const c of SKILL_CONCEPTS) consider(labelOf(c, lang), c.fr ? [c.en, c.fr] : [c.en], c.aliases);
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
