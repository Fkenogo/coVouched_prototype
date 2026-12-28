import { getAgencyState } from './agency';
import { isPlatformAccountActive } from './operator';
import { isOperatorPersona } from './operatorExtended';
import { photoSrc } from './photoFixtures';
import { uniqueSkills } from './skills';
import { draftOwnedBy, providedText, publicPerson, publicPhoto } from './passportPublic';
import { DemoState, DetailAccess, Passport, Person, PersonaId, SummaryField } from './types';

/**
 * Four separate controls: a passport is discoverable through a summary card; detailed access to a
 * private one needs the holder's approval; record visibility limits what any viewer sees; and none of
 * these grants evaluation, presentation or participation (those keep their own rules).
 */
type Holder = Exclude<PersonaId, 'visitor'>;

export const SUMMARY_FIELDS: SummaryField[] = ['summary', 'skills', 'availability', 'recentWork', 'records', 'representation'];

/** Public passports keep showing what their card showed before; private ones start with nothing extra. */
export const summaryShows = (passport: Passport, field: SummaryField): boolean =>
  passport.summaryFields?.[field] ??
  (passport.visibility === 'public' && field !== 'summary' && field !== 'representation');

export const isDiscoverable = (state: DemoState, passport: Passport): boolean =>
  passport.status === 'active' &&
  !isOperatorPersona(passport.ownerId) &&
  isPlatformAccountActive(state, passport.ownerId);

/** The holder's public-marked items, as they would read if the passport itself were public. */
export const viewAsPublic = (state: DemoState, ownerId: Holder): DemoState => ({
  ...state,
  passports: state.passports.map((p) => (p.ownerId === ownerId ? { ...p, visibility: 'public' as const } : p)),
});

/** Name, photo, headline and location: shown for every discoverable passport, where supplied. */
export function minimumSummary(state: DemoState, ownerId: Holder) {
  const person = state.people[ownerId];
  const draft = draftOwnedBy(state, ownerId);
  return {
    fullName: person.fullName,
    headlineEn: providedText(person.headlineEn),
    headlineFr: providedText(person.headlineFr),
    city: providedText(person.city),
    country: person.country,
    photo: person.photoData || (draft ? photoSrc(draft.profile.photoId) : publicPhoto(state, ownerId)),
  };
}

export function activeRepresentatives(state: DemoState, ownerId: Holder): string[] {
  return getAgencyState(state)
    .representations.filter((r) => r.personId === ownerId && r.status === 'active')
    .map((r) => state.organisations.find((o) => o.id === r.orgId)?.name)
    .filter((name): name is string => !!name);
}

/** The summary card's optional professional details, already reduced to what the holder shows. */
export function summaryDetails(state: DemoState, passport: Passport) {
  const owner = passport.ownerId;
  const shows = (f: SummaryField) => summaryShows(passport, f);
  const raw = state.people[owner];
  const person = publicPerson(viewAsPublic(state, owner), raw);
  // Choosing to show the summary text or skills on the card releases them there, and only there.
  return {
    summaryEn: shows('summary') ? raw.bioEn : '',
    summaryFr: shows('summary') ? raw.bioFr : '',
    skills: !shows('skills') ? [] : passport.summaryFields?.skills ? uniqueSkills([...person.skills, ...raw.skills]) : person.skills,
    availability: shows('availability') ? person.availability : undefined,
    representedBy: shows('representation') ? activeRepresentatives(state, owner) : [],
  };
}

const patch = (state: DemoState, ownerId: Holder, change: (p: Passport) => Passport): DemoState => ({
  ...state,
  passports: state.passports.map((p) => (p.ownerId === ownerId ? change(p) : p)),
});

export const setSummaryField = (state: DemoState, ownerId: Holder, field: SummaryField, shown: boolean): DemoState =>
  patch(state, ownerId, (p) => ({ ...p, summaryFields: { ...p.summaryFields, [field]: shown } }));

export const setDetailAccess = (state: DemoState, ownerId: Holder, value: DetailAccess): DemoState =>
  patch(state, ownerId, (p) => ({ ...p, detailAccess: value }));

export const accessRequestsOf = (state: DemoState) => state.accessRequests ?? [];

export const hasDetailAccess = (state: DemoState, passportId: string, viewerId: PersonaId): boolean =>
  accessRequestsOf(state).some(
    (r) => r.passportId === passportId && r.requesterId === viewerId && r.status === 'approved'
  );

export function requestAccess(
  state: DemoState,
  requesterId: PersonaId,
  passportId: string,
  purpose: string
): { nextState: DemoState; errorKey?: string } {
  const fail = (errorKey: string) => ({ nextState: state, errorKey });
  const passport = state.passports.find((p) => p.id === passportId);
  if (requesterId === 'visitor' || !isPlatformAccountActive(state, requesterId)) return fail('access.signInFirst');
  if (!passport || !isDiscoverable(state, passport) || passport.ownerId === requesterId) return fail('access.unavailable');
  if (passport.visibility !== 'private' || passport.detailAccess === 'closed') return fail('access.unavailable');
  if (
    accessRequestsOf(state).some(
      (r) => r.passportId === passportId && r.requesterId === requesterId && (r.status === 'pending' || r.status === 'approved')
    )
  ) {
    return fail('access.duplicate');
  }
  if (!purpose.trim()) return fail('access.purposeRequired');
  return {
    nextState: {
      ...state,
      accessRequests: [
        ...accessRequestsOf(state),
        {
          id: `access-${accessRequestsOf(state).length + 1}-${Math.random().toString(36).slice(2, 8)}`,
          passportId,
          ownerId: passport.ownerId,
          requesterId,
          purpose: purpose.trim(),
          status: 'pending' as const,
          createdAt: state.currentReferenceDate,
        },
      ],
    },
  };
}

function move(
  state: DemoState,
  id: string,
  actorField: 'ownerId' | 'requesterId',
  actor: PersonaId,
  from: 'pending' | 'approved',
  to: 'approved' | 'declined' | 'withdrawn' | 'cancelled'
): DemoState {
  if (!accessRequestsOf(state).some((r) => r.id === id && r[actorField] === actor && r.status === from)) return state;
  return {
    ...state,
    accessRequests: accessRequestsOf(state).map((r) =>
      r.id === id && r[actorField] === actor && r.status === from ? { ...r, status: to, respondedAt: state.currentReferenceDate } : r
    ),
  };
}

export const respondToAccess = (state: DemoState, holder: Holder, id: string, approve: boolean): DemoState =>
  move(state, id, 'ownerId', holder, 'pending', approve ? 'approved' : 'declined');
export const withdrawAccess = (state: DemoState, holder: Holder, id: string): DemoState =>
  move(state, id, 'ownerId', holder, 'approved', 'withdrawn');
export const cancelAccessRequest = (state: DemoState, requester: Holder, id: string): DemoState =>
  move(state, id, 'requesterId', requester, 'pending', 'cancelled');

/** The holder's own profile details. Only changed values are written, so a translation is not overwritten. */
export function updateProfile(
  state: DemoState,
  ownerId: Holder,
  input: { headline: string; summary: string; city: string; country: Person['country']; availability: Person['availability'] },
  lang: 'en' | 'fr'
): DemoState {
  const person = state.people[ownerId];
  const next: Person = { ...person, city: input.city.trim(), country: input.country, availability: input.availability };
  const headline = input.headline.trim();
  const summary = input.summary.trim();
  if (headline !== (lang === 'fr' ? person.headlineFr : person.headlineEn)) Object.assign(next, { headlineEn: headline, headlineFr: headline });
  if (summary !== (lang === 'fr' ? person.bioFr : person.bioEn)) Object.assign(next, { bioEn: summary, bioFr: summary });
  const draft = draftOwnedBy(state, ownerId);
  return {
    ...state,
    people: { ...state.people, [ownerId]: next },
    ...(draft
      ? { passportDraft: { ...draft, profile: { ...draft.profile, headline: next.headlineEn, summary: next.bioEn, city: next.city, country: next.country } } }
      : {}),
  };
}

/** Sets or, with an empty string, removes the holder's photograph. */
export function setPhotograph(state: DemoState, ownerId: Holder, dataUrl: string): DemoState {
  if (dataUrl && !(dataUrl.length < 200_000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(dataUrl))) return state;
  const draft = state.passportDraft?.ownerId === ownerId ? state.passportDraft : undefined;
  return {
    ...state,
    people: { ...state.people, [ownerId]: { ...state.people[ownerId], photoData: dataUrl || undefined } },
    ...(draft ? { passportDraft: { ...draft, profile: { ...draft.profile, photoId: '' } } } : {}),
  };
}
