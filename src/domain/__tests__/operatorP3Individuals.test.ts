import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialDemoState } from '../fixtures';
import { applyOperatorCommand } from '../operator';
import { isOperatorPersona } from '../operatorExtended';
import { DIRECTORY_SEGMENTS, resolveOperatorRoute } from '../operatorNavigation';
import {
  MAX_INDIVIDUAL_SEARCH_LIMIT,
  projectIndividualAccountSummary,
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

test('P3-NAV: Individuals segment is active and Commercial can view aggregate segment only', () => {
  const state = createInitialDemoState();
  const seg = DIRECTORY_SEGMENTS.find((s) => s.id === 'individuals');
  assert.ok(seg);
  assert.equal(seg.phase1Active, true);

  const adminRoute = resolveOperatorRoute(state, 'operator', { area: 'directory', segment: 'individuals' });
  assert.equal(adminRoute.allowed, true);

  // Commercial holds analytics.view -> may enter Individuals for aggregate indicators
  const commercialLanding = resolveOperatorRoute(state, 'operator-commercial', {
    area: 'directory',
    segment: 'individuals',
  });
  assert.equal(commercialLanding.allowed, true);

  // Commercial lacks accounts.view -> direct account summary deep link fails closed
  const commercialDetail = resolveOperatorRoute(state, 'operator-commercial', {
    area: 'directory',
    segment: 'individuals',
    individualAccountRef: 'aline',
  });
  assert.equal(commercialDetail.allowed, false);
  assert.equal(commercialDetail.deniedReason, 'segment_denied');

  // Operator persona deep link fails closed
  const opPersonaRoute = resolveOperatorRoute(state, 'operator', {
    area: 'directory',
    segment: 'individuals',
    individualAccountRef: 'operator-support',
  });
  assert.equal(opPersonaRoute.allowed, false);
  assert.equal(opPersonaRoute.deniedReason, 'unknown_individual');

  // Visitor / non-operator denied
  const visitorRoute = resolveOperatorRoute(state, 'aline', {
    area: 'directory',
    segment: 'individuals',
  });
  assert.equal(visitorRoute.allowed, false);
});

test('P3-POP: Population indicators are accurate, honest about unavailable fields, and contain zero PII', () => {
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

  const reg = pop.metrics.find((m) => m.key === 'registered_individuals');
  const active = pop.metrics.find((m) => m.key === 'active_individuals_30d');
  const withPassport = pop.metrics.find((m) => m.key === 'individuals_with_work_passport');
  const newReg = pop.metrics.find((m) => m.key === 'new_registrations_30d');

  assert.equal(reg?.available, true);
  assert.equal(reg?.value, expectedIndividuals);
  assert.equal(withPassport?.available, true);
  assert.equal(withPassport?.value, expectedWithPassport);
  assert.equal(active?.available, false);
  assert.equal(active?.value, null);
  assert.equal(newReg?.available, false);
  assert.equal(newReg?.value, null);

  // Zero individual names or private emails in serialized aggregate output
  const serialized = JSON.stringify(pop);
  assert.ok(!serialized.includes('Aline Ndayizeye'));
  assert.ok(!serialized.includes('aline.ndayizeye@example.com'));

  // Non-operator denied population summary
  const denied = projectIndividualPopulationSummary(state, 'aline');
  assert.equal(denied.permitted, false);
  assert.equal(denied.metrics.length, 0);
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

  // Commercial cannot search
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

  // Partial email must NOT match
  const partialEmail = searchIndividualAccounts(state, 'operator', { query: 'aline.ndayizeye@' });
  assert.equal(partialEmail.status, 'no_results');

  const byPhone = searchIndividualAccounts(state, 'operator', {
    query: '+257 79 000 112',
  });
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
  assert.equal(summary.openSupportCaseCount, 1);
  assert.equal(summary.supportCases[0].id, 'SUP-002');
  for (const key of FORBIDDEN_DTO_KEYS) {
    assert.ok(!(key in summary), `Forbidden key "${key}" leaked in summary DTO`);
  }
  const serializedSummary = JSON.stringify(summary);
  assert.ok(!serializedSummary.includes('aline.ndayizeye@example.com'));
  assert.ok(!serializedSummary.includes('Stakeholder Communications'));

  // Support can read summary & cases, but cannot suspend
  const supportSummary = projectIndividualAccountSummary(state, 'operator-support', 'aline');
  assert.equal(supportSummary.permitted, true);
  assert.equal(supportSummary.permissions.canSuspend, false);
  assert.equal(supportSummary.permissions.canViewSupport, true);

  // Commercial cannot read summary
  const commSummary = projectIndividualAccountSummary(state, 'operator-commercial', 'aline');
  assert.equal(commSummary.permitted, false);
  assert.equal(commSummary.found, false);
  assert.equal(commSummary.deniedReason, 'denied');

  // Operator accounts cannot be opened via Individuals
  const opSummary = projectIndividualAccountSummary(state, 'operator', 'operator-support');
  assert.equal(opSummary.found, false);
  assert.equal(opSummary.deniedReason, 'operator_account');
});

test('P3-ADMIN: Reuses existing authorised account suspend/restore command and audit history', () => {
  const state = createInitialDemoState();

  const supportAttempt = applyOperatorCommand(state, 'operator-support', {
    kind: 'account',
    personId: 'aline',
    suspended: true,
    reason: 'Attempt by support role',
  });
  assert.equal(supportAttempt.error, 'denied');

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
  assert.equal(afterSuspend.adminHistory[0].reason, 'Temporary trust review');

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

  // Requested huge limit is strictly clamped to MAX_INDIVIDUAL_SEARCH_LIMIT (25)
  const overLimit = searchIndividualAccounts(largeState, 'operator', {
    query: 'Synthetic User',
    limit: 500,
  });
  assert.equal(overLimit.limit, MAX_INDIVIDUAL_SEARCH_LIMIT);
  assert.equal(overLimit.items.length, MAX_INDIVIDUAL_SEARCH_LIMIT);
  assert.equal(overLimit.hasMore, true);
  assert.ok(overLimit.nextCursor);

  // Walk ALL 60 duplicate-name records ("Jean Ndayishimiye") via cursor pagination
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
    assert.ok(pages <= 10, 'Cursor pagination should terminate cleanly');
  } while (cursor);

  assert.equal(seenIds.size, 60);
  assert.equal(pages, 3);

  // Exact ref lookup returns 1 record even at 5,000+ scale
  const exactRef = searchIndividualAccounts(largeState, 'operator', {
    query: 'synth-04200',
  });
  assert.equal(exactRef.status, 'ok');
  assert.equal(exactRef.items.length, 1);
  assert.equal(exactRef.items[0].accountRef, 'synth-04200');
  assert.equal(exactRef.ambiguousMatch, false);

  // Exact email lookup returns 1 record and omits confidential bio/skills/email
  const exactEmail = searchIndividualAccounts(largeState, 'operator', {
    query: 'synth.user.4200@example.test',
  });
  assert.equal(exactEmail.status, 'ok');
  assert.equal(exactEmail.items.length, 1);
  assert.equal(exactEmail.items[0].accountRef, 'synth-04200');
  const raw = JSON.stringify(exactEmail);
  assert.ok(!raw.includes('synth.user.4200@example.test'));
  assert.ok(!raw.includes('CONFIDENTIAL_BIO_'));
  assert.ok(!raw.includes('SECRET_SKILL_'));

  // No-result behavior
  const missing = searchIndividualAccounts(largeState, 'operator', {
    query: 'zzz-does-not-exist-999',
  });
  assert.equal(missing.status, 'no_results');
  assert.equal(missing.items.length, 0);
});
