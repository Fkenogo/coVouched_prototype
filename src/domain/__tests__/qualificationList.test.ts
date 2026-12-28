import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addQualification,
  createInitialDemoState,
  declareQualification,
  getInstitutionalState,
  inviteInstitution,
  projectPublicPassport,
  publishedCredentials,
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
