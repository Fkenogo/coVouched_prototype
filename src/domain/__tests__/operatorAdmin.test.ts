import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialDemoState } from '../fixtures';
import { applyOperatorCommand, getOperatorOperations } from '../operator';
import {
  ALL_OPERATOR_PERMISSIONS,
  OPERATOR_PERMISSION_GROUPS,
  ROLE_PERMISSIONS,
  getExtendedOperations,
  isLastAdministrator,
  isOperatorPersona,
  operatorPermissions,
  operatorRole,
} from '../operatorExtended';
import {
  DEFERRED_PLATFORM_POLICIES,
  canEnterAdmin,
  getPermittedAdminTabs,
  getPermittedAdminViewTabs,
  matchesAdminAuditCategoryFilter,
  projectAdminAuditEntries,
  projectAdminIntentionalStates,
  projectAdminInvitations,
  projectAdminNeedsAttention,
  projectAdminOperators,
  projectAdminRoleComparison,
  projectAdminSummaryCards,
  sanitizeRedactedAuditAction,
} from '../operatorAdmin';
import { resolveOperatorRoute } from '../operatorNavigation';
import { projectOperatorShell } from '../operatorProjections';

test('ADM-01: Administration is active with exact 5-tab structure and permission-aware visibility', () => {
  const seed = createInitialDemoState();
  const shell = projectOperatorShell(seed, 'operator');
  const adminArea = shell.areas.find((a) => a.id === 'admin');
  assert.ok(adminArea);
  assert.equal(adminArea.phase1Active, true);
  assert.equal(adminArea.permitted, true);

  // Administrator sees all 5 tabs
  assert.deepEqual(getPermittedAdminViewTabs(seed, 'operator'), ['summary', 'team', 'roles', 'settings', 'audit']);
  assert.equal(canEnterAdmin(seed, 'operator'), true);

  // Support: summary + team + roles + audit (no settings)
  assert.deepEqual(getPermittedAdminViewTabs(seed, 'operator-support'), ['summary', 'team', 'roles', 'audit']);
  assert.equal(canEnterAdmin(seed, 'operator-support'), true);

  // Commercial: summary + audit only
  assert.deepEqual(getPermittedAdminViewTabs(seed, 'operator-commercial'), ['summary', 'audit']);
  assert.equal(canEnterAdmin(seed, 'operator-commercial'), true);

  // Non-operator persona has zero entry
  assert.deepEqual(getPermittedAdminViewTabs(seed, 'aline'), []);
  assert.equal(canEnterAdmin(seed, 'aline'), false);
});

test('ADM-02: Route resolution enforces tab boundaries and fails closed on unknown references', () => {
  const seed = createInitialDemoState();

  assert.equal(resolveOperatorRoute(seed, 'operator', { area: 'admin' }).route.adminTab, 'summary');
  assert.equal(resolveOperatorRoute(seed, 'operator-support', { area: 'admin', adminTab: 'settings' }).deniedReason, 'restricted_tab');
  assert.equal(resolveOperatorRoute(seed, 'operator-commercial', { area: 'admin', adminTab: 'team' }).deniedReason, 'restricted_tab');
  assert.equal(resolveOperatorRoute(seed, 'operator-commercial', { area: 'admin', adminTab: 'roles' }).deniedReason, 'restricted_tab');
  assert.equal(resolveOperatorRoute(seed, 'operator-commercial', { area: 'admin', adminTab: 'settings' }).deniedReason, 'restricted_tab');
  assert.equal(resolveOperatorRoute(seed, 'operator', { area: 'admin', adminTab: 'summary', adminRef: 'operator' }).deniedReason, 'unknown_record');
  assert.equal(resolveOperatorRoute(seed, 'operator', { area: 'admin', adminTab: 'team', adminRef: 'non-existent-id' }).deniedReason, 'unknown_record');
  assert.equal(resolveOperatorRoute(seed, 'operator', { area: 'admin', adminTab: 'audit', adminRef: 'audit-999' }).deniedReason, 'unknown_record');
});

test('ADM-03: Summary cards and Needs Attention are permission-aware and never leak unauthorised counts', () => {
  const seed = createInitialDemoState();

  // Admin sees operator counts, role templates, delegated exceptions, platform settings, admin activity
  const adminCards = projectAdminSummaryCards(seed, 'operator').map((c) => c.id);
  assert.ok(adminCards.includes('active_operators'));
  assert.ok(adminCards.includes('role_templates'));
  assert.ok(adminCards.includes('delegated_exceptions'));
  assert.ok(adminCards.includes('platform_settings'));
  assert.ok(adminCards.includes('admin_activity'));

  // Commercial sees ONLY admin_activity (no operator or settings counts)
  const commercialCards = projectAdminSummaryCards(seed, 'operator-commercial').map((c) => c.id);
  assert.deepEqual(commercialCards, ['admin_activity']);
  assert.equal(projectAdminNeedsAttention(seed, 'operator-commercial').length, 0);
  assert.equal(projectAdminIntentionalStates(seed, 'operator-commercial').length, 0);

  // Support sees operator cards and audit, NOT platform settings
  const supportCards = projectAdminSummaryCards(seed, 'operator-support').map((c) => c.id);
  assert.ok(supportCards.includes('active_operators'));
  assert.ok(!supportCards.includes('platform_settings'));
});

test('ADM-04: ADM-R01 Needs Attention distinguishes genuine risks from intentional states', () => {
  let state = createInitialDemoState();

  // Default seed has single enabled admin -> continuity risk MUST appear
  const defaultAttention = projectAdminNeedsAttention(state, 'operator');
  assert.ok(defaultAttention.some((i) => i.id === 'single-admin-continuity'));

  // Suspend support operator, pause partner onboarding, enable maintenance notice:
  // NONE of these intentional states should become unresolved risk alerts in Needs Attention.
  state = applyOperatorCommand(state, 'operator', {
    kind: 'staff',
    id: 'operator-support',
    role: 'support',
    enabled: false,
    reason: 'Planned rotation leave.',
  }).nextState;
  state = applyOperatorCommand(state, 'operator', {
    kind: 'configuration',
    paused: true,
    reason: 'Scheduled intake window.',
    confirmed: true,
  }).nextState;
  state = applyOperatorCommand(state, 'operator', {
    kind: 'notice',
    enabled: true,
    reason: 'Planned maintenance window notice.',
  }).nextState;

  const afterIntentional = projectAdminNeedsAttention(state, 'operator');
  assert.equal(afterIntentional.some((i) => i.id.includes('suspended')), false);
  assert.equal(afterIntentional.some((i) => i.id.includes('onboarding')), false);
  assert.equal(afterIntentional.some((i) => i.id.includes('maintenance')), false);

  // Instead they appear in the contextual intentional states summary
  const intentional = projectAdminIntentionalStates(state, 'operator');
  assert.ok(intentional.some((i) => i.id === 'suspended-operators'));
  assert.equal(intentional.find((i) => i.id === 'partner-onboarding-state')?.value.en, 'Paused');
  assert.equal(intentional.find((i) => i.id === 'maintenance-notice-state')?.value.en, 'Visible');
});

test('ADM-05: ADM-R02 Simulated invitations validate input, enforce anti-escalation, and stay isolated', () => {
  const seed = createInitialDemoState();

  // Reject missing display name
  assert.equal(
    applyOperatorCommand(seed, 'operator', {
      kind: 'staffInvite',
      displayName: '   ',
      syntheticEmail: 'test@demo.invalid',
      role: 'support',
      reason: 'Need coverage.',
    }).error,
    'displayName'
  );

  // Reject invalid email
  assert.equal(
    applyOperatorCommand(seed, 'operator', {
      kind: 'staffInvite',
      displayName: 'Test Operator',
      syntheticEmail: 'not-an-email',
      role: 'support',
      reason: 'Need coverage.',
    }).error,
    'email'
  );

  // Reject unauthorised actor (Support lacks operators.manage)
  const denied = applyOperatorCommand(seed, 'operator-support', {
    kind: 'staffInvite',
    displayName: 'Test Operator',
    syntheticEmail: 'test@demo.invalid',
    role: 'support',
    reason: 'Attempted invite.',
  });
  assert.equal(denied.error, 'denied');
  assert.equal(denied.nextState, seed);

  // Reject anti-escalation (actor with operators.manage but not configuration.manage cannot invite admin)
  const limitedAdmin = applyOperatorCommand(seed, 'operator', {
    kind: 'staff',
    id: 'operator-support',
    role: 'support',
    enabled: true,
    permissions: ['operators.view', 'operators.manage'],
    reason: 'Temporary operator admin.',
  }).nextState;
  const escalation = applyOperatorCommand(limitedAdmin, 'operator-support', {
    kind: 'staffInvite',
    displayName: 'Escalate Test',
    syntheticEmail: 'esc@demo.invalid',
    role: 'admin',
    reason: 'Should fail anti-escalation.',
  });
  assert.equal(escalation.error, 'escalation');
  assert.equal(escalation.nextState, limitedAdmin);

  // Valid admin invitation creates pending_invite with audit record
  const ok = applyOperatorCommand(seed, 'operator', {
    kind: 'staffInvite',
    displayName: 'Claire Uwimana',
    syntheticEmail: 'claire.uwimana@demo.covouched.invalid',
    role: 'admin',
    reason: 'Adding second administrator for continuity.',
  });
  assert.equal(ok.error, undefined);
  const invitedState = ok.nextState;
  const invites = projectAdminInvitations(invitedState, 'operator');
  assert.equal(invites.length, 1);
  assert.equal(invites[0].status, 'pending_invite');
  assert.equal(invites[0].syntheticOnly, true);

  // Duplicate email rejected
  assert.equal(
    applyOperatorCommand(invitedState, 'operator', {
      kind: 'staffInvite',
      displayName: 'Claire Duplicate',
      syntheticEmail: 'CLAIRE.UWIMANA@demo.covouched.invalid',
      role: 'support',
      reason: 'Duplicate check.',
    }).error,
    'duplicate_invite'
  );

  // ADM-R02 isolation guarantees:
  // 1. Pending invitation is NOT an operator persona
  assert.equal(isOperatorPersona(invites[0].id as never), false);
  // 2. Pending invitation grants NO role or effective permissions
  assert.equal(operatorRole(invitedState, invites[0].id as never), null);
  assert.deepEqual(operatorPermissions(invitedState, invites[0].id as never), []);
  // 3. Pending admin invitation does NOT satisfy last-administrator protection
  assert.equal(isLastAdministrator(invitedState, 'operator'), true);
  // 4. Pending invitation does NOT count as active operator in Summary
  const activeCard = projectAdminSummaryCards(invitedState, 'operator').find((c) => c.id === 'active_operators');
  assert.equal(activeCard?.value, 3);
  const pendingCard = projectAdminSummaryCards(invitedState, 'operator').find((c) => c.id === 'pending_invitations');
  assert.equal(pendingCard?.value, 1);
  // 5. Pending invitation CANNOT be assigned to a support case
  assert.equal(
    applyOperatorCommand(invitedState, 'operator', {
      kind: 'caseAssign',
      id: 'SUP-003',
      assignee: invites[0].id as never,
      reason: 'Should reject pending invitation.',
    }).error,
    'assignee'
  );
  // 6. Audit entry created
  const latestAudit = getOperatorOperations(invitedState).audit[0];
  assert.equal(latestAudit.action, 'operator:invitation-created');
  assert.equal(latestAudit.target, invites[0].id);
});

test('ADM-06: Suspend/Restore, self-modification, and last-administrator protections hold', () => {
  let state = createInitialDemoState();

  // Self-modification rejected
  const selfAttempt = applyOperatorCommand(state, 'operator', {
    kind: 'staff',
    id: 'operator',
    role: 'admin',
    enabled: false,
    reason: 'Self suspend.',
  });
  assert.equal(selfAttempt.error, 'self');
  assert.equal(selfAttempt.nextState, state);

  // Suspend Support operator succeeds and blocks simulated access
  const suspended = applyOperatorCommand(state, 'operator', {
    kind: 'staff',
    id: 'operator-support',
    role: 'support',
    enabled: false,
    reason: 'Temporary access suspension.',
  });
  assert.equal(suspended.error, undefined);
  assert.equal(operatorRole(suspended.nextState, 'operator-support'), null);
  assert.equal(canEnterAdmin(suspended.nextState, 'operator-support'), false);

  // Restore Support operator succeeds
  const restored = applyOperatorCommand(suspended.nextState, 'operator', {
    kind: 'staff',
    id: 'operator-support',
    role: 'support',
    enabled: true,
    reason: 'Access restored after review.',
  });
  assert.equal(restored.error, undefined);
  assert.equal(operatorRole(restored.nextState, 'operator-support'), 'support');
  assert.equal(canEnterAdmin(restored.nextState, 'operator-support'), true);

  // Verify customer accounts remain unaffected
  assert.equal(getOperatorOperations(suspended.nextState).suspended.includes('peter'), true);
  assert.equal(getOperatorOperations(suspended.nextState).suspended.includes('alice' as never), false);
});

test('ADM-07: Role comparison derives dynamically from canonical definitions (ADM-R04)', () => {
  const seed = createInitialDemoState();
  const comp = projectAdminRoleComparison(seed, 'operator');
  assert.ok(comp);
  assert.equal(comp.roles.length, Object.keys(ROLE_PERMISSIONS).length);
  assert.equal(comp.totalPermissionKeys, ALL_OPERATOR_PERMISSIONS.length);
  assert.equal(comp.totalGroups, OPERATOR_PERMISSION_GROUPS.length);
  assert.equal(comp.roles.length, 3);
  assert.equal(comp.totalPermissionKeys, 25);
  assert.equal(comp.totalGroups, 13);

  // Commercial cannot access role comparison
  assert.equal(projectAdminRoleComparison(seed, 'operator-commercial'), null);

  // Deferred platform policies remain bounded and read-only
  assert.equal(DEFERRED_PLATFORM_POLICIES.length, 5);
});

test('ADM-08: ADM-R03 Audit privacy redacts restricted scopes without indirect leakage', () => {
  let state = createInitialDemoState();

  // Admin performs a configuration change (requires configuration.view) and an operator change (requires operators.view)
  state = applyOperatorCommand(state, 'operator', {
    kind: 'configuration',
    paused: true,
    reason: 'SECRET_CONFIG_REASON_XYZ',
    confirmed: true,
  }).nextState;
  state = applyOperatorCommand(state, 'operator', {
    kind: 'staff',
    id: 'operator-support',
    role: 'support',
    enabled: true,
    permissions: [...ROLE_PERMISSIONS.support, 'health.view'],
    reason: 'SECRET_STAFF_REASON_ABC',
  }).nextState;

  // Admin sees full entries
  const adminAudit = projectAdminAuditEntries(state, 'operator');
  assert.equal(adminAudit.every((e) => !e.redacted), true);
  assert.ok(adminAudit.some((e) => e.reason.includes('SECRET_CONFIG_REASON_XYZ')));
  assert.ok(adminAudit.some((e) => e.reason.includes('SECRET_STAFF_REASON_ABC')));

  // Commercial lacks both configuration.view and operators.view -> BOTH entries MUST be redacted
  const commercialAudit = projectAdminAuditEntries(state, 'operator-commercial');
  assert.equal(commercialAudit.length, 2);
  for (const entry of commercialAudit) {
    assert.equal(entry.redacted, true);
    assert.equal(entry.targetDisplay, 'Restricted record');
    assert.equal(entry.detail, undefined);
    assert.equal(entry.destination, null);
    assert.equal(entry.reason.includes('SECRET_CONFIG_REASON_XYZ'), false);
    assert.equal(entry.reason.includes('SECRET_STAFF_REASON_ABC'), false);
  }

  // Support has operators.view but lacks configuration.view -> config redacted, staff visible
  const supportAudit = projectAdminAuditEntries(state, 'operator-support');
  const configEntry = supportAudit.find((e) => e.category === 'platform');
  const staffEntry = supportAudit.find((e) => e.category === 'admin');
  assert.ok(configEntry && configEntry.redacted === true);
  assert.equal(configEntry.scope, 'platform:restricted');
  assert.equal(configEntry.reason.includes('SECRET_CONFIG_REASON_XYZ'), false);
  assert.ok(staffEntry && staffEntry.redacted === false);
  assert.ok(staffEntry.reason.includes('SECRET_STAFF_REASON_ABC'));

  // R2-M1: Support case scope (support:SUP-001) must NOT leak case ID to Commercial
  state = applyOperatorCommand(state, 'operator-support', {
    kind: 'caseNote',
    id: 'SUP-001',
    note: 'PRIVATE_SUPPORT_NOTE_999',
    reason: 'PRIVATE_CASE_REASON_888',
  }).nextState;
  const comAfterCase = projectAdminAuditEntries(state, 'operator-commercial');
  const caseEntry = comAfterCase.find((e) => e.action === 'case:note');
  assert.ok(caseEntry && caseEntry.redacted === true);
  assert.equal(caseEntry.scope, 'operations:restricted');
  assert.equal(caseEntry.scope.includes('SUP-001'), false);
  assert.equal(caseEntry.reason.includes('PRIVATE_CASE_REASON_888'), false);

  // R2-M2: onboarding:assist maps to onboarding.view (not support.view)
  state = applyOperatorCommand(state, 'operator', {
    kind: 'assist',
    targetType: 'organisation',
    targetId: 'org-lakeview',
    reason: 'ONBOARDING_ASSIST_REASON_777',
  }).nextState;
  const comAfterAssist = projectAdminAuditEntries(state, 'operator-commercial');
  const assistEntry = comAfterAssist.find((e) => e.action.startsWith('onboarding:assist-created'));
  assert.ok(assistEntry);
  assert.equal(assistEntry.requiredReadPermission, 'onboarding.view');
  assert.equal(assistEntry.redacted, false); // Commercial holds onboarding.view
});

test('ADM-09: Canonical state stays synchronized between Administration and legacy tools (ADM-R05)', () => {
  let state = createInitialDemoState();
  state = applyOperatorCommand(state, 'operator', {
    kind: 'configuration',
    paused: true,
    reason: 'Canonical sync test.',
    confirmed: true,
  }).nextState;

  // Legacy getExtendedOperations reads the exact same state as Administration projections
  assert.equal(getExtendedOperations(state).partnerOnboardingPaused, true);
  assert.equal(
    projectAdminIntentionalStates(state, 'operator').find((i) => i.id === 'partner-onboarding-state')?.value.en,
    'Paused'
  );
  assert.equal(getPermittedAdminTabs(state, 'operator').length, 4);
});

test('CORR-01: Redacted audit entries sanitize embedded identifiers from action strings', () => {
  let state = createInitialDemoState();

  // Revoke onboarding.view from operator-commercial so assisted-onboarding entries are redacted for it
  state = applyOperatorCommand(state, 'operator', {
    kind: 'staff',
    id: 'operator-commercial',
    role: 'commercial',
    enabled: true,
    permissions: ROLE_PERMISSIONS.commercial.filter((p) => p !== 'onboarding.view'),
    reason: 'Scope test: remove onboarding.view.',
  }).nextState;

  // Create an assisted onboarding entry (produces action "onboarding:assist-created:SUP-009" or similar)
  const assistRes = applyOperatorCommand(state, 'operator', {
    kind: 'assist',
    targetType: 'organisation',
    targetId: 'org-lakeview',
    reason: 'Assisted onboarding confidential reason.',
  });
  assert.equal(assistRes.error, undefined);
  state = assistRes.nextState;

  const rawAssist = getOperatorOperations(state).audit.find((e) => e.action.startsWith('onboarding:assist-created'));
  assert.ok(rawAssist);
  const embeddedCaseId = rawAssist.action.split(':')[2];
  assert.ok(embeddedCaseId, 'Expected canonical audit entry to contain an embedded case ID');
  assert.ok(rawAssist.action.includes(embeddedCaseId));

  // Authorised viewer (admin) still sees full canonical action with ID intact
  const adminAssist = projectAdminAuditEntries(state, 'operator').find((e) => e.id === rawAssist.id);
  assert.ok(adminAssist);
  assert.equal(adminAssist.redacted, false);
  assert.equal(adminAssist.action, rawAssist.action);

  // Unauthorised viewer (commercial without onboarding.view) sees sanitized action with NO embedded ID
  const comAssist = projectAdminAuditEntries(state, 'operator-commercial').find((e) => e.id === rawAssist.id);
  assert.ok(comAssist);
  assert.equal(comAssist.redacted, true);
  assert.equal(comAssist.action, 'onboarding:assist-created');
  assert.equal(comAssist.action.includes(embeddedCaseId), false);
  assert.equal(comAssist.scope, 'operations:restricted');
  assert.equal(comAssist.scope.includes(embeddedCaseId), false);
  assert.equal(comAssist.target, '');
  assert.equal(comAssist.targetDisplay, 'Restricted record');

  // Representative search index across projected entries must not match the restricted ID
  const matchesRestrictedId = projectAdminAuditEntries(state, 'operator-commercial').filter((a) =>
    [a.id, a.action, a.target, a.targetDisplay, a.scope, a.reason, a.detail ?? '', a.actorName, a.category]
      .join(' ')
      .toLowerCase()
      .includes(embeddedCaseId.toLowerCase())
  );
  assert.equal(matchesRestrictedId.length, 0);

  // Stored canonical audit record remains unmutated
  const storedAfter = getOperatorOperations(state).audit.find((e) => e.id === rawAssist.id);
  assert.equal(storedAfter?.action, rawAssist.action);

  // Representative sanitization across onboarding, support, trust, commercial, and unknown actions
  assert.equal(sanitizeRedactedAuditAction('onboarding:assist-created:SUP-009', 'operations'), 'onboarding:assist-created');
  assert.equal(sanitizeRedactedAuditAction('case:note:SUP-009', 'operations'), 'case:note');
  assert.equal(sanitizeRedactedAuditAction('trust:TS-042', 'trust'), 'trust:restricted');
  assert.equal(sanitizeRedactedAuditAction('commercial:PAY-009', 'commercial'), 'commercial:restricted');
  assert.equal(sanitizeRedactedAuditAction('ops:delivery-DEL-777', 'operations'), 'ops:delivery-updated');
  assert.equal(sanitizeRedactedAuditAction('ops:onboarding-ONB-888', 'operations'), 'ops:onboarding-updated');
  assert.equal(sanitizeRedactedAuditAction('custom:SECRET-123', 'platform'), 'platform:restricted');
});

test('CORR-02: Administrative activity card and drill-down share the same admin+platform event set', () => {
  let state = createInitialDemoState();

  // Pause partner onboarding on fresh state (platform event only)
  state = applyOperatorCommand(state, 'operator', {
    kind: 'configuration',
    paused: true,
    reason: 'CORR-02 platform setting change.',
    confirmed: true,
  }).nextState;

  // Add an unrelated operations event (support case note)
  state = applyOperatorCommand(state, 'operator-support', {
    kind: 'caseNote',
    id: 'SUP-001',
    note: 'Internal support note.',
    reason: 'Unrelated operations event.',
  }).nextState;

  const cards = projectAdminSummaryCards(state, 'operator');
  const activityCard = cards.find((c) => c.id === 'admin_activity');
  assert.ok(activityCard);
  assert.equal(activityCard.value, 1);
  assert.equal(activityCard.targetTab, 'audit');
  assert.equal(activityCard.targetFilter, 'admin_platform');

  const projected = projectAdminAuditEntries(state, 'operator');
  const combinedMatches = projected.filter((e) => matchesAdminAuditCategoryFilter(e, 'admin_platform'));
  assert.equal(combinedMatches.length, activityCard.value);
  assert.equal(combinedMatches[0].category, 'platform');
  assert.equal(combinedMatches.some((e) => e.category === 'operations'), false);

  // Add an admin event (staff update) and verify both categories appear in admin_platform
  state = applyOperatorCommand(state, 'operator', {
    kind: 'staffInvite',
    displayName: 'Audit Check User',
    syntheticEmail: 'audit.check@demo.covouched.invalid',
    role: 'support',
    reason: 'CORR-02 admin event.',
  }).nextState;

  const activityCard2 = projectAdminSummaryCards(state, 'operator').find((c) => c.id === 'admin_activity');
  assert.equal(activityCard2?.value, 2);

  const projected2 = projectAdminAuditEntries(state, 'operator');
  assert.equal(projected2.filter((e) => matchesAdminAuditCategoryFilter(e, 'admin_platform')).length, 2);
  assert.equal(projected2.filter((e) => matchesAdminAuditCategoryFilter(e, 'admin')).length, 1);
  assert.equal(projected2.filter((e) => matchesAdminAuditCategoryFilter(e, 'platform')).length, 1);
  assert.equal(projected2.filter((e) => matchesAdminAuditCategoryFilter(e, 'operations')).length, 1);
});
