import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addManualDocumentText,
  approveTeamRequirements,
  createInitialDemoState,
  createTeamEvaluation,
  draftTeamRequirements,
  evaluateTeamMember,
  exportTeamMatrix,
  findAssignment,
  findTeamCandidates,
  getEvaluationState,
  getTeamMatrix,
  invitePrivatePassport,
  needsReview,
  nominateTeamMember,
  parseMonths,
  parseTeamRequirements,
  passportAccess,
  projectEvaluationAssignment,
  processPendingEvaluations,
  recordTeamDecision,
  requestPassportAccess,
  respondToTeamShare,
  rowMatchesFilter,
  setEvaluationPermission,
  summariseTeamMatrix,
  withSeededTeamEvaluation,
  SEEDED_TEAM_REFERENCE,
  type DemoState,
  type EvaluationResult,
  type PersonaId,
} from '../index';

type Person = Exclude<PersonaId, 'visitor'>;
const ok = (r: EvaluationResult): DemoState => {
  assert.equal(r.error, undefined);
  return r.nextState;
};

/** A procurement evaluation with one approved role. */
function setup(state = createInitialDemoState(), extraRole = '') {
  const points = extraRole ? 50 : 100;
  const res = createTeamEvaluation(state, 'buyer', { orgId: 'org-glpa', workspaceType: 'procurement', title: 'Buyer test' });
  let s = ok(res);
  const id = (res.data as { assignmentId: string }).assignmentId;
  s = ok(addManualDocumentText(s, 'buyer', id, { name: 't.txt', category: 'tor', text: `Role: Communications Lead (${points} points)\n` + 'Experience:\n- Mandatory: At least 3 years of experience in communications (100%)' + extraRole }));
  s = ok(draftTeamRequirements(s, 'buyer', id, [findAssignment(s, id)!.sourceDocuments!.at(-1)!.id]));
  s = ok(approveTeamRequirements(s, 'buyer', id, { complianceOnly: false }));
  return { state: s, id, role: findAssignment(s, id)!.rubricVersions.at(-1)!.roles[0].id };
}
const access = (s: DemoState, id: string, p: Person) => passportAccess(s, findAssignment(s, id)!, p);
const shareFor = (s: DemoState, id: string, p: Person) => getEvaluationState(s).candidateShares.filter((x) => x.assignmentId === id && x.personId === p).at(-1)!;
const rows = (s: DemoState, id: string) => {
  const m = getTeamMatrix(s, 'buyer', id);
  assert.ok(m.authorized);
  return m.roles.flatMap((r) => r.rows);
};
/** Takes away any seeded permission so a test starts from a known position. */
const noPermission = (s: DemoState) => ({ ...s, evaluationPermissions: [] });
const emailOf = (s: DemoState, p: Person) => s.people[p].privateEmail;
const hide = (s: DemoState, p: Person, patch: { visibility?: 'private'; status?: 'draft' }) => ({
  ...s,
  passports: s.passports.map((x) => (x.ownerId === p ? { ...x, ...patch } : x)) as DemoState['passports'],
});

test('a public passport alone is not permission to evaluate', () => {
  const t = setup(noPermission(createInitialDemoState()));
  assert.equal(access(t.state, t.id, 'olivier'), 'none');
  assert.equal(nominateTeamMember(t.state, 'buyer', t.id, t.role, 'olivier').error, 'passport_access_required');
});

test('standing permission lets a nomination be evaluated at once, without a request', () => {
  const t = setup(noPermission(createInitialDemoState()));
  let s = ok(setEvaluationPermission(t.state, 'olivier', true));
  assert.equal(access(s, t.id, 'olivier'), 'allowed');
  s = ok(nominateTeamMember(s, 'buyer', t.id, t.role, 'olivier'));
  const [row] = rows(s, t.id);
  assert.equal(row.evaluation?.version, 1);
  assert.ok(row.evaluation!.snapshot.items.every((i) => i.refId !== 'wr-olivier-private' && i.refId !== 'cred-olivier-private'));
  assert.equal(getEvaluationState(s).candidateShares.filter((x) => x.assignmentId === t.id).length, 0);
});

test('only the holder can set their permission, and withdrawing it closes access', () => {
  const t = setup(noPermission(createInitialDemoState()));
  assert.equal(setEvaluationPermission(t.state, 'visitor', true).error, 'work_passport_required');
  let s = ok(setEvaluationPermission(t.state, 'olivier', true));
  s = ok(nominateTeamMember(s, 'buyer', t.id, t.role, 'olivier'));
  s = ok(setEvaluationPermission(s, 'olivier', false));
  assert.equal(access(s, t.id, 'olivier'), 'withdrawn');
  const [row] = rows(s, t.id);
  assert.ok(row.changes.includes('access_lost'));
  assert.equal(evaluateTeamMember(s, 'buyer', t.id, row.member.key, 'again').error, 'passport_access_required');
});

test('a grant processes the proposed candidate; decline and withdrawal block domain actions', () => {
  const t = setup(noPermission(createInitialDemoState()));
  let s = ok(requestPassportAccess(t.state, 'buyer', t.id, 'olivier', t.role));
  assert.equal(rows(s, t.id).length, 0);
  const share = shareFor(s, t.id, 'olivier');
  const declined = ok(respondToTeamShare(s, 'olivier', share.id, 'declined'));
  assert.equal(access(declined, t.id, 'olivier'), 'declined');
  assert.equal(nominateTeamMember(declined, 'buyer', t.id, t.role, 'olivier').error, 'passport_access_required');
  // A declined request overrides a standing permission for this evaluation.
  assert.equal(access(ok(setEvaluationPermission(declined, 'olivier', true)), t.id, 'olivier'), 'declined');

  s = ok(respondToTeamShare(s, 'olivier', share.id, 'granted'));
  assert.equal(rows(s, t.id)[0].evaluation?.version, 1);
  assert.equal(rows(s, t.id)[0].evaluation?.evaluatedByPersonId, 'buyer');
  s = ok(respondToTeamShare(s, 'olivier', share.id, 'revoked'));
  assert.equal(access(s, t.id, 'olivier'), 'withdrawn');
  assert.equal(evaluateTeamMember(s, 'buyer', t.id, rows(s, t.id)[0].member.key, 'x').error, 'passport_access_required');
});

test('an unpublished passport is unavailable even with a grant or standing permission', () => {
  const t = setup(noPermission(createInitialDemoState()));
  let s = ok(setEvaluationPermission(t.state, 'olivier', true));
  s = ok(nominateTeamMember(s, 'buyer', t.id, t.role, 'olivier'));
  const gone = hide(s, 'olivier', { status: 'draft' });
  assert.equal(access(gone, t.id, 'olivier'), 'unavailable');
  assert.equal(evaluateTeamMember(gone, 'buyer', t.id, rows(gone, t.id)[0].member.key, 'x').error, 'passport_access_required');
});

test('a private passport is asked by invitation and never appears in search', () => {
  const t = setup(noPermission(createInitialDemoState()));
  let s = hide(t.state, 'olivier', { visibility: 'private' });
  s = ok(setEvaluationPermission(s, 'olivier', true));
  assert.equal(findTeamCandidates(s, 'buyer', t.id, 'Olivier').length, 0);
  assert.equal(access(s, t.id, 'olivier'), 'none');
  const sent = invitePrivatePassport(s, 'buyer', t.id, t.role, emailOf(s, 'olivier'));
  const unknown = invitePrivatePassport(s, 'buyer', t.id, t.role, 'nobody@example.com');
  assert.deepEqual([sent.error, sent.data], [unknown.error, unknown.data]);
  assert.ok(!JSON.stringify(findAssignment(sent.nextState, t.id)).includes('Olivier'));
  s = sent.nextState;
  const share = shareFor(s, t.id, 'olivier');
  assert.deepEqual([share.recordIds, share.credentialIds], [[], []]);
  assert.equal(respondToTeamShare(s, 'olivier', share.id, 'granted').error, 'choose_evidence_to_share');
  assert.equal(respondToTeamShare(s, 'olivier', share.id, 'granted', { recordIds: ['wr-esther-logistics'], credentialIds: [] }).error, 'share_not_authorized');
  s = ok(respondToTeamShare(s, 'olivier', share.id, 'granted', { recordIds: ['wr-olivier-confirmed'], credentialIds: [] }));
  const items = rows(s, t.id)[0].evaluation!.snapshot.items.map((i) => i.refId);
  assert.deepEqual(items, ['wr-olivier-confirmed']);
});

test('a nomination made before the conflict declaration is processed once declared', () => {
  const t = setup(noPermission(createInitialDemoState()));
  let s = ok(setEvaluationPermission(t.state, 'olivier', true));
  s = ok(nominateTeamMember(s, 'buyer', t.id, t.role, 'olivier'));
  const again = processPendingEvaluations(s, 'buyer', t.id);
  assert.equal(rows(again.nextState, t.id)[0].evaluation?.version, 1, 'an existing evaluation is never repeated');
});

test('the seeded evaluation shows every example and survives reloading', () => {
  const s = createInitialDemoState();
  const seeded = getEvaluationState(s).assignments.find((a) => a.externalReference === SEEDED_TEAM_REFERENCE)!;
  const matrix = getTeamMatrix(s, 'buyer', seeded.id);
  assert.ok(matrix.authorized);
  const summary = summariseTeamMatrix(matrix);
  assert.equal(summary.positions, 5);
  assert.equal(summary.vacantPositions, 2, 'one vacant and one still awaiting access');
  assert.equal(summary.nominees, 3);
  assert.equal(summary.fullyCompliant, 1);
  assert.ok(summary.openGaps >= 1);
  assert.equal(summary.pendingVerification, 1);
  assert.equal(summary.availableWeight, 100);
  assert.ok(summary.points! > 0 && summary.points! <= summary.availableWeight);
  assert.equal(findAssignment(s, seeded.id)!.privateInvitations?.length, 1);
  const all = matrix.roles.flatMap((r) => r.rows);
  assert.equal(all.filter((r) => rowMatchesFilter(r, 'compliant')).length, 1);
  assert.equal(all.filter((r) => rowMatchesFilter(r, 'pending')).length, 1);
  assert.equal(all.filter((r) => rowMatchesFilter(r, 'gaps')).length, summary.nomineesWithGaps);
  assert.equal(withSeededTeamEvaluation(s), s, 'seeding twice changes nothing');
  const report = exportTeamMatrix(s, 'buyer', seeded.id, 'csv');
  assert.ok(report.content!.includes(`Fully compliant nominees,1 of 3`));
  assert.ok(report.content!.includes('Vacant positions,2 of 5'));
});

test('an older saved state gains the example and keeps its own work', () => {
  const fresh = createInitialDemoState();
  const mine = setup();
  const old: DemoState = {
    ...mine.state,
    evaluationPermissions: undefined,
    evaluation: { ...getEvaluationState(mine.state), assignments: getEvaluationState(mine.state).assignments.filter((a) => a.externalReference !== SEEDED_TEAM_REFERENCE) },
  };
  const next = withSeededTeamEvaluation(old);
  assert.ok(findAssignment(next, mine.id));
  assert.ok(getEvaluationState(next).assignments.some((a) => a.externalReference === SEEDED_TEAM_REFERENCE));
  assert.equal(getEvaluationState(next).assignments.length, getEvaluationState(fresh).assignments.length + 1);
});

test('empty, partly evaluated and complete matrices summarise without invented numbers', () => {
  const t = setup(noPermission(createInitialDemoState()));
  const sum = (s: DemoState) => {
    const m = getTeamMatrix(s, 'buyer', t.id);
    assert.ok(m.authorized);
    return summariseTeamMatrix(m);
  };
  assert.deepEqual([sum(t.state).points, sum(t.state).vacantWeight, sum(t.state).nominees], [null, 100, 0]);
  let s = ok(nominateTeamMember(ok(setEvaluationPermission(t.state, 'olivier', true)), 'buyer', t.id, t.role, 'olivier'));
  assert.equal(sum(s).points, null);
  const row = rows(s, t.id)[0];
  s = ok(recordTeamDecision(s, 'buyer', t.id, row.member.key, row.cells[0].criterion.id, { status: 'met', rationale: 'ok', score: 80 }));
  assert.deepEqual([sum(s).points, sum(s).scoredPositions, sum(s).fullyCompliant], [80, 1, 1]);
  // Two candidates for one position are compared, never added together.
  s = ok(nominateTeamMember(ok(setEvaluationPermission(s, 'esther', true)), 'buyer', t.id, t.role, 'esther'));
  assert.deepEqual([sum(s).points, sum(s).comparedPositions], [null, 1]);
});

test('ambiguous durations never become a stricter threshold and go to review', () => {
  for (const [text, months] of [
    ['Between 3 and 5 years of experience', 36],
    ['Entre 3 et 5 ans d’expérience', 36],
    ['3/5 years of experience', 36],
    ['3 or 5 years of experience', 36],
    ['2 to 3 years in Africa and 10 years overall', 24],
    ['10 years of experience including 3 years in Africa', 36],
  ] as const) {
    assert.equal(parseMonths(text), months, text);
    assert.equal(needsReview('experience', text, [], months), true, text);
  }
  for (const [text, months] of [['At least 10 years of experience', 120], ['3 years 6 months of experience', 42]] as const) {
    assert.equal(parseMonths(text), months, text);
    assert.equal(needsReview('experience', text, [], months), false, text);
  }
  const [criterion] = parseTeamRequirements('Role: Lead\nExperience:\n- Mandatory: Between 3 and 5 years of experience', 'x').roles[0].criteria;
  assert.equal(criterion.text, 'Between 3 and 5 years of experience');
});

test('the institution view does not name the holder of an unanswered private request', () => {
  const t = setup(noPermission(createInitialDemoState()));
  let s = hide(t.state, 'olivier', { visibility: 'private' });
  s = ok(invitePrivatePassport(s, 'buyer', t.id, t.role, emailOf(s, 'olivier')));
  const view = projectEvaluationAssignment(s, 'buyer', t.id);
  assert.ok(view.authorized);
  assert.ok(!view.candidateShares.some((x) => x.personId === 'olivier'));
  assert.ok(findAssignment(s, t.id)!.teamAudit!.every((a) => !a.detail.includes('Olivier')));
});

test('a vacant position shows the request it is waiting on, without naming a private holder', () => {
  const s = createInitialDemoState();
  const seeded = getEvaluationState(s).assignments.find((a) => a.externalReference === SEEDED_TEAM_REFERENCE)!;
  const matrix = getTeamMatrix(s, 'buyer', seeded.id);
  assert.ok(matrix.authorized);
  const awaiting = matrix.roles.map((r) => r.awaiting);
  assert.deepEqual(awaiting.flat(), [s.people.mariam.privateEmail]);
  assert.ok(exportTeamMatrix(s, 'buyer', seeded.id, 'csv').content!.includes(`Vacant; awaiting access: ${s.people.mariam.privateEmail}`));
});

test('the walkthrough’s private holder has private evidence to choose from', () => {
  const s = createInitialDemoState();
  assert.ok(s.workRecords.some((r) => r.ownerId === 'mariam'));
  assert.ok(s.workRecords.filter((r) => r.ownerId === 'mariam').every((r) => r.visibility === 'private'));
  assert.equal(findTeamCandidates(s, 'buyer', setup(s).id, 'Mariam').length, 0);
});

test('asking again never turns a refusal or withdrawal into access', () => {
  const t = setup(noPermission(createInitialDemoState()));
  let s = ok(requestPassportAccess(t.state, 'buyer', t.id, 'olivier', t.role));
  s = ok(respondToTeamShare(s, 'olivier', shareFor(s, t.id, 'olivier').id, 'declined'));
  s = ok(setEvaluationPermission(s, 'olivier', true));
  s = ok(requestPassportAccess(s, 'buyer', t.id, 'olivier', t.role));
  assert.equal(access(s, t.id, 'olivier'), 'requested');
  assert.equal(nominateTeamMember(s, 'buyer', t.id, t.role, 'olivier').error, 'passport_access_required');
  s = ok(respondToTeamShare(s, 'olivier', shareFor(s, t.id, 'olivier').id, 'granted'));
  assert.equal(access(s, t.id, 'olivier'), 'granted');
});

test('what a holder selects is all that is read, even if the passport is later published', () => {
  const t = setup(noPermission(createInitialDemoState()));
  let s = hide(t.state, 'olivier', { visibility: 'private' });
  s = ok(invitePrivatePassport(s, 'buyer', t.id, t.role, emailOf(s, 'olivier')));
  s = { ...s, passports: s.passports.map((p) => (p.ownerId === 'olivier' ? { ...p, visibility: 'public' as const } : p)) };
  s = ok(respondToTeamShare(s, 'olivier', shareFor(s, t.id, 'olivier').id, 'granted', { recordIds: ['wr-olivier-declared'], credentialIds: [] }));
  const row = rows(s, t.id)[0];
  assert.deepEqual(row.evaluation!.snapshot.items.map((i) => i.refId), ['wr-olivier-declared']);
  assert.deepEqual(row.changes, []);
});

test('a private request cannot be used to find out whose address it is', () => {
  const t = setup(noPermission(createInitialDemoState()));
  // Listed passports are found by name; an address is never matched to them.
  const listed = ok(invitePrivatePassport(t.state, 'buyer', t.id, t.role, emailOf(t.state, 'olivier')));
  assert.equal(getEvaluationState(listed).candidateShares.filter((x) => x.assignmentId === t.id).length, 0);
  // A passport published after the invitation does not show the pending private request.
  let s = hide(t.state, 'olivier', { visibility: 'private' });
  s = ok(invitePrivatePassport(s, 'buyer', t.id, t.role, emailOf(s, 'olivier')));
  s = { ...s, passports: s.passports.map((p) => (p.ownerId === 'olivier' ? { ...p, visibility: 'public' as const } : p)) };
  assert.equal(findTeamCandidates(s, 'buyer', t.id, 'Olivier')[0].access, 'none');
});

const twoRequests = (person: 'olivier', listedAfter: boolean) => {
  const t = setup(noPermission(createInitialDemoState()), '\nRole: Logistics Specialist (50 points)\nExperience:\n- Mandatory: At least 1 year of experience in logistics (100%)');
  const second = findAssignment(t.state, t.id)!.rubricVersions.at(-1)!.roles[1].id;
  let s = hide(t.state, person, { visibility: 'private' });
  s = ok(invitePrivatePassport(s, 'buyer', t.id, t.role, emailOf(s, person)));
  s = ok(invitePrivatePassport(s, 'buyer', t.id, second, emailOf(s, person)));
  if (listedAfter) s = { ...s, passports: s.passports.map((p) => (p.ownerId === person ? { ...p, visibility: 'public' as const } : p)) };
  const [first, later] = getEvaluationState(s).candidateShares.filter((x) => x.assignmentId === t.id);
  return { ...t, s, first: first.id, later: later.id };
};
const chosen = { recordIds: ['wr-olivier-declared'], credentialIds: [] };
const readRefs = (s: DemoState, id: string) => rows(s, id)[0].evaluation!.snapshot.items.map((i) => i.refId);

test('granting one of two private requests still reads exactly the selection', () => {
  const t = twoRequests('olivier', true);
  const s = ok(respondToTeamShare(t.s, 'olivier', t.first, 'granted', chosen));
  assert.deepEqual(readRefs(s, t.id), ['wr-olivier-declared']);
});

test('withdrawing one position’s grant leaves the other position’s grant standing', () => {
  const t = twoRequests('olivier', false);
  let s = ok(respondToTeamShare(t.s, 'olivier', t.first, 'granted', chosen));
  s = ok(respondToTeamShare(s, 'olivier', t.later, 'granted', chosen));
  s = ok(respondToTeamShare(s, 'olivier', t.first, 'revoked'));
  const [withdrawn, kept] = rows(s, t.id);
  assert.equal(withdrawn.access, 'withdrawn');
  assert.ok(withdrawn.changes.length > 0);
  assert.equal(kept.access, 'granted');
  assert.equal(kept.changes.length, 0);
});

test('the holder’s most recent answer counts, whichever request was sent first', () => {
  const t = twoRequests('olivier', false);
  let s = ok(respondToTeamShare(t.s, 'olivier', t.later, 'declined'));
  s = ok(respondToTeamShare(s, 'olivier', t.first, 'granted', chosen));
  assert.equal(access(s, t.id, 'olivier'), 'granted');
  assert.deepEqual(readRefs(s, t.id), ['wr-olivier-declared']);
});

test('an address stays listed as awaiting until its holder grants, even if they already sit in that position', () => {
  const t = setup(createInitialDemoState());
  let s = ok(nominateTeamMember(t.state, 'buyer', t.id, t.role, 'olivier'));
  s = ok(invitePrivatePassport(s, 'buyer', t.id, t.role, emailOf(s, 'olivier')));
  const matrix = getTeamMatrix(s, 'buyer', t.id);
  assert.ok(matrix.authorized);
  assert.deepEqual(matrix.roles[0].awaiting, [emailOf(s, 'olivier').toLowerCase()]);
});

test('the walkthrough still appears when a fictional holder has made their own choice', () => {
  const fresh = createInitialDemoState();
  const stripped = { ...fresh, evaluation: { ...getEvaluationState(fresh), assignments: getEvaluationState(fresh).assignments.filter((a) => a.externalReference !== SEEDED_TEAM_REFERENCE) } };
  const s = withSeededTeamEvaluation(hide({ ...stripped, evaluationPermissions: [{ personId: 'olivier' as const, status: 'withdrawn' as const, updatedAt: '2026-01-01' }] }, 'aline', { visibility: 'private' }));
  const seeded = getEvaluationState(s).assignments.find((a) => a.externalReference === SEEDED_TEAM_REFERENCE);
  assert.ok(seeded);
  assert.equal(s.evaluationPermissions!.find((p) => p.personId === 'olivier')!.status, 'withdrawn');
  assert.ok(rows(s, seeded!.id).every((r) => r.member.personId !== 'olivier' && r.member.personId !== 'aline'));
});

test('a declined private request is never shown against a name', () => {
  const t = setup(createInitialDemoState());
  let s = hide(t.state, 'olivier', { visibility: 'private' });
  s = ok(invitePrivatePassport(s, 'buyer', t.id, t.role, emailOf(s, 'olivier')));
  s = ok(respondToTeamShare(s, 'olivier', shareFor(s, t.id, 'olivier').id, 'declined'));
  s = { ...s, passports: s.passports.map((p) => (p.ownerId === 'olivier' ? { ...p, visibility: 'public' as const } : p)) };
  assert.equal(findTeamCandidates(s, 'buyer', t.id, 'Olivier')[0].access, 'none');
  // The refusal still blocks, even with standing permission.
  assert.equal(nominateTeamMember(s, 'buyer', t.id, t.role, 'olivier').error, 'passport_access_required');
});

test('a private refusal leaves a named request looking exactly as it did', () => {
  const t = setup(noPermission(createInitialDemoState()));
  let s = hide(t.state, 'olivier', { visibility: 'private' });
  s = ok(invitePrivatePassport(s, 'buyer', t.id, t.role, emailOf(s, 'olivier')));
  const invitation = shareFor(s, t.id, 'olivier').id;
  s = { ...s, passports: s.passports.map((p) => (p.ownerId === 'olivier' ? { ...p, visibility: 'public' as const } : p)) };
  s = ok(requestPassportAccess(s, 'buyer', t.id, 'olivier', t.role));
  const view = (x: DemoState) => {
    const m = getTeamMatrix(x, 'buyer', t.id);
    assert.ok(m.authorized);
    return [access(x, t.id, 'olivier'), m.roles[0].awaiting];
  };
  const before = view(s);
  s = ok(respondToTeamShare(s, 'olivier', invitation, 'declined'));
  assert.deepEqual(view(s), before);
});

test('a second position stays awaiting after the first is granted', () => {
  const t = twoRequests('olivier', false);
  const s = ok(respondToTeamShare(t.s, 'olivier', t.first, 'granted', chosen));
  const m = getTeamMatrix(s, 'buyer', t.id);
  assert.ok(m.authorized);
  assert.deepEqual(m.roles.map((r) => r.awaiting.length), [0, 1]);
});

test('declining a private request leaves a grant given by name untouched, in either order', () => {
  for (const namedFirst of [true, false]) {
    const t = setup(noPermission(createInitialDemoState()));
    const relist = (x: DemoState, visibility: 'public' | 'private') => ({ ...x, passports: x.passports.map((p) => (p.ownerId === 'olivier' ? { ...p, visibility } : p)) });
    const named = (x: DemoState) => {
      const asked = ok(requestPassportAccess(x, 'buyer', t.id, 'olivier', t.role));
      return ok(respondToTeamShare(asked, 'olivier', shareFor(asked, t.id, 'olivier').id, 'granted'));
    };
    const invite = (x: DemoState) => ok(invitePrivatePassport(relist(x, 'private'), 'buyer', t.id, t.role, emailOf(x, 'olivier')));
    let s = namedFirst ? invite(named(t.state)) : relist(named(relist(invite(t.state), 'public')), 'private');
    const invitation = getEvaluationState(s).candidateShares.find((x) => x.assignmentId === t.id && x.holderSelects)!.id;
    const view = (x: DemoState) => [access(x, t.id, 'olivier'), rows(x, t.id).map((r) => r.changes)];
    s = relist(s, 'public');
    const before = view(s);
    s = ok(respondToTeamShare(s, 'olivier', invitation, 'declined'));
    assert.deepEqual(view(s), before, `named ${namedFirst ? 'first' : 'second'}`);
  }
});
