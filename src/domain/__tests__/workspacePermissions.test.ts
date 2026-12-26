import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../index';
import type { DemoState, InstitutionalPermission, PersonaId } from '../index';

const ORG = 'org-glpa';
const EVALUATOR = 'mem-glpa-evaluator';
const seed = () => d.withSeededTeamEvaluation(d.createInitialDemoState());
const member = (s: DemoState, id: string) => s.institutional!.memberships.find((m) => m.id === id)!;
const can = (s: DemoState, who: PersonaId, p: InstitutionalPermission, org = ORG) => d.hasInstitutionalPermission(s, who, org, p);
const ok = <T extends { nextState: DemoState; error?: string }>(r: T) => {
  assert.equal(r.error, undefined);
  return r.nextState;
};
/** Saves exactly these permissions for a member, through the same operation the editor uses. */
const grant = (s: DemoState, id: string, permissions: InstitutionalPermission[], actor: PersonaId = 'buyer') =>
  ok(d.updateMemberAccess(s, actor, id, { permissions }));
const seededAssignment = (s: DemoState) => s.evaluation!.assignments.find((a) => a.externalReference === d.SEEDED_TEAM_REFERENCE)!;

test('an administrator saves a role title and permissions, and they are what the member holds', () => {
  const s = ok(d.updateMemberAccess(seed(), 'buyer', EVALUATOR, { roleTitle: 'Senior Assessor', permissions: ['reports.view'] }));
  assert.deepEqual(member(s, EVALUATOR).permissions, ['reports.view']);
  assert.equal(member(s, EVALUATOR).roleTitleEn, 'Senior Assessor');
  assert.equal(can(s, 'buyer-evaluator', 'reports.view'), true);
  assert.equal(can(s, 'buyer-evaluator', 'assessment.record'), false);
});

test('only an administrator edits access, nobody edits their own, and only held permissions can change', () => {
  const s = seed();
  assert.equal(d.updateMemberAccess(s, 'buyer-evaluator', 'mem-glpa-approver', { permissions: [] }).error, 'org_admin_required');
  assert.equal(d.updateMemberAccess(s, 'buyer', 'mem-glpa-buyer', { permissions: [] }).error, 'org_own_access');
  assert.equal(d.updateMemberAccess(s, 'hr', EVALUATOR, { permissions: [] }).error, 'org_admin_required');
  assert.equal(d.updateMemberAccess(s, 'operator', EVALUATOR, { permissions: [] }).error, 'org_admin_required');
  // The procurement lead does not issue academic records, so cannot hand that out.
  assert.equal(d.updateMemberAccess(s, 'buyer', EVALUATOR, { permissions: ['academic.issue'] }).error, 'org_permission_not_delegable');
  for (const p of ['verify.records', 'issue.records'] as const) {
    assert.equal(d.updateMemberAccess(s, 'buyer', EVALUATOR, { permissions: [p] }).error, 'org_permission_not_delegable');
  }
});

test('a permission the administrator does not hold is kept on a save that does not mention it', () => {
  const s = seed();
  const withOwn = {
    ...s,
    institutional: { ...s.institutional!, memberships: s.institutional!.memberships.map((m) => (m.id === EVALUATOR ? { ...m, permissions: [...m.permissions, 'academic.review' as const] } : m)) },
  };
  const next = grant(withOwn, EVALUATOR, ['academic.review', 'reports.view']);
  assert.deepEqual([...member(next, EVALUATOR).permissions].sort(), ['academic.review', 'reports.view']);
  assert.equal(d.updateMemberAccess(withOwn, 'buyer', EVALUATOR, { permissions: ['reports.view'] }).error, 'org_permission_not_delegable');
});

test('suspended access stays blocked through an edit, and revoked access cannot be edited', () => {
  let s = ok(d.setMemberAccess(seed(), 'buyer', EVALUATOR, { suspended: true }));
  s = grant(s, EVALUATOR, ['assessment.record']);
  assert.equal(member(s, EVALUATOR).authorityStatus, 'suspended');
  assert.equal(can(s, 'buyer-evaluator', 'assessment.record'), false);
  const revoked = {
    ...s,
    institutional: { ...s.institutional!, memberships: s.institutional!.memberships.map((m) => (m.id === EVALUATOR ? { ...m, authorityStatus: 'revoked' as const } : m)) },
  };
  assert.equal(d.updateMemberAccess(revoked, 'buyer', EVALUATOR, { permissions: ['reports.view'] }).error, 'org_member_revoked');
});

test('a permission in one organisation gives nothing in another', () => {
  const s = seed();
  assert.equal(can(s, 'buyer', 'assignments.manage'), true);
  assert.equal(can(s, 'buyer', 'assignments.manage', 'org-cedar'), false);
  assert.equal(d.updateMemberAccess(s, 'buyer', 'mem-cedar-hr', { permissions: [] }).error, 'org_admin_required');
});

test('a view-only member cannot create, assess, decide or invite', () => {
  const s = grant(seed(), EVALUATOR, ['reports.view']);
  const asg = seededAssignment(s);
  assert.equal(d.createTeamEvaluation(s, 'buyer-evaluator', { orgId: ORG, workspaceType: 'procurement', title: 'X' }).error, 'institutional_permission_required');
  assert.equal(d.mayReview(s, 'buyer-evaluator', asg.id), false);
  assert.equal(d.addInvitation(s, 'buyer-evaluator', ORG, { name: 'N', permissions: [] }).error, 'org_invite_not_allowed');
});

test('the chair loses each assignment action when its permission is removed by a second administrator', () => {
  let s = ok(d.updateMemberAccess(seed(), 'buyer', 'mem-glpa-approver', { permissions: [...member(seed(), 'mem-glpa-buyer').permissions] }));
  s = grant(s, 'mem-glpa-buyer', ['manage.representatives', 'reports.view'], 'buyer-approver');
  const asg = seededAssignment(s);
  const refused = (error: string | undefined) => assert.equal(error, 'institutional_permission_required');
  refused(d.assignPanelMember(s, 'buyer', asg.id, 'bidder', 'evaluator').error);
  refused(d.reassignReviewer(s, 'buyer', asg.id, 'buyer-evaluator', 'bidder', 'reason').error);
  refused(d.recuseReviewer(s, 'buyer', asg.id, 'buyer-evaluator', 'reason').error);
  refused(d.transitionAssignment(s, 'buyer', asg.id, 'approval').error);
  refused(d.createRubricAmendment(s, 'buyer', asg.id, { reason: 'r', authority: 'a' }).error);
  refused(d.approveRubric(s, 'buyer', asg.id).error);
  refused(d.requestClarification(s, 'buyer', asg.id, 'sub', 'Q?').error);
  refused(d.createReportDraft(s, 'buyer', asg.id, 'note').error);
});

test('editing a draft assignment needs the permission too', () => {
  const created = d.createTeamEvaluation(seed(), 'buyer', { orgId: ORG, workspaceType: 'procurement', title: 'Draft' });
  let s = ok(d.updateMemberAccess(ok(created), 'buyer', 'mem-glpa-approver', { permissions: [...member(seed(), 'mem-glpa-buyer').permissions] }));
  s = grant(s, 'mem-glpa-buyer', ['manage.representatives'], 'buyer-approver');
  const { assignmentId } = created.data as { assignmentId: string };
  assert.equal(d.updateAssignmentDraft(s, 'buyer', assignmentId, { titleEn: 'Renamed' }).error, 'institutional_permission_required');
});

test('report creation and report viewing are separate', () => {
  let s = seed();
  const chairOnly = (perms: InstitutionalPermission[]) => {
    let next = ok(d.updateMemberAccess(s, 'buyer', 'mem-glpa-approver', { permissions: [...member(s, 'mem-glpa-buyer').permissions] }));
    return grant(next, 'mem-glpa-buyer', ['manage.representatives', ...perms], 'buyer-approver');
  };
  const asg = seededAssignment(s);
  assert.equal(d.createReportDraft(chairOnly(['reports.view']), 'buyer', asg.id, 'n').error, 'institutional_permission_required');
  const allowed = d.createReportDraft(chairOnly(['report.create']), 'buyer', asg.id, 'n').error;
  assert.notEqual(allowed, 'institutional_permission_required');
});

test('a delegated inviter invites within their own authority only', () => {
  const s = grant(seed(), EVALUATOR, ['members.invite', 'reports.view']);
  assert.equal(can(s, 'buyer-evaluator', 'manage.representatives'), false);
  const invite = (permissions: InstitutionalPermission[]) => d.addInvitation(s, 'buyer-evaluator', ORG, { name: 'Nia', permissions });
  assert.equal(invite(['reports.view']).error, undefined);
  for (const p of ['manage.representatives', 'members.invite', 'assessment.record'] as const) {
    assert.equal(invite([p]).error, 'org_permission_not_delegable');
  }
  assert.equal(d.updateMemberAccess(s, 'buyer-evaluator', 'mem-glpa-approver', { permissions: [] }).error, 'org_admin_required');
});

const invited = (permissions: InstitutionalPermission[] = ['reports.view']) => {
  const res = d.addInvitation(seed(), 'buyer', ORG, { name: 'Nia Keza', roleTitle: 'Observer', permissions });
  return { s: ok(res), inv: res.nextState.orgInvitations![0] };
};
const own = { email: 'nia@example.test', password: 'Probe-Pass-1234!' };

test('an invitation has a generated reference, needs no email and is not a membership until accepted', () => {
  const { s, inv } = invited();
  assert.match(inv.reference, /^INV-\d{4}-[A-Z2-9]{8}$/);
  assert.equal(inv.email, undefined);
  assert.equal(s.institutional!.memberships.length, seed().institutional!.memberships.length);
});

test('accepting an invitation gives exactly the intended permissions, once', () => {
  const { s, inv } = invited();
  const res = d.acceptInvitation(s, inv.reference.toLowerCase(), own);
  const next = ok(res);
  const who = res.personId!;
  const membership = next.institutional!.memberships.find((m) => m.personId === who)!;
  assert.deepEqual(membership.permissions, ['reports.view']);
  assert.equal(membership.orgId, ORG);
  assert.equal(membership.roleTitleEn, 'Observer');
  assert.equal(next.activePersona, who);
  assert.equal(can(next, who, 'reports.view'), true);
  assert.equal(can(next, who, 'assessment.record'), false);
  assert.equal(can(next, who, 'reports.view', 'org-cedar'), false);
  assert.equal(next.orgInvitations!.length, 0);
  assert.equal(d.acceptInvitation(next, inv.reference, own).error, 'invite_not_found');
  assert.ok(!JSON.stringify(next).includes(own.password));
});

test('acceptance never grants more than the inviter still holds', () => {
  let s = grant(seed(), EVALUATOR, ['members.invite', 'reports.view']);
  s = ok(d.addInvitation(s, 'buyer-evaluator', ORG, { name: 'Nia', permissions: ['reports.view'] }));
  const ref = s.orgInvitations![0].reference;
  const revoked = grant(s, EVALUATOR, ['reports.view']);
  assert.equal(d.acceptInvitation(revoked, ref, own).error, 'invite_no_longer_authorised');
  const suspended = ok(d.setMemberAccess(s, 'buyer', EVALUATOR, { suspended: true }));
  assert.equal(d.acceptInvitation(suspended, ref, own).error, 'invite_no_longer_authorised');
});

test('the permission catalogue offers only what applies and can be enforced', () => {
  const ids = (t: 'procurement' | 'academic') => d.permissionsFor(t).map((p) => p.id);
  assert.ok(ids('procurement').includes('report.create'));
  assert.ok(!ids('procurement').includes('academic.issue'));
  assert.ok(ids('academic').includes('academic.issue'));
  for (const t of ['organisation', 'recruitment', 'procurement', 'academic'] as const) {
    assert.ok(!d.permissionsFor(t).some((p) => p.id === 'verify.records' || p.id === 'issue.records'));
  }
});

test('bid preparation stops when the permission is removed or the membership is suspended', () => {
  const s = seed();
  const held = s.institutional!.memberships.find((m) => m.personId === 'bidder' && m.permissions.includes('bid.prepare'))!;
  const changed = (patch: Partial<typeof held>): DemoState => ({
    ...s,
    institutional: { ...s.institutional!, memberships: s.institutional!.memberships.map((m) => (m.personId === 'bidder' && m.orgId === held.orgId ? { ...m, ...patch } : m)) },
  });
  const assignmentId = s.evaluation!.assignments.find((a) => ['approved', 'receiving_submissions'].includes(a.status) && d.getActiveRubric(a)?.status === 'approved')!.id;
  const attempt = (state: DemoState) => d.createBidExercise(state, 'bidder', { assignmentId });
  assert.equal(attempt(s).error, undefined);
  assert.equal(attempt(changed({ permissions: ['reports.view'] })).error, 'institutional_permission_required');
  assert.equal(attempt(changed({ authorityStatus: 'suspended' })).error, 'institutional_permission_required');
  const exerciseId = (attempt(s).data as { exerciseId: string }).exerciseId;
  const later = { ...attempt(s).nextState, institutional: changed({ permissions: [] }).institutional };
  assert.equal(d.submitBidExercise(later, 'bidder', exerciseId, true).error, 'institutional_permission_required');
});

test('generating the draft team report needs report creation or export access, and viewing does not give it', () => {
  const asg = seededAssignment(seed());
  const seated = () => ok(d.assignPanelMember(seed(), 'buyer', asg.id, 'buyer-evaluator', 'evaluator'));
  const draft = (permissions: InstitutionalPermission[]) => d.previewTeamReport(grant(seated(), EVALUATOR, permissions), 'buyer-evaluator', asg.id);
  assert.equal(draft(['reports.view']).ok, false);
  assert.equal(draft(['report.create']).ok, true);
  assert.equal(draft(['report.export']).ok, true);
  // Creating does not permit downloading.
  assert.equal(d.exportTeamReport(grant(seated(), EVALUATOR, ['report.create']), 'buyer-evaluator', asg.id, 'markdown').ok, false);
});

test('the institution reports list is empty without report viewing', () => {
  const reports = (s: DemoState) => {
    const a = d.getInstitutionAnalytics(s, 'buyer-evaluator', ORG, 'procurement');
    assert.ok(a.authorized);
    return a.reports.length;
  };
  assert.ok(reports(grant(seed(), EVALUATOR, ['reports.view'])) > 0);
  assert.equal(reports(grant(seed(), EVALUATOR, [])), 0);
});

const inviteAs = (s: DemoState, name: string, permissions: InstitutionalPermission[] = ['reports.view']) =>
  ok(d.addInvitation(s, 'buyer', ORG, { name, permissions }));

test('a reference is never reissued, so a cancelled one opens nothing', () => {
  let s = inviteAs(inviteAs(seed(), 'A'), 'B');
  const [a, b] = s.orgInvitations!;
  s = ok(d.cancelInvitation(ok(d.cancelInvitation(s, 'buyer', a.id)), 'buyer', b.id));
  s = inviteAs(s, 'C', ['manage.representatives']);
  assert.notEqual(s.orgInvitations![0].reference, b.reference);
  assert.notEqual(s.orgInvitations![0].id, b.id);
  assert.equal(d.acceptInvitation(s, b.reference, own).error, 'invite_not_found');
});

test('a view-only member cannot record an assessment or rewrite requirements from documents', () => {
  const assignmentId = 'asg-glpa-feasibility';
  const s = grant(seed(), EVALUATOR, ['reports.view']);
  const prior = d.getEvaluationState(s).assessments.find((x) => x.assignmentId === assignmentId)!;
  const res = d.recordAssessment(s, 'buyer-evaluator', {
    assignmentId, submissionId: prior.submissionId, subjectId: prior.subjectId, criterionId: prior.criterionId, status: 'met', rationale: 'x',
  });
  assert.equal(res.error, 'institutional_permission_required');
  const chaired: DemoState = {
    ...s,
    evaluation: { ...s.evaluation!, assignments: s.evaluation!.assignments.map((a) => (a.id === 'asg-glpa-2026-021' ? { ...a, ownerPersonId: 'buyer-evaluator' as const } : a)) },
  };
  const doc = d.addManualDocumentText(chaired, 'buyer-evaluator', 'asg-glpa-2026-021', { name: 'n', category: 'tor', text: 'Role: Lead' });
  assert.equal(doc.error, 'institutional_permission_required');
});

// Staff of a bidder firm count as firm staff (COU-WS-BID-001); the profile rule still applies elsewhere.
const notABidderFirm = (s: DemoState): DemoState => ({ ...s, organisations: s.organisations.map((o) => ({ ...o, isBidderFirm: false })) });

test('bid preparation is only offered to people with a partner-firm profile', () => {
  const s = notABidderFirm(seed());
  assert.equal(d.addInvitation(s, 'bidder', 'org-kigali-advisory', { name: 'N', permissions: ['bid.prepare'] }).error, 'org_permission_not_delegable');
  assert.ok(!d.delegablePermissions(s, 'bidder', 'org-kigali-advisory', 'organisation').includes('bid.prepare'));
  assert.ok(d.delegablePermissions(s, 'bidder', 'org-kigali-advisory', 'organisation', 'bidder').includes('bid.prepare'));
});

test('a suspended or view-only partner-firm member cannot shortlist or send enquiries', () => {
  const s = seed();
  const changed = (patch: object): DemoState => ({
    ...s,
    institutional: { ...s.institutional!, memberships: s.institutional!.memberships.map((m) => (m.personId === 'bidder' ? { ...m, ...patch } : m)) },
  });
  const passport = s.passports.find((p) => p.status === 'active' && p.visibility === 'public')!;
  const list = (x: DemoState) => d.addToPartnerShortlist(x, 'org-kigali-advisory', 'bidder', passport.id, 'label').errorKey;
  const ask = (x: DemoState) => d.sendPartnerEnquiry(x, 'org-kigali-advisory', 'bidder', passport.ownerId, 'purpose', 'message').errorKey;
  for (const act of [list, ask]) {
    assert.equal(act(s), undefined);
    assert.equal(act(changed({ authorityStatus: 'suspended' })), 'partner.denied');
    assert.equal(act(changed({ permissions: ['reports.view'] })), 'partner.denied');
  }
});

test('bid preparation can be taken away from someone without a partner-firm profile', () => {
  const base = notABidderFirm(seed());
  const s: DemoState = { ...base, people: { ...base.people, bidder: { ...base.people.bidder, partnerOrgId: undefined } } };
  const id = 'mem-kigali-second';
  const bidder = s.institutional!.memberships.find((m) => m.personId === 'bidder' && m.orgId === 'org-kigali-advisory')!;
  const two: DemoState = {
    ...s,
    institutional: { ...s.institutional!, memberships: [...s.institutional!.memberships, { ...bidder, id, personId: 'daniel', permissions: ['bid.prepare'] }] },
  };
  const res = d.updateMemberAccess(two, 'bidder', id, { permissions: [] });
  assert.equal(res.error, undefined);
  assert.equal(d.updateMemberAccess(res.nextState, 'bidder', id, { permissions: ['bid.prepare'] }).error, 'org_permission_not_delegable');
});

test('a suspended or view-only firm member cannot answer a clarification', () => {
  const s = seed();
  const asg = s.evaluation!.assignments.find((a) => a.clarifications.some((c) => c.status === 'requested' && s.evaluation!.submissions.find((x) => x.id === c.submissionId)?.bidderOrgId === 'org-kigali-advisory'));
  const open = asg?.clarifications.find((c) => c.status === 'requested')
    ?? { id: 'clar-test', submissionId: s.evaluation!.submissions.find((x) => x.bidderOrgId === 'org-kigali-advisory')!.id, status: 'requested' as const };
  const withOpen: DemoState = asg ? s : {
    ...s,
    evaluation: { ...s.evaluation!, assignments: s.evaluation!.assignments.map((a, i) => (i === 0 ? { ...a, clarifications: [...a.clarifications, open as (typeof a.clarifications)[number]] } : a)) },
  };
  const answer = (patch: object) => d.respondToClarification({
    ...withOpen,
    institutional: { ...withOpen.institutional!, memberships: withOpen.institutional!.memberships.map((m) => (m.personId === 'bidder' ? { ...m, ...patch } : m)) },
  }, 'bidder', open.id, 'answer').error;
  assert.equal(answer({}), undefined);
  assert.equal(answer({ authorityStatus: 'suspended' }), 'institutional_permission_required');
  assert.equal(answer({ permissions: ['reports.view'] }), 'institutional_permission_required');
});

test('review evidence is not offered or seeded in procurement, where nothing checks it', () => {
  assert.ok(!d.permissionsFor('procurement').some((p) => p.id === 'evidence.review'));
  assert.ok(!seed().institutional!.memberships.some((m) => m.workspaceType === 'procurement' && m.permissions.includes('evidence.review')));
});

test('a suspended firm member cannot request candidate evidence or read the firm workspace', () => {
  const s = seed();
  const assignmentId = s.evaluation!.assignments.find((a) => ['approved', 'receiving_submissions'].includes(a.status) && d.getActiveRubric(a)?.status === 'approved')!.id;
  const bid = ok(d.createBidExercise(s, 'bidder', { assignmentId }));
  const suspended: DemoState = {
    ...bid,
    institutional: { ...bid.institutional!, memberships: bid.institutional!.memberships.map((m) => (m.personId === 'bidder' ? { ...m, authorityStatus: 'suspended' as const } : m)) },
  };
  const ask = (x: DemoState) => d.requestCandidateEvidence(x, 'bidder', { assignmentId, targetPersonId: 'aline', criterionLabel: 'c', question: 'q' }).error;
  assert.equal(ask(bid), undefined);
  assert.equal(ask(suspended), 'institutional_permission_required');
  assert.equal(d.projectPartnerWorkspace(bid, 'org-kigali-advisory', 'bidder').authorized, true);
  assert.equal(d.projectPartnerWorkspace(suspended, 'org-kigali-advisory', 'bidder').authorized, false);
  const exercise = bid.evaluation!.bidExercises.at(-1)!;
  assert.equal(d.canAccessBidExercise(suspended, 'bidder', exercise), false);
  assert.ok(d.getBidderExercisesForViewer(bid, 'bidder').length > 0);
  assert.equal(d.getBidderExercisesForViewer(suspended, 'bidder').length, 0);
});

test('holding both a buyer role and a bid does not skip the permission for an evidence request', () => {
  const s = grant(seed(), EVALUATOR, ['reports.view']);
  const assignmentId = 'asg-glpa-feasibility';
  const exercise = { ...s.evaluation!.bidExercises[0], id: 'bidex-dual', assignmentId, ownerPersonId: 'buyer-evaluator' as const, bidderOrgId: ORG };
  const dual: DemoState = { ...s, evaluation: { ...s.evaluation!, bidExercises: [...s.evaluation!.bidExercises, exercise] } };
  const res = d.requestCandidateEvidence(dual, 'buyer-evaluator', { assignmentId, targetPersonId: 'aline', criterionLabel: 'c', question: 'q' });
  assert.equal(res.error, 'institutional_permission_required');
});
