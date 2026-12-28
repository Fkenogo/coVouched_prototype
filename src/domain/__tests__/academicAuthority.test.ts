/** COU-WS-ACA-001-CORR-001: an academic institution confirms or reviews only its own awards. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HORIZON, addQualification, answerVerificationRequest, addEvidence, certificateReviewOrganisations, certificatesSharedWith,
  createInitialDemoState, declareQualification, getAcademicWorkspaceProjection, getInstitutionalState, recordCertificateReview, requestCertificateReview,
  requestQualificationVerification, respondToRecord, reviewCredentialVerification, updateQualification, type DemoState,
} from '..';

const ok = <T extends { nextState: DemoState; error?: string }>(r: T) => { assert.equal(r.error, undefined); return r.nextState; };
const fresh = () => createInitialDemoState();
const cred = (s: DemoState, id: string) => s.credentials.find((c) => c.id === id)!;
const status = (s: DemoState, id: string) => getInstitutionalState(s).credentialRequests.find((r) => r.id === id)!.status;
const NOT_OURS = 'not_awarding_institution';

test('A: an authorised Horizon representative confirms a Horizon award, in the workspace and lightweight routes', () => {
  for (const who of ['academic-registrar', 'academic-dean'] as const) {
    const s = ok(answerVerificationRequest(fresh(), who, 'cvreq-aline-certificate', 'verified'));
    assert.equal(cred(s, 'cred-aline-horizon').authenticity, 'issuer_signed');
  }
});

test('B and C: another institution’s award cannot be confirmed, declined or queried, only returned', () => {
  const s = fresh();
  for (const who of ['academic-registrar', 'academic-dean'] as const) {
    for (const decision of ['verified', 'rejected', 'clarification_requested'] as const) {
      const res = answerVerificationRequest(s, who, 'cvreq-kevin-degree', decision, 'note');
      assert.equal(res.error, NOT_OURS, `${who} ${decision}`);
      assert.equal(res.nextState, s);
    }
    const back = ok(answerVerificationRequest(s, who, 'cvreq-kevin-degree', NOT_OURS));
    assert.equal(status(back, 'cvreq-kevin-degree'), NOT_OURS);
    assert.deepEqual(cred(back, 'cred-kevin-degree'), cred(s, 'cred-kevin-degree'), 'the qualification is untouched');
  }
  assert.ok(answerVerificationRequest(s, 'agency-admin', 'cvreq-kevin-degree', NOT_OURS).error);
  assert.ok(answerVerificationRequest(s, 'academic-registrar', 'cvreq-aline-certificate', NOT_OURS).error, 'its own award cannot be passed on');
});

test('the earlier review command observes the same boundary and needs the confirm permission', () => {
  const s = fresh();
  assert.equal(reviewCredentialVerification(s, 'hr', 'cvreq-kevin-degree', 'verified').error, NOT_OURS);
  ok(reviewCredentialVerification(s, 'hr', 'cvreq-aline-certificate', 'verified'));
  const inst = getInstitutionalState(s);
  const noConfirm = { ...s, institutional: { ...inst, memberships: inst.memberships.map((m) => (m.personId === 'hr' && m.orgId === HORIZON ? { ...m, permissions: m.permissions.filter((p) => p !== 'academic.confirm') } : m)) } };
  assert.ok(reviewCredentialVerification(noConfirm, 'hr', 'cvreq-aline-certificate', 'verified').error);
});

test('authority follows the institution’s identity, not the wording on the entry', () => {
  const s = fresh();
  assert.equal(requestQualificationVerification(s, 'kevin', 'cred-kevin-degree', HORIZON, '').error, NOT_OURS);
  // A display name that merely reads "Horizon" confers nothing without the directory identity.
  const relabelled = { ...s, credentials: s.credentials.map((c) => (c.id === 'cred-kevin-degree' ? { ...c, issuerName: 'Horizon Skills Institute' } : c)) };
  assert.equal(answerVerificationRequest(relabelled, 'academic-registrar', 'cvreq-kevin-degree', 'verified').error, NOT_OURS);
  const added = declareQualification(s, 'kevin', { title: 'Certificate in Design', institutionName: '  horizon skills institute ', awardedDate: '2024-05-01' });
  const next = ok(added);
  assert.equal(cred(next, added.data!.id!).issuerOrgId, HORIZON, 'identity is taken from the directory when the entry is made');
  assert.equal(cred(next, added.data!.id!).authenticity, 'self_uploaded');
  ok(requestQualificationVerification(next, 'kevin', added.data!.id!, HORIZON, ''));
});

test('a confirmation invitation cannot be attached to another institution’s qualification', () => {
  const s = fresh();
  const added = declareQualification(s, 'grace', { title: 'Diploma in Logistics', institutionName: 'Nairobi Institute of Design (Fictional)', awardedDate: '2021-01-01' });
  const next = ok(added);
  assert.equal(respondToRecord(next, 'grace', 'acr-5', true, added.data!.id!).error, 'credential_not_linkable');
});

test('a shared certificate reaches an academic institution only for its own award', () => {
  const qualify = (institutionName: string) => {
    let s = ok(addQualification(fresh(), { kind: 'degree', institutionName, title: 'BSc Testing', field: 'Testing', startDate: '2015-09', endDate: '2018-06', status: 'completed', skills: [] }) as { nextState: DemoState; error?: string });
    const q = s.passportDraft!.qualifications.at(-1)!;
    s = ok(addEvidence(s, { linkedType: 'qualification', linkedId: q.id, kind: 'certificate', name: 'Certificate', fileLabel: 'certificate.pdf' }) as { nextState: DemoState; error?: string });
    return { s, q, ev: s.passportDraft!.evidence.at(-1)!.id };
  };
  const other = qualify('University of Burundi');
  assert.ok(!certificateReviewOrganisations(other.s, other.q.institutionId).some((o) => o.id === HORIZON));
  assert.equal(requestCertificateReview(other.s, other.ev, HORIZON).error, 'not_authorised');

  const own = qualify('Horizon Skills Institute');
  assert.ok(certificateReviewOrganisations(own.s, own.q.institutionId).some((o) => o.id === HORIZON));
  const shared = ok(requestCertificateReview(own.s, own.ev, HORIZON));
  const reviewId = shared.passportDraft!.certificateReviews.at(-1)!.id;
  assert.equal(certificatesSharedWith(shared, 'hr').length, 1);
  ok(recordCertificateReview(shared, 'hr', reviewId, { method: 'document_review', outcome: 'confirmed', scope: 'Title' }));
  // A share that no longer names the institution's own award is neither shown nor reviewable.
  const draft = shared.passportDraft!;
  const moved = { ...shared, passportDraft: { ...draft, qualifications: draft.qualifications.map((q) => ({ ...q, institutionId: 'org-elsewhere' })) } };
  assert.equal(certificatesSharedWith(moved, 'hr').length, 0);
  assert.ok(recordCertificateReview(moved, 'hr', reviewId, { method: 'document_review', outcome: 'confirmed', scope: 'Title' }).error);
});

test('a self-declared private entry is not listed to the institution it names', () => {
  const added = declareQualification(fresh(), 'kevin', { title: 'Privately declared', institutionName: 'Horizon Skills Institute', awardedDate: '2024-05-01' });
  const view = getAcademicWorkspaceProjection(ok(added), 'hr', HORIZON);
  assert.ok(view.authorized);
  assert.ok(!view.issuedCredentials.some((c) => c.id === added.data!.id));
});

test('nobody confirms their own qualification through the earlier command', () => {
  const s = fresh();
  const mine = { ...s, credentials: s.credentials.map((c) => (c.id === 'cred-aline-horizon' ? { ...c, ownerId: 'hr' as const } : c)) };
  const inst = getInstitutionalState(mine);
  const state = { ...mine, institutional: { ...inst, credentialRequests: inst.credentialRequests.map((r) => (r.id === 'cvreq-aline-certificate' ? { ...r, ownerPersonId: 'hr' as const } : r)) } };
  assert.equal(reviewCredentialVerification(state, 'hr', 'cvreq-aline-certificate', 'verified').error, 'academic_own_record');
});

test('a picked institution id that does not match the written name confers nothing', () => {
  const s = ok(addQualification(fresh(), { kind: 'degree', institutionName: 'University of Burundi', institutionId: HORIZON, title: 'BSc Testing', field: 'Testing', startDate: '2015-09', endDate: '2018-06', status: 'completed', skills: [] }) as { nextState: DemoState; error?: string });
  assert.notEqual(s.passportDraft!.qualifications.at(-1)!.institutionId, HORIZON);
});

test('changing the awarding institution’s identity withdraws the earlier review', () => {
  const input = { kind: 'degree' as const, institutionName: 'Horizon Skills Institute', title: 'BSc Testing', field: 'Testing', startDate: '2015-09', endDate: '2018-06', status: 'completed' as const, skills: [] };
  let s = addQualification(fresh(), input).nextState;
  const id = s.passportDraft!.qualifications.at(-1)!.id;
  s = addEvidence(s, { kind: 'certificate', name: 'Certificate', fileLabel: 'certificate.pdf', linkedType: 'qualification', linkedId: id }).nextState;
  s = ok(requestCertificateReview(s, s.passportDraft!.evidence.at(-1)!.id, HORIZON));
  // The same written name now resolves to a different directory entry.
  const renamed = { ...s, organisations: [{ ...s.organisations.find((o) => o.id === HORIZON)!, id: 'org-namesake' }, ...s.organisations.filter((o) => o.id !== HORIZON)] };
  const edited = updateQualification(renamed, id, input).nextState;
  assert.equal(edited.passportDraft!.certificateReviews.at(-1)!.status, 'withdrawn');
});

test('names that normalise to nothing never match each other', () => {
  const s = fresh();
  const horizon = s.organisations.find((o) => o.id === HORIZON)!;
  const state = { ...s, organisations: [...s.organisations, { ...horizon, id: 'org-nonlatin', name: 'ዩኒቨርሲቲ' }] };
  const picked = (institutionName: string) => addQualification(state, { kind: 'degree', institutionName, institutionId: 'org-nonlatin', title: 'BSc Testing', field: 'Testing', startDate: '2015-09', endDate: '2018-06', status: 'completed', skills: [] }).nextState.passportDraft!.qualifications.at(-1)!.institutionId;
  assert.notEqual(picked('ኮሌጅ'), 'org-nonlatin', 'a different name confers nothing');
  assert.equal(picked('ዩኒቨርሲቲ'), 'org-nonlatin', 'the organisation’s own name keeps the picked identity');
});

test('names in other scripts are compared in full, not by the Latin text or digits they share', () => {
  const s = fresh();
  const horizon = s.organisations.find((o) => o.id === HORIZON)!;
  const state = { ...s, organisations: [...s.organisations, { ...horizon, id: 'org-nonlatin', name: 'ዩኒቨርሲቲ 2' }] };
  const picked = addQualification(state, { kind: 'degree', institutionName: 'ኮሌጅ 2', institutionId: 'org-nonlatin', title: 'BSc Testing', field: 'Testing', startDate: '2015-09', endDate: '2018-06', status: 'completed', skills: [] });
  assert.notEqual(picked.nextState.passportDraft!.qualifications.at(-1)!.institutionId, 'org-nonlatin');
  const added = declareQualification(state, 'kevin', { title: 'Certificate', institutionName: 'ኮሌጅ 2', awardedDate: '2024-05-01' });
  assert.equal(cred(ok(added), added.data!.id!).issuerOrgId, undefined);
});
