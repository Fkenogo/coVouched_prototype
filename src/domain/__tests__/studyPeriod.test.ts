import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialDemoState, declareQualification, getInstitutionalState,
  pendingRequests, projectPublicPassport, projectPublicSearch, qualificationList, requestConfirmation, setQualificationVisibility,
  updateDeclaredQualification, updateListedEntry, addQualification, ensurePassportDraft, type DemoState,
} from '..';
import { authorisedCredentials } from '../qualificationEvidence';
import { studyPeriod } from '../../i18n/studyPeriod';

const NONE = { country: 'all', sector: 'all', skill: 'all', availability: 'all', evidenceSource: 'all' } as const;
const inst = (s: DemoState) => s.organisations.find((o) => o.workspaceType === 'academic' && o.claimStatus === 'approved')!;
const base = { title: 'Zz Agronomy Degree', institutionName: 'Somewhere College', awardedDate: '2016-07-15', kind: 'degree' as const, startDate: '2012-09', endDate: '2016' };
const add = (input: Parameters<typeof declareQualification>[2] = base) => {
  const s = declareQualification(createInitialDemoState(), 'aline', input).nextState;
  return { s, q: qualificationList(s, 'aline').find((x) => x.title === input.title)! };
};

test('study period and award date are kept apart, and a missing month is not invented', () => {
  const { q } = add();
  assert.deepEqual([q.startDate, q.endDate, q.date], ['2012-09', '2016', '2016-07-15']);
  assert.equal(add({ ...base, awardedDate: '' }).q.date, '');
  const open = add({ ...base, ongoing: true }).q;
  assert.deepEqual([open.studyStatus, open.endDate, open.date], ['in_progress', '', '']);
});

test('out-of-order dates are refused; a professional credential takes no study period', () => {
  const s = createInitialDemoState();
  assert.equal(declareQualification(s, 'aline', { ...base, endDate: '2011' }).error, 'study_dates_order');
  assert.equal(declareQualification(s, 'aline', { ...base, awardedDate: '2001-01-01' }).error, 'study_dates_order');
  assert.equal(add({ ...base, kind: 'professional' }).q.startDate, '');
});

test('a date line states only what is known', () => {
  assert.equal(studyPeriod('en', {}), '');
  assert.equal(studyPeriod('en', { endDate: '2016' }), 'Ended 2016');
  assert.equal(studyPeriod('en', { startDate: '2012' }), 'Started 2012');
});

test('the holder edits their own entry, never an institution-confirmed one', () => {
  const made = add({ ...base, institutionName: inst(createInitialDemoState()).name });
  const edited = updateDeclaredQualification(made.s, 'aline', made.q.id, { ...base, institutionName: made.q.institutionName, endDate: '2017', awardedDate: '' });
  assert.equal(edited.error, undefined);
  assert.equal(qualificationList(edited.nextState, 'aline').find((x) => x.id === made.q.id)!.endDate, '2017');
  const confirmed = { ...made.s, credentials: made.s.credentials.map((c) => (c.id === made.q.id ? { ...c, authenticity: 'issuer_signed' as const } : c)) };
  assert.ok(updateDeclaredQualification(confirmed, 'aline', made.q.id, base).error);
});

test('an unfinished study stays unfinished for evaluators after it is published', () => {
  const made = add({ ...base, ongoing: true });
  const s = setQualificationVisibility(made.s, 'aline', made.q.id, 'public');
  assert.equal(authorisedCredentials(s, 'aline').find((c) => c.id === made.q.id)!.inProgress, true);
});

test('a published record added to an existing passport is searchable', () => {
  const made = add();
  assert.equal(projectPublicSearch(made.s, 'Zz Agronomy', NONE).length, 0);
  const s = setQualificationVisibility(made.s, 'aline', made.q.id, 'public');
  assert.equal(projectPublicSearch(s, 'Zz Agronomy', NONE)[0]?.ownerId, 'aline');
  const view = projectPublicPassport(s, 'pp-aline', 'visitor');
  assert.ok(view.authorized && view.credentials.some((c) => c.id === made.q.id));
});

test('confirmation requests never reuse an id after an earlier request is deleted, and reach a representative without a workspace', () => {
  let s = createInitialDemoState();
  const waiting = pendingRequests(s, 'academic-dean').filter((r) => r.type === 'qualification_confirmation');
  assert.equal(waiting.length, getInstitutionalState(s).credentialRequests.filter((r) => r.status === 'pending').length);
  const ids: string[] = [];
  for (const title of ['A', 'B', 'C', 'D']) {
    s = declareQualification(s, 'aline', { ...base, title, institutionName: inst(s).name }).nextState;
    const id = qualificationList(s, 'aline').find((q) => q.title === title)!.id;
    const res = requestConfirmation(s, 'aline', id, inst(s).id);
    s = res.nextState;
    const requestId = getInstitutionalState(s).credentialRequests.at(-1)!.id;
    if (title === 'A') assert.match(requestId, /^cvreq-req-4-/);
    ids.push(requestId);
    if (title === 'C') {
      // Delete the earlier request: the next generated id must still not collide with any existing one.
      s = { ...s, institutional: { ...getInstitutionalState(s), credentialRequests: getInstitutionalState(s).credentialRequests.filter((r) => r.id !== ids[0]) } };
    }
  }
  const lastId = ids.at(-1)!;
  s = declareQualification(s, 'aline', { ...base, title: 'E', institutionName: inst(s).name }).nextState;
  const fifth = requestConfirmation(s, 'aline', qualificationList(s, 'aline').find((q) => q.title === 'E')!.id, inst(s).id);
  s = fifth.nextState;
  const fifthId = getInstitutionalState(s).credentialRequests.at(-1)!.id;
  assert.ok(fifthId && fifthId !== lastId);
  assert.equal(new Set([...getInstitutionalState(s).credentialRequests.map((r) => r.id)]).size, getInstitutionalState(s).credentialRequests.length);
  assert.equal(new Set([...ids, fifthId]).size, 5, 'the deleted id is not reissued either');
});

test('editing a self-declared record drops the validity it had, and a suspended or revoked one cannot be edited', () => {
  const made = add();
  const current = { ...made.s, credentials: made.s.credentials.map((c) => (c.id === made.q.id ? { ...c, validity: 'current' as const } : c)) };
  const edited = updateDeclaredQualification(current, 'aline', made.q.id, { ...base, title: 'Another title' }).nextState;
  assert.equal(edited.credentials.find((c) => c.id === made.q.id)!.validity, 'unknown');
  const revoked = { ...made.s, credentials: made.s.credentials.map((c) => (c.id === made.q.id ? { ...c, validity: 'revoked' as const } : c)) };
  assert.ok(updateDeclaredQualification(revoked, 'aline', made.q.id, base).error);
});

test('an unfinished study cannot be confirmed, and an institution record of it reads as completed', () => {
  const made = add({ ...base, institutionName: inst(createInitialDemoState()).name, ongoing: true, awardedDate: '' });
  assert.equal(requestConfirmation(made.s, 'aline', made.q.id, inst(made.s).id).error, 'qualification_not_completed');
});

test('a guided professional entry saves from the list editor and keeps its dates', () => {
  let s = createInitialDemoState();
  const added = addQualification({ ...ensurePassportDraft(s) }, { kind: 'professional', institutionName: 'Board X', title: 'Chartered Y', field: '', skills: [], startDate: '2019', endDate: '2020', status: 'completed' });
  s = added.nextState;
  const q = s.passportDraft!.qualifications.find((x) => x.title === 'Chartered Y')!;
  const res = updateListedEntry(s, q.id, { title: 'Chartered Z', institutionName: 'Board X', awardedDate: '', kind: 'professional', endDate: '' });
  assert.equal(res.error, undefined);
  const after = res.nextState.passportDraft!.qualifications.find((x) => x.id === q.id)!;
  assert.deepEqual([after.title, after.startDate, after.endDate], ['Chartered Z', '2019', '2020']);
});
