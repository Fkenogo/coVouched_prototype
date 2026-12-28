import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addQualification,
  createInitialDemoState,
  createShareGrant,
  projectShareRecipient,
  publishedCredentials,
  removeQualification,
  setItemVisibility,
  setPassportVisibilityAndActivate,
  updateQualification,
  revokeShareGrant,
  declareQualification,
  getInstitutionalState,
  inviteInstitution,
  projectPublicPassport,
  qualificationList,
  registerDemoAccount,
  requestConfirmation,
  setQualificationVisibility,
  startWorkPassport,
  type DemoState,
} from '..';

const institution = (s: DemoState) => s.organisations.find((o) => o.workspaceType === 'academic' && o.claimStatus === 'approved')!;

function guided(name: string): DemoState {
  const reg = registerDemoAccount(createInitialDemoState(), { fullName: 'Test Person', email: 'q@example.org', password: 'Str0ng-pass-99' });
  assert.equal(reg.outcome, 'created');
  const s = startWorkPassport((reg as { nextState: DemoState }).nextState);
  return addQualification(s, {
    kind: 'degree', institutionName: name, title: 'BSc Agriculture', field: 'Agriculture', startDate: '2016-09', endDate: '2019-06', description: '', skills: [], status: 'completed',
  } as never).nextState;
}

test('a guided-creation qualification appears once and can be sent to its awarding institution', () => {
  const base = createInitialDemoState();
  const inst = institution(base);
  let s = guided(inst.name);
  const [q] = qualificationList(s, 'jeanne');
  assert.equal(q.category, 'academic');
  const res = requestConfirmation(s, 'jeanne', q.id, inst.id);
  assert.equal(res.error, undefined);
  s = res.nextState;
  assert.equal(qualificationList(s, 'jeanne').length, 1, 'one presentation of one qualification');
  assert.equal(getInstitutionalState(s).credentialRequests.filter((r) => r.credentialId === q.id).length, 1);
  assert.equal(qualificationList(s, 'jeanne')[0].visibility, q.visibility);
});

test('the type is what the holder chose, never read from the title', () => {
  const s = declareQualification(createInitialDemoState(), 'aline', { title: 'Degree of Excellence', institutionName: 'Somewhere', awardedDate: '2020-01-01', kind: 'professional' }).nextState;
  assert.equal(qualificationList(s, 'aline').find((q) => q.title === 'Degree of Excellence')!.category, 'professional');
});

test('an accepted record is published and withdrawn by the holder, without duplication', () => {
  let s = declareQualification(createInitialDemoState(), 'aline', { title: 'Zz Diploma', institutionName: 'Somewhere', awardedDate: '2020-01-01', kind: 'diploma' }).nextState;
  const id = qualificationList(s, 'aline').find((q) => q.title === 'Zz Diploma')!.id;
  const pp = s.passports.find((p) => p.ownerId === 'aline')!.id;
  const shown = () => {
    const view = projectPublicPassport(s, pp, 'visitor');
    return view.authorized && view.credentials.some((c) => c.id === id);
  };
  assert.equal(shown(), false, 'private by default');
  s = setQualificationVisibility(s, 'aline', id, 'public');
  assert.equal(shown(), true);
  assert.ok(publishedCredentials(s, 'aline').some((c) => c.id === id));
  s = setQualificationVisibility(s, 'aline', id, 'private');
  assert.equal(shown(), false);
  assert.equal(setQualificationVisibility(s, 'kevin', id, 'public'), s);
});

test('an unregistered institution can be noted for invitation; nothing is sent and nothing is confirmed', () => {
  let s = declareQualification(createInitialDemoState(), 'aline', { title: 'Zz Certificate', institutionName: 'Unlisted College', awardedDate: '2020-01-01', kind: 'certificate' }).nextState;
  const q = qualificationList(s, 'aline').find((x) => x.title === 'Zz Certificate')!;
  s = inviteInstitution(s, 'aline', q.id);
  assert.equal(s.institutionInvites![0].status, 'recorded_not_sent');
  assert.equal(qualificationList(s, 'aline').find((x) => x.id === q.id)!.standing, 'declared');
  assert.equal(inviteInstitution(s, 'aline', q.id), s);
});

test('a scoped share includes only the qualifications the holder ticked, and stops on withdrawal', () => {
  let s = declareQualification(createInitialDemoState(), 'aline', { title: 'Zz Shared', institutionName: 'Somewhere', awardedDate: '2020-01-01', kind: 'certificate' }).nextState;
  s = declareQualification(s, 'aline', { title: 'Zz Kept', institutionName: 'Somewhere', awardedDate: '2020-01-01', kind: 'certificate' }).nextState;
  const id = qualificationList(s, 'aline').find((q) => q.title === 'Zz Shared')!.id;
  const other = qualificationList(s, 'kevin')[0]?.id;
  const made = createShareGrant(s, 'aline', 'Pack', [], false, undefined, false, [id, ...(other ? [other] : [])]);
  const view = projectShareRecipient(made.nextState, made.grant.token);
  assert.ok(view.authorized);
  assert.deepEqual(view.qualifications.map((q) => q.title), ['Zz Shared']);
  assert.equal(projectShareRecipient(revokeShareGrant(made.nextState, made.grant.id), made.grant.token).authorized, false);
});

function published(): { s: DemoState; id: string } {
  const inst = institution(createInitialDemoState());
  let s = guided(inst.name);
  const id = qualificationList(s, 'jeanne')[0].id;
  s = setPassportVisibilityAndActivate(s, 'jeanne', 'public', true);
  if (!s.passports.some((p) => p.ownerId === 'jeanne')) s = { ...s, passports: [...s.passports, { id: 'pp-jeanne', ownerId: 'jeanne', status: 'active', visibility: 'public' }] };
  s = requestConfirmation(setQualificationVisibility(s, 'jeanne', id, 'public'), 'jeanne', id, inst.id).nextState;
  return { s, id };
}
const publicIds = (s: DemoState) => {
  const view = projectPublicPassport(s, s.passports.find((p) => p.ownerId === 'jeanne')!.id, 'visitor');
  return view.authorized ? [...view.qualifications, ...view.credentials].map((q) => q.id) : [];
};

test('hiding a qualification after a confirmation request hides every copy of it', () => {
  const { s, id } = published();
  assert.deepEqual(publicIds(s), [id]);
  const hidden = setItemVisibility(s, 'qualification', id, 'private');
  assert.deepEqual(publicIds(hidden), []);
  assert.equal(hidden.credentials.find((c) => c.id === id)!.visibility, 'private');
});

test('removing a qualification removes its copy and withdraws the pending request', () => {
  const { s, id } = published();
  const gone = removeQualification(s, id);
  assert.deepEqual(publicIds(gone), []);
  assert.equal(qualificationList(gone, 'jeanne').length, 0);
  assert.equal(getInstitutionalState(gone).credentialRequests.some((r) => r.credentialId === id), false);
});

test('editing a qualification withdraws a request made about the earlier wording', () => {
  const { s, id } = published();
  const q = s.passportDraft!.qualifications[0];
  const edited = updateQualification(s, id, {
    kind: q.kind, institutionName: q.institutionName, institutionId: q.institutionId, title: 'MSc Agriculture', field: q.field,
    startDate: q.startDate, endDate: q.endDate, status: q.status,
  }).nextState;
  assert.equal(qualificationList(edited, 'jeanne')[0].title, 'MSc Agriculture');
  assert.equal(getInstitutionalState(edited).credentialRequests.some((r) => r.credentialId === id), false);
});

test('a revoked or expired credential is never presented as currently valid', () => {
  const base = createInitialDemoState();
  const make = (id: string, validity: 'revoked' | 'current', expiryDate?: string) => ({
    id, ownerId: 'aline' as const, title: id, issuerName: 'X', issuedDate: '2020-01-01', authenticity: 'issuer_signed' as const,
    validity, expiryDate, visibility: 'public' as const,
  });
  const s = { ...base, credentials: [make('r', 'revoked'), make('e', 'current', '2021-01-01'), make('ok', 'current')] };
  assert.deepEqual(publishedCredentials(s, 'aline').map((q) => q.validity), ['revoked', 'expired', 'current']);
});
