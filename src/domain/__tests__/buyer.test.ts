import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addExternalSubmission, approveTeamRequirements, buyerEnquiries, buyerSummary, compareSubmissions, createInitialDemoState, createLinkedAssignment,
  createTeamEvaluation, draftTeamRequirements, addManualDocumentText, evaluateTeamMember, findAssignment, firmView, stripFirmView, getTeamMatrix,
  openBuyerAssignments, parseCv, recordExternalResponse, requestClarification, respondToClarification, setReceivingSubmissions, submittedRecords,
  submittedTeams, getEvaluationState, previewTeamReport, submitBidExercise, SAMPLE_BID_CVS, TEAM_SAMPLE_TORS, type DemoState,
} from '../index';

const ORG = 'org-glpa';
const step = (res: { nextState: DemoState; error?: string }) => { assert.equal(res.error, undefined); return res.nextState; };

function ready() {
  let state = createInitialDemoState();
  const created = createTeamEvaluation(state, 'buyer', { orgId: ORG, workspaceType: 'procurement', title: 'Two routes' });
  state = step(created);
  const id = (created.data as { assignmentId: string }).assignmentId;
  state = step(addManualDocumentText(state, 'buyer', id, { name: 'TOR.txt', category: 'tor', text: TEAM_SAMPLE_TORS[0].text }));
  state = step(draftTeamRequirements(state, 'buyer', id, [findAssignment(state, id)!.sourceDocuments!.at(-1)!.id]));
  state = step(approveTeamRequirements(state, 'buyer', id, { complianceOnly: true }));
  return { state, id, roleId: findAssignment(state, id)!.rubricVersions.at(-1)!.roles[0].id };
}
const member = (roleId: string, i = 0) => {
  const { notInterpreted, ...profile } = parseCv(SAMPLE_BID_CVS[i].text);
  return { roleId, profile, sourceFile: SAMPLE_BID_CVS[i].fileName, notInterpreted };
};
const external = (state: DemoState, id: string, roleId: string, name = 'External Firm') =>
  addExternalSubmission(state, 'buyer', id, { bidderName: name, receivedOn: state.currentReferenceDate, reference: '', members: [member(roleId)] });

test('an external submission keeps its provenance and is evaluated by the shared engine', () => {
  const { state: s0, id, roleId } = ready();
  const state = step(external(s0, id, roleId));
  const [submission] = submittedTeams(state, id);
  assert.equal(submission.channel, 'external');
  assert.ok(submission.snapshot.items.length > 0, 'CV records are captured');
  assert.ok(submission.snapshot.items.every((i) => i.verificationSource !== 'independently_confirmed'));
  const view = firmView(state, ORG);
  const key = `${submission.id}:${submission.nominees[0].id}`;
  const evaluated = stripFirmView(step(evaluateTeamMember(view, 'buyer', id, key)));
  const record = submittedRecords(evaluated, 'buyer', ORG).find((r) => r.assignment.id === id)!;
  assert.equal(record.kind, 'cv');
  assert.equal(record.standing, 'declared');
  assert.ok(record.row.evaluation);
  assert.equal(record.row.changes.length, 0, 'nothing reads as changed straight after evaluating');
  assert.equal(evaluated.passports.length, s0.passports.length, 'no Work Passport is created');
  const report = previewTeamReport(firmView(evaluated, ORG), 'buyer', id, submission.id);
  assert.match(report.content!, /extracted from a CV; not a Work Passport/);
  assert.match(report.content!, /CV extract/);
  const seeded = previewTeamReport(evaluated, 'buyer', 'asg-glpa-feasibility', submittedTeams(evaluated, 'asg-glpa-feasibility')[0].id);
  assert.ok(seeded.ok);
  assert.doesNotMatch(seeded.content!, /CV extract|extracted from a CV/, 'records submitted through coVouched keep their wording');
  assert.equal(compareSubmissions(evaluated, 'buyer', id)[0].evaluated, 1);
});

test('only an officer adds or opens submissions, and competing firms stay separate', () => {
  const { state: s0, id, roleId } = ready();
  assert.equal(addExternalSubmission(s0, 'buyer-evaluator', id, { bidderName: 'X', receivedOn: s0.currentReferenceDate, reference: '', members: [member(roleId)] }).error, 'institutional_permission_required');
  assert.equal(setReceivingSubmissions(s0, 'buyer-approver', id, true).error, 'institutional_permission_required');
  let state = step(external(s0, id, roleId));
  assert.equal(external(state, id, roleId).error, 'duplicate_submission');
  state = step(external(state, id, roleId, 'Second Firm'));
  assert.equal(compareSubmissions(state, 'buyer', id).length, 2);
  assert.equal(buyerSummary(state, 'buyer', ORG).submissions >= 2, true);
});

test('opening for submissions lets a bidding firm prepare a team through coVouched', () => {
  const { state: s0, id } = ready();
  assert.ok(!openBuyerAssignments(s0, 'bidder', 'org-kigali-advisory').some((a) => a.id === id));
  const state = step(setReceivingSubmissions(s0, 'buyer', id, true));
  assert.ok(openBuyerAssignments(state, 'bidder', 'org-kigali-advisory').some((a) => a.id === id));
  step(createLinkedAssignment(state, 'bidder', 'org-kigali-advisory', id));
});

test('clarifications: the officer records an external answer; a firm cannot answer for it', () => {
  const { state: s0, id, roleId } = ready();
  let state = step(external(s0, id, roleId));
  const [submission] = submittedTeams(state, id);
  state = step(requestClarification(state, 'buyer', id, submission.id, 'Please send the certificate.', 'evidence', submission.nominees[0].id));
  const [enquiry] = buyerEnquiries(state, 'buyer', ORG).filter((e) => e.assignment.id === id);
  assert.equal(enquiry.status, 'awaiting');
  assert.equal(enquiry.about, submission.nominees[0].displayName);
  assert.ok(respondToClarification(state, 'bidder', enquiry.id, 'mine').error);
  assert.equal(recordExternalResponse(state, 'buyer-evaluator', enquiry.id, 'x').error, 'institutional_permission_required');
  state = step(recordExternalResponse(state, 'buyer', enquiry.id, 'Received by letter.'));
  assert.equal(buyerEnquiries(state, 'buyer', ORG).find((e) => e.id === enquiry.id)!.status, 'responded');
});

test('outsiders see no records', () => {
  const { state: s0, id, roleId } = ready();
  const state = step(external(s0, id, roleId));
  for (const actor of ['bidder', 'grace', 'visitor'] as const) {
    assert.deepEqual(submittedRecords(state, actor, ORG), []);
    assert.deepEqual(buyerEnquiries(state, actor, ORG), []);
    assert.equal(getTeamMatrix(firmView(state, ORG), actor, id).authorized, false);
  }
});

test('evidence withdrawn after submission is no longer shown in the register', () => {
  const state = createInitialDemoState();
  const items = (s: DemoState) => submittedRecords(s, 'buyer', ORG).flatMap((r) => r.permitted);
  const shared = items(state).find((i) => i.evidenceType === 'work_passport_record')!;
  assert.ok(shared, 'the seeded submission carries a work record');
  const withdrawn: DemoState = {
    ...state,
    workRecords: state.workRecords.map((r) => (r.id === shared.refId ? { ...r, visibility: 'private' as const } : r)),
    evaluation: { ...getEvaluationState(state), candidateShares: [] },
  };
  assert.ok(!items(withdrawn).some((i) => i.refId === shared.refId));
});

test('submissions cannot be reopened after assessment, nor opened by another officer', () => {
  const { state: s0, id, roleId } = ready();
  const state = step(external(s0, id, roleId));
  const [submission] = submittedTeams(state, id);
  const evaluated = stripFirmView(step(evaluateTeamMember(firmView(state, ORG), 'buyer', id, `${submission.id}:${submission.nominees[0].id}`)));
  assert.equal(setReceivingSubmissions(evaluated, 'buyer', id, true).error, 'assessment_started');
  assert.equal(external(evaluated, id, roleId, 'Late Firm').error, 'assessment_started');
});

test('a declared conflict does not mask a later recusal', () => {
  const { state: s0, id, roleId } = ready();
  const state = step(external(s0, id, roleId));
  // A seat holding both a declared conflict and a later recusal.
  const seat = { id: 'seat-both', assignmentId: id, personId: 'buyer' as const, panelRole: 'chair' as const, status: 'recused' as const, recusedAt: s0.currentReferenceDate, assignedAt: s0.currentReferenceDate, conflictDeclaration: { hasConflict: true, note: 'Former colleague.', declaredAt: s0.currentReferenceDate } };
  const evaluation = getEvaluationState(state);
  const both = { ...state, evaluation: { ...evaluation, assignments: evaluation.assignments.map((a) => (a.id === id ? { ...a, panel: [seat] } : a)) } };
  assert.ok(!submittedRecords(both, 'buyer', ORG).some((r) => r.assignment.id === id));
  assert.deepEqual(compareSubmissions(both, 'buyer', id), []);
});

test('a bidding firm cannot submit once the buyer has started assessing', () => {
  const { state: s0, id, roleId } = ready();
  let state = step(external(s0, id, roleId));
  state = step(setReceivingSubmissions(state, 'buyer', id, true));
  const linked = createLinkedAssignment(state, 'bidder', 'org-kigali-advisory', id);
  state = step(linked);
  const [submission] = submittedTeams(state, id);
  state = stripFirmView(step(evaluateTeamMember(firmView(state, ORG), 'buyer', id, `${submission.id}:${submission.nominees[0].id}`)));
  const exercise = getEvaluationState(state).bidExercises.find((e) => e.assignmentId === id && e.bidderOrgId === 'org-kigali-advisory')!;
  assert.equal(submitBidExercise(state, 'bidder', exercise.id, true).error, 'assessment_started');
});
