import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addInstitutionalShortlistCandidate,
  addManualDocumentText,
  applyExtendedCommand,
  applyInstrumentDraftToRubric,
  applyOperatorCommand,
  approveReport,
  approveRubric,
  createInitialDemoState,
  createInstitutionalAssignment,
  createInstitutionalPartnership,
  createReportDraft,
  exportEvaluationReport,
  filterInstitutionalMatrixRows,
  filterInstitutionalShortlist,
  generateInstrumentFromDocuments,
  getAcademicWorkspaceProjection,
  getActiveRubric,
  getAssignmentRole,
  getAssignmentWorkspaceType,
  getAuthorizedWorkspaceContexts,
  getEvaluationState,
  getInstitutionAnalytics,
  getInstitutionContext,
  getInstitutionMemberships,
  getInstitutionalEvidenceReview,
  getInstitutionalMatrix,
  getInstitutionalReadiness,
  getSharedShortlistPreview,
  hasInstitutionalPermission,
  issueAcademicCredential,
  listInstitutionAssignments,
  openInstitutionalApproval,
  partnershipGrantsPrivateAccess,
  reassessInstitutionalShortlistSnapshot,
  recordFinalDecision,
  recordInstitutionalAssessment,
  recordShortlistEvidenceDecision,
  removeInstitutionalShortlistCandidate,
  requestCandidateEvidence,
  respondToClarification,
  respondToEvidenceRequest,
  closeClarification,
  reviewCredentialVerification,
  revokeInstitutionalShortlistShare,
  searchInstitutionalCandidates,
  selectInstitutionalShortlistCandidate,
  shareInstitutionalShortlistWithClient,
  transitionAssignment,
  updateInstitutionalPartnershipStatus,
  updateProposedRequirement,
} from '../index';

const TOR_PROSE = `§1 Terms of Reference — Institutional HR Communications Lead (Synthetic)

Key Expert 1: Communications Lead (weight: 5 points)
§2.1 Qualifications
- Mandatory Bachelor's degree in communications or journalism; submit certified diploma.
§2.2 Experience
- General experience: minimum 3 years of relevant communications experience (40%, max 40 points).
- Specific experience leading public health campaign briefs (60%, max 60 points).
`;

test('workspace types, institutional memberships and assignment roles remain separate and scoped', () => {
  const state = createInitialDemoState();

  const hrContexts = getAuthorizedWorkspaceContexts(state, 'hr');
  assert.equal(hrContexts.length, 2);
  assert.deepEqual(
    hrContexts.map((c) => `${c.orgName}:${c.workspaceType}`).sort(),
    ['Cedar Bridge Communications:organisation', 'Horizon Skills Institute:academic']
  );
  assert.equal(hrContexts.find((c) => c.workspaceType === 'organisation')?.roleTitleEn, 'HR Manager');
  assert.equal(
    hrContexts.find((c) => c.workspaceType === 'academic')?.roleTitleEn,
    'Partnerships & Records Lead'
  );

  assert.equal(getAuthorizedWorkspaceContexts(state, 'daniel')[0].workspaceType, 'recruitment');
  assert.equal(getAuthorizedWorkspaceContexts(state, 'buyer')[0].workspaceType, 'procurement');
  assert.equal(getAuthorizedWorkspaceContexts(state, 'bidder')[0].workspaceType, 'organisation');
  assert.equal(getAuthorizedWorkspaceContexts(state, 'operator').length, 0);
  assert.ok(
    !getInstitutionMemberships(state, 'mariam').some((m) => m.authorityStatus === 'active'),
    'suspended membership must not create an authorised workspace context'
  );

  // Membership type, permission set and assignment role are independent.
  assert.equal(hasInstitutionalPermission(state, 'hr', 'org-cedar', 'decision.record'), true);
  assert.equal(hasInstitutionalPermission(state, 'hr', 'org-cedar', 'verify.records'), false);
  assert.equal(hasInstitutionalPermission(state, 'hr', 'org-cedar', 'issue.records'), false);
  assert.equal(hasInstitutionalPermission(state, 'hr', 'org-horizon', 'academic.review'), true);
  assert.equal(hasInstitutionalPermission(state, 'hr', 'org-glpa', 'academic.review'), false);
  assert.equal(hasInstitutionalPermission(state, 'hr', 'org-cedar', 'academic.review'), false);

  const hrAsg = getEvaluationState(state).assignments.find((a) => a.id === 'asg-cedar-hr-001')!;
  const ntpAsg = getEvaluationState(state).assignments.find((a) => a.id === 'asg-northfield-client-001')!;
  const glpaAsg = getEvaluationState(state).assignments.find((a) => a.id === 'asg-glpa-feasibility')!;

  assert.equal(getAssignmentRole(state, 'hr', hrAsg), 'chair');
  assert.equal(getAssignmentRole(state, 'hr', ntpAsg), null);
  assert.equal(getAssignmentRole(state, 'daniel', hrAsg), null);
  assert.equal(getAssignmentRole(state, 'buyer', hrAsg), null);

  assert.equal(getAssignmentWorkspaceType(state, hrAsg), 'organisation');
  assert.equal(getAssignmentWorkspaceType(state, ntpAsg), 'recruitment');
  assert.equal(getAssignmentWorkspaceType(state, glpaAsg), 'procurement');

  const ctx = getInstitutionContext(state, 'hr', 'org-cedar', 'organisation');
  assert.ok(ctx);
  assert.equal(ctx!.roleTitleEn, 'HR Manager');
  assert.ok(ctx!.permissions.includes('shortlist.manage'));
  assert.ok(!ctx!.permissions.includes('verify.records'));

  // Operator identity never gains institutional permissions or contexts.
  assert.equal(hasInstitutionalPermission(state, 'operator', 'org-cedar', 'decision.record'), false);
  assert.equal(listInstitutionAssignments(state, 'operator', 'org-cedar', 'organisation').length, 0);
});

test('Journey A — Organisation HR uses the shared five-step workflow to evaluate and approve a report', () => {
  let state = createInitialDemoState();
  const assignmentId = 'asg-cedar-hr-001';
  const assignment = getEvaluationState(state).assignments.find((a) => a.id === assignmentId)!;
  const rubric = getActiveRubric(assignment)!;
  assert.equal(rubric.status, 'approved');

  // Public discovery is separated from private scores.
  const search = searchInstitutionalCandidates(state, 'hr', assignmentId, {});
  assert.equal(search.authorized, true);
  if (!search.authorized) return;
  assert.ok(search.candidates.length >= 3);
  assert.ok(search.candidates.every((c) => c.score === null && c.scoreAvailable === false));
  const aline = search.candidates.find((c) => c.personId === 'aline')!;
  assert.equal(aline.mandatoryMet, 1);
  assert.equal(aline.mandatoryTotal, 1);

  const grace = search.candidates.find((c) => c.personId === 'grace')!;
  assert.equal(grace.mandatoryMet, 0, 'pending registration is not treated as a satisfied mandatory requirement');

  // Add and select a candidate, then remove a second one: shortlist is private to Cedar Bridge.
  const added = addInstitutionalShortlistCandidate(state, 'hr', assignmentId, rubric.roles[0].id, 'kevin');
  assert.equal(added.error, undefined);
  state = added.nextState;
  const kevinEntry = state.evaluation!.assignments.find((a) => a.id === assignmentId)!.shortlist!.find((e) => e.personId === 'kevin')!;
  assert.equal(kevinEntry.status, 'shortlisted');
  assert.ok(kevinEntry.snapshot.capturedAt);
  const removed = removeInstitutionalShortlistCandidate(state, 'hr', assignmentId, kevinEntry.id);
  assert.equal(removed.error, undefined);
  state = removed.nextState;
  assert.equal(
    state.evaluation!.assignments.find((a) => a.id === assignmentId)!.shortlist!.filter((e) => e.personId === 'kevin' && e.status !== 'withdrawn').length,
    0
  );

  const entries = listInstitutionAssignments(state, 'hr', 'org-cedar', 'organisation')[0].shortlist ?? [];
  const alineEntry = entries.find((e) => e.personId === 'aline')!;
  const selected = selectInstitutionalShortlistCandidate(state, 'hr', assignmentId, alineEntry.id);
  assert.equal(selected.error, undefined);
  state = selected.nextState;

  // Evidence review exposes requirement, source citation and snapshot basis.
  const review = getInstitutionalEvidenceReview(state, 'hr', assignmentId, { personId: 'aline' });
  assert.equal(review.authorized, true);
  if (!review.authorized) return;
  assert.equal(review.workspaceType, 'organisation');
  assert.ok(review.snapshotCapturedAt);
  assert.ok(review.criteria.length >= 4);
  assert.ok(review.criteria.every((c) => c.sourceCitation !== undefined));

  // Include/exclude with a recorded reason is preserved on the snapshot entry.
  const refWithEvidence = review.criteria.find((c) => c.evidenceRefs.length > 0)?.evidenceRefs[0];
  assert.ok(refWithEvidence);
  const badDecision = recordShortlistEvidenceDecision(state, 'hr', assignmentId, alineEntry.id, {
    refId: refWithEvidence!.refId,
    decision: 'included',
    reason: '   ',
  });
  assert.equal(badDecision.error, 'evidence_decision_reason_required');
  const decision = recordShortlistEvidenceDecision(state, 'hr', assignmentId, alineEntry.id, {
    criterionId: review.criteria[0].criterion.id,
    refId: refWithEvidence!.refId,
    decision: 'included',
    reason: 'Public degree copy matches the mandatory qualification.',
  });
  assert.equal(decision.error, undefined);
  state = decision.nextState;

  // Reassessment preserves prior snapshots and history.
  const beforeReassess = state.evaluation!.assignments.find((a) => a.id === assignmentId)!.shortlist!.find((e) => e.id === alineEntry.id)!;
  const priorCapturedAt = beforeReassess.snapshot.capturedAt;
  const reassessed = reassessInstitutionalShortlistSnapshot(state, 'hr', assignmentId, alineEntry.id, 'Re-check public evidence');
  assert.equal(reassessed.error, undefined);
  state = reassessed.nextState;
  const afterReassess = state.evaluation!.assignments.find((a) => a.id === assignmentId)!.shortlist!.find((e) => e.id === alineEntry.id)!;
  assert.equal(afterReassess.snapshotHistory.length, beforeReassess.snapshotHistory.length + 1);
  assert.ok(afterReassess.snapshotHistory.some((s) => s.capturedAt === priorCapturedAt));
  assert.ok(afterReassess.evidenceDecisions.length >= 1);

  // Incomplete matrix before assessments: no invented scores.
  const incompleteMatrix = getInstitutionalMatrix(state, 'hr', assignmentId);
  assert.equal(incompleteMatrix.authorized, true);
  if (!incompleteMatrix.authorized) return;
  assert.equal(incompleteMatrix.rows[0].score, null);
  assert.equal(incompleteMatrix.rows[0].incomplete, true);
  assert.ok(incompleteMatrix.rows[0].outstandingActions.includes('incomplete_assessment'));

  // Record human assessments for each criterion.
  for (const criterion of rubric.criteria) {
    const result = recordInstitutionalAssessment(state, 'hr', {
      assignmentId,
      subjectId: 'aline',
      criterionId: criterion.id,
      status: 'met',
      score: criterion.mandatory ? undefined : Math.round(criterion.maxPoints * 0.8),
      rationale: 'Assessed against public evidence and structured interview notes.',
    });
    assert.equal(result.error, undefined);
    state = result.nextState;
  }

  const matrix = getInstitutionalMatrix(state, 'hr', assignmentId);
  assert.equal(matrix.authorized, true);
  if (!matrix.authorized) return;
  const row = matrix.rows.find((r) => r.subjectName === 'Aline Ndayizeye')!;
  assert.equal(row.score, 80);
  assert.equal(row.weightedContribution, 4);
  assert.equal(row.incomplete, false);
  assert.equal(row.fullyCompliant, true);
  assert.equal(matrix.summary.weightedPointsAchieved, 4);
  assert.equal(matrix.summary.totalPossibleWeight, 5);
  assert.equal(matrix.summary.fullyCompliantCount, 1);
  assert.equal(filterInstitutionalMatrixRows(matrix.rows, 'fully_compliant').length, 1);
  assert.equal(filterInstitutionalMatrixRows(matrix.rows, 'vacant').length, 0);

  // Score filter applies only to this private shortlist, never public discovery.
  const highFilter = filterInstitutionalShortlist(state, 'hr', assignmentId, { minScore: 70 });
  assert.equal(highFilter.authorized, true);
  if (highFilter.authorized) {
    assert.equal(highFilter.scoreFilterApplied, true);
    assert.equal(highFilter.candidates.length, 1);
    assert.equal(highFilter.candidates[0].personId, 'aline');
  }
  const unmetFilter = filterInstitutionalShortlist(state, 'hr', assignmentId, { minScore: 95 });
  assert.equal(unmetFilter.authorized, true);
  if (unmetFilter.authorized) assert.equal(unmetFilter.candidates.length, 0);

  // A shortlisted candidate who goes private contributes no records, months or skills to the summary.
  const hidden = { ...state, passports: state.passports.map((p) => (p.ownerId === 'aline' ? { ...p, visibility: 'private' as const } : p)) };
  const hiddenList = filterInstitutionalShortlist(hidden, 'hr', assignmentId);
  assert.ok(hiddenList.authorized);
  if (hiddenList.authorized) {
    const c = hiddenList.candidates.find((x) => x.personId === 'aline')!;
    assert.deepEqual(c.headlineSkills, []);
    assert.equal(c.relevantMonths, 0);
    assert.equal(c.isCurrentlyDiscoverable, false);
  }

  // Readiness for own HR assignment is private to Cedar Bridge, and respects permissions.
  const readiness = getInstitutionalReadiness(state, 'hr', assignmentId);
  assert.equal(readiness.authorized, true);
  if (readiness.authorized) assert.ok(readiness.disclaimerEn.toLowerCase().includes('estimat'));

  // Approval, human decision, versioned report and authorised export.
  const opened = openInstitutionalApproval(state, 'hr', assignmentId);
  assert.equal(opened.error, undefined);
  state = opened.nextState;
  const finalDecision = recordFinalDecision(
    state,
    'hr',
    assignmentId,
    'shortlist_recommendation',
    'Aline meets mandatory qualification and strongest assessed evidence.',
    'Cedar HR Manager'
  );
  assert.equal(finalDecision.error, undefined);
  state = finalDecision.nextState;
  const draft = createReportDraft(state, 'hr', assignmentId, 'HR evaluation report v1');
  assert.equal(draft.error, undefined);
  state = draft.nextState;
  const reportId = (draft.data as { reportId: string }).reportId;
  const approved = approveReport(state, 'hr', reportId, 'Approved by HR Manager');
  assert.equal(approved.error, undefined);
  state = approved.nextState;
  const report = getEvaluationState(state).reports.find((r) => r.id === reportId)!;
  assert.equal(report.status, 'approved');
  assert.equal(report.versionNumber, 1);
  const exported = exportEvaluationReport(state, 'hr', reportId, 'csv');
  assert.equal(exported.ok, true);
  assert.match(exported.content ?? '', /Aline Ndayizeye/);
  assert.match(exported.content ?? '', /CBC-HR-2026-03/);

  // Institution-scoped analytics includes progress, reports, decisions and audit with labelled denominators.
  const analytics = getInstitutionAnalytics(state, 'hr', 'org-cedar', 'organisation');
  assert.equal(analytics.authorized, true);
  if (!analytics.authorized) return;
  assert.equal(analytics.workspaceType, 'organisation');
  assert.ok(analytics.assignmentsCount >= 1);
  assert.ok(analytics.reports.some((r) => r.status === 'approved'));
  assert.ok(analytics.decisions.length >= 1);
  assert.ok(analytics.audit.length >= 1);
  assert.ok(analytics.denominatorsNoteEn.length > 0);
  assert.equal(getInstitutionAnalytics(state, 'hr', 'org-cedar', 'recruitment').authorized, false);
});

test('TOR upload and rubric approval reuse the shared document-intake path for HR', () => {
  let state = createInitialDemoState();
  const created = createInstitutionalAssignment(state, 'hr', {
    orgId: 'org-cedar',
    workspaceType: 'organisation',
    reference: 'CBC-HR-TOR-01',
    titleEn: 'Communications Lead (synthetic)',
    torTitle: 'TOR — Communications Lead',
  });
  assert.equal(created.error, undefined);
  state = created.nextState;
  const assignmentId = (created.data as { assignmentId: string }).assignmentId;

  const doc = addManualDocumentText(state, 'hr', assignmentId, {
    name: 'TOR.txt',
    category: 'tor',
    text: TOR_PROSE,
  });
  assert.equal(doc.error, undefined);
  state = doc.nextState;
  const docId = (doc.data as { documentId: string }).documentId;

  const generated = generateInstrumentFromDocuments(state, 'hr', assignmentId, [docId]);
  assert.equal(generated.error, undefined);
  state = generated.nextState;
  const draftAssignment = getEvaluationState(state).assignments.find((a) => a.id === assignmentId)!;
  const items = draftAssignment.instrumentDraft?.items ?? [];
  assert.ok(items.length >= 2);
  assert.ok(items.every((i) => i.reviewStatus === 'pending'));

  // Unreviewed extraction cannot be applied or approved.
  assert.equal(applyInstrumentDraftToRubric(state, 'hr', assignmentId).error, 'instrument_validation_failed');
  assert.equal(approveRubric(state, 'hr', assignmentId).error, 'rubric_roles_required');

  for (const item of items) {
    state = updateProposedRequirement(state, 'hr', assignmentId, item.id, { reviewStatus: 'accepted' }).nextState;
  }
  const applied = applyInstrumentDraftToRubric(state, 'hr', assignmentId);
  assert.equal(applied.error, undefined);
  state = applied.nextState;
  const draftRubric = getActiveRubric(getEvaluationState(state).assignments.find((a) => a.id === assignmentId)!)!;
  assert.equal(draftRubric.status, 'draft');
  assert.ok(draftRubric.criteria.length >= 2);
  assert.ok(draftRubric.criteria.some((c) => c.mandatory));

  const approved = approveRubric(state, 'hr', assignmentId);
  assert.equal(approved.error, undefined);
  state = approved.nextState;
  const approvedRubric = getActiveRubric(getEvaluationState(state).assignments.find((a) => a.id === assignmentId)!)!;
  assert.equal(approvedRubric.status, 'approved');
  assert.ok(approvedRubric.approvedBy);
});

test('Journey B — Recruitment Agency records evidence gaps, shares a client-safe shortlist and keeps readiness private', () => {
  let state = createInitialDemoState();
  const assignmentId = 'asg-northfield-client-001';
  const assignment = getEvaluationState(state).assignments.find((a) => a.id === assignmentId)!;

  // Matrix shows incomplete evidence honestly for Grace and lists the open gaps.
  const initialMatrix = getInstitutionalMatrix(state, 'daniel', assignmentId);
  assert.equal(initialMatrix.authorized, true);
  if (!initialMatrix.authorized) return;
  const graceRow = initialMatrix.rows.find((r) => r.subjectName === 'Grace Mutesi')!;
  assert.equal(graceRow.score, null);
  assert.equal(graceRow.incomplete, true);
  assert.ok(graceRow.mandatoryGapCount >= 1);
  assert.ok(graceRow.pendingVerificationCount >= 1);
  assert.equal(graceRow.mandatoryStatus, 'missing_evidence');
  assert.equal(initialMatrix.summary.completeScoreRowCount, 0);
  assert.equal(filterInstitutionalMatrixRows(initialMatrix.rows, 'has_gaps').length, 1);
  assert.equal(filterInstitutionalMatrixRows(initialMatrix.rows, 'pending_verification').length, 1);

  // Evidence review for Grace exposes missing evidence, gaps, citations and pending checks.
  const graceReview = getInstitutionalEvidenceReview(state, 'daniel', assignmentId, { personId: 'grace' });
  assert.equal(graceReview.authorized, true);
  if (!graceReview.authorized) return;
  assert.equal(graceReview.workspaceType, 'recruitment');
  assert.equal(graceReview.canIncludeExcludeEvidence, true);
  assert.ok(graceReview.criteria.some((c) => c.suggestedStatus === 'pending_verification'));
  assert.ok(graceReview.criteria.some((c) => c.gapsEn.length > 0));
  const graceEntryId = graceReview.shortlistEntryId!;

  // Record include/exclude decision with reason and request missing evidence from the candidate.
  const ref = graceReview.criteria.flatMap((c) => c.evidenceRefs)[0];
  assert.ok(ref);
  const includeDecision = recordShortlistEvidenceDecision(state, 'daniel', assignmentId, graceEntryId, {
    refId: ref!.refId,
    decision: 'excluded',
    reason: 'Credential is a self-declared copy pending registry verification for this criterion.',
  });
  assert.equal(includeDecision.error, undefined);
  state = includeDecision.nextState;
  const storedEntry = getEvaluationState(state).assignments.find((a) => a.id === assignmentId)!.shortlist!.find((e) => e.id === graceEntryId)!;
  assert.equal(storedEntry.evidenceDecisions.length, 1);
  assert.equal(storedEntry.evidenceDecisions[0].decision, 'excluded');
  assert.match(storedEntry.evidenceDecisions[0].reason, /pending registry verification/);

  const beforeRequests = (state.evaluation?.evidenceRequests ?? []).length;
  const evidenceReq = requestCandidateEvidence(state, 'daniel', {
    assignmentId,
    targetPersonId: 'grace',
    criterionLabel: 'Professional registration',
    question: 'Please share the current registration certificate for verification.',
    requestedByOrg: 'org-northfield',
  });
  assert.equal(evidenceReq.error, undefined);
  state = evidenceReq.nextState;
  const requestId = (evidenceReq.data as { requestId?: string })?.requestId ??
    state.evaluation!.evidenceRequests[state.evaluation!.evidenceRequests.length - 1].id;
  assert.equal(state.evaluation!.evidenceRequests.length, beforeRequests + 1);
  const answered = respondToEvidenceRequest(state, 'grace', requestId, 'responded', 'Synthetic registration copy attached in Work Passport.');
  assert.equal(answered.error, undefined);
  state = answered.nextState;

  // Complete human scoring for Grace; mandatory qualification gap remains open and honest.
  const rubric = getActiveRubric(assignment)!;
  for (const criterion of rubric.criteria) {
    const result = recordInstitutionalAssessment(state, 'daniel', {
      assignmentId,
      subjectId: 'grace',
      criterionId: criterion.id,
      status: criterion.mandatory ? 'not_met' : 'met',
      score: criterion.mandatory
        ? undefined
        : Math.round(criterion.maxPoints * (criterion.id === 'c-role-gen' ? 0.8 : 0.9)),
      rationale: criterion.mandatory
        ? 'No authorised qualification copy in the submitted snapshot; gap recorded.'
        : 'Assessed against public Work Passport records and panel interview notes.',
    });
    assert.equal(result.error, undefined);
    state = result.nextState;
  }

  const scoredMatrix = getInstitutionalMatrix(state, 'daniel', assignmentId);
  assert.equal(scoredMatrix.authorized, true);
  if (!scoredMatrix.authorized) return;
  const scoredGrace = scoredMatrix.rows.find((r) => r.subjectName === 'Grace Mutesi')!;
  assert.equal(scoredGrace.incomplete, false);
  assert.equal(scoredGrace.score, 86);
  assert.equal(scoredGrace.weightedContribution, 3.44);
  assert.equal(scoredGrace.mandatoryStatus, 'mandatory_not_met');
  assert.equal(scoredGrace.fullyCompliant, false);
  assert.ok(scoredGrace.hasGaps);
  assert.equal(filterInstitutionalMatrixRows(scoredMatrix.rows, 'fully_compliant').length, 0);
  assert.equal(filterInstitutionalShortlist(state, 'daniel', assignmentId, { minScore: 70 }).authorized, true);
  const filtered = filterInstitutionalShortlist(state, 'daniel', assignmentId, { minScore: 70 });
  if (filtered.authorized) {
    assert.equal(filtered.scoreFilterApplied, true);
    assert.ok(filtered.candidates.some((c) => c.personId === 'grace'));
    assert.ok(!filtered.candidates.some((c) => c.personId === 'kevin'), 'unassessed alternative is excluded by private score filter');
  }

  // Readiness estimates are private to the preparing agency and show alternative nominee potential.
  const readiness = getInstitutionalReadiness(state, 'daniel', assignmentId);
  assert.equal(readiness.authorized, true);
  if (readiness.authorized) {
    assert.equal(readiness.workspaceType, 'recruitment');
    assert.ok(readiness.disclaimerEn.toLowerCase().includes('private'));
    assert.ok(readiness.disclaimerEn.toLowerCase().includes('estimat'));
    assert.ok(readiness.roles[0].alternatives.length >= 1);
  }
  assert.equal(getInstitutionalReadiness(state, 'hr', assignmentId).authorized, false);
  assert.equal(getInstitutionalReadiness(state, 'buyer', assignmentId).authorized, false);

  // Partnerships never grant private access; an unrelated institution cannot read matrices.
  assert.equal(partnershipGrantsPrivateAccess(), false);
  assert.equal(getInstitutionalMatrix(state, 'hr', assignmentId).authorized, false);
  assert.equal(getInstitutionalMatrix(state, 'daniel', 'asg-cedar-hr-001').authorized, false);

  // Client sharing: preview exists for the client only after an explicit share and exposes no scores/notes/estimates.
  assert.equal(getSharedShortlistPreview(state, 'hr', assignmentId).authorized, false);
  const shared = shareInstitutionalShortlistWithClient(state, 'daniel', assignmentId, {
    note: 'Grace is shortlisted with an open qualification gap; Kevin is an alternative.',
  });
  assert.equal(shared.error, undefined);
  state = shared.nextState;
  const shareId = (shared.data as { shareId: string }).shareId;
  const preview = getSharedShortlistPreview(state, 'hr', assignmentId);
  assert.equal(preview.authorized, true);
  if (!preview.authorized) return;
  assert.equal(preview.preview.includesPrivateNotes, false);
  assert.equal(preview.preview.includesPrivateEstimates, false);
  assert.equal(preview.preview.revoked, false);
  const previewJson = JSON.stringify(preview.preview);
  assert.ok(!/"score"\s*:/.test(previewJson), 'shared preview must not expose numeric scores');
  assert.ok(!/weightedContribution/.test(previewJson), 'shared preview must not expose weighted estimates');
  assert.ok(preview.preview.rows.every((r) => !('score' in r) && !('weightedContribution' in r)));
  assert.ok(preview.preview.rows.every((r) => r.candidateName !== undefined));
  // The buyer on a procurement assignment and the bidder on another stay outside this client share.
  assert.equal(getSharedShortlistPreview(state, 'buyer', assignmentId).authorized, false);
  assert.equal(getSharedShortlistPreview(state, 'daniel', assignmentId).authorized, true);
  // The preparing agency can revoke; the client cannot silently rewrite the share.
  const revokeDenied = revokeInstitutionalShortlistShare(state, 'hr', assignmentId, shareId);
  assert.ok(revokeDenied.error, 'client side must not revoke the agency share');
  const revoked = revokeInstitutionalShortlistShare(state, 'daniel', assignmentId, shareId);
  assert.equal(revoked.error, undefined);
  state = revoked.nextState;
  assert.equal(getSharedShortlistPreview(state, 'hr', assignmentId).authorized, false);
});

test('Journey C — Procurement Agency evaluates submitted nominees, keeps discovery out, and produces a versioned report', () => {
  let state = createInitialDemoState();
  const assignmentId = 'asg-glpa-feasibility';

  // Procurement evaluators cannot replace submitted nominees through public discovery.
  const search = searchInstitutionalCandidates(state, 'buyer', assignmentId, {});
  assert.equal(search.authorized, false);
  if (!search.authorized) assert.equal(search.reason, 'public_discovery_not_permitted_for_procurement');
  const add = addInstitutionalShortlistCandidate(state, 'buyer', assignmentId, 'role-tl', 'kevin');
  assert.equal(add.error, 'public_discovery_not_permitted_for_procurement');

  const matrix = getInstitutionalMatrix(state, 'buyer', assignmentId);
  assert.equal(matrix.authorized, true);
  if (!matrix.authorized) return;
  assert.equal(matrix.workspaceType, 'procurement');
  assert.equal(matrix.summary.totalPossibleWeight, 12, 'rubric weight is per submission, never summed across competing bids');
  assert.equal(matrix.summary.weightedPointsAchieved, 0, 'procurement weighted points are reported per submission');
  assert.equal(matrix.summary.vacantPositions, 1);
  assert.equal(matrix.summary.vacantWeight, 2);
  assert.equal(matrix.summary.openMandatoryGaps, 7);
  assert.equal(matrix.summary.pendingVerifications, 2);
  assert.equal(matrix.summary.fullyCompliantCount, 2);
  assert.ok(matrix.submissionSummaries && matrix.submissionSummaries.length === 2);
  const kigali = matrix.submissionSummaries.find((s) => s.bidderOrgId === 'org-kigali-advisory')!;
  const nyanza = matrix.submissionSummaries.find((s) => s.bidderOrgId === 'org-nyanza')!;
  assert.equal(kigali.weightedPointsAchieved, 7.36);
  assert.equal(kigali.totalPossibleWeight, 12);
  assert.equal(kigali.completeRoleCount, 3);
  assert.equal(nyanza.weightedPointsAchieved, 0);
  assert.equal(nyanza.totalPossibleWeight, 12);
  assert.equal(nyanza.vacantPositions, 1);
  const graceRow = matrix.rows.find((r) => r.subjectName === 'Grace Mutesi')!;
  assert.equal(graceRow.score, 64);
  assert.equal(graceRow.weightedContribution, 2.56);
  assert.equal(graceRow.fullyCompliant, false);
  const vacantRow = matrix.rows.find((r) => r.vacant)!;
  assert.equal(vacantRow.score, null);
  assert.ok(vacantRow.outstandingActions.includes('vacant_role'));
  const nadiaRow = matrix.rows.find((r) => r.subjectName === 'Nadia Keza')!;
  assert.equal(nadiaRow.score, null);
  assert.equal(nadiaRow.incomplete, true);
  assert.ok(nadiaRow.outstandingActions.includes('incomplete_assessment'));
  assert.equal(filterInstitutionalMatrixRows(matrix.rows, 'vacant').length, 1);
  assert.ok(filterInstitutionalMatrixRows(matrix.rows, 'pending_verification').length >= 1);
  assert.ok(!/financial|priceAmount|bidAmount|envelope/i.test(JSON.stringify(matrix)), 'sealed financial information is never exposed in the matrix');

  const review = getInstitutionalEvidenceReview(state, 'buyer-evaluator', assignmentId, {
    submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2',
    subjectId: 'nom-kigali-tl',
  });
  assert.equal(review.authorized, true);
  if (!review.authorized) return;
  assert.equal(review.workspaceType, 'procurement');
  assert.ok(review.snapshotCapturedAt);
  assert.equal(review.canIncludeExcludeEvidence, false, 'submitted procurement snapshot is immutable');
  assert.equal(review.canRecordAssessment, true);
  assert.ok(review.criteria.length >= 3);

  const immutable = recordShortlistEvidenceDecision(state, 'buyer', assignmentId, 'any', {
    refId: 'any',
    decision: 'excluded',
    reason: 'Attempt to alter submitted snapshot',
  });
  assert.equal(immutable.error, 'submitted_snapshot_immutable');

  const beforeAssessments = getEvaluationState(state).assessments.length;
  const firstCriterion = review.criteria[0].criterion;
  const assessed = recordInstitutionalAssessment(state, 'buyer-evaluator', {
    assignmentId,
    submissionId: 'sub-org-kigali-advisory-asg-glpa-feasibility-v2',
    subjectId: 'nom-kigali-tl',
    criterionId: firstCriterion.id,
    status: 'met',
    rationale: 'Confirmed against the authorised submitted snapshot and recorded clarification.',
  });
  assert.equal(assessed.error, undefined);
  state = assessed.nextState;
  assert.equal(getEvaluationState(state).assessments.length, beforeAssessments + 1);

  // The existing v1 report draft is preserved; a new versioned draft is created and approved by the panel approver.
  const existingReports = getEvaluationState(state).reports.filter((r) => r.assignmentId === assignmentId);
  assert.ok(existingReports.some((r) => r.versionNumber === 1));
  const drafted = createReportDraft(state, 'buyer', assignmentId, 'Post-clarification procurement evaluation report');
  assert.equal(drafted.error, undefined);
  state = drafted.nextState;
  const reportId = (drafted.data as { reportId: string }).reportId;
  const v2 = getEvaluationState(state).reports.find((r) => r.id === reportId)!;
  assert.equal(v2.versionNumber, 2);
  assert.ok(getEvaluationState(state).reports.some((r) => r.assignmentId === assignmentId && r.versionNumber === 1), 'prior version preserved');
  // Transition to approval is gated while a clarification remains open.
  const blockedOpen = transitionAssignment(state, 'buyer', assignmentId, 'approval', 'Attempt before closing clarification');
  assert.equal(blockedOpen.error, 'open_clarification');

  const clarified = respondToClarification(
    state,
    'bidder',
    'clar-glpa-014-1',
    'Synthetic issuing body confirmation reference recorded; original submission preserved.'
  );
  assert.equal(clarified.error, undefined);
  state = clarified.nextState;
  const closed = closeClarification(state, 'buyer', 'clar-glpa-014-1');
  assert.equal(closed.error, undefined);
  state = closed.nextState;

  const opened = transitionAssignment(state, 'buyer', assignmentId, 'approval', 'Ready for final approval');
  assert.equal(opened.error, undefined);
  state = opened.nextState;
  const finalDecision = recordFinalDecision(
    state,
    'buyer-approver',
    assignmentId,
    'shortlist_recommendation',
    'Clarification closed and panel assessments verified against submitted snapshot.',
    'GLPA Evaluation Committee'
  );
  assert.equal(finalDecision.error, undefined);
  state = finalDecision.nextState;
  const approved = approveReport(state, 'buyer-approver', reportId, 'Approved by GLPA approver');
  assert.equal(approved.error, undefined);
  state = approved.nextState;
  const exported = exportEvaluationReport(state, 'buyer', reportId, 'csv');
  assert.equal(exported.ok, true);
  assert.match(exported.content ?? '', /GLPA-FEAS-2026-01|GLPA/);
  const analytics = getInstitutionAnalytics(state, 'buyer', 'org-glpa', 'procurement');
  assert.equal(analytics.authorized, true);
  if (analytics.authorized) {
    assert.ok(analytics.reports.some((r) => r.versionNumber === 2 && r.approved));
    assert.ok(analytics.reports.some((r) => r.versionNumber === 1 && r.draft && !r.approved));
  }
});

test('Academic Institution workspace verifies credentials, issues records and manages limited partnerships', () => {
  let state = createInitialDemoState();

  const projection = getAcademicWorkspaceProjection(state, 'hr', 'org-horizon');
  assert.equal(projection.authorized, true);
  if (!projection.authorized) return;
  assert.ok(projection.permissions.includes('academic.review'));
  assert.ok(projection.permissions.includes('academic.issue'));
  assert.ok(!projection.permissions.includes('shortlist.manage'));
  assert.equal(projection.requests.length, 3);
  assert.ok(projection.requests.some((r) => r.request.id === 'cvreq-grace-registration' && r.request.status === 'pending'));
  assert.ok(projection.partnerships.length >= 1);
  assert.ok(projection.partnerships.every((p) => p.partnership.dataAccess === 'public_discovery_only'));
  assert.ok(projection.audit.length >= 1);

  // Suspended membership and HR's Cedar HR context cannot access academic records.
  assert.equal(getAcademicWorkspaceProjection(state, 'mariam', 'org-horizon').authorized, false);
  assert.equal(getAcademicWorkspaceProjection(state, 'hr', 'org-cedar').authorized, false);
  assert.equal(getAcademicWorkspaceProjection(state, 'buyer', 'org-horizon').authorized, false);
  assert.equal(hasInstitutionalPermission(state, 'hr', 'org-cedar', 'academic.review'), false);

  const reviewed = reviewCredentialVerification(
    state,
    'hr',
    'cvreq-aline-certificate',
    'verified',
    'Registry confirmed the certificate.'
  );
  assert.equal(reviewed.error, undefined);
  state = reviewed.nextState;
  const verifiedCredential = state.credentials.find((c) => c.id === 'cred-aline-horizon')!;
  assert.equal(verifiedCredential.authenticity, 'issuer_signed');
  assert.equal(verifiedCredential.visibility, 'private', 'verification does not change the individual sharing control');
  const afterProjection = getAcademicWorkspaceProjection(state, 'hr', 'org-horizon');
  assert.equal(afterProjection.authorized, true);
  if (afterProjection.authorized) {
    assert.equal(afterProjection.requests.find((r) => r.request.id === 'cvreq-aline-certificate')?.request.status, 'verified');
  }

  // Reject requires a note and leaves the request pending on missing note.
  const badReject = reviewCredentialVerification(state, 'hr', 'cvreq-kevin-degree', 'verified');
  assert.equal(badReject.error, 'not_awarding_institution');
  const noNote = reviewCredentialVerification(createInitialDemoState(), 'hr', 'cvreq-aline-certificate', 'rejected', ' ');
  assert.equal(noNote.error, 'review_note_required');

  const issued = issueAcademicCredential(state, 'hr', {
    orgId: 'org-horizon',
    recipientPersonId: 'kevin',
    title: 'Advanced Field Operations Certificate (Synthetic)',
    issuedDate: state.currentReferenceDate,
    note: 'Synthetic record issued for testing.',
  });
  assert.equal(issued.error, undefined);
  state = issued.nextState;
  const newCredential = state.credentials[state.credentials.length - 1];
  assert.equal(newCredential.ownerId, 'kevin');
  assert.equal(newCredential.issuerOrgId, 'org-horizon');
  assert.equal(newCredential.authenticity, 'issuer_signed');
  assert.equal(newCredential.visibility, 'private', 'issued record defaults to individual-controlled visibility');
  const issuedViaCedar = issueAcademicCredential(state, 'hr', {
    orgId: 'org-cedar',
    recipientPersonId: 'kevin',
    title: 'Unauthorised certificate',
    issuedDate: state.currentReferenceDate,
  });
  assert.equal(issuedViaCedar.error, 'academic_permission_required');

  // Partnerships are scoped and never unlock private records.
  const created = createInstitutionalPartnership(state, 'hr', {
    leadOrgId: 'org-horizon',
    partnerOrgId: 'org-cedar',
    scopeEn: 'Qualification verification referrals for HR shortlists.',
    scopeFr: 'Orientations de vérification des qualifications pour les présélections RH.',
  });
  assert.equal(created.error, undefined);
  state = created.nextState;
  const partnershipId = (created.data as { partnershipId: string }).partnershipId;
  const instPartnership = getAcademicWorkspaceProjection(state, 'hr', 'org-horizon');
  assert.equal(instPartnership.authorized, true);
  if (instPartnership.authorized) {
    const p = instPartnership.partnerships.find((item) => item.partnership.id === partnershipId)!.partnership;
    assert.equal(p.dataAccess, 'public_discovery_only');
    assert.match(p.note, /no access to private records/i);
  }
  const paused = updateInstitutionalPartnershipStatus(state, 'hr', partnershipId, 'suspended');
  assert.equal(paused.error, undefined);
  assert.equal(partnershipGrantsPrivateAccess(), false);
});

test('Institution analytics, readiness and assignment lists are scoped by institution and workspace type', () => {
  const state = createInitialDemoState();
  assert.equal(getInstitutionAnalytics(state, 'hr', 'org-horizon', 'academic').authorized, true);
  assert.equal(getInstitutionAnalytics(state, 'hr', 'org-horizon', 'organisation').authorized, false);
  assert.equal(getInstitutionAnalytics(state, 'daniel', 'org-cedar', 'organisation').authorized, false);
  assert.equal(getInstitutionAnalytics(state, 'buyer', 'org-glpa', 'procurement').authorized, true);
  assert.equal(getInstitutionAnalytics(state, 'mariam', 'org-horizon', 'academic').authorized, false);
  assert.equal(listInstitutionAssignments(state, 'hr', 'org-horizon', 'organisation').length, 0);
  assert.equal(listInstitutionAssignments(state, 'hr', 'org-cedar', 'recruitment').length, 0);
});

test('Direct command and read access is denied after account, membership and recruitment suspension', () => {
  const base = createInitialDemoState();

  // 1. Account suspension blocks all institutional reads and commands for hr (both Cedar and Horizon).
  const accSuspended = applyOperatorCommand(base, 'operator', {
    kind: 'account',
    personId: 'hr',
    suspended: true,
    reason: 'Temporary synthetic compliance hold',
  });
  assert.equal(accSuspended.error, undefined);
  const sAcc = accSuspended.nextState;
  assert.equal(hasInstitutionalPermission(sAcc, 'hr', 'org-cedar', 'shortlist.manage'), false);
  assert.equal(hasInstitutionalPermission(sAcc, 'hr', 'org-horizon', 'academic.review'), false);
  assert.equal(listInstitutionAssignments(sAcc, 'hr', 'org-cedar', 'organisation').length, 0);
  assert.equal(getInstitutionalMatrix(sAcc, 'hr', 'asg-cedar-hr-001').authorized, false);
  assert.equal(getInstitutionalEvidenceReview(sAcc, 'hr', 'asg-cedar-hr-001', { personId: 'aline' }).authorized, false);
  assert.equal(getInstitutionAnalytics(sAcc, 'hr', 'org-cedar', 'organisation').authorized, false);
  assert.equal(getAcademicWorkspaceProjection(sAcc, 'hr', 'org-horizon').authorized, false);
  assert.equal(
    addInstitutionalShortlistCandidate(sAcc, 'hr', 'asg-cedar-hr-001', 'role-hr-comms', 'kevin').error,
    'institutional_permission_required'
  );
  assert.equal(
    issueAcademicCredential(sAcc, 'hr', {
      orgId: 'org-horizon',
      recipientPersonId: 'kevin',
      title: 'Blocked certificate',
      issuedDate: base.currentReferenceDate,
    }).error,
    'academic_permission_required'
  );
  assert.equal(
    createInstitutionalAssignment(sAcc, 'hr', {
      orgId: 'org-cedar',
      workspaceType: 'organisation',
      reference: 'CBC-BLOCKED-1',
      titleEn: 'Blocked assignment',
    }).error,
    'assignment_not_authorized'
  );

  // 2. Recruitment partner operational-access suspension blocks Northfield reads/commands even while Daniel is active.
  const partnerSuspended = applyExtendedCommand(base, 'operator', {
    kind: 'partnerAccess',
    id: 'org-northfield',
    suspended: true,
    reason: 'Recruitment partner compliance review',
  });
  assert.equal(partnerSuspended.error, undefined);
  const sPartner = partnerSuspended.nextState;
  assert.equal(hasInstitutionalPermission(sPartner, 'daniel', 'org-northfield', 'shortlist.manage'), false);
  assert.equal(hasInstitutionalPermission(sPartner, 'daniel', 'org-northfield', 'share.client'), false);
  assert.equal(getAuthorizedWorkspaceContexts(sPartner, 'daniel').length, 0);
  assert.equal(listInstitutionAssignments(sPartner, 'daniel', 'org-northfield', 'recruitment').length, 0);
  assert.equal(getInstitutionalMatrix(sPartner, 'daniel', 'asg-northfield-client-001').authorized, false);
  assert.equal(getInstitutionalEvidenceReview(sPartner, 'daniel', 'asg-northfield-client-001', { personId: 'grace' }).authorized, false);
  assert.equal(getInstitutionalReadiness(sPartner, 'daniel', 'asg-northfield-client-001').authorized, false);
  assert.equal(getInstitutionAnalytics(sPartner, 'daniel', 'org-northfield', 'recruitment').authorized, false);
  assert.equal(
    addInstitutionalShortlistCandidate(sPartner, 'daniel', 'asg-northfield-client-001', 'role-ops', 'aline').error,
    'institutional_permission_required'
  );
  assert.equal(
    shareInstitutionalShortlistWithClient(sPartner, 'daniel', 'asg-northfield-client-001', {
      clientOrgId: 'org-cedar',
      note: 'Should be blocked',
    }).error,
    'institutional_permission_required'
  );
  assert.equal(
    createInstitutionalAssignment(sPartner, 'daniel', {
      orgId: 'org-northfield',
      workspaceType: 'recruitment',
      reference: 'NTP-BLOCKED-1',
      titleEn: 'Blocked recruitment role',
    }).error,
    'institutional_permission_required'
  );

  // 3. Single institutional membership suspension blocks Horizon only; Cedar stays active for hr.
  const sMem = {
    ...base,
    institutional: {
      ...base.institutional!,
      memberships: base.institutional!.memberships.map((m) =>
        m.personId === 'hr' && m.orgId === 'org-horizon'
          ? { ...m, authorityStatus: 'suspended' as const }
          : m
      ),
    },
  };
  assert.equal(getAcademicWorkspaceProjection(sMem, 'hr', 'org-horizon').authorized, false);
  assert.equal(hasInstitutionalPermission(sMem, 'hr', 'org-horizon', 'academic.review'), false);
  assert.equal(hasInstitutionalPermission(sMem, 'hr', 'org-cedar', 'shortlist.manage'), true);
  assert.equal(getInstitutionAnalytics(sMem, 'hr', 'org-cedar', 'organisation').authorized, true);
});

test('Client-safe shortlist shares capture an immutable versioned snapshot and support revoke + re-share', () => {
  let state = createInitialDemoState();
  const assignmentId = 'asg-northfield-client-001';

  // Share v1 captures both Grace and Kevin.
  const share1 = shareInstitutionalShortlistWithClient(state, 'daniel', assignmentId, {
    clientOrgId: 'org-cedar',
    note: 'Initial client-safe shortlist v1',
  });
  assert.equal(share1.error, undefined);
  state = share1.nextState;
  const share1Id = (share1.data as { shareId: string }).shareId;
  const preview1Before = getSharedShortlistPreview(state, 'hr', assignmentId, share1Id);
  assert.equal(preview1Before.authorized, true);
  if (!preview1Before.authorized) return;
  assert.equal(preview1Before.preview.versionNumber, 1);
  assert.equal(preview1Before.preview.rows.length, 2);
  assert.equal(preview1Before.preview.includesPrivateNotes, false);
  assert.equal(preview1Before.preview.includesPrivateEstimates, false);

  // Agency removes Kevin from the live shortlist after sharing v1.
  const assignment = getEvaluationState(state).assignments.find((a) => a.id === assignmentId)!;
  const kevinEntry = assignment.shortlist!.find((e) => e.personId === 'kevin' && e.status !== 'withdrawn')!;
  const removed = removeInstitutionalShortlistCandidate(state, 'daniel', assignmentId, kevinEntry.id);
  assert.equal(removed.error, undefined);
  state = removed.nextState;

  // Existing share v1 MUST remain unchanged (still 2 candidates including Kevin).
  const preview1After = getSharedShortlistPreview(state, 'hr', assignmentId, share1Id);
  assert.equal(preview1After.authorized, true);
  if (!preview1After.authorized) return;
  assert.equal(preview1After.preview.rows.length, 2);
  assert.ok(preview1After.preview.rows.some((r) => r.candidateName === 'Kevin Mwangi'));
  assert.ok(!/score|weighted|estimate|readiness/i.test(JSON.stringify(preview1After.preview.rows)));

  // Explicit revocation blocks access to share v1.
  const revoked = revokeInstitutionalShortlistShare(state, 'daniel', assignmentId, share1Id);
  assert.equal(revoked.error, undefined);
  state = revoked.nextState;
  const preview1Revoked = getSharedShortlistPreview(state, 'hr', assignmentId, share1Id);
  assert.equal(preview1Revoked.authorized, false);
  if (!preview1Revoked.authorized) assert.equal(preview1Revoked.reason, 'shortlist_share_revoked');

  // New share v2 captures only the updated shortlist (Grace only).
  const share2 = shareInstitutionalShortlistWithClient(state, 'daniel', assignmentId, {
    clientOrgId: 'org-cedar',
    note: 'Updated client-safe shortlist v2',
  });
  assert.equal(share2.error, undefined);
  state = share2.nextState;
  const share2Id = (share2.data as { shareId: string }).shareId;
  const preview2 = getSharedShortlistPreview(state, 'hr', assignmentId, share2Id);
  assert.equal(preview2.authorized, true);
  if (!preview2.authorized) return;
  assert.equal(preview2.preview.versionNumber, 2);
  assert.equal(preview2.preview.rows.length, 1);
  assert.equal(preview2.preview.rows[0].candidateName, 'Grace Mutesi');
});
