import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TRUST_CARDS,
  TRUST_STATUSES,
  applyOperatorCommand,
  countTrustCards,
  createInitialDemoState,
  filterTrustRecords,
  getExtendedOperations,
  getOperatorOperations,
  getPermittedTrustTabs,
  getPermittedTrustViewTabs,
  hasPartnerRelationship,
  projectTrustNeedsAttention,
  projectTrustRecords,
  type DemoState,
  type OperatorPermission,
  type PersonaId,
  type TrustTabId,
  type TrustViewTabId,
} from '../index';
import { resolveOperatorRoute } from '../operatorNavigation';
import { projectOperatorShell } from '../operatorProjections';

const seed = createInitialDemoState();
const TABS: TrustTabId[] = ['verification', 'claims', 'credentials', 'disputes', 'moderation'];

const withPermissions = (actor: PersonaId, permissions: OperatorPermission[]): DemoState => {
  const ext = getExtendedOperations(seed);
  const extended = { ...ext, staff: ext.staff.map((s) => (s.id === actor ? { ...s, permissions } : s)) };
  return { ...seed, operatorOps: { ...getOperatorOperations(seed), extended } };
};

test('TRUST-ACCESS: tabs follow existing permissions for every role', () => {
  assert.deepEqual(getPermittedTrustTabs(seed, 'operator'), TABS);
  assert.deepEqual(getPermittedTrustTabs(seed, 'operator-support'), TABS);
  assert.deepEqual(getPermittedTrustTabs(seed, 'operator-commercial'), ['claims']);
  assert.deepEqual(getPermittedTrustTabs(seed, 'aline'), []);
});

test('TRUST-ACCESS: a claims-only operator receives no dispute, case or verification data', () => {
  const records = projectTrustRecords(seed, 'operator-commercial');
  assert.ok(records.length > 0);
  assert.ok(records.every((r) => r.source === 'organisation_record' && r.tabs.join() === 'claims'));
  assert.doesNotMatch(JSON.stringify(records), /SUP-|DSP-|MOD-|CRD-|VER-|INV-/);
});

test('TRUST-ACCESS: no permission means no records and the area is denied', () => {
  const none = withPermissions('operator-support', ['overview.view']);
  assert.deepEqual(projectTrustRecords(none, 'operator-support'), []);
  assert.equal(resolveOperatorRoute(none, 'operator-support', { area: 'trust' }).deniedReason, 'area_denied');
  assert.equal(projectOperatorShell(none, 'operator-support').areas.find((a) => a.id === 'trust')!.permitted, false);
});

test('TRUST-ACCESS: person names need accounts.view', () => {
  const noAccounts = withPermissions('operator-support', ['support.view']);
  const records = projectTrustRecords(noAccounts, 'operator-support');
  const aline = records.find((r) => r.ref === 'SUP-002')!;
  assert.equal(aline.personLabel, undefined);
  assert.equal(records.find((r) => r.orgId === 'org-cedar' && r.ref === 'DSP-009')!.orgName, undefined);
});

test('TRUST-ROUTE: direct routes fail closed on restricted tabs and unknown records', () => {
  const go = (actor: PersonaId, trustTab?: TrustTabId, trustRef?: string) =>
    resolveOperatorRoute(seed, actor, { area: 'trust', trustTab, trustRef });
  assert.equal(go('operator', 'disputes', 'DSP-004').allowed, true);
  assert.equal(go('operator', 'disputes', 'NOPE-1').deniedReason, 'unknown_record');
  assert.equal(go('operator', 'moderation', 'DSP-004').deniedReason, 'unknown_record');
  assert.equal(go('operator-commercial', 'disputes').deniedReason, 'restricted_tab');
  assert.equal(go('operator-commercial', 'claims', 'DSP-009').deniedReason, 'unknown_record');
});

test('TRUST-DATA: references are unique and counts equal the list each card opens', () => {
  const records = projectTrustRecords(seed, 'operator');
  assert.equal(new Set(records.map((r) => r.ref)).size, records.length);
  for (const card of countTrustCards(records)) {
    assert.ok(card.count > 0, `${card.tab} has demonstration work`);
    assert.equal(card.count, filterTrustRecords(records, card.tab, { status: card.filter }).length);
  }
  assert.equal(TRUST_CARDS.length, 5);
});

test('TRUST-DATA: related references, organisations and people all resolve', () => {
  const records = projectTrustRecords(seed, 'operator');
  for (const r of records) {
    for (const ref of r.relatedRefs ?? []) assert.ok(records.some((x) => x.ref === ref), `${r.ref} -> ${ref}`);
    if (r.orgId) assert.ok(seed.organisations.some((o) => o.id === r.orgId), `${r.ref} organisation`);
    if (r.personId) assert.ok(seed.people[r.personId], `${r.ref} person`);
    assert.ok(r.raisedAt <= seed.currentReferenceDate, `${r.ref} date`);
  }
});

test('TRUST-DATA: support cases keep one identity', () => {
  const records = projectTrustRecords(seed, 'operator');
  const supportRefs = records.filter((r) => r.source === 'support_case').map((r) => r.ref).sort();
  assert.deepEqual(supportRefs, ['SUP-002', 'SUP-007']);
  assert.deepEqual(records.find((r) => r.ref === 'DSP-009')!.tabs, ['disputes', 'claims']);
});

test('TRUST-PRIVACY: no contact details, verifier comments or private notes are projected', () => {
  const text = JSON.stringify(projectTrustRecords(seed, 'operator'));
  for (const person of Object.values(seed.people)) {
    if (person.privateEmail) assert.ok(!text.includes(person.privateEmail));
    if (person.privatePhone) assert.ok(!text.includes(person.privatePhone));
  }
  for (const inv of seed.invitations) if (inv.responseNote) assert.ok(!text.includes(inv.responseNote));
  for (const c of seed.credentials) assert.ok(!text.includes(c.title), c.title);
});

test('TRUST-ATTENTION: unresolved priority work only, bounded and deduplicated', () => {
  const records = projectTrustRecords(seed, 'operator');
  const { items, total } = projectTrustNeedsAttention(records);
  assert.ok(items.length <= 8 && total >= items.length);
  assert.ok(items.every((r) => !TRUST_STATUSES[r.status].closed));
  assert.equal(new Set(items.map((r) => r.ref)).size, items.length);
  assert.ok(projectTrustNeedsAttention(records, 100).items.some((r) => r.ref === 'CLM-TANGANYIKA'));
});

test('TRUST-OUTCOME: prototype outcomes need permission and reason, are audited and change nothing else', () => {
  const command = { kind: 'trustOutcome', ref: 'DSP-004', status: 'resolved', reason: 'Referred back to the organisation.' } as const;
  assert.equal(applyOperatorCommand(seed, 'operator-commercial', command).error, 'denied');
  assert.equal(applyOperatorCommand(seed, 'operator', { ...command, reason: ' ' }).error, 'reason');
  assert.equal(applyOperatorCommand(seed, 'operator', { ...command, ref: 'SUP-002' }).error, 'target');

  const { nextState, error } = applyOperatorCommand(seed, 'operator-support', command);
  assert.equal(error, undefined);
  assert.equal(projectTrustRecords(nextState, 'operator').find((r) => r.ref === 'DSP-004')!.status, 'resolved');
  assert.equal(nextState.operatorOps!.audit[0].action, 'trust:resolved');
  assert.equal(nextState.organisations, seed.organisations);
  assert.equal(nextState.credentials, seed.credentials);
  assert.deepEqual(nextState.operatorOps!.suspended, ['peter']);
  assert.equal(applyOperatorCommand(nextState, 'operator', command).error, 'unchanged');
});

test('TRUST-CLAIM: the existing claim command decides the seeded claim and grants no authority', () => {
  const { nextState, error } = applyOperatorCommand(seed, 'operator', {
    kind: 'organisation', id: 'org-tanganyika', decision: 'approved', reason: 'Delegation letter checked (synthetic).',
  });
  assert.equal(error, undefined);
  const record = projectTrustRecords(nextState, 'operator').find((r) => r.ref === 'CLM-TANGANYIKA')!;
  assert.equal(record.status, 'approved');
  assert.equal(nextState.organisations.find((o) => o.id === 'org-tanganyika')!.representatives.length, 0);
});

test('TRUST-EN-FR: every record carries both languages', () => {
  for (const r of projectTrustRecords(seed, 'operator')) {
    for (const text of [r.category, r.subject, r.reason, ...r.history.map((h) => h.text)]) {
      assert.ok(text.en && text.fr, r.ref);
    }
  }
});

test('TRUST-OVERSIGHT: no operator outcome on verification records', () => {
  const refs = projectTrustRecords(seed, 'operator-support')
    .filter((r) => r.tabs.includes('verification'))
    .map((r) => r.ref);
  assert.ok(refs.includes('VER-021') && refs.includes('VER-024'));
  for (const ref of refs) {
    const result = applyOperatorCommand(seed, 'operator-support', { kind: 'trustOutcome', ref, status: 'resolved', reason: 'x' });
    assert.ok(result.error, ref);
    assert.equal(result.nextState, seed);
  }
});

test('TRUST-AUDIT: outcome note text stays out of the audit trail', () => {
  const result = applyOperatorCommand(seed, 'operator-support', { kind: 'trustOutcome', ref: 'DSP-004', status: 'investigating', reason: 'SECRET-NOTE' });
  assert.equal(result.error, undefined);
  assert.ok(!JSON.stringify(result.nextState.operatorOps?.audit).includes('SECRET-NOTE'));
  assert.ok(JSON.stringify(result.nextState.trustDemo).includes('SECRET-NOTE'));
});

test('TRUST-CORR-01: support case notes and resolutions stay out of audit and unauthorised views', () => {
  const noted = applyOperatorCommand(seed, 'operator-support', {
    kind: 'caseNote',
    id: 'SUP-002',
    note: 'PRIVATE-CASE-NOTE-991',
    reason: 'Internal note added from Trust & Safety.',
  });
  assert.equal(noted.error, undefined);
  assert.ok(!JSON.stringify(noted.nextState.operatorOps?.audit).includes('PRIVATE-CASE-NOTE-991'));
  assert.ok(JSON.stringify(projectTrustRecords(noted.nextState, 'operator-support')).includes('PRIVATE-CASE-NOTE-991'));
  assert.ok(!JSON.stringify(projectTrustRecords(noted.nextState, 'operator-commercial')).includes('PRIVATE-CASE-NOTE-991'));
  assert.ok(!JSON.stringify(projectTrustRecords(noted.nextState, 'aline')).includes('PRIVATE-CASE-NOTE-991'));

  const escalated = applyOperatorCommand(noted.nextState, 'operator-support', {
    kind: 'caseEscalate',
    id: 'SUP-002',
    reason: 'Escalated for senior review.',
  });
  assert.equal(escalated.error, undefined);
  const escAudit = JSON.stringify(escalated.nextState.operatorOps?.audit);
  assert.ok(escAudit.includes('Escalated for senior review.'));
  assert.ok(!escAudit.includes('PRIVATE-CASE-NOTE-991'));

  const resolved = applyOperatorCommand(escalated.nextState, 'operator-support', {
    kind: 'caseResolve',
    id: 'SUP-002',
    resolution: 'PRIVATE-RESOLUTION-DETAIL-774',
    reason: 'Resolution recorded from Trust & Safety.',
  });
  assert.equal(resolved.error, undefined);
  assert.ok(!JSON.stringify(resolved.nextState.operatorOps?.audit).includes('PRIVATE-RESOLUTION-DETAIL-774'));
  assert.ok(!JSON.stringify(projectTrustRecords(resolved.nextState, 'operator-commercial')).includes('PRIVATE-RESOLUTION-DETAIL-774'));
});

test('TRUST-CORR-03: Commercial Claims access is strictly read-only metadata with zero decision/enforcement actions', () => {
  const commRecords = projectTrustRecords(seed, 'operator-commercial');
  assert.ok(commRecords.length > 0);
  assert.ok(commRecords.every((r) => r.tabs.length === 1 && r.tabs[0] === 'claims'));
  assert.ok(commRecords.every((r) => r.source === 'organisation_record'));
  const serialized = JSON.stringify(commRecords);
  assert.ok(!serialized.includes('supportCaseId'));
  assert.ok(!serialized.includes('ownerName'));

  assert.equal(
    applyOperatorCommand(seed, 'operator-commercial', {
      kind: 'organisation',
      id: 'org-tanganyika',
      decision: 'approved',
      reason: 'Unauthorised commercial approval',
    }).error,
    'denied'
  );
  assert.equal(
    applyOperatorCommand(seed, 'operator-commercial', {
      kind: 'caseNote',
      id: 'SUP-002',
      note: 'Attempt',
      reason: 'Unauthorised note',
    }).error,
    'denied'
  );
  assert.equal(
    applyOperatorCommand(seed, 'operator-commercial', {
      kind: 'caseEscalate',
      id: 'SUP-002',
      reason: 'Unauthorised escalation',
    }).error,
    'denied'
  );
  assert.equal(
    applyOperatorCommand(seed, 'operator-commercial', {
      kind: 'representativeStatus',
      id: 'org-horizon',
      personId: 'mariam',
      status: 'active',
      reason: 'Unauthorised authority change',
    }).error,
    'denied'
  );
});

test('TRUST-CORR-04: Synthetic org-tanganyika fixture keeps existing orgs and partner relationships intact', () => {
  const tanganyika = seed.organisations.find((o) => o.id === 'org-tanganyika');
  assert.ok(tanganyika, 'org-tanganyika fixture present');
  assert.equal(tanganyika.claimStatus, 'under_review');
  assert.ok(seed.organisations.some((o) => o.id === 'org-kigali-advisory'));
  assert.ok(seed.organisations.some((o) => o.id === 'org-horizon'));
  assert.ok(seed.organisations.some((o) => o.id === 'org-glpa'));
  assert.deepEqual(
    seed.organisations.filter((o) => hasPartnerRelationship(o)).map((o) => o.id).sort(),
    ['org-northfield', 'org-riftvalley']
  );
  assert.equal(seed.organisations.length, 11);
});

test('TRUST-UX-01: six-tab Summary structure defaults to Summary and enforces permission-aware routes', () => {
  assert.deepEqual(getPermittedTrustViewTabs(seed, 'operator'), ['summary', ...TABS]);
  assert.deepEqual(getPermittedTrustViewTabs(seed, 'operator-support'), ['summary', ...TABS]);
  assert.deepEqual(getPermittedTrustViewTabs(seed, 'operator-commercial'), ['summary', 'claims']);
  assert.deepEqual(getPermittedTrustViewTabs(seed, 'aline'), []);

  const defaultRoute = resolveOperatorRoute(seed, 'operator', { area: 'trust' });
  assert.equal(defaultRoute.allowed, true);
  assert.equal(defaultRoute.route.trustTab, 'summary');

  const commDefault = resolveOperatorRoute(seed, 'operator-commercial', { area: 'trust' });
  assert.equal(commDefault.allowed, true);
  assert.equal(commDefault.route.trustTab, 'summary');

  const refOnSummary = resolveOperatorRoute(seed, 'operator', {
    area: 'trust',
    trustTab: 'summary' as TrustViewTabId,
    trustRef: 'DSP-004',
  });
  assert.equal(refOnSummary.allowed, false);
  assert.equal(refOnSummary.deniedReason, 'unknown_record');
});
