import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialDemoState, recommendationsFor, recordPassportView, updatePersonalisationSettings } from '..';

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
