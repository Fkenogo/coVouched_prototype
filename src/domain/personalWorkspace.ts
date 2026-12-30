import type { DemoState, Organisation, PersonaId, Relationship } from './types';
import { projectPublicPassport } from './projections';
import { publicPerson } from './passportPublic';

/* ------------------------------------------------------------------ */
/* Personal navigation and route guard                                  */
/* ------------------------------------------------------------------ */

/**
 * Routes that used to be standalone personal destinations but belong inside another journey.
 * They must never reopen as personal administration screens.
 */
export const RETIRED_PERSONAL_ROUTES = ['org-directory'] as const;

export type PersonalRouteNotice = 'directory_moved' | 'claim_moved';

export interface RouteResolution {
  route: string;
  notice?: PersonalRouteNotice;
}

/**
 * Resolves a requested personal route to a safe, authorised destination.
 *  - `org-directory`: the shared directory is no longer personal administration. It is used while
 *    entering records. Institutions claim from their own workspace. Redirects to My Passport.
 *  - `claim-invite`: only reachable by a direct invitation (demo claim token or the invitation
 *    link inside passport creation). Anything else lands on the dashboard with an explanation.
 *  - `cv-import`: only inside passport creation; before the passport is started it is the welcome.
 */
export function resolvePersonalRoute(
  route: string,
  ctx: { viaInvitation?: boolean; passportStarted?: boolean } = {}
): RouteResolution {
  if ((RETIRED_PERSONAL_ROUTES as readonly string[]).includes(route)) {
    return { route: 'my-passport', notice: 'directory_moved' };
  }
  // Kept working for older links: representation lives in Profile, sharing in Settings.
  if (route === 'agencies') return { route: 'profile' };
  if (route === 'share') return { route: 'settings' };
  if (route === 'claim-invite' && !ctx.viaInvitation) {
    return { route: 'for-you', notice: 'claim_moved' };
  }
  if (route === 'cv-import' && ctx.passportStarted === false) {
    return { route: 'my-passport' };
  }
  return { route };
}

const HONORIFICS = /^(dr|prof|mr|mrs|ms|mme|m|me|ir|eng)\.?$/i;

/** First and last initial, ignoring titles: "Dr. Mariam Nantongo" is MN. */
export function initialsOf(name: string): string {
  const words = name.split(/\s+/).filter((w) => /\p{L}/u.test(w) && !HONORIFICS.test(w));
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((w) => (w.match(/\p{L}/u) as RegExpMatchArray)[0]).join('').toUpperCase();
}

/** Items shown in personal navigation. Used for every personal persona, on desktop and mobile. */
export type PersonalNavId =
  | 'for-you'
  | 'my-passport'
  | 'opportunities'
  | 'discover'
  | 'requests'
  | 'connections'
  | 'profile'
  | 'settings';

export function personalNavIds(opts: { hasPassport: boolean }): {
  primary: PersonalNavId[];
  secondary: PersonalNavId[];
} {
  // A brand-new account has no passport: nothing that depends on one (requests, connections, sharing).
  if (!opts.hasPassport) {
    return { primary: ['for-you', 'my-passport', 'discover'], secondary: ['settings'] };
  }
  return {
    primary: ['for-you', 'my-passport', 'opportunities', 'discover', 'requests', 'connections'],
    // Personal administration, grouped together.
    secondary: ['profile', 'settings'],
  };
}

/* ------------------------------------------------------------------ */
/* Organisation directory (shared library)                              */
/* ------------------------------------------------------------------ */

const LEGAL_SUFFIX =
  /\b(ltd|limited|llc|inc|incorporated|plc|sarl|sa|sas|gmbh|ngo|asbl|co|corp|company)\b/g;

/** Normalised form used to spot obvious duplicates ("Cedar Health Ltd." vs "cedar health"). */
export function normaliseOrgName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .replace(LEGAL_SUFFIX, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findOrganisationByName(
  organisations: Organisation[],
  name: string
): Organisation | undefined {
  const n = normaliseOrgName(name);
  if (!n) return undefined;
  return organisations.find((o) => normaliseOrgName(o.name) === n);
}

/** Directory search as the user types. Empty query returns nothing: no random suggestions. */
export function searchOrganisations(organisations: Organisation[], query: string, limit = 5): Organisation[] {
  const q = normaliseOrgName(query);
  if (!q) return [];
  const scored = organisations
    .map((o) => {
      const n = normaliseOrgName(o.name);
      let score = 0;
      if (n === q) score = 100;
      else if (n.startsWith(q)) score = 80;
      else if (n.includes(q)) score = 60;
      else if (q.length >= 3 && q.split(' ').some((t) => t.length >= 3 && n.includes(t))) score = 30;
      return { o, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.o.name.localeCompare(b.o.name));
  return scored.slice(0, limit).map((x) => x.o);
}

export type DirectoryStanding = 'unclaimed' | 'pending' | 'verified' | 'declined';

/** Unclaimed (anyone can reference it) is distinct from a verified, claimed organisation. */
export function directoryStanding(org: Organisation): DirectoryStanding {
  switch (org.claimStatus) {
    case 'approved':
      return 'verified';
    case 'under_review':
    case 'requested':
      return 'pending';
    case 'declined':
      return 'declined';
    default:
      return 'unclaimed';
  }
}

/* ------------------------------------------------------------------ */
/* Connections                                                          */
/* ------------------------------------------------------------------ */

type RealPerson = Exclude<PersonaId, 'visitor'>;

export function relationshipBetween(
  state: DemoState,
  a: RealPerson,
  b: RealPerson
): Relationship | undefined {
  const between = state.relationships.filter(
    (r) =>
      r.status !== 'suggested' &&
      r.status !== 'declined' &&
      ((r.fromPersonId === a && r.toPersonId === b) || (r.fromPersonId === b && r.toPersonId === a))
  );
  return between.find((r) => r.status === 'accepted') ?? between[0];
}

export function canRequestConnection(
  state: DemoState,
  from: RealPerson,
  to: RealPerson
): { ok: true } | { ok: false; reason: 'self' | 'pending' | 'connected' } {
  if (from === to) return { ok: false, reason: 'self' };
  const rel = relationshipBetween(state, from, to);
  if (rel?.status === 'accepted') return { ok: false, reason: 'connected' };
  if (rel?.status === 'pending') return { ok: false, reason: 'pending' };
  return { ok: true };
}

export function passportIdOf(state: DemoState, personId: RealPerson): string | undefined {
  return state.passports.find((p) => p.ownerId === personId)?.id;
}

/** The passport id only if the viewer is authorised to open it. Never reveals private passports. */
export function accessiblePassportId(
  state: DemoState,
  personId: RealPerson,
  viewerId: RealPerson
): string | undefined {
  const id = passportIdOf(state, personId);
  if (!id) return undefined;
  return projectPublicPassport(state, id, viewerId).authorized ? id : undefined;
}

export interface ConnectionEntry {
  relationshipId: string;
  personId: RealPerson;
  name: string;
  headlineEn: string;
  headlineFr: string;
  type: Relationship['type'];
  sharedContext: string;
  passportId?: string;
}

export interface PendingEntry extends ConnectionEntry {
  direction: 'incoming' | 'outgoing';
}

export type SuggestionReason =
  | { kind: 'shared_organisation'; organisation: string }
  | { kind: 'shared_sector'; sectorEn: string; sectorFr: string }
  | { kind: 'shared_context'; text: string };

export interface SuggestedEntry {
  personId: RealPerson;
  name: string;
  headlineEn: string;
  headlineFr: string;
  passportId: string;
  reasons: SuggestionReason[];
}

function entryFor(state: DemoState, me: RealPerson, rel: Relationship): ConnectionEntry {
  const otherId = rel.fromPersonId === me ? rel.toPersonId : rel.fromPersonId;
  const other = publicPerson(state, state.people[otherId]);
  return {
    relationshipId: rel.id,
    personId: otherId,
    name: other.fullName,
    headlineEn: other.headlineEn,
    headlineFr: other.headlineFr,
    type: rel.type,
    sharedContext: rel.sharedContext,
    passportId: accessiblePassportId(state, otherId, me),
  };
}

export function connectionOverview(
  state: DemoState,
  me: RealPerson
): { connected: ConnectionEntry[]; pending: PendingEntry[]; suggested: SuggestedEntry[] } {
  const mine = state.relationships.filter((r) => r.fromPersonId === me || r.toPersonId === me);
  const connected = mine.filter((r) => r.status === 'accepted').map((r) => entryFor(state, me, r));
  const pending: PendingEntry[] = mine
    .filter((r) => r.status === 'pending')
    .map((r) => ({
      ...entryFor(state, me, r),
      direction: r.toPersonId === me ? ('incoming' as const) : ('outgoing' as const),
    }));

  const excluded = new Set<string>([me]);
  for (const r of mine) {
    if (r.status === 'accepted' || r.status === 'pending') {
      excluded.add(r.fromPersonId === me ? r.toPersonId : r.fromPersonId);
    }
  }

  // Context from my own records and what others have made public. Private records never feed a suggestion.
  const myOrgs = new Set(
    state.workRecords
      .filter((r) => r.ownerId === me)
      .map((r) => {
        const v = r.versions.find((x) => x.versionId === r.activeVersionId) ?? r.versions[r.versions.length - 1];
        return normaliseOrgName(v?.organisationName ?? '');
      })
      .filter(Boolean)
  );
  const mySector = state.people[me].sectorEn.trim().toLowerCase();

  const suggested: SuggestedEntry[] = [];
  const seen = new Set<string>();
  const add = (e: SuggestedEntry) => {
    if (seen.has(e.personId)) {
      const existing = suggested.find((s) => s.personId === e.personId);
      existing?.reasons.push(...e.reasons);
    } else {
      seen.add(e.personId);
      suggested.push(e);
    }
  };

  // Suggestions that were explicitly prepared for this person.
  for (const r of mine.filter((x) => x.status === 'suggested')) {
    const otherId = r.fromPersonId === me ? r.toPersonId : r.fromPersonId;
    if (excluded.has(otherId)) continue;
    const pid = accessiblePassportId(state, otherId, me);
    if (!pid) continue;
    const o = publicPerson(state, state.people[otherId]);
    add({
      personId: otherId,
      name: o.fullName,
      headlineEn: o.headlineEn,
      headlineFr: o.headlineFr,
      passportId: pid,
      reasons: [{ kind: 'shared_context', text: r.sharedContext }],
    });
  }

  for (const p of state.passports) {
    const otherId = p.ownerId;
    if (excluded.has(otherId)) continue;
    const proj = projectPublicPassport(state, p.id, me);
    if (!proj.authorized) continue;
    const reasons: SuggestionReason[] = [];
    for (const rec of proj.records) {
      const nm = rec.activeVersion.organisationName;
      if (myOrgs.has(normaliseOrgName(nm))) {
        if (!reasons.some((x) => x.kind === 'shared_organisation' && x.organisation === nm)) {
          reasons.push({ kind: 'shared_organisation', organisation: nm });
        }
      }
    }
    const o = publicPerson(state, state.people[otherId]);
    if (mySector && o.sectorEn.trim().toLowerCase() === mySector) {
      reasons.push({ kind: 'shared_sector', sectorEn: o.sectorEn, sectorFr: o.sectorFr });
    }
    if (reasons.length === 0) continue;
    add({
      personId: otherId,
      name: o.fullName,
      headlineEn: o.headlineEn,
      headlineFr: o.headlineFr,
      passportId: p.id,
      reasons,
    });
  }

  return { connected, pending, suggested };
}
