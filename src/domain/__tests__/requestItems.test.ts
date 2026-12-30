import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialDemoState,
  pendingRequests,
  requestAccess,
  requestItems,
  requestRelationship,
  respondToAccess,
  type DemoState,
} from '..';

const ofType = (s: DemoState, me: 'aline' | 'kevin', type: string) => requestItems(s, me).filter((i) => i.type === type);

test('an access request reaches the holder, is visible to the sender and moves to history when answered', () => {
  let s = createInitialDemoState();
  s = { ...s, passports: s.passports.map((p) => (p.ownerId === 'aline' ? { ...p, visibility: 'private' as const } : p)) };
  const id = s.passports.find((p) => p.ownerId === 'aline')!.id;
  s = requestAccess(s, 'kevin', id, 'Project').nextState;
  const [incoming] = ofType(s, 'aline', 'access');
  assert.deepEqual([incoming.direction, incoming.pending], ['received', true]);
  assert.deepEqual([ofType(s, 'kevin', 'access')[0].direction, ofType(s, 'kevin', 'access')[0].pending], ['sent', true]);
  const before = pendingRequests(s, 'aline').length;
  s = respondToAccess(s, 'aline', incoming.id, true);
  assert.equal(ofType(s, 'aline', 'access')[0].pending, false);
  assert.equal(pendingRequests(s, 'aline').length, before - 1);
});

test('connection invitations are listed for both sides and suggestions are not requests', () => {
  const start = createInitialDemoState();
  assert.equal(ofType(start, 'aline', 'connection').some((i) => i.status === 'suggested'), false);
  const s = requestRelationship(start, 'aline', 'kevin', 'collaborator', 'Shared project');
  assert.ok(ofType(s, 'kevin', 'connection').some((i) => i.direction === 'received' && i.pending));
  assert.ok(ofType(s, 'aline', 'connection').some((i) => i.direction === 'sent' && i.pending));
});

test('a visitor has no requests', () => {
  assert.deepEqual(requestItems(createInitialDemoState(), 'visitor'), []);
});
