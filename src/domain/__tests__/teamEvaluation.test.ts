import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evidenceNotice,
  TEAM_SAMPLE_TORS,
  addAwaitingPassport,
  addManualDocumentText,
  addTeamMember,
  approveTeamRequirements,
  amendTeamRequirements,
  assignPanelMember,
  createInitialDemoState,
  createTeamEvaluation,
  declareConflict,
  draftTeamRequirements,
  editWorkRecord,
  evaluateTeamMember,
  exportTeamMatrix,
  findAssignment,
  findTeamCandidates,
  getEvaluationState,
  getTeamMatrix,
  parseTeamRequirements,
  needsReview,
  criterionKeywords,
  degreeLevel,
  removeTeamMember,
  recordInstitutionalAssessment,
  getInstitutionalEvidenceReview,
  recordTeamDecision,
  requestPassportAccess,
  respondToCandidateShare,
  revokeCandidateShare,
  saveTeamDraft,
  teamMembers,
  type DemoState,
  type EvaluationResult,
  type InstitutionWorkspaceType,
  type PersonaId,
} from '../index';

/** These journeys start with nobody having given standing permission. */
const unpermitted = (): DemoState => ({ ...createInitialDemoState(), evaluationPermissions: [] });

const ok = (r: EvaluationResult): DemoState => {
  assert.equal(r.error, undefined);
  return r.nextState;
};

const BUYER = { actor: 'buyer' as PersonaId, orgId: 'org-glpa', workspaceType: 'procurement' as InstitutionWorkspaceType };

function setup(sample: 'no-weights' | 'weighted', who = BUYER) {
  let state = unpermitted();
  const created = createTeamEvaluation(state, who.actor, { orgId: who.orgId, workspaceType: who.workspaceType, title: 'Synthetic team' });
  state = ok(created);
  const id = (created.data as { assignmentId: string }).assignmentId;
  const tor = TEAM_SAMPLE_TORS.find((t) => t.id === sample)!;
  state = ok(addManualDocumentText(state, who.actor, id, { name: tor.name, category: 'tor', text: tor.text }));
  const docId = findAssignment(state, id)!.sourceDocuments!.at(-1)!.id;
  state = ok(draftTeamRequirements(state, who.actor, id, [docId]));
  return { state, id };
}

function approved(sample: 'no-weights' | 'weighted', who = BUYER) {
  const { state, id } = setup(sample, who);
  return { id, state: ok(approveTeamRequirements(state, who.actor, id, { complianceOnly: false })) };
}

function grant(state: DemoState, id: string, person: 'aline' | 'grace', who = BUYER): DemoState {
  state = ok(requestPassportAccess(state, who.actor, id, person));
  const share = getEvaluationState(state).candidateShares.filter((s) => s.assignmentId === id && s.personId === person).at(-1)!;
  return ok(respondToCandidateShare(state, person, share.id, 'granted'));
}

const roleIds = (state: DemoState, id: string) => findAssignment(state, id)!.rubricVersions.at(-1)!.roles.map((r) => r.id);

function withTeam(sample: 'no-weights' | 'weighted' = 'no-weights') {
  let { state, id } = approved(sample);
  const [comms, supply] = roleIds(state, id);
  state = grant(grant(state, id, 'aline'), id, 'grace');
  state = ok(addTeamMember(state, 'buyer', id, comms, 'aline'));
  state = ok(addTeamMember(state, 'buyer', id, supply, 'grace'));
  const [aline, grace] = teamMembers(state, findAssignment(state, id)!);
  return { state, id, comms, supply, aline, grace };
}

function rows(state: DemoState, id: string, viewer: PersonaId = 'buyer') {
  const m = getTeamMatrix(state, viewer, id);
  assert.ok(m.authorized);
  return m.roles;
}

test('parser extracts three roles and never invents weights or mandatory status', () => {
  const plain = parseTeamRequirements(TEAM_SAMPLE_TORS[0].text, 'a.txt');
  assert.equal(plain.roles.length, 3);
  assert.ok(plain.roles.every((r) => r.weightPoints === null && r.criteria.every((c) => c.weightPercent === null)));
  assert.equal(plain.scoringNotes.length, 0);
  assert.equal(plain.roles[0].criteria.length, 3);
  assert.equal(plain.roles[0].criteria[1].months, 36);
  assert.equal(plain.roles[0].criteria[2].mandatory, false);
  assert.equal(plain.roles[0].responsibilities.length, 1);
  assert.ok(!plain.roles.some((r) => r.criteria.some((c) => /methodology|financial/i.test(c.text))));

  const weighted = parseTeamRequirements(TEAM_SAMPLE_TORS[1].text, 'b.txt');
  assert.deepEqual(weighted.roles.map((r) => r.weightPoints), [40, 40, 20]);
  assert.deepEqual(weighted.roles[0].criteria.map((c) => c.weightPercent), [40, 40, 20]);
  assert.equal(weighted.scoringNotes.length, 1);

  const vague = parseTeamRequirements('Role: Analyst\nQualifications:\n- Degree in statistics', 'c.txt');
  assert.equal(vague.roles[0].criteria[0].mandatory, null);
});

test('approval needs confirmed mandatory status and complete weights, then locks a version', () => {
  let { state, id } = setup('weighted');
  const draft = structuredClone(findAssignment(state, id)!.teamDraft!);
  draft.roles[0].criteria[0].mandatory = null;
  state = ok(saveTeamDraft(state, 'buyer', id, draft));
  assert.match(approveTeamRequirements(state, 'buyer', id, { complianceOnly: false }).error!, /mandatory_unconfirmed/);
  draft.roles[0].criteria[0].mandatory = true;
  draft.roles[0].criteria[0].weightPercent = null;
  state = ok(saveTeamDraft(state, 'buyer', id, draft));
  assert.match(approveTeamRequirements(state, 'buyer', id, { complianceOnly: false }).error!, /criterion_weights_not_100/);
  assert.equal(approveTeamRequirements(state, 'daniel', id, { complianceOnly: true }).error, 'assignment_not_authorized');
  state = ok(approveTeamRequirements(state, 'buyer', id, { complianceOnly: true }));
  const rubric = findAssignment(state, id)!.rubricVersions.at(-1)!;
  assert.equal(rubric.scoringMode, 'compliance_only');
  assert.ok(rubric.lockedAt);
  assert.ok(rubric.criteria.every((c) => c.weightPercent === 0));
});

test('a procurement institution cannot browse or read passports without a grant', () => {
  let { state, id } = approved('no-weights');
  const [comms] = roleIds(state, id);
  assert.equal(findTeamCandidates(state, 'buyer', id, '').length, 0);
  assert.equal(findTeamCandidates(state, 'buyer', id, 'Aline')[0].access, 'none');
  assert.equal(findTeamCandidates(state, 'buyer', id, 'Mariam').length, 0);
  assert.equal(addTeamMember(state, 'buyer', id, comms, 'aline').error, 'passport_access_required');
  assert.equal(requestPassportAccess(state, 'buyer', id, 'mariam').error, 'passport_not_available');
  state = grant(state, id, 'aline');
  state = ok(addTeamMember(state, 'buyer', id, comms, 'aline'));
  const share = getEvaluationState(state).candidateShares.filter((s) => s.assignmentId === id).at(-1)!;
  assert.ok(share.recordIds.every((r) => state.workRecords.find((w) => w.id === r)!.visibility === 'public'));
});

test('progressive evaluation keeps vacant roles, uncertainty and shortfalls distinct', () => {
  let { state, id, supply, aline, grace } = withTeam();
  assert.equal(rows(state, id)[0].rows[0].evaluation, undefined);
  assert.equal(rows(state, id)[0].rows[0].cells[0].status, 'not_evaluated');
  state = ok(evaluateTeamMember(state, 'buyer', id, aline.key));
  let matrix = rows(state, id);
  assert.deepEqual(matrix[0].rows[0].cells.map((c) => c.status), ['met', 'met', 'partly_met']);
  // Overlapping outreach record is not counted twice.
  assert.equal(matrix[0].rows[0].cells[1].result!.qualifyingMonths, 41);
  assert.equal(matrix[1].rows[0].cells[0].status, 'not_evaluated');
  state = ok(evaluateTeamMember(state, 'buyer', id, grace.key));
  matrix = rows(state, id);
  assert.equal(matrix[0].rows[0].cells[0].status, 'met');
  const [registration, experience] = matrix[1].rows[0].cells;
  assert.equal(registration.status, 'pending_verification');
  assert.equal(experience.status, 'partly_met');
  assert.notEqual(experience.status, 'met');
  assert.ok(experience.result!.qualifyingMonths! < 60);
  assert.equal(matrix[2].rows.length, 0);
  assert.ok(matrix.every((r) => r.rows.every((row) => row.score === null)));

  state = ok(addAwaitingPassport(state, 'buyer', id, matrix[2].role.id, 'Synthetic Person'));
  const waiting = rows(state, id)[2].rows[0];
  assert.equal(waiting.access, 'no_passport');
  assert.equal(evaluateTeamMember(state, 'buyer', id, waiting.member.key).error, 'work_passport_required');
  assert.ok(supply);
});

test('decisions need a reason, keep history, and scores need a supplied scoring rule', () => {
  let { state, id, aline } = withTeam();
  state = ok(evaluateTeamMember(state, 'buyer', id, aline.key));
  const criterion = rows(state, id)[0].rows[0].cells[0].criterion.id;
  assert.equal(recordTeamDecision(state, 'buyer', id, aline.key, criterion, { status: 'partly_met', rationale: ' ' }).error, 'assessment_rationale_required');
  assert.equal(recordTeamDecision(state, 'buyer', id, aline.key, criterion, { status: 'partly_met', rationale: 'x', score: 50 }).error, 'no_scoring_rule');
  state = ok(recordTeamDecision(state, 'buyer', id, aline.key, criterion, { status: 'met', rationale: 'Degree seen.' }));
  state = ok(recordTeamDecision(state, 'buyer', id, aline.key, criterion, { status: 'partly_met', rationale: 'Degree field only partly matches.' }));
  const cell = rows(state, id)[0].rows[0].cells[0];
  assert.equal(cell.status, 'partly_met');
  assert.equal(cell.history.length, 2);
  assert.equal(cell.decision!.overrideOfAssessmentId, cell.history[0].id);
});

test('weighted role score appears only when every weighted requirement is scored', () => {
  let { state, id, aline } = withTeam('weighted');
  state = ok(evaluateTeamMember(state, 'buyer', id, aline.key));
  const cells = rows(state, id)[0].rows[0].cells;
  for (const [i, score] of [100, 80, 50].entries()) {
    assert.equal(rows(state, id)[0].rows[0].score, null);
    state = ok(recordTeamDecision(state, 'buyer', id, aline.key, cells[i].criterion.id, { status: 'met', rationale: 'r', score }));
  }
  assert.equal(rows(state, id)[0].rows[0].score, 82);
});

test('record change is flagged, reassessment keeps the earlier version, withdrawal denies access', () => {
  let { state, id, aline } = withTeam();
  state = ok(evaluateTeamMember(state, 'buyer', id, aline.key));
  const record = state.workRecords.find((r) => r.id === 'wr-aline-cedar')!;
  const v = record.versions.find((x) => x.versionId === record.activeVersionId)!;
  state = editWorkRecord(state, record.id, { ...v, visibility: 'public', startDate: '2023-06' }).nextState;
  assert.ok(rows(state, id)[0].rows[0].changes.length > 0);
  assert.equal(evaluateTeamMember(state, 'buyer', id, aline.key).error, 'reassessment_reason_required');
  state = ok(evaluateTeamMember(state, 'buyer', id, aline.key, 'Start date corrected', evidenceNotice(state, id, aline.key)!.token));
  const row = rows(state, id)[0].rows[0];
  assert.equal(row.evaluation!.version, 2);
  assert.equal(row.changes.length, 0);
  assert.notEqual(row.cells[1].status, 'met');
  assert.equal(findAssignment(state, id)!.teamEvaluations!.filter((e) => e.memberKey === aline.key).length, 2);

  const share = getEvaluationState(state).candidateShares.filter((s) => s.assignmentId === id && s.personId === 'aline').at(-1)!;
  state = ok(revokeCandidateShare(state, 'aline', share.id));
  const denied = rows(state, id)[0].rows[0];
  assert.equal(denied.access, 'withdrawn');
  assert.ok(denied.cells.every((c) => c.evidence.length === 0));
  assert.equal(evaluateTeamMember(state, 'buyer', id, aline.key, 'again').error, 'passport_access_required');
  const report = exportTeamMatrix(state, 'buyer', id, 'csv');
  assert.ok(report.content!.includes('withheld'));
  assert.ok(!report.content!.includes('Regional Project Communications Specialist'));
});

test('amending requirements creates a new version and marks old evaluations stale', () => {
  let { state, id, aline } = withTeam();
  state = ok(evaluateTeamMember(state, 'buyer', id, aline.key));
  state = ok(amendTeamRequirements(state, 'buyer', id));
  assert.equal(approveTeamRequirements(state, 'buyer', id, { complianceOnly: true }).error, 'amendment_reason_required');
  state = ok(approveTeamRequirements(state, 'buyer', id, { complianceOnly: true, amendmentReason: 'Clarified' }));
  assert.deepEqual(findAssignment(state, id)!.rubricVersions.map((r) => r.status), ['superseded', 'approved']);
  const row = rows(state, id)[0].rows[0];
  assert.equal(row.stale, true);
  assert.equal(row.cells[0].status, 'not_evaluated');
});

test('conflicted reviewers and people outside the assignment cannot evaluate or export', () => {
  let { state, id, aline } = withTeam();
  state = ok(assignPanelMember(state, 'buyer', id, 'buyer-evaluator', 'evaluator'));
  assert.equal(evaluateTeamMember(state, 'buyer-evaluator', id, aline.key).error, 'conflict_declaration_required');
  state = ok(declareConflict(state, 'buyer-evaluator', id, true, 'Former colleague'));
  assert.ok(['reviewer_conflict', 'reviewer_recused'].includes(evaluateTeamMember(state, 'buyer-evaluator', id, aline.key).error!));
  assert.equal(getTeamMatrix(state, 'bidder', id).authorized, false);
  assert.equal(exportTeamMatrix(state, 'bidder', id, 'csv').ok, false);
});

test('submitted nominations are evaluated from the submission and cannot be changed', () => {
  let state = unpermitted();
  const id = 'asg-glpa-feasibility';
  assert.equal(addTeamMember(state, 'buyer', id, findAssignment(state, id)!.rubricVersions.at(-1)!.roles[1].id, 'aline').error, 'submitted_team_is_fixed');
  const member = teamMembers(state, findAssignment(state, id)!).find((m) => m.hasPassport)!;
  assert.equal(evaluateTeamMember(state, 'buyer', id, member.key).error, 'conflict_declaration_required');
  state = ok(declareConflict(state, 'buyer', id, false, ''));
  state = ok(evaluateTeamMember(state, 'buyer', id, member.key));
  assert.equal(findAssignment(state, id)!.teamEvaluations!.length, 1);
});

test('the same flow works for employer, recruitment and consulting workspaces', () => {
  for (const who of [
    { actor: 'hr' as PersonaId, orgId: 'org-cedar', workspaceType: 'organisation' as InstitutionWorkspaceType },
    { actor: 'daniel' as PersonaId, orgId: 'org-northfield', workspaceType: 'recruitment' as InstitutionWorkspaceType },
    { actor: 'bidder' as PersonaId, orgId: 'org-kigali-advisory', workspaceType: 'organisation' as InstitutionWorkspaceType },
  ]) {
    const orgId = unpermitted().institutional!.memberships.find((m) => m.personId === who.actor)!.orgId;
    const actual = { ...who, orgId };
    let { state, id } = approved('no-weights', actual);
    state = ok(addTeamMember(state, actual.actor, id, roleIds(state, id)[0], 'aline'));
    const key = teamMembers(state, findAssignment(state, id)!)[0].key;
    state = ok(evaluateTeamMember(state, actual.actor, id, key));
    assert.equal(rows(state, id, actual.actor)[0].rows[0].cells[0].status, 'met');
    assert.equal(getTeamMatrix(state, 'buyer', id).authorized, false);
  }
});

const comms = (lines: string) => `Role: Communications Lead\nRequirements:\nQualifications:\n${lines}`;

test('lower degrees and subject-less requirements are never met automatically', () => {
  let state = unpermitted();
  const created = createTeamEvaluation(state, 'buyer', { orgId: 'org-glpa', workspaceType: 'procurement', title: 'x' });
  const id = (created.data as { assignmentId: string }).assignmentId;
  const text = comms("- Mandatory: Master's degree in public health\n- Mandatory: PhD in communications\n- Mandatory: Degree in a relevant field\nExperience:\n- Mandatory: Experience in management\n- Mandatory: At least 1 year of experience in project management");
  state = ok(addManualDocumentText(created.nextState, 'buyer', id, { name: 'a.txt', category: 'tor', text }));
  state = ok(draftTeamRequirements(state, 'buyer', id, [findAssignment(state, id)!.sourceDocuments!.at(-1)!.id]));
  state = ok(approveTeamRequirements(state, 'buyer', id, { complianceOnly: false }));
  state = ok(addTeamMember(grant(state, id, 'aline'), 'buyer', id, roleIds(state, id)[0], 'aline'));
  const key = teamMembers(state, findAssignment(state, id)!)[0].key;
  state = ok(evaluateTeamMember(state, 'buyer', id, key));
  const statuses = rows(state, id)[0].rows[0].cells.map((c) => c.status);
  assert.equal(statuses.length, 5);
  assert.ok(!statuses.includes('met'), statuses.join());
});

test('parser reads "not required", "5+ years" and number words', () => {
  const parsed = parseTeamRequirements(comms('- Professional registration is not required\nExperience:\n- 5+ years experience in logistics\n- Three years experience in logistics'), 'a.txt');
  const [reg, plus, word] = parsed.roles[0].criteria;
  assert.equal(reg.mandatory, false);
  assert.deepEqual([plus.months, word.months, word.kind, word.mandatory], [60, 36, 'experience', null]);
  assert.deepEqual(word.keywords, ['logistic']);
});

test('impossible weights and months block approval', () => {
  let { state, id } = setup('weighted');
  const draft = structuredClone(findAssignment(state, id)!.teamDraft!);
  [150, 40, -90].forEach((w, i) => (draft.roles[0].criteria[i].weightPercent = w));
  state = ok(saveTeamDraft(state, 'buyer', id, draft));
  assert.match(approveTeamRequirements(state, 'buyer', id, { complianceOnly: false }).error!, /weight_out_of_range/);
});

test('a re-added member starts with no carried decision', () => {
  let { state, id, comms: role, aline } = withTeam();
  state = ok(evaluateTeamMember(state, 'buyer', id, aline.key));
  const criterion = rows(state, id)[0].rows[0].cells[0].criterion.id;
  state = ok(recordTeamDecision(state, 'buyer', id, aline.key, criterion, { status: 'not_met', rationale: 'old' }));
  state = ok(removeTeamMember(state, 'buyer', id, aline.key));
  state = ok(addTeamMember(state, 'buyer', id, role, 'aline'));
  const again = teamMembers(state, findAssignment(state, id)!).find((m) => m.personId === 'aline')!;
  state = ok(evaluateTeamMember(state, 'buyer', id, again.key));
  const cell = rows(state, id)[0].rows[0].cells[0];
  assert.equal(cell.decided, false);
  assert.equal(cell.history.length, 1);
});

test('earlier screens cannot read team evidence or take decisions from a conflicted reviewer', () => {
  const who = { actor: 'daniel' as PersonaId, orgId: 'org-northfield', workspaceType: 'recruitment' as InstitutionWorkspaceType };
  let { state, id } = approved('no-weights', who);
  state = ok(addTeamMember(state, 'daniel', id, roleIds(state, id)[0], 'aline'));
  const key = teamMembers(state, findAssignment(state, id)!)[0].key;
  state = ok(evaluateTeamMember(state, 'daniel', id, key));
  assert.equal(findAssignment(state, id)!.shortlist![0].snapshot.items.length, 0);
  const review = getInstitutionalEvidenceReview(state, 'daniel', id, { personId: 'aline' });
  assert.ok(!JSON.stringify(review).includes('Regional Project Communications Specialist'));
  state = ok(assignPanelMember(state, 'daniel', id, 'daniel', 'chair'));
  state = ok(declareConflict(state, 'daniel', id, true, 'x'));
  const criterion = findAssignment(state, id)!.rubricVersions.at(-1)!.criteria[0].id;
  const res = recordInstitutionalAssessment(state, 'daniel', { assignmentId: id, subjectId: 'aline', criterionId: criterion, status: 'met', rationale: 'x' });
  assert.ok(['reviewer_conflict', 'reviewer_recused'].includes(res.error!), res.error);
});

test('degree abbreviations are recognised and broad words still narrow a subject', () => {
  assert.deepEqual(['BA Communications', 'MA Communications', 'MPH', 'Doctor of Philosophy', 'Mastering Excel', 'Banking certificate'].map(degreeLevel), [1, 2, 2, 3, undefined, undefined]);
  assert.equal(criterionKeywords('Experience in child development').length, 2);
  assert.deepEqual(criterionKeywords('Experience in project management'), []);
});

test('a confirmed certificate with no degree level cannot confirm an unconfirmed degree', () => {
  let { state, id, comms: role } = (() => {
    const s = unpermitted();
    const created = createTeamEvaluation(s, 'buyer', { orgId: 'org-glpa', workspaceType: 'procurement', title: 'x' });
    const id = (created.data as { assignmentId: string }).assignmentId;
    let state = ok(addManualDocumentText(created.nextState, 'buyer', id, { name: 'a.txt', category: 'tor', text: comms("- Mandatory: Master's degree in communications") }));
    state = ok(draftTeamRequirements(state, 'buyer', id, [findAssignment(state, id)!.sourceDocuments!.at(-1)!.id]));
    state = ok(approveTeamRequirements(state, 'buyer', id, { complianceOnly: false }));
    return { state, id, comms: roleIds(state, id)[0] };
  })();
  const base = state.credentials.find((c) => c.id === 'cred-aline-degree')!;
  state = {
    ...state,
    credentials: [
      ...state.credentials.filter((c) => c.id !== base.id),
      { ...base, id: 'c-ma', title: 'MA Communications', authenticity: 'self_uploaded' },
      { ...base, id: 'c-short', title: 'Communications short course certificate' },
    ],
  };
  state = ok(addTeamMember(grant(state, id, 'aline'), 'buyer', id, role, 'aline'));
  state = ok(evaluateTeamMember(state, 'buyer', id, teamMembers(state, findAssignment(state, id)!)[0].key));
  const cell = rows(state, id)[0].rows[0].cells[0];
  assert.notEqual(cell.status, 'met');
  assert.deepEqual(cell.evidence.map((e) => e.refId), ['c-ma']);
  assert.equal(criterionKeywords('Experience in programming').length, 1);
});

test('unclear levels, unlisted subjects and upper-case degrees fail closed', () => {
  assert.equal(needsReview('qualification', 'Advanced degree in economics', ['economic'], null), true);
  assert.equal(needsReview('qualification', 'Degree in communications', ['communication'], null), true);
  assert.equal(needsReview('qualification', 'Bachelor degree in communications', ['communication'], null), false);
  assert.equal(needsReview('experience', '5 years of leadership experience', [], 60), true);
  assert.equal(needsReview('experience', 'At least 5 years of professional experience', [], 60), false);
  assert.deepEqual(["MASTER'S DEGREE", 'BACHELOR', 'Masterclass certificate'].map(degreeLevel), [2, 1, undefined]);
});
