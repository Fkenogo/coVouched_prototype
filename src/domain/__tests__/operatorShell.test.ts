import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialDemoState } from '../fixtures';
import {
  ADMIN_SUBSECTIONS,
  ADVANCED_SERVICE_PLACEHOLDERS,
  ANALYTICS_SUBSECTIONS,
  COMMERCIAL_SUBSECTIONS,
  OPERATIONS_SUBSECTIONS,
  OPERATOR_SECTIONS,
  SYNTHETIC_QUALIFICATION_INTEGRITY,
  SYNTHETIC_SERVICE_HEALTH,
  SYNTHETIC_SERVICE_NOTICES,
  buildDirectoryRows,
  buildIndividual360,
  buildOrganisation360,
  classifyAuditCategory,
  deriveInstitutionalCapabilities,
} from '../operatorShell';

test('OPR-A: exposes the exact eight principal Operator sections', () => {
  assert.deepEqual(
    OPERATOR_SECTIONS.map((s) => s.id),
    ['overview', 'users', 'trust', 'operations', 'commercial', 'analytics', 'audit', 'administration']
  );
  for (const section of OPERATOR_SECTIONS) {
    assert.ok(section.en.length > 0);
    assert.ok(section.fr.length > 0);
    assert.ok(section.anyPermission.length > 0);
  }
});

test('OPR-C: directory keeps one institutional identity per organisation across capabilities', () => {
  const state = createInitialDemoState();
  const rows = buildDirectoryRows(state);
  const orgRows = rows.filter((r) => r.kind === 'organisation');
  assert.equal(orgRows.length, state.organisations.length);
  const uniqueIds = new Set(orgRows.map((r) => r.id));
  assert.equal(uniqueIds.size, state.organisations.length);

  for (const org of state.organisations) {
    const caps = deriveInstitutionalCapabilities(org, state);
    assert.ok(caps.length >= 1, `Expected at least one capability for ${org.id}`);
  }

  // R2 MAJOR-4 regression: org-glpa is procurement, never misclassified as academic
  const glpa = state.organisations.find((o) => o.id === 'org-glpa');
  if (glpa) {
    const glpaCaps = deriveInstitutionalCapabilities(glpa, state);
    assert.ok(glpaCaps.includes('procurement'));
    assert.ok(!glpaCaps.includes('academic'));
  }
  const cedar = state.organisations.find((o) => o.id === 'org-cedar');
  if (cedar) {
    const cedarCaps = deriveInstitutionalCapabilities(cedar, state);
    assert.ok(!cedarCaps.includes('bidder') || cedar.isBidderFirm);
  }
});

test('OPR-C: Individual 360 excludes operators and hides private headline', () => {
  const state = createInitialDemoState();
  assert.equal(buildIndividual360(state, 'operator'), null);

  const aline = buildIndividual360(state, 'aline');
  assert.ok(aline);
  assert.equal(aline.id, 'aline');

  // Force a passport to private and confirm headline is redacted
  const privatePassport = state.passports.find((p) => p.ownerId === 'aline');
  if (privatePassport) {
    const cloned = {
      ...state,
      passports: state.passports.map((p) =>
        p.id === privatePassport.id ? { ...p, visibility: 'private' as const } : p
      ),
    };
    const summary = buildIndividual360(cloned, 'aline');
    assert.ok(summary);
    assert.equal(summary.headline, 'Hidden (private passport)');
  }
});

test('OPR-C: Organisation 360 returns read-only structural metadata', () => {
  const state = createInitialDemoState();
  const firstOrg = state.organisations[0];
  assert.ok(firstOrg);
  const summary = buildOrganisation360(state, firstOrg.id);
  assert.ok(summary);
  assert.equal(summary.id, firstOrg.id);
  assert.equal(summary.claimStatus, firstOrg.claimStatus);
  assert.ok(summary.capabilities.length >= 1);
  assert.equal(buildOrganisation360(state, 'nonexistent-org'), null);
});

test('OPR-D: Trust qualification integrity register tracks K12 carry-forward', () => {
  const k12 = SYNTHETIC_QUALIFICATION_INTEGRITY.find((item) => item.ref === 'K12');
  assert.ok(k12, 'Expected K12 item in Qualification Integrity register');
});

test('OPR-E: Operations exposes the six Klockit-aligned secondary sections', () => {
  assert.deepEqual(OPERATIONS_SUBSECTIONS, [
    'summary',
    'service_health',
    'incidents',
    'support',
    'onboarding',
    'service_notices',
  ]);
  assert.ok(SYNTHETIC_SERVICE_HEALTH.length >= 4);
  assert.ok(SYNTHETIC_SERVICE_NOTICES.length >= 1);
});

test('OPR-F: Commercial, Analytics and Administration secondary sections match spec', () => {
  assert.deepEqual(COMMERCIAL_SUBSECTIONS, [
    'overview',
    'products',
    'usage',
    'subscriptions',
    'payments',
    'follow_ups',
  ]);
  assert.ok(ADVANCED_SERVICE_PLACEHOLDERS.some((s) => s.id === 'cv-extraction'));
  assert.ok(ADVANCED_SERVICE_PLACEHOLDERS.some((s) => s.id === 'api-access'));
  assert.deepEqual(ANALYTICS_SUBSECTIONS, [
    'growth',
    'trust',
    'engagement',
    'institutional',
    'commercial',
  ]);
  assert.deepEqual(ADMIN_SUBSECTIONS, ['accounts', 'roles', 'settings', 'access']);
});

test('OPR-G: audit category classifier maps real operator.ts action/scope prefixes cleanly', () => {
  assert.equal(
    classifyAuditCategory({ id: '1', action: 'account:suspended', target: 'peter', scope: 'account', reason: 'r', date: '2026-12-28', time: '10:00', outcome: 'completed' }),
    'account'
  );
  assert.equal(
    classifyAuditCategory({ id: '2', action: 'representative:suspended', target: 'org-1', scope: 'organisation:authority', reason: 'r', date: '2026-12-28', time: '10:00', outcome: 'completed' }),
    'authority'
  );
  assert.equal(
    classifyAuditCategory({ id: '3', action: 'organisation:approved', target: 'org-1', scope: 'organisation:claim', reason: 'r', date: '2026-12-28', time: '10:00', outcome: 'completed' }),
    'authority'
  );
  assert.equal(
    classifyAuditCategory({ id: '4', action: 'commercial:approved', target: 'req-1', scope: 'commercial', reason: 'r', date: '2026-12-28', time: '10:00', outcome: 'completed' }),
    'commercial'
  );
  assert.equal(
    classifyAuditCategory({ id: '5', action: 'evaluation:flagged', target: 'eval-1', scope: 'evaluation', reason: 'r', date: '2026-12-28', time: '10:00', outcome: 'completed' }),
    'trust'
  );
  assert.equal(
    classifyAuditCategory({ id: '6', action: 'partner:access-suspended', target: 'org-partner', scope: 'partner:access', reason: 'r', date: '2026-12-28', time: '10:00', outcome: 'completed' }),
    'operator'
  );
});
