import test from 'node:test';
import type { AssignmentRecord } from '../evaluationTypes';
import assert from 'node:assert/strict';
import {
  evidenceNotice,
  addManualDocumentText,
  addWorkRecord,
  approvalBlock,
  approveTeamRequirements,
  createInitialDemoState,
  createTeamEvaluation,
  detectEvidenceChanges,
  draftTeamRequirements,
  evaluateTeamMember,
  expireOrRevokeAttestation,
  createReportDraft,
  approveReport,
  projectEvaluationAssignment,
  projectBidExercise,
  previewReport,
  exportEvaluationReport,
  issueOrgRecordOffer,
  exportTeamReport,
  findAssignment,
  getCandidateDashboard,
  getEvaluationState,
  getTeamMatrix,
  hasOrgVerificationAuthority,
  inviteVerifier,
  orgRespondToSharedRecord,
  recordTeamDecision,
  recordTrust,
  requestPassportAccess,
  respondToTeamShare,
  respondToVerificationInvitation,
  saveTeamDraft,
  setMemberAccess,
  summariseTeamMatrix,
  toggleRepAuthority,
  type DemoState,
  type EvaluationResult,
  type WorkRecordInput,
} from '../index';
import { independentConfirmations } from '../contribution';
import { reconcileAuthority } from '../orgAuthority';

const ok = (r: EvaluationResult): DemoState => {
  assert.equal(r.error, undefined);
  return r.nextState;
};

const input: WorkRecordInput = {
  engagementType: 'consultancy',
  organisationName: 'Test Org',
  roleTitle: 'Programme Adviser',
  startDate: '2018-01',
  endDate: '2021-12',
  isOngoing: false,
  location: 'Kigali',
  country: 'Rwanda',
  sector: 'Health',
  description: 'communications work',
  skills: ['planning'],
  visibility: 'public',
  contributionRole: 'lead',
  contributionDescription: 'SENTINEL-CONTRIBUTION',
} as WorkRecordInput;

/** A record of Aline's with an unanswered invitation to Samuel. */
const invited = (sourceType: 'supervisor_client' | 'peer' | 'organisation' = 'supervisor_client', patch: Partial<WorkRecordInput> = {}) => {
  const start = createInitialDemoState();
  const known = new Set(start.workRecords.map((r) => r.id));
  let state = addWorkRecord(start, 'aline', { ...input, ...patch });
  const record = state.workRecords.find((r) => !known.has(r.id))!;
  state = inviteVerifier(state, { recordId: record.id, invitedById: 'aline', intendedVerifierId: 'samuel', sourceType, relationshipLabel: 'Client', relationship: 'client', scopeFields: ['roleTitle', 'dates', 'contributionRoles'], expiresAt: '2027-03-01' });
  const invitation = state.invitations.find((i) => !start.invitations.some((x) => x.id === i.id))!.id;
  return { state, record, invitation };
};
const recordIn = (s: DemoState, id: string) => s.workRecords.find((r) => r.id === id)!;
const answer = (t: ReturnType<typeof invited>, affirmation?: 'supervisor' | 'client' | 'colleague', state = t.state) =>
  respondToVerificationInvitation(state, t.invitation, 'samuel', 'confirmed', undefined, { affirmation });

test('the holder choosing supervisor or client proves nothing until the verifier affirms it', () => {
  const t = invited();
  assert.equal(answer(t).errorKey, 'error.affirmRelationship');
  const affirmed = answer(t, 'supervisor').nextState;
  assert.equal(independentConfirmations(affirmed, recordIn(affirmed, t.record.id)).length, 1);
  assert.equal(affirmed.attestations[0].affirmedRelationship, 'supervisor');
  const colleague = answer(t, 'colleague').nextState;
  assert.equal(colleague.attestations[0].sourceType, 'peer');
  assert.equal(recordTrust(colleague, t.record.id), 'peer_confirmed');
  const legacy = { ...affirmed, attestations: affirmed.attestations.map((a) => ({ ...a, affirmedRelationship: undefined })) };
  assert.equal(independentConfirmations(legacy, recordIn(legacy, t.record.id)).length, 0);
  assert.notEqual(recordTrust(legacy, t.record.id), 'supervisor_confirmed');
});

test('an owner cannot answer for their own record', () => {
  const t = invited();
  const own = { ...t.state, invitations: t.state.invitations.map((i) => (i.id === t.invitation ? { ...i, intendedVerifierId: 'aline' as const } : i)) };
  assert.equal(respondToVerificationInvitation(own, t.invitation, 'aline', 'confirmed', undefined, { affirmation: 'client' }).errorKey, 'error.ownRecord');
});

test('a suspended representative cannot answer an earlier invitation, and restoring revives nothing', () => {
  const t = invited('organisation', { organisationId: 'org-cedar', organisationName: 'Cedar Bridge Communications' });
  const confirmed = answer(t).nextState;
  assert.equal(recordTrust(confirmed, t.record.id), 'organisation_confirmed');

  const suspended = toggleRepAuthority(confirmed, 'org-cedar', 'samuel', 'suspended');
  assert.equal(recordTrust(suspended, t.record.id), 'self_declared');
  const restored = toggleRepAuthority(suspended, 'org-cedar', 'samuel', 'active');
  assert.equal(recordTrust(restored, t.record.id), 'self_declared');
  assert.equal(restored.attestations.length, confirmed.attestations.length, 'history is kept');

  const pendingSuspended = toggleRepAuthority(t.state, 'org-cedar', 'samuel', 'suspended');
  assert.equal(answer(t, undefined, pendingSuspended).errorKey, 'error.orgUnauthorized');
  assert.equal(orgRespondToSharedRecord(pendingSuspended, 'org-cedar', 'samuel', t.record.id, 'confirmed').errorKey, 'error.orgUnauthorized');
});

test('suspending a membership removes representative authority; only that suspension is undone', () => {
  const base = createInitialDemoState();
  const withRep: DemoState = {
    ...base,
    organisations: base.organisations.map((o) =>
      o.id === 'org-glpa' ? { ...o, claimStatus: 'approved', representatives: [{ personId: 'buyer-evaluator', personName: 'Evaluator', roleTitle: 'Officer', authorityStatus: 'active', canVerifyRecords: true, canIssueOffers: false, canManageRepresentatives: false, scopeNote: '', updatedAt: '2026-01-01' }] } : o
    ),
    attestations: [{ id: 'att-x', recordId: 'none', versionId: 'none', sourceType: 'organisation', issuerPersonId: 'buyer-evaluator', issuerOrgId: 'org-glpa', issuerName: 'Evaluator', relationshipLabel: 'Officer', scopeSummary: '', status: 'confirmed', issuedAt: '2026-01-01' }, ...base.attestations],
  };
  assert.ok(hasOrgVerificationAuthority(withRep, 'org-glpa', 'buyer-evaluator'));
  const off = ok(setMemberAccess(withRep, 'buyer', 'mem-glpa-evaluator', { suspended: true }) as EvaluationResult);
  assert.ok(!hasOrgVerificationAuthority(off, 'org-glpa', 'buyer-evaluator'));
  assert.ok(off.attestations.find((a) => a.id === 'att-x')!.authorityLostAt);
  const on = ok(setMemberAccess(off, 'buyer', 'mem-glpa-evaluator', { suspended: false }) as EvaluationResult);
  assert.ok(hasOrgVerificationAuthority(on, 'org-glpa', 'buyer-evaluator'));
  assert.ok(on.attestations.find((a) => a.id === 'att-x')!.authorityLostAt);
  // A separate suspension made while the membership is suspended survives its restoration.
  const separately = toggleRepAuthority(off, 'org-glpa', 'buyer-evaluator', 'suspended');
  const back = ok(setMemberAccess(separately, 'buyer', 'mem-glpa-evaluator', { suspended: false }) as EvaluationResult);
  assert.ok(!hasOrgVerificationAuthority(back, 'org-glpa', 'buyer-evaluator'));
  // A saved state suspended before confirmations carried the mark.
  const old = { ...off, attestations: withRep.attestations };
  assert.ok(reconcileAuthority(old).attestations.find((a) => a.id === 'att-x')!.authorityLostAt);
});

/** One shortlisted person, evaluated on a confirmed lead record, with a reviewer decision. */
test('the earlier report approval is held, and a draft lapses when what it was built from changes', () => {
  const t = bid(true);
  const assignmentId = 'asg-glpa-feasibility';
  const patch = (s: DemoState, change: (a: AssignmentRecord) => AssignmentRecord): DemoState => {
    const e = getEvaluationState(s);
    return { ...s, evaluation: { ...e, assignments: e.assignments.map((a) => (a.id === assignmentId ? change(a) : a)) } };
  };
  const entry = (roleId: string, capturedAt: string, status = 'selected') =>
    ({ id: `e-${roleId}`, personId: 'aline', roleId, status, snapshot: { capturedAt, items: [] }, snapshotHistory: [] }) as never;
  const drafted = (shortlist: never[] = []) => {
    const base = patch(t.state, (a) => ({ ...a, shortlist }));
    const made = createReportDraft(base, 'buyer', assignmentId);
    assert.ok(!made.error, made.error);
    const id = getEvaluationState(made.nextState).reports.at(-1)!.id;
    const ready = patch(made.nextState, (a) => ({ ...a, status: 'approval', decisions: [{} as never] }));
    return { ready, error: (s: DemoState) => approveReport(s, 'buyer-approver', id).error };
  };

  const plain = drafted();
  assert.equal(plain.error(plain.ready), undefined);
  const revoked = expireOrRevokeAttestation(plain.ready, 'att-sup', 'revoke');
  assert.equal(plain.error(revoked), 'evidence_changed_reassessment_required');
  // Hiding the record does not clear the hold.
  const recordId = getEvaluationState(revoked).submissions.find((s) => s.id === BID)!.snapshot.items.find((i) => i.key === t.key)!.refId;
  const hidden = { ...revoked, workRecords: revoked.workRecords.map((r) => (r.id === recordId ? { ...r, visibility: 'private' as const, sharedWithOrgIds: [] } : r)) };
  assert.equal(plain.error({ ...hidden, evaluation: { ...getEvaluationState(hidden), candidateShares: [] } }), 'evidence_changed_reassessment_required');
  // A newer bid version.
  const e = getEvaluationState(plain.ready);
  const old = e.submissions.find((s) => s.id === BID)!;
  const newer = { ...old, id: `${BID}-next`, versionNumber: old.versionNumber + 1, previousSubmissionId: old.id };
  assert.equal(plain.error({ ...plain.ready, evaluation: { ...e, submissions: [...e.submissions, newer] } }), 'report_outdated');

  // A certificate that changes standing after the draft was made.
  const owned = plain.ready.credentials.find((c) => c.ownerId === 'aline' && c.validity === 'current')!;
  const certificate = { key: `k:credential:${owned.id}`, evidenceType: 'credential', refId: owned.id, ownerPersonId: 'aline', fields: {} };
  const held = drafted([{ id: 'e1', personId: 'aline', roleId: 'r1', status: 'selected', snapshot: { capturedAt: 'd1', items: [certificate] }, snapshotHistory: [] } as never]);
  const downgraded = { ...held.ready, credentials: held.ready.credentials.map((c) => (c.id === owned.id ? { ...c, authenticity: c.authenticity === 'issuer_signed' ? ('unverified' as never) : ('issuer_signed' as const) } : c)) };
  assert.notEqual(held.error(held.ready), 'report_outdated');
  assert.equal(held.error(downgraded), 'report_outdated');

  // One person in two positions; then removal, replacement and remove-then-add.
  const two = drafted([entry('r1', 'd1'), entry('r2', 'd1')]);
  assert.equal(two.error(two.ready), undefined);
  for (const next of [[entry('r2', 'd1')], [entry('r1', 'd2'), entry('r2', 'd1')], [entry('r1', 'd1', 'withdrawn'), entry('r1', 'd2'), entry('r2', 'd1')]]) {
    assert.equal(two.error(patch(two.ready, (a) => ({ ...a, shortlist: next }))), 'report_outdated');
  }
});

test('the earlier projection hands on neither withdrawn submitted evidence nor draft fingerprints', () => {
  const t = bid(false);
  const assignmentId = 'asg-glpa-feasibility';
  const stored = getEvaluationState(t.state);
  const item = stored.submissions.find((s) => s.id === BID)!.snapshot.items.find((i) => i.key === t.key)!;
  const marked: DemoState = {
    ...t.state,
    evaluation: {
      ...stored,
      submissions: stored.submissions.map((s) => (s.id !== BID ? s : { ...s, snapshot: { ...s.snapshot, items: s.snapshot.items.map((i) => (i.key === t.key ? { ...i, fields: { ...i.fields, contributionDescription: 'SENTINEL-SUBMITTED' } } : i)) } })),
      reports: [...stored.reports, { id: 'rep-basis', assignmentId, status: 'draft', basis: 'SENTINEL-BASIS', rows: [], compliance: [], panelDecisions: [] } as never],
    },
  };
  const hidden: DemoState = {
    ...marked,
    workRecords: marked.workRecords.map((r) => (r.id === item.refId ? { ...r, visibility: 'private' as const, sharedWithOrgIds: [] } : r)),
    evaluation: { ...getEvaluationState(marked), candidateShares: [] },
  };
  const projection = projectEvaluationAssignment(hidden, 'buyer', assignmentId);
  assert.ok(projection.authorized);
  assert.ok(!JSON.stringify(projection).includes('SENTINEL'));
  assert.ok(JSON.stringify(getEvaluationState(hidden)).includes('SENTINEL-SUBMITTED'), 'the filed submission is kept');
});

test('a deleted record is withheld from submitted evidence, and a bidder gets no invited address or shortlist', () => {
  const t = bid(false);
  const assignmentId = 'asg-glpa-feasibility';
  const stored = getEvaluationState(t.state);
  const item = stored.submissions.find((s) => s.id === BID)!.snapshot.items.find((i) => i.key === t.key)!;
  const marked: DemoState = {
    ...t.state,
    workRecords: t.state.workRecords.filter((r) => r.id !== item.refId),
    evaluation: {
      ...stored,
      submissions: stored.submissions.map((s) => (s.id !== BID ? s : { ...s, snapshot: { ...s.snapshot, items: s.snapshot.items.map((i) => (i.key === t.key ? { ...i, label: 'SENTINEL-DELETED' } : i)) } })),
      assignments: stored.assignments.map((a) => ({
        ...a,
        privateInvitations: [{ email: 'SENTINEL@example.test', roleId: 'r', sentAt: '' }],
        awaitingPassport: [{ id: 'w', name: 'SENTINEL-AWAITED' } as never],
      })),
    },
  };
  const buyer = projectEvaluationAssignment(marked, 'buyer', assignmentId);
  assert.ok(buyer.authorized);
  assert.ok(!JSON.stringify(buyer).includes('SENTINEL'));
  const exercise = getEvaluationState(marked).bidExercises[0];
  const bidder = projectBidExercise(marked, exercise.ownerPersonId, exercise.id);
  assert.ok(bidder.authorized);
  assert.ok(!JSON.stringify(bidder.assignment).includes('SENTINEL'));
  assert.equal(bidder.assignment.shortlist, undefined);
});

test('an older report withholds reviewer text once the evidence behind it is withdrawn', () => {
  const t = bid(false);
  const assignmentId = 'asg-glpa-feasibility';
  const stored = getEvaluationState(t.state);
  const nomineeId = t.key.split(':')[0];
  const item = stored.submissions.find((s) => s.id === BID)!.snapshot.items.find((i) => i.key === t.key)!;
  const report = {
    id: 'rep-old', assignmentId, status: 'approved', versionNumber: 1, rubricVersionNumber: 1, rubricVersionId: 'x', createdAt: '', createdByPersonId: 'buyer', note: '',
    rows: [{ submissionId: BID, subjectId: nomineeId, subjectName: 'n', rationale: 'SENTINEL-ROW', evidenceRefs: ['SENTINEL-REF'], bidderNameEn: '', bidderNameFr: '', submissionVersion: 1, roleTitleEn: '', roleTitleFr: '', criterionTitleEn: '' }],
    compliance: [], submissionVersions: [], clarifications: [], approvals: [],
    panelDecisions: [{ reviewerName: '', reviewerRole: '', subjectId: nomineeId, criterionId: 'c', status: 'met', score: 1, rationale: 'SENTINEL-PANEL', updatedAt: '' }],
  } as never;
  const withReport: DemoState = { ...t.state, evaluation: { ...stored, reports: [...stored.reports, report], candidateShares: [] } };
  const hidden: DemoState = { ...withReport, workRecords: withReport.workRecords.map((r) => (r.id === item.refId ? { ...r, visibility: 'private' as const, sharedWithOrgIds: [] } : r)) };
  for (const format of ['csv', 'markdown'] as const) {
    const out = exportEvaluationReport(hidden, 'buyer', 'rep-old', format);
    assert.ok(out.ok, out.error);
    assert.ok(!out.content!.includes('SENTINEL'), format);
  }
  assert.ok(!JSON.stringify(previewReport(hidden, 'buyer', 'rep-old')).includes('SENTINEL'));
  assert.ok(!JSON.stringify(projectEvaluationAssignment(hidden, 'buyer', assignmentId)).includes('SENTINEL'));
  assert.ok(JSON.stringify(getEvaluationState(hidden).reports).includes('SENTINEL-PANEL'), 'the filed report is kept');

  // Contribution detail alone withdrawn: the record stays shared, the reviewer's words about it do not.
  const current = getEvaluationState(withReport);
  const detailed: DemoState = {
    ...withReport,
    workRecords: withReport.workRecords.map((r) => (r.id === item.refId ? { ...r, visibility: 'private' as const } : r)),
    evaluation: {
      ...current,
      submissions: current.submissions.map((x) => (x.id !== BID ? x : { ...x, snapshot: { ...x.snapshot, items: x.snapshot.items.map((i) => (i.key === t.key ? { ...i, fields: { ...i.fields, contributionDescription: 'd' } } : i)) } })),
      assignments: current.assignments.map((x) => (x.id !== assignmentId ? x : { ...x, decisions: [{ id: 'd1', reason: 'SENTINEL-DECISION' } as never] })),
      assessments: [...current.assessments, { id: 'as1', assignmentId, submissionId: BID, subjectId: nomineeId, criterionId: 'c', reviewerId: 'consensus', rationale: 'SENTINEL-ASSESSMENT', evidenceRefs: [] } as never],
      candidateShares: [{ id: 'g', assignmentId, personId: item.ownerPersonId, roleId: getEvaluationState(withReport).submissions.find((x) => x.id === BID)!.nominees.find((n) => n.id === nomineeId)!.roleId, recordIds: [item.refId], status: 'granted', includesContribution: false } as never],
    },
  };
  assert.ok(!JSON.stringify(previewReport(detailed, 'buyer', 'rep-old')).includes('SENTINEL-PANEL'), 'field-only withdrawal');
  const shown = JSON.stringify(projectEvaluationAssignment(detailed, 'buyer', assignmentId));
  assert.ok(!shown.includes('SENTINEL-ASSESSMENT') && !shown.includes('SENTINEL-DECISION'), 'assessments and decisions');

  // A new bid version built without the withdrawn record reads normally; the old version stays withheld.
  const before = getEvaluationState(hidden);
  const filed = before.submissions.find((x) => x.id === BID)!;
  const assess = (id: string, submissionId: string, text: string) => ({ id, assignmentId, submissionId, subjectId: nomineeId, criterionId: id, reviewerId: 'consensus', rationale: text, evidenceRefs: [{ refId: `${text}-REF` }] }) as never;
  const reassessed: DemoState = {
    ...hidden,
    evaluation: {
      ...before,
      submissions: [...before.submissions, { ...filed, id: 'bid-v2', snapshot: { ...filed.snapshot, items: filed.snapshot.items.filter((i) => i.refId !== item.refId) } }],
      assessments: [...before.assessments, assess('old', BID, 'SENTINEL-OLD'), assess('new', 'bid-v2', 'KEPT-NEW')],
    },
  };
  const read = JSON.stringify(projectEvaluationAssignment(reassessed, 'buyer', assignmentId));
  assert.ok(!read.includes('SENTINEL-OLD') && read.includes('KEPT-NEW'), 'per version');
  // A report drafted after reassessment may still carry the old panel reason; it stays withheld.
  for (const submissionId of [BID, undefined]) {
    const drafted: DemoState = { ...reassessed, evaluation: { ...getEvaluationState(reassessed), reports: [{ ...(report as object), rows: [], submissionVersions: [{ submissionId: 'bid-v2' }], panelDecisions: [{ submissionId, subjectId: nomineeId, rationale: 'SENTINEL-CARRIED' }] } as never] } };
    assert.ok(!JSON.stringify(previewReport(drafted, 'buyer', 'rep-old')).includes('SENTINEL-CARRIED'), `panel ${submissionId}`);
  }

  // A removed shortlist entry can no longer be checked, so its reviewer text stays withheld.
  const orphan: DemoState = {
    ...t.state,
    evaluation: { ...stored, reports: [...stored.reports, { ...(report as object), rows: [{ submissionId: 'shortlist-x', subjectId: 'claire', rationale: 'SENTINEL-ORPHAN', evidenceRefs: [] }], panelDecisions: [] } as never] },
  };
  assert.ok(!JSON.stringify(previewReport(orphan, 'buyer', 'rep-old')).includes('SENTINEL-ORPHAN'));
  const readded: DemoState = {
    ...orphan,
    evaluation: {
      ...getEvaluationState(orphan),
      assignments: getEvaluationState(orphan).assignments.map((x) => (x.id !== assignmentId ? x : {
        ...x,
        shortlist: [{ id: 'new', personId: 'claire', roleId: 'r', status: 'selected', snapshot: { capturedAt: '', items: [] } } as never],
        removedShortlist: [{ id: 'old', personId: 'claire', roleId: 'r', snapshot: { capturedAt: '', items: [{ key: 'k', refId: item.refId, evidenceType: 'work_passport_record', ownerPersonId: 'claire', label: '', scope: '', fields: {} }] } } as never],
      })),
    },
    workRecords: orphan.workRecords.map((r) => (r.id === item.refId ? { ...r, ownerId: 'claire' as const, visibility: 'private' as const } : r)),
  };
  assert.ok(!JSON.stringify(previewReport(readded, 'buyer', 'rep-old')).includes('SENTINEL-ORPHAN'), 'remove and re-add');
});

const evaluated = () => {
  const t = invited('supervisor_client');
  let s = answer(t, 'client').nextState;
  const created = createTeamEvaluation(s, 'buyer', { orgId: 'org-glpa', workspaceType: 'procurement', title: 'Trust test' });
  s = ok(created);
  const id = (created.data as { assignmentId: string }).assignmentId;
  s = ok(addManualDocumentText(s, 'buyer', id, { name: 't.txt', category: 'tor', text: 'Role: Lead (100 points)\nExperience:\n- Mandatory: At least 1 year of experience leading communications work (100%)' }));
  s = ok(draftTeamRequirements(s, 'buyer', id, [findAssignment(s, id)!.sourceDocuments!.at(-1)!.id]));
  s = ok(saveTeamDraft(s, 'buyer', id, findAssignment(s, id)!.teamDraft!));
  s = ok(approveTeamRequirements(s, 'buyer', id, { complianceOnly: false }));
  const role = findAssignment(s, id)!.rubricVersions.at(-1)!.roles[0].id;
  s = ok(requestPassportAccess(s, 'buyer', id, 'aline', role));
  const share = getEvaluationState(s).candidateShares.filter((x) => x.assignmentId === id).at(-1)!;
  s = ok(respondToTeamShare(s, 'aline', share.id, 'granted', { recordIds: [], credentialIds: [], includeContribution: true }));
  const rows = (state: DemoState) => {
    const m = getTeamMatrix(state, 'buyer', id);
    assert.ok(m.authorized);
    return m;
  };
  const key = rows(s).roles[0].rows[0].member.key;
  s = ok(evaluateTeamMember(s, 'buyer', id, key, 'Checked.'));
  const criterion = rows(s).roles[0].rows[0].cells[0].criterion;
  s = ok(recordTeamDecision(s, 'buyer', id, key, criterion.id, { status: 'met', rationale: 'SENTINEL-REASON led the team', score: criterion.maxPoints }));
  assert.equal(rows(s).roles[0].rows[0].score, 100);
  return { state: s, id, key, shareId: share.id, recordId: t.record.id, rows };
};

/** Everything a buyer can be handed about this assignment. */
const buyerView = (s: DemoState, id: string, key: string) =>
  JSON.stringify([
    getTeamMatrix(s, 'buyer', id),
    getCandidateDashboard(s, 'buyer', id, key),
    exportTeamReport(s, 'buyer', id, 'csv').content,
    exportTeamReport(s, 'buyer', id, 'markdown').content,
  ]);

const assertRestricted = (t: ReturnType<typeof evaluated>, after: DemoState, stored: DemoState) => {
  const m = t.rows(after);
  const row = m.roles[0].rows[0];
  assert.ok(row.changes.length);
  assert.equal(row.score, null);
  assert.equal(row.cells[0].result, undefined);
  assert.equal(row.cells[0].decision, undefined);
  assert.equal(summariseTeamMatrix(m).points, null);
  const seen = buyerView(after, t.id, t.key);
  assert.ok(!seen.includes('SENTINEL'), 'withdrawn contribution is not recoverable');
  assert.equal(approvalBlock(after, 'buyer-approver', t.id) === null, false);
  assert.ok(JSON.stringify(stored).includes('SENTINEL-REASON'), 'restricted history stays stored');
};

test('withdrawing all access removes results, reasons and scores from every buyer view', () => {
  const t = evaluated();
  assert.ok(buyerView(t.state, t.id, t.key).includes('SENTINEL-CONTRIBUTION'));
  const after = ok(respondToTeamShare(t.state, 'aline', t.shareId, 'revoked'));
  const hidden = { ...after, workRecords: after.workRecords.map((r) => (r.id === t.recordId ? { ...r, visibility: 'private' as const } : r)) };
  assertRestricted(t, hidden, hidden);
  // The earlier evaluation screens never carry team decisions or their reasons.
  const projection = projectEvaluationAssignment(hidden, 'buyer', t.id);
  const draft = createReportDraft(hidden, 'buyer', t.id);
  assert.ok(projection.authorized);
  assert.ok(!draft.error, draft.error);
  assert.ok(!JSON.stringify([projection, getEvaluationState(draft.nextState).reports.at(-1)]).includes('SENTINEL'));
  // The same reviewer also holds an ordinary assessment on that criterion.
  const evaluation = getEvaluationState(hidden);
  const team = evaluation.assessments.find((a) => a.rationale.includes('SENTINEL'))!;
  const ordinary = { ...team, id: 'assess-ordinary', memberKey: undefined, rationale: 'ORDINARY-NOTE', overrideReason: undefined };
  const both = { ...hidden, evaluation: { ...evaluation, assessments: [ordinary, ...evaluation.assessments] } };
  const second = JSON.stringify(getEvaluationState(createReportDraft(both, 'buyer', t.id).nextState).reports.at(-1));
  assert.ok(second.includes('ORDINARY-NOTE') && !second.includes('SENTINEL'));
});

test('a corrected decision leaves no reason or reference behind after withdrawal', () => {
  const t = evaluated();
  const criterion = t.rows(t.state).roles[0].rows[0].cells[0].criterion;
  const corrected = ok(recordTeamDecision(t.state, 'buyer', t.id, t.key, criterion.id, { status: 'met', rationale: 'SENTINEL-CORRECTION', score: criterion.maxPoints }));
  const after = ok(respondToTeamShare(corrected, 'aline', t.shareId, 'revoked'));
  const kept = getEvaluationState(after);
  // A requirement that asks for no contribution role keeps its history rows, so their text must be withheld.
  const hidden: DemoState = {
    ...after,
    workRecords: after.workRecords.map((r) => (r.id === t.recordId ? { ...r, visibility: 'private' as const } : r)),
    evaluation: {
      ...kept,
      assignments: kept.assignments.map((x) => (x.id !== t.id ? x : { ...x, rubricVersions: x.rubricVersions.map((v) => ({ ...v, criteria: v.criteria.map((c) => ({ ...c, contributionRoles: undefined })) })) })),
    },
  };
  assert.equal(t.rows(hidden).roles[0].rows[0].cells[0].history.length, 2);
  assert.ok(!buyerView(hidden, t.id, t.key).includes('SENTINEL'));
  for (const d of t.rows(hidden).roles[0].rows[0].cells[0].history) assert.ok(!d.evidenceRefs.some((r) => r.refId === t.recordId));
});

test('a removed entry and its captured evidence are not handed on with the team matrix', () => {
  const t = evaluated();
  const kept = getEvaluationState(t.state);
  const state: DemoState = {
    ...t.state,
    evaluation: { ...kept, assignments: kept.assignments.map((x) => (x.id !== t.id ? x : { ...x, removedShortlist: [{ id: 'gone', label: 'SENTINEL-REMOVED' } as never] })) },
  };
  assert.ok(!buyerView(state, t.id, t.key).includes('SENTINEL-REMOVED'));
  assert.equal(t.rows(state).assignment.removedShortlist, undefined);
});

test('withdrawing only the contribution fields restricts what rested on them', () => {
  const t = evaluated();
  const evaluation = getEvaluationState(t.state);
  const after: DemoState = {
    ...t.state,
    workRecords: t.state.workRecords.map((r) => (r.id === t.recordId ? { ...r, visibility: 'private' as const } : r)),
    evaluation: { ...evaluation, candidateShares: evaluation.candidateShares.map((x) => (x.id === t.shareId ? { ...x, recordIds: [t.recordId], includesContribution: false } : x)) },
  };
  assertRestricted(t, after, after);
  assert.ok(t.rows(after).roles[0].rows[0].evaluation!.snapshot.items.some((i) => i.refId === t.recordId), 'the record itself is still shared');
  const again = ok(evaluateTeamMember(after, 'buyer', t.id, t.key, 'Contribution withdrawn.', evidenceNotice(after, t.id, t.key)!.token));
  assert.equal(t.rows(again).roles[0].rows[0].changes.length, 0);
  assert.ok(!buyerView(again, t.id, t.key).includes('SENTINEL'));
});

const BID = 'sub-org-kigali-advisory-asg-glpa-feasibility-v2';

/** The seeded submitted bid, with its first record item backed by a supervisor and a peer. */
const bid = (legacy: boolean) => {
  const base = createInitialDemoState();
  const evaluation = getEvaluationState(base);
  const submission = evaluation.submissions.find((s) => s.id === BID)!;
  const item = submission.snapshot.items.find((i) => i.evidenceType === 'work_passport_record')!;
  const att = (id: string, sourceType: 'supervisor_client' | 'peer') => ({ id, recordId: item.refId, versionId: item.versionId!, sourceType, affirmedRelationship: sourceType === 'peer' ? undefined : ('client' as const), issuerName: id, relationshipLabel: id, scopeSummary: '', status: 'confirmed' as const, issuedAt: '2026-01-01' });
  const items = submission.snapshot.items.map((i) => (i.key !== item.key ? i : { ...i, verificationSource: 'independently_confirmed' as const, fields: { ...i.fields, ...(legacy ? { confirmedFields: undefined, backingIds: undefined } : { backingIds: ['att-sup'] }) } }));
  const state: DemoState = {
    ...base,
    attestations: [att('att-sup', 'supervisor_client'), att('att-peer', 'peer'), ...base.attestations.filter((a) => a.recordId !== item.refId)],
    evaluation: { ...evaluation, submissions: evaluation.submissions.map((s) => (s.id === BID ? { ...s, snapshot: { ...s.snapshot, items } } : s)) },
  };
  return { state, key: item.key };
};

for (const legacy of [true, false]) {
  test(`a revoked confirmation behind a ${legacy ? 'legacy' : 'current'} submission is flagged despite a surviving peer`, () => {
    const t = bid(legacy);
    const flagged = (s: DemoState) => detectEvidenceChanges(s, BID).some((c) => c.key === t.key);
    const revoked = expireOrRevokeAttestation(t.state, 'att-sup', 'revoke');
    assert.ok(flagged(revoked));
    assert.deepEqual(getEvaluationState(revoked).submissions, getEvaluationState(t.state).submissions, 'the submission is untouched');
  });

  test(`an expired confirmation behind a ${legacy ? 'legacy' : 'current'} submission is flagged`, () => {
    const t = bid(legacy);
    const flagged = (state: DemoState) => detectEvidenceChanges(state, BID).some((c) => c.key === t.key);
    assert.ok(flagged(expireOrRevokeAttestation(t.state, 'att-sup', 'expire')));
    // A demo expiry saved earlier carries a backdated date.
    const saved = { ...t.state, attestations: t.state.attestations.map((a) => (a.id === 'att-sup' ? { ...a, status: 'expired' as const, expiresAt: '2026-01-01' } : a)) };
    assert.ok(flagged(saved));
  });
}

test('a representative cannot confirm their own record for the organisation', () => {
  const t = invited('organisation');
  const org = t.state.organisations.find((o) => o.representatives.some((r) => r.authorityStatus === 'active' && r.canVerifyRecords && r.canIssueOffers))!;
  const rep = org.representatives.find((r) => r.authorityStatus === 'active' && r.canVerifyRecords && r.canIssueOffers)!;
  const own = { ...t.state, workRecords: t.state.workRecords.map((r) => (r.id === t.record.id ? { ...r, ownerId: rep.personId, sharedWithOrgIds: [org.id] } : r)) };
  assert.equal(orgRespondToSharedRecord(own, org.id, rep.personId, t.record.id, 'confirmed').errorKey, 'error.ownRecord');
  const offer = issueOrgRecordOffer(own, { orgId: org.id, issuedByPersonId: rep.personId, recipientPersonId: rep.personId, engagementType: 'consultancy', roleTitle: 'Lead', startDate: '2024-01', isOngoing: true, location: 'Kampala', country: 'Uganda', sector: 'Health', description: 'x', skills: [] });
  assert.equal(offer.errorKey, 'error.ownRecord');
});
