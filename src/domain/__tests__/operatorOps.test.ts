// COU-OP-OPS-001: Domain tests for Operations workspace, navigation consolidation, permissions, and reconciliation.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialDemoState } from '../index';
import { applyOperatorCommand, getOperatorOperations } from '../operator';
import { getExtendedOperations } from '../operatorExtended';
import { ALTERNATIVE_B_AREAS, resolveOperatorRoute } from '../operatorNavigation';
import {
  getPermittedOpsTabs,
  getPermittedOpsViewTabs,
  projectOpsDeliveryExceptions,
  projectOpsIncidents,
  projectOpsNeedsAttention,
  projectOpsNotices,
  projectOpsOnboardingBlockers,
  projectOpsServiceHealth,
  projectOpsSummaryCards,
  projectOpsSupportCases,
} from '../operatorOps';

test('OPS-NAV: Primary navigation has 6 approved areas without standalone Services', () => {
  const primary = ALTERNATIVE_B_AREAS.filter((a) => !a.transitional);
  assert.deepEqual(
    primary.map((a) => a.id),
    ['overview', 'directory', 'trust', 'operations', 'commercial', 'admin']
  );
  assert.equal(primary.find((a) => a.id === 'operations')?.phase1Active, true);
  assert.equal(primary.some((a) => a.id === 'services'), false);
});

test('OPS-COMPAT: Legacy services route redirects safely to Operations with permission checks', () => {
  const state = createInitialDemoState();
  const adminRoute = resolveOperatorRoute(state, 'operator', { area: 'services' });
  assert.equal(adminRoute.allowed, true);
  assert.equal(adminRoute.route.area, 'operations');
  assert.equal(adminRoute.route.opsTab, 'summary');

  const commercialRoute = resolveOperatorRoute(state, 'operator-commercial', { area: 'services' });
  assert.equal(commercialRoute.allowed, true);
  assert.equal(commercialRoute.route.area, 'operations');
  assert.equal(commercialRoute.route.opsTab, 'summary');

  const commercialHealth = resolveOperatorRoute(state, 'operator-commercial', { area: 'operations', opsTab: 'health' });
  assert.equal(commercialHealth.allowed, false);
  assert.equal(commercialHealth.deniedReason, 'restricted_tab');
});

test('OPS-PERM: Tabs, cards, counts and projections strictly obey existing permissions', () => {
  const state = createInitialDemoState();

  assert.deepEqual(getPermittedOpsTabs(state, 'operator'), [
    'health',
    'delivery',
    'support',
    'onboarding',
    'incidents',
    'notices',
  ]);
  assert.deepEqual(getPermittedOpsViewTabs(state, 'operator'), [
    'summary',
    'health',
    'delivery',
    'support',
    'onboarding',
    'incidents',
    'notices',
  ]);

  // Support operator: no health, incidents, or notices.
  assert.deepEqual(getPermittedOpsTabs(state, 'operator-support'), [
    'delivery',
    'support',
    'onboarding',
  ]);
  assert.equal(projectOpsServiceHealth(state, 'operator-support').length, 0);
  assert.equal(projectOpsIncidents(state, 'operator-support').length, 0);
  assert.equal(projectOpsNotices(state, 'operator-support').length, 0);

  // Commercial operator: onboarding only (read-only), zero support/health/delivery/incident/notice data.
  assert.deepEqual(getPermittedOpsTabs(state, 'operator-commercial'), ['onboarding']);
  assert.equal(projectOpsSupportCases(state, 'operator-commercial').length, 0);
  assert.equal(projectOpsDeliveryExceptions(state, 'operator-commercial').length, 0);
  assert.equal(projectOpsServiceHealth(state, 'operator-commercial').length, 0);
  assert.equal(projectOpsIncidents(state, 'operator-commercial').length, 0);
  assert.equal(projectOpsNotices(state, 'operator-commercial').length, 0);
  const commCards = projectOpsSummaryCards(state, 'operator-commercial');
  assert.deepEqual(commCards.map((c) => c.id), ['onboarding']);
  const commOnb = projectOpsOnboardingBlockers(state, 'operator-commercial');
  assert.ok(commOnb.every((o) => o.source === 'prototype'));
  assert.ok(commOnb.every((o) => o.personId === undefined && o.relatedCaseId === undefined));
});

test('OPS-CANON: Support cases and incidents stay canonical and reconcile with Summary cards', () => {
  const state = createInitialDemoState();
  const cases = projectOpsSupportCases(state, 'operator');
  assert.deepEqual(cases.map((c) => c.id), getExtendedOperations(state).cases.map((c) => c.id));

  const incidents = projectOpsIncidents(state, 'operator');
  assert.deepEqual(incidents.map((i) => i.id), getOperatorOperations(state).incidents.map((i) => i.id));

  const cards = projectOpsSummaryCards(state, 'operator');
  const openCases = cases.filter((c) => c.status !== 'resolved').length;
  const activeInc = incidents.filter((i) => i.status !== 'resolved').length;
  assert.equal(cards.find((c) => c.id === 'support')?.value, openCases);
  assert.equal(cards.find((c) => c.id === 'incidents')?.value, activeInc);

  // Needs Attention has no duplicate refs and is bounded to 8.
  const attention = projectOpsNeedsAttention(state, 'operator');
  assert.ok(attention.items.length <= 8);
  const refs = attention.items.map((i) => i.ref);
  assert.equal(new Set(refs).size, refs.length);
});

test('OPS-CMD: Prototype commands enforce permissions and reconcile indicators/state', () => {
  const state = createInitialDemoState();

  // Support cannot manage incidents or notices.
  assert.equal(
    applyOperatorCommand(state, 'operator-support', {
      kind: 'incident',
      id: 'INC-001',
      status: 'resolved',
      reason: 'Not allowed for support',
    }).error,
    'denied'
  );
  assert.equal(
    applyOperatorCommand(state, 'operator-support', {
      kind: 'opsNoticeUpdate',
      ref: 'NTC-001',
      status: 'withdrawn',
      reason: 'Not allowed for support',
    }).error,
    'denied'
  );

  // Commercial cannot assist onboarding or update delivery exceptions.
  assert.equal(
    applyOperatorCommand(state, 'operator-commercial', {
      kind: 'opsOnboardingOutcome',
      ref: 'ONB-008',
      status: 'in_progress',
      reason: 'Commercial is read-only',
    }).error,
    'denied'
  );
  assert.equal(
    applyOperatorCommand(state, 'operator-commercial', {
      kind: 'opsDeliveryOutcome',
      ref: 'DLV-012',
      status: 'resolved',
      reason: 'Commercial cannot manage support',
    }).error,
    'denied'
  );

  // Admin can resolve an incident -> Summary incident count drops by 1 and audit records it.
  const beforeInc = projectOpsSummaryCards(state, 'operator').find((c) => c.id === 'incidents')!.value as number;
  const resolvedInc = applyOperatorCommand(state, 'operator', {
    kind: 'incident',
    id: 'INC-001',
    status: 'resolved',
    reason: 'Simulated incident resolved',
  });
  assert.equal(resolvedInc.error, undefined);
  const afterInc = projectOpsSummaryCards(resolvedInc.nextState, 'operator').find((c) => c.id === 'incidents')!.value as number;
  assert.equal(afterInc, beforeInc - 1);

  // Admin can withdraw a published notice -> active notice count drops by 1.
  const beforeNtc = projectOpsSummaryCards(state, 'operator').find((c) => c.id === 'notices')!.value as number;
  const withdrawn = applyOperatorCommand(state, 'operator', {
    kind: 'opsNoticeUpdate',
    ref: 'NTC-001',
    status: 'withdrawn',
    reason: 'Issue resolved in prototype',
  });
  assert.equal(withdrawn.error, undefined);
  const afterNtc = projectOpsSummaryCards(withdrawn.nextState, 'operator').find((c) => c.id === 'notices')!.value as number;
  assert.equal(afterNtc, beforeNtc - 1);
  assert.equal(getOperatorOperations(withdrawn.nextState).maintenanceNotice, false);

  // R2 finding #1: withdrawing one of multiple published notices keeps maintenanceNotice true.
  const pub2 = applyOperatorCommand(state, 'operator', {
    kind: 'opsNoticeUpdate',
    ref: 'NTC-002',
    status: 'published',
    reason: 'Simulate second active notice',
  });
  assert.equal(pub2.error, undefined);
  const withdrawOnly2 = applyOperatorCommand(pub2.nextState, 'operator', {
    kind: 'opsNoticeUpdate',
    ref: 'NTC-002',
    status: 'withdrawn',
    reason: 'Withdraw only NTC-002 while NTC-001 stays published',
  });
  assert.equal(withdrawOnly2.error, undefined);
  assert.equal(getOperatorOperations(withdrawOnly2.nextState).maintenanceNotice, true);

  // R2 finding #3: health.view-only operator cannot read notices or delivery projections directly.
  const ops = getOperatorOperations(state);
  const ext = getExtendedOperations(state);
  const healthOnly = {
    ...state,
    operatorOps: {
      ...ops,
      extended: {
        ...ext,
        staff: ext.staff.map((s) =>
          s.id === 'operator-support' ? { ...s, permissions: ['health.view' as const] } : s
        ),
      },
    },
  };
  assert.equal(projectOpsNotices(healthOnly, 'operator-support').length, 0);
  assert.equal(projectOpsDeliveryExceptions(healthOnly, 'operator-support').length, 0);
});
