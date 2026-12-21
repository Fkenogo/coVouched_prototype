import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addWorkRecord,
  createInitialDemoState,
  inviteVerifier,
  isValidEmail,
  projectPublicSearch,
  registerDemoAccount,
  removeWorkRecord,
  resetRegistrantSlot,
  setPassportVisibilityAndActivate,
  summariseVisibility,
  validateWorkRecordInput,
  type WorkRecordInput,
} from '../index';

const input = (over: Partial<WorkRecordInput> = {}): WorkRecordInput => ({
  engagementType: 'freelance',
  organisationName: '',
  roleTitle: 'Independent translator',
  startDate: '2023-01',
  endDate: '2023-06',
  isOngoing: false,
  location: 'Gitega',
  country: 'Burundi',
  sector: 'Language services',
  description: 'Translated health leaflets.',
  skills: ['Translation'],
  visibility: 'private',
  ...over,
});

test('email validation', () => {
  assert.equal(isValidEmail('a@b.org'), true);
  assert.equal(isValidEmail('nope'), false);
});

test('registration carries entered name and email into the registrant account', () => {
  const s = createInitialDemoState();
  const res = registerDemoAccount(s, { fullName: 'Chantal Uwimana', email: 'chantal@example.com' });
  assert.equal(res.outcome, 'created');
  if (res.outcome !== 'created') return;
  assert.equal(res.nextState.people.jeanne.fullName, 'Chantal Uwimana');
  assert.equal(res.nextState.people.jeanne.privateEmail, 'chantal@example.com');
  assert.equal(res.nextState.registrant?.email, 'chantal@example.com');
  // no passport is public by registering
  assert.equal(res.nextState.passports.find((p) => p.ownerId === 'jeanne')?.status, 'unclaimed_draft');
});

test('repeat registration with the same email is treated as returning, not a duplicate', () => {
  const s0 = createInitialDemoState();
  const r1 = registerDemoAccount(s0, { fullName: 'Chantal Uwimana', email: 'chantal@example.com' });
  if (r1.outcome !== 'created') throw new Error('expected created');
  const r2 = registerDemoAccount(r1.nextState, { fullName: 'Chantal U.', email: 'CHANTAL@example.com' });
  assert.equal(r2.outcome, 'returning');
});

test('a fixture persona email is returning; a different email with slot in use is reported', () => {
  const s0 = createInitialDemoState();
  const known = registerDemoAccount(s0, { fullName: 'x', email: 'aline.ndayizeye@example.com' });
  assert.equal(known.outcome, 'returning');
  const r1 = registerDemoAccount(s0, { fullName: 'Chantal', email: 'chantal@example.com' });
  if (r1.outcome !== 'created') throw new Error('expected created');
  const other = registerDemoAccount(r1.nextState, { fullName: 'Paul', email: 'paul@example.com' });
  assert.equal(other.outcome, 'slot_in_use');
});

test('resetRegistrantSlot clears only the registrant and leaves others intact', () => {
  let s = createInitialDemoState();
  const r = registerDemoAccount(s, { fullName: 'Chantal', email: 'chantal@example.com' });
  if (r.outcome !== 'created') throw new Error('expected created');
  s = addWorkRecord(r.nextState, 'jeanne', input(), 'manual', false);
  s = setPassportVisibilityAndActivate(s, 'jeanne', 'public', true);
  const alineBefore = s.workRecords.filter((x) => x.ownerId === 'aline').length;
  const cleared = resetRegistrantSlot(s);
  assert.equal(cleared.registrant, undefined);
  assert.equal(cleared.workRecords.filter((x) => x.ownerId === 'jeanne').length, 0);
  assert.equal(cleared.passports.find((p) => p.ownerId === 'jeanne')?.status, 'unclaimed_draft');
  assert.equal(cleared.workRecords.filter((x) => x.ownerId === 'aline').length, alineBefore);
});

test('records without a formal employer are valid only for independent engagement types', () => {
  assert.equal(validateWorkRecordInput(input()), null);
  assert.equal(validateWorkRecordInput(input({ engagementType: 'volunteer' })), null);
  assert.equal(validateWorkRecordInput(input({ engagementType: 'learning' })), null);
  assert.equal(validateWorkRecordInput(input({ engagementType: 'employment' })), 'validation.orgRequired');
});

test('draft records can be removed; records with verification activity cannot', () => {
  let s = createInitialDemoState();
  s = addWorkRecord(s, 'jeanne', input({ organisationName: 'Studio' }), 'manual', false);
  const id = s.workRecords.find((r) => r.ownerId === 'jeanne')!.id;
  const ok = removeWorkRecord(s, id);
  assert.equal(ok.error, undefined);
  assert.equal(ok.nextState.workRecords.some((r) => r.id === id), false);

  s = setPassportVisibilityAndActivate(s, 'jeanne', 'private', true);
  s = inviteVerifier(s, {
    recordId: id,
    invitedById: 'jeanne',
    intendedVerifierId: 'mariam',
    sourceType: 'supervisor_client',
    relationshipLabel: 'Supervisor',
    scopeFields: ['roleTitle'],
    expiresAt: '2027-01-01',
  });
  assert.equal(removeWorkRecord(s, id).error, 'record_has_verification');
});

test('nothing becomes public automatically: private records stay out of public search even after a public activation', () => {
  let s = createInitialDemoState();
  s = addWorkRecord(s, 'jeanne', input({ organisationName: 'Studio', roleTitle: 'Zzprivaterole' }), 'manual', false);
  assert.equal(summariseVisibility(s, 'jeanne').publicCount, 0);
  const before = projectPublicSearch(s, 'Zzprivaterole', {
    country: 'all', sector: 'all', skill: 'all', availability: 'all', evidenceSource: 'all',
  });
  assert.equal(before.length, 0);
  s = setPassportVisibilityAndActivate(s, 'jeanne', 'public', true);
  const after = projectPublicSearch(s, 'Zzprivaterole', {
    country: 'all', sector: 'all', skill: 'all', availability: 'all', evidenceSource: 'all',
  });
  assert.equal(after.length, 0);
});
