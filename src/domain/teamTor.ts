import type { ContributionRole, EngagementType } from './types';
import type { TeamCriterionKind, TeamDraftCriterion, TeamDraftRole, TeamRequirementDraft, TeamSource } from './evaluationTypes';

/**
 * Reads only the proposed-team part of a TOR: roles, responsibilities, qualifications,
 * registrations, experience, and scoring rules and weights where the text states them.
 * Anything absent stays null. Firm, methodology and financial sections are skipped.
 * ponytail: line-based patterns for structured EN/FR text; a reviewer corrects the rest.
 */

const ROLE = /^(?:key expert\s*\d*|team member\s*\d*|role|position|expert\s*\d+|poste|expert cl[ée]\s*\d*)\s*[:—–-]\s*(.+)$/i;
const RESPONSIBILITIES = /^(responsibilities|duties|tasks|responsabilit[ée]s|t[âa]ches|missions)\b\s*:?/i;
const QUALIFICATIONS = /^(qualifications?|education|registrations?|formation|dipl[ôo]mes?|inscription)\b[^:]{0,30}:?$/i;
const EXPERIENCE = /^(experience|exp[ée]rience)\b[^:]{0,30}:?$/i;
const SCORING = /^(scoring rules?|evaluation rules?|r[èe]gles? de notation|bar[èe]me)\b\s*:?/i;
const OUT_OF_SCOPE = /^(?:[\d.]+\s*|§\s*[\d.]+\s*)?(methodology|work ?plan|deliverables|firm|company|financial|price|budget|submission|m[ée]thodologie|plan de travail|livrables|cabinet|offre financi[èe]re|proposition financi[èe]re)\b/i;
const HEADING = /^(?:#{1,3}\s*)?((?:§|section)\s*\d+(?:\.\d+)*[^:]*|\d+(?:\.\d+)*\.?\s+[A-ZÉ][^:.]{2,60})$/i;

const STOPWORDS = new Set(
  ('a an and or of in on the to for with at least minimum min years year months month experience experiences experienced relevant related field fields area areas ' +
    'degree degrees bachelor bachelors master masters phd doctorate university diploma qualification qualifications professional registration registered register practice practitioner ' +
    'body board member membership work working proven demonstrated mandatory required must desirable preferred advantage asset similar equivalent level higher comparable ' +
    'lead leading leadership management managing delivery delivering including such as is are be held hold holds valid current general overall total specific ' +
    'not one two three four five six seven eight nine ten eleven twelve fifteen twenty un deux trois quatre cinq sept huit neuf dix ' +
    'de des du le la les un une et ou en dans sur au aux pour avec moins ans an année années mois expérience pertinente pertinent domaine diplôme licence maîtrise universitaire inscription professionnelle ordre ' +
    'obligatoire requis requise souhaitable atout supérieur équivalent niveau').split(' ')
);

export const BROAD_WORD = /^(projects?|programmes?|program|services?|development|support)$/;

export function criterionKeywords(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/\(?\d+(?:\.\d+)?\s*(?:%|points?|pts)\)?/g, ' ')
    .split(/[^a-zà-ÿ]+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w))
    // Light suffix trim so "communications" matches "communication", "engineering" matches "engineer".
    .map((w) => (w.length > 6 ? w.replace(/(ings?|ations|s)$/, (s) => (s.startsWith('ation') ? 'ation' : '')) : w));
  // Broad words narrow another subject ("child development") but are not a subject on their own.
  // Specific words first, so the five-word limit never drops them in favour of broad ones.
  const unique = Array.from(new Set(words)).sort((a, b) => Number(BROAD_WORD.test(a)) - Number(BROAD_WORD.test(b)));
  return unique.some((w) => !BROAD_WORD.test(w)) ? unique.slice(0, 5) : [];
}

/** Two thirds of the terms must appear (1 of 1, 2 of 2 or 3, 3 of 4, 4 of 5), so one shared word is not relevance. */
export function keywordMinimum(keywords: string[]): number {
  return Math.max(1, Math.ceil((keywords.length * 2) / 3));
}

/** Everything that may appear in a plain "N years of professional experience" requirement. */
const PLAIN_EXPERIENCE = new Set(
  ('a an at least minimum min of in with or more plus over than the year years month months experience professional work working overall total general proven demonstrated mandatory required must have ' +
    'one two three four five six seven eight nine ten eleven twelve fifteen twenty ' +
    'au moins avec de d en une un deux trois quatre cinq sept huit neuf dix ans an année années mois expérience professionnelle générale totale obligatoire requise').split(' ')
);

/** A level word that names no degree we can compare. */
const UNCLEAR_LEVEL = /\b(advanced|higher|terminal|second|graduate) (university )?(degree|diploma)|dipl[ôo]me (sup[ée]rieur|avanc[ée])|bac ?\+/i;

const UNSUPPORTED_CLAIM = /\b(budgets?|beneficiar\w*|bénéficiaires?|complex\w*|crisis|crises?|revenue|turnover|chiffre d|million|billion|milliard|large[- ]scale|grande envergure|success\w*|réussi\w*)/i;

const CONTRIBUTION_WORDS: [ContributionRole, RegExp][] = [
  ['lead', /\b(leadership|leading|led a|led the|team leader|lead role|as (the )?lead|chef d['’]équipe|direction d['’]équipe|diriger|dirigé)\b/i],
  ['supervisor', /\b(supervising|supervision of|supervised (a|the|staff|teams?)|encadrement)\b/i],
  ['coordinator', /\b(coordinating|coordinated|as (a )?coordinator|coordonner|coordonné)\b/i],
  ['specialist', /\b(specialist delivery|as (a |the )?specialist|en tant que spécialiste)\b/i],
  ['advisor', /\b(advisory|advising|as (an )?advis[eo]r|conseil auprès)\b/i],
];

/** What the requirement says the person must have done. A reviewer confirms or removes it before approval. */
export function requiredContribution(text: string): { contributionRoles: ContributionRole[]; engagementTypes: EngagementType[] } {
  return {
    contributionRoles: CONTRIBUTION_WORDS.filter(([, rx]) => rx.test(text)).map(([role]) => role),
    engagementTypes: /\b(as a consultant|consultancy (experience|assignments?)|consulting (experience|assignments?)|en tant que consultant|missions? de conseil)\b/i.test(text) ? ['consultancy'] : [],
  };
}

/** A criterion with no specific subject needs a reviewer, unless it is plainly "N years of experience". */
export function needsReview(kind: TeamCriterionKind, text: string, keywords: string[], months: number | null): boolean {
  // A degree of no readable level cannot be told apart from a short course.
  if (kind === 'qualification' && (UNCLEAR_LEVEL.test(text) || (LEVEL_WORD.test(text) && !degreeLevel(text)))) return true;
  // Budgets, scale, beneficiaries and achievements are never read from titles or descriptions.
  if (UNSUPPORTED_CLAIM.test(text)) return true;
  // A duration that is written but cannot be read must not pass on subject alone, whatever the kind.
  if (ambiguousDuration(text)) return true;
  if (!months && /\b(years?|yrs|ans?|années?|months?|mois)\b/i.test(text)) return true;
  if (keywords.length) return false;
  if (kind !== 'experience' || !months) return true;
  return text.toLowerCase().split(/[^a-zà-ÿ]+/).some((w) => w && !PLAIN_EXPERIENCE.has(w));
}

// Only academic degree forms count, so job titles, licences and proficiency words name no degree.
// Anything else using a level word is left to a reviewer (see needsReview).
// "master" counts only where a degree can start: the head of the text or after these words.
const LEAD = String.raw`(?<=(?:^|[:;,(/–-])\s*|\b(?:a|an|the|un|une|le|or|ou|and|et|executive|international|european|university|research|minimum|least|required|mandatory)\s+)`;
const FIELDS = String.raw`(?:arts|science|public|business|laws?|engineering|education|philosophy|social|communications?|health|management|economics|development|letters|architecture|fine|nursing|medicine|finance|commerce|journalism|information|technology)`;
const SUBJECTS_FR = String.raw`(?:droit|communications?|santé|gestion|sciences?|économie|lettres|journalisme|ingénierie|logistique|informatique)`;
const END = String.raw`(?=\s*(?:$|[,(]))`;
const rx = (source: string) => new RegExp(source, 'i');

const DEGREES: [RegExp[], number][] = [
  [
    [
      rx(String.raw`\bbachelor(?:[’']?s)?(?:\s+(?:degree|of|in|or)\b|${END})`),
      /\b(bsc|b\.sc|beng|b\.eng|undergraduate degree)\b/i,
      rx(String.raw`\blicence\s+(?:en\b(?!\s+cours)|universitaire|acad[ée]mique|professionnelle\s+en\b|de\s+${SUBJECTS_FR})`),
      /\bdipl[ôo]me\s+de\s+licence\b/i,
      /\b(BA|B\.A\.|BBA|LLB)(?![a-z])/,
    ],
    1,
  ],
  [
    [
      rx(String.raw`${LEAD}master(?:[’']?s)?(?:\s+(?:degree|in|en|or)\b|\s+of\s+${FIELDS}\b|\s+(?:de|du)\s+${SUBJECTS_FR}|\s+[12]\b|${END})`),
      rx(String.raw`(?:${LEAD}|\bdipl[ôo]me\s+de\s+)ma[îi]trise\s+(?:en\b|universitaire|(?:de|du)\s+${SUBJECTS_FR})`),
      /\b(msc|m\.sc|mba|mph|meng|m\.eng|llm|postgraduate degree)\b/i,
      /\b(MA|M\.A\.)(?![a-z])/,
    ],
    2,
  ],
  [[/\b(phd\b|ph\.d|doctorate|doctoral degree|doctorat|doctor of)/i], 3],
];

/** A word that may state a level. "Scrum Master" is a job title, not a level. */
const LEVEL_WORD = /(?<!scrum )\b(masters?|bachelors?|degree|diploma)\b|ma[îi]trise|dipl[ôo]me|\b(university|universitaire)\b/i;

/** The lowest degree level the text names, or the level a title states. */
export function degreeLevel(text: string): number | undefined {
  return DEGREES.find(([patterns]) => patterns.some((p) => p.test(text)))?.[1];
}

const NUMBER_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, un: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, sept: 7, huit: 8, neuf: 9, dix: 10 };

const NUMBER = String.raw`(\d{1,3}(?:[.,]\d+)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|un|deux|trois|quatre|cinq|sept|huit|neuf|dix)`;
const DURATION = new RegExp(String.raw`(?<![\d.,\-])\b${NUMBER}\s*[+-]?\s*(?:\(\w+\)\s*)?(years?|yrs|ans?\b|années?|months?|mois)\b(?:\s*(?:,|and|et)?\s*${NUMBER}\s*(months?|mois)\b)?`, 'i');
const toNumber = (v: string) => NUMBER_WORDS[v.toLowerCase()] ?? Number(v.replace(',', '.'));

// "3-5 years" or "three to five years" asks for at least the first figure.
// A bare hyphen joins a range only between digits: "twenty-five" is one number.
const BETWEEN = new RegExp(String.raw`\b(?:between|entre)\s+${NUMBER}\s+(?:and|et)\s+${NUMBER}(?=\s*(?:years?|yrs|ans?\b|années?|months?|mois)\b)`, 'gi');
// Alternatives: \"3/5 years\", \"3 or 5 years\".
const EITHER = new RegExp(String.raw`\b${NUMBER}\s*(?:/|\s+(?:or|ou)\s+)\s*${NUMBER}(?=\s*\+?\s*(?:years?|yrs|ans?\b|années?|months?|mois)\b)`, 'gi');
const RANGE = new RegExp(String.raw`\b(?:(\d{1,3})\s*-\s*\d{1,3}|${NUMBER}(?:\s*[–—]\s*|\s+(?:to|à)\s+)${NUMBER})(?=\s*\+?\s*(?:years?|yrs|ans?\b|années?|months?|mois)\b)`, 'gi');

const lower = (_all: string, a: string, b: string) => String(Math.min(toNumber(a), toNumber(b)));

/** Every duration the text states, in months, and whether it offered a choice or range. */
function durations(text: string): { months: number[]; choice: boolean } {
  const collapsed = text
    .replace(BETWEEN, lower)
    .replace(EITHER, lower)
    .replace(RANGE, (_all, digits, first) => digits ?? first);
  const months = Array.from(collapsed.matchAll(new RegExp(DURATION.source, 'gi')), (m) =>
    Math.round((/^(y|a)/i.test(m[2]) ? toNumber(m[1]) * 12 : toNumber(m[1])) + (m[3] ? toNumber(m[3]) : 0))
  ).filter(Boolean);
  return { months, choice: collapsed !== text };
}

/** The minimum duration a requirement states, in whole months. With several, the lowest: never a stricter one. */
export function parseMonths(text: string): number | null {
  const { months } = durations(text);
  return months.length ? Math.min(...months) : null;
}

/** A range, alternative or several durations: a person has to say which applies. */
export function ambiguousDuration(text: string): boolean {
  const { months, choice } = durations(text);
  return choice || months.length > 1;
}

/** Years as typed by a person, to whole months. Blank is null; anything else unreadable is NaN. */
export function yearsToMonths(value: string): number | null {
  const v = value.trim().replace(',', '.');
  if (!v) return null;
  return /^\d+(\.\d+)?$/.test(v) ? Math.round(Number(v) * 12) : NaN;
}

/** Exact duration in words, so 116 months reads as 9 years 8 months rather than a rounded figure. */
export function formatYears(months: number, lang: 'en' | 'fr'): string {
  const y = Math.floor(months / 12);
  const m = months % 12;
  const years = lang === 'fr' ? `${y} an${y > 1 ? 's' : ''}` : `${y} year${y === 1 ? '' : 's'}`;
  const rest = lang === 'fr' ? `${m} mois` : `${m} month${m === 1 ? '' : 's'}`;
  if (!y) return rest;
  return m ? `${years} ${rest}` : years;
}

/** The value shown in a years input. At most two decimals, which still round back to the same month. */
export const monthsAsYears = (months: number): string => String(Math.round((months / 12) * 100) / 100);

export function parseMandatory(text: string): boolean | null {
  if (/\b(desirable|preferred|advantage|an asset|souhaitable|atout)\b/i.test(text)) return false;
  if (/\b(not (strictly )?(mandatory|required)|non (obligatoire|requise?)|pas (obligatoire|requise?))\b/i.test(text)) return false;
  if (/\b(mandatory|must|required|obligatoire|requise?|doit)\b/i.test(text)) return true;
  return null;
}

const percent = (text: string): number | null => {
  const m = text.match(/(\d{1,3}(?:\.\d+)?)\s*%/);
  return m && Number(m[1]) > 0 && Number(m[1]) <= 100 ? Number(m[1]) : null;
};

const points = (text: string): number | null => {
  const m = text.match(/(\d{1,3}(?:\.\d+)?)\s*(?:points?|pts)\b/i) ?? text.match(/(?:weight|poids)\s*[:=]?\s*(\d{1,3}(?:\.\d+)?)/i);
  return m && Number(m[1]) > 0 ? Number(m[1]) : null;
};

function guessKind(text: string, section: TeamCriterionKind | null): TeamCriterionKind {
  if (degreeLevel(text) === undefined && /registration|licen[cs]e|chartered|inscription|ordre\b/i.test(text)) return 'registration';
  if (parseMonths(text) !== null || section === 'experience') return 'experience';
  return 'qualification';
}

export function parseTeamRequirements(text: string, docName: string): Omit<TeamRequirementDraft, 'docIds'> {
  const roles: TeamDraftRole[] = [];
  const scoringNotes: string[] = [];
  let role: TeamDraftRole | null = null;
  let mode: 'none' | 'responsibilities' | 'criteria' | 'scoring' = 'none';
  let kindSection: TeamCriterionKind | null = null;
  let section: string | undefined;

  text.replace(/\r\n?/g, '\n').split('\n').forEach((raw, index) => {
    const line = raw.trim().replace(/^#{1,3}\s*/, '');
    if (!line) return;
    const bullet = /^([-*•]|\d+[.)])\s+/.test(line);
    const body = line.replace(/^([-*•]|\d+[.)])\s+/, '');
    const source: TeamSource = { docName, section, line: index + 1, quote: body.slice(0, 200) };

    const roleMatch = body.match(ROLE);
    if (roleMatch) {
      const rest = roleMatch[1].trim();
      const title = rest.replace(/\s*\([^)]*(?:points?|pts|weight|poids|%)[^)]*\)/gi, '').trim() || rest;
      let id = `role-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32) || roles.length + 1}`;
      if (roles.some((r) => r.id === id)) id = `${id}-${roles.length + 1}`;
      role = { id, title, weightPoints: points(rest), responsibilities: [], source, criteria: [] };
      roles.push(role);
      mode = 'none';
      kindSection = null;
      return;
    }
    if (SCORING.test(body)) {
      mode = 'scoring';
      role = null;
      const inline = body.replace(SCORING, '').trim();
      if (inline) scoringNotes.push(inline);
      return;
    }
    if (!bullet && OUT_OF_SCOPE.test(body)) {
      role = null;
      mode = 'none';
      return;
    }
    if (!bullet && HEADING.test(body) && !RESPONSIBILITIES.test(body) && !QUALIFICATIONS.test(body) && !EXPERIENCE.test(body)) {
      section = body.slice(0, 80);
      role = null;
      mode = 'none';
      return;
    }
    if (mode === 'scoring') {
      scoringNotes.push(body);
      return;
    }
    if (!role) return;
    if (!bullet && RESPONSIBILITIES.test(body)) {
      mode = 'responsibilities';
      const inline = body.replace(RESPONSIBILITIES, '').trim();
      if (inline) role.responsibilities.push(inline);
      return;
    }
    if (!bullet && (QUALIFICATIONS.test(body) || EXPERIENCE.test(body))) {
      mode = 'criteria';
      kindSection = EXPERIENCE.test(body) ? 'experience' : 'qualification';
      return;
    }
    if (/^(weight|poids)\b/i.test(body)) {
      role.weightPoints = points(body);
      return;
    }
    if (mode === 'responsibilities') {
      role.responsibilities.push(body);
      return;
    }
    // Criterion lines: under a heading, or a line that plainly states a requirement.
    if (mode !== 'criteria' && !/(degree|diploma|bachelor|master|registration|experience|dipl[ôo]me|licence|inscription|exp[ée]rience)/i.test(body)) return;
    const clean = body.replace(/^(mandatory|obligatoire|desirable|souhaitable)\s*[:—–-]\s*/i, '').replace(/\s*\(\s*\d{1,3}(?:\.\d+)?\s*%\s*\)\s*\.?$/, '').trim();
    const kind = guessKind(body, kindSection);
    const criterion: TeamDraftCriterion = {
      id: `${role.id}-c${role.criteria.length + 1}`,
      kind,
      text: clean,
      mandatory: parseMandatory(body),
      months: kind === 'experience' ? parseMonths(body) : null,
      keywords: criterionKeywords(clean),
      weightPercent: percent(body),
      source,
    };
    role.criteria.push(criterion);
  });

  return { roles, scoringNotes };
}
