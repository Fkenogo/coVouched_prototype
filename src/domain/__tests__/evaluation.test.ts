import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROTOTYPE_VERSION,
  addExerciseNominee,
  addWorkRecord,
  applyOperatorCommand,
  applyTorExtraction,
  approveReport,
  approveRubric,
  calculateQualifyingMonths,
  calculateSubmission,
  canAccessBidExercise,
  canUseProcurementWorkspace,
  closeClarification,
  createAssignmentDraft,
  createBidExercise,
  createInitialDemoState,
  createReportDraft,
  createRubricAmendment,
  declareConflict,
  detectEvidenceChanges,
  editWorkRecord,
  exportEvaluationReport,
  findAssignment,
  getAssessmentsFor,
  getCurrentSubmissions,
  getEvaluationState,
  getOperatorEvaluationSummary,
  getSnapshotQualifyingMonths,
  openReassessment,
  projectBidExercise,
  projectEvaluationAssignment,
  projectProcurementWorkspace,
  recordAssessment,
  recordFinalDecision,
  recuseReviewer,
  requestCandidateEvidence,
  requestClarification,
  requestReassessment,
  resolveAssessment,
  respondToCandidateShare,
  respondToClarification,
  respondToEvidenceRequest,
  submitBidExercise,
  suggestEvidenceMatch,
  transitionAssignment,
  updateExerciseNotes,
} from '../index';

function roundTrip<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

test('v0.2.8 seeded evaluation state has expected assignments, submissions and arithmetic 4 x 64 / 100 = 2.56', () => {
  const state = createInitialDemoState();
  assert.equal(state.schemaVersion, PROTOTYPE_VERSION);
  assert.equal(PROTOTYPE_VERSION, 'coVouched-EX-001-v0.2.8');

  const evaluation = getEvaluationState(state);
  assert.ok(evaluation.assignments.some((a) => a.reference === 'GLPA-2026-014'));
  assert.ok(evaluation.assignments.some((a) => a.reference === 'GLPA-2026-019'));
  assert.ok(evaluation.assignments.some((a) => a.reference === 'GLPA-2026-007'));
  assert.ok(evaluation.assignments.some((a) => a.reference === 'NTP-EMP-2026-04'));

  const calc = calculateSubmission(
    state,
    'sub-org-kigali-advisory-asg-glpa-feasibility-v2',
    'rubric-asg-glpa-feasibility-v1',
    'consensus'
  );
  assert.ok(calc);
  const tl = calc.roles.find((r) => r.roleId === 'role-tl');
  assert.ok(tl);
  assert.equal(tl.weightPoints, 4);
  assert.equal(tl.nomineeScore, 64);
  assert.equal(tl.weightedContribution, 2.56);
  // Mandatory registration is pending_verification and reported separately from score
  assert.equal(tl.mandatoryStatus, 'pending_verification');

  // Nyanza missing mandatory registration is recorded as not_evidenced (evidence gap, not falsity)
  const nyanzaCalc = calculateSubmission(
    state,
    'sub-org-nyanza-asg-glpa-feasibility-v1',
    'rubric-asg-glpa-feasibility-v1',
    'consensus'
  );
  assert.ok(nyanzaCalc);
  const nyanzaLog = nyanzaCalc.roles.find((r) => r.roleId === 'role-log');
  assert.ok(nyanzaLog);
  assert.equal(nyanzaLog.mandatoryStatus, 'missing_evidence');
  // Vacant role-com on Nyanza uses not_scored_requires_decision
  const nyanzaCom = nyanzaCalc.roles.find((r) => r.roleId === 'role-com');
  assert.ok(nyanzaCom);
  assert.equal(nyanzaCom.vacant, true);
  assert.equal(nyanzaCom.weightedContribution, null);
});

test('Overlapping work records count elapsed months once (Grace = 21 months, shortfall vs 24)', () => {
  const state = createInitialDemoState();
  const gracePublic = state.workRecords.filter(
    (r) => r.ownerId === 'grace' && r.visibility === 'public'
  );
  const result = calculateQualifyingMonths(gracePublic, state.currentReferenceDate);
  // 2024-01..2025-09 = 21 months; overlapping 2024-06..2024-08 counted once
  assert.equal(result.months, 21);

  const alinePublic = state.workRecords.filter(
    (r) => r.ownerId === 'aline' && r.visibility === 'public'
  );
  const alineMonths = calculateQualifyingMonths(alinePublic, state.currentReferenceDate);
  // 2021-06..2021-12 (7) + 2022-02..2024-11 (34, overlap 2023-03..2023-10 counted once) = 41
  assert.equal(alineMonths.months, 41);
});

test('Cross-workspace isolation: bidder, visitor, candidate and operator cannot access buyer deliberations', () => {
  const state = createInitialDemoState();

  assert.equal(canUseProcurementWorkspace(state, 'buyer'), true);
  assert.equal(canUseProcurementWorkspace(state, 'buyer-evaluator'), true);
  assert.equal(canUseProcurementWorkspace(state, 'buyer-approver'), true);
  // Partner persona stays isolated from institutional procurement workspace
  assert.equal(canUseProcurementWorkspace(state, 'daniel'), false);
  // Daniel CAN still view his own employer-role assignment directly
  assert.equal(projectEvaluationAssignment(state, 'daniel', 'asg-northfield-role').authorized, true);
  assert.equal(projectEvaluationAssignment(state, 'daniel', 'asg-glpa-feasibility').authorized, false);

  for (const denied of ['visitor', 'bidder', 'aline', 'grace', 'operator', 'operator-support'] as const) {
    assert.equal(canUseProcurementWorkspace(state, denied), false);
    assert.equal(projectProcurementWorkspace(state, denied).authorized, false);
    assert.equal(projectEvaluationAssignment(state, denied, 'asg-glpa-feasibility').authorized, false);
  }

  // Bidder owns only Kigali Advisory exercises; buyer and operator cannot access private bid exercises
  const kigaliExercise = getEvaluationState(state).bidExercises.find((e) => e.id === 'bidex-kigali-014')!;
  assert.equal(canAccessBidExercise(state, 'bidder', kigaliExercise), true);
  assert.equal(canAccessBidExercise(state, 'buyer', kigaliExercise), false);
  assert.equal(canAccessBidExercise(state, 'operator', kigaliExercise), false);
  assert.equal(canAccessBidExercise(state, 'daniel', kigaliExercise), false);
  assert.equal(projectBidExercise(state, 'buyer', 'bidex-kigali-014').authorized, false);
});

test('Draft assignment -> TOR extraction -> rubric lock -> amendment preserves prior approved version', () => {
  let state = createInitialDemoState();
  const created = createAssignmentDraft(state, 'buyer', {
    reference: 'GLPA-2027-099',
    titleEn: 'Synthetic Feasibility Assignment',
    buyerOrgId: 'org-glpa',
    procurementType: 'technical_consultancy',
    evaluationMethod: 'staged_technical_financial',
    submissionsDeadline: '2027-05-01',
  });
  assert.equal(created.error, undefined);
  state = created.nextState;
  const assignmentId = (created.data as { assignmentId: string }).assignmentId;

  const extracted = applyTorExtraction(state, 'buyer', assignmentId, 'tor-feasibility');
  assert.equal(extracted.error, undefined);
  state = extracted.nextState;

  const locked = approveRubric(state, 'buyer', assignmentId);
  assert.equal(locked.error, undefined);
  state = locked.nextState;

  const amended = createRubricAmendment(state, 'buyer', assignmentId, {
    reason: 'Clarified minimum qualification equivalence wording.',
    authority: 'GLPA Procurement Committee',
  });
  assert.equal(amended.error, undefined);
  state = amended.nextState;

  const asg = findAssignment(state, assignmentId)!;
  assert.equal(asg.rubricVersions.length, 2);
  assert.equal(asg.rubricVersions[0].status, 'approved');
  assert.equal(asg.rubricVersions[1].status, 'draft');
});

test('Conflict declaration blocks scoring and recusal updates panel state', () => {
  let state = createInitialDemoState();
  const coi = declareConflict(state, 'buyer-evaluator', 'asg-glpa-feasibility', true, 'Prior collaboration with bidder.');
  assert.equal(coi.error, undefined);
  state = coi.nextState;

  const blockedScore = recordAssessment(state, 'buyer-evaluator', {
    assignmentId: 'asg-glpa-feasibility',
    submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2',
    subjectId: 'nom-kigali-tl',
    criterionId: 'c-tl-spec',
    status: 'met',
    score: 30,
    rationale: 'Attempt after conflict declaration.',
  });
  assert.ok(blockedScore.error);

  const recused = recuseReviewer(state, 'buyer', 'asg-glpa-feasibility', 'buyer-evaluator', 'Confirmed COI.');
  assert.equal(recused.error, undefined);
  const member = findAssignment(recused.nextState, 'asg-glpa-feasibility')!.panel.find(
    (m) => m.personId === 'buyer-evaluator'
  );
  assert.equal(member?.status, 'recused');
});

test('Clarification workflow preserves original submission and restricts respondent to target bidder', () => {
  let state = createInitialDemoState();
  const req = requestClarification(
    state,
    'buyer',
    'asg-glpa-feasibility',
    'sub-org-kigali-advisory-asg-glpa-feasibility-v2',
    'Confirm diploma issuing authority.'
  );
  assert.equal(req.error, undefined);
  state = req.nextState;
  const clarificationId = (req.data as { clarificationId: string }).clarificationId;

  // Wrong persona cannot respond
  const wrongReply = respondToClarification(state, 'daniel', clarificationId, 'Not my bid.');
  assert.equal(wrongReply.error, 'clarification_respondent_not_authorized');

  const reply = respondToClarification(state, 'bidder', clarificationId, 'Issued by University of Rwanda (synthetic).');
  assert.equal(reply.error, undefined);
  state = reply.nextState;

  const closed = closeClarification(state, 'buyer', clarificationId);
  assert.equal(closed.error, undefined);
  state = closed.nextState;

  const clar = findAssignment(state, 'asg-glpa-feasibility')!.clarifications.find((c) => c.id === clarificationId)!;
  assert.equal(clar.status, 'closed');
  assert.equal(clar.preservesOriginal, true);
  assert.equal(clar.responseText, 'Issued by University of Rwanda (synthetic).');
});

test('Bidder cannot submit without explicit authorisation; authorised submission creates dated snapshot', () => {
  let state = createInitialDemoState();
  const denied = submitBidExercise(state, 'bidder', 'bidex-kigali-019', false);
  assert.ok(denied.error);

  const submitted = submitBidExercise(state, 'bidder', 'bidex-kigali-019', true);
  assert.equal(submitted.error, undefined);
  state = roundTrip(submitted.nextState);

  const ex = getEvaluationState(state).bidExercises.find((e) => e.id === 'bidex-kigali-019')!;
  assert.equal(ex.status, 'submitted');
  assert.ok(ex.submittedSubmissionId);
  const sub = getEvaluationState(state).submissions.find((s) => s.id === ex.submittedSubmissionId)!;
  assert.equal(sub.isAuthorisedSnapshot, true);
  assert.ok(sub.snapshot.capturedAt);
});

test('Material work record edit triggers change detection & reassessment without rewriting approved report', () => {
  let state = createInitialDemoState();
  const beforeChanges = detectEvidenceChanges(state, 'sub-org-kigali-advisory-asg-glpa-feasibility-v2');
  assert.equal(beforeChanges.length, 0);

  // Grace edits her public Lakeview record -> triggers material change
  const edited = editWorkRecord(state, 'wr-grace-lakeview', {
    engagementType: 'consultancy',
    organisationName: 'Lakeview Project Studio',
    roleTitle: 'Senior Operations & Cold-Chain Lead',
    startDate: '2024-01',
    endDate: '2025-09',
    isOngoing: false,
    location: 'Kigali',
    country: 'Rwanda',
    sector: 'Logistics & Programme Operations',
    description: 'Updated description noting expanded leadership scope.',
    skills: ['Field Operations', 'Procurement Design', 'Cross-border Logistics'],
    visibility: 'public',
  });
  state = edited.nextState;

  const afterChanges = detectEvidenceChanges(state, 'sub-org-kigali-advisory-asg-glpa-feasibility-v2');
  assert.ok(afterChanges.length >= 1);

  const reassess = requestReassessment(
    state,
    'buyer',
    'sub-org-kigali-advisory-asg-glpa-feasibility-v2',
    'Record updated after snapshot.'
  );
  assert.equal(reassess.error, undefined);
  state = reassess.nextState;
  const reassessmentId = (reassess.data as { reassessmentId: string }).reassessmentId;

  const opened = openReassessment(state, 'buyer', reassessmentId);
  assert.equal(opened.error, undefined);
  const reopened = getEvaluationState(opened.nextState).reassessments.find((r) => r.id === reassessmentId)!;
  assert.equal(reopened.status, 'opened');
});

test('Versioned report approval supersedes prior approved version and exports Markdown & CSV', () => {
  let state = createInitialDemoState();
  // Open clarification blocks advancing to approval until responded & closed
  const blockedMove = transitionAssignment(state, 'buyer', 'asg-glpa-feasibility', 'approval', 'Attempt with open clarification.');
  assert.equal(blockedMove.error, 'open_clarification');

  const answered = respondToClarification(state, 'bidder', 'clar-glpa-014-1', 'Renewal pending confirmation.');
  assert.equal(answered.error, undefined);
  state = answered.nextState;
  const closed = closeClarification(state, 'buyer', 'clar-glpa-014-1');
  assert.equal(closed.error, undefined);
  state = closed.nextState;

  const moved = transitionAssignment(state, 'buyer', 'asg-glpa-feasibility', 'approval', 'Ready for approver decision.');
  assert.equal(moved.error, undefined);
  state = moved.nextState;

  const dec = recordFinalDecision(
    state,
    'buyer-approver',
    'asg-glpa-feasibility',
    'shortlist_recommendation',
    'Shortlist Kigali Advisory pending registration verification; no automatic award.',
    'GLPA Approving Authority'
  );
  assert.equal(dec.error, undefined);
  state = dec.nextState;

  const draft1 = createReportDraft(state, 'buyer', 'asg-glpa-feasibility', 'Draft v2');
  assert.equal(draft1.error, undefined);
  state = draft1.nextState;
  const rep1Id = (draft1.data as { reportId: string }).reportId;

  const app1 = approveReport(state, 'buyer-approver', rep1Id, 'Approved v2');
  assert.equal(app1.error, undefined);
  state = app1.nextState;
  assert.equal(findAssignment(state, 'asg-glpa-feasibility')?.status, 'completed');

  // Reopen formally after a material work record edit to test superseding the approved report
  state = editWorkRecord(state, 'wr-grace-lakeview', {
    engagementType: 'consultancy',
    organisationName: 'Lakeview Project Studio',
    roleTitle: 'Senior Operations & Cold-Chain Lead',
    startDate: '2024-01',
    endDate: '2025-09',
    isOngoing: false,
    location: 'Kigali',
    country: 'Rwanda',
    sector: 'Logistics & Programme Operations',
    description: 'Updated description triggering reassessment.',
    skills: ['Field Operations', 'Procurement Design', 'Cross-border Logistics'],
    visibility: 'public',
  }).nextState;
  const reassess = requestReassessment(
    state,
    'buyer',
    'sub-org-kigali-advisory-asg-glpa-feasibility-v2',
    'Post-approval record update.'
  );
  assert.equal(reassess.error, undefined);
  state = openReassessment(
    reassess.nextState,
    'buyer',
    (reassess.data as { reassessmentId: string }).reassessmentId
  ).nextState;
  const backToApproval = transitionAssignment(state, 'buyer', 'asg-glpa-feasibility', 'approval', 'Reassessment reviewed.');
  assert.equal(backToApproval.error, undefined);
  state = backToApproval.nextState;

  const draft2 = createReportDraft(state, 'buyer', 'asg-glpa-feasibility', 'Draft v3');
  state = draft2.nextState;
  const rep2Id = (draft2.data as { reportId: string }).reportId;
  const app2 = approveReport(state, 'buyer-approver', rep2Id, 'Approved v3');
  assert.equal(app2.error, undefined);
  state = roundTrip(app2.nextState);

  const reports = getEvaluationState(state).reports.filter((r) => r.assignmentId === 'asg-glpa-feasibility');
  assert.equal(reports.find((r) => r.id === rep1Id)?.status, 'superseded');
  assert.equal(reports.find((r) => r.id === rep2Id)?.status, 'approved');

  const md = exportEvaluationReport(state, 'buyer', rep2Id, 'markdown');
  const csv = exportEvaluationReport(state, 'buyer', rep2Id, 'csv');
  assert.equal(md.ok, true);
  assert.equal(csv.ok, true);
  assert.match(md.content ?? '', /Evaluation decision report/);
  assert.match(csv.content ?? '', /GLPA-2026-014/);

  // Unauthorized persona cannot export report
  assert.equal(exportEvaluationReport(state, 'bidder', rep2Id, 'markdown').ok, false);
});

test('Candidate evidence request and share grant stay scoped to target person', () => {
  let state = createInitialDemoState();
  const req = requestCandidateEvidence(state, 'buyer', {
    assignmentId: 'asg-glpa-feasibility',
    targetPersonId: 'aline',
    criterionLabel: 'Logistics scope (§4.4)',
    question: 'Please confirm your cold-chain coordination scope.',
  });
  assert.equal(req.error, undefined);
  state = req.nextState;
  const reqId = (req.data as { requestId: string }).requestId;

  const wrong = respondToEvidenceRequest(state, 'kevin', reqId, 'responded', 'Wrong user.');
  assert.ok(wrong.error);

  const ok = respondToEvidenceRequest(state, 'aline', reqId, 'responded', 'Confirmed cold-chain briefings.');
  assert.equal(ok.error, undefined);
  state = ok.nextState;

  const shareRes = respondToCandidateShare(state, 'aline', 'cshare-aline-019', 'granted');
  assert.equal(shareRes.error, undefined);
  assert.equal(
    getEvaluationState(shareRes.nextState).candidateShares.find((s) => s.id === 'cshare-aline-019')?.status,
    'granted'
  );
});

test('Operator gets metadata-only summary and audited governance flag without confidential content', () => {
  let state = createInitialDemoState();
  const summary = getOperatorEvaluationSummary(state, 'operator');
  assert.equal(summary.authorized, true);
  assert.ok((summary.totals?.assignments ?? 0) >= 4);
  // Confirm commercial role cannot see evaluations unless granted
  assert.equal(getOperatorEvaluationSummary(state, 'operator-commercial').authorized, false);

  const flagged = applyOperatorCommand(state, 'operator', {
    kind: 'evaluationFlag',
    assignmentId: 'asg-glpa-feasibility',
    reason: 'Metadata audit: check clarification deadline compliance.',
  });
  assert.equal(flagged.error, undefined);
  state = flagged.nextState;
  assert.equal(getEvaluationState(state).operatorFlags.length, 2);
});

test('Regression: private bidder notes and alternative nominees never leak to buyer views, snapshots, reports or exports', () => {
  let state = createInitialDemoState();
  const secretExerciseNote = 'SECRET_BID_MARGIN_NOTE_9921';
  const secretNomineeNote = 'SECRET_NOMINEE_RISK_NOTE_8842';
  const secretAltName = 'Hidden Reserve Alternative Z';

  state = updateExerciseNotes(state, 'bidder', 'bidex-kigali-019', secretExerciseNote).nextState;
  state = addExerciseNominee(state, 'bidder', 'bidex-kigali-019', {
    roleId: 'role-tl',
    displayName: 'Grace Mutesi',
    personId: 'grace',
    hasWorkPassport: true,
    internalNote: secretNomineeNote,
    list: 'nominees',
  }).nextState;
  state = addExerciseNominee(state, 'bidder', 'bidex-kigali-019', {
    roleId: 'role-tl',
    displayName: secretAltName,
    hasWorkPassport: false,
    internalNote: 'SECRET_ALT_NOTE_7710',
    list: 'alternatives',
  }).nextState;

  const submitted = submitBidExercise(state, 'bidder', 'bidex-kigali-019', true);
  assert.equal(submitted.error, undefined);
  state = submitted.nextState;

  const subId = (submitted.data as { submissionId: string }).submissionId;
  const rawSub = getEvaluationState(state).submissions.find((s) => s.id === subId)!;
  const buyerProj = projectEvaluationAssignment(state, 'buyer', 'asg-glpa-2026-019');
  assert.equal(buyerProj.authorized, true);
  const buyerSub = buyerProj.authorized ? buyerProj.submissions.find((s) => s.id === subId)! : rawSub;

  const draft = createReportDraft(state, 'buyer', 'asg-glpa-2026-019', 'Confidentiality check');
  assert.equal(draft.error, undefined);
  state = draft.nextState;
  const reportId = (draft.data as { reportId: string }).reportId;
  const md = exportEvaluationReport(state, 'buyer', reportId, 'markdown');
  const csv = exportEvaluationReport(state, 'buyer', reportId, 'csv');

  for (const blob of [
    JSON.stringify(rawSub),
    JSON.stringify(buyerSub),
    JSON.stringify(getEvaluationState(state).reports.find((r) => r.id === reportId)),
    md.content ?? '',
    csv.content ?? '',
  ]) {
    assert.ok(!blob.includes(secretExerciseNote), 'exercise internalNotes leaked');
    assert.ok(!blob.includes(secretNomineeNote), 'nominee internalNote leaked');
    assert.ok(!blob.includes('SECRET_ALT_NOTE_7710'), 'alternative internalNote leaked');
    assert.ok(!blob.includes(secretAltName), 'alternative nominee leaked');
  }
});

test('Regression: assessments and calculations are scoped to rubric version; amended rubric ignores old scores', () => {
  let state = createInitialDemoState();
  const subId = 'sub-org-kigali-advisory-asg-glpa-feasibility-v2';
  const v1Id = 'rubric-asg-glpa-feasibility-v1';

  // Confirm v1 score resolves and computes 2.56
  assert.ok(resolveAssessment(state, subId, 'nom-kigali-tl', 'c-tl-gen', 'consensus', v1Id));
  assert.equal(getAssessmentsFor(state, subId, 'nom-kigali-tl', 'c-tl-gen', 'consensus', v1Id).length, 1);
  const v1Calc = calculateSubmission(state, subId, v1Id, 'consensus');
  assert.equal(v1Calc?.roles.find((r) => r.roleId === 'role-tl')?.weightedContribution, 2.56);

  // Create and approve rubric amendment v2
  const amended = createRubricAmendment(state, 'buyer', 'asg-glpa-feasibility', {
    reason: 'Amended experience criterion weighting.',
    authority: 'GLPA Committee',
  });
  assert.equal(amended.error, undefined);
  state = amended.nextState;

  const approved = approveRubric(state, 'buyer', 'asg-glpa-feasibility');
  assert.equal(approved.error, undefined);
  state = approved.nextState;

  const asg = findAssignment(state, 'asg-glpa-feasibility')!;
  const v2Id = asg.activeRubricVersionId!;
  assert.notEqual(v2Id, v1Id);

  // Old v1 assessments must NOT resolve or score under v2
  assert.equal(resolveAssessment(state, subId, 'nom-kigali-tl', 'c-tl-gen', 'consensus', v2Id), undefined);
  assert.equal(getAssessmentsFor(state, subId, 'nom-kigali-tl', 'c-tl-gen', 'consensus', v2Id).length, 0);
  const v2Calc = calculateSubmission(state, subId, v2Id, 'consensus');
  assert.equal(v2Calc?.incomplete, true);
  assert.equal(v2Calc?.totalScore, null);
  assert.equal(v2Calc?.roles.find((r) => r.roleId === 'role-tl')?.weightedContribution, null);
});

test('Regression: evidence matching and qualifying months use authorised snapshot; approved report stays frozen after passport edit', () => {
  let state = createInitialDemoState();
  const subId = 'sub-org-kigali-advisory-asg-glpa-feasibility-v2';

  // Close clarification, move to approval, record decision and approve report v1
  state = respondToClarification(state, 'bidder', 'clar-glpa-014-1', 'Pending renewal.').nextState;
  state = closeClarification(state, 'buyer', 'clar-glpa-014-1').nextState;
  state = transitionAssignment(state, 'buyer', 'asg-glpa-feasibility', 'approval', 'Ready.').nextState;
  state = recordFinalDecision(
    state,
    'buyer-approver',
    'asg-glpa-feasibility',
    'shortlist_recommendation',
    'Approved snapshot-based evaluation.',
    'GLPA Authority'
  ).nextState;
  const draft = createReportDraft(state, 'buyer', 'asg-glpa-feasibility', 'Snapshot freeze test');
  state = draft.nextState;
  const reportId = (draft.data as { reportId: string }).reportId;
  state = approveReport(state, 'buyer-approver', reportId, 'Approved.').nextState;

  const originalReportRows = JSON.stringify(getEvaluationState(state).reports.find((r) => r.id === reportId)!.rows);

  // Grace edits live work record to extend from 21 months -> 30 months and change title
  state = editWorkRecord(state, 'wr-grace-lakeview', {
    engagementType: 'consultancy',
    organisationName: 'Lakeview Project Studio',
    roleTitle: 'LIVE_EDITED_DIRECTOR_TITLE',
    startDate: '2024-01',
    endDate: '2026-06',
    isOngoing: false,
    location: 'Kigali',
    country: 'Rwanda',
    sector: 'Logistics & Programme Operations',
    description: 'Post-submission live edit.',
    skills: ['Field Operations', 'Cross-border Logistics'],
    visibility: 'public',
  }).nextState;

  const sub = getEvaluationState(state).submissions.find((s) => s.id === subId)!;
  const grace = sub.nominees.find((n) => n.id === 'nom-kigali-tl')!;
  const rubric = findAssignment(state, 'asg-glpa-feasibility')!.rubricVersions[0];
  const genCriterion = rubric.criteria.find((c) => c.id === 'c-tl-gen')!;

  // Snapshot qualifying months and evidence match must remain at 21 months / original title
  const snapMonths = getSnapshotQualifyingMonths(sub, grace, state.currentReferenceDate);
  assert.equal(snapMonths.months, 21);
  const suggestion = suggestEvidenceMatch(state, sub, grace, genCriterion);
  assert.equal(suggestion.qualifyingMonths, 21);
  assert.ok(!JSON.stringify(suggestion.evidenceRefs).includes('LIVE_EDITED_DIRECTOR_TITLE'));

  // Change detection flags the edit for reassessment
  assert.ok(detectEvidenceChanges(state, subId).length >= 1);

  // Approved report stays completely frozen
  const afterReportRows = JSON.stringify(getEvaluationState(state).reports.find((r) => r.id === reportId)!.rows);
  assert.equal(afterReportRows, originalReportRows);
  assert.ok(!afterReportRows.includes('LIVE_EDITED_DIRECTOR_TITLE'));
});

test('Regression: superseded submission versions do not count as separate current bids in summaries or reports', () => {
  let state = createInitialDemoState();

  // Submit initial bid v1 for GLPA-2026-019
  const s1 = submitBidExercise(state, 'bidder', 'bidex-kigali-019', true);
  assert.equal(s1.error, undefined);
  state = s1.nextState;
  const subV1Id = (s1.data as { submissionId: string }).submissionId;

  // Create & submit revised bid v2 from same bidder org on same assignment
  const ex2 = createBidExercise(state, 'bidder', { assignmentId: 'asg-glpa-2026-019', titleEn: 'Revised v2' });
  assert.equal(ex2.error, undefined);
  state = ex2.nextState;
  const ex2Id = (ex2.data as { exerciseId: string }).exerciseId;
  state = addExerciseNominee(state, 'bidder', ex2Id, {
    roleId: 'role-tl',
    displayName: 'Aline Ndayizeye',
    personId: 'aline',
    hasWorkPassport: true,
    list: 'nominees',
  }).nextState;
  const s2 = submitBidExercise(state, 'bidder', ex2Id, true);
  assert.equal(s2.error, undefined);
  state = s2.nextState;
  const subV2Id = (s2.data as { submissionId: string }).submissionId;

  const current = getCurrentSubmissions(getEvaluationState(state).submissions, 'asg-glpa-2026-019');
  assert.equal(current.length, 1);
  assert.equal(current[0].id, subV2Id);

  const buyerWs = projectProcurementWorkspace(state, 'buyer');
  assert.equal(buyerWs.authorized, true);
  const asgSummary = buyerWs.authorized ? buyerWs.assignments.find((a) => a.assignment.id === 'asg-glpa-2026-019') : undefined;
  assert.equal(asgSummary?.submissionCount, 1);

  const opSummary = getOperatorEvaluationSummary(state, 'operator');
  assert.equal(opSummary.rows?.find((r) => r.assignmentId === 'asg-glpa-2026-019')?.submissionCount, 1);

  const draft = createReportDraft(state, 'buyer', 'asg-glpa-2026-019', 'Superseded check');
  assert.equal(draft.error, undefined);
  const report = getEvaluationState(draft.nextState).reports.find(
    (r) => r.id === (draft.data as { reportId: string }).reportId
  )!;
  const uniqueReportSubs = Array.from(new Set(report.rows.map((r) => r.submissionId)));
  assert.deepEqual(uniqueReportSubs, [subV2Id]);
  assert.ok(!uniqueReportSubs.includes(subV1Id));
});

test('Regression: submitted snapshot with zero items never falls back to post-submission passport records', () => {
  let state = createInitialDemoState();

  // Create a fresh bid exercise with a nominee (Peter) who has NO work records or documents
  const exRes = createBidExercise(state, 'bidder', {
    assignmentId: 'asg-glpa-2026-019',
    titleEn: 'Zero-evidence snapshot test',
  });
  assert.equal(exRes.error, undefined);
  state = exRes.nextState;
  const exId = (exRes.data as { exerciseId: string }).exerciseId;

  const nomRes = addExerciseNominee(state, 'bidder', exId, {
    roleId: 'role-tl',
    displayName: 'Peter Ochieng',
    personId: 'peter',
    hasWorkPassport: true,
    submittedDocs: [],
    list: 'nominees',
  });
  assert.equal(nomRes.error, undefined);
  state = nomRes.nextState;

  const submitRes = submitBidExercise(state, 'bidder', exId, true);
  assert.equal(submitRes.error, undefined);
  state = submitRes.nextState;
  const subId = (submitRes.data as { submissionId: string }).submissionId;

  const initialSub = getEvaluationState(state).submissions.find((s) => s.id === subId)!;
  assert.equal(initialSub.isAuthorisedSnapshot, true);
  assert.equal(initialSub.snapshot.items.length, 0);

  // Create original report before the post-submission passport record is added
  const draftRes = createReportDraft(state, 'buyer', 'asg-glpa-2026-019', 'Zero-evidence report');
  assert.equal(draftRes.error, undefined);
  state = draftRes.nextState;
  const reportId = (draftRes.data as { reportId: string }).reportId;
  const originalReportJson = JSON.stringify(
    getEvaluationState(state).reports.find((r) => r.id === reportId)!.rows
  );

  // Add a brand-new public Work Passport record to Peter AFTER submission
  state = addWorkRecord(state, 'peter', {
    engagementType: 'employment',
    organisationName: 'Post Submission Corp',
    roleTitle: 'POST_SUBMISSION_TEAM_LEADER',
    startDate: '2020-01',
    endDate: '2025-12',
    isOngoing: false,
    location: 'Kampala',
    country: 'Uganda',
    sector: 'Logistics & Programme Operations',
    description: 'Added strictly after submission snapshot was captured.',
    skills: ['Logistics', 'Leadership'],
    visibility: 'public',
  });

  const subAfter = getEvaluationState(state).submissions.find((s) => s.id === subId)!;
  const peterNom = subAfter.nominees.find((n) => n.personId === 'peter')!;
  const rubric = findAssignment(state, 'asg-glpa-2026-019')!.rubricVersions[0];
  const genCriterion = rubric.criteria.find((c) => c.id === 'c-tl-gen')!;

  // Submitted evaluation MUST still show zero evidence / 0 months (no live fallback)
  const snapMonths = getSnapshotQualifyingMonths(subAfter, peterNom, state.currentReferenceDate);
  assert.equal(snapMonths.months, 0);
  const suggestion = suggestEvidenceMatch(state, subAfter, peterNom, genCriterion);
  assert.equal(suggestion.suggestedStatus, 'not_evidenced');
  assert.equal(suggestion.qualifyingMonths, 0);
  assert.equal(suggestion.evidenceRefs.length, 0);
  assert.ok(!JSON.stringify(suggestion).includes('POST_SUBMISSION_TEAM_LEADER'));

  // Change detection compares captured snapshot items only; none were mutated
  assert.equal(detectEvidenceChanges(state, subId).length, 0);
  const reassessRes = requestReassessment(state, 'buyer', subId, 'Check post-submission addition.');
  assert.ok(reassessRes.error);

  // Original report remains unchanged
  const reportAfterJson = JSON.stringify(
    getEvaluationState(state).reports.find((r) => r.id === reportId)!.rows
  );
  assert.equal(reportAfterJson, originalReportJson);
  assert.ok(!reportAfterJson.includes('POST_SUBMISSION_TEAM_LEADER'));
});
