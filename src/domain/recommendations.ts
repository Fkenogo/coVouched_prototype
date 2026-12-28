/**
 * Lightweight, deterministic For You recommendations for the prototype. Candidates and their facts come
 * only from what the viewer could already open: public content on a public passport, and the summary
 * card alone on a private one. Every reason names the fact it rests on. Not a ranking engine.
 */
import { normaliseOrgName } from './personalWorkspace';
import { projectPublicPassport, projectPublicSearch, type PublicPassportSummary } from './projections';
import { sameSkill } from './skills';
import type { DemoState, PersonaId } from './types';

type Holder = Exclude<PersonaId, 'visitor'>;

export interface ForYouPick {
  item: PublicPassportSummary;
  reasonEn: string;
  reasonFr: string;
}

interface Period { name: string; start: string; end: string }
interface Facts { skills: string[]; employers: Period[]; schools: Period[] }

const NONE = { country: 'all', sector: 'all', skill: 'all', availability: 'all', evidenceSource: 'all' } as const;
const HISTORY = 10;

export function recordPassportView(state: DemoState, viewer: PersonaId, passportId: string): DemoState {
  if (viewer === 'visitor' || !state.people[viewer]?.personalisationEnabled) return state;
  if (!state.passports.some((p) => p.id === passportId && p.ownerId !== viewer)) return state;
  const others = (state.passportViews ?? []).filter((v) => !(v.viewerId === viewer && v.passportId === passportId));
  const mine = [...others.filter((v) => v.viewerId === viewer), { viewerId: viewer, passportId }].slice(-HISTORY);
  return { ...state, passportViews: [...others.filter((v) => v.viewerId !== viewer), ...mine] };
}

/** Both sides must be dated: a missing start or end is never assumed to overlap. */
function overlap(a: Period, b: Period): [string, string] | undefined {
  if (!a.start || !a.end || !b.start || !b.end) return undefined;
  const from = a.start.slice(0, 4) > b.start.slice(0, 4) ? a.start.slice(0, 4) : b.start.slice(0, 4);
  const to = a.end.slice(0, 4) < b.end.slice(0, 4) ? a.end.slice(0, 4) : b.end.slice(0, 4);
  // Month precision is compared only as far as both sides state it.
  const n = Math.min(a.start.length, a.end.length, b.start.length, b.end.length);
  if (a.start.slice(0, n) > b.end.slice(0, n) || b.start.slice(0, n) > a.end.slice(0, n)) return undefined;
  return [from, to];
}

function ownFacts(state: DemoState, me: Holder): Facts {
  const records = state.workRecords.filter((r) => r.ownerId === me).map((r) => r.versions.find((v) => v.versionId === r.activeVersionId) ?? r.versions[r.versions.length - 1]);
  const draft = state.passportDraft?.ownerId === me ? state.passportDraft : undefined;
  return {
    skills: [...state.people[me].skills, ...(draft?.skills ?? []), ...records.flatMap((v) => v.skills)],
    employers: records.map((v) => ({ name: v.organisationName, start: v.startDate, end: v.isOngoing ? state.currentReferenceDate.slice(0, 7) : (v.endDate ?? '') })),
    schools: [
      ...state.credentials.filter((c) => c.ownerId === me && c.kind !== 'professional' && c.validity !== 'revoked').map((c) => ({ name: c.issuerName, start: c.startDate ?? '', end: c.endDate ?? '' })),
      ...(draft?.qualifications ?? []).map((q) => ({ name: q.institutionName, start: q.startDate, end: q.endDate })),
    ],
  };
}

function permittedFacts(state: DemoState, me: Holder, item: PublicPassportSummary): Facts {
  if (item.visibility === 'private') {
    return {
      skills: item.skills,
      employers: item.work ? [{ name: item.work.organisationName, start: '', end: '' }] : [],
      schools: item.qualification ? [{ name: item.qualification.institutionName, start: '', end: '' }] : [],
    };
  }
  const view = projectPublicPassport(state, item.passportId, me);
  if (!view.authorized) return { skills: item.skills, employers: [], schools: [] };
  return {
    skills: [...item.skills, ...view.records.flatMap((r) => r.activeVersion.skills), ...view.qualifications.flatMap((q) => q.skills)],
    employers: view.records.map((r) => ({ name: r.activeVersion.organisationName, start: r.activeVersion.startDate, end: r.activeVersion.isOngoing ? state.currentReferenceDate.slice(0, 7) : (r.activeVersion.endDate ?? '') })),
    schools: [
      ...view.qualifications.filter((q) => !q.validity).map((q) => ({ name: q.institutionName, start: q.declaredPeriod?.startDate ?? q.startDate, end: q.declaredPeriod?.endDate ?? q.endDate })),
      ...view.credentials.filter((c) => c.category !== 'professional' && c.validity !== 'revoked').map((c) => ({ name: c.institutionName, start: c.startDate, end: c.endDate })),
    ],
  };
}

const same = (a: string, b: string) => Boolean(a) && normaliseOrgName(a) === normaliseOrgName(b);
const shared = (a: string[], b: string[]) => a.find((x) => b.some((y) => sameSkill(x, y)));

function knownReason(state: DemoState, me: Holder, item: PublicPassportSummary, mine: Facts, theirs: Facts): [string, string] | undefined {
  const match = (a: Period[], b: Period[]) => {
    const pairs = a.flatMap((x) => b.filter((y) => same(x.name, y.name)).map((y) => ({ name: y.name, years: overlap(x, y) })));
    return pairs.find((p) => p.years) ?? pairs[0];
  };
  const work = match(mine.employers, theirs.employers);
  const school = match(mine.schools, theirs.schools);
  if (work?.years) return [`You both list ${work.name}, in overlapping periods`, `Vous mentionnez tous deux ${work.name}, à des périodes qui se recoupent`];
  if (school?.years) {
    const [a, b] = school.years;
    const span = a === b ? a : `${a}–${b}`;
    return [`Possible overlap at ${school.name} (${span})`, `Présence peut-être simultanée à ${school.name} (${span})`];
  }
  if (work) return [`You both list ${work.name}`, `Vous mentionnez tous deux ${work.name}`];
  if (school) return [`You both list ${school.name}`, `Vous mentionnez tous deux ${school.name}`];
  // Only endorsements the author made public, by someone this viewer is already connected with.
  const connected = new Set(state.relationships.filter((r) => r.status === 'accepted' && (r.fromPersonId === me || r.toPersonId === me)).map((r) => (r.fromPersonId === me ? r.toPersonId : r.fromPersonId)));
  const vouch = item.visibility === 'public' ? state.endorsements.find((e) => e.recipientPersonId === item.ownerId && e.visibility === 'public' && connected.has(e.endorserPersonId)) : undefined;
  if (vouch) return [`Publicly endorsed by your connection ${vouch.endorserName}`, `Recommandation publique de votre relation ${vouch.endorserName}`];
  return undefined;
}

export function recommendationsFor(state: DemoState, me: PersonaId): { forYou: ForYouPick[]; known: ForYouPick[] } {
  const empty = { forYou: [], known: [] };
  if (me === 'visitor' || !state.people[me]?.personalisationEnabled) return empty;
  const linked = new Set<string>(
    state.relationships.filter((r) => (r.status === 'accepted' || r.status === 'pending') && (r.fromPersonId === me || r.toPersonId === me)).flatMap((r) => [r.fromPersonId, r.toPersonId])
  );
  const all = projectPublicSearch(state, '', NONE).filter((i) => i.ownerId !== me);
  const mine = ownFacts(state, me);
  const person = state.people[me];
  const viewedIds = new Set((state.passportViews ?? []).filter((v) => v.viewerId === me).map((v) => v.passportId));
  const facts = new Map(all.map((i) => [i.passportId, permittedFacts(state, me, i)]));
  const viewedSkills = all.filter((i) => viewedIds.has(i.passportId)).flatMap((i) => facts.get(i.passportId)!.skills);

  const known: ForYouPick[] = [];
  const scored: (ForYouPick & { weight: number })[] = [];
  for (const item of all) {
    if (linked.has(item.ownerId)) continue;
    const theirs = facts.get(item.passportId)!;
    const knows = knownReason(state, me, item, mine, theirs);
    if (knows) {
      known.push({ item, reasonEn: knows[0], reasonFr: knows[1] });
      continue;
    }
    const add = (weight: number, reasonEn: string, reasonFr: string) => scored.push({ item, weight, reasonEn, reasonFr });
    const browsed = !viewedIds.has(item.passportId) && shared(theirs.skills, viewedSkills);
    const interest = shared(theirs.skills, person.interests);
    const expertise = shared(theirs.skills, mine.skills);
    const extra = theirs.skills.find((s) => !mine.skills.some((m) => sameSkill(s, m)));
    if (browsed) add(4, `Lists ${browsed}, like Work Passports you viewed`, `Mentionne ${browsed}, comme des Work Passports que vous avez consultés`);
    else if (interest) add(3, `Matches your interest in ${interest}`, `Correspond à votre intérêt pour ${interest}`);
    else if (expertise) add(3, `Shares your expertise in ${expertise}`, `Partage votre expertise : ${expertise}`);
    else if (person.sectorEn && item.sectorEn === person.sectorEn) {
      if (extra) add(2, `Adds ${extra} in your sector`, `Apporte « ${extra} » dans votre secteur`);
      else add(1, `Works in ${item.sectorEn}`, `Travaille dans le secteur « ${item.sectorFr} »`);
    }
  }
  const forYou = scored.sort((a, b) => b.weight - a.weight || a.item.fullName.localeCompare(b.item.fullName)).slice(0, 4).map(({ weight: _, ...r }) => r);
  return { forYou, known: known.slice(0, 4) };
}
