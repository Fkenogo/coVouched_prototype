/**
 * Deterministic reading of a CV laid out under recognised headings. It is not AI extraction:
 * anything it cannot place is listed as not interpreted, and nothing is filled in by guesswork.
 */
import type { Country } from './types';
import type { CvProfile, CvQualification, CvRecord } from './bidderTypes';

const COUNTRIES: Country[] = ['Burundi', 'Rwanda', 'Kenya', 'Uganda', 'Tanzania'] as Country[];

type Section = 'head' | 'experience' | 'qualifications' | 'certifications' | 'skills' | 'languages' | 'other';

const HEADINGS: [RegExp, Section][] = [
  [/^(experience|employment( history)?|work experience|projects?( and work)?|exp[ée]riences?( professionnelles?)?|projets?)$/i, 'experience'],
  [/^(education|qualifications?|formation|dipl[ôo]mes?)$/i, 'qualifications'],
  [/^(certifications?|registrations?|professional (credentials|registration)|certificats?|inscriptions?( professionnelles?)?)$/i, 'certifications'],
  [/^(skills|expertise|comp[ée]tences)$/i, 'skills'],
  [/^(languages?|langues?)$/i, 'languages'],
  [/^(profile|summary|profil|references|r[ée]f[ée]rences)$/i, 'other'],
];

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTHS_FR = ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'];

/** `2021-03`, `2021`, `Mar 2021` or `mars 2021`. Anything else is left empty. */
export function cvDate(text: string): string {
  const t = text.trim().toLowerCase();
  if (/^\d{4}-(0[1-9]|1[0-2])$/.test(t) || /^\d{4}$/.test(t)) return t;
  const m = /^([a-zéû]+)\.?\s+(\d{4})$/.exec(t);
  if (!m) return '';
  const word = m[1];
  const fr = MONTHS_FR.findIndex((x) => word.startsWith(x));
  const index = fr >= 0 ? fr : MONTHS.findIndex((x) => word.startsWith(x));
  return index < 0 ? '' : `${m[2]}-${String(index + 1).padStart(2, '0')}`;
}

const split = (line: string) => line.split('|').map((x) => x.trim());
const titleAndPlace = (text: string): [string, string] => {
  const m = /^(.*?)\s+(?:—|–|--| at | chez )\s*(.*)$/i.exec(text);
  return m ? [m[1].trim(), m[2].trim()] : [text.trim(), ''];
};
const list = (text: string) => text.split(/[,;•]/).map((x) => x.trim()).filter(Boolean);

export function parseCv(text: string): CvProfile & { notInterpreted: string[] } {
  const profile: CvProfile = { fullName: '', email: '', phone: '', headline: '', country: '', city: '', languages: [], skills: [], records: [], qualifications: [] };
  const notInterpreted: string[] = [];
  let section: Section = 'head';
  let record: CvRecord | null = null;

  for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim().replace(/^#{1,3}\s*/, '');
    if (!line) continue;
    const heading = HEADINGS.find(([re]) => re.test(line.replace(/:$/, '')));
    if (heading) {
      section = heading[1];
      record = null;
      continue;
    }
    const bullet = /^[-*•]\s+/.test(line);
    const body = line.replace(/^[-*•]\s+/, '');
    const labelled = /^(name|nom|e-?mail|courriel|phone|t[ée]l[ée]phone|t[ée]l|location|lieu|address|adresse|headline|title|titre|skills|comp[ée]tences|languages|langues)\s*:\s*(.+)$/i.exec(body);
    if (labelled) {
      const key = labelled[1].toLowerCase();
      const value = labelled[2].trim();
      if (/^(name|nom)$/.test(key)) profile.fullName = value;
      else if (/mail|courriel/.test(key)) profile.email = value.toLowerCase();
      else if (/^(phone|t[ée]l)/.test(key)) profile.phone = value;
      else if (/^(location|lieu|address|adresse)$/.test(key)) {
        const parts = list(value);
        const country = COUNTRIES.find((c) => parts.some((p) => p.toLowerCase() === c.toLowerCase()));
        profile.country = country ?? '';
        profile.city = parts.find((p) => p.toLowerCase() !== country?.toLowerCase()) ?? '';
      } else if (/skills|comp/.test(key)) profile.skills.push(...list(value));
      else if (/lang/.test(key)) profile.languages.push(...list(value));
      else profile.headline = value;
      continue;
    }
    if (section === 'head') {
      if (!profile.fullName && /^\p{Lu}[\p{L}'’.-]+(\s+\p{Lu}[\p{L}'’.-]+){1,3}$/u.test(body)) profile.fullName = body;
      else notInterpreted.push(body);
      continue;
    }
    if (section === 'experience') {
      const parts = split(body);
      const dates = parts.length > 1 ? /^(.+?)\s*(?:–|—| to | à |\s-\s)\s*(.+)$/.exec(parts[1]) : null;
      if (!bullet && parts.length > 1) {
        const [roleTitle, organisationName] = titleAndPlace(parts[0]);
        const ongoing = Boolean(dates && /^(present|current|à ce jour|en cours|présent)$/i.test(dates[2].trim()));
        record = {
          tempId: `rec-${profile.records.length + 1}`,
          roleTitle,
          organisationName,
          startDate: cvDate(dates ? dates[1] : parts[1]),
          endDate: ongoing || !dates ? '' : cvDate(dates[2]),
          isOngoing: ongoing,
          location: parts[2] ?? '',
          description: '',
          sourceLine: body,
        };
        profile.records.push(record);
      } else if (bullet && record) {
        record.description = `${record.description} ${body}`.trim();
      } else notInterpreted.push(body);
      continue;
    }
    if (section === 'qualifications' || section === 'certifications') {
      const parts = split(body);
      const [title, institutionName] = titleAndPlace(parts[0]);
      const year = /\d{4}/.exec(parts[1] ?? '')?.[0] ?? '';
      if (!institutionName && !year) {
        notInterpreted.push(body);
        continue;
      }
      const kind: CvQualification['kind'] =
        /regist|licen[cs]e|chartered|inscri|practitioner|ordre\b/i.test(title) ? 'registration' : section === 'qualifications' ? 'degree' : 'certificate';
      profile.qualifications.push({ tempId: `qual-${profile.qualifications.length + 1}`, kind, title, institutionName, year, sourceLine: body });
      continue;
    }
    // An unrecognised "Label: value" line is not a skill or a language.
    if (/^[\p{L} ]{3,24}:/u.test(body)) notInterpreted.push(body);
    else if (section === 'skills') profile.skills.push(...list(body));
    else if (section === 'languages') profile.languages.push(...list(body));
    else notInterpreted.push(body);
  }
  return { ...profile, notInterpreted };
}

/** Fictional CVs for the walkthrough. */
export const SAMPLE_BID_CVS = [
  {
    id: 'comms',
    fileName: 'CV_Claire_Niyonsaba_synthetic.txt',
    en: 'Synthetic CV — communications (English)',
    fr: 'CV synthétique — communication (anglais)',
    text: `Claire Niyonsaba
Email: claire.niyonsaba@example.com
Phone: +257 79 000 111
Location: Bujumbura, Burundi
Headline: Public health communications lead

EXPERIENCE
Communications Lead — Umoja Health Network (Fictional) | 2018-02 – 2024-12 | Bujumbura
- Led bilingual public health communications and community feedback campaigns.
Communications Officer — Lake District Programme (Fictional) | 2015-03 – 2018-01 | Gitega
- Delivered communications materials and radio outreach.

EDUCATION
Bachelor degree in Communications — Great Lakes University (Fictional) | 2014

SKILLS
Bilingual campaigns, Community engagement, Radio production

LANGUAGES
French, Kirundi, English

Hobbies: hill walking
`,
  },
  {
    id: 'logistics',
    fileName: 'CV_Patrick_Habarugira_synthetic.txt',
    en: 'Synthetic CV — logistics (French)',
    fr: 'CV synthétique — logistique (français)',
    text: `Patrick Habarugira
Courriel: patrick.habarugira@example.com
Lieu: Kigali, Rwanda
Titre: Spécialiste en logistique

EXPÉRIENCES
Logistics Specialist — Virunga Distribution (Fictional) | mars 2016 – en cours | Kigali
- Cross-border logistics design and supplier onboarding.

FORMATION
Diplôme en gestion de la chaîne logistique — Institut Régional (Fictional) | 2015

INSCRIPTIONS
Registered Supply-Chain Practitioner — Supply-Chain Board (Fictional) | 2019

LANGUES
Français, Kinyarwanda
`,
  },
  {
    id: 'team-lead',
    fileName: 'CV_Diane_Mukamana_synthetic.txt',
    en: 'Synthetic CV — team leader',
    fr: 'CV synthétique — chef d’équipe',
    text: `Diane Mukamana
Email: diane.mukamana@example.com
Location: Kigali, Rwanda
Headline: Infrastructure programme manager

EXPERIENCE
Infrastructure Programme Manager — Akagera Infrastructure Partners (Fictional) | 2012-01 – 2024-12 | Kigali
- Led infrastructure programme management for industrial zones and transport works.

EDUCATION
Master degree in Engineering Management — Great Lakes University (Fictional) | 2011
`,
  },
  {
    id: 'civil',
    fileName: 'CV_Samuel_Nkurunziza_synthetic.txt',
    en: 'Synthetic CV — civil engineer',
    fr: 'CV synthétique — ingénieur civil',
    text: `Samuel Nkurunziza
Email: samuel.nkurunziza@example.com
Location: Kigali, Rwanda
Headline: Civil infrastructure engineer

EXPERIENCE
Civil Infrastructure Engineer — Ruzizi Works Consortium (Fictional) | 2015-02 – 2024-11 | Kigali
- Designed civil infrastructure: access roads and drainage, and supervised works.

EDUCATION
Bachelor degree in Civil Engineering — Great Lakes University (Fictional) | 2014

REGISTRATIONS
Registered Professional Engineer — Engineers Board (Fictional) | 2018
`,
  },
  {
    id: 'civil-junior',
    fileName: 'CV_Yves_Hakizimana_synthetic.txt',
    en: 'Synthetic CV — junior civil engineer',
    fr: 'CV synthétique — ingénieur civil junior',
    text: `Yves Hakizimana
Email: yves.hakizimana@example.com
Location: Kigali, Rwanda
Headline: Junior civil engineer

EXPERIENCE
Civil Infrastructure Engineer — Nyabarongo Roads Studio (Fictional) | 2023-01 – 2024-10 | Kigali
- Assisted civil infrastructure design for rural roads.

EDUCATION
Bachelor degree in Civil Engineering — Great Lakes University (Fictional) | 2022
`,
  },
  {
    id: 'environment',
    fileName: 'CV_Solange_Irakoze_synthetic.txt',
    en: 'Synthetic CV — environment (no degree listed)',
    fr: 'CV synthétique — environnement (sans diplôme indiqué)',
    text: `Solange Irakoze
Email: solange.irakoze@example.com
Location: Kigali, Rwanda
Headline: Environmental assessment specialist

EXPERIENCE
Environmental Assessment Specialist — Kivu Green Advisory (Fictional) | 2017-03 – 2024-09 | Kigali
- Led environmental assessment studies for road and water projects.
`,
  },
];

/** Id for an entry a person adds by hand. Never derived from the list length, which shrinks on removal. */
export const newCvEntryId = (prefix: 'rec' | 'qual') => `${prefix}-m${Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('')}`;
