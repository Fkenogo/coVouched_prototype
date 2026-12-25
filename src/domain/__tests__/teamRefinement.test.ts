import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TEAM_SAMPLE_TORS,
  addAwaitingPassport,
  addInstitutionalShortlistCandidate,
  addManualDocumentText,
  addTeamMember,
  amendTeamRequirements,
  approveRubric,
  approveTeamRequirements,
  assignPanelMember,
  conflictBlock,
  createInitialDemoState,
  createReportDraft,
  createTeamEvaluation,
  declareConflict,
  degreeLevel,
  draftTeamRequirements,
  evaluateTeamMember,
  exportTeamMatrix,
  findAssignment,
  findTeamCandidates,
  formatYears,
  getEvaluationState,
  getTeamMatrix,
  parseTeamRequirements,
  reassignReviewer,
  recordTeamDecision,
  recuseReviewer,
  removeTeamMember,
  requestPassportAccess,
  respondToCandidateShare,
  revokeCandidateShare,
  saveTeamDraft,
  teamMembers,
  transitionAssignment,
  yearsToMonths,
  searchInstitutionalCandidates,
  closeClarification,
  needsReview,
  parseMonths,
  revokeInstitutionalShortlistShare,
  updateAssignmentDraft,
  type DemoState,
  type EvaluationResult,
  type PersonaId,
} from '../index';

/** These journeys start with nobody having given standing permission. */
const unpermitted = (): DemoState => ({ ...createInitialDemoState(), evaluationPermissions: [] });

const ok = (r: EvaluationResult): DemoState => {
  assert.equal(r.error, undefined);
  return r.nextState;
};

function create(state: DemoState, title = 'Synthetic team', externalReference?: string) {
  const res = createTeamEvaluation(state, 'buyer', { orgId: 'org-glpa', workspaceType: 'procurement', title, externalReference });
  const next = ok(res);
  return { state: next, id: (res.data as { assignmentId: string }).assignmentId };
}

/** One role with one requirement, approved. */
function approvedWith(requirement: string, state = unpermitted()) {
  let { state: s, id } = create(state);
  s = ok(addManualDocumentText(s, 'buyer', id, { name: 't.txt', category: 'tor', text: `Role: Communications Lead\nQualifications:\n- Mandatory: ${requirement}` }));
  s = ok(draftTeamRequirements(s, 'buyer', id, [findAssignment(s, id)!.sourceDocuments!.at(-1)!.id]));
  s = ok(approveTeamRequirements(s, 'buyer', id, { complianceOnly: false }));
  return { state: s, id, role: findAssignment(s, id)!.rubricVersions.at(-1)!.roles[0].id };
}

function grant(state: DemoState, id: string, person: Exclude<PersonaId, 'visitor'>) {
  state = ok(requestPassportAccess(state, 'buyer', id, person));
  const share = getEvaluationState(state).candidateShares.filter((s) => s.assignmentId === id && s.personId === person).at(-1)!;
  return { state: ok(respondToCandidateShare(state, person, share.id, 'granted')), shareId: share.id };
}

function evaluated(requirement: string, person: Exclude<PersonaId, 'visitor'>, seed?: DemoState) {
  let { state, id, role } = approvedWith(requirement, seed);
  state = grant(state, id, person).state;
  state = ok(addTeamMember(state, 'buyer', id, role, person));
  const member = teamMembers(state, findAssignment(state, id)!)[0];
  state = ok(evaluateTeamMember(state, 'buyer', id, member.key));
  const matrix = getTeamMatrix(state, 'buyer', id);
  assert.ok(matrix.authorized);
  return { state, id, role, member, row: matrix.roles[0].rows[0] };
}

test('the system assigns unique permanent references; names may repeat', () => {
  const a = create(unpermitted(), 'Same name', ' TOR/77 ');
  const b = create(a.state, 'Same name', 'TOR/77');
  const refs = getEvaluationState(b.state).assignments.map((x) => x.reference);
  assert.equal(new Set(refs).size, refs.length);
  const [first, second] = [findAssignment(b.state, a.id)!, findAssignment(b.state, b.id)!];
  assert.match(first.reference, /^EV-2026-\d{4}$/);
  assert.notEqual(first.reference, second.reference);
  assert.equal(first.externalReference, 'TOR/77');
  // reload
  const reloaded = JSON.parse(JSON.stringify(b.state)) as DemoState;
  assert.equal(findAssignment(reloaded, a.id)!.reference, first.reference);
  assert.notEqual(create(reloaded).id, b.id);
  assert.equal(createTeamEvaluation(b.state, 'buyer', { orgId: 'org-glpa', workspaceType: 'procurement', title: '  ' }).error, 'assignment_fields_required');
});

test('years are read and shown without losing months', () => {
  assert.equal(yearsToMonths('10'), 120);
  assert.equal(yearsToMonths('2,5'), 30);
  assert.equal(yearsToMonths('9.67'), 116);
  assert.equal(yearsToMonths(''), null);
  assert.ok(Number.isNaN(yearsToMonths('abc')));
  assert.equal(formatYears(116, 'en'), '9 years 8 months');
  assert.equal(formatYears(120, 'en'), '10 years');
  assert.equal(formatYears(13, 'fr'), '1 an 1 mois');
  const months = (line: string) => parseTeamRequirements(`Role: A\nExperience:\n- ${line}`, 'x').roles[0].criteria[0].months;
  assert.equal(months('At least 10 years of experience'), 120);
  assert.equal(months('At least 2.5 years of experience'), 30);
  assert.equal(months('Au moins 2,5 ans d’expérience'), 30);
  assert.equal(months('At least 9 years and 8 months of experience'), 116);
  assert.equal(months('At least 18 months of experience'), 18);
});

test('ten years required against nine years eight months is a shortfall, private records excluded', () => {
  const { row } = evaluated('At least 10 years of experience in communications', 'olivier');
  const cell = row.cells[0];
  assert.equal(cell.status, 'partly_met');
  assert.equal(cell.result!.qualifyingMonths, 116);
  assert.match(cell.result!.gapsEn.join(' '), /9 years 8 months.*10 years/);
  assert.ok(!row.evaluation!.snapshot.items.some((i) => /private/i.test(i.label)));
});

test('year-only dates stay for human review', () => {
  const { row } = evaluated('At least 3 years of experience in logistics', 'esther');
  assert.equal(row.cells[0].status, 'pending_verification');
});

test('job titles and licences are not academic degrees', () => {
  for (const title of ['Certified Scrum Master', 'Scrum Master certification', 'Master Electrician', 'Driving licence', 'Driving Licence in logistics', 'Master Trainer certificate', 'Permis / licence de conduire', 'Bachelor party planning', 'Postgraduate certificate in teaching']) {
    assert.equal(degreeLevel(title), undefined, title);
  }
  const degrees: [string, number][] = [
    ['BSc Public Health', 1], ['Bachelor degree in communications', 1], ['Bachelor’s degree', 1], ['Bachelor of Arts', 1], ['Bachelor in Economics', 1], ['Licence en communication', 1], ['Licence universitaire', 1],
    ['Master of Public Health', 2], ['Master’s degree in statistics', 2], ['Masters in Communications', 2], ['Master degree', 2], ['MSc Logistics', 2], ['MBA', 2], ['Master en santé publique', 2], ['Postgraduate degree in law', 2], ['Maîtrise en gestion', 2], ['Bachelor’s or Master’s degree', 1], ['PhD', 3], ['Doctorate in Economics', 3],
  ];
  for (const [title, level] of degrees) assert.equal(degreeLevel(title), level, title);

  for (const title of ['Scrum Master certification in communications', 'Master Electrician (communications)', 'Driving licence communications']) {
    const seed = unpermitted();
    seed.credentials = seed.credentials.map((c) => (c.id === 'cred-olivier-degree' ? { ...c, title } : c));
    const { row } = evaluated('Bachelor degree in communications', 'olivier', seed);
    assert.notEqual(row.cells[0].status, 'met', title);
    assert.notEqual(row.cells[0].status, 'partly_met', title);
  }
  assert.equal(evaluated('Bachelor degree in communications', 'olivier').row.cells[0].status, 'met');
});

test('a conflicted reviewer is denied every protected action and cannot undo or sidestep it', () => {
  let { state, id, role, member } = evaluated('Bachelor degree in communications', 'olivier');
  state = ok(assignPanelMember(state, 'buyer', id, 'buyer', 'chair'));
  state = ok(assignPanelMember(state, 'buyer', id, 'buyer-evaluator', 'evaluator'));
  state = ok(declareConflict(state, 'buyer', id, true, 'Synthetic conflict'));
  const draft = { docIds: [], roles: [], scoringNotes: [] };
  const criterionId = findAssignment(state, id)!.rubricVersions.at(-1)!.criteria[0].id;
  const denied: Record<string, () => { error?: string }> = {
    draft: () => draftTeamRequirements(state, 'buyer', id, []),
    save: () => saveTeamDraft(state, 'buyer', id, draft),
    document: () => addManualDocumentText(state, 'buyer', id, { name: 'n', category: 'tor', text: 'Role: X' }),
    amend: () => amendTeamRequirements(state, 'buyer', id),
    approve: () => approveTeamRequirements(state, 'buyer', id, { complianceOnly: true }),
    approveRubric: () => approveRubric(state, 'buyer', id),
    request: () => requestPassportAccess(state, 'buyer', id, 'aline'),
    add: () => addTeamMember(state, 'buyer', id, role, 'olivier'),
    awaiting: () => addAwaitingPassport(state, 'buyer', id, role, 'Someone'),
    remove: () => removeTeamMember(state, 'buyer', id, member.key),
    shortlist: () => addInstitutionalShortlistCandidate(state, 'buyer', id, role, 'aline'),
    evaluate: () => evaluateTeamMember(state, 'buyer', id, member.key, 'again'),
    decide: () => recordTeamDecision(state, 'buyer', id, member.key, criterionId, { status: 'met', rationale: 'r' }),
    transition: () => transitionAssignment(state, 'buyer', id, 'approval', 'r'),
    report: () => createReportDraft(state, 'buyer', id),
    csv: () => exportTeamMatrix(state, 'buyer', id, 'csv'),
    markdown: () => exportTeamMatrix(state, 'buyer', id, 'markdown'),
    withdrawOther: () => recuseReviewer(state, 'buyer', id, 'buyer-evaluator', 'r'),
  };
  for (const [name, action] of Object.entries(denied)) assert.equal(action().error, 'reviewer_conflict', name);
  assert.equal(declareConflict(state, 'buyer', id, false, '').error, 'conflict_already_declared');

  // Recusing stays possible. Choosing one's own successor does not.
  const recused = ok(recuseReviewer(state, 'buyer', id, 'buyer', 'Stepping back'));
  assert.ok(conflictBlock(recused, 'buyer', id));
  assert.equal(reassignReviewer(state, 'buyer', id, 'buyer', 'buyer-approver', 'Conflict').error, 'reviewer_conflict');
});

test('replacing a recused reviewer needs someone independent and never lifts the recusal', () => {
  let { state, id } = evaluated('Bachelor degree in communications', 'olivier');
  state = ok(assignPanelMember(state, 'buyer', id, 'buyer', 'chair'));
  state = ok(assignPanelMember(state, 'buyer', id, 'buyer-evaluator', 'evaluator'));
  state = ok(recuseReviewer(state, 'buyer-evaluator', id, 'buyer-evaluator', 'Stepping back'));

  assert.equal(reassignReviewer(state, 'buyer-evaluator', id, 'buyer-evaluator', 'buyer-approver', 'r').error, 'reviewer_recused');
  assert.equal(reassignReviewer(state, 'buyer', id, 'buyer-evaluator', 'aline', 'r').error, 'reviewer_not_available');

  const handed = ok(reassignReviewer(state, 'buyer', id, 'buyer-evaluator', 'buyer-approver', 'Replaced after recusal'));
  assert.equal(conflictBlock(handed, 'buyer-evaluator', id), 'reviewer_recused');
  assert.equal(exportTeamMatrix(handed, 'buyer-evaluator', id, 'csv').ok, false);
  assert.equal(assignPanelMember(handed, 'buyer', id, 'buyer-evaluator', 'evaluator').error, 'reviewer_not_available');
  assert.equal(assignPanelMember(handed, 'buyer', id, 'aline', 'evaluator').error, 'reviewer_not_available');
});

test('a replacement appointed as approver can stand in when the chair is conflicted', () => {
  let { state, id } = evaluated('Bachelor degree in communications', 'olivier');
  state = ok(assignPanelMember(state, 'buyer', id, 'buyer', 'chair'));
  state = ok(assignPanelMember(state, 'buyer', id, 'buyer-approver', 'approver'));
  state = ok(declareConflict(state, 'buyer', id, true, 'Synthetic conflict'));
  const handed = ok(reassignReviewer(state, 'buyer-approver', id, 'buyer', 'buyer-evaluator', 'Chair conflicted'));
  assert.equal(conflictBlock(handed, 'buyer', id), 'reviewer_conflict');
  assert.equal(conflictBlock(handed, 'buyer-evaluator', id), null);
});

test('the matrix carries the standard columns, blanks missing numbers, and exports the same table', () => {
  let { state, id } = create(unpermitted(), 'Weighted', 'CLIENT-9');
  const tor = TEAM_SAMPLE_TORS[1];
  state = ok(addManualDocumentText(state, 'buyer', id, { name: tor.name, category: 'tor', text: tor.text }));
  state = ok(draftTeamRequirements(state, 'buyer', id, [findAssignment(state, id)!.sourceDocuments!.at(-1)!.id]));
  state = ok(approveTeamRequirements(state, 'buyer', id, { complianceOnly: false }));
  const role = findAssignment(state, id)!.rubricVersions.at(-1)!.roles[0].id;
  state = grant(state, id, 'olivier').state;
  state = ok(addTeamMember(state, 'buyer', id, role, 'olivier'));
  const member = teamMembers(state, findAssignment(state, id)!)[0];
  state = ok(evaluateTeamMember(state, 'buyer', id, member.key));
  const row = () => {
    const m = getTeamMatrix(state, 'buyer', id);
    assert.ok(m.authorized);
    return m.roles[0].rows[0];
  };
  assert.equal(row().score, null);
  assert.equal(row().weightedScore, null);
  assert.equal(row().mandatory.total, 2);
  assert.ok(row().evidenceCount > 0);
  const scored = findAssignment(state, id)!.rubricVersions.at(-1)!.criteria.filter((c) => c.roleId === role && c.weightPercent > 0);
  for (const c of scored) state = ok(recordTeamDecision(state, 'buyer', id, member.key, c.id, { status: 'met', rationale: 'checked', score: 50 }));
  assert.equal(row().score, 50);
  assert.equal(row().weightedScore, 20);
  assert.equal(row().mandatory.status, 'met');

  const csv = exportTeamMatrix(state, 'buyer', id, 'csv').content!;
  assert.ok(csv.includes('Role,Weight,Candidate,Mandatory compliance,Evidence,Score,Weighted score'));
  assert.ok(csv.includes('CLIENT-9'));
  assert.match(csv, /^Communications Lead,40,Olivier[^,]*,Met \(2 of 2\),"3 item\(s\), 2 confirmed",50,20$/m);
  assert.match(csv, /^Supply and Logistics Specialist,40,Vacant,,,,$/m);
  const md = exportTeamMatrix(state, 'buyer', id, 'markdown').content!;
  assert.ok(md.includes('| Role | Weight | Candidate | Mandatory compliance | Evidence | Score | Weighted score |'));

  // compliance-only: no numbers at all
  const plain = approvedWith('Bachelor degree in communications');
  assert.match(exportTeamMatrix(plain.state, 'buyer', plain.id, 'csv').content!, /^Communications Lead,,Vacant,,,,$/m);
});

test('demo passports are found, requested, granted and withdrawn through the normal controls', () => {
  let { state, id, role } = approvedWith('Bachelor degree in communications');
  assert.equal(findTeamCandidates(state, 'buyer', id, 'Olivier')[0].access, 'none');
  assert.equal(findTeamCandidates(state, 'buyer', id, 'Esther')[0].access, 'none');
  assert.equal(addTeamMember(state, 'buyer', id, role, 'olivier').error, 'passport_access_required');
  const granted = grant(state, id, 'olivier');
  state = ok(addTeamMember(granted.state, 'buyer', id, role, 'olivier'));
  state = ok(revokeCandidateShare(state, 'olivier', granted.shareId));
  const key = teamMembers(state, findAssignment(state, id)!)[0].key;
  assert.equal(evaluateTeamMember(state, 'buyer', id, key).error, 'passport_access_required');
});

test('institutional search never exposes or matches skills the owner has hidden', () => {
  const state = unpermitted();
  const hidden = 'Zeta Hidden Skill';
  state.people = { ...state.people, jeanne: { ...state.people.jeanne, skills: [hidden] } };
  state.passports = state.passports.map((p) => (p.ownerId === 'jeanne' ? { ...p, status: 'active', visibility: 'public' } : p));
  state.passportDraft = { ownerId: 'jeanne', fields: { skills: 'private' }, qualifications: [], languages: [], skills: [hidden] } as never;
  const created = createTeamEvaluation(state, 'daniel', { orgId: 'org-northfield', workspaceType: 'recruitment', title: 'Search' });
  const withAssignment = ok(created);
  const assignmentId = (created.data as { assignmentId: string }).assignmentId;
  const search = (query: string) => {
    const res = searchInstitutionalCandidates(withAssignment, 'daniel', assignmentId, { query });
    assert.ok(res.authorized);
    return res.candidates;
  };
  assert.equal(search(hidden).length, 0);
  assert.ok(search('Jeanne').length === 1);
  assert.ok(!JSON.stringify(search('Jeanne')).includes(hidden));
});

test('R2: only academic forms of master, maîtrise, bachelor and licence count as degrees', () => {
  for (const title of [
    'Attestation de maîtrise des outils de communications',
    'Masters Swimming communications volunteer certificate',
    'Master of Ceremonies and communications certificate',
    'Station Master in Bujumbura',
    'Web Master en chef',
    'Quiz Master’s award',
    'Grand Master of Chess',
    "maîtrise de l'anglais",
    'Licence de conduire',
    'Bachelor party planning',
  ])
    assert.equal(degreeLevel(title), undefined, title);
  const levels: [string, number][] = [
    ['Master 2 in communications', 2],
    ['Master de communications', 2],
    ['Master, Public Health', 2],
    ['Master de droit', 2],
    ["At least a Master's degree in law", 2],
    ['Master of Public Health', 2],
    ['Maîtrise en santé publique', 2],
    ['Bachelor', 1],
    ['Bachelor (Honours) in Law', 1],
    ['Degree: Bachelor', 1],
    ['Licence de droit', 1],
    ['Diplôme de licence', 1],
    ['Licence professionnelle en logistique', 1],
  ];
  for (const [title, level] of levels) assert.equal(degreeLevel(title), level, title);
});

test('R2: a level word that cannot be read goes to review, and compound durations are never misread', () => {
  for (const text of ['Master Trainer in communications', 'Maîtrise des communications', 'Bachelor standing in law'])
    assert.equal(needsReview('qualification', text, ['communication'], null), true, text);
  assert.equal(parseMonths('twenty-five years of experience'), null);
  assert.equal(parseMonths('vingt-cinq ans d’expérience'), null);
  assert.equal(parseMonths('10 yrs'), 120);
  assert.equal(parseMonths('five-year experience'), 60);
  assert.equal(needsReview('experience', 'Twenty-five years of experience in logistics', ['logistic'], null), true);
});

test('R2: the exported summary keeps the screen caveats and a permanent reference cannot be overwritten', () => {
  let { state, id } = evaluated('Bachelor degree in communications', 'olivier');
  const open = exportTeamMatrix(state, 'buyer', id, 'csv').content!;
  assert.match(open, /suggestion, not reviewed/i);
  const share = state.evaluation!.candidateShares.find((s) => s.assignmentId === id && s.personId === 'olivier')!;
  state = ok(revokeCandidateShare(state, 'olivier', share.id));
  assert.match(exportTeamMatrix(state, 'buyer', id, 'csv').content!.split('Requirement detail')[0], /access withdrawn/);
  const before = findAssignment(state, id)!.reference;
  assert.equal(updateAssignmentDraft(state, 'buyer', id, { reference: 'GLPA-2026-014' }).error, 'reference_not_editable');
  assert.equal(findAssignment(state, id)!.reference, before);
});

test('R2: unrelated records are not counted as evidence for an unmet requirement', () => {
  const { state, id } = evaluated('Bachelor degree in veterinary surgery', 'olivier');
  const row = (getTeamMatrix(state, 'buyer', id) as Extract<ReturnType<typeof getTeamMatrix>, { authorized: true }>).roles[0].rows[0];
  assert.equal(row.cells[0].status === 'not_met' || row.cells[0].status === 'not_evidenced', true, row.cells[0].status);
  assert.equal(row.evidenceCount, 0);
});

test('R2: an owner blocked by a conflict cannot close clarifications or revoke shortlist shares', () => {
  let { state, id } = evaluated('Bachelor degree in communications', 'olivier');
  state = ok(assignPanelMember(state, 'buyer', id, 'buyer', 'chair'));
  state = ok(declareConflict(state, 'buyer', id, true, 'Synthetic conflict'));
  const withItems = {
    ...state,
    evaluation: {
      ...state.evaluation!,
      assignments: state.evaluation!.assignments.map((a) =>
        a.id === id ? { ...a, clarifications: [{ id: 'clar-r2', status: 'open' } as never], shortlistShares: [{ id: 'share-r2' } as never] } : a
      ),
    },
  };
  assert.equal(closeClarification(withItems, 'buyer', 'clar-r2').error, 'reviewer_conflict');
  assert.equal(revokeInstitutionalShortlistShare(withItems, 'buyer', id, 'share-r2').error, 'reviewer_conflict');
});

test('R2: ranged durations read as the lower bound and unreadable ones never pass on subject alone', () => {
  for (const [text, months] of [
    ['3-5 years of experience', 36],
    ['Minimum 5-7 years in logistics', 60],
    ['3 to 5 years', 36],
    ['3 - 5 years', 36],
    ['three to five years', 36],
    ['3 à 5 ans', 36],
  ] as const)
    assert.equal(parseMonths(text), months, text);
  assert.equal(parseMonths('twenty-five years'), null);
  assert.equal(needsReview('qualification', 'dix-huit mois en logistique', ['logistique'], null), true);
  assert.equal(needsReview('qualification', 'twenty-five years in logistics', ['logistic'], null), true);
  assert.equal(degreeLevel('Licence en cours de validité'), undefined);
});
