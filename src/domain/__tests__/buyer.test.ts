import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addExternalSubmission, approveTeamRequirements, buyerEnquiries, buyerSummary, compareSubmissions, createInitialDemoState, createLinkedAssignment,
  createTeamEvaluation, draftTeamRequirements, addManualDocumentText, evaluateTeamMember, findAssignment, firmView, stripFirmView, getTeamMatrix,
  openBuyerAssignments, parseCv, recordExternalResponse, requestClarification, respondToClarification, setReceivingSubmissions, submittedRecords,
  submittedTeams, getEvaluationState, previewTeamReport, submitBidExercise, getActiveRubric, SAMPLE_BID_CVS, TEAM_SAMPLE_TORS, shortlistCandidate, teamMembers, sendCandidateRequest, listEngagements, respondToEnquiry, recordResponse, prepareSubmission, getBidderState, setSubmissionTerms, submissionWindow, transitionAssignment, type DemoState,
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

const FIRM = 'org-kigali-advisory';
const DAY_BEFORE = '2026-12-18';

/** A firm takes up the evaluation and confirms one expert, ready to submit. */
function firmPrepared(state: DemoState, buyerId: string) {
  const linked = createLinkedAssignment(state, 'bidder', FIRM, buyerId);
  let s = step(linked);
  const id = (linked.data as { assignmentId: string }).assignmentId;
  const roleId = getActiveRubric(findAssignment(s, id)!)!.roles[0].id;
  s = step(shortlistCandidate(s, 'bidder', id, roleId, 'olivier'));
  const view = firmView(s, FIRM);
  const key = teamMembers(view, findAssignment(view, id)!).find((m) => m.personId === 'olivier')!.key;
  s = stripFirmView(step(evaluateTeamMember(view, 'bidder', id, key)));
  s = step(sendCandidateRequest(s, 'bidder', id, roleId, 'olivier', { kinds: ['participation'], message: 'm' }));
  const e = listEngagements(s, 'bidder', FIRM)[0];
  s = respondToEnquiry(s, 'olivier', e.enquiryId!, 'accepted');
  s = step(recordResponse(s, 'bidder', e.id, 'confirmed', ''));
  s = step(prepareSubmission(s, 'bidder', id));
  const exerciseId = getBidderState(s).assignments.find((a) => a.id === id)!.exerciseId!;
  return { state: s, exerciseId };
}

const assess = (state: DemoState, id: string) => {
  const [submission] = submittedTeams(state, id);
  return evaluateTeamMember(firmView(state, ORG), 'buyer', id, `${submission.id}:${submission.nominees[0].id}`);
};
const windowOf = (state: DemoState, id: string) => submissionWindow(state, findAssignment(state, id)!);

test('A and E: assessment does not close submissions, and a later one changes nothing already assessed', () => {
  const { state: s0, id, roleId } = ready();
  let state = step(setReceivingSubmissions(s0, 'buyer', id, true));
  state = step(external(state, id, roleId));
  const firm = firmPrepared(state, id);
  state = stripFirmView(step(assess(firm.state, id)));
  const before = findAssignment(state, id)!;
  const [first] = submittedTeams(state, id);
  assert.equal(windowOf(state, id), 'open');
  state = step(submitBidExercise(state, 'bidder', firm.exerciseId, true));
  state = step(external(state, id, roleId, 'Third Firm'));
  const after = findAssignment(state, id)!;
  assert.equal(submittedTeams(state, id).length, 3);
  assert.deepEqual(after.teamEvaluations, before.teamEvaluations);
  assert.deepEqual(after.rubricVersions, before.rubricVersions);
  assert.deepEqual(submittedTeams(state, id).find((s) => s.id === first.id), first);
});

test('B: closure and the deadline refuse a firm, and both sides read the same window', () => {
  const { state: s0, id } = ready();
  assert.equal(windowOf(s0, id), 'not_open');
  const firm = firmPrepared(step(setReceivingSubmissions(s0, 'buyer', id, true)), id);
  const closed = step(setReceivingSubmissions(firm.state, 'buyer', id, false));
  assert.equal(windowOf(closed, id), 'closed');
  assert.equal(submitBidExercise(closed, 'bidder', firm.exerciseId, true).error, 'assignment_not_receiving_submissions');
  const later: DemoState = { ...firm.state, currentReferenceDate: '2027-07-01' };
  assert.equal(windowOf(later, id), 'deadline_passed');
  assert.equal(submitBidExercise(later, 'bidder', firm.exerciseId, true).error, 'late_submission_not_allowed');
  assert.equal(setReceivingSubmissions(step(setReceivingSubmissions(later, 'buyer', id, false)), 'buyer', id, true).error, 'late_submission_not_allowed');
});

test('C: after closure only a timely received external submission is recorded, with both dates', () => {
  const { state: s0, id, roleId } = ready();
  const record = (s: DemoState, receivedOn: string, name: string) =>
    addExternalSubmission(s, 'buyer', id, { bidderName: name, receivedOn, reference: '', members: [member(roleId)] });
  const byDeadline = step(setSubmissionTerms(s0, 'buyer', id, { deadline: DAY_BEFORE, assessAfterClose: false }));
  assert.equal(record(byDeadline, s0.currentReferenceDate, 'Late').error, 'late_submission_not_allowed');
  const timely = step(record(byDeadline, DAY_BEFORE, 'Timely'));
  const [submission] = submittedTeams(timely, id);
  assert.deepEqual([submission.receivedAt, submission.recordedAt, submission.deadlineStatus], [DAY_BEFORE, s0.currentReferenceDate, 'on_time']);
  // Closed early by the officer: anything that arrived afterwards is refused.
  const closed = step(setReceivingSubmissions(step(setReceivingSubmissions(s0, 'buyer', id, true)), 'buyer', id, false));
  const nextDay: DemoState = { ...closed, currentReferenceDate: '2026-12-20' };
  assert.equal(record(nextDay, '2026-12-20', 'After closure').error, 'received_after_closure');
  step(record(nextDay, s0.currentReferenceDate, 'Before closure'));
});

test('D: a formal procedure defers assessment until submissions close', () => {
  const { state: s0, id, roleId } = ready();
  let state = step(setSubmissionTerms(s0, 'buyer', id, { deadline: '2027-06-30', assessAfterClose: true }));
  state = step(external(state, id, roleId));
  assert.equal(assess(state, id).error, 'assessment_after_close');
  state = step(setReceivingSubmissions(state, 'buyer', id, false));
  const assessed = stripFirmView(step(assess(state, id)));
  assert.equal(setReceivingSubmissions(assessed, 'buyer', id, true).error, 'assessment_started');
  assert.equal(assess({ ...step(external(s0, id, roleId)), currentReferenceDate: '2027-07-01' }, id).error, undefined);
});

test('F: only the owner or chair sets the terms or the status, and published terms are fixed', () => {
  const { state: s0, id, roleId } = ready();
  const terms = { deadline: '2027-08-01', assessAfterClose: false };
  for (const actor of ['buyer-evaluator', 'buyer-approver', 'bidder'] as const) {
    assert.ok(setSubmissionTerms(s0, actor, id, terms).error);
    assert.ok(setReceivingSubmissions(s0, actor, id, true).error);
  }
  assert.equal(setSubmissionTerms(step(setReceivingSubmissions(s0, 'buyer', id, true)), 'buyer', id, terms).error, 'submission_terms_fixed');
  assert.equal(setSubmissionTerms(step(external(s0, id, roleId)), 'buyer', id, terms).error, 'submission_terms_fixed');
});

test('closing through the earlier procurement screen is a closure too', () => {
  const { state: s0, id, roleId } = ready();
  let state = step(setReceivingSubmissions(s0, 'buyer', id, true));
  state = step(external(state, id, roleId));
  state = step(transitionAssignment(state, 'buyer', id, 'evaluation', 'Receiving closed'));
  assert.equal(windowOf(state, id), 'closed');
  const later: DemoState = { ...state, currentReferenceDate: '2027-01-15' };
  const late = addExternalSubmission(later, 'buyer', id, { bidderName: 'Late', receivedOn: '2027-01-15', reference: '', members: [member(roleId)] });
  assert.equal(late.error, 'received_after_closure');
});

test('amending requirements while submissions are open neither closes them nor lifts a formal deferral', () => {
  const { state: s0, id, roleId } = ready();
  let state = step(setSubmissionTerms(s0, 'buyer', id, { deadline: '2027-06-30', assessAfterClose: true }));
  state = step(setReceivingSubmissions(state, 'buyer', id, true));
  state = step(external(state, id, roleId));
  state = step(draftTeamRequirements(state, 'buyer', id, [findAssignment(state, id)!.sourceDocuments!.at(-1)!.id]));
  state = step(approveTeamRequirements(state, 'buyer', id, { complianceOnly: true, amendmentReason: 'Corrected wording.' }));
  assert.equal(windowOf(state, id), 'open');
  assert.equal(assess(state, id).error, 'assessment_after_close');
});
