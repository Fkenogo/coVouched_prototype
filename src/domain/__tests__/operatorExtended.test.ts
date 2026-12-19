import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialDemoState, applyOperatorCommand, getExtendedOperations, getOperatorOperations,
  operatorRole, getAuthorizedWorkspaces, submitOrgClaim, stageSyntheticPartnerBatch } from '../index';

test('Support and commercial have distinct permissions and audited actions', () => {
  const s = createInitialDemoState();
  const account = { kind: 'account', personId: 'aline', suspended: true, reason: 'Review' } as const;
  const support = { kind: 'case', id: 'SUP-001', status: 'resolved', reason: 'Handled' } as const;
  const commercial = { kind: 'commercial', id: 'COM-001', status: 'approved', reason: 'Reviewed' } as const;
  assert.equal(applyOperatorCommand(s, 'operator-support', account).error, 'denied');
  assert.equal(applyOperatorCommand(s, 'operator-support', commercial).error, 'denied');
  assert.equal(applyOperatorCommand(s, 'operator-commercial', support).error, 'denied');
  const a = applyOperatorCommand(s, 'operator-support', support).nextState;
  assert.equal(getExtendedOperations(a).cases[0].status, 'resolved');
  assert.equal(getOperatorOperations(a).audit[0].actor, 'operator-support');
  const b = applyOperatorCommand(a, 'operator-commercial', commercial).nextState;
  assert.equal(getExtendedOperations(b).commercialRequests[0].status, 'approved');
  assert.equal(applyOperatorCommand(b, 'operator-commercial', commercial).error, 'target');
  assert.equal(applyOperatorCommand(s, 'operator-commercial', { kind: 'offer', id: 'assisted', listed: true, reason: 'Review' }).error, undefined);
});

test('Staff access changes take effect immediately', () => {
  const s = createInitialDemoState();
  const updated = applyOperatorCommand(s, 'operator', { kind: 'staff', id: 'operator-support', role: 'support', enabled: false, reason: 'Access review' }).nextState;
  assert.equal(operatorRole(updated, 'operator-support'), null);
  assert.equal(applyOperatorCommand(updated, 'operator-support', { kind: 'case', id: 'SUP-001', status: 'resolved', reason: 'Review' }).error, 'denied');
  assert.equal(getAuthorizedWorkspaces(updated, 'operator-commercial').personalAvailable, false);
});

test('Organisation claim approval and delegated verification are separate', () => {
  let s = submitOrgClaim(createInitialDemoState(), 'org-lakeview', 'grace', 'Synthetic registration and delegation');
  const decision = { kind: 'organisation', id: 'org-lakeview', decision: 'approved', reason: 'Evidence reviewed' } as const;
  assert.equal(applyOperatorCommand(s, 'operator-support', decision).error, 'denied');
  s = applyOperatorCommand(s, 'operator', decision).nextState;
  assert.equal(getAuthorizedWorkspaces(s, 'grace').organisations.some(o => o.org.id === 'org-lakeview'), false);
  const grant = applyOperatorCommand(s, 'operator', { kind: 'representative', id: 'org-lakeview', verify: true, issue: false, reason: 'Delegation checked' });
  assert.equal(grant.error, undefined);
  const rep = getAuthorizedWorkspaces(grant.nextState, 'grace').organisations.find(o => o.org.id === 'org-lakeview')?.rep;
  assert.equal(rep?.canVerifyRecords, true);
  assert.equal(rep?.canIssueOffers, false);
  assert.equal(applyOperatorCommand(grant.nextState, 'operator', { kind: 'representative', id: 'org-lakeview', verify: true, issue: false, reason: 'Repeat' }).error, 'target');
});

test('Configuration pauses new batches and can resume them', () => {
  let s = createInitialDemoState();
  const pause = { kind: 'configuration', paused: true, reason: 'Maintenance' } as const;
  assert.equal(applyOperatorCommand(s, 'operator-support', pause).error, 'denied');
  s = applyOperatorCommand(s, 'operator', pause).nextState;
  assert.equal(stageSyntheticPartnerBatch(s, 'org-northfield', 'daniel', 'Test', true, 'Notice').errorKey, 'error.partnerOnboardingPaused');
  s = applyOperatorCommand(s, 'operator', { ...pause, paused: false, reason: 'Recovered' }).nextState;
  assert.equal(stageSyntheticPartnerBatch(s, 'org-northfield', 'daniel', 'Test', true, 'Notice').errorKey, undefined);
});
