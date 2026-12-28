import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evidenceNotice,
  editWorkRecord,
  openSourceRecord,
  removeTeamMember,
  sourceLinks,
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
  outstandingItems,
  recordTeamDecision,
  requestPassportAccess,
  respondToTeamShare,
  saveTeamDraft,
  type DemoState,
  type EvaluationResult,
  addQualification,
  updateQualification,
  addInstitutionalShortlistCandidate,
  removeInstitutionalShortlistCandidate,
  recordInstitutionalAssessment,
  openInstitutionalApproval,
  recordFinalDecision,
  assignmentDecisions,
  assignmentReports,
  getActiveRubric,
  addEvidence,
  amendTeamRequirements,
  getInstitutionalEvidenceReview,
  replaceEvidence,
  removeEvidence,
  ensurePassportDraft,
  addTeamMember,
  exportTeamMatrix,
  withoutSavedFileDetails,
  requestCertificateReview,
  recordCertificateReview,
  reassessInstitutionalShortlistSnapshot,
  recordAssessment,
  readApprovedReport,
  getNomineeEvidence,
  submittedItemsAsNow,
} from '../index';
import { DATA_REVISION, staleSave } from '../../services/persistence';
import { PROTOTYPE_VERSION } from '../fixtures';

const ok = (r: EvaluationResult): DemoState => {
  assert.equal(r.error, undefined);
  return r.nextState;
};

/** A team evaluation of Aline, who holds a current degree, in one role or two. */
const team = (roles = 1, person: 'aline' | 'jeanne' = 'aline', start = createInitialDemoState()) => {
  let s = start;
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
    s = ok(requestPassportAccess(s, 'buyer', id, person, role.id));
    const share = getEvaluationState(s).candidateShares.filter((x) => x.assignmentId === id).at(-1)!;
    const credentialIds = [...s.credentials.filter((c) => c.ownerId === person), ...(s.passportDraft?.ownerId === person ? s.passportDraft.qualifications : [])].map((c) => c.id);
    s = ok(respondToTeamShare(s, person, share.id, 'granted', { recordIds: [], credentialIds, includeContribution: true }));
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
  let again = ok(evaluateTeamMember(changed, 'buyer', t.id, key, 'Certificate changed.', evidenceNotice(changed, t.id, key)!.token));
  assert.deepEqual(row(again).changes, []);
  assert.equal(row(again).score, null, 'the earlier decision does not carry over');
  again = ok(recordTeamDecision(again, 'buyer', t.id, key, criterion.id, { status: 'met', rationale: 'Checked again', score: criterion.maxPoints, acknowledged: evidenceNotice(again, t.id, key)!.token }));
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
  let again = ok(evaluateTeamMember(hidden, 'buyer', t.id, first.key, 'CLEAN-REASON', evidenceNotice(hidden, t.id, first.key)!.token));
  again = ok(recordTeamDecision(again, 'buyer', t.id, first.key, first.criterion.id, { status: 'met', rationale: 'CLEAN-DECISION', score: first.criterion.maxPoints, acknowledged: evidenceNotice(again, t.id, first.key)!.token }));
  again = ok(assignPanelMember(again, 'buyer', t.id, 'buyer-approver', 'approver'));
  again = ok(declareConflict(again, 'buyer-approver', t.id, false, ''));
  again = ok(approveTeamEvaluation(again, 'buyer-approver', t.id, 'CLEAN-NOTE', undefined, evidenceNotice(again, t.id)!.token));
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

test('a reason typed after withdrawal but before reassessment is not shown', () => {
  const t = team();
  const { s, key, criterion } = assessed(t);
  const used = getEvaluationState(s).assessments.at(-1)!.dependsOn!.find((d) => s.workRecords.some((r) => r.id === d.refId))!;
  const stored = getEvaluationState(s);
  const hidden: DemoState = {
    ...s,
    workRecords: s.workRecords.map((r) => (r.id === used.refId ? { ...r, visibility: 'private' as const, sharedWithOrgIds: [] } : r)),
    evaluation: { ...stored, candidateShares: stored.candidateShares.map((x) => (x.assignmentId === t.id ? { ...x, recordIds: x.recordIds.filter((r) => r !== used.refId) } : x)) },
  };
  const late = ok(recordTeamDecision(hidden, 'buyer', t.id, key, criterion.id, { status: 'met', rationale: 'SENTINEL-LATE', score: criterion.maxPoints, acknowledged: evidenceNotice(hidden, t.id, key)!.token }));
  assert.ok(!JSON.stringify([getTeamMatrix(late, 'buyer', t.id), getCandidateDashboard(late, 'buyer', t.id, key)]).includes('SENTINEL-LATE'));
  const refs = getTeamMatrix(late, 'buyer', t.id);
  assert.ok(refs.authorized);
  assert.ok(!refs.roles[0].rows[0].cells.flatMap((c) => c.history).some((d) => d.evidenceRefs.some((r) => r.refId === used.refId)));
});

test('a certificate upgrade on an evaluated team member also removes the score', () => {
  const t = team();
  const { s, key } = assessed(t);
  const lowered = restand(s);
  const redone = ok(evaluateTeamMember(lowered, 'buyer', t.id, key, 'Standing lowered', evidenceNotice(lowered, t.id, key)!.token));
  const raised = restand(redone);
  assert.ok(t.matrix(raised).roles[0].rows[0].changes.length);
  assert.equal(t.matrix(raised).roles[0].rows[0].score, null);
});

test('notes written after a shortlist entry is removed are withheld when its evidence is withdrawn', () => {
  let s = createInitialDemoState();
  const id = 'asg-cedar-hr-001';
  const assignment = () => findAssignment(s, id)!;
  s = ok(addInstitutionalShortlistCandidate(s, 'hr', id, getActiveRubric(assignment())!.roles[0].id, 'kevin'));
  const entry = assignment().shortlist!.find((e) => e.personId === 'kevin')!;
  s = ok(removeInstitutionalShortlistCandidate(s, 'hr', id, entry.id));
  for (const c of getActiveRubric(assignment())!.criteria) {
    s = ok(recordInstitutionalAssessment(s, 'hr', { assignmentId: id, subjectId: 'aline', criterionId: c.id, status: 'met', rationale: 'x', score: c.mandatory ? undefined : 1 }));
  }
  s = ok(openInstitutionalApproval(s, 'hr', id));
  s = ok(recordFinalDecision(s, 'hr', id, 'shortlist_recommendation', 'SENTINEL-DECISION', 'authority'));
  s = ok(createReportDraft(s, 'hr', id, 'SENTINEL-NOTE'));
  const read = () => JSON.stringify([assignmentDecisions(s, id), assignmentReports(s, id)]);
  assert.ok(read().includes('SENTINEL-NOTE'));
  const records = entry.snapshot.items.filter((i) => s.workRecords.some((r) => r.id === i.refId)).map((i) => i.refId);
  assert.ok(records.length);
  s = { ...s, workRecords: s.workRecords.map((r) => (records.includes(r.id) ? { ...r, visibility: 'private' as const, sharedWithOrgIds: [] } : r)) };
  assert.ok(!read().includes('SENTINEL-'));
});

test('a clean decision with no evidence left is shown, and the new standing field is not handed out', () => {
  const t = team();
  const { s, key, criterion } = assessed(t);
  const stored = getEvaluationState(s);
  let bare: DemoState = {
    ...s,
    workRecords: s.workRecords.map((r) => (r.ownerId === 'aline' ? { ...r, visibility: 'private' as const, sharedWithOrgIds: [] } : r)),
    credentials: s.credentials.map((c) => (c.ownerId === 'aline' ? { ...c, visibility: 'private' as const } : c)),
    evaluation: { ...stored, candidateShares: stored.candidateShares.map((x) => (x.assignmentId === t.id ? { ...x, recordIds: [], credentialIds: [] } : x)) },
  };
  bare = ok(evaluateTeamMember(bare, 'buyer', t.id, key, 'Withdrawn', evidenceNotice(bare, t.id, key)!.token));
  bare = ok(recordTeamDecision(bare, 'buyer', t.id, key, criterion.id, { status: 'not_evidenced', rationale: 'CLEAN-EMPTY', acknowledged: evidenceNotice(bare, t.id, key)!.token }));
  const out = JSON.stringify(getTeamMatrix(bare, 'buyer', t.id));
  assert.ok(out.includes('CLEAN-EMPTY'));
  assert.ok(!out.includes('SENTINEL-WHY'));
  assert.ok(!out.includes('"standingSeen"'));
  assert.ok(!out.includes('"dependsOn"'));
});

test('a withdrawn certificate is not named when its standing later changes', () => {
  let s = createInitialDemoState();
  const id = 'asg-glpa-feasibility';
  for (const actor of ['buyer-evaluator', 'buyer'] as const) {
    const declared = declareConflict(s, actor, id, false, '');
    if (!declared.error) s = declared.nextState;
  }
  const submission = getEvaluationState(s).submissions.find((x) => x.assignmentId === id && x.snapshot.items.some((i) => i.refId === 'cred-kevin-degree'))!;
  const key = `${submission.id}:${submission.nominees.find((n) => n.personId === 'kevin')!.id}`;
  s = ok(evaluateTeamMember(s, 'buyer-evaluator', id, key));
  const after: DemoState = {
    ...s,
    credentials: s.credentials.map((c) => (c.id === 'cred-kevin-degree' ? { ...c, visibility: 'private' as const, authenticity: 'issuer_signed' as const } : c)),
    evaluation: { ...getEvaluationState(s), candidateShares: getEvaluationState(s).candidateShares.map((x) => (x.personId === 'kevin' ? { ...x, credentialIds: [] } : x)) },
  };
  const matrix = getTeamMatrix(after, 'buyer', id, submission.id);
  assert.ok(matrix.authorized);
  const row = matrix.roles.flatMap((r) => r.rows).find((r) => r.member.key === key)!;
  assert.ok(!row.changes.some((c) => c.includes('BSc')));
});

const sourced = () => {
  const t = team();
  const { s, key, criterion } = assessed(t);
  const links = sourceLinks(s, 'buyer', t.id, key);
  const link = links.find((l) => l.recordId === 'wr-aline-cedar')!;
  return { t, s, key, criterion, link };
};

const withdrawRecord = (s: DemoState, assignmentId: string, recordId: string): DemoState => {
  const stored = getEvaluationState(s);
  return {
    ...s,
    workRecords: s.workRecords.map((r) => (r.id === recordId ? { ...r, visibility: 'private' as const, sharedWithOrgIds: [] } : r)),
    evaluation: { ...stored, candidateShares: stored.candidateShares.map((x) => (x.assignmentId === assignmentId ? { ...x, recordIds: x.recordIds.filter((r) => r !== recordId) } : x)) },
  };
};

const supersede = (s: DemoState, recordId: string, description = 'SENTINEL-NEW'): DemoState => {
  const record = s.workRecords.find((r) => r.id === recordId)!;
  const version = record.versions.find((v) => v.versionId === record.activeVersionId)!;
  return editWorkRecord(s, recordId, { ...version, visibility: 'public', startDate: '2023-06', description }).nextState;
};

test('each snapshot record names its source and version and opens that record', () => {
  const { t, s, key, link } = sourced();
  const record = s.workRecords.find((r) => r.id === 'wr-aline-cedar')!;
  assert.equal(link.status, 'current');
  assert.equal(link.recordVersion, record.versions.find((v) => v.versionId === record.activeVersionId)!.versionNumber);
  const open = openSourceRecord(s, 'buyer', t.id, key, link.itemKey!)!;
  assert.equal(open.recordId, 'wr-aline-cedar');
  assert.equal(open.snapshotVersion, 1);
  assert.equal(openSourceRecord(s, 'buyer', t.id, key, `${key}:work_record:other`), null);
  // Someone outside the assignment gets neither links nor the record.
  assert.deepEqual(sourceLinks(s, 'daniel', t.id, key), []);
  assert.equal(openSourceRecord(s, 'daniel', t.id, key, link.itemKey!), null);
});

test('a superseded source is flagged and leaves the snapshot unchanged', () => {
  const { t, s, key, link } = sourced();
  const before = findAssignment(s, t.id)!.teamEvaluations;
  const after = supersede(s, 'wr-aline-cedar');
  const now = sourceLinks(after, 'buyer', t.id, key).find((l) => l.recordId === 'wr-aline-cedar')!;
  assert.equal(now.status, 'superseded');
  assert.equal(now.recordVersion, link.recordVersion);
  assert.ok(now.currentVersion! > now.recordVersion!);
  assert.equal(openSourceRecord(after, 'buyer', t.id, key, now.itemKey!)!.fields.description, 'SENTINEL-NEW');
  assert.deepEqual(findAssignment(after, t.id)!.teamEvaluations, before);
  assert.ok(!JSON.stringify(t.matrix(after).roles[0].rows[0].evaluation!.snapshot).includes('SENTINEL-NEW'));
  assert.equal(evidenceNotice(after, t.id, key)!.superseded, 1);
});

test('a withdrawn source keeps no identity or content and cannot be opened', () => {
  const { t, s, key, link } = sourced();
  const after = withdrawRecord(s, t.id, 'wr-aline-cedar');
  const links = sourceLinks(after, 'buyer', t.id, key);
  const gone = links.find((l) => l.status === 'withheld')!;
  assert.equal(gone.recordVersion, link.recordVersion);
  assert.deepEqual([gone.recordId, gone.itemKey, gone.currentVersion], [undefined, undefined, undefined]);
  assert.ok(!JSON.stringify(links).includes('wr-aline-cedar'));
  assert.equal(openSourceRecord(after, 'buyer', t.id, key, link.itemKey!), null);
  const revoked = ok(respondToTeamShare(s, 'aline', t.shares[0], 'revoked'));
  assert.equal(openSourceRecord(revoked, 'buyer', t.id, key, link.itemKey!), null);
});

test('a note on changed evidence is saved only with a current acknowledgement, which is audited', () => {
  const { t, s, key, criterion } = sourced();
  assert.equal(evidenceNotice(s, t.id, key), null);
  const after = withdrawRecord(s, t.id, 'wr-aline-cedar');
  const input = { status: 'met' as const, rationale: 'Based on the degree.', score: criterion.maxPoints };
  const refused = recordTeamDecision(after, 'buyer', t.id, key, criterion.id, input);
  assert.equal(refused.error, 'evidence_acknowledgement_required');
  assert.equal(refused.nextState, after);
  const notice = evidenceNotice(after, t.id, key)!;
  assert.deepEqual([notice.withdrawn, notice.superseded], [1, 0]);
  const saved = ok(recordTeamDecision(after, 'buyer', t.id, key, criterion.id, { ...input, acknowledged: notice.token }));
  const { withdrawn, superseded } = findAssignment(saved, t.id)!.teamAudit!.at(-1)!.evidenceAcknowledged!;
  assert.deepEqual([withdrawn, superseded], [1, 0]);
  assert.equal(evaluateTeamMember(after, 'buyer', t.id, key, 'Again').error, 'evidence_acknowledgement_required');
  // Something else changing afterwards voids the earlier acknowledgement.
  const credential = after.credentials.find((c) => c.ownerId === 'aline')!.id;
  const more: DemoState = { ...after, credentials: after.credentials.map((c) => (c.id === credential ? { ...c, visibility: 'private' as const } : c)), evaluation: { ...getEvaluationState(after), candidateShares: getEvaluationState(after).candidateShares.map((x) => ({ ...x, credentialIds: [] })) } };
  assert.equal(recordTeamDecision(more, 'buyer', t.id, key, criterion.id, { ...input, acknowledged: notice.token }).error, 'evidence_acknowledgement_required');
});

test('the approval note warns about evidence of a removed member; unrelated evaluations are not affected', () => {
  const { t, s, key } = sourced();
  const other = team();
  let approved = ok(assignPanelMember(s, 'buyer', t.id, 'buyer-approver', 'approver'));
  approved = ok(declareConflict(approved, 'buyer-approver', t.id, false, ''));
  const removed = ok(removeTeamMember(approved, 'buyer', t.id, key));
  const after = withdrawRecord(removed, t.id, 'wr-aline-cedar');
  assert.equal(evidenceNotice(after, t.id)!.withdrawn, 1);
  assert.equal(evidenceNotice(other.state, other.id), null);
  assert.equal(evidenceNotice(createInitialDemoState(), 'asg-glpa-feasibility'), null);
});

test('a second edit voids the acknowledgement given for the first', () => {
  const { t, s, key, criterion } = sourced();
  const once = supersede(s, 'wr-aline-cedar');
  const token = evidenceNotice(once, t.id, key)!.token;
  const twice = supersede(once, 'wr-aline-cedar', 'Edited again');
  assert.notEqual(evidenceNotice(twice, t.id, key)!.token, token);
  assert.equal(recordTeamDecision(twice, 'buyer', t.id, key, criterion.id, { status: 'met', rationale: 'Degree held.', score: criterion.maxPoints, acknowledged: token }).error, 'evidence_acknowledgement_required');
});

test('a revoked certificate or confirmation is warned about', () => {
  const { t, s, key } = sourced();
  const used = new Set(findAssignment(s, t.id)!.teamEvaluations![0].snapshot.items.map((i) => i.refId));
  const revoked: DemoState = { ...s, credentials: s.credentials.map((c) => (used.has(c.id) ? { ...c, validity: 'revoked' as const } : c)) };
  assert.ok(evidenceNotice(revoked, t.id, key)!.withdrawn >= 1);
  const unconfirmed: DemoState = { ...s, attestations: s.attestations.map((a) => ({ ...a, status: 'revoked' as const, revokedAt: s.currentReferenceDate })) };
  assert.ok(evidenceNotice(unconfirmed, t.id, key)!.withdrawn >= 1);
});

const editCredential = (s: DemoState, id: string, patch: Partial<DemoState['credentials'][number]>): DemoState => ({
  ...s,
  credentials: s.credentials.map((c) => (c.id === id ? { ...c, ...patch } : c)),
});
const usedCredential = (s: DemoState, assignmentId: string) =>
  findAssignment(s, assignmentId)!.teamEvaluations![0].snapshot.items.find((i) => i.evidenceType === 'credential')!.refId;

test('each certificate expiry edit needs its own acknowledgement, recorded with the state it covers', () => {
  const { t, s, key, criterion } = sourced();
  const cred = usedCredential(s, t.id);
  const input = { status: 'met' as const, rationale: 'Degree held.', score: criterion.maxPoints };
  const once = editCredential(s, cred, { expiryDate: '2031-01-01' });
  const first = evidenceNotice(once, t.id, key)!;
  const saved = ok(recordTeamDecision(once, 'buyer', t.id, key, criterion.id, { ...input, acknowledged: first.token }));
  const covered = findAssignment(saved, t.id)!.teamAudit!.at(-1)!.evidenceAcknowledged!;
  assert.equal(covered.superseded, 1);
  assert.ok(covered.state);

  const twice = editCredential(saved, cred, { expiryDate: '2032-01-01' });
  const second = evidenceNotice(twice, t.id, key)!;
  assert.notEqual(second.token, first.token);
  const refused = recordTeamDecision(twice, 'buyer', t.id, key, criterion.id, { ...input, acknowledged: first.token });
  assert.equal(refused.error, 'evidence_acknowledgement_required');
  assert.equal(refused.nextState, twice);
  assert.equal(evaluateTeamMember(twice, 'buyer', t.id, key, 'Again', first.token).error, 'evidence_acknowledgement_required');
  assert.equal(evidenceNotice(twice, t.id)!.superseded, 1);
  const again = ok(recordTeamDecision(twice, 'buyer', t.id, key, criterion.id, { ...input, acknowledged: second.token }));
  const now = findAssignment(again, t.id)!.teamAudit!.at(-1)!.evidenceAcknowledged!;
  assert.notEqual(now.state, covered.state);
  // The audit identifies the state without keeping any of its content.
  assert.ok(!JSON.stringify(now).includes('2032'));
});

test('any later change to an affected certificate voids the acknowledgement; unrelated changes do not', () => {
  const { t, s, key } = sourced();
  const cred = usedCredential(s, t.id);
  const once = editCredential(s, cred, { expiryDate: '2031-01-01' });
  const token = evidenceNotice(once, t.id, key)!.token;
  for (const patch of [{ issuerName: 'Another issuer' }, { issuedDate: '2011-01-01' }, { title: 'Bachelor of Arts' }]) {
    assert.notEqual(evidenceNotice(editCredential(once, cred, patch), t.id, key)!.token, token, JSON.stringify(patch));
  }
  const revoked = editCredential(s, cred, { validity: 'revoked' });
  assert.notEqual(evidenceNotice(editCredential(revoked, cred, { expiryDate: '2033-01-01' }), t.id, key)!.token, evidenceNotice(revoked, t.id, key)!.token);
  const someoneElses = once.credentials.find((c) => c.ownerId !== 'aline')!.id;
  assert.equal(evidenceNotice(editCredential(once, someoneElses, { expiryDate: '2032-01-01' }), t.id, key)!.token, token);
  assert.equal(evidenceNotice(editCredential(once, cred, { notes: 'Holder note' }), t.id, key)!.token, token);
});

test('a later edit to an education certificate voids the acknowledgement', () => {
  const input = { kind: 'degree' as const, institutionName: 'University A', title: 'Master of Public Health', field: 'Public health', startDate: '2014-09', endDate: '2016-06', status: 'completed' as const, skills: [] };
  const fresh = createInitialDemoState();
  const added = addQualification({ ...fresh, passports: [...fresh.passports.filter((p) => p.ownerId !== 'jeanne'), { ...fresh.passports[0], id: 'pp-jeanne', ownerId: 'jeanne', status: 'active', visibility: 'public' }] }, input);
  assert.equal(added.errors, undefined);
  const id = added.nextState.passportDraft!.qualifications.at(-1)!.id;
  const t = team(1, 'jeanne', added.nextState);
  // The share response names stored credentials only, so the education entry is added to the grant here.
  const stored = getEvaluationState(t.state);
  t.state = { ...t.state, evaluation: { ...stored, candidateShares: stored.candidateShares.map((x) => (x.assignmentId === t.id ? { ...x, credentialIds: [...(x.credentialIds ?? []), id] } : x)) } };
  const first = t.matrix(t.state).roles[0].rows[0];
  if (first.evaluation) t.state = ok(evaluateTeamMember(t.state, 'buyer', t.id, first.member.key, 'Include education.'));
  const { s, key, criterion } = assessed(t);
  assert.ok(findAssignment(s, t.id)!.teamEvaluations!.at(-1)!.snapshot.items.some((i) => i.refId === id), 'the education entry is evidence');
  const base = { ...input, title: 'Master of Public Health (Epidemiology)' };
  const once = updateQualification(s, id, base).nextState;
  const { token } = evidenceNotice(once, t.id, key)!;
  for (const patch of [{ endDate: '2018-06' }, { startDate: '2010-01' }, { institutionName: 'University B' }, { kind: 'diploma' as const }]) {
    const twice = updateQualification(once, id, { ...base, ...patch }).nextState;
    const refused = recordTeamDecision(twice, 'buyer', t.id, key, criterion.id, { status: 'met', rationale: 'Degree held.', score: criterion.maxPoints, acknowledged: token });
    assert.equal(refused.error, 'evidence_acknowledgement_required', JSON.stringify(patch));
  }
  // Skills are not part of the certificate evidence.
  assert.equal(evidenceNotice(updateQualification(once, id, { ...base, skills: ['Surveys'] }).nextState, t.id, key)!.token, token);
});

test('a first edit to any stored field of a used certificate needs acknowledgement', () => {
  const { t, s, key, criterion } = sourced();
  const cred = usedCredential(s, t.id);
  assert.equal(evidenceNotice(s, t.id, key), null);
  for (const patch of [{ issuerName: 'Another issuer' }, { issuedDate: '2011-01-01' }, { authenticity: 'self_uploaded' as const }]) {
    const edited = editCredential(s, cred, patch);
    assert.equal(evidenceNotice(edited, t.id, key)?.superseded, 1, JSON.stringify(patch));
    assert.equal(evidenceNotice(edited, t.id)?.superseded, 1, JSON.stringify(patch));
    const refused = recordTeamDecision(edited, 'buyer', t.id, key, criterion.id, { status: 'met', rationale: 'Degree held.', score: criterion.maxPoints });
    assert.equal(refused.error, 'evidence_acknowledgement_required', JSON.stringify(patch));
  }
  // An evaluation saved before the evidence state was captured still compares what its snapshot holds.
  const legacy = structuredClone(s);
  for (const run of findAssignment(legacy, t.id)!.teamEvaluations!) delete run.evidenceSeen;
  assert.equal(evidenceNotice(legacy, t.id, key), null);
  assert.equal(evidenceNotice(editCredential(legacy, cred, { issuerName: 'Another issuer' }), t.id, key)?.superseded, 1);
  assert.equal(evidenceNotice(editCredential(legacy, cred, { issuedDate: '2011-01-01' }), t.id, key)?.superseded, 1);
  // Holder notes and another person's certificate are not this evidence.
  assert.equal(evidenceNotice(editCredential(s, cred, { notes: 'Holder note' }), t.id, key), null);
  assert.equal(evidenceNotice(editCredential(s, s.credentials.find((c) => c.ownerId !== 'aline')!.id, { issuerName: 'Else' }), t.id, key), null);
});

const degree = { kind: 'degree' as const, institutionName: 'Horizon Skills Institute', title: 'Master of Public Health', field: 'Public health', startDate: '2014-09', endDate: '2016-06', status: 'completed' as const, skills: [] };
const FILE = 'sample-degree-certificate.pdf (fictional)';

/** Jeanne evaluated on an education entry with a certificate file, plus a second entry with its own file that is not shared. */
const educated = (reviewed = false, method: 'document_review' | 'issuer_confirmation' = 'document_review') => {
  const fresh = createInitialDemoState();
  let s: DemoState = { ...fresh, passports: [...fresh.passports.filter((p) => p.ownerId !== 'jeanne'), { ...fresh.passports[0], id: 'pp-jeanne', ownerId: 'jeanne', status: 'active', visibility: 'public' }] };
  s = addQualification(s, degree).nextState;
  const id = s.passportDraft!.qualifications.at(-1)!.id;
  s = addQualification(s, { ...degree, title: 'Unshared course', kind: 'short_course' }).nextState;
  const other = s.passportDraft!.qualifications.at(-1)!.id;
  s = { ...s, passportDraft: { ...s.passportDraft!, qualifications: s.passportDraft!.qualifications.map((q) => (q.id === other ? { ...q, visibility: 'private' as const } : q)) } };
  for (const linkedId of [id, other]) {
    const added = addEvidence(s, { kind: 'certificate', name: 'Scan', fileLabel: FILE, linkedType: 'qualification', linkedId });
    assert.equal(added.errors, undefined);
    s = added.nextState;
  }
  if (reviewed) {
    const scan = s.passportDraft!.evidence.find((e) => e.linkedId === id)!.id;
    s = requestCertificateReview(s, scan, 'org-horizon').nextState;
    const done = recordCertificateReview(s, 'hr', s.passportDraft!.certificateReviews.at(-1)!.id, { method, outcome: 'confirmed', scope: 'Document checked.' });
    assert.equal(done.error, undefined);
    s = done.nextState;
  }
  const t = team(1, 'jeanne', s);
  const stored = getEvaluationState(t.state);
  t.state = { ...t.state, evaluation: { ...stored, candidateShares: stored.candidateShares.map((x) => (x.assignmentId === t.id ? { ...x, credentialIds: [...(x.credentialIds ?? []).filter((c) => c !== other), id] } : x)) } };
  const first = t.matrix(t.state).roles[0].rows[0];
  if (first.evaluation) t.state = ok(evaluateTeamMember(t.state, 'buyer', t.id, first.member.key, 'Include education.'));
  const a = assessed(t);
  const fileOf = (linkedId: string) => a.s.passportDraft!.evidence.find((e) => e.linkedId === linkedId)!.id;
  return { t, ...a, id, other, file: fileOf(id), otherFile: fileOf(other) };
};

const replace = (s: DemoState, evidenceId: string, linkedId: string, fileLabel: string, name = 'Scan') => {
  const r = replaceEvidence(s, evidenceId, { kind: 'certificate', name, fileLabel, linkedType: 'qualification', linkedId });
  assert.equal(r.errors, undefined);
  return r.nextState;
};

test('a first edit to an education institution, date or other field needs acknowledgement', () => {
  const { t, s, key, id } = educated();
  assert.equal(evidenceNotice(s, t.id, key), null);
  for (const patch of [{ institutionName: 'University B' }, { startDate: '2010-01' }, { endDate: '2018-06' }, { kind: 'diploma' as const }, { field: 'Epidemiology' }]) {
    assert.equal(evidenceNotice(updateQualification(s, id, { ...degree, ...patch }).nextState, t.id, key)?.superseded, 1, JSON.stringify(patch));
  }
  assert.equal(evidenceNotice(updateQualification(s, id, { ...degree, skills: ['Surveys'] }).nextState, t.id, key), null);
});

/** Everything a run keeps or a buyer can get out, none of which may describe an attached file. */
const outputs = (t: ReturnType<typeof team>, s: DemoState) => {
  const a = findAssignment(s, t.id)!;
  const csvOut = exportTeamMatrix(s, 'buyer', t.id, 'csv');
  assert.ok(csvOut.ok);
  return JSON.stringify([a.teamEvaluations, a.teamAudit, t.matrix(s), csvOut]);
};

const noFileData = (text: string, ...ids: string[]) => {
  for (const secret of ['sample-degree-certificate', 'second-scan', 'letter.pdf', 'letter-v2', 'SECRET-NAME', '"files"', ...ids]) {
    assert.ok(!text.includes(secret), secret);
  }
};

test('an attached file never enters the evidence set, its warnings or its outputs', () => {
  const { t, s, key, criterion, id, file, otherFile } = educated();
  noFileData(outputs(t, s), file, otherFile);
  for (const changed of [replace(s, file, id, 'second-scan.pdf'), replace(s, file, id, FILE, 'SECRET-NAME')]) {
    assert.equal(evidenceNotice(changed, t.id, key), null);
    assert.equal(evidenceNotice(changed, t.id), null);
    assert.equal(t.matrix(changed).roles[0].rows[0].changes.length, 0);
    const saved = ok(recordTeamDecision(changed, 'buyer', t.id, key, criterion.id, { status: 'met', rationale: 'Degree held.', score: criterion.maxPoints }));
    const again = ok(evaluateTeamMember(saved, 'buyer', t.id, key, 'Again.'));
    noFileData(outputs(t, again), file, otherFile);
  }
});

test('a private file change leaves an acknowledgement of permitted evidence valid', () => {
  const { t, s, key, criterion, id, file } = educated();
  const edited = updateQualification(s, id, { ...degree, institutionName: 'University B' }).nextState;
  const { token } = evidenceNotice(edited, t.id, key)!;
  const swapped = replace(edited, file, id, 'second-scan.pdf');
  assert.equal(evidenceNotice(swapped, t.id, key)!.token, token);
  ok(recordTeamDecision(swapped, 'buyer', t.id, key, criterion.id, { status: 'met', rationale: 'Degree held.', score: criterion.maxPoints, acknowledged: token }));
});

test('a private file never sets the standing of education evidence, so adding or removing one shows nothing', () => {
  const { t, s, key, id, file } = educated();
  const standing = (x: DemoState) => findAssignment(x, t.id)!.teamEvaluations!.at(-1)!.snapshot.items.find((i) => i.refId === id)!.verificationSource;
  assert.equal(standing(s), 'self_declared');
  for (const changed of [removeEvidence(s, file), addEvidence(s, { kind: 'certificate', name: 'Extra', fileLabel: 'extra.pdf', linkedType: 'qualification', linkedId: id }).nextState]) {
    assert.equal(evidenceNotice(changed, t.id, key), null);
    assert.equal(t.matrix(changed).roles[0].rows[0].changes.length, 0);
    assert.equal(standing(ok(evaluateTeamMember(changed, 'buyer', t.id, key, 'Again.'))), 'self_declared');
  }
});

test('a private letter behind a used work record can be replaced or removed without a trace', () => {
  const fresh = createInitialDemoState();
  const draft = { ...ensurePassportDraft(fresh).passportDraft!, ownerId: 'aline' as const, qualifications: [], certificateReviews: [] };
  const letter = (fileLabel: string) => ({ id: 'ev-ref', kind: 'reference_letter' as const, name: 'Letter', fileLabel, linkedType: 'work_record' as const, linkedId: 'wr-aline-cedar', visibility: 'private' as const, simulated: true as const, addedAt: '2026-01-01' });
  const t = team(1, 'aline', { ...fresh, passportDraft: { ...draft, evidence: [letter('letter.pdf')] } });
  const { s, key } = assessed(t);
  noFileData(outputs(t, s), 'ev-ref');
  for (const evidence of [[letter('letter-v2.pdf')], []]) {
    const changed = { ...s, passportDraft: { ...s.passportDraft!, evidence } };
    assert.equal(evidenceNotice(changed, t.id, key), null);
    noFileData(outputs(t, changed), 'ev-ref');
  }
});

test('a pending access request stays outside the evaluation', () => {
  const fresh = createInitialDemoState();
  const t = team(1, 'aline', { ...fresh, passports: [...fresh.passports.filter((p) => p.ownerId !== 'jeanne'), { ...fresh.passports[0], id: 'pp-jeanne', ownerId: 'jeanne', status: 'active', visibility: 'public' }] });
  const role = t.matrix(t.state).roles[0].role.id;
  const asked = ok(requestPassportAccess(t.state, 'buyer', t.id, 'jeanne', role));
  const row = t.matrix(asked).roles[0];
  assert.ok(row.awaiting.some((n) => n.includes('Jeanne')));
  assert.ok(!row.rows.some((r) => r.member.personId === 'jeanne'));
  assert.equal(addTeamMember(asked, 'buyer', t.id, role, 'jeanne').error, 'passport_access_required');
  const a = findAssignment(asked, t.id)!;
  assert.ok(!(a.teamEvaluations ?? []).some((r) => r.snapshot.items.some((i) => i.ownerPersonId === 'jeanne')));
});

/** As saved before the evidence state was captured. */
const withoutBaseline = (s: DemoState, id: string) => {
  const legacy = structuredClone(s);
  for (const run of findAssignment(legacy, id)!.teamEvaluations!) {
    delete run.evidenceSeen;
    delete run.evidenceRules;
  }
  return legacy;
};

test('an older run whose education evidence cannot be rebuilt must be reassessed, and nothing is lost', () => {
  const { t, s, key, id } = educated();
  const legacy = withoutBaseline(s, t.id);
  const kept = JSON.stringify(findAssignment(legacy, t.id));
  const row = t.matrix(legacy).roles[0].rows[0];
  assert.ok(row.changes.includes('baseline_unknown'));
  assert.equal(row.score, null);
  assert.ok(row.cells.every((c) => !c.result || !c.result.evidenceRefs.some((r) => r.refId === id)));
  const csvOut = exportTeamMatrix(legacy, 'buyer', t.id, 'csv');
  assert.ok(csvOut.ok && !csvOut.content!.includes('baseline_unknown'));
  assert.ok(!csvOut.content!.includes('changed: evaluate again'));
  const cell = row.cells[0].criterion;
  assert.equal(recordTeamDecision(legacy, 'buyer', t.id, key, cell.id, { status: 'met', rationale: 'Degree held.', score: cell.maxPoints }).error, 'reassessment_required');
  assert.equal(JSON.stringify(findAssignment(legacy, t.id)), kept);
  const again = ok(evaluateTeamMember(legacy, 'buyer', t.id, key, 'Older evaluation.'));
  assert.equal(t.matrix(again).roles[0].rows[0].changes.length, 0);
  assert.equal(findAssignment(again, t.id)!.teamEvaluations!.length, findAssignment(legacy, t.id)!.teamEvaluations!.length + 1);
});

test('an older run on stored certificates is rebuilt from its own snapshot, expiry date included', () => {
  const { t, s, key } = sourced();
  const legacy = withoutBaseline(s, t.id);
  assert.ok(!t.matrix(legacy).roles[0].rows[0].changes.includes('baseline_unknown'));
  assert.equal(evidenceNotice(legacy, t.id, key), null);
  assert.equal(evidenceNotice(editCredential(legacy, usedCredential(s, t.id), { expiryDate: '2031-01-01' }), t.id, key)?.superseded, 1);
});

test('file details saved by the earlier build are ignored and removed on load, keeping every evaluation', () => {
  const { t, s, key } = educated();
  const old = structuredClone(s);
  for (const run of findAssignment(old, t.id)!.teamEvaluations!) {
    for (const seen of Object.values(run.evidenceSeen!)) (seen as { files?: string[] }).files = ['["ev-old","certificate","SECRET-NAME.pdf",null]'];
  }
  assert.equal(evidenceNotice(old, t.id, key), null);
  const cleaned = withoutSavedFileDetails(old);
  assert.ok(!JSON.stringify(cleaned).includes('SECRET-NAME'));
  assert.deepEqual(findAssignment(cleaned, t.id), findAssignment(s, t.id));
});

test('an older run whose education standing came from a private file must be reassessed, without saying why', () => {
  const { t, s, id } = educated();
  const old = structuredClone(s);
  for (const run of findAssignment(old, t.id)!.teamEvaluations!) {
    delete run.evidenceRules;
    for (const item of run.snapshot.items) if (item.refId === id) item.verificationSource = 'document_supplied';
    unmarked(run.snapshot.items);
  }
  const row = t.matrix(old).roles[0].rows[0];
  assert.deepEqual(row.changes, ['earlier_rule']);
  assert.equal(row.score, null);
});

/** Snapshot items as saved before they recorded which standing rule captured them. */
const unmarked = (items: { fields: object }[]) => items.forEach((i) => delete (i.fields as { standingRule?: number }).standingRule);

/** As saved while an attached file alone made an education entry "Document supplied". */
const underOldRule = (s: DemoState, id: string, refId: string, keepBaseline = true) => {
  const old = structuredClone(s);
  for (const run of findAssignment(old, id)!.teamEvaluations!) {
    delete run.evidenceRules;
    if (!keepBaseline) delete run.evidenceSeen;
    run.standingSeen![refId] = 'document_supplied:current';
    for (const item of run.snapshot.items) if (item.refId === refId) item.verificationSource = 'document_supplied';
    unmarked(run.snapshot.items);
  }
  return old;
};

test('a change of rule alone holds an older run but is never reported as a change to the evidence', () => {
  const { t, s, key, criterion, id, file } = educated();
  const old = underOldRule(s, t.id, id);
  // Whether the private file is still there makes no difference to anything shown.
  for (const state of [old, removeEvidence(old, file)]) {
    assert.deepEqual(t.matrix(state).roles[0].rows[0].changes, ['earlier_rule']);
    assert.equal(evidenceNotice(state, t.id, key), null);
    assert.equal(evidenceNotice(state, t.id), null);
    const csvOut = exportTeamMatrix(state, 'buyer', t.id, 'csv');
    assert.ok(csvOut.ok && csvOut.content!.includes('earlier evidence rule'));
    assert.ok(!/evidence changed|changed: evaluate again/.test(csvOut.content!));
  }
  const again = ok(evaluateTeamMember(old, 'buyer', t.id, key, 'Earlier rule.'));
  assert.equal(t.matrix(again).roles[0].rows[0].changes.length, 0);
  assert.equal(evidenceNotice(again, t.id, key), null);
  const saved = ok(recordTeamDecision(again, 'buyer', t.id, key, criterion.id, { status: 'met', rationale: 'Degree held.', score: criterion.maxPoints }));
  assert.equal(findAssignment(saved, t.id)!.teamAudit!.at(-1)!.evidenceAcknowledged, undefined);
});

test('an older run without its captured state says both that it cannot be checked and that the rule changed', () => {
  const { t, s, key, id } = educated();
  const old = underOldRule(s, t.id, id, false);
  assert.deepEqual(t.matrix(old).roles[0].rows[0].changes, ['baseline_unknown', 'earlier_rule']);
  assert.equal(evidenceNotice(old, t.id, key), null);
});

test('a real change to permitted education evidence still warns on an older run', () => {
  const { t, s, key, id } = educated();
  const old = underOldRule(s, t.id, id);
  assert.equal(evidenceNotice(updateQualification(old, id, { ...degree, institutionName: 'University B' }).nextState, t.id, key)?.superseded, 1);
  assert.equal(evidenceNotice(updateQualification(old, id, { ...degree, status: 'in_progress', endDate: '' }).nextState, t.id, key)?.superseded, 1);
});

test('losing a confirmed review is a real loss of standing, when the run was saved under the current rule', () => {
  const { t, s, key, criterion, id, file } = educated(true);
  assert.equal(findAssignment(s, t.id)!.teamEvaluations!.at(-1)!.snapshot.items.find((i) => i.refId === id)!.verificationSource, 'document_supplied');
  // A run saved by the previous build marks itself but not its items.
  const previousBuild = structuredClone(s);
  for (const run of findAssignment(previousBuild, t.id)!.teamEvaluations!) unmarked(run.snapshot.items);
  for (const state of [s, previousBuild]) {
    assert.equal(t.matrix(state).roles[0].rows[0].changes.length, 0);
    const gone = removeEvidence(state, file);
    assert.equal(evidenceNotice(gone, t.id, key)?.superseded, 1);
    assert.ok(t.matrix(gone).roles[0].rows[0].changes.some((c) => c.includes('Bachelor') || c.includes('Public Health')));
    assert.ok(!t.matrix(gone).roles[0].rows[0].changes.includes('earlier_rule'));
    assert.equal(recordTeamDecision(gone, 'buyer', t.id, key, criterion.id, { status: 'met', rationale: 'Degree held.', score: criterion.maxPoints }).error, 'evidence_acknowledgement_required');
  }
});

/** An older run with a review confirmed at some point and since lost: nothing says which came first. */
const unknownHistory = () => {
  const base = educated(true);
  const old = underOldRule(base.s, base.t.id, base.id);
  return { ...base, old: removeEvidence(old, base.file) };
};

test('an older run whose review history cannot be ordered is held without claiming anything changed', () => {
  const { t, old, key, criterion, file, otherFile } = unknownHistory();
  const row = t.matrix(old).roles[0].rows[0];
  assert.deepEqual(row.changes, ['history_unknown']);
  assert.equal(row.score, null);
  assert.equal(evidenceNotice(old, t.id, key), null);
  assert.equal(evidenceNotice(old, t.id), null);
  const csvOut = exportTeamMatrix(old, 'buyer', t.id, 'csv');
  assert.ok(csvOut.ok && csvOut.content!.includes('review status cannot be confirmed'));
  assert.ok(!/evidence changed|changed: evaluate again|earlier evidence rule|withdrawn|superseded/.test(csvOut.content!));
  const input = { status: 'met' as const, rationale: 'Degree held.', score: criterion.maxPoints };
  assert.equal(recordTeamDecision(old, 'buyer', t.id, key, criterion.id, input).error, 'reassessment_required');
  noFileData(outputs(t, old), file, otherFile);
  const again = ok(evaluateTeamMember(old, 'buyer', t.id, key, 'Older evaluation.'));
  assert.equal(t.matrix(again).roles[0].rows[0].changes.length, 0);
  const saved = ok(recordTeamDecision(again, 'buyer', t.id, key, criterion.id, input));
  assert.equal(findAssignment(saved, t.id)!.teamAudit!.at(-1)!.evidenceAcknowledged, undefined);
});

test('changing the requirements does not drop the unconfirmed-history hold', () => {
  const { t, old } = unknownHistory();
  let s = ok(amendTeamRequirements(old, 'buyer', t.id));
  s = ok(approveTeamRequirements(s, 'buyer', t.id, { complianceOnly: true, amendmentReason: 'Clarified' }));
  const row = t.matrix(s).roles[0].rows[0];
  assert.equal(row.stale, true);
  assert.ok(row.changes.includes('history_unknown'));
  const csvOut = exportTeamMatrix(s, 'buyer', t.id, 'csv');
  assert.ok(csvOut.ok && !/(?<!requirements )changed: evaluate again/.test(csvOut.content!));
  const m = getTeamMatrix(s, 'buyer', t.id);
  assert.ok(m.authorized);
  assert.deepEqual(outstandingItems(m).filter((i) => i.memberKey === row.member.key).map((i) => i.kind), ['unknown_history']);
});

test('an older bid with unordered review history holds approval with its own reason', () => {
  const { state, assignmentId, submissionId, key, file } = oldBid(true);
  const lost = removeEvidence(state, file);
  assert.deepEqual(detectEvidenceChanges(lost, submissionId).map((c) => [c.unproven, c.holdsApproval]), [['history', true]]);
  assert.equal(evidenceNotice(lost, assignmentId), null);
  const made = createReportDraft(lost, 'buyer', assignmentId);
  assert.equal(made.error, undefined);
  const e = getEvaluationState(made.nextState);
  const ready: DemoState = { ...made.nextState, evaluation: { ...e, assignments: e.assignments.map((a) => (a.id === assignmentId ? { ...a, status: 'approval' as const, decisions: [{} as never] } : a)) } };
  assert.equal(approveReport(ready, 'buyer-approver', e.reports.at(-1)!.id).error, 'unconfirmed_history_reassessment_required');
  const review = getInstitutionalEvidenceReview(lost, 'buyer', assignmentId, { submissionId, subjectId: key.split(':')[1], roleId: getEvaluationState(lost).submissions.find((x) => x.id === submissionId)!.nominees[0].roleId });
  assert.ok(review.authorized);
  assert.deepEqual([review.evidenceChangeCount, review.earlierRuleCount, review.unknownHistoryCount], [0, 0, 1]);
});

test('a bid captured under the current rule still reports a lost review as a real change', () => {
  const { state, submissionId, file } = oldBid(true, true);
  assert.deepEqual(detectEvidenceChanges(removeEvidence(state, file), submissionId).map((c) => [c.unproven, c.holdsApproval]), [[undefined, true]]);
});

const conflictFree = (s: DemoState, assignmentId: string) => {
  const declared = declareConflict(s, 'buyer', assignmentId, false, '');
  return declared.error ? s : declared.nextState;
};

/** A seeded bid whose first nominee is Jeanne, sent with an education entry under the old rule. */
const oldBid = (reviewed = false, currentRule = false, method?: 'issuer_confirmation') => {
  const base = educated(reviewed, method);
  const assignmentId = 'asg-glpa-feasibility';
  const s = base.s;
  const e = getEvaluationState(s);
  const submission = e.submissions.filter((x) => x.assignmentId === assignmentId).at(-1)!;
  const nominee = submission.nominees[0];
  const held = base.s.evaluation!.assignments.find((a) => a.id === base.t.id)!.teamEvaluations!.at(-1)!.snapshot.items.find((i) => i.refId === base.id)!;
  const item = { ...structuredClone(held), key: `${nominee.id}:credential:${base.id}`, verificationSource: 'document_supplied' as const };
  if (!currentRule) unmarked([item]);
  const next = { ...submission, nominees: submission.nominees.map((n) => (n.id === nominee.id ? { ...n, personId: 'jeanne' as const, hasWorkPassport: true } : n)), snapshot: { ...submission.snapshot, items: [item] } };
  // The education entry is on her public passport, which is how the bid was allowed to read it.
  const state: DemoState = {
    ...s,
    passports: [...s.passports.filter((p) => p.ownerId !== 'jeanne'), { ...s.passports[0], id: 'pp-jeanne', ownerId: 'jeanne', status: 'active', visibility: 'public' }],
    passportDraft: { ...s.passportDraft!, qualifications: s.passportDraft!.qualifications.map((q) => ({ ...q, visibility: 'public' as const })) },
    evaluation: { ...e, submissions: e.submissions.map((x) => (x.id === submission.id ? next : x)) },
  };
  return { ...base, state, assignmentId, submissionId: submission.id, key: `${submission.id}:${nominee.id}` };
};

test('an older submitted bid: the rule change is marked as such, and a real removal is still a removal', () => {
  const { state, assignmentId, submissionId, key, id, file } = oldBid();
  for (const s of [state, removeEvidence(state, file)]) {
    assert.deepEqual(detectEvidenceChanges(s, submissionId).map((c) => [c.recordId, c.unproven, c.holdsApproval]), [[id, 'rule', true]]);
    assert.equal(evidenceNotice(s, assignmentId), null);
    const run = ok(evaluateTeamMember(conflictFree(s, assignmentId), 'buyer', assignmentId, key));
    assert.equal(evidenceNotice(run, assignmentId), null);
    const m = getTeamMatrix(run, 'buyer', assignmentId, submissionId);
    assert.ok(m.authorized);
    assert.equal(m.roles.flatMap((r) => r.rows).find((r) => r.member.key === key)!.changes.length, 0);
  }
  const hidden = { ...state, passportDraft: { ...state.passportDraft!, qualifications: state.passportDraft!.qualifications.filter((q) => q.id !== id) } };
  assert.deepEqual(detectEvidenceChanges(hidden, submissionId).map((c) => [c.newSummary, c.unproven]), [['No longer shared', undefined]]);
  assert.equal(evidenceNotice(hidden, assignmentId)?.withdrawn, 1);
});

test('report approval held only by the rule change does not say the evidence changed', () => {
  const { state, assignmentId } = oldBid();
  const made = createReportDraft(state, 'buyer', assignmentId);
  assert.equal(made.error, undefined);
  const e = getEvaluationState(made.nextState);
  const ready: DemoState = { ...made.nextState, evaluation: { ...e, assignments: e.assignments.map((a) => (a.id === assignmentId ? { ...a, status: 'approval' as const, decisions: [{} as never] } : a)) } };
  assert.equal(approveReport(ready, 'buyer-approver', e.reports.at(-1)!.id).error, 'earlier_evidence_rule_reassessment_required');
  const nominee = e.submissions.filter((x) => x.assignmentId === assignmentId).flatMap((x) => x.nominees.map((n) => ({ key: `${x.id}:${n.id}`, n }))).find((x) => x.n.personId === 'jeanne')!;
  const declared = conflictFree(ready, assignmentId);
  const reassessed = ok(evaluateTeamMember(declared, 'buyer', assignmentId, nominee.key));
  const redrafted = createReportDraft({ ...reassessed, evaluation: { ...getEvaluationState(reassessed), assignments: getEvaluationState(reassessed).assignments.map((a) => (a.id === assignmentId ? { ...a, status: 'evaluation' as const } : a)) } }, 'buyer', assignmentId);
  assert.equal(redrafted.error, undefined);
  const again = getEvaluationState(redrafted.nextState);
  const readyAgain: DemoState = { ...redrafted.nextState, evaluation: { ...again, assignments: again.assignments.map((a) => (a.id === assignmentId ? { ...a, status: 'approval' as const, decisions: [{} as never] } : a)) } };
  const result = approveReport(readyAgain, 'buyer-approver', again.reports.at(-1)!.id).error;
  assert.notEqual(result, 'earlier_evidence_rule_reassessment_required');
  assert.notEqual(result, 'evidence_changed_reassessment_required');
});

test('a draft made before a rule-only reassessment has to be made again before approval', () => {
  const { state, assignmentId } = oldBid();
  const made = createReportDraft(state, 'buyer', assignmentId);
  const e = getEvaluationState(made.nextState);
  const ready: DemoState = { ...made.nextState, evaluation: { ...e, assignments: e.assignments.map((a) => (a.id === assignmentId ? { ...a, status: 'approval' as const, decisions: [{} as never] } : a)) } };
  const nominee = e.submissions.filter((x) => x.assignmentId === assignmentId).flatMap((x) => x.nominees.map((n) => ({ key: `${x.id}:${n.id}`, n }))).find((x) => x.n.personId === 'jeanne')!;
  const reassessed = ok(evaluateTeamMember(conflictFree(ready, assignmentId), 'buyer', assignmentId, nominee.key));
  assert.equal(approveReport(reassessed, 'buyer-approver', e.reports.at(-1)!.id).error, 'report_outdated');
});

test('a holder edit on an older run is listed as a change, not explained away as the rule', () => {
  const { t, s, id } = educated();
  const edited = updateQualification(underOldRule(s, t.id, id), id, { ...degree, startDate: '2011-09' }).nextState;
  const changes = t.matrix(edited).roles[0].rows[0].changes;
  assert.ok(changes.some((c) => c.includes('Public Health')));
  assert.ok(!changes.includes('earlier_rule'));
});

test('recapturing a shortlist entry does not count a rule-only difference as a change', () => {
  const { t, s, id } = educated();
  const old = structuredClone(s);
  const assignment = findAssignment(old, t.id)!;
  // Only non-procurement assignments recapture a shortlist entry this way.
  assignment.workspaceType = 'organisation' as never;
  for (const entry of assignment.shortlist!) for (const item of entry.snapshot.items) if (item.refId === id) item.verificationSource = 'document_supplied';
  const done = reassessInstitutionalShortlistSnapshot(old, 'buyer', t.id, assignment.shortlist!.at(-1)!.id);
  assert.equal(done.error, undefined);
  assert.equal((done.data as { changeCount: number }).changeCount, 0);
});

test('a panel assessment on an older bid waits for reassessment, and one made under the old rule stays out of new reports', () => {
  const { state, assignmentId, submissionId, key } = oldBid();
  const e = getEvaluationState(state);
  const assignment = findAssignment(state, assignmentId)!;
  const criterion = assignment.rubricVersions.at(-1)!.criteria.find((c) => c.roleId === e.submissions.find((x) => x.id === submissionId)!.nominees[0].roleId && c.category === 'qualification')!;
  const open: DemoState = { ...state, evaluation: { ...e, assignments: e.assignments.map((a) => (a.id === assignmentId ? { ...a, status: 'evaluation' as const } : a)) } };
  const input = { assignmentId, submissionId, subjectId: key.split(':')[1], criterionId: criterion.id, status: 'met' as const, rationale: 'OLD-BASIS' };
  const declared = conflictFree(open, assignmentId);
  assert.equal(recordAssessment(declared, 'buyer', input).error, 'reassessment_required');
  const reassessed = ok(evaluateTeamMember(declared, 'buyer', assignmentId, key));
  const saved = ok(recordAssessment(reassessed, 'buyer', input));
  // As stored before the upgrade: the standing seen was the old one.
  const stored = structuredClone(saved);
  const made = stored.evaluation!.assessments.at(-1)!;
  made.standingSeen = Object.fromEntries(Object.keys(made.standingSeen!).map((id) => [id, 'document_supplied:current']));
  assert.ok(!JSON.stringify(getEvaluationState(ok(createReportDraft(stored, 'buyer', assignmentId))).reports.at(-1)).includes('OLD-BASIS'));
});

test('a draft made before a shortlist entry was reassessed under the new rule has to be made again', () => {
  const { t, s, key, id } = educated();
  const old = underOldRule(s, t.id, id);
  // An entry captured under the old rule; team entries otherwise carry no items of their own.
  const captured = findAssignment(old, t.id)!.teamEvaluations!.at(-1)!.snapshot.items.find((i) => i.refId === id)!;
  findAssignment(old, t.id)!.shortlist!.at(-1)!.snapshot.items.push({ ...captured });
  let withApprover = ok(assignPanelMember(old, 'buyer', t.id, 'buyer-approver', 'approver'));
  withApprover = ok(declareConflict(withApprover, 'buyer-approver', t.id, false, ''));
  const made = createReportDraft(withApprover, 'buyer', t.id);
  assert.equal(made.error, undefined);
  const again = ok(evaluateTeamMember(made.nextState, 'buyer', t.id, key, 'Earlier rule.'));
  const e = getEvaluationState(again);
  const ready: DemoState = { ...again, evaluation: { ...e, assignments: e.assignments.map((a) => (a.id === t.id ? { ...a, status: 'approval' as const, decisions: [{} as never] } : a)) } };
  assert.equal(approveReport(ready, 'buyer-approver', e.reports.at(-1)!.id).error, 'report_outdated');
});

test('text about the whole bid waits until every older nominee has been evaluated again', () => {
  const { state, assignmentId, submissionId, key } = oldBid();
  const e = getEvaluationState(state);
  const criterion = findAssignment(state, assignmentId)!.rubricVersions.at(-1)!.criteria[0];
  const open: DemoState = { ...state, evaluation: { ...e, assignments: e.assignments.map((a) => (a.id === assignmentId ? { ...a, status: 'evaluation' as const } : a)) } };
  const input = { assignmentId, submissionId, subjectId: 'firm', criterionId: criterion.id, status: 'met' as const, rationale: 'Firm text.' };
  const declared = conflictFree(open, assignmentId);
  assert.equal(recordAssessment(declared, 'buyer', input).error, 'reassessment_required');
  assert.equal(recordAssessment(ok(evaluateTeamMember(declared, 'buyer', assignmentId, key)), 'buyer', input).error, undefined);
});

test('an institutional shortlist assessment on an older entry waits for reassessment', () => {
  const { t, s, key, criterion, id } = educated();
  const old = underOldRule(s, t.id, id);
  const assignment = findAssignment(old, t.id)!;
  const captured = assignment.teamEvaluations!.at(-1)!.snapshot.items.find((i) => i.refId === id)!;
  assignment.shortlist!.at(-1)!.snapshot.items.push({ ...captured });
  assignment.workspaceType = 'organisation' as never;
  assignment.status = 'evaluation';
  const input = { assignmentId: t.id, subjectId: 'jeanne', criterionId: criterion.id, status: 'met' as const, rationale: 'Held.' };
  assert.equal(recordInstitutionalAssessment(old, 'buyer', input).error, 'reassessment_required');
  const again = ok(evaluateTeamMember(old, 'buyer', t.id, key, 'Earlier rule.'));
  assert.notEqual(recordInstitutionalAssessment(again, 'buyer', input).error, 'reassessment_required');
});

test('a person shortlisted twice is held while either older entry awaits reassessment', () => {
  const { t, s, criterion, id } = educated();
  const old = underOldRule(s, t.id, id);
  const assignment = findAssignment(old, t.id)!;
  const captured = assignment.teamEvaluations!.at(-1)!.snapshot.items.find((i) => i.refId === id)!;
  const first = assignment.shortlist!.at(-1)!;
  assignment.shortlist!.push({ ...structuredClone(first), id: `${first.id}-second`, snapshot: { ...structuredClone(first.snapshot), items: [{ ...captured }] } });
  assignment.workspaceType = 'organisation' as never;
  assignment.status = 'evaluation';
  const input = { assignmentId: t.id, subjectId: 'jeanne', criterionId: criterion.id, status: 'met' as const, rationale: 'Held.' };
  assert.equal(recordInstitutionalAssessment(old, 'buyer', input).error, 'reassessment_required');
});

test('a review lost after the new baseline is a real change, on an older bid and an older entry alike', () => {
  const { state, assignmentId, submissionId, key, file } = oldBid(true);
  const baseline = ok(evaluateTeamMember(conflictFree(state, assignmentId), 'buyer', assignmentId, key, 'Older bid.'));
  const lost = removeEvidence(baseline, file);
  assert.deepEqual(detectEvidenceChanges(lost, submissionId).map((c) => [c.unproven, c.holdsApproval]), [[undefined, true]]);
  const made = createReportDraft(lost, 'buyer', assignmentId);
  assert.equal(made.error, undefined);
  const e = getEvaluationState(made.nextState);
  const ready: DemoState = { ...made.nextState, evaluation: { ...e, assignments: e.assignments.map((a) => (a.id === assignmentId ? { ...a, status: 'approval' as const, decisions: [{} as never] } : a)) } };
  assert.equal(approveReport(ready, 'buyer-approver', e.reports.at(-1)!.id).error, 'evidence_changed_reassessment_required');

  const team = educated(true);
  const old = underOldRule(team.s, team.t.id, team.id);
  const captured = findAssignment(old, team.t.id)!.teamEvaluations!.at(-1)!.snapshot.items.find((i) => i.refId === team.id)!;
  findAssignment(old, team.t.id)!.shortlist!.at(-1)!.snapshot.items.push({ ...captured });
  const again = ok(evaluateTeamMember(old, 'buyer', team.t.id, team.key, 'Older entry.'));
  const entry = findAssignment(removeEvidence(again, team.file), team.t.id)!.shortlist!.at(-1)!;
  assert.deepEqual(detectShortlistEvidenceChanges(removeEvidence(again, team.file), entry).map((c) => c.unproven), [undefined]);
});

test('an issuer confirmation seen by the new baseline and then lost is a real change', () => {
  const { state, assignmentId, submissionId, key, file } = oldBid(true, false, 'issuer_confirmation');
  // It would have read "independently confirmed" then, so it cannot have been behind this snapshot.
  assert.deepEqual(detectEvidenceChanges(removeEvidence(state, file), submissionId).map((c) => c.unproven), ['rule']);
  const declared = conflictFree(state, assignmentId);
  const baseline = ok(evaluateTeamMember(declared, 'buyer', assignmentId, key, 'Older bid.', evidenceNotice(declared, assignmentId, key)!.token));
  const lost = removeEvidence(baseline, file);
  assert.deepEqual(detectEvidenceChanges(lost, submissionId).map((c) => [c.unproven, c.holdsApproval]), [[undefined, true]]);
  const made = createReportDraft(lost, 'buyer', assignmentId);
  const e = getEvaluationState(made.nextState);
  const ready: DemoState = { ...made.nextState, evaluation: { ...e, assignments: e.assignments.map((a) => (a.id === assignmentId ? { ...a, status: 'approval' as const, decisions: [{} as never] } : a)) } };
  assert.equal(approveReport(ready, 'buyer-approver', e.reports.at(-1)!.id).error, 'evidence_changed_reassessment_required');
});

test('editing only the issuer or issue date of a used certificate makes the evaluation stale', () => {
  const t = team();
  const { s } = assessed(t);
  const row = (state: DemoState) => t.matrix(state).roles[0].rows[0];
  for (const patch of [{ issuerName: 'Another issuer' }, { issuedDate: '2001-01-01' }]) {
    const edited = { ...s, credentials: s.credentials.map((c) => (c.ownerId === 'aline' ? { ...c, ...patch } : c)) };
    assert.ok(row(edited).changes.length, Object.keys(patch)[0]);
    assert.ok(outstandingItems(t.matrix(edited)).some((i) => i.kind === 'reassess'), 'approval waits');
  }
});

test('report detail stays closed for history about a person no longer listed in the report', () => {
  const t = team();
  const first = assessed(t);
  let s = ok(assignPanelMember(first.s, 'buyer', t.id, 'buyer-approver', 'approver'));
  s = ok(declareConflict(s, 'buyer-approver', t.id, false, ''));
  s = ok(approveTeamEvaluation(s, 'buyer-approver', t.id, 'NOTE', undefined, evidenceNotice(s, t.id)?.token));
  // As approved after that person had been removed from the team: their evidence is only a dependency.
  const without: DemoState = {
    ...s,
    evaluation: { ...getEvaluationState(s), assignments: getEvaluationState(s).assignments.map((a) => (a.id === t.id ? { ...a, teamReports: a.teamReports!.map((r) => ({ ...r, people: [] })) } : a)) },
  };
  assert.equal(readApprovedReport(without, 'buyer', t.id, 1)!.restricted, false);
  const gone = ok(respondToTeamShare(without, 'aline', t.shares[0], 'revoked'));
  const read = readApprovedReport(gone, 'buyer', t.id, 1)!;
  assert.equal(read.restricted, true);
  assert.ok(!JSON.stringify(read).includes('SENTINEL-WHY'));
});

test('a submitted nominee with an unanswered request by name contributes no Passport evidence', () => {
  const s = createInitialDemoState();
  const e = getEvaluationState(s);
  const submission = e.submissions.find((x) => x.assignmentId === 'asg-glpa-feasibility' && x.snapshot.items.some((i) => i.evidenceType === 'work_passport_record'))!;
  const item = submission.snapshot.items.find((i) => i.evidenceType === 'work_passport_record')!;
  const nominee = submission.nominees.find((n) => item.key.startsWith(`${n.id}:`))!;
  const asked: DemoState = {
    ...s,
    evaluation: { ...e, candidateShares: [...e.candidateShares, { id: 'ask', assignmentId: submission.assignmentId, personId: nominee.personId!, roleId: nominee.roleId, status: 'requested', requestedAt: s.currentReferenceDate, recordIds: [], credentialIds: [] } as never] },
  };
  assert.deepEqual(getNomineeEvidence(asked, submission.assignmentId, nominee).records, []);
  assert.deepEqual(submittedItemsAsNow(asked, submission.assignmentId, nominee, submission.snapshot.items.filter((i) => i.key.startsWith(`${nominee.id}:`))).filter((i) => i.ownerPersonId === nominee.personId && (i.evidenceType === 'work_passport_record' || i.evidenceType === 'credential')), []);
  assert.ok(submittedItemsAsNow(asked, submission.assignmentId, nominee, submission.snapshot.items.filter((i) => i.key.startsWith(`${nominee.id}:`))).some((i) => i.evidenceType === 'submission_document') === submission.snapshot.items.some((i) => i.key.startsWith(`${nominee.id}:`) && i.evidenceType === 'submission_document'), 'bid documents stay');
  assert.ok(detectEvidenceChanges(asked, submission.id).some((c) => c.key === item.key && c.newSummary === 'No longer shared'));
  assert.deepEqual(getEvaluationState(asked).submissions, e.submissions, 'the stored bid is untouched');
});

test('a submitted nominee who declines takes their Passport results out of the matrix and export', () => {
  let s = createInitialDemoState();
  const id = 'asg-glpa-feasibility';
  s = ok(declareConflict(s, 'buyer', id, false, ''));
  const rows = (x: DemoState) => {
    const m = getTeamMatrix(x, 'buyer', id);
    assert.ok(m.authorized);
    return m.roles.flatMap((r) => r.rows);
  };
  const first = rows(s).find((r) => r.member.submitted && r.member.personId)!;
  s = ok(evaluateTeamMember(s, 'buyer', id, first.member.key));
  const row = (x: DemoState) => rows(x).find((r) => r.member.key === first.member.key)!;
  const used = row(s).cells.find((c) => c.result?.evidenceRefs.some((r) => s.workRecords.some((w) => w.id === r.refId)))!;
  s = ok(recordTeamDecision(s, 'buyer', id, first.member.key, used.criterion.id, { status: 'met', rationale: 'SENTINEL-WHY', score: used.criterion.maxPoints }));
  const passportRefs = row(s).evaluation!.snapshot.items.filter((i) => i.evidenceType === 'work_passport_record' || i.evidenceType === 'credential').map((i) => i.refId);
  assert.ok(passportRefs.length, 'the fixture nominee has Passport evidence');
  const e = getEvaluationState(s);
  const declined: DemoState = {
    ...s,
    evaluation: { ...e, candidateShares: [...e.candidateShares, { id: 'no', assignmentId: id, personId: first.member.personId!, roleId: first.member.roleId, status: 'declined', requestedAt: s.currentReferenceDate, recordIds: [], credentialIds: [] } as never] },
  };
  const after = row(declined);
  const shown = after.cells.flatMap((c) => c.evidence.map((x) => x.refId));
  assert.deepEqual(shown.filter((r) => passportRefs.includes(r)), []);
  assert.ok(after.changes.length);
  const cell = after.cells.find((c) => c.criterion.id === used.criterion.id)!;
  assert.equal(cell.result, undefined);
  assert.equal(cell.decision, undefined);
  assert.equal(after.score, null);
  const file = exportTeamMatrix(declined, 'buyer', id, 'csv');
  assert.ok(file.ok && !file.content!.includes('SENTINEL-WHY'));
});
