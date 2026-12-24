import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addManualDocumentText,
  approvalBlock,
  approveReport,
  approveTeamEvaluation,
  approveTeamRequirements,
  assignPanelMember,
  declareConflict,
  createInitialDemoState,
  createReportDraft,
  createTeamEvaluation,
  detectEvidenceChanges,
  detectShortlistEvidenceChanges,
  draftTeamRequirements,
  evaluateTeamMember,
  findAssignment,
  getCandidateDashboard,
  getEvaluationState,
  getTeamMatrix,
  recordTeamDecision,
  requestPassportAccess,
  respondToTeamShare,
  saveTeamDraft,
  type DemoState,
  type EvaluationResult,
} from '../index';
import { DATA_REVISION, staleSave } from '../../services/persistence';
import { PROTOTYPE_VERSION } from '../fixtures';

const ok = (r: EvaluationResult): DemoState => {
  assert.equal(r.error, undefined);
  return r.nextState;
};

/** A team evaluation of Aline, who holds a current degree, in one role or two. */
const team = (roles = 1) => {
  let s = createInitialDemoState();
  const created = createTeamEvaluation(s, 'buyer', { orgId: 'org-glpa', workspaceType: 'procurement', title: 'Detail test' });
  s = ok(created);
  const id = (created.data as { assignmentId: string }).assignmentId;
  const block = (title: string, points: number) => `Role: ${title} (${points} points)\nQualification:\n- Mandatory: Bachelor degree (100%)`;
  const text = roles === 1 ? block('Lead', 100) : `${block('Lead', 60)}\n\n${block('Adviser', 40)}`;
  s = ok(addManualDocumentText(s, 'buyer', id, { name: 't.txt', category: 'tor', text }));
  s = ok(draftTeamRequirements(s, 'buyer', id, [findAssignment(s, id)!.sourceDocuments!.at(-1)!.id]));
  s = ok(saveTeamDraft(s, 'buyer', id, findAssignment(s, id)!.teamDraft!));
  s = ok(approveTeamRequirements(s, 'buyer', id, { complianceOnly: false }));
  const matrix = (state: DemoState) => {
    const m = getTeamMatrix(state, 'buyer', id);
    assert.ok(m.authorized);
    return m;
  };
  const shares: string[] = [];
  for (const role of findAssignment(s, id)!.rubricVersions.at(-1)!.roles) {
    s = ok(requestPassportAccess(s, 'buyer', id, 'aline', role.id));
    const share = getEvaluationState(s).candidateShares.filter((x) => x.assignmentId === id).at(-1)!;
    const credentialIds = s.credentials.filter((c) => c.ownerId === 'aline').map((c) => c.id);
    s = ok(respondToTeamShare(s, 'aline', share.id, 'granted', { recordIds: [], credentialIds, includeContribution: true }));
    shares.push(share.id);
  }
  return { state: s, id, matrix, shares };
};

const assessed = (t: ReturnType<typeof team>) => {
  let s = t.state;
  const key = t.matrix(s).roles[0].rows[0].member.key;
  if (!t.matrix(s).roles[0].rows[0].evaluation) s = ok(evaluateTeamMember(s, 'buyer', t.id, key));
  const criterion = t.matrix(s).roles[0].rows[0].cells[0].criterion;
  s = ok(recordTeamDecision(s, 'buyer', t.id, key, criterion.id, { status: 'met', rationale: 'SENTINEL-WHY', score: criterion.maxPoints }));
  return { s, key, criterion };
};

const restand = (s: DemoState): DemoState => ({
  ...s,
  credentials: s.credentials.map((c) => (c.ownerId === 'aline' ? { ...c, authenticity: c.authenticity === 'issuer_signed' ? ('authentic_copy' as const) : ('issuer_signed' as const) } : c)),
});

test('seeded certificates report no change while their standing is unchanged', () => {
  const s = createInitialDemoState();
  const evaluation = getEvaluationState(s);
  const credentialKeys = (changes: { key: string }[]) => changes.filter((c) => c.key.includes(':credential:'));
  for (const sub of evaluation.submissions) assert.deepEqual(credentialKeys(detectEvidenceChanges(s, sub.id)), [], sub.id);
  for (const a of evaluation.assignments) for (const e of a.shortlist ?? []) assert.deepEqual(credentialKeys(detectShortlistEvidenceChanges(s, e)), [], e.id);
});

test('a certificate that changes standing after evaluation removes the score and holds approval until reassessed', () => {
  const t = team();
  const { s, key, criterion } = assessed(t);
  const row = (state: DemoState) => t.matrix(state).roles[0].rows[0];
  assert.equal(row(s).score, 100);
  assert.deepEqual(row(s).changes, []);
  const changed = restand(s);
  assert.equal(row(changed).score, null);
  assert.ok(row(changed).changes.length);
  assert.equal(row(changed).cells[0].decision, undefined);
  assert.equal(approvalBlock(changed, 'buyer-approver', t.id) === null, false);
  assert.ok(approveTeamEvaluation(changed, 'buyer-approver', t.id, 'Go').error);
  assert.ok(row(changed).cells[0].history.some((d) => d.rationale === 'SENTINEL-WHY'), 'history is kept: nothing was withdrawn');
  let again = ok(evaluateTeamMember(changed, 'buyer', t.id, key, 'Certificate changed.'));
  assert.deepEqual(row(again).changes, []);
  assert.equal(row(again).score, null, 'the earlier decision does not carry over');
  again = ok(recordTeamDecision(again, 'buyer', t.id, key, criterion.id, { status: 'met', rationale: 'Checked again', score: criterion.maxPoints }));
  assert.equal(row(again).score, 100);
});

test('a new report draft cannot pass a certificate whose standing changed in a submitted bid', () => {
  const s = createInitialDemoState();
  const assignmentId = 'asg-glpa-feasibility';
  const changed = restand(s);
  const made = createReportDraft(changed, 'buyer', assignmentId);
  assert.equal(made.error, undefined);
  const e = getEvaluationState(made.nextState);
  const ready: DemoState = { ...made.nextState, evaluation: { ...e, assignments: e.assignments.map((a) => (a.id === assignmentId ? { ...a, status: 'approval' as const, decisions: [{} as never] } : a)) } };
  assert.equal(approveReport(ready, 'buyer-approver', e.reports.at(-1)!.id).error, 'evidence_changed_reassessment_required');
  assert.deepEqual(getEvaluationState(changed).submissions, getEvaluationState(s).submissions);
});

test('after a clean reassessment the current view carries no stale withholding and old text stays withheld', () => {
  const t = team();
  const first = assessed(t);
  const credentialIds = first.s.credentials.filter((c) => c.ownerId === 'aline').map((c) => c.id);
  // The holder drops one record she had shared through her public passport.
  const used = t.matrix(first.s).roles[0].rows[0].evaluation!.snapshot.items.find((i) => i.evidenceType === 'work_passport_record')!;
  const stored = getEvaluationState(first.s);
  const hidden: DemoState = {
    ...first.s,
    workRecords: first.s.workRecords.map((r) => (r.id === used.refId ? { ...r, visibility: 'private' as const, sharedWithOrgIds: [] } : r)),
    evaluation: { ...stored, candidateShares: stored.candidateShares.map((x) => (x.assignmentId === t.id ? { ...x, recordIds: x.recordIds.filter((r) => r !== used.refId) } : x)) },
  };
  assert.ok(credentialIds.length);
  assert.ok(!JSON.stringify(getTeamMatrix(hidden, 'buyer', t.id)).includes('SENTINEL-WHY'));
  let again = ok(evaluateTeamMember(hidden, 'buyer', t.id, first.key, 'CLEAN-REASON'));
  again = ok(recordTeamDecision(again, 'buyer', t.id, first.key, first.criterion.id, { status: 'met', rationale: 'CLEAN-DECISION', score: first.criterion.maxPoints }));
  again = ok(assignPanelMember(again, 'buyer', t.id, 'buyer-approver', 'approver'));
  again = ok(declareConflict(again, 'buyer-approver', t.id, false, ''));
  again = ok(approveTeamEvaluation(again, 'buyer-approver', t.id, 'CLEAN-NOTE'));
  const shown = JSON.stringify(getTeamMatrix(again, 'buyer', t.id));
  assert.ok(!shown.includes('SENTINEL-WHY'), 'the old reason stays withheld');
  for (const text of ['CLEAN-REASON', 'CLEAN-DECISION', 'CLEAN-NOTE']) assert.ok(shown.includes(text), text);
  assert.ok(JSON.stringify(getEvaluationState(again)).includes('SENTINEL-WHY'), 'the stored history is kept');
});

test('one person in two roles has two separate details', () => {
  const t = team(2);
  const rows = t.matrix(t.state).roles.map((r) => r.rows[0]);
  assert.notEqual(rows[0].member.key, rows[1].member.key);
  for (const [i, row] of rows.entries()) {
    const detail = getCandidateDashboard(t.state, 'buyer', t.id, row.member.key)!;
    assert.equal(detail.role.id, t.matrix(t.state).roles[i].role.id);
    assert.ok(detail.row.cells.every((c) => c.criterion.roleId === detail.role.id));
  }
});

test('data saved before the current rules is reported stale and left as it is', () => {
  const current = JSON.stringify({ schemaVersion: PROTOTYPE_VERSION, dataRevision: DATA_REVISION });
  assert.equal(staleSave(current), null);
  assert.equal(staleSave(null), null);
  for (const old of [JSON.stringify({ schemaVersion: PROTOTYPE_VERSION }), JSON.stringify({ schemaVersion: 'older', dataRevision: DATA_REVISION }), 'not json']) {
    assert.equal(staleSave(old), old);
  }
});

test('withdrawing access withholds earlier reasons even though the records stay public', () => {
  const t = team();
  const { s, key } = assessed(t);
  const after = ok(respondToTeamShare(s, 'aline', t.shares[0], 'revoked'));
  assert.ok(!JSON.stringify([getTeamMatrix(after, 'buyer', t.id), getCandidateDashboard(after, 'buyer', t.id, key)]).includes('SENTINEL-WHY'));
});
