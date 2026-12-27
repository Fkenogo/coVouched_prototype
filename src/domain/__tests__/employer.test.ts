import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BANK, createBidderReport, createIndependentAssignment, createInitialDemoState, delegablePermissions, employerAccess, getBidderState, getOutcome,
  listBidderAssignments, listReports, listVerificationRequests, loadEmployerExample, nominateRepresentative, openBuyerAssignments, orgRespondToSharedRecord, setAssignmentStage, getEvaluationState, readBidderReport, exportBidderReport, listDrafts, deleteCvDraft, toggleRepAuthority, projectOrganisationWorkspace,
  recordOutcome, requestOrganisationVerification, revokeRepresentative, saveCvDraft, searchWorkPassports, setMemberAccess,
  simulateAuthorityCheck, teamPlan, updateMemberAccess, type DemoState, type PersonaId,
} from '..';

const ok = <T extends { nextState: DemoState; error?: string; errorKey?: string }>(r: T) => { assert.equal(r.error ?? r.errorKey, undefined); return r.nextState; };
const fresh = () => createInitialDemoState();
const answer = (s: DemoState, who: 'bank-admin' | 'bank-verifier' | 'bank-evaluator') => orgRespondToSharedRecord(s, BANK, who, 'wr-olivier-glbank', 'confirmed');
const perms = (s: DemoState, id: PersonaId) => s.institutional!.memberships.find((m) => m.personId === id && m.orgId === BANK)!.permissions;

test('official confirmation needs both the delegated permission and representative authority', () => {
  const s = fresh();
  assert.ok(answer(s, 'bank-admin').errorKey, 'holds the permission but is no representative');
  assert.ok(answer(s, 'bank-evaluator').errorKey);
  ok(answer(s, 'bank-verifier'));
  const stripped = ok(updateMemberAccess(s, 'bank-admin', 'mem-bank-verifier', { permissions: ['verification.view'] }));
  assert.ok(answer(stripped, 'bank-verifier').errorKey, 'representative without the delegated permission');
  assert.equal(employerAccess(stripped, 'bank-verifier', BANK).view, true);
  const suspended = ok(setMemberAccess(s, 'bank-admin', 'mem-bank-verifier', { suspended: true }));
  assert.ok(answer(suspended, 'bank-verifier').errorKey);
  assert.equal(listVerificationRequests(suspended, 'bank-verifier', BANK).length, 0);
});

test('an administrator cannot manufacture representative authority', () => {
  const s = fresh();
  assert.ok(nominateRepresentative(s, 'bank-admin', BANK, { personId: 'bank-admin', canVerifyRecords: true, canIssueOffers: false }).error);
  assert.ok(nominateRepresentative(s, 'bank-evaluator', BANK, { personId: 'bank-verifier', canVerifyRecords: true, canIssueOffers: false }).error);
  const asked = ok(nominateRepresentative(s, 'bank-admin', BANK, { personId: 'bank-evaluator', canVerifyRecords: true, canIssueOffers: false }));
  assert.ok(answer(asked, 'bank-evaluator').errorKey, 'a nomination grants nothing');
  const approved = ok(simulateAuthorityCheck(asked, asked.repNominations![0].id, true));
  assert.ok(answer(approved, 'bank-evaluator').errorKey, 'still needs the delegated permission');
  const delegated = ok(updateMemberAccess(approved, 'bank-admin', 'mem-bank-evaluator', { permissions: [...perms(approved, 'bank-evaluator'), 'verification.respond'] }));
  ok(answer(delegated, 'bank-evaluator'));
  const revoked = ok(revokeRepresentative(delegated, 'bank-admin', BANK, 'bank-evaluator'));
  assert.ok(answer(revoked, 'bank-evaluator').errorKey);
});

test('verification permissions are delegable only in employer organisations', () => {
  const s = fresh();
  assert.ok(delegablePermissions(s, 'bank-admin', BANK, 'organisation').includes('verification.respond'));
  assert.ok(!delegablePermissions(s, 'bidder', 'org-kigali-advisory', 'organisation').includes('verification.view'));
});

test('a holder sends only their own record to an organisation, once', () => {
  const seeded = fresh();
  const s: DemoState = { ...seeded, workRecords: seeded.workRecords.map((r) => (r.id === 'wr-olivier-glbank' ? { ...r, sharedWithOrgIds: [] } : r)) };
  assert.ok(requestOrganisationVerification(s, 'aline', 'wr-olivier-glbank', BANK).error);
  assert.ok(requestOrganisationVerification(s, 'olivier', 'wr-olivier-glbank', 'org-cedar').error);
  const sent = ok(requestOrganisationVerification(s, 'olivier', 'wr-olivier-glbank', BANK));
  assert.ok(requestOrganisationVerification(sent, 'olivier', 'wr-olivier-glbank', BANK).error);
});

test('the walkthrough example builds one open and one completed assignment with isolated applicants', () => {
  const s = ok(loadEmployerExample(fresh(), 'bank-admin', BANK));
  const all = listBidderAssignments(s, 'bank-admin', BANK);
  assert.deepEqual(all.map((a) => a.stage).sort(), ['completed', 'preparing']);
  const open = all.find((a) => a.stage === 'preparing')!;
  const applicants = teamPlan(s, 'bank-admin', open.id)[0].candidates;
  assert.equal(applicants.length, 4);
  const namesakes = applicants.filter((c) => c.name === 'Aline Ndayizeye').map((c) => c.personId);
  assert.equal(new Set(namesakes).size, 2, 'namesakes stay distinct people');
  assert.equal(getOutcome(s, 'bank-admin', all.find((a) => a.stage === 'completed')!.id)!.result, 'selected');
  assert.ok(!s.people[getBidderState(s).drafts[0].id], 'private drafts never enter the shared people list');
  assert.equal(listBidderAssignments(s, 'hr', 'org-cedar').length, 0, 'another employer sees none of it');
  assert.equal(listBidderAssignments(s, 'bank-admin', 'org-cedar').length, 0);
  assert.ok(searchWorkPassports(s, 'bank-admin', BANK, { assignmentId: open.id }) !== undefined);
});

test('recruitment, reporting and outcome permissions are refused when not delegated', () => {
  const s = ok(loadEmployerExample(fresh(), 'bank-admin', BANK));
  const open = listBidderAssignments(s, 'bank-admin', BANK).find((a) => a.stage === 'preparing')!;
  assert.ok(createIndependentAssignment(s, 'bank-evaluator', { orgId: BANK, title: 'x', clientName: 'x', deadline: '' }).error);
  assert.ok(saveCvDraft(s, 'bank-evaluator', BANK, { profile: { ...getBidderState(s).drafts[0], email: 'z@example.com' }, notInterpreted: [], sourceFile: 'z' }).error);
  assert.ok(createBidderReport(s, 'bank-evaluator', open.id, 'internal').error);
  assert.ok(recordOutcome(s, 'bank-evaluator', open.id, { result: 'no_appointment', note: 'n' }).error);
  assert.ok(listReports(s, 'bank-evaluator', BANK).length >= 1, 'reading reports was delegated');
  assert.equal(listBidderAssignments(s, 'bank-verifier', BANK).length > 0, true);
  assert.equal(listReports(s, 'bank-verifier', BANK).length, 0);
  assert.deepEqual(openBuyerAssignments(s, 'bank-admin', BANK), []);
  assert.ok(recordOutcome(s, 'bank-admin', open.id, { result: 'selected', personId: 'kevin', note: 'n' }).error);
});


test('suspended accounts, removed members and undelegated representatives get nothing', () => {
  const s = fresh();
  const barred: DemoState = { ...s, operatorOps: { ...s.operatorOps!, suspended: ['bank-verifier'] } };
  assert.ok(answer(barred, 'bank-verifier').errorKey);
  assert.equal(listVerificationRequests(barred, 'bank-verifier', BANK).length, 0);
  const none = ok(updateMemberAccess(s, 'bank-admin', 'mem-bank-verifier', { permissions: [] }));
  assert.equal(projectOrganisationWorkspace(none, BANK, 'bank-verifier').authorized, false);
  const asked = ok(nominateRepresentative(s, 'bank-admin', BANK, { personId: 'bank-evaluator', canVerifyRecords: true, canIssueOffers: false }));
  const gone = ok(setMemberAccess(asked, 'bank-admin', 'mem-bank-evaluator', { suspended: true }));
  assert.ok(simulateAuthorityCheck(gone, gone.repNominations![0].id, true).error);
  const removed = ok(revokeRepresentative(asked, 'bank-admin', BANK, 'bank-evaluator'));
  assert.ok(simulateAuthorityCheck(removed, removed.repNominations![0].id, true).error);
});

test('a record reaches, and is answered by, only the employer it names', () => {
  const s = fresh();
  const edit = (organisationId: string): DemoState => ({
    ...s,
    workRecords: s.workRecords.map((r) => (r.id === 'wr-esther-glbank' ? { ...r, sharedWithOrgIds: [], versions: r.versions.map((v) => ({ ...v, organisationId })) } : r)),
  });
  const elsewhere = edit('org-cedar');
  assert.ok(requestOrganisationVerification(elsewhere, 'esther', 'wr-esther-glbank', BANK).error);
  const forced: DemoState = { ...elsewhere, workRecords: elsewhere.workRecords.map((r) => (r.id === 'wr-esther-glbank' ? { ...r, sharedWithOrgIds: [BANK] } : r)) };
  assert.ok(orgRespondToSharedRecord(forced, BANK, 'bank-verifier', 'wr-esther-glbank', 'confirmed').errorKey);
});

test('a renamed employer and a suspended representative are refused', () => {
  const s = fresh();
  const renamed: DemoState = { ...s, workRecords: s.workRecords.map((r) => (r.id === 'wr-esther-glbank' ? { ...r, versions: r.versions.map((v) => ({ ...v, organisationName: 'Another Employer' })) } : r)) };
  assert.ok(orgRespondToSharedRecord(renamed, BANK, 'bank-verifier', 'wr-esther-glbank', 'confirmed').errorKey);
  assert.ok(!listVerificationRequests(renamed, 'bank-verifier', BANK).some((i) => i.record.id === 'wr-esther-glbank'));
  const suspended = toggleRepAuthority(s, BANK, 'bank-verifier', 'suspended');
  assert.ok(revokeRepresentative(suspended, 'bank-admin', BANK, 'bank-verifier').error);
  assert.ok(nominateRepresentative(suspended, 'bank-admin', BANK, { personId: 'bank-verifier', canVerifyRecords: true, canIssueOffers: false }).error);
});

test('a member who declared a conflict cannot change or close that vacancy', () => {
  const s = ok(loadEmployerExample(fresh(), 'bank-admin', BANK));
  const open = listBidderAssignments(s, 'bank-admin', BANK).find((a) => a.stage === 'preparing')!;
  const evaluation = getEvaluationState(s);
  const seat = { personId: 'bank-admin', panelRole: 'evaluator', status: 'assigned', conflictDeclaration: { hasConflict: true } };
  const conflicted: DemoState = { ...s, evaluation: { ...evaluation, assignments: evaluation.assignments.map((a) => (a.id === open.id ? { ...a, panel: [...a.panel, seat] } : a)) } as DemoState['evaluation'] };
  assert.equal(setAssignmentStage(conflicted, 'bank-admin', open.id, 'completed').error, 'reviewer_conflict');
  assert.equal(recordOutcome(conflicted, 'bank-admin', open.id, { result: 'cancelled', note: 'Synthetic.' }).error, 'reviewer_conflict');
  assert.ok(teamPlan(s, 'bank-admin', open.id).length > 0);
  // Accepted evaluation rule: conflicted members still read, but cannot change or export.
  assert.ok(teamPlan(conflicted, 'bank-admin', open.id).length > 0);
  assert.equal(createBidderReport(conflicted, 'bank-admin', open.id, 'internal').error, 'reviewer_conflict');
  const done = listBidderAssignments(s, 'bank-admin', BANK).find((a) => a.stage === 'completed')!;
  const report = listReports(s, 'bank-admin', BANK, done.id)[0];
  const onDone: DemoState = { ...s, evaluation: { ...evaluation, assignments: evaluation.assignments.map((a) => (a.id === done.id ? { ...a, panel: [...a.panel, seat] } : a)) } as DemoState['evaluation'] };
  assert.ok(readBidderReport(s, 'bank-admin', report.id));
  assert.ok(readBidderReport(onDone, 'bank-admin', report.id));
  assert.deepEqual(exportBidderReport(onDone, 'bank-admin', report.id), { error: 'reviewer_conflict' });
  const recused: DemoState = { ...s, evaluation: { ...evaluation, assignments: evaluation.assignments.map((a) => (a.id === done.id ? { ...a, panel: [...a.panel, { personId: 'bank-admin', panelRole: 'evaluator', status: 'recused' }] } : a)) } as DemoState['evaluation'] };
  assert.equal(readBidderReport(recused, 'bank-admin', report.id), null);
  const draft = listDrafts(conflicted, 'bank-admin', BANK).find((d) => d.status === 'draft' && teamPlan(s, 'bank-admin', open.id).some((r) => r.candidates.some((c) => c.personId === d.id)))!;
  assert.equal(deleteCvDraft(conflicted, 'bank-admin', BANK, draft.id).error, 'reviewer_conflict');
});
