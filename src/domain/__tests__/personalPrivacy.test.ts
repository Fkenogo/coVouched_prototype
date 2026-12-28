import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cancelAccessRequest,
  createInitialDemoState,
  isListedPublicly,
  projectPublicPassport,
  projectPublicSearch,
  requestAccess,
  respondToAccess,
  setDetailAccess,
  setRecordVisibility,
  setSummaryField,
  withdrawAccess,
  type DemoState,
} from '..';

const ALL = { country: 'all', sector: 'all', skill: 'all', availability: 'all', evidenceSource: 'all' } as const;
const search = (s: DemoState, q = '', filters = {}) => projectPublicSearch(s, q, { ...ALL, ...filters });
const aline = (s: DemoState) => search(s).find((r) => r.ownerId === 'aline');
const passportId = (s: DemoState) => s.passports.find((p) => p.ownerId === 'aline')!.id;
const makePrivate = (s: DemoState): DemoState => ({
  ...s,
  passports: s.passports.map((p) => (p.ownerId === 'aline' ? { ...p, visibility: 'private' as const } : p)),
});
const view = (s: DemoState, viewer: 'kevin' | 'visitor' | 'aline' = 'kevin') => projectPublicPassport(s, passportId(s), viewer);

test('a private passport is discoverable with the minimum summary only', () => {
  const s = makePrivate(createInitialDemoState());
  const card = aline(s)!;
  const person = s.people.aline;
  assert.equal(card.visibility, 'private');
  assert.equal(card.fullName, person.fullName);
  assert.equal(card.headlineEn, person.headlineEn);
  assert.equal(card.city, person.city);
  assert.deepEqual(card.skills, []);
  assert.equal(card.availability, undefined);
  assert.equal(card.work, undefined);
  assert.equal(card.qualification, undefined);
  assert.equal(card.publicRecordCount, 0);
  assert.equal(card.summaryEn, '');
  assert.deepEqual(card.representedBy, []);
  assert.equal(card.sectorEn, '');
  assert.equal(isListedPublicly(s, 'aline'), false);
});

test('search and filters never reveal what a private summary does not show', () => {
  const open = createInitialDemoState();
  const skill = aline(open)!.skills[0];
  const org = aline(open)!.work!.organisationName;
  const s = makePrivate(open);
  const found = (rows: ReturnType<typeof search>) => rows.some((r) => r.ownerId === 'aline');
  assert.equal(found(search(s, skill)), false);
  assert.equal(found(search(s, org)), false);
  assert.equal(found(search(s, '', { skill })), false);
  assert.equal(found(search(s, '', { availability: s.people.aline.availability })), false);
  assert.equal(found(search(s, s.people.aline.fullName)), true);
  const shown = setSummaryField(s, 'aline', 'skills', true);
  assert.equal(found(search(shown, skill)), true);
  assert.equal(found(search(shown, org)), false);
});

test('the holder adds summary details one at a time, and private records stay hidden', () => {
  let s = setSummaryField(makePrivate(createInitialDemoState()), 'aline', 'recentWork', true);
  assert.ok(aline(s)!.work);
  assert.deepEqual(aline(s)!.skills, []);
  for (const r of s.workRecords.filter((x) => x.ownerId === 'aline')) s = setRecordVisibility(s, r.id, 'private');
  assert.equal(aline(s)!.work, undefined);
});

test('a public passport may hide optional summary details without becoming private', () => {
  const s = setSummaryField(createInitialDemoState(), 'aline', 'skills', false);
  assert.deepEqual(aline(s)!.skills, []);
  assert.equal(view(s).authorized, true);
});

test('suspended and unpublished passports are not discoverable', () => {
  const s = createInitialDemoState();
  const off = { ...s, passports: s.passports.map((p) => (p.ownerId === 'aline' ? { ...p, status: 'inactive' as const } : p)) };
  assert.equal(aline(off), undefined);
});

test('detailed access to a private passport needs the holder to approve that one viewer', () => {
  let s = makePrivate(createInitialDemoState());
  assert.equal(view(s).authorized, false);
  assert.ok(requestAccess(s, 'visitor', passportId(s), 'Hiring').errorKey);
  assert.ok(requestAccess(s, 'aline', passportId(s), 'Me').errorKey);
  assert.ok(requestAccess(s, 'kevin', passportId(s), '  ').errorKey);
  const asked = requestAccess(s, 'kevin', passportId(s), 'Possible project');
  assert.equal(asked.errorKey, undefined);
  s = asked.nextState;
  const id = s.accessRequests![0].id;
  assert.equal(view(s).authorized, false);
  assert.ok(requestAccess(s, 'kevin', passportId(s), 'Again').errorKey, 'no duplicate');
  assert.equal(respondToAccess(s, 'kevin', id, true), s, 'only the holder answers');
  s = respondToAccess(s, 'aline', id, true);
  assert.equal(view(s).authorized, true);
  assert.equal(view(s, 'visitor').authorized, false);
  assert.equal(isListedPublicly(s, 'aline'), false, 'approval grants nothing institutional');
  assert.equal(view(withdrawAccess(s, 'aline', id)).authorized, false);
});

test('approval never exposes a record the holder keeps private', () => {
  let s = makePrivate(createInitialDemoState());
  const hidden = s.workRecords.find((r) => r.ownerId === 'aline' && r.visibility === 'public')!.id;
  s = setRecordVisibility(s, hidden, 'private');
  s = requestAccess(s, 'kevin', passportId(s), 'Project').nextState;
  s = respondToAccess(s, 'aline', s.accessRequests![0].id, true);
  const detail = view(s);
  assert.ok(detail.authorized);
  assert.ok(!detail.records.some((r) => r.recordId === hidden));
});

test('declined, cancelled and closed access give no detail', () => {
  let s = makePrivate(createInitialDemoState());
  s = requestAccess(s, 'kevin', passportId(s), 'Project').nextState;
  const id = s.accessRequests![0].id;
  assert.equal(view(respondToAccess(s, 'aline', id, false)).authorized, false);
  const cancelled = cancelAccessRequest(s, 'kevin', id);
  assert.equal(cancelled.accessRequests![0].status, 'cancelled');
  assert.equal(respondToAccess(cancelled, 'aline', id, true), cancelled);
  const closed = setDetailAccess(makePrivate(createInitialDemoState()), 'aline', 'closed');
  assert.ok(requestAccess(closed, 'kevin', passportId(closed), 'Project').errorKey);
});

test('private matching reads only the text the card shows, not other records, descriptions or hidden skills', () => {
  let s = makePrivate(createInitialDemoState());
  s = setSummaryField(s, 'aline', 'recentWork', true);
  s = setSummaryField(s, 'aline', 'records', true);
  const card = aline(s)!;
  const shownText = JSON.stringify([card.work, card.qualification, card.skills, card.headlineEn, card.fullName, card.city, card.country]).toLowerCase();
  const hidden = s.workRecords
    .filter((r) => r.ownerId === 'aline' && r.visibility === 'public')
    .flatMap((r) => {
      const v = r.versions[r.versions.length - 1];
      return [v.organisationName, v.roleTitle, v.description, ...v.skills];
    })
    .filter((x) => x && !shownText.includes(x.toLowerCase()) && !s.people.aline.headlineFr.toLowerCase().includes(x.toLowerCase()));
  assert.ok(hidden.length > 0);
  for (const term of hidden) assert.equal(search(s, term).some((r) => r.ownerId === 'aline'), false, term);
  assert.deepEqual(card.evidenceCategories, []);
});

test('turning a card detail on and off never changes the holder’s own field choices', () => {
  const s = createInitialDemoState();
  const withDraft = { ...s, passportDraft: { ownerId: 'jeanne', profile: {}, fields: { summary: 'private', skills: 'private' }, qualifications: [], languages: [], hiddenItems: [] } } as unknown as DemoState;
  const on = setSummaryField(withDraft, 'jeanne', 'summary', true);
  assert.equal(on.passportDraft, withDraft.passportDraft);
});

test('skills the holder marked private stay off a default card until they choose to show them', () => {
  const s = createInitialDemoState();
  const hidden = {
    ...s,
    people: { ...s.people, jeanne: { ...s.people.jeanne, skills: ['Zzprivateskill'] } },
    passports: [...s.passports.filter((p) => p.ownerId !== 'jeanne'), { id: 'pp-jeanne', ownerId: 'jeanne' as const, status: 'active' as const, visibility: 'public' as const }],
    passportDraft: { ownerId: 'jeanne', profile: {}, fields: { summary: 'private', skills: 'private' }, qualifications: [], languages: [], hiddenItems: [] },
  } as unknown as DemoState;
  const card = (x: DemoState) => search(x).find((r) => r.ownerId === 'jeanne')!;
  assert.deepEqual(card(hidden).skills, []);
  assert.deepEqual(card(setSummaryField(hidden, 'jeanne', 'skills', true)).skills, ['Zzprivateskill']);
});
