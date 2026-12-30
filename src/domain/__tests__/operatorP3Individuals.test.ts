import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialDemoState } from '../fixtures';
import { applyOperatorCommand } from '../operator';
import { getExtendedOperations, isOperatorPersona } from '../operatorExtended';
import { DIRECTORY_SEGMENTS, resolveOperatorRoute } from '../operatorNavigation';
import { projectOperatorShell } from '../operatorProjections';
import {
  MAX_INDIVIDUAL_SEARCH_LIMIT,
  projectIndividualAccountSummary,
  projectIndividualNeedsAttention,
  projectIndividualPopulationSummary,
  searchIndividualAccounts,
} from '../operatorIndividuals';
import type { DemoState, Person } from '../types';

const FORBIDDEN_DTO_KEYS = [
  'privateEmail',
  'privatePhone',
  'bioEn',
  'bioFr',
  'headlineEn',
  'headlineFr',
  'skills',
  'interests',
  'photoData',
  'roleSummaryEn',
  'roleSummaryFr',
  'claimedLanguages',
  'workRecords',
  'credentials',
  'applications',
];

function buildLargeSyntheticState(count: number): DemoState {
  const base = createInitialDemoState();
  const extraPeople: Record<string, Person> = {};
  const countries: Person['country'][] = ['Burundi', 'Rwanda', 'Uganda', 'Kenya'];
  for (let i = 1; i <= count; i++) {
    const id = `synth-${String(i).padStart(5, '0')}` as Person['id'];
    const isDuplicateCohort = i <= 60;
    extraPeople[id] = {
      id,
      fullName: isDuplicateCohort ? 'Jean Ndayishimiye' : `Synthetic User ${i}`,
      headlineEn: `Private Headline ${i}`,
      headlineFr: `Titre privé ${i}`,
      country: countries[i % countries.length],
      city: 'Synthetic City',
      sectorEn: 'Private Sector',
      sectorFr: 'Secteur privé',
      bioEn: `CONFIDENTIAL_BIO_${i}`,
      bioFr: `BIO_CONFIDENTIELLE_${i}`,
      availability: 'not_currently_seeking',
      skills: [`SECRET_SKILL_${i}`],
      interests: [`SECRET_INTEREST_${i}`],
      personalisationEnabled: false,
      privateEmail: `synth.user.${i}@example.test`,
      privatePhone: `+257 79 ${String(100000 + i)}`,
      roleSummaryEn: 'Synthetic test account',
      roleSummaryFr: 'Compte de test synthétique',
    };
  }
  return {
    ...base,
    people: {
      ...base.people,
      ...extraPeople,
    } as DemoState['people'],
  };
}

test('P3-NAV: Individuals segment is active, shell aligns for accounts-only, and prototype keys fail closed', () => {
  const state = createInitialDemoState();
  const seg = DIRECTORY_SEGMENTS.find((s) => s.id === 'individuals');
  assert.ok(seg);
  assert.equal(seg.phase1Active, true);

  assert.equal(resolveOperatorRoute(state, 'operator', { area: 'directory', segment: 'individuals' }).allowed, true);
  assert.equal(resolveOperatorRoute(state, 'operator-commercial', { area: 'directory', segment: 'individuals' }).allowed, true);

  const commercialDetail = resolveOperatorRoute(state, 'operator-commercial', {
    area: 'directory',
    segment: 'individuals',
    individualAccountRef: 'aline',
  });
  assert.equal(commercialDetail.allowed, false);
  assert.equal(commercialDetail.deniedReason, 'segment_denied');

  // Own-property validation (CORR-07): inherited prototype keys must fail closed
  for (const protoKey of ['toString', 'constructor', '__proto__', 'hasOwnProperty']) {
    const res = resolveOperatorRoute(state, 'operator', {
      area: 'directory',
      segment: 'individuals',
      individualAccountRef: protoKey,
    });
    assert.equal(res.allowed, false, `Expected ${protoKey} route to fail closed`);
    assert.equal(res.deniedReason, 'unknown_individual');

    const summary = projectIndividualAccountSummary(state, 'operator', protoKey);
    assert.equal(summary.found, false);
    assert.equal(summary.deniedReason, 'not_found');
  }

  // Operator persona deep link fails closed
  const opPersonaRoute = resolveOperatorRoute(state, 'operator', {
    area: 'directory',
    segment: 'individuals',
    individualAccountRef: 'operator-support',
  });
  assert.equal(opPersonaRoute.allowed, false);
  assert.equal(opPersonaRoute.deniedReason, 'unknown_individual');

  // Shell alignment (CORR-07): delegated accounts.view-only operator has directory.permitted === true
  const ext = getExtendedOperations(state);
  const accountsOnlyState: DemoState = {
    ...state,
    operatorOps: {
      ...(state.operatorOps ?? {
        suspended: ['peter'],
        incidents: [],
        catalogue: [],
        maintenanceNotice: false,
        release: { version: 'test', status: 'staged' },
        audit: [],
      }),
      extended: {
        ...ext,
        staff: ext.staff.map((s) =>
          s.id === 'operator-support' ? { ...s, permissions: ['accounts.view'] } : s
        ),
      },
    },
  };
  const shell = projectOperatorShell(accountsOnlyState, 'operator-support');
  const dirArea = shell.areas.find((a) => a.id === 'directory');
  assert.equal(dirArea?.permitted, true);

  // Non-operator denied
  assert.equal(resolveOperatorRoute(state, 'aline', { area: 'directory', segment: 'individuals' }).allowed, false);
});

test('P3-POP: All four interactive population indicators reconcile with source data and contain zero PII', () => {
  const state = createInitialDemoState();
  const expectedIndividuals = Object.values(state.people).filter((p) => !isOperatorPersona(p.id)).length;
  const expectedWithPassport = new Set(
    state.passports
      .filter((pp) => !isOperatorPersona(pp.ownerId) && pp.ownerId in state.people)
      .map((pp) => pp.ownerId)
  ).size;

  const pop = projectIndividualPopulationSummary(state, 'operator-commercial');
  assert.equal(pop.permitted, true);
  assert.equal(pop.source, 'synthetic_fixture');
  assert.equal(pop.metrics.length, 4);

  for (const metric of pop.metrics) {
    assert.equal(metric.available, true, `Expected ${metric.key} to be available with synthetic data`);
    assert.ok(typeof metric.value === 'number' && metric.value >= 0);
    assert.ok(metric.breakdowns.length >= 1, `Expected breakdown groups on ${metric.key}`);
  }

  const reg = pop.metrics.find((m) => m.key === 'registered_individuals')!;
  assert.equal(reg.value, expectedIndividuals);
  const countrySum = reg.breakdowns.find((g) => g.groupKey === 'country')!.rows.reduce((s, r) => s + r.count, 0);
  const statusSum = reg.breakdowns.find((g) => g.groupKey === 'account_status')!.rows.reduce((s, r) => s + r.count, 0);
  const adoptionSum = reg.breakdowns.find((g) => g.groupKey === 'passport_adoption')!.rows.reduce((s, r) => s + r.count, 0);
  assert.equal(countrySum, expectedIndividuals);
  assert.equal(statusSum, expectedIndividuals);
  assert.equal(adoptionSum, expectedIndividuals);

  const active = pop.metrics.find((m) => m.key === 'active_individuals_30d')!;
  const actRows = active.breakdowns.find((g) => g.groupKey === 'activity_window')!.rows;
  assert.equal(actRows.reduce((s, r) => s + r.count, 0), expectedIndividuals);
  assert.equal(
    actRows.filter((r) => r.key === 'last_7d' || r.key === 'd8_to_30').reduce((s, r) => s + r.count, 0),
    active.value
  );

  const withPassport = pop.metrics.find((m) => m.key === 'individuals_with_work_passport')!;
  assert.equal(withPassport.value, expectedWithPassport);
  const ppRows = withPassport.breakdowns.find((g) => g.groupKey === 'passport_status')!.rows;
  assert.equal(ppRows.reduce((s, r) => s + r.count, 0), expectedWithPassport);

  const newReg = pop.metrics.find((m) => m.key === 'new_registrations_30d')!;
  const regRows = newReg.breakdowns.find((g) => g.groupKey === 'registration_window')!.rows;
  assert.equal(regRows.reduce((s, r) => s + r.count, 0), expectedIndividuals);
  assert.equal(
    regRows.filter((r) => r.key === 'last_7d' || r.key === 'd8_to_30').reduce((s, r) => s + r.count, 0),
    newReg.value
  );
  const cohortSum = newReg.breakdowns.find((g) => g.groupKey === 'new_onboarding')!.rows.reduce((s, r) => s + r.count, 0);
  assert.equal(cohortSum, newReg.value);

  // Zero PII in serialized aggregate output
  const serialized = JSON.stringify(pop);
  assert.ok(!serialized.includes('Aline Ndayizeye'));
  assert.ok(!serialized.includes('aline.ndayizeye@example.com'));

  // Non-operator denied
  assert.equal(projectIndividualPopulationSummary(state, 'aline').permitted, false);
});

test('P3-NEEDS-ATTENTION: Displays unresolved individual cases only, filters cleanly, and denies Commercial', () => {
  const state = createInitialDemoState();

  // Default unresolved list excludes resolved SUP-006 and org/partner-only SUP-003/SUP-004
  const adminNA = projectIndividualNeedsAttention(state, 'operator');
  assert.equal(adminNA.permitted, true);
  assert.ok(adminNA.items.some((i) => i.caseId === 'SUP-001'));
  assert.ok(adminNA.items.some((i) => i.caseId === 'SUP-002'));
  assert.ok(adminNA.items.some((i) => i.caseId === 'SUP-005'));
  assert.ok(adminNA.items.some((i) => i.caseId === 'SUP-007'));
  assert.ok(adminNA.items.some((i) => i.caseId === 'SUP-008'));
  assert.ok(!adminNA.items.some((i) => i.caseId === 'SUP-006'), 'Resolved SUP-006 must be excluded by default');
  assert.ok(!adminNA.items.some((i) => i.caseId === 'SUP-003'));
  assert.ok(!adminNA.items.some((i) => i.caseId === 'SUP-004'));

  // Escalated high-priority SUP-007 is ordered before low-priority SUP-005
  assert.ok(
    adminNA.items.findIndex((i) => i.caseId === 'SUP-007') <
      adminNA.items.findIndex((i) => i.caseId === 'SUP-005')
  );

  // Explicit status=all includes resolved SUP-006
  const withResolved = projectIndividualNeedsAttention(state, 'operator', { status: 'all' });
  assert.ok(withResolved.items.some((i) => i.caseId === 'SUP-006'));

  // Category filter
  const verOnly = projectIndividualNeedsAttention(state, 'operator', { category: 'verification' });
  assert.equal(verOnly.items.length, 1);
  assert.equal(verOnly.items[0].caseId, 'SUP-002');

  // Commercial lacks support.view -> denied, zero items
  const commNA = projectIndividualNeedsAttention(state, 'operator-commercial');
  assert.equal(commNA.permitted, false);
  assert.equal(commNA.items.length, 0);
});

test('P3-SEARCH: Search-first rules block empty, wildcard, and 1-char enumeration', () => {
  const state = createInitialDemoState();
  assert.equal(searchIndividualAccounts(state, 'operator', { query: '' }).status, 'empty_query');
  assert.equal(searchIndividualAccounts(state, 'operator', { query: '   ' }).items.length, 0);

  for (const bad of ['*', '***', '%', '?', '...', '---', 'a', ' A ']) {
    const res = searchIndividualAccounts(state, 'operator', { query: bad });
    assert.equal(res.status, 'invalid_query', `Expected invalid_query for "${bad}"`);
    assert.equal(res.items.length, 0);
  }

  const commRes = searchIndividualAccounts(state, 'operator-commercial', { query: 'aline' });
  assert.equal(commRes.permitted, false);
  assert.equal(commRes.status, 'denied');
  assert.equal(commRes.items.length, 0);
});

test('P3-PRIVACY: Exact-match email/phone lookup works without leaking contact fields or Passport content', () => {
  const state = createInitialDemoState();

  const byEmail = searchIndividualAccounts(state, 'operator', {
    query: 'aline.ndayizeye@example.com',
  });
  assert.equal(byEmail.status, 'ok');
  assert.equal(byEmail.items.length, 1);
  assert.equal(byEmail.items[0].accountRef, 'aline');
  assert.equal(byEmail.items[0].matchedBy, 'email_exact');

  assert.equal(searchIndividualAccounts(state, 'operator', { query: 'aline.ndayizeye@' }).status, 'no_results');

  const byPhone = searchIndividualAccounts(state, 'operator', { query: '+257 79 000 112' });
  assert.equal(byPhone.status, 'ok');
  assert.equal(byPhone.items.length, 1);
  assert.equal(byPhone.items[0].accountRef, 'aline');
  assert.equal(byPhone.items[0].matchedBy, 'phone_exact');

  const serializedSearch = JSON.stringify(byEmail);
  assert.ok(!serializedSearch.includes('aline.ndayizeye@example.com'));
  assert.ok(!serializedSearch.includes('+257 79 000 112'));
  assert.ok(!serializedSearch.includes('Project Communications Specialist'));
  for (const key of FORBIDDEN_DTO_KEYS) {
    assert.ok(!(key in byEmail.items[0]), `Forbidden key "${key}" leaked in search DTO`);
  }

  const summary = projectIndividualAccountSummary(state, 'operator', 'aline');
  assert.equal(summary.permitted, true);
  assert.equal(summary.found, true);
  assert.equal(summary.accountRef, 'aline');
  assert.equal(summary.passportCreated, true);
  assert.equal(summary.passportVisibility, 'public');
  assert.equal(summary.datesSource, 'synthetic_fixture_projection');
  assert.ok(summary.registeredAt && summary.lastActiveAt);
  assert.equal(summary.openSupportCaseCount, 1);
  assert.equal(summary.supportCases[0].id, 'SUP-002');
  for (const key of FORBIDDEN_DTO_KEYS) {
    assert.ok(!(key in summary), `Forbidden key "${key}" leaked in summary DTO`);
  }
  const serializedSummary = JSON.stringify(summary);
  assert.ok(!serializedSummary.includes('aline.ndayizeye@example.com'));
  assert.ok(!serializedSummary.includes('Stakeholder Communications'));

  const supportSummary = projectIndividualAccountSummary(state, 'operator-support', 'aline');
  assert.equal(supportSummary.permissions.canSuspend, false);
  assert.equal(supportSummary.permissions.canViewSupport, true);

  const commSummary = projectIndividualAccountSummary(state, 'operator-commercial', 'aline');
  assert.equal(commSummary.permitted, false);
  assert.equal(commSummary.deniedReason, 'denied');

  const opSummary = projectIndividualAccountSummary(state, 'operator', 'operator-support');
  assert.equal(opSummary.found, false);
  assert.equal(opSummary.deniedReason, 'operator_account');
});

test('P3-ADMIN: Reuses existing authorised account suspend/restore command and audit history', () => {
  const state = createInitialDemoState();

  assert.equal(
    applyOperatorCommand(state, 'operator-support', {
      kind: 'account',
      personId: 'aline',
      suspended: true,
      reason: 'Attempt by support role',
    }).error,
    'denied'
  );

  const suspendedRes = applyOperatorCommand(state, 'operator', {
    kind: 'account',
    personId: 'aline',
    suspended: true,
    reason: 'Temporary trust review',
  });
  assert.equal(suspendedRes.error, undefined);

  const afterSuspend = projectIndividualAccountSummary(suspendedRes.nextState, 'operator', 'aline');
  assert.equal(afterSuspend.accountStatus, 'suspended');
  assert.equal(afterSuspend.adminHistory.length, 1);
  assert.equal(afterSuspend.adminHistory[0].action, 'account:suspended');

  const restoredRes = applyOperatorCommand(suspendedRes.nextState, 'operator', {
    kind: 'account',
    personId: 'aline',
    suspended: false,
    reason: 'Review cleared',
  });
  assert.equal(restoredRes.error, undefined);
  const afterRestore = projectIndividualAccountSummary(restoredRes.nextState, 'operator', 'aline');
  assert.equal(afterRestore.accountStatus, 'active');
  assert.equal(afterRestore.adminHistory.length, 2);
});

test('P3-SCALE: Bounded search, cursor pagination, duplicate names, and exact lookup over 5,000 synthetic accounts', () => {
  const largeState = buildLargeSyntheticState(5000);

  const overLimit = searchIndividualAccounts(largeState, 'operator', {
    query: 'Synthetic User',
    limit: 500,
  });
  assert.equal(overLimit.limit, MAX_INDIVIDUAL_SEARCH_LIMIT);
  assert.equal(overLimit.items.length, MAX_INDIVIDUAL_SEARCH_LIMIT);
  assert.equal(overLimit.hasMore, true);
  assert.ok(overLimit.nextCursor);

  const seenIds = new Set<string>();
  let cursor: string | null = null;
  let pages = 0;
  do {
    const page = searchIndividualAccounts(largeState, 'operator', {
      query: 'Jean Ndayishimiye',
      limit: 20,
      cursor,
    });
    assert.equal(page.status, 'ok');
    assert.equal(page.duplicateNameInPage, true);
    assert.equal(page.ambiguousMatch, true);
    assert.ok(page.items.length <= 20);
    for (const row of page.items) {
      assert.equal(seenIds.has(row.accountRef), false, `Duplicate ID across cursor pages: ${row.accountRef}`);
      seenIds.add(row.accountRef);
    }
    cursor = page.nextCursor;
    pages += 1;
    assert.ok(pages <= 10);
  } while (cursor);

  assert.equal(seenIds.size, 60);
  assert.equal(pages, 3);

  const exactRef = searchIndividualAccounts(largeState, 'operator', { query: 'synth-04200' });
  assert.equal(exactRef.items.length, 1);
  assert.equal(exactRef.items[0].accountRef, 'synth-04200');
  assert.equal(exactRef.ambiguousMatch, false);

  const exactEmail = searchIndividualAccounts(largeState, 'operator', { query: 'synth.user.4200@example.test' });
  assert.equal(exactEmail.items.length, 1);
  assert.equal(exactEmail.items[0].accountRef, 'synth-04200');
  const raw = JSON.stringify(exactEmail);
  assert.ok(!raw.includes('synth.user.4200@example.test'));
  assert.ok(!raw.includes('CONFIDENTIAL_BIO_'));
  assert.ok(!raw.includes('SECRET_SKILL_'));

  assert.equal(searchIndividualAccounts(largeState, 'operator', { query: 'zzz-does-not-exist-999' }).status, 'no_results');
});

test('INT-01: resolveOperatorRoute forwards authorised valid legacyCaseId and drops invalid/unauthorised refs', () => {
  const state = createInitialDemoState();

  const valid = resolveOperatorRoute(state, 'operator', {
    area: 'existing',
    legacyTab: 'support',
    legacyCaseId: 'SUP-002',
  });
  assert.equal(valid.allowed, true);
  assert.equal(valid.route.legacyTab, 'support');
  assert.equal(valid.route.legacyCaseId, 'SUP-002');

  const trimmed = resolveOperatorRoute(state, 'operator-support', {
    area: 'existing',
    legacyTab: 'support',
    legacyCaseId: '  SUP-007  ',
  });
  assert.equal(trimmed.allowed, true);
  assert.equal(trimmed.route.legacyCaseId, 'SUP-007');

  const invalidId = resolveOperatorRoute(state, 'operator', {
    area: 'existing',
    legacyTab: 'support',
    legacyCaseId: 'SUP-DOES-NOT-EXIST',
  });
  assert.equal(invalidId.allowed, true);
  assert.equal(invalidId.route.legacyTab, 'support');
  assert.equal(invalidId.route.legacyCaseId, undefined);

  const blankId = resolveOperatorRoute(state, 'operator', {
    area: 'existing',
    legacyTab: 'support',
    legacyCaseId: '   ',
  });
  assert.equal(blankId.allowed, true);
  assert.equal(blankId.route.legacyCaseId, undefined);

  const wrongTab = resolveOperatorRoute(state, 'operator', {
    area: 'existing',
    legacyTab: 'overview',
    legacyCaseId: 'SUP-002',
  });
  assert.equal(wrongTab.allowed, true);
  assert.equal(wrongTab.route.legacyTab, 'overview');
  assert.equal(wrongTab.route.legacyCaseId, undefined);

  const denied = resolveOperatorRoute(state, 'operator-commercial', {
    area: 'existing',
    legacyTab: 'support',
    legacyCaseId: 'SUP-002',
  });
  assert.equal(denied.allowed, false);
  assert.equal(denied.deniedReason, 'legacy_tab_denied');
  assert.equal(denied.route.legacyCaseId, undefined);

  const noPerms = resolveOperatorRoute(state, 'aline', {
    area: 'existing',
    legacyTab: 'support',
    legacyCaseId: 'SUP-002',
  });
  assert.equal(noPerms.allowed, false);
  assert.equal(noPerms.deniedReason, 'no_permissions');
  assert.equal(noPerms.route.legacyCaseId, undefined);
});
