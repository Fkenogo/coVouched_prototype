import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyOperatorCommand,
  canOperate,
  createInitialDemoState,
  getAuthorizedWorkspaces,
  getExtendedOperations,
  getOperatorAnalytics,
  getOperatorOperations,
  hasOperatorPermission,
  isLastAdministrator,
  isPartnerAccessSuspended,
  isPlatformAccountActive,
  operatorPermissions,
  operatorRole,
  projectOrganisationWorkspace,
  ROLE_PERMISSIONS,
  projectPartnerWorkspace,
  projectPublicSearch,
  stageSyntheticPartnerBatch,
  submitOrgClaim,
} from '../index';
import type { DemoState, OperatorCommand, OperatorPermission } from '../index';

const filters = { country: 'all', sector: 'all', skill: 'all', availability: 'all', evidenceSource: 'all' } as const;

function reconstructState(state: DemoState): DemoState {
  return JSON.parse(JSON.stringify(state)) as DemoState;
}

function withStoredExtended(state: DemoState): DemoState {
  const next = reconstructState(state);
  next.operatorOps = {
    ...getOperatorOperations(next),
    extended: getExtendedOperations(next),
  };
  return next;
}

function snapshotEvidence(state: DemoState) {
  return JSON.stringify({
    attestations: state.attestations,
    workRecords: state.workRecords,
    passports: state.passports,
    organisations: state.organisations.filter((o) => o.id !== 'org-lakeview'),
  });
}

test('Operator roles hold explicit read and action permissions; direct denied commands fail', () => {
  const s = createInitialDemoState();
  assert.equal(operatorRole(s, 'operator'), 'admin');
  assert.ok(hasOperatorPermission(s, 'operator-support', 'support.manage'));
  assert.equal(hasOperatorPermission(s, 'operator-support', 'accounts.suspend'), false);
  assert.equal(hasOperatorPermission(s, 'operator-commercial', 'accounts.view'), false);
  assert.ok(hasOperatorPermission(s, 'operator-commercial', 'commercial.decide'));

  const denied: [Parameters<typeof applyOperatorCommand>[1], OperatorCommand][] = [
    ['operator-support', { kind: 'account', personId: 'aline', suspended: true, reason: 'Review' }],
    ['operator-support', { kind: 'organisation', id: 'org-lakeview', decision: 'approved', reason: 'Review' }],
    ['operator-support', { kind: 'partnerAccess', id: 'org-northfield', suspended: true, reason: 'Review' }],
    ['operator-support', { kind: 'configuration', paused: true, reason: 'Review' }],
    ['operator-support', { kind: 'staff', id: 'operator-commercial', role: 'support', enabled: false, reason: 'Review' }],
    ['operator-commercial', { kind: 'case', id: 'SUP-001', status: 'resolved', reason: 'Review' }],
    ['operator-commercial', { kind: 'partnerAccess', id: 'org-northfield', suspended: true, reason: 'Review' }],
    ['operator-commercial', { kind: 'assist', targetType: 'person', targetId: 'jeanne', reason: 'Help' }],
    ['aline', { kind: 'account', personId: 'grace', suspended: true, reason: 'Review' }],
  ];
  for (const [actor, command] of denied) {
    assert.equal(applyOperatorCommand(s, actor, command).error, 'denied', `${actor} should be denied ${command.kind}`);
  }
});

test('Operator permission changes require reason, block self-escalation and protect the last administrator', () => {
  let s = createInitialDemoState();
  assert.equal(isLastAdministrator(s, 'operator'), true);

  // Self change is blocked.
  assert.equal(
    applyOperatorCommand(s, 'operator', {
      kind: 'staff',
      id: 'operator',
      role: 'admin',
      enabled: true,
      permissions: ['overview.view'],
      reason: 'Self edit',
    }).error,
    'self'
  );

  // Read/action permission change for another operator is recorded with reason and audit.
  const changed = applyOperatorCommand(s, 'operator', {
    kind: 'staff',
    id: 'operator-support',
    role: 'support',
    enabled: true,
    permissions: ['overview.view', 'support.view', 'support.manage'],
    reason: 'Reduce delegated scope',
  });
  assert.equal(changed.error, undefined);
  s = changed.nextState;
  assert.deepEqual(operatorPermissions(s, 'operator-support'), ['overview.view', 'support.view', 'support.manage']);
  assert.equal(hasOperatorPermission(s, 'operator-support', 'accounts.view'), false);
  assert.equal(applyOperatorCommand(s, 'operator-support', { kind: 'account', personId: 'aline', suspended: true, reason: 'No view' }).error, 'denied');
  const audit = getOperatorOperations(s).audit[0];
  assert.equal(audit.action, 'operator:permissions-updated');
  assert.equal(audit.target, 'operator-support');
  assert.equal(audit.scope, 'operator:permissions');
  assert.equal(audit.reason, 'Reduce delegated scope');
  assert.equal(audit.outcome, 'completed');
  assert.equal(audit.actor, 'operator');
  assert.ok(audit.time);

  // Missing reason is rejected.
  assert.equal(
    applyOperatorCommand(s, 'operator', { kind: 'staff', id: 'operator-commercial', role: 'commercial', enabled: false, reason: '' }).error,
    'reason'
  );

  // Granting a permission that the actor does not hold is blocked.
  const withSupportManage = applyOperatorCommand(s, 'operator', {
    kind: 'staff',
    id: 'operator-support',
    role: 'support',
    enabled: true,
    permissions: ['overview.view', 'operators.view', 'operators.manage', 'support.view'],
    reason: 'Allow operator directory management only',
  }).nextState;
  assert.equal(hasOperatorPermission(withSupportManage, 'operator-support', 'operators.manage'), true);
  const escalation = applyOperatorCommand(withSupportManage, 'operator-support', {
    kind: 'staff',
    id: 'operator-commercial',
    role: 'commercial',
    enabled: true,
    permissions: ['overview.view', 'accounts.suspend'],
    reason: 'Escalate another operator',
  });
  assert.equal(escalation.error, 'escalation');

  // Disabling an operator removes console access immediately.
  const disabled = applyOperatorCommand(s, 'operator', { kind: 'staff', id: 'operator-commercial', role: 'commercial', enabled: false, reason: 'Suspended staff' }).nextState;
  assert.equal(operatorRole(disabled, 'operator-commercial'), null);
  assert.equal(isPlatformAccountActive(disabled, 'operator-commercial'), false);
  assert.equal(applyOperatorCommand(disabled, 'operator-commercial', { kind: 'commercial', id: 'COM-001', status: 'approved', reason: 'No access' }).error, 'denied');
});

test('Platform accounts support suspension and restoration with audit and private data hidden from operator projections', () => {
  let s = createInitialDemoState();
  assert.equal(isPlatformAccountActive(s, 'peter'), false);
  assert.equal(isPlatformAccountActive(s, 'aline'), true);
  s = applyOperatorCommand(s, 'operator', { kind: 'account', personId: 'peter', suspended: false, reason: 'Suspension cleared' }).nextState;
  assert.equal(isPlatformAccountActive(s, 'peter'), true);

  const suspended = applyOperatorCommand(s, 'operator', { kind: 'account', personId: 'aline', suspended: true, reason: 'Access review' }).nextState;
  assert.ok(!projectPublicSearch(suspended, '', filters).some((p) => p.ownerId === 'aline'));
  const entry = getOperatorOperations(suspended).audit[0];
  assert.equal(entry.action, 'account:suspended');
  assert.equal(entry.target, 'aline');
  assert.equal(entry.targetLabel, 'Aline Ndayizeye');
  assert.equal(entry.scope, 'account:access');
  assert.equal(entry.reason, 'Access review');
  assert.equal(entry.outcome, 'completed');

  const restored = applyOperatorCommand(suspended, 'operator', { kind: 'account', personId: 'aline', suspended: false, reason: 'Cleared' }).nextState;
  assert.ok(projectPublicSearch(restored, '', filters).some((p) => p.ownerId === 'aline'));
  assert.equal(getOperatorOperations(restored).audit[0].action, 'account:restored');

  // Suspending a platform account never changes verification evidence.
  assert.equal(snapshotEvidence(suspended), snapshotEvidence(s));
});

test('Organisation claim review and representative authority stay separate; partner access is a third control', () => {
  let s = submitOrgClaim(createInitialDemoState(), 'org-lakeview', 'grace', 'Synthetic registration and delegation');
  let org = s.organisations.find((o) => o.id === 'org-lakeview')!;
  assert.equal(org.claimStatus, 'under_review');
  assert.ok(org.claimHistory?.some((h) => h.action === 'submitted'));

  assert.equal(applyOperatorCommand(s, 'operator-support', { kind: 'organisation', id: 'org-lakeview', decision: 'approved', reason: 'Evidence reviewed' }).error, 'denied');
  const approved = applyOperatorCommand(s, 'operator', { kind: 'organisation', id: 'org-lakeview', decision: 'approved', reason: 'Evidence reviewed' }).nextState;
  org = approved.organisations.find((o) => o.id === 'org-lakeview')!;
  assert.equal(org.claimStatus, 'approved');
  assert.equal(org.representatives.length, 0);
  assert.equal(getAuthorizedWorkspaces(approved, 'grace').organisations.some((w) => w.org.id === 'org-lakeview'), false);
  assert.equal(getOperatorOperations(approved).audit[0].action, 'organisation:approved');
  assert.equal(getOperatorOperations(approved).audit[0].scope, 'organisation:claim');

  const granted = applyOperatorCommand(approved, 'operator', { kind: 'representative', id: 'org-lakeview', verify: true, issue: false, reason: 'Delegation checked' }).nextState;
  assert.equal(getAuthorizedWorkspaces(granted, 'grace').organisations.some((w) => w.org.id === 'org-lakeview'), true);
  assert.equal(getOperatorOperations(granted).audit[0].action, 'representative:granted');

  // Representative authority status change updates workspace authority without touching directory claim.
  const repSuspended = applyOperatorCommand(granted, 'operator', { kind: 'representativeStatus', id: 'org-lakeview', personId: 'grace', status: 'suspended', reason: 'Authority review' }).nextState;
  assert.equal(projectOrganisationWorkspace(repSuspended, 'org-lakeview', 'grace').authorized, false);
  assert.equal(repSuspended.organisations.find((o) => o.id === 'org-lakeview')!.claimStatus, 'approved');
  assert.equal(getOperatorOperations(repSuspended).audit[0].action, 'representative:suspended');

  // Partner operational access suspension blocks workspace actions but preserves directory approval and representatives.
  const accessSuspended = applyOperatorCommand(repSuspended, 'operator', { kind: 'partnerAccess', id: 'org-northfield', suspended: true, reason: 'Operational review' }).nextState;
  assert.equal(isPartnerAccessSuspended(accessSuspended, 'org-northfield'), true);
  assert.equal(projectPartnerWorkspace(accessSuspended, 'org-northfield', 'daniel').authorized, false);
  assert.equal(getAuthorizedWorkspaces(accessSuspended, 'daniel').partners.length, 0);
  const northfield = accessSuspended.organisations.find((o) => o.id === 'org-northfield')!;
  assert.equal(northfield.claimStatus, 'approved');
  assert.equal(northfield.representatives.length, 1);
  assert.equal(
    stageSyntheticPartnerBatch(accessSuspended, 'org-northfield', 'daniel', 'Blocked batch', true, 'Consent').errorKey,
    'partner.denied'
  );
  assert.equal(getOperatorOperations(accessSuspended).audit[0].action, 'partner:access-suspended');
  const restored = applyOperatorCommand(accessSuspended, 'operator', { kind: 'partnerAccess', id: 'org-northfield', suspended: false, reason: 'Review cleared' }).nextState;
  assert.equal(projectPartnerWorkspace(restored, 'org-northfield', 'daniel').authorized, true);
});

test('Operators cannot impersonate or gain personal, organisation or partner workspace access', () => {
  const s = createInitialDemoState();
  for (const actor of ['operator', 'operator-support', 'operator-commercial'] as const) {
    const ws = getAuthorizedWorkspaces(s, actor);
    assert.equal(ws.personalAvailable, false);
    assert.equal(ws.organisations.length, 0);
    assert.equal(ws.partners.length, 0);
    assert.equal(projectPartnerWorkspace(s, 'org-northfield', actor).authorized, false);
    assert.equal(projectOrganisationWorkspace(s, 'org-cedar', actor).authorized, false);
  }
});

test('Support case assignment, notes, escalation and resolution are audited and do not change access or evidence', () => {
  const initial = createInitialDemoState();
  const beforeEvidence = snapshotEvidence(initial);
  const beforeAccounts = getOperatorOperations(initial).suspended;

  let s = initial;
  s = applyOperatorCommand(s, 'operator-support', { kind: 'caseAssign', id: 'SUP-003', assignee: 'operator-support', reason: 'Assign for triage' }).nextState;
  assert.equal(getExtendedOperations(s).cases.find((c) => c.id === 'SUP-003')?.assignedTo, 'operator-support');

  s = applyOperatorCommand(s, 'operator-support', { kind: 'caseNote', id: 'SUP-003', note: 'Asked for delegation letter.', reason: 'Document contact' }).nextState;
  assert.ok(getExtendedOperations(s).cases.find((c) => c.id === 'SUP-003')?.notes.some((n) => n.kind === 'note' && n.body === 'Asked for delegation letter.'));

  s = applyOperatorCommand(s, 'operator-support', { kind: 'caseEscalate', id: 'SUP-002', reason: 'Needs review' }).nextState;
  const escalated = getExtendedOperations(s).cases.find((c) => c.id === 'SUP-002')!;
  assert.equal(escalated.status, 'escalated');
  assert.equal(escalated.priority, 'high');

  // Invalid note/resolution inputs and assignments are rejected.
  assert.equal(applyOperatorCommand(s, 'operator-support', { kind: 'caseNote', id: 'SUP-003', note: ' ', reason: 'x' }).error, 'note');
  assert.equal(applyOperatorCommand(s, 'operator-support', { kind: 'caseResolve', id: 'SUP-003', resolution: ' ', reason: 'x' }).error, 'resolution');
  assert.equal(applyOperatorCommand(s, 'operator-support', { kind: 'caseAssign', id: 'SUP-003', assignee: 'operator-commercial', reason: 'x' }).error, undefined);

  const resolved = applyOperatorCommand(s, 'operator-support', { kind: 'caseResolve', id: 'SUP-002', resolution: 'Guidance sent; no evidence changed.', reason: 'Case closed' }).nextState;
  const sup2 = getExtendedOperations(resolved).cases.find((c) => c.id === 'SUP-002')!;
  assert.equal(sup2.status, 'resolved');
  assert.equal(sup2.resolutionNote, 'Guidance sent; no evidence changed.');
  assert.equal(applyOperatorCommand(resolved, 'operator-support', { kind: 'caseResolve', id: 'SUP-002', resolution: 'Again', reason: 'Again' }).error, 'unchanged');

  // No implicit access or evidence changes from support actions.
  assert.equal(snapshotEvidence(resolved), beforeEvidence);
  assert.deepEqual(getOperatorOperations(resolved).suspended, beforeAccounts);
  assert.equal(getOperatorOperations(resolved).audit[0].action, 'case:resolved');
  assert.equal(getOperatorOperations(resolved).audit[0].scope, 'support:SUP-002');
  assert.equal(getOperatorOperations(resolved).audit[0].outcome, 'completed');
});

test('Assisted onboarding creates a support case without changing consent, claim or visibility', () => {
  const initial = createInitialDemoState();
  const beforePassports = JSON.stringify(initial.passports);
  const beforeOrgs = JSON.stringify(initial.organisations);
  const denied = applyOperatorCommand(initial, 'operator-commercial', { kind: 'assist', targetType: 'person', targetId: 'jeanne', reason: 'Help' });
  assert.equal(denied.error, 'denied');

  const supported = applyOperatorCommand(initial, 'operator-support', { kind: 'assist', targetType: 'person', targetId: 'jeanne', reason: 'Candidate needs invitation guidance' });
  assert.equal(supported.error, undefined);
  const newCase = getExtendedOperations(supported.nextState).cases[0];
  assert.equal(newCase.category, 'onboarding');
  assert.equal(newCase.personId, 'jeanne');
  assert.equal(newCase.status, 'open');
  assert.equal(JSON.stringify(supported.nextState.passports), beforePassports);
  assert.equal(JSON.stringify(supported.nextState.organisations), beforeOrgs);
  const audit = getOperatorOperations(supported.nextState).audit[0];
  assert.equal(audit.action, `onboarding:assist-created:${newCase.id}`);
  assert.equal(audit.target, 'person:jeanne');
  assert.equal(audit.scope, 'onboarding:assist');
});

test('Configuration change requires confirmation, shows preserved records and records audit', () => {
  let s = createInitialDemoState();
  assert.equal(applyOperatorCommand(s, 'operator-support', { kind: 'configuration', paused: true, reason: 'Maintenance' }).error, 'denied');
  assert.equal(applyOperatorCommand(s, 'operator', { kind: 'configuration', paused: true, reason: 'Maintenance', confirmed: false }).error, 'confirm');

  const beforeBatches = JSON.stringify(s.partnerBatches);
  const beforeDrafts = JSON.stringify(s.partnerDrafts);
  const beforeInvites = JSON.stringify(s.invitations);
  const paused = applyOperatorCommand(s, 'operator', { kind: 'configuration', paused: true, reason: 'Maintenance', confirmed: true });
  assert.equal(paused.error, undefined);
  s = paused.nextState;
  assert.equal(getExtendedOperations(s).partnerOnboardingPaused, true);
  assert.equal(JSON.stringify(s.partnerBatches), beforeBatches);
  assert.equal(JSON.stringify(s.partnerDrafts), beforeDrafts);
  assert.equal(JSON.stringify(s.invitations), beforeInvites);
  assert.equal(stageSyntheticPartnerBatch(s, 'org-northfield', 'daniel', 'Blocked', true, 'Notice').errorKey, 'error.partnerOnboardingPaused');
  const audit = getOperatorOperations(s).audit[0];
  assert.equal(audit.action, 'configuration:onboarding-paused');
  assert.equal(audit.scope, 'configuration:partner-onboarding');
  assert.ok(audit.detail?.includes('existing batches'));
  assert.equal(getOperatorOperations(s).audit[0].actor, 'operator');
  assert.equal(getOperatorOperations(s).audit[0].outcome, 'completed');

  const resumed = applyOperatorCommand(s, 'operator', { kind: 'configuration', paused: false, reason: 'Back online', confirmed: true }).nextState;
  assert.equal(stageSyntheticPartnerBatch(resumed, 'org-northfield', 'daniel', 'Allowed', true, 'Notice').errorKey, undefined);
  assert.equal(getOperatorOperations(resumed).audit[0].action, 'configuration:onboarding-resumed');

  const notice = applyOperatorCommand(resumed, 'operator', { kind: 'notice', enabled: true, reason: 'Planned window' }).nextState;
  assert.equal(getOperatorOperations(notice).maintenanceNotice, true);
  assert.equal(getOperatorOperations(notice).audit[0].scope, 'configuration:notice');
  assert.equal(applyOperatorCommand(notice, 'operator', { kind: 'notice', enabled: true, reason: 'Repeat' }).error, 'unchanged');
});

test('Analytics exposes reporting periods, explicit denominators, support age and unavailable data', () => {
  const s = createInitialDemoState();
  const all = getOperatorAnalytics(s, 'all');
  const last90 = getOperatorAnalytics(s, '90d');
  const last30 = getOperatorAnalytics(s, '30d');

  assert.equal(last90.startDate, '2026-09-20');
  assert.equal(last30.startDate, '2026-11-19');
  assert.equal(all.startDate, null);

  // Passport activation snapshot: 7 active passports over 12 accounts (two are the fictional team demo candidates) with a passport record.
  assert.equal(all.passportActivation.numerator, 7);
  assert.equal(all.passportActivation.denominator, 12);
  assert.equal(all.passportActivation.rate, 7 / 12);
  assert.equal(all.passportActivation.window, 'snapshot');

  // Verification completion changes across the synthetic period.
  assert.equal(last90.verificationCompletion.numerator, 0);
  assert.equal(last90.verificationCompletion.denominator, 1);
  assert.equal(all.verificationCompletion.numerator, 1);
  assert.equal(all.verificationCompletion.denominator, 3);

  // Organisation claims: one recent decision in 90d, three over all records, plus the one
  // synthetic claim still under review (COU-OP-TRUST-001).
  assert.equal(last90.organisationClaimProcessing.numerator, 1);
  assert.equal(last90.organisationClaimProcessing.denominator, 2);
  assert.equal(all.organisationClaimProcessing.numerator, 3);
  assert.equal(all.organisationClaimProcessing.denominator, 4);

  // Partner invitation acceptance and private enquiry responses.
  assert.equal(all.partnerInvitationAcceptance.numerator, 0);
  assert.equal(all.partnerInvitationAcceptance.denominator, 3);
  assert.equal(last90.partnerInvitationAcceptance.denominator, 3);
  assert.equal(last90.privateEnquiryResponses.numerator, 1);
  assert.equal(last90.privateEnquiryResponses.denominator, 4);
  assert.equal(last90.privateEnquiryResponses.rate, 0.25);

  // Support backlog snapshot with age in days and explicit unavailable list.
  // Seeded unresolved cases: SUP-001, SUP-002, SUP-003, SUP-004, SUP-005, SUP-007 (escalated), SUP-008.
  assert.equal(all.supportBacklog.open, 7);
  assert.equal(all.supportBacklog.escalated, 1);
  assert.ok((all.supportBacklog.averageAgeDays ?? 0) > 0);
  assert.ok((all.supportBacklog.oldestAgeDays ?? 0) >= (all.supportBacklog.averageAgeDays ?? 0));
  assert.ok(all.unavailable.includes('live_traffic'));
  assert.ok(all.unavailable.includes('revenue_and_billing'));

  // Resolving a case reduces the backlog snapshot.
  const resolved = applyOperatorCommand(s, 'operator-support', { kind: 'caseResolve', id: 'SUP-001', resolution: 'Guidance sent', reason: 'Resolved' }).nextState;
  assert.equal(getOperatorAnalytics(resolved, 'all').supportBacklog.open, 6);
});

test('Explicitly removed permissions persist through state reconstruction and reload', () => {
  let s = createInitialDemoState();
  const removed = applyOperatorCommand(s, 'operator', {
    kind: 'staff',
    id: 'operator-support',
    role: 'support',
    enabled: true,
    permissions: [],
    reason: 'Remove all delegated permissions',
  });
  assert.equal(removed.error, undefined);
  s = removed.nextState;
  assert.deepEqual(operatorPermissions(s, 'operator-support'), []);
  assert.equal(operatorRole(s, 'operator-support'), 'support');
  assert.equal(canOperate(s, 'operator-support', 'overview.view'), false);
  assert.equal(
    applyOperatorCommand(s, 'operator-support', {
      kind: 'caseNote',
      id: 'SUP-003',
      note: 'No access',
      reason: 'No access',
    }).error,
    'denied'
  );

  const reloaded = reconstructState(s);
  assert.deepEqual(
    getExtendedOperations(reloaded).staff.find((m) => m.id === 'operator-support')?.permissions,
    []
  );
  assert.deepEqual(operatorPermissions(reloaded, 'operator-support'), []);
  assert.equal(canOperate(reloaded, 'operator-support', 'support.manage'), false);
  assert.equal(
    applyOperatorCommand(reloaded, 'operator-support', {
      kind: 'caseAssign',
      id: 'SUP-003',
      assignee: 'operator-support',
      reason: 'No access',
    }).error,
    'denied'
  );

  // A second reload keeps the explicit empty permission list.
  const reloadedAgain = reconstructState(reloaded);
  assert.deepEqual(operatorPermissions(reloadedAgain, 'operator-support'), []);
});

test('Reloading never restores revoked permissions', () => {
  let s = createInitialDemoState();
  s = applyOperatorCommand(s, 'operator', {
    kind: 'staff',
    id: 'operator-support',
    role: 'support',
    enabled: true,
    permissions: ['overview.view'],
    reason: 'Keep overview only',
  }).nextState;
  s = applyOperatorCommand(s, 'operator', {
    kind: 'staff',
    id: 'operator-commercial',
    role: 'commercial',
    enabled: true,
    permissions: ['overview.view', 'commercial.view'],
    reason: 'Remove commercial decisions',
  }).nextState;

  for (let reload = 0; reload < 2; reload += 1) {
    s = reconstructState(s);
    assert.deepEqual(operatorPermissions(s, 'operator-support'), ['overview.view']);
    assert.deepEqual(operatorPermissions(s, 'operator-commercial'), ['overview.view', 'commercial.view']);
    assert.equal(hasOperatorPermission(s, 'operator-support', 'support.manage'), false);
    assert.equal(hasOperatorPermission(s, 'operator-support', 'accounts.view'), false);
    assert.equal(
      applyOperatorCommand(s, 'operator-support', {
        kind: 'caseEscalate',
        id: 'SUP-003',
        reason: 'Revoked permission',
      }).error,
      'denied'
    );
    assert.equal(hasOperatorPermission(s, 'operator-commercial', 'commercial.decide'), false);
    assert.equal(
      applyOperatorCommand(s, 'operator-commercial', {
        kind: 'commercial',
        id: 'COM-001',
        status: 'approved',
        reason: 'Revoked permission',
      }).error,
      'denied'
    );
  }
});

test('Legacy staff records without permissions migrate to role defaults', () => {
  const legacy = withStoredExtended(createInitialDemoState());
  const ext = legacy.operatorOps!.extended!;
  const legacyStaff = ext.staff.map((member) => {
    if (member.id === 'operator-commercial') {
      return { id: member.id, role: 'support' as const, enabled: member.enabled, updatedAt: member.updatedAt };
    }
    return { id: member.id, role: member.role, enabled: member.enabled, updatedAt: member.updatedAt };
  });
  legacy.operatorOps = {
    ...legacy.operatorOps!,
    extended: { ...ext, staff: legacyStaff as unknown as typeof ext.staff },
  };

  const migrated = getExtendedOperations(legacy);
  const operator = migrated.staff.find((m) => m.id === 'operator')!;
  const support = migrated.staff.find((m) => m.id === 'operator-support')!;
  const commercial = migrated.staff.find((m) => m.id === 'operator-commercial')!;
  assert.deepEqual(operator.permissions, ROLE_PERMISSIONS.admin);
  assert.deepEqual(support.permissions, ROLE_PERMISSIONS.support);
  assert.deepEqual(commercial.permissions, ROLE_PERMISSIONS.support);
  assert.equal(commercial.role, 'support');
  assert.equal(hasOperatorPermission(legacy, 'operator-support', 'support.manage'), true);
  assert.equal(hasOperatorPermission(legacy, 'operator-commercial', 'commercial.decide'), false);
});

test('Invalid permission values cannot grant access', () => {
  const base = withStoredExtended(createInitialDemoState());
  const corrupted = reconstructState(base);
  const ext = corrupted.operatorOps!.extended!;
  corrupted.operatorOps = {
    ...corrupted.operatorOps!,
    extended: {
      ...ext,
      staff: ext.staff.map((member) => {
        if (member.id === 'operator-support') {
          return {
            ...member,
            permissions: ['overview.view', 'root.everything', 42, null] as unknown as typeof member.permissions,
          };
        }
        if (member.id === 'operator-commercial') {
          return {
            ...member,
            permissions: ['not-a-permission'] as unknown as typeof member.permissions,
          };
        }
        return member;
      }),
    },
  };

  const reconstructed = getExtendedOperations(corrupted);
  assert.deepEqual(
    reconstructed.staff.find((m) => m.id === 'operator-support')?.permissions,
    ['overview.view']
  );
  assert.deepEqual(
    reconstructed.staff.find((m) => m.id === 'operator-commercial')?.permissions,
    []
  );
  assert.equal(canOperate(corrupted, 'operator-support', 'overview.view'), true);
  assert.equal(canOperate(corrupted, 'operator-support', 'support.manage'), false);
  assert.equal(hasOperatorPermission(corrupted, 'operator-commercial', 'overview.view'), false);
  assert.equal(
    applyOperatorCommand(corrupted, 'operator-commercial', {
      kind: 'commercial',
      id: 'COM-001',
      status: 'approved',
      reason: 'Invalid grant',
    }).error,
    'denied'
  );

  // Non-array stored permissions are invalid and do not fall back to role defaults.
  const nonArray = reconstructState(base);
  const nonArrayExt = nonArray.operatorOps!.extended!;
  nonArray.operatorOps = {
    ...nonArray.operatorOps!,
    extended: {
      ...nonArrayExt,
      staff: nonArrayExt.staff.map((member) =>
        member.id === 'operator-support'
          ? { ...member, permissions: 'overview.view' as unknown as typeof member.permissions }
          : member
      ),
    },
  };
  assert.deepEqual(operatorPermissions(nonArray, 'operator-support'), []);
  assert.equal(canOperate(nonArray, 'operator-support', 'overview.view'), false);

  // The command layer rejects unknown permission values and does not change state.
  const commandResult = applyOperatorCommand(base, 'operator', {
    kind: 'staff',
    id: 'operator-support',
    role: 'support',
    enabled: true,
    permissions: ['overview.view', 'bogus.permission'] as unknown as OperatorPermission[],
    reason: 'Invalid grant',
  });
  assert.equal(commandResult.error, 'target');
  assert.equal(commandResult.nextState, base);
  assert.equal(hasOperatorPermission(commandResult.nextState, 'operator-support', 'support.manage'), true);
});

test('Self-escalation and last-administrator protections still hold after reconstruction', () => {
  let s = createInitialDemoState();
  assert.equal(isLastAdministrator(s, 'operator'), true);
  s = reconstructState(
    applyOperatorCommand(s, 'operator', {
      kind: 'staff',
      id: 'operator-support',
      role: 'support',
      enabled: true,
      permissions: [],
      reason: 'Remove delegated permissions',
    }).nextState
  );

  // The sole administrator cannot change its own role, status or permissions.
  assert.equal(isLastAdministrator(s, 'operator'), true);
  const selfEdit = applyOperatorCommand(s, 'operator', {
    kind: 'staff',
    id: 'operator',
    role: 'admin',
    enabled: true,
    permissions: ['overview.view'],
    reason: 'Self edit',
  });
  assert.equal(selfEdit.error, 'self');
  assert.equal(selfEdit.nextState, s);

  // A delegated operator cannot grant a permission that it does not hold.
  s = reconstructState(
    applyOperatorCommand(s, 'operator', {
      kind: 'staff',
      id: 'operator-support',
      role: 'support',
      enabled: true,
      permissions: ['overview.view', 'operators.view', 'operators.manage', 'support.view'],
      reason: 'Delegate operator management',
    }).nextState
  );
  assert.equal(isLastAdministrator(s, 'operator'), false);
  const escalation = applyOperatorCommand(s, 'operator-support', {
    kind: 'staff',
    id: 'operator-commercial',
    role: 'commercial',
    enabled: true,
    permissions: ['overview.view', 'accounts.suspend'],
    reason: 'Escalate another operator',
  });
  assert.equal(escalation.error, 'escalation');
  assert.equal(escalation.nextState, s);

  // While another administrator remains, the second administrator can have manage removed.
  const demoted = applyOperatorCommand(s, 'operator-support', {
    kind: 'staff',
    id: 'operator',
    role: 'admin',
    enabled: true,
    permissions: ['overview.view'],
    reason: 'Reduce admin permissions',
  });
  assert.equal(demoted.error, undefined);
  const after = reconstructState(demoted.nextState);
  assert.equal(isLastAdministrator(after, 'operator-support'), true);
  assert.equal(isLastAdministrator(after, 'operator'), false);
  const selfDisable = applyOperatorCommand(after, 'operator-support', {
    kind: 'staff',
    id: 'operator-support',
    role: 'support',
    enabled: false,
    permissions: [],
    reason: 'Self disable',
  });
  assert.equal(selfDisable.error, 'self');
  assert.equal(selfDisable.nextState, after);
  assert.equal(operatorRole(after, 'operator-support'), 'support');
});

test('Audit history is searchable by the fields recorded for sensitive actions', () => {
  let s = createInitialDemoState();
  s = applyOperatorCommand(s, 'operator', { kind: 'account', personId: 'aline', suspended: true, reason: 'Suspicious login review' }).nextState;
  s = applyOperatorCommand(s, 'operator', { kind: 'configuration', paused: true, reason: 'Release window', confirmed: true }).nextState;
  const audit = getOperatorOperations(s).audit;
  assert.equal(audit.length, 2);
  for (const entry of audit) {
    assert.ok(entry.id);
    assert.ok(entry.action);
    assert.ok(entry.target);
    assert.ok(entry.scope);
    assert.ok(entry.date);
    assert.ok(entry.time);
    assert.ok(entry.reason);
    assert.equal(entry.outcome, 'completed');
    assert.equal(entry.actor, 'operator');
  }
  const matches = audit.filter((a) => JSON.stringify(a).toLowerCase().includes('suspicious login'));
  assert.equal(matches.length, 1);
  assert.equal(matches[0].action, 'account:suspended');
});
