/**
 * Requirements-driven discovery. Each requirement is checked with the same function the formal
 * evaluation uses, over only the evidence the firm may read. There is no percentage and no stored
 * rating: the order follows the listed counts.
 */
import type { DemoState, PersonaId } from './types';
import type { AssignmentRecord, AssignmentShortlistEntry, RubricCriterion, TeamDraftRole } from './evaluationTypes';
import { captureInstitutionalSnapshot, findAssignment, getActiveRubric, getEvaluationState, suggestShortlistCriterion } from './evaluation';
import { toRubricCriterion } from './teamEvaluation';
import { parseTeamRequirements } from './teamTor';
import { candidateSource, canSeePool, firmView, getBidderState, SEARCH_SCOPE, type CandidateSource } from './bidder';
import { isListedPublicly, publicLanguages, publicPerson } from './passportPublic';
import { getActiveVersion } from './evidence';
import { isOperatorPersona } from './operatorExtended';
import { isRepresented } from './agency';

type Id = Exclude<PersonaId, 'visitor'>;

export type MatchStatus = 'met' | 'not_met' | 'missing' | 'unverified';

export interface CriterionMatch {
  criterion: RubricCriterion;
  status: MatchStatus;
  reasonEn: string;
  reasonFr: string;
}

export interface CandidateMatch {
  personId: Id;
  passportId: string;
  name: string;
  headline: string;
  country: string;
  city: string;
  source: CandidateSource;
  /** null when it is not known; it is never assumed. */
  availability: string | null;
  skills: string[];
  languages: string[];
  records: { title: string; organisation: string; period: string; confirmed: boolean }[];
  credentials: string[];
  confirmedCredentials: string[];
  confirmedCount: number;
  experienceMonths: number;
  matches: CriterionMatch[];
  summary: { mandatoryMet: number; mandatoryTotal: number; mandatoryNotMet: number; missing: number; unverified: number; desirableMet: number };
}

export interface SearchFilters {
  query?: string;
  country?: string;
  source?: CandidateSource | 'saved' | 'all';
  skill?: string;
  language?: string;
  /** Matched against the work records the firm may read, never against free text elsewhere. */
  sector?: string;
  organisation?: string;
  position?: string;
  /** Country of assignment. A CV draft states none, so it cannot match. */
  workCountry?: string;
  availableOnly?: boolean;
  confirmedOnly?: boolean;
  minYears?: number;
  hideNotMet?: boolean;
  /** Recruitment agencies choose which sets to search. A person in any selected set is included. */
  within?: ('represented' | 'saved' | 'drafts' | 'wider')[];
}

const STATUS: Record<string, MatchStatus> = { met: 'met', partly_met: 'not_met', not_met: 'not_met', not_evidenced: 'missing', pending_verification: 'unverified' };

/** Months covered by the dated records, counting overlapping months once. */
function coveredMonths(periods: { startDate: string; endDate?: string; isOngoing: boolean }[], now: string) {
  const index = (d: string) => Number(d.slice(0, 4)) * 12 + Number(d.slice(5, 7) || '1') - 1;
  const months = new Set<number>();
  for (const p of periods) {
    if (!p.startDate) continue;
    for (let m = index(p.startDate); m <= index(p.isOngoing ? now : p.endDate || p.startDate); m++) months.add(m);
  }
  return months.size;
}

/** Requirements written as lines of text, read by the same parser the TOR intake uses. */
export function criteriaFromText(text: string): RubricCriterion[] {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => (/^[-*•]/.test(l) ? l : `- ${l}`));
  const role: TeamDraftRole | undefined = parseTeamRequirements(['Role: Search', 'Experience:', ...lines].join('\n'), 'search').roles[0];
  return (role?.criteria ?? []).map((c) => toRubricCriterion(role!, { ...c, mandatory: c.mandatory ?? !/desirable|souhaitable/i.test(c.text) }, false));
}

export function roleCriteria(state: DemoState, assignmentId: string, roleId: string): RubricCriterion[] {
  const assignment = findAssignment(state, assignmentId);
  const rubric = assignment && getActiveRubric(assignment);
  if (rubric?.status === 'approved') return rubric.criteria.filter((c) => c.roleId === roleId);
  const draft = assignment?.teamDraft?.roles.find((r) => r.id === roleId);
  return draft ? draft.criteria.map((c) => toRubricCriterion(draft, c, false)) : [];
}

export function searchWorkPassports(
  state: DemoState,
  actor: PersonaId,
  orgId: string,
  input: { assignmentId?: string; criteria?: RubricCriterion[]; filters?: SearchFilters } = {}
): CandidateMatch[] {
  // General discovery needs the search permission; looking through the saved pool needs pool access.
  if (!canSeePool(state, actor, orgId)) return [];
  // Only this firm's own assignment may widen what the search reads.
  if (input.assignmentId && !getBidderState(state).assignments.some((a) => a.id === input.assignmentId && a.orgId === orgId)) return [];
  const view = firmView(state, orgId);
  const scope = input.assignmentId ?? SEARCH_SCOPE;
  const filters = input.filters ?? {};
  const saved = new Set(state.partnerShortlists.filter((s) => s.partnerOrgId === orgId).map((s) => s.ownerId));
  const firmPeople = new Set((state.institutional?.memberships ?? []).filter((m) => m.orgId === orgId).map((m) => m.personId as string));
  const drafts = new Map(getBidderState(state).drafts.filter((d) => d.orgId === orgId).map((d) => [d.id, d]));
  const assignment = (findAssignment(view, scope) ?? { id: scope, rubricVersions: [] as AssignmentRecord['rubricVersions'] }) as AssignmentRecord;
  const criteria = input.criteria ?? [];
  const results: CandidateMatch[] = [];

  for (const passport of view.passports) {
    const id = passport.ownerId;
    if (id === actor || firmPeople.has(id) || isOperatorPersona(id) || passport.status !== 'active') continue;
    const source = candidateSource(view, orgId, id);
    if (!source || (state.operatorOps?.suspended ?? ['peter']).includes(id)) continue;
    // A share given to another of the firm's assignments does not open this search.
    const snapshot = captureInstitutionalSnapshot(view, scope, id, 'search');
    const person = view.people[id];
    const shown = isListedPublicly(view, id) ? publicPerson(view, person) : person;
    const granted = getEvaluationState(view).candidateShares.some((s) => s.assignmentId === scope && s.personId === id && s.status === 'granted');
    if (source === 'shared' && !granted && !snapshot.items.length) continue;

    const recordIds = new Set(snapshot.items.filter((i) => i.evidenceType === 'work_passport_record').map((i) => i.refId));
    const records = view.workRecords.filter((r) => recordIds.has(r.id));
    const versions = records.map(getActiveVersion);
    const confirmed = (refId: string) => snapshot.items.find((i) => i.refId === refId)?.verificationSource === 'independently_confirmed';
    const draft = drafts.get(id);
    // A claimant who keeps sharing with this firm shares the languages they reviewed too.
    const languages = draft && draft.status !== 'claimed' ? draft.languages : draft?.firmShare ? (person.claimedLanguages ?? []) : publicLanguages(view, id).map((l) => l.name);
    const skills = [...new Set([...shown.skills, ...versions.flatMap((v) => v.skills)])];
    const probe: AssignmentShortlistEntry = {
      id: `match-${id}`, assignmentId: scope, roleId: '', personId: id, addedByPersonId: actor as Id, addedAt: state.currentReferenceDate,
      status: 'shortlisted', snapshot, snapshotHistory: [], evidenceDecisions: [],
    };
    const matches = criteria.map((criterion): CriterionMatch => {
      const s = suggestShortlistCriterion(view, assignment, { ...probe, roleId: criterion.roleId }, criterion, 'search');
      return { criterion, status: STATUS[s.suggestedStatus] ?? 'missing', reasonEn: s.rationaleEn, reasonFr: s.rationaleFr };
    });
    const mandatory = matches.filter((m) => m.criterion.mandatory);
    const result: CandidateMatch = {
      personId: id,
      passportId: passport.id,
      name: person.fullName,
      headline: shown.headlineEn,
      country: shown.country,
      city: shown.city,
      source,
      availability: source === 'cv' || person.availability === 'not_currently_seeking' && draft ? null : person.availability,
      skills,
      languages,
      records: versions.map((v, i) => ({ title: v.roleTitle, organisation: v.organisationName, period: `${v.startDate} – ${v.isOngoing ? '…' : v.endDate ?? ''}`, confirmed: confirmed(records[i].id) })),
      credentials: snapshot.items.filter((i) => i.evidenceType === 'credential').map((i) => i.fields.title ?? i.label),
      confirmedCredentials: snapshot.items.filter((i) => i.evidenceType === 'credential' && i.verificationSource === 'independently_confirmed').map((i) => i.fields.title ?? i.label),
      confirmedCount: snapshot.items.filter((i) => i.verificationSource === 'independently_confirmed').length,
      experienceMonths: coveredMonths(versions, state.currentReferenceDate),
      matches,
      summary: {
        mandatoryMet: mandatory.filter((m) => m.status === 'met').length,
        mandatoryTotal: mandatory.length,
        mandatoryNotMet: mandatory.filter((m) => m.status === 'not_met').length,
        missing: matches.filter((m) => m.status === 'missing').length,
        unverified: matches.filter((m) => m.status === 'unverified').length,
        desirableMet: matches.filter((m) => !m.criterion.mandatory && m.status === 'met').length,
      },
    };

    const q = filters.query?.trim().toLowerCase();
    const haystack = [result.name, result.headline, result.city, result.country, ...skills, ...result.credentials, ...versions.flatMap((v) => [v.roleTitle, v.organisationName, v.sector, v.description])].join(' ').toLowerCase();
    if (q && !q.split(/\s+/).every((word) => haystack.includes(word))) continue;
    if (filters.country && filters.country !== 'all' && result.country !== filters.country) continue;
    if (filters.source === 'saved' ? !saved.has(id) : filters.source && filters.source !== 'all' && source !== filters.source) continue;
    if (filters.within && !filters.within.some((set) =>
      set === 'represented' ? isRepresented(state, orgId, id)
      : set === 'saved' ? saved.has(id)
      : set === 'drafts' ? source === 'cv'
      : source !== 'cv' && !isRepresented(state, orgId, id))) continue;
    if (filters.skill && !skills.some((s) => s.toLowerCase().includes(filters.skill!.toLowerCase()))) continue;
    if (filters.language && !languages.some((l) => l.toLowerCase().includes(filters.language!.toLowerCase()))) continue;
    const onRecord = (wanted: string | undefined, read: (v: (typeof versions)[number]) => string) =>
      !wanted || versions.some((v) => read(v).toLowerCase().includes(wanted.trim().toLowerCase()));
    if (!onRecord(filters.sector, (v) => v.sector) || !onRecord(filters.organisation, (v) => v.organisationName) || !onRecord(filters.position, (v) => v.roleTitle)) continue;
    if (filters.workCountry && filters.workCountry !== 'all' && (source === 'cv' || (draft && draft.status !== 'claimed') || !versions.some((v) => v.country === filters.workCountry))) continue;
    if (filters.availableOnly && (!result.availability || result.availability === 'not_currently_seeking')) continue;
    if (filters.confirmedOnly && !result.confirmedCount) continue;
    if (filters.minYears && result.experienceMonths < filters.minYears * 12) continue;
    if (filters.hideNotMet && result.summary.mandatoryNotMet) continue;
    // With requirements given, someone with nothing relevant at all is not a match.
    if (criteria.length && !matches.some((m) => m.status === 'met' || m.status === 'unverified' || m.status === 'not_met')) continue;
    results.push(result);
  }

  return results.sort(
    (a, b) =>
      a.summary.mandatoryNotMet - b.summary.mandatoryNotMet ||
      b.summary.mandatoryMet - a.summary.mandatoryMet ||
      b.summary.unverified - a.summary.unverified ||
      b.summary.desirableMet - a.summary.desirableMet ||
      b.experienceMonths - a.experienceMonths ||
      a.name.localeCompare(b.name)
  );
}
