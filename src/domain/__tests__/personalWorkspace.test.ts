import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addEndorsementOrRecommendation,
  addWorkRecord,
  canRequestConnection,
  connectionOverview,
  createInitialDemoState,
  directoryStanding,
  findOrganisationByName,
  normaliseOrgName,
  personalNavIds,
  requestRelationship,
  resolvePersonalRoute,
  respondToRelationship,
  searchOrganisations,
  setPassportVisibilityAndActivate,
  accessiblePassportId,
  type DemoState,
  type WorkRecordInput,
} from '../index';

const rec = (over: Partial<WorkRecordInput> = {}): WorkRecordInput => ({
  engagementType: 'employment',
  organisationName: 'Cedar Bridge Communications',
  roleTitle: 'Officer',
  startDate: '2023-01',
  endDate: '2023-06',
  isOngoing: false,
  location: 'Kigali',
  country: 'Rwanda',
  sector: 'Health',
  description: 'Did things.',
  skills: ['Writing'],
  visibility: 'public',
  ...over,
});

/* ---------------- navigation and route guard ---------------- */

test('personal navigation never offers CV import, organisation directory or partner claim', () => {
  for (const hasPassport of [true, false]) {
    const all = [...personalNavIds({ hasPassport }).primary, ...personalNavIds({ hasPassport }).secondary] as string[];
    for (const banned of ['cv-import', 'org-directory', 'claim-invite']) {
      assert.equal(all.includes(banned), false, `${banned} must not be in nav (hasPassport=${hasPassport})`);
    }
  }
});

test('a new account (no passport) sees nothing that depends on a passport', () => {
  const nav = personalNavIds({ hasPassport: false });
  const all = [...nav.primary, ...nav.secondary] as string[];
  for (const dep of ['requests', 'connections', 'share']) assert.equal(all.includes(dep), false);
  assert.ok(all.includes('for-you') && all.includes('my-passport'));
});

test('retired and misplaced routes redirect safely with an explanation', () => {
  assert.deepEqual(resolvePersonalRoute('org-directory'), { route: 'my-passport', notice: 'directory_moved' });
  assert.deepEqual(resolvePersonalRoute('claim-invite'), { route: 'for-you', notice: 'claim_moved' });
  assert.deepEqual(resolvePersonalRoute('claim-invite', { viaInvitation: true }), { route: 'claim-invite' });
  assert.deepEqual(resolvePersonalRoute('cv-import', { passportStarted: false }), { route: 'my-passport' });
  assert.deepEqual(resolvePersonalRoute('cv-import', { passportStarted: true }), { route: 'cv-import' });
  assert.deepEqual(resolvePersonalRoute('connections'), { route: 'connections' });
});

/* ---------------- organisation directory ---------------- */

test('directory names normalise so obvious duplicates are found', () => {
  assert.equal(normaliseOrgName('Cedar Bridge Communications Ltd.'), normaliseOrgName('cedar  bridge communications'));
  const s = createInitialDemoState();
  assert.ok(findOrganisationByName(s.organisations, 'CEDAR BRIDGE COMMUNICATIONS, Ltd'));
  assert.equal(findOrganisationByName(s.organisations, 'Totally New Org'), undefined);
});

test('search runs as the user types and returns nothing for an empty query', () => {
  const s = createInitialDemoState();
  assert.equal(searchOrganisations(s.organisations, '').length, 0);
  assert.ok(searchOrganisations(s.organisations, 'cedar').some((o) => o.name.startsWith('Cedar')));
  assert.equal(searchOrganisations([], 'cedar').length, 0, 'an empty library is supported');
});

test('a new organisation is added once as unclaimed and reused by the next entry', () => {
  let s: DemoState = { ...createInitialDemoState(), organisations: [] };
  s = addWorkRecord(s, 'aline', rec({ organisationName: 'Maji Safe Initiative' }), 'manual', false);
  assert.equal(s.organisations.length, 1);
  assert.equal(s.organisations[0].claimStatus, 'unclaimed');
  assert.equal(s.organisations[0].representatives.length, 0, 'adding grants no authority');
  s = addWorkRecord(s, 'aline', rec({ organisationName: 'maji safe initiative ltd.', roleTitle: 'Lead' }), 'manual', false);
  assert.equal(s.organisations.length, 1, 'obvious duplicate reused');
});

test('unclaimed is distinct from verified ownership', () => {
  const s = createInitialDemoState();
  const standings = new Set(s.organisations.map(directoryStanding));
  assert.ok(standings.has('verified') && standings.has('unclaimed'));
  const o = s.organisations.find((x) => x.claimStatus === 'unclaimed')!;
  assert.equal(directoryStanding(o), 'unclaimed');
  assert.equal(directoryStanding({ ...o, claimStatus: 'approved' }), 'verified');
});

/* ---------------- connections ---------------- */

test('self and duplicate connection requests are prevented', () => {
  const s0 = createInitialDemoState();
  assert.deepEqual(canRequestConnection(s0, 'grace', 'grace'), { ok: false, reason: 'self' });
  assert.equal(requestRelationship(s0, 'grace', 'grace', 'collaborator', 'x'), s0);

  const s1 = requestRelationship(s0, 'kevin', 'aline', 'collaborator', 'Workshop');
  const pending = (x: typeof s0) => x.relationships.filter((r) => r.status === 'pending').length;
  assert.equal(pending(s1), pending(s0) + 1);
  assert.equal(requestRelationship(s1, 'kevin', 'aline', 'collaborator', 'again'), s1, 'same direction');
  assert.equal(requestRelationship(s1, 'aline', 'kevin', 'collaborator', 'reverse'), s1, 'reverse direction');

  const rel = s1.relationships.find((r) => r.status === 'pending' && r.fromPersonId === 'kevin')!;
  const s2 = respondToRelationship(s1, rel.id, true);
  assert.equal(requestRelationship(s2, 'kevin', 'aline', 'collaborator', 'x'), s2, 'already connected');
  const s3 = respondToRelationship(s1, rel.id, false);
  assert.notEqual(requestRelationship(s3, 'kevin', 'aline', 'collaborator', 'retry'), s3, 'may retry after a decline');
});

test('overview lists connected, pending (both directions) and explained suggestions', () => {
  let s = createInitialDemoState();
  const base = connectionOverview(s, 'aline');
  assert.ok(base.connected.some((c) => c.personId === 'mariam'));
  const grace = base.suggested.find((x) => x.personId === 'grace');
  assert.ok(grace && grace.reasons.length > 0, 'suggestion explains its context');
  assert.ok(grace!.passportId);

  s = requestRelationship(s, 'kevin', 'aline', 'collaborator', 'Workshop');
  s = requestRelationship(s, 'aline', 'grace', 'collaborator', 'Briefing');
  const o = connectionOverview(s, 'aline');
  assert.equal(o.pending.find((p) => p.personId === 'kevin')?.direction, 'incoming');
  assert.equal(o.pending.find((p) => p.personId === 'grace')?.direction, 'outgoing');
  assert.equal(o.suggested.some((x) => x.personId === 'grace'), false, 'pending people are not suggested');
});

test('an account with no passport content gets an empty overview, not an error', () => {
  const s = createInitialDemoState();
  const o = connectionOverview(s, 'jeanne');
  assert.equal(o.connected.length, 0);
  assert.equal(o.pending.length, 0);
});

test('private passports are neither linked nor suggested', () => {
  let s = createInitialDemoState();
  s = setPassportVisibilityAndActivate(s, 'grace', 'private', true);
  assert.equal(accessiblePassportId(s, 'grace', 'aline'), undefined);
  assert.equal(connectionOverview(s, 'aline').suggested.some((x) => x.personId === 'grace'), false);
  assert.ok(accessiblePassportId(s, 'grace', 'grace'), 'owner still reaches their own');
});

test('endorsement and recommendation: no self, no repeat endorsement; distinct from connection', () => {
  const s0 = createInitialDemoState();
  const p = { authorId: 'kevin' as const, recipientId: 'aline' as const, skillOrTitle: 'Facilitation', context: 'Workshop', visibility: 'public' as const };
  assert.equal(addEndorsementOrRecommendation(s0, 'endorsement', { ...p, recipientId: 'kevin' }), s0);
  const s1 = addEndorsementOrRecommendation(s0, 'endorsement', p);
  assert.equal(s1.endorsements.length, s0.endorsements.length + 1);
  assert.equal(addEndorsementOrRecommendation(s1, 'endorsement', { ...p, skillOrTitle: 'facilitation' }), s1);
  assert.equal(s1.relationships.length, s0.relationships.length, 'endorsing does not create a connection');
  const s2 = addEndorsementOrRecommendation(s1, 'recommendation', { ...p, body: 'Great.' });
  assert.equal(s2.recommendations.length, s1.recommendations.length + 1);
});
