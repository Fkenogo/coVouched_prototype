import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HORIZON, SAMPLE_GRADUATE_CSV, attributedIssuer, academicAccess, academicOverview, answerVerificationRequest, approveRecord, claimAcademicRecord, cohortProgress, cohortStep,
  correctRecord, createInitialDemoState, declareQualification, enquiriesOfPerson, fixDraftRecord, getAcademicState, getInstitutionalState, importGraduates,
  inviteHolder, issueSingleRecord, listEnquiries, qualificationStanding, recordProblems, recordsOfferedTo, replyEnquiry, requestQualificationVerification, respondToRecord,
  revokeRecord, setMemberAccess, updateMemberAccess, workspaceNav, type DemoState, type PersonaId,
} from '..';

const ok = <T extends { nextState: DemoState; error?: string }>(r: T) => { assert.equal(r.error, undefined); return r.nextState; };
const fresh = () => createInitialDemoState();
const cred = (s: DemoState, id: string) => s.credentials.find((c) => c.id === id)!;
const single = { orgId: HORIZON, purpose: 'issue' as const, title: 'Diploma in Tourism', kind: 'diploma' as const, holderName: 'Kevin Mwangi', holderEmail: 'kevin.mwangi@example.com', studentRef: 'HSI-1', awardedDate: '2026-12-01' };

test('confirmation needs both representative authority and the delegated permission', () => {
  const s = fresh();
  const answer = (who: PersonaId) => answerVerificationRequest(s, who, 'cvreq-kevin-degree', 'verified');
  for (const who of ['academic-admin', 'academic-staff', 'mariam', 'agency-admin', 'kevin'] as const) assert.ok(answer(who).error, who);
  assert.equal(academicAccess(s, 'academic-admin', HORIZON).issue, false, 'administration is not authority');
  ok(answer('academic-registrar'));
  ok(answer('academic-dean'));
  const suspended = ok(setMemberAccess(s, 'academic-admin', 'mem-academic-registrar', { suspended: true }));
  assert.ok(answerVerificationRequest(suspended, 'academic-registrar', 'cvreq-kevin-degree', 'verified').error);
  assert.ok(issueSingleRecord(suspended, 'academic-registrar', single).error);
});

test('individual declares, requests, answers a clarification and sees the confirmed outcome', () => {
  let s = fresh();
  const added = declareQualification(s, 'kevin', { title: 'Certificate in Design', institutionName: 'Horizon Skills Institute', awardedDate: '2024-05-01' });
  s = ok(added);
  const id = added.data!.id!;
  assert.equal(qualificationStanding(s, cred(s, id)), 'declared');
  const req = requestQualificationVerification(s, 'kevin', id, HORIZON, '');
  s = ok(req);
  assert.ok(requestQualificationVerification(s, 'kevin', id, HORIZON, '').error, 'no duplicate request');
  s = ok(answerVerificationRequest(s, 'academic-staff', req.data!.id!, 'clarification_requested', 'Which intake?'));
  s = ok(replyEnquiry(s, 'kevin', enquiriesOfPerson(s, 'kevin')[0].id, 'May 2024.'));
  s = ok(answerVerificationRequest(s, 'academic-registrar', req.data!.id!, 'verified'));
  assert.equal(qualificationStanding(s, cred(s, id)), 'institution_confirmed');
  assert.equal(cred(s, id).visibility, 'private');
});

test('an issued record reaches only the invited account and is private once accepted', () => {
  let s = fresh();
  const before = s.credentials.length;
  const made = issueSingleRecord(s, 'academic-registrar', single);
  s = ok(made);
  assert.equal(s.credentials.length, before, 'nothing on a Work Passport until accepted');
  assert.equal(recordsOfferedTo(s, 'kevin').length, 0, 'not delivered until invited');
  s = ok(inviteHolder(s, 'academic-registrar', made.data!.id!));
  assert.equal(recordsOfferedTo(s, 'aline').length, 0);
  assert.ok(respondToRecord(s, 'aline', made.data!.id!, true).error);
  const accepted = respondToRecord(s, 'kevin', made.data!.id!, true);
  s = ok(accepted);
  assert.equal(cred(s, accepted.data!.id!).visibility, 'private');
  assert.equal(qualificationStanding(s, cred(s, accepted.data!.id!)), 'institution_issued');
});

test('institution-initiated confirmation links only the qualification the holder picks', () => {
  let s = fresh();
  s = ok(respondToRecord(s, 'grace', 'acr-5', true, 'cred-grace-supply-expired'));
  assert.equal(qualificationStanding(s, cred(s, 'cred-grace-supply-expired')), 'institution_confirmed');
  assert.equal(cred(s, 'cred-grace-supply-expired').validity, 'expired');
  assert.ok(respondToRecord(fresh(), 'grace', 'acr-5', true, 'cred-aline-degree').error, 'not another person’s');
});

test('a new graduate creates an account only by claiming', () => {
  const s = fresh();
  const people = Object.keys(s.people).length;
  assert.ok(claimAcademicRecord(s, { reference: 'ACA-2026-R1', email: 'someone@example.com', password: 'Passw0rd!' }).error);
  const res = claimAcademicRecord(s, { reference: 'aca-2026-r1', email: 'joel.haguma@example.com', password: 'Passw0rd!' });
  const next = ok(res);
  assert.equal(Object.keys(next.people).length, people + 1);
  assert.equal(next.passports.find((p) => p.ownerId === res.data!.personId)!.visibility, 'private');
  assert.equal(next.agency, s.agency, 'no recruitment representation');
});

test('cohort import flags problems, then approves, issues and invites only what is ready', () => {
  let s = fresh();
  const people = Object.keys(s.people).length;
  s = ok(importGraduates(s, 'academic-staff', 'cohort-1', SAMPLE_GRADUATE_CSV));
  assert.equal(cohortProgress(s, 'cohort-1').problems, 3, 'seeded gap, missing email, repeated row');
  assert.ok(cohortStep(s, 'academic-staff', 'cohort-1', 'approve').error);
  s = ok(cohortStep(s, 'academic-registrar', 'cohort-1', 'approve'));
  assert.equal(cohortProgress(s, 'cohort-1').draft, 3);
  s = ok(cohortStep(s, 'academic-registrar', 'cohort-1', 'issue'));
  s = ok(cohortStep(s, 'academic-registrar', 'cohort-1', 'invite'));
  assert.equal(Object.keys(s.people).length, people);
  const gap = getAcademicState(s).records.find((r) => r.holderName === 'Ruth Nakato')!;
  s = ok(fixDraftRecord(s, 'academic-staff', gap.id, { holderEmail: 'ruth@example.com' }));
  ok(approveRecord(s, 'academic-registrar', gap.id));
});

test('correction keeps history and revocation is not deletion', () => {
  let s = ok(claimAcademicRecord(fresh(), { reference: 'ACA-2026-R1', email: 'joel.haguma@example.com', password: 'Passw0rd!' }));
  s = ok(correctRecord(s, 'academic-registrar', 'acr-1', { title: 'Diploma in Management', awardedDate: '2026-12-05', reason: 'Wrong title' }));
  const n = s.credentials.length;
  s = ok(revokeRecord(s, 'academic-registrar', 'acr-1', 'Issued in error'));
  const r = getAcademicState(s).records.find((x) => x.id === 'acr-1')!;
  assert.equal(r.status, 'revoked');
  assert.match(r.history.find((h) => h.event === 'corrected')!.note!, /Business Management/);
  assert.equal(s.credentials.length, n);
  assert.equal(cred(s, r.credentialId!).validity, 'revoked');
});

test('a partner sees nothing, and enquiries follow permissions', () => {
  const s = fresh();
  assert.equal(academicOverview(s, 'agency-admin', HORIZON), null);
  assert.equal(listEnquiries(s, 'agency-admin', HORIZON).length, 0);
  assert.equal(listEnquiries(s, 'academic-staff', HORIZON).length, 1);
  assert.equal(listEnquiries(s, 'mariam', HORIZON).length, 0);
  assert.equal(getInstitutionalState(s).partnerships.filter((p) => p.partnerOrgId === HORIZON || p.leadOrgId === HORIZON).length, 3);
});

test('a confirmation carries the institution’s wording and validity, never the holder’s', () => {
  const linked = ok(respondToRecord(fresh(), 'grace', 'acr-5', true, 'cred-grace-supply-expired'));
  const record = getAcademicState(linked).records.find((r) => r.id === 'acr-5')!;
  assert.equal(cred(linked, 'cred-grace-supply-expired').title, record.title);
  assert.equal(cred(linked, 'cred-grace-supply-expired').issuedDate, record.awardedDate);
  const added = declareQualification(fresh(), 'kevin', { title: 'Certificate in Design', institutionName: 'Another College', awardedDate: '2024-05-01' });
  let s = ok(added);
  assert.equal(cred(s, added.data!.id!).validity, 'unknown');
  const req = requestQualificationVerification(s, 'kevin', added.data!.id!, HORIZON, '');
  s = ok(answerVerificationRequest(ok(req), 'academic-registrar', req.data!.id!, 'verified'));
  assert.equal(cred(s, added.data!.id!).issuerName, 'Another College', 'the stated institution is never rewritten');
  assert.equal(cred(s, added.data!.id!).issuerOrgId, HORIZON);
  assert.equal(attributedIssuer(s, cred(s, added.data!.id!)), 'Another College (✓ Horizon Skills Institute)');
  assert.equal(cred(s, added.data!.id!).validity, 'current');
});

test('claim references are not guessable and nobody changes their own record', () => {
  const own = { ...single, holderName: 'Peter', holderEmail: 'someone.new@example.com' };
  let s = fresh();
  const made = issueSingleRecord(s, 'academic-registrar', own);
  const sent = inviteHolder(ok(made), 'academic-registrar', made.data!.id!);
  s = ok(sent);
  assert.match(sent.data!.id!, /^ACA-2026-[A-Z0-9]{8}$/);
  const email = s.people['academic-registrar']!.privateEmail.toLowerCase();
  s = { ...s, academic: { ...s.academic!, records: s.academic!.records.map((r) => (r.id === made.data!.id ? { ...r, holderEmail: email } : r)) } };
  for (const res of [
    correctRecord(s, 'academic-registrar', made.data!.id!, { title: 'Degree', awardedDate: '2026-12-01', reason: 'x' }),
    revokeRecord(s, 'academic-registrar', made.data!.id!, 'x'),
  ]) assert.equal(res.error, 'academic_own_record');
});

test('review findings: links, confirm permission, blank emails and overview activity', () => {
  const taken = { ...fresh() };
  taken.credentials = taken.credentials.map((c) => (c.id === 'cred-grace-supply-expired' ? { ...c, validity: 'revoked' as const } : c));
  assert.equal(respondToRecord(taken, 'grace', 'acr-5', true, 'cred-grace-supply-expired').error, 'credential_not_linkable');
  const noConfirm = ok(updateMemberAccess(fresh(), 'academic-admin', 'mem-academic-registrar', { permissions: ['academic.issue', 'academic.invite'] }));
  assert.ok(issueSingleRecord(noConfirm, 'academic-registrar', { ...single, purpose: 'confirm' }).error);
  ok(issueSingleRecord(noConfirm, 'academic-registrar', single));
  const imported = ok(importGraduates(fresh(), 'academic-staff', 'cohort-1', SAMPLE_GRADUATE_CSV));
  const ruth = getAcademicState(imported).records.find((r) => r.holderName === 'Ruth Nakato')!;
  assert.deepEqual(recordProblems(imported, ruth), ['incomplete']);
  const bare = ok(updateMemberAccess(fresh(), 'academic-admin', 'mem-academic-staff', { permissions: [] }));
  assert.equal(academicOverview(bare, 'academic-staff', HORIZON)!.activity.length, 0);
});

test('academic navigation', () => {
  assert.deepEqual(workspaceNav({ mode: 'academic', member: true }).sections.map((x) => x.id), ['overview', 'verification', 'records', 'graduates', 'partnerships', 'enquiries', 'organization', 'workspace', 'billing']);
});
