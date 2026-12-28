import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialDemoState, recommendationsFor, recordPassportView, updatePersonalisationSettings, projectPublicSearch, setPhotograph, registerDemoAccount, requestAccess, resetRegistrantSlot, requestItems } from '..';

const reasons = (r: ReturnType<typeof recommendationsFor>) => Object.fromEntries([...r.forYou, ...r.known].map((x) => [x.item.ownerId, x.reasonEn]));

test('reasons rest on listed employers, study periods and viewed passports', () => {
  const s = createInitialDemoState();
  const got = reasons(recommendationsFor(s, 'aline'));
  assert.match(got.grace, /Cedar Bridge.*overlapping/);
  assert.match(got.olivier, /Possible overlap at Great Lakes.*2015–2016/);
  const browsed = recordPassportView(s, 'aline', 'pp-kevin');
  assert.equal(browsed.passportViews!.length, 1);
});

test('without dates on both sides no overlap is claimed', () => {
  const s = createInitialDemoState();
  const undated = { ...s, credentials: s.credentials.map((c) => (c.ownerId === 'aline' ? { ...c, startDate: undefined } : c)) };
  assert.equal(reasons(recommendationsFor(undated, 'aline')).olivier, 'You both list Great Lakes University (Fictional)');
});

test('nothing hidden feeds a reason', () => {
  const s = createInitialDemoState();
  const hidden = {
    ...s,
    workRecords: s.workRecords.map((r) => (r.ownerId === 'grace' ? { ...r, visibility: 'private' as const } : r)),
    credentials: s.credentials.map((c) => (c.ownerId === 'olivier' ? { ...c, visibility: 'private' as const } : c)),
  };
  const text = Object.values(reasons(recommendationsFor(hidden, 'aline'))).join(' ');
  assert.doesNotMatch(text, /Cedar Bridge|Great Lakes/);
  // A private holder contributes only what the summary card shows.
  const amina = { ...s, passports: s.passports.map((p) => (p.id === 'pp-amina' ? { ...p, summaryFields: {} } : p)) };
  assert.equal(reasons(recommendationsFor(amina, 'aline')).amina, undefined);
});

test('turning personalisation off empties both groups and forgets views', () => {
  let s = recordPassportView(createInitialDemoState(), 'aline', 'pp-kevin');
  s = updatePersonalisationSettings(s, 'aline', false);
  assert.deepEqual(recommendationsFor(s, 'aline'), { forYou: [], known: [] });
  assert.deepEqual(s.passportViews, []);
  assert.equal(recordPassportView(s, 'aline', 'pp-kevin'), s);
});

test('a chosen photograph shows on the summary card, private or not, and can be removed', () => {
  const s = createInitialDemoState();
  const card = (x: typeof s) => projectPublicSearch(x, '', { country: 'all', sector: 'all', skill: 'all', availability: 'all', evidenceSource: 'all' }).find((i) => i.ownerId === 'mariam')!;
  const url = 'data:image/jpeg;base64,AAAA';
  const added = setPhotograph(s, 'mariam', url);
  assert.equal(card(added).photo, url);
  assert.equal(card(setPhotograph(added, 'mariam', '')).photo, undefined);
  assert.equal(setPhotograph(s, 'mariam', 'data:image/svg+xml;base64,AAAA'), s);
  assert.equal(setPhotograph(s, 'mariam', 'https://example.test/x.png'), s);
});

test('reusing the registrant slot keeps no browsing history, access request or invitation', () => {
  const made = registerDemoAccount(createInitialDemoState(), { fullName: 'First Person', email: 'first@example.org', password: 'Str0ng-pass-99' });
  assert.equal(made.outcome, 'created');
  let s = recordPassportView((made as { nextState: ReturnType<typeof createInitialDemoState> }).nextState, 'jeanne', 'pp-kevin');
  s = requestAccess(s, 'jeanne', 'pp-mariam', 'x').nextState;
  assert.equal(s.passportViews!.length, 1);
  const withAgency = { ...s, agency: { representations: [{ id: 'r', personId: 'jeanne' }], opportunities: [], presentations: [], recommendations: [], clients: [], clientReports: [], batches: [] } as never };
  const next = resetRegistrantSlot(withAgency);
  assert.equal(next.agency!.representations.length, 0);
  assert.deepEqual(requestItems(next, 'jeanne'), []);
  assert.deepEqual([next.passportViews ?? [], next.accessRequests ?? []], [[], []]);
});

test('opening a passport changes what is recommended, and says so', () => {
  const s = recordPassportView(createInitialDemoState(), 'aline', 'pp-olivier');
  assert.match(reasons(recommendationsFor(s, 'aline')).kevin, /like Work Passports you viewed/);
});
