import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialDemoState } from '../fixtures';
import {
  ALTERNATIVE_B_AREAS,
  getAllowedLegacyTabs,
  resolveOperatorRoute,
} from '../operatorNavigation';
import {
  projectOperatorOverview,
  projectOperatorShell,
  projectOrganisation360,
  projectOrganisationDirectory,
} from '../operatorProjections';
import { applyOperatorCommand, getOperatorOperations } from '../operator';
import { getExtendedOperations } from '../operatorExtended';

test('P1-NAV: Alternative B exposes 6 primary target areas (D-O01) plus transitional Existing tools', () => {
  const primary = ALTERNATIVE_B_AREAS.filter((a) => !a.transitional);
  const transitional = ALTERNATIVE_B_AREAS.filter((a) => a.transitional);
  assert.equal(primary.length, 6);
  assert.deepEqual(
    primary.map((a) => a.id),
    ['overview', 'directory', 'trust', 'operations', 'commercial', 'admin']
  );
  assert.equal(transitional.length, 1);
  assert.equal(transitional[0].id, 'existing');
});

test('P1-SHELL: Role-aware projections reflect exact permissions for Admin, Support, Commercial, and zero-permission operator', () => {
  const seed = createInitialDemoState();
  const adminShell = projectOperatorShell(seed, 'operator');
  const supportShell = projectOperatorShell(seed, 'operator-support');
  const commercialShell = projectOperatorShell(seed, 'operator-commercial');

  assert.equal(adminShell.role, 'admin');
  assert.equal(adminShell.permissionCount, 25);
  assert.equal(adminShell.allowedLegacyTabs.length, 13);
  assert.equal(supportShell.role, 'support');
  assert.equal(commercialShell.role, 'commercial');
  assert.ok(supportShell.permissionCount < adminShell.permissionCount);
  assert.ok(commercialShell.permissionCount < adminShell.permissionCount);

  // Disabled / zero-permission operator fails closed.
  const baseOps = getOperatorOperations(seed);
  const baseExt = getExtendedOperations(seed);
  const revoked = {
    ...seed,
    operatorOps: {
      ...baseOps,
      extended: {
        ...baseExt,
        staff: baseExt.staff.map((s) =>
          s.id === 'operator-support' ? { ...s, permissions: [], enabled: false } : s
        ),
      },
    },
  };
  const deniedShell = projectOperatorShell(revoked, 'operator-support');
  assert.equal(deniedShell.isOperatorActive, false);
  assert.equal(deniedShell.hasAnyPermission, false);
  assert.equal(deniedShell.allowedLegacyTabs.length, 0);
  assert.equal(projectOperatorOverview(revoked, 'operator-support').permitted, false);
  assert.equal(projectOrganisationDirectory(revoked, 'operator-support').permitted, false);
  assert.equal(projectOrganisation360(revoked, 'operator-support', 'org-cedar').permitted, false);
});

test('P1-ROUTE: Direct route resolution fails closed on restricted tabs and unknown org IDs (all 6 areas active)', () => {
  const seed = createInitialDemoState();

  // Administration is now active (COU-OP-ADM-001 / D-A01); verify entry and restricted tab handling.
  const adminRoute = resolveOperatorRoute(seed, 'operator', { area: 'admin' });
  assert.equal(adminRoute.allowed, true);
  assert.equal(adminRoute.route.area, 'admin');
  assert.equal(adminRoute.route.adminTab, 'summary');

  const commercialSettings = resolveOperatorRoute(seed, 'operator', { area: 'admin', adminTab: 'settings' });
  assert.equal(commercialSettings.allowed, true);
  const supportSettings = resolveOperatorRoute(seed, 'operator-support', { area: 'admin', adminTab: 'settings' });
  assert.equal(supportSettings.allowed, false);
  assert.equal(supportSettings.deniedReason, 'restricted_tab');

  // Retired 'services' route resolves cleanly to Operations (D-O01 / D-O02 compatibility).
  const retiredServices = resolveOperatorRoute(seed, 'operator', { area: 'services' });
  assert.equal(retiredServices.allowed, true);
  assert.equal(retiredServices.route.area, 'operations');

  const unknownOrg = resolveOperatorRoute(seed, 'operator', {
    area: 'directory',
    segment: 'organisations',
    orgId: 'org-does-not-exist',
  });
  assert.equal(unknownOrg.allowed, false);
  assert.equal(unknownOrg.deniedReason, 'unknown_organisation');

  const supportCommercialTab = resolveOperatorRoute(seed, 'operator-support', {
    area: 'directory',
    segment: 'organisations',
    orgId: 'org-cedar',
    orgTab: 'commercial',
  });
  assert.equal(supportCommercialTab.allowed, false);
  assert.equal(supportCommercialTab.deniedReason, 'restricted_tab');

  const commercialLegacyHealth = resolveOperatorRoute(seed, 'operator-commercial', {
    area: 'existing',
    legacyTab: 'health',
  });
  assert.equal(commercialLegacyHealth.allowed, false);
  assert.equal(commercialLegacyHealth.deniedReason, 'legacy_tab_denied');

  const adminAllLegacy = getAllowedLegacyTabs(seed, 'operator');
  assert.equal(adminAllLegacy.length, 13);
});

test('P1-OVERVIEW: Needs Attention is deduplicated, permission-filtered, and does not double-count partner orgs', () => {
  const seed = createInitialDemoState();
  const adminOv = projectOperatorOverview(seed, 'operator');
  const supportOv = projectOperatorOverview(seed, 'operator-support');
  const commercialOv = projectOperatorOverview(seed, 'operator-commercial');

  assert.equal(adminOv.permitted, true);
  assert.equal(adminOv.platformPosition.totalOrganisations, seed.organisations.length);

  // Deduplication check: all dedupeKeys are unique.
  const keys = adminOv.attentionItems.map((i) => i.dedupeKey);
  assert.equal(new Set(keys).size, keys.length);

  // Support cannot see commercial requests or simulated incidents.
  assert.equal(supportOv.platformPosition.pendingCommercialRequests, null);
  assert.equal(supportOv.platformPosition.openIncidents, null);
  assert.ok(!supportOv.attentionItems.some((i) => i.category === 'commercial_request'));
  assert.ok(!supportOv.attentionItems.some((i) => i.category === 'incident'));

  // Commercial cannot see support cases or simulated incidents.
  assert.equal(commercialOv.platformPosition.openSupportCases, null);
  assert.equal(commercialOv.platformPosition.openIncidents, null);
  assert.ok(!commercialOv.attentionItems.some((i) => i.category === 'support_case'));
  assert.ok(!commercialOv.attentionItems.some((i) => i.category === 'incident'));

  // When Northfield is suspended, attention count includes one partner_access alert on canonical org-northfield.
  const suspended = applyOperatorCommand(seed, 'operator', {
    kind: 'partnerAccess',
    id: 'org-northfield',
    suspended: true,
    reason: 'Unit test suspension',
  }).nextState;
  const ovSusp = projectOperatorOverview(suspended, 'operator');
  assert.equal(ovSusp.platformPosition.totalOrganisations, seed.organisations.length);
  const nfPartnerAlerts = ovSusp.attentionItems.filter(
    (i) => i.category === 'partner_access' && i.recordId === 'org-northfield'
  );
  assert.equal(nfPartnerAlerts.length, 1);
});

test('P1-DIR: Directory classifies Kigali as bidder without partner relationship and Northfield as recruitment with partner relationship', () => {
  const seed = createInitialDemoState();
  const dir = projectOrganisationDirectory(seed, 'operator');
  assert.equal(dir.permitted, true);
  assert.equal(dir.totalUnfiltered, seed.organisations.length);

  const kigali = dir.items.find((o) => o.id === 'org-kigali-advisory')!;
  assert.equal(kigali.classification, 'bidder');
  assert.equal(kigali.partnerRelationshipStatus, 'none');
  assert.equal(kigali.partnerAccessStatus, 'not_applicable');

  const northfield = dir.items.find((o) => o.id === 'org-northfield')!;
  assert.equal(northfield.classification, 'recruitment');
  assert.equal(northfield.partnerRelationshipStatus, 'active');
  assert.equal(northfield.partnerAccessStatus, 'active');

  // Search filter
  const searchKigali = projectOrganisationDirectory(seed, 'operator', { query: 'kigali' });
  assert.ok(searchKigali.items.some((o) => o.id === 'org-kigali-advisory'));
  assert.ok(!searchKigali.items.some((o) => o.id === 'org-northfield'));

  // Partner-only filter excludes Kigali
  const partnerOnly = projectOrganisationDirectory(seed, 'operator', { partnerFilter: 'partner_active' });
  assert.ok(!partnerOnly.items.some((o) => o.id === 'org-kigali-advisory'));
  assert.ok(partnerOnly.items.some((o) => o.id === 'org-northfield'));
});

test('P1-360 & P1-PRIVACY: Organisation 360 works across all 5 classifications and excludes prohibited private fields', () => {
  const seed = createInitialDemoState();
  const sampleIds = [
    ['org-cedar', 'employer'],
    ['org-horizon', 'academic'],
    ['org-glpa', 'procurement'],
    ['org-kigali-advisory', 'bidder'],
    ['org-northfield', 'recruitment'],
  ] as const;

  const forbiddenKeys = [
    'claimEvidenceNote',
    'appealNote',
    'claimDeclineReason',
    'email',
    'phone',
    'password',
    'workRecords',
    'passports',
    'credentials',
    'bidder',
    'rubric',
    'rubrics',
    'scores',
    'rankings',
    'shareGrants',
    'partnerDrafts',
    'partnerBatches',
  ];

  const collectKeys = (value: unknown, path = '', acc: { key: string; path: string; val: unknown }[] = []) => {
    if (!value || typeof value !== 'object') return acc;
    if (Array.isArray(value)) {
      value.forEach((item, idx) => collectKeys(item, `${path}[${idx}]`, acc));
      return acc;
    }
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const nextPath = path ? `${path}.${k}` : k;
      acc.push({ key: k, path: nextPath, val: v });
      collectKeys(v, nextPath, acc);
    }
    return acc;
  };

  const assertNoForbiddenKeys = (dto: unknown, label: string) => {
    for (const entry of collectKeys(dto)) {
      if (entry.path === 'classificationCounts.bidder' && typeof entry.val === 'number') continue;
      assert.equal(
        forbiddenKeys.includes(entry.key),
        false,
        `Forbidden key "${entry.key}" (${entry.path}) leaked in ${label}`
      );
    }
  };

  for (const [orgId, expectedClass] of sampleIds) {
    const p360 = projectOrganisation360(seed, 'operator', orgId);
    assert.equal(p360.permitted, true);
    assert.equal(p360.found, true);
    assert.equal(p360.header?.classification, expectedClass);
    assert.ok(p360.activity && p360.activity.metrics.length > 0);
    assertNoForbiddenKeys(p360, `Organisation 360 projection for ${orgId}`);
  }

  // Also ensure Support cannot see Commercial projection payload.
  const support360 = projectOrganisation360(seed, 'operator-support', 'org-cedar');
  assert.equal(support360.commercial, null);
  assert.equal(support360.tabs.find((t) => t.id === 'commercial')?.permitted, false);

  // R2 follow-up: delegated operator with organisations.view only (no audit.view, no partners.view)
  // must NOT see audit entries or partner suspension status in Organisation 360.
  const baseOps = getOperatorOperations(seed);
  const baseExt = getExtendedOperations(seed);
  const suspendedNorthfield = applyOperatorCommand(seed, 'operator', {
    kind: 'partnerAccess',
    id: 'org-northfield',
    suspended: true,
    reason: 'R2 field-level permission check',
  }).nextState;
  const restrictedOps = getOperatorOperations(suspendedNorthfield);
  const restrictedExt = getExtendedOperations(suspendedNorthfield);
  const orgsOnlyState = {
    ...suspendedNorthfield,
    operatorOps: {
      ...baseOps,
      ...restrictedOps,
      extended: {
        ...baseExt,
        ...restrictedExt,
        staff: restrictedExt.staff.map((s) =>
          s.id === 'operator-support' ? { ...s, enabled: true, permissions: ['organisations.view' as const] } : s
        ),
      },
    },
  };
  const restricted360 = projectOrganisation360(orgsOnlyState, 'operator-support', 'org-northfield');
  assert.equal(restricted360.permitted, true);
  assert.equal(restricted360.header?.partnerAccessStatus, 'restricted');
  assert.equal(restricted360.profile?.partnerAccessStatus, 'restricted');
  assert.ok(restricted360.summary?.statusSummaryEn.includes('Access restricted'));
  assert.ok(restricted360.summary?.statusSummaryFr.includes('Accès restreint'));
  assert.ok(!restricted360.summary?.statusSummaryEn.toLowerCase().includes('suspended'));
  assert.ok(!restricted360.history?.entries.some((e) => e.kind === 'audit'));

  // Privacy check on overview and directory DTOs too.
  assertNoForbiddenKeys(projectOperatorShell(seed, 'operator'), 'OperatorShellProjection');
  assertNoForbiddenKeys(projectOperatorOverview(seed, 'operator'), 'OperatorOverviewProjection');
  assertNoForbiddenKeys(projectOrganisationDirectory(seed, 'operator'), 'OperatorOrganisationDirectoryProjection');
});

test('C01: Approved organisations without active representative authority appear in Needs Attention without false warnings', () => {
  const seed = createInitialDemoState();
  const ov = projectOperatorOverview(seed, 'operator');

  // Seeded org-glpa is approved with 0 representatives -> must emit authority_missing.
  const glpaMissing = ov.attentionItems.filter(
    (i) => i.dedupeKey === 'org:org-glpa:authority_missing'
  );
  assert.equal(glpaMissing.length, 1);
  assert.equal(glpaMissing[0].severity, 'warning');
  assert.equal(glpaMissing[0].category, 'rep_authority');

  // Orgs with valid active authorised representative (org-cedar, org-kigali-advisory, org-northfield) -> NO authority warning.
  for (const okOrgId of ['org-cedar', 'org-kigali-advisory', 'org-northfield']) {
    const warnings = ov.attentionItems.filter(
      (i) => i.category === 'rep_authority' && i.recordId === okOrgId
    );
    assert.equal(warnings.length, 0, `Unexpected authority warning for ${okOrgId}`);
  }

  // org-horizon has active reps + 1 suspended rep/membership -> emits authority_suspended, NOT authority_missing.
  assert.equal(
    ov.attentionItems.filter((i) => i.dedupeKey === 'org:org-horizon:authority_missing').length,
    0
  );
  assert.equal(
    ov.attentionItems.filter((i) => i.dedupeKey === 'org:org-horizon:authority_suspended').length,
    1
  );

  // Revoking final active representative on org-cedar -> emits authority_missing.
  const revokedCedar = {
    ...seed,
    organisations: seed.organisations.map((o) =>
      o.id === 'org-cedar'
        ? { ...o, representatives: o.representatives.map((r) => ({ ...r, authorityStatus: 'revoked' as const })) }
        : o
    ),
  };
  const revokedOv = projectOperatorOverview(revokedCedar, 'operator');
  const cedarRevokedAlert = revokedOv.attentionItems.filter(
    (i) => i.dedupeKey === 'org:org-cedar:authority_missing'
  );
  assert.equal(cedarRevokedAlert.length, 1);
  assert.ok(cedarRevokedAlert[0].summaryEn.includes('revoked'));

  // Suspending final active representative on org-cedar -> emits single deduplicated authority_missing (not duplicate authority_suspended).
  const suspendedCedar = {
    ...seed,
    organisations: seed.organisations.map((o) =>
      o.id === 'org-cedar'
        ? { ...o, representatives: o.representatives.map((r) => ({ ...r, authorityStatus: 'suspended' as const })) }
        : o
    ),
  };
  const suspendedOv = projectOperatorOverview(suspendedCedar, 'operator');
  const cedarSuspAlerts = suspendedOv.attentionItems.filter(
    (i) => i.category === 'rep_authority' && i.recordId === 'org-cedar'
  );
  assert.equal(cedarSuspAlerts.length, 1);
  assert.equal(cedarSuspAlerts[0].dedupeKey, 'org:org-cedar:authority_missing');
  assert.ok(cedarSuspAlerts[0].summaryEn.includes('suspended'));
});

test('C02: Restricted operator without partners.view receives identical restricted status for active and suspended partners', () => {
  const seed = createInitialDemoState();
  const baseOps = getOperatorOperations(seed);
  const baseExt = getExtendedOperations(seed);
  const restrictOperator = (s: typeof seed) => ({
    ...s,
    operatorOps: {
      ...baseOps,
      ...getOperatorOperations(s),
      extended: {
        ...baseExt,
        ...getExtendedOperations(s),
        staff: getExtendedOperations(s).staff.map((m) =>
          m.id === 'operator-support' ? { ...m, enabled: true, permissions: ['organisations.view' as const] } : m
        ),
      },
    },
  });

  const restrictedActive = restrictOperator(seed);
  const suspendedSeed = applyOperatorCommand(seed, 'operator', {
    kind: 'partnerAccess',
    id: 'org-northfield',
    suspended: true,
    reason: 'C02 consistency check',
  }).nextState;
  const restrictedSuspended = restrictOperator(suspendedSeed);

  // Directory rows for Northfield match identically regardless of underlying suspension.
  const dirActive = projectOrganisationDirectory(restrictedActive, 'operator-support');
  const dirSusp = projectOrganisationDirectory(restrictedSuspended, 'operator-support');
  const rowActive = dirActive.items.find((r) => r.id === 'org-northfield')!;
  const rowSusp = dirSusp.items.find((r) => r.id === 'org-northfield')!;
  assert.equal(rowActive.partnerRelationshipStatus, 'active');
  assert.equal(rowActive.partnerAccessStatus, 'restricted');
  assert.equal(rowSusp.partnerAccessStatus, 'restricted');
  assert.equal(dirSusp.suspendedPartnerCount, 0);

  // Filtering by partner_suspended must not leak suspended orgs to restricted operator.
  const filterLeak = projectOrganisationDirectory(restrictedSuspended, 'operator-support', {
    partnerFilter: 'partner_suspended',
  });
  assert.equal(filterLeak.totalFiltered, 0);

  // Org 360 matches Directory and reveals no underlying operational status.
  const p360Active = projectOrganisation360(restrictedActive, 'operator-support', 'org-northfield');
  const p360Susp = projectOrganisation360(restrictedSuspended, 'operator-support', 'org-northfield');
  assert.equal(p360Active.header?.partnerAccessStatus, 'restricted');
  assert.equal(p360Susp.header?.partnerAccessStatus, 'restricted');
  assert.equal(p360Active.summary?.statusSummaryEn, p360Susp.summary?.statusSummaryEn);
  assert.equal(p360Active.summary?.statusSummaryFr, p360Susp.summary?.statusSummaryFr);

  // Authorised operator continues to see accurate active/suspended status.
  assert.equal(
    projectOrganisation360(seed, 'operator', 'org-northfield').header?.partnerAccessStatus,
    'active'
  );
  assert.equal(
    projectOrganisation360(suspendedSeed, 'operator', 'org-northfield').header?.partnerAccessStatus,
    'suspended'
  );
});
