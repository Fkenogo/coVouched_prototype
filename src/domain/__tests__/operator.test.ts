import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialDemoState, applyOperatorCommand, getOperatorOperations, getAuthorizedWorkspaces,
  projectPublicSearch, projectPublicPassport, projectOrganisationWorkspace, projectPartnerWorkspace, projectShareRecipient, createShareGrant } from '../index';

const filters = { country: 'all', sector: 'all', skill: 'all', availability: 'all', evidenceSource: 'all' } as const;

test('Only the operator can change platform state and a reason is required', () => {
  const s = createInitialDemoState();
  const cmd = { kind: 'account', personId: 'aline', suspended: true, reason: 'Review access' } as const;
  assert.equal(applyOperatorCommand(s, 'samuel', cmd).error, 'denied');
  assert.equal(applyOperatorCommand(s, 'operator', { ...cmd, reason: '' }).error, 'reason');
  assert.equal(applyOperatorCommand(s, 'operator', { ...cmd, personId: 'operator' }).error, 'target');
});

test('Suspension removes discovery and workspace access; restoration is audited', () => {
  const initial = createInitialDemoState();
  const suspended = applyOperatorCommand(initial, 'operator', { kind: 'account', personId: 'samuel', suspended: true, reason: 'Access review' }).nextState;
  assert.equal(getAuthorizedWorkspaces(suspended, 'samuel').organisations.length, 0);
  assert.equal(projectOrganisationWorkspace(suspended, 'org-cedar', 'samuel').authorized, false);
  const hidden = applyOperatorCommand(suspended, 'operator', { kind: 'account', personId: 'aline', suspended: true, reason: 'Review' }).nextState;
  assert.ok(!projectPublicSearch(hidden, '', filters).some(p => p.ownerId === 'aline'));
  assert.equal(projectPublicPassport(hidden, 'pp-aline', 'visitor').authorized, false);
  const restored = applyOperatorCommand(hidden, 'operator', { kind: 'account', personId: 'aline', suspended: false, reason: 'Cleared' }).nextState;
  assert.ok(projectPublicSearch(restored, '', filters).some(p => p.ownerId === 'aline'));
  assert.equal(getOperatorOperations(restored).audit[0].action, 'account:restored');
});

test('Operator has no organisation or partner verification authority', () => {
  const s = createInitialDemoState();
  assert.equal(projectOrganisationWorkspace(s, 'org-cedar', 'operator').authorized, false);
  assert.equal(projectPartnerWorkspace(s, 'org-northfield', 'operator').authorized, false);
  assert.equal(getAuthorizedWorkspaces(s, 'operator').personalAvailable, false);
});

test('Health, release, notice and commercial proposals retain audit and protect free core', () => {
  let s = createInitialDemoState();
  assert.equal(applyOperatorCommand(s, 'operator', { kind: 'offer', id: 'core', listed: false, reason: 'Change' }).error, 'target');
  assert.equal(applyOperatorCommand(s, 'operator', { kind: 'offer', id: 'assisted', listed: true, price: -1, currency: 'USD', reason: 'Change' }).error, 'price');
  s = applyOperatorCommand(s, 'operator', { kind: 'incident', id: 'INC-001', status: 'resolved', reason: 'Recovered' }).nextState;
  s = applyOperatorCommand(s, 'operator', { kind: 'release', reason: 'Demo review' }).nextState;
  s = applyOperatorCommand(s, 'operator', { kind: 'notice', enabled: true, reason: 'Maintenance' }).nextState;
  s = applyOperatorCommand(s, 'operator', { kind: 'offer', id: 'assisted', listed: true, price: 10, currency: 'USD', reason: 'Proposal' }).nextState;
  const ops = getOperatorOperations(s);
  assert.equal(ops.incidents[0].status, 'resolved');
  assert.equal(ops.release.status, 'released');
  assert.equal(ops.maintenanceNotice, true);
  assert.equal(ops.catalogue.find(o => o.id === 'assisted')?.price, 10);
  assert.equal(ops.audit.length, 4);
});

test('Suspended accounts cannot share records through existing grants', () => {
  const initial = createInitialDemoState();
  const grant = createShareGrant(initial, 'aline', 'Review', ['rec-aline-comms'], false);
  const token = grant.grant.token;
  const suspended = applyOperatorCommand(grant.nextState, 'operator', { kind: 'account', personId: 'aline', suspended: true, reason: 'Review' }).nextState;
  assert.equal(projectShareRecipient(suspended, token).authorized, false);
});
