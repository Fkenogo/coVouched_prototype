import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../index';
import type { DemoState, InstitutionalPermission } from '../index';

const ORG = 'org-glpa';
const DRAFT_ASSIGNMENT = 'asg-glpa-2026-021';
const APPROVED_ASSIGNMENT = 'asg-glpa-feasibility';
const seed = () => d.withSeededTeamEvaluation(d.createInitialDemoState());
const member = (s: DemoState, id: string) => s.institutional!.memberships.find((m) => m.id === id)!;
const ok = <T extends { nextState: DemoState; error?: string }>(r: T): DemoState => {
  assert.equal(r.error, undefined);
  return r.nextState;
};

/**
 * Changes Diane's own permissions through the same normal access-editor command, using a second
 * administrator (Solange, granted administrator access first) because nobody may edit their own.
 */
const restrictBuyer = (base: DemoState, permissions: InstitutionalPermission[]) => {
  let s = base;
  s = ok(d.updateMemberAccess(s, 'buyer', 'mem-glpa-approver', { permissions: [...member(s, 'mem-glpa-buyer').permissions] }));
  s = ok(d.updateMemberAccess(s, 'buyer-approver', 'mem-glpa-buyer', { permissions }));
  return s;
};

const TOR_TEXT = [
  'Role: Lead Engineer (weight: 4 points)',
  'Mandatory: Degree in engineering; submit diploma.',
  'General experience: minimum 3 years of relevant experience (100%, max 100 points).',
].join('\n');

const attachManual = (s: DemoState, assignmentId = DRAFT_ASSIGNMENT) => {
  const res = d.addManualDocumentText(s, 'buyer', assignmentId, { name: 'manual-tor.txt', category: 'tor', text: TOR_TEXT });
  return { state: ok(res), docId: (res.data as { documentId: string }).documentId };
};

const seededTeamDraft = () => {
  let s = seed();
  const created = d.createTeamEvaluation(s, 'buyer', { orgId: ORG, workspaceType: 'procurement', title: 'Separation team' });
  s = ok(created);
  const id = (created.data as { assignmentId: string }).assignmentId;
  const tor = d.TEAM_SAMPLE_TORS.find((t) => t.id === 'weighted')!;
  s = ok(d.addManualDocumentText(s, 'buyer', id, { name: tor.name, category: 'tor', text: tor.text }));
  const docId = d.findAssignment(s, id)!.sourceDocuments!.at(-1)!.id;
  s = ok(d.draftTeamRequirements(s, 'buyer', id, [docId]));
  return { state: s, id, docId };
};

test('tor.manage allows TOR intake but cannot author or apply rubric drafts, criteria, weights or amendments', () => {
  // Prepare a populated draft and instrument under the full seeded administrator.
  let s = ok(d.applyTorExtraction(seed(), 'buyer', DRAFT_ASSIGNMENT, 'tor-feasibility'));
  const prepared = attachManual(s);
  s = ok(d.generateInstrumentFromDocuments(prepared.state, 'buyer', DRAFT_ASSIGNMENT, [prepared.docId]));
  const before = d.findAssignment(s, DRAFT_ASSIGNMENT)!;
  const criterionId = before.rubricVersions.find((r) => r.status === 'draft')!.criteria[0].id;
  const roleId = before.rubricVersions.find((r) => r.status === 'draft')!.roles[0].id;
  const itemId = before.instrumentDraft!.items[0].id;
  const roleKey = before.instrumentDraft!.items[0].roleKey;
  const docsBefore = before.sourceDocuments!.length;

  const restricted = restrictBuyer(s, ['tor.manage']);

  // TOR intake and reading remain available.
  const added = d.addManualDocumentText(restricted, 'buyer', DRAFT_ASSIGNMENT, { name: 'extra.txt', category: 'tor', text: 'Additional TOR excerpt.' });
  assert.equal(added.error, undefined);
  assert.equal(d.findAssignment(added.nextState, DRAFT_ASSIGNMENT)!.sourceDocuments!.length, docsBefore + 1);
  assert.equal(d.findAssignment(restricted, DRAFT_ASSIGNMENT)!.rubricVersions.length, before.rubricVersions.length);

  const denied = (r: { error?: string }) => assert.equal(r.error, 'institutional_permission_required');
  denied(d.generateInstrumentFromDocuments(restricted, 'buyer', DRAFT_ASSIGNMENT, [prepared.docId]));
  denied(d.updateProposedRequirement(restricted, 'buyer', DRAFT_ASSIGNMENT, itemId, { titleEn: 'Changed' }));
  denied(d.updateProposedRoleWeight(restricted, 'buyer', DRAFT_ASSIGNMENT, roleKey, 2));
  denied(
    d.addProposedRequirement(restricted, 'buyer', DRAFT_ASSIGNMENT, {
      roleKey,
      roleTitleEn: 'Lead Engineer',
      roleTitleFr: 'Lead Engineer',
      roleKind: 'expert',
      roleWeightPoints: 4,
      category: 'qualification',
      mandatory: true,
      titleEn: 'Extra',
      titleFr: 'Extra',
      descriptionEn: 'Extra',
      descriptionFr: 'Extra',
      maxPoints: 100,
      weightPercent: 0,
      scoringRule: 'pass_fail',
      acceptableEvidenceEn: 'Diploma',
      acceptableEvidenceFr: 'Diplôme',
      sourceDocId: prepared.docId,
      sourceDocName: 'split.csv',
    })
  );
  denied(d.removeProposedRequirement(restricted, 'buyer', DRAFT_ASSIGNMENT, itemId));
  denied(d.applyInstrumentDraftToRubric(restricted, 'buyer', DRAFT_ASSIGNMENT));
  denied(d.applyTorExtraction(restricted, 'buyer', DRAFT_ASSIGNMENT, 'tor-feasibility'));
  denied(d.updateRubricCriterion(restricted, 'buyer', DRAFT_ASSIGNMENT, criterionId, { titleEn: 'Changed' }));
  denied(d.updateRubricRole(restricted, 'buyer', DRAFT_ASSIGNMENT, roleId, { weightPoints: 1 }));
  denied(d.createRubricAmendment(restricted, 'buyer', APPROVED_ASSIGNMENT, { reason: 'r', authority: 'a' }));
  denied(d.createRubricAmendment(restricted, 'buyer', DRAFT_ASSIGNMENT, { reason: 'r', authority: 'a' }));

  // Nothing on the draft rubric or instrument changed after the refusals.
  const after = d.findAssignment(restricted, DRAFT_ASSIGNMENT)!;
  assert.deepEqual(after.rubricVersions, before.rubricVersions);
  assert.deepEqual(after.instrumentDraft, before.instrumentDraft);
});

test('rubric.edit allows generation, edits, application and amendment drafts but cannot add TOR sources or approve', () => {
  const prepared = attachManual(seed());
  let s = restrictBuyer(prepared.state, ['rubric.edit']);

  const denied = (r: { error?: string }) => assert.equal(r.error, 'institutional_permission_required');
  denied(d.addManualDocumentText(s, 'buyer', DRAFT_ASSIGNMENT, { name: 'x.txt', category: 'tor', text: 'Role: Lead' }));
  denied(
    d.attachSourceDocument(s, 'buyer', DRAFT_ASSIGNMENT, {
      name: 'x.txt',
      category: 'tor',
      format: 'txt',
      sizeBytes: 10,
      extractionStatus: 'extracted',
      extractionNoteEn: 'x',
      extractionNoteFr: 'x',
      extractedText: 'Role: Lead',
      sections: [],
    })
  );
  denied(d.applyTorExtraction(s, 'buyer', DRAFT_ASSIGNMENT, 'tor-feasibility'));
  denied(d.approveRubric(s, 'buyer', DRAFT_ASSIGNMENT));

  // Generation, review edits, weights and application all work with rubric.edit alone.
  s = ok(d.generateInstrumentFromDocuments(s, 'buyer', DRAFT_ASSIGNMENT, [prepared.docId]));
  const draft = d.findAssignment(s, DRAFT_ASSIGNMENT)!.instrumentDraft!;
  assert.equal(draft.items.length, 2);
  const item = draft.items[0];
  s = ok(d.updateProposedRequirement(s, 'buyer', DRAFT_ASSIGNMENT, item.id, { titleEn: 'Degree in engineering' }));
  s = ok(d.updateProposedRoleWeight(s, 'buyer', DRAFT_ASSIGNMENT, item.roleKey, 5));
  s = ok(d.updateProposedRequirement(s, 'buyer', DRAFT_ASSIGNMENT, item.id, { reviewStatus: 'accepted' }));
  s = ok(d.updateProposedRequirement(s, 'buyer', DRAFT_ASSIGNMENT, draft.items[1].id, { reviewStatus: 'accepted' }));
  s = ok(d.applyInstrumentDraftToRubric(s, 'buyer', DRAFT_ASSIGNMENT));
  const rubric = d.findAssignment(s, DRAFT_ASSIGNMENT)!.rubricVersions.find((r) => r.status === 'draft')!;
  assert.equal(rubric.roles.length, 1);
  assert.equal(rubric.roles[0].weightPoints, 5);
  assert.equal(rubric.criteria.length, 2);
  s = ok(d.updateRubricCriterion(s, 'buyer', DRAFT_ASSIGNMENT, rubric.criteria[0].id, { titleEn: 'Updated degree' }));
  s = ok(d.updateRubricRole(s, 'buyer', DRAFT_ASSIGNMENT, rubric.roles[0].id, { weightPoints: 6 }));
  assert.equal(d.approveRubric(s, 'buyer', DRAFT_ASSIGNMENT).error, 'institutional_permission_required');
  assert.equal(d.approveRubric(s, 'buyer', APPROVED_ASSIGNMENT).error, 'institutional_permission_required');

  // Versioned amendment creation is a rubric.edit action; approval still needs rubric.approve.
  s = ok(d.createRubricAmendment(s, 'buyer', APPROVED_ASSIGNMENT, { reason: 'Clarify wording', authority: 'GLPA Chair' }));
  const amended = d.findAssignment(s, APPROVED_ASSIGNMENT)!.rubricVersions.find((r) => r.status === 'draft')!;
  assert.equal(amended.version, 2);
  assert.equal(d.approveRubric(s, 'buyer', APPROVED_ASSIGNMENT).error, 'institutional_permission_required');

  // Team draft generation, editing and amendment start are rubric.edit too.
  const team = seededTeamDraft();
  const teamRestricted = restrictBuyer(team.state, ['rubric.edit', 'assignments.manage']);
  assert.equal(d.approveTeamRequirements(teamRestricted, 'buyer', team.id, { complianceOnly: false }).error, 'institutional_permission_required');
  assert.equal(d.draftTeamRequirements(teamRestricted, 'buyer', team.id, []).error, undefined);
  const teamDraft = d.findAssignment(teamRestricted, team.id)!.teamDraft!;
  assert.equal(
    d.saveTeamDraft(teamRestricted, 'buyer', team.id, { ...teamDraft, scoringNotes: [...teamDraft.scoringNotes, 'Reviewer note'] }).error,
    undefined
  );
  const approvedTeam = ok(d.approveTeamRequirements(team.state, 'buyer', team.id, { complianceOnly: false }));
  const amendmentStart = d.amendTeamRequirements(restrictBuyer(approvedTeam, ['rubric.edit']), 'buyer', team.id);
  assert.equal(amendmentStart.error, undefined);
});

test('combined TOR and rubric commands require both permissions, including assignment creation and updates', () => {
  // tor.manage alone: intake works, but drafting requirements and combined extraction do not.
  const prepared = attachManual(seed());
  let torOnly = restrictBuyer(prepared.state, ['assignments.manage', 'tor.manage']);
  const created = d.createAssignmentDraft(torOnly, 'buyer', {
    reference: 'GLPA-2027-SPLIT-A',
    titleEn: 'Split A',
    buyerOrgId: ORG,
    procurementType: 'technical_consultancy',
    evaluationMethod: 'mandatory_then_weighted',
    submissionsDeadline: '2027-09-01',
  });
  torOnly = ok(created);
  const newId = (created.data as { assignmentId: string }).assignmentId;
  const explicitTor = d.createAssignmentDraft(torOnly, 'buyer', {
    reference: 'GLPA-2027-SPLIT-EXPLICIT',
    titleEn: 'Explicit TOR',
    buyerOrgId: ORG,
    procurementType: 'technical_consultancy',
    evaluationMethod: 'mandatory_then_weighted',
    submissionsDeadline: '2027-09-01',
    torTitle: 'Explicit TOR title',
    torText: 'Explicit TOR text',
  });
  assert.equal(explicitTor.error, undefined);
  const explicitTorAssignment = d.findAssignment(explicitTor.nextState, 'asg-glpa-2027-split-explicit')!;
  assert.equal(explicitTorAssignment.torTitle, 'Explicit TOR title');
  assert.equal(explicitTorAssignment.torText, 'Explicit TOR text');
  const doc = d.addManualDocumentText(torOnly, 'buyer', newId, { name: 'tor.txt', category: 'tor', text: TOR_TEXT });
  assert.equal(doc.error, undefined);
  assert.equal(
    d.draftTeamRequirements(torOnly, 'buyer', newId, [(doc.data as { documentId: string }).documentId]).error,
    'institutional_permission_required'
  );
  assert.equal(d.applyTorExtraction(torOnly, 'buyer', DRAFT_ASSIGNMENT, 'tor-feasibility').error, 'institutional_permission_required');
  assert.equal(d.updateAssignmentDraft(torOnly, 'buyer', newId, { torTitle: 'Changed TOR' }).error, undefined);
  assert.equal(d.approveRubric(torOnly, 'buyer', DRAFT_ASSIGNMENT).error, 'institutional_permission_required');

  // rubric.edit + assignments.manage, without tor.manage: rubric work works, TOR metadata changes fail.
  const editOnly = restrictBuyer(prepared.state, ['assignments.manage', 'rubric.edit']);
  const defaultTorCreated = d.createAssignmentDraft(editOnly, 'buyer', {
    reference: 'GLPA-2027-SPLIT-B',
    titleEn: 'Split B',
    buyerOrgId: ORG,
    procurementType: 'technical_consultancy',
    evaluationMethod: 'mandatory_then_weighted',
    submissionsDeadline: '2027-09-01',
  });
  assert.equal(defaultTorCreated.error, undefined);
  const defaultTorAssignment = d.findAssignment(defaultTorCreated.nextState, 'asg-glpa-2027-split-b')!;
  assert.equal(defaultTorAssignment.torTitle, 'TOR — Split B');
  assert.equal(defaultTorAssignment.torText, '');
  assert.equal(
    d.createAssignmentDraft(editOnly, 'buyer', {
      reference: 'GLPA-2027-SPLIT-C',
      titleEn: 'Split C',
      buyerOrgId: ORG,
      procurementType: 'technical_consultancy',
      evaluationMethod: 'mandatory_then_weighted',
      submissionsDeadline: '2027-09-01',
      torTitle: 'Supplied TOR title',
    }).error,
    'institutional_permission_required'
  );
  assert.equal(d.updateAssignmentDraft(editOnly, 'buyer', DRAFT_ASSIGNMENT, { torText: 'Supplied TOR text' }).error, 'institutional_permission_required');
  const torBefore = {
    title: d.findAssignment(editOnly, DRAFT_ASSIGNMENT)!.torTitle,
    text: d.findAssignment(editOnly, DRAFT_ASSIGNMENT)!.torText,
  };
  // Explicit own properties, even undefined, are TOR-field mutations and must not bypass the gate.
  assert.equal(
    d.updateAssignmentDraft(editOnly, 'buyer', DRAFT_ASSIGNMENT, { torTitle: undefined }).error,
    'institutional_permission_required'
  );
  assert.equal(
    d.updateAssignmentDraft(editOnly, 'buyer', DRAFT_ASSIGNMENT, { torText: undefined }).error,
    'institutional_permission_required'
  );
  assert.equal(
    d.updateAssignmentDraft(editOnly, 'buyer', DRAFT_ASSIGNMENT, { torTitle: undefined, torText: undefined }).error,
    'institutional_permission_required'
  );
  assert.equal(d.findAssignment(editOnly, DRAFT_ASSIGNMENT)!.torTitle, torBefore.title);
  assert.equal(d.findAssignment(editOnly, DRAFT_ASSIGNMENT)!.torText, torBefore.text);
  assert.equal(d.updateAssignmentDraft(editOnly, 'buyer', DRAFT_ASSIGNMENT, { titleEn: 'Renamed only' }).error, undefined);
  assert.equal(
    d.addManualDocumentText(editOnly, 'buyer', DRAFT_ASSIGNMENT, { name: 'extra.txt', category: 'tor', text: TOR_TEXT }).error,
    'institutional_permission_required'
  );
  assert.equal(d.draftTeamRequirements(editOnly, 'buyer', DRAFT_ASSIGNMENT, [prepared.docId]).error, undefined);

  // Both permissions together allow the combined TOR extraction and rubric draft command.
  const both = restrictBuyer(prepared.state, ['tor.manage', 'rubric.edit']);
  const extracted = d.applyTorExtraction(both, 'buyer', DRAFT_ASSIGNMENT, 'tor-feasibility');
  assert.equal(extracted.error, undefined);
  assert.ok(d.findAssignment(extracted.nextState, DRAFT_ASSIGNMENT)!.rubricVersions.at(-1)!.criteria.length > 0);
  assert.ok(d.findAssignment(extracted.nextState, DRAFT_ASSIGNMENT)!.torSourceDoc.includes('Synthetic_TOR_GLPA-2026-014'));

  // Team creation+extraction needs assignments.manage plus both tor.manage and rubric.edit.
  const team = seededTeamDraft();
  const missingTor = restrictBuyer(team.state, ['assignments.manage', 'rubric.edit']);
  const missingRubric = restrictBuyer(team.state, ['assignments.manage', 'tor.manage']);
  assert.equal(
    d.addManualDocumentText(missingTor, 'buyer', team.id, { name: 'extra.txt', category: 'tor', text: TOR_TEXT }).error,
    'institutional_permission_required'
  );
  assert.equal(d.draftTeamRequirements(missingTor, 'buyer', team.id, [team.docId]).error, undefined);
  const addedMissingRubric = d.addManualDocumentText(missingRubric, 'buyer', team.id, { name: 'extra.txt', category: 'tor', text: TOR_TEXT });
  assert.equal(addedMissingRubric.error, undefined);
  assert.equal(
    d.draftTeamRequirements(missingRubric, 'buyer', team.id, [(addedMissingRubric.data as { documentId: string }).documentId]).error,
    'institutional_permission_required'
  );
});

test('rubric.approve alone approves existing drafts without editing, and role, conflict and lifecycle safeguards remain', () => {
  const team = seededTeamDraft();
  let s = ok(d.createRubricAmendment(team.state, 'buyer', APPROVED_ASSIGNMENT, { reason: 'Clarify wording', authority: 'GLPA Chair' }));
  const amendmentDraft = d.findAssignment(s, APPROVED_ASSIGNMENT)!.rubricVersions.find((r) => r.status === 'draft')!;
  const approvedBefore = JSON.stringify(d.findAssignment(s, APPROVED_ASSIGNMENT)!.rubricVersions.filter((r) => r.status === 'approved'));
  const restricted = restrictBuyer(s, ['rubric.approve']);
  const denied = (r: { error?: string }) => assert.equal(r.error, 'institutional_permission_required');

  denied(d.updateRubricCriterion(restricted, 'buyer', APPROVED_ASSIGNMENT, amendmentDraft.criteria[0].id, { titleEn: 'Changed' }));
  denied(d.updateRubricRole(restricted, 'buyer', APPROVED_ASSIGNMENT, amendmentDraft.roles[0].id, { weightPoints: 1 }));
  denied(d.createRubricAmendment(restricted, 'buyer', APPROVED_ASSIGNMENT, { reason: 'r', authority: 'a' }));
  denied(d.draftTeamRequirements(restricted, 'buyer', team.id, [team.docId]));
  denied(d.saveTeamDraft(restricted, 'buyer', team.id, d.findAssignment(restricted, team.id)!.teamDraft!));

  const approvedTeam = d.approveTeamRequirements(restricted, 'buyer', team.id, { complianceOnly: false });
  assert.equal(approvedTeam.error, undefined);
  const approvedRubric = d.approveRubric(restricted, 'buyer', APPROVED_ASSIGNMENT);
  assert.equal(approvedRubric.error, undefined);
  assert.equal(d.findAssignment(approvedRubric.nextState, APPROVED_ASSIGNMENT)!.rubricVersions.filter((r) => r.status === 'approved').length, 1);
  const previousBefore = JSON.parse(approvedBefore)[0];
  const previousAfter = d.findAssignment(approvedRubric.nextState, APPROVED_ASSIGNMENT)!.rubricVersions.find((r) => r.version === previousBefore.version)!;
  assert.deepEqual(previousAfter.roles, previousBefore.roles);
  assert.deepEqual(previousAfter.criteria, previousBefore.criteria);
  assert.equal(previousAfter.approvedAt, previousBefore.approvedAt);
  assert.equal(previousAfter.approvedBy, previousBefore.approvedBy);

  // Approval still needs an owner/chair assignment role and no declared conflict.
  const asEvaluator = ok(d.updateMemberAccess(s, 'buyer', 'mem-glpa-evaluator', { permissions: ['rubric.approve'] }));
  assert.equal(d.approveRubric(asEvaluator, 'buyer-evaluator', APPROVED_ASSIGNMENT).error, 'assignment_not_authorized');
  const conflicted = ok(d.declareConflict(restricted, 'buyer', APPROVED_ASSIGNMENT, true, 'Conflict test'));
  assert.notEqual(d.approveRubric(conflicted, 'buyer', APPROVED_ASSIGNMENT).error, undefined);
  // Lifecycle: approval needs a draft, not an already-locked approved rubric.
  const locked = d.approveRubric(restricted, 'buyer', APPROVED_ASSIGNMENT).nextState;
  assert.equal(d.approveRubric(locked, 'buyer', APPROVED_ASSIGNMENT).error, 'draft_rubric_required');
});

test('revoking a permission stops subsequent changes from an already-prepared draft and leaves approved data intact', () => {
  const prepared = attachManual(seed());
  const approvedSnapshot = JSON.stringify({
    feasibility: d.findAssignment(prepared.state, APPROVED_ASSIGNMENT)!.rubricVersions,
    assessments: d.getEvaluationState(prepared.state).assessments,
    submissions: d.getEvaluationState(prepared.state).submissions,
  });
  const s = ok(d.generateInstrumentFromDocuments(prepared.state, 'buyer', DRAFT_ASSIGNMENT, [prepared.docId]));
  const item = d.findAssignment(s, DRAFT_ASSIGNMENT)!.instrumentDraft!.items[0];
  const draftBefore = JSON.stringify(d.findAssignment(s, DRAFT_ASSIGNMENT)!.rubricVersions);

  // The screen may already hold the generated draft, but the permission is now removed.
  const revoked = restrictBuyer(s, ['tor.manage']);
  assert.equal(
    d.updateProposedRequirement(revoked, 'buyer', DRAFT_ASSIGNMENT, item.id, { reviewStatus: 'accepted' }).error,
    'institutional_permission_required'
  );
  assert.equal(d.applyInstrumentDraftToRubric(revoked, 'buyer', DRAFT_ASSIGNMENT).error, 'institutional_permission_required');
  assert.equal(
    JSON.stringify(d.findAssignment(revoked, DRAFT_ASSIGNMENT)!.rubricVersions),
    draftBefore
  );

  // Previously approved rubric, scores and snapshots are unchanged by the refused operations.
  assert.equal(
    JSON.stringify({
      feasibility: d.findAssignment(revoked, APPROVED_ASSIGNMENT)!.rubricVersions,
      assessments: d.getEvaluationState(revoked).assessments,
      submissions: d.getEvaluationState(revoked).submissions,
    }),
    approvedSnapshot
  );
});

test('createInstitutionalAssignment gates explicit TOR fields while allowing generated defaults under assignments.manage', () => {
  // Set up a second Cedar Bridge administrator through the normal invitation and acceptance workflow.
  let s = seed();
  const invited = d.addInvitation(s, 'hr', 'org-cedar', {
    name: 'Cedar Access Administrator',
    roleTitle: 'Access administrator',
    permissions: d.delegablePermissions(s, 'hr', 'org-cedar', 'organisation'),
  });
  s = ok(invited);
  const invitation = s.orgInvitations!.at(-1)!;
  const accepted = d.acceptInvitation(s, invitation.reference, {
    email: 'cedar.access.admin@example.com',
    password: 'CedarAccess123',
  });
  s = ok(accepted);
  const secondAdmin = accepted.personId!;

  // The second administrator removes TOR management from the HR membership.
  const assignmentsOnly = ok(
    d.updateMemberAccess(s, secondAdmin, 'mem-cedar-hr', { permissions: ['assignments.manage', 'bid.prepare'] })
  );
  const denied = (r: { error?: string }) => assert.equal(r.error, 'institutional_permission_required');

  // Generated default metadata is allowed under assignments.manage.
  const generated = d.createInstitutionalAssignment(assignmentsOnly, 'hr', {
    orgId: 'org-cedar',
    workspaceType: 'organisation',
    reference: 'CBC-HR-SPLIT-DEFAULT',
    titleEn: 'Default metadata assignment',
  });
  assert.equal(generated.error, undefined);
  const generatedAssignment = d.findAssignment(generated.nextState, 'asg-cbc-hr-split-default')!;
  assert.equal(generatedAssignment.torTitle, 'Requirements — Default metadata assignment');
  assert.equal(generatedAssignment.torText, '');

  // Explicit TOR fields are refused without tor.manage.
  denied(
    d.createInstitutionalAssignment(assignmentsOnly, 'hr', {
      orgId: 'org-cedar',
      workspaceType: 'organisation',
      reference: 'CBC-HR-SPLIT-TITLE',
      titleEn: 'Explicit title assignment',
      torTitle: 'Explicit TOR title',
    })
  );
  denied(
    d.createInstitutionalAssignment(assignmentsOnly, 'hr', {
      orgId: 'org-cedar',
      workspaceType: 'organisation',
      reference: 'CBC-HR-SPLIT-TEXT',
      titleEn: 'Explicit text assignment',
      torText: 'Explicit TOR text',
    })
  );
  denied(
    d.createInstitutionalAssignment(assignmentsOnly, 'hr', {
      orgId: 'org-cedar',
      workspaceType: 'organisation',
      reference: 'CBC-HR-SPLIT-BLANK',
      titleEn: 'Explicit blank text assignment',
      torText: '',
    })
  );
  denied(
    d.createInstitutionalAssignment(assignmentsOnly, 'hr', {
      orgId: 'org-cedar',
      workspaceType: 'organisation',
      reference: 'CBC-HR-SPLIT-UNDEFINED',
      titleEn: 'Explicit undefined title assignment',
      torTitle: undefined,
    })
  );

  // Granting tor.manage through the same editor permits explicit TOR fields.
  const withTor = ok(
    d.updateMemberAccess(assignmentsOnly, secondAdmin, 'mem-cedar-hr', {
      permissions: ['assignments.manage', 'bid.prepare', 'tor.manage'],
    })
  );
  const explicit = d.createInstitutionalAssignment(withTor, 'hr', {
    orgId: 'org-cedar',
    workspaceType: 'organisation',
    reference: 'CBC-HR-SPLIT-OK',
    titleEn: 'Explicit permitted assignment',
    torTitle: 'Explicit TOR title',
    torText: 'Explicit TOR text',
  });
  assert.equal(explicit.error, undefined);
  const explicitAssignment = d.findAssignment(explicit.nextState, 'asg-cbc-hr-split-ok')!;
  assert.equal(explicitAssignment.torTitle, 'Explicit TOR title');
  assert.equal(explicitAssignment.torText, 'Explicit TOR text');
});
