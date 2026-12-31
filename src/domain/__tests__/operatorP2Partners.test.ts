import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialDemoState } from '../fixtures';
import { applyOperatorCommand, getOperatorOperations } from '../operator';
import { getExtendedOperations } from '../operatorExtended';
import {
  DIRECTORY_SEGMENTS,
  PARTNER_360_TABS,
  getFirstPermittedArea,
  getFirstPermittedDirectorySegment,
  resolveOperatorRoute,
} from '../operatorNavigation';
import {
  projectOperatorShell,
  projectOrganisation360,
  projectPartner360,
  projectPartnerDirectory,
} from '../operatorProjections';

test('P2-NAV: Partners segment is active and Partner 360 exposes all 7 required sections', () => {
  const partnersSeg = DIRECTORY_SEGMENTS.find((s) => s.id === 'partners');
  assert.ok(partnersSeg);
  assert.equal(partnersSeg.phase1Active, true);
  assert.equal(partnersSeg.requiredPermission, 'partners.view');

  const individualsSeg = DIRECTORY_SEGMENTS.find((s) => s.id === 'individuals');
  assert.ok(individualsSeg);
  // P3-REV-001 activates the search-first Individuals segment.
  assert.equal(individualsSeg.phase1Active, true);

  assert.deepEqual(
    PARTNER_360_TABS.map((t) => t.id),
    ['summary', 'relationship', 'datasets', 'usage', 'outcomes', 'commercial', 'history']
  );
});

test('P2-DIR: Derives partner membership strictly from genuine partner relationships', () => {
  const seed = createInitialDemoState();
  const dir = projectPartnerDirectory(seed, 'operator');

  assert.equal(dir.permitted, true);
  const ids = dir.items.map((i) => i.id).sort();
  assert.deepEqual(ids, ['org-northfield', 'org-riftvalley']);
  assert.equal(dir.totalUnfiltered, 2);
  assert.equal(dir.activeAccessCount, 2);
  assert.equal(dir.suspendedAccessCount, 0);

  // Kigali is bidder-only without a partner relationship and MUST NOT appear.
  assert.ok(!dir.items.some((i) => i.id === 'org-kigali-advisory'));

  // Northfield retains its canonical recruitment agency classification.
  const northfield = dir.items.find((i) => i.id === 'org-northfield')!;
  assert.equal(northfield.classification, 'recruitment');
  assert.equal(northfield.relationshipStatus, 'active');
  assert.equal(northfield.accessStatus, 'active');

  // Legacy isPartnerWorkspace flag alone MUST NOT include an organisation.
  const legacyInjected = {
    ...seed,
    organisations: seed.organisations.map((o) =>
      o.id === 'org-kigali-advisory' ? { ...o, isPartnerWorkspace: true } : o
    ),
  };
  const dirAfterInject = projectPartnerDirectory(legacyInjected, 'operator');
  assert.deepEqual(dirAfterInject.items.map((i) => i.id).sort(), ['org-northfield', 'org-riftvalley']);

  // Search & access filters
  assert.equal(projectPartnerDirectory(seed, 'operator', { query: 'rift' }).items.length, 1);
  assert.equal(projectPartnerDirectory(seed, 'operator', { query: 'kigali' }).items.length, 0);
  assert.equal(projectPartnerDirectory(seed, 'operator', { accessStatus: 'suspended' }).items.length, 0);
});

test('P2-ROUTE: Direct route validation fails closed for unknown IDs, non-partners, and restricted tabs/roles', () => {
  const seed = createInitialDemoState();

  const unknown = resolveOperatorRoute(seed, 'operator', {
    area: 'directory',
    segment: 'partners',
    partnerOrgId: 'org-nonexistent',
  });
  assert.equal(unknown.allowed, false);
  assert.equal(unknown.deniedReason, 'unknown_partner');

  const kigali = resolveOperatorRoute(seed, 'operator', {
    area: 'directory',
    segment: 'partners',
    partnerOrgId: 'org-kigali-advisory',
  });
  assert.equal(kigali.allowed, false);
  assert.equal(kigali.deniedReason, 'not_a_partner');

  const supportCommercial = resolveOperatorRoute(seed, 'operator-support', {
    area: 'directory',
    segment: 'partners',
    partnerOrgId: 'org-northfield',
    partnerTab: 'commercial',
  });
  assert.equal(supportCommercial.allowed, false);
  assert.equal(supportCommercial.deniedReason, 'restricted_tab');

  const invalidTab = resolveOperatorRoute(seed, 'operator', {
    area: 'directory',
    segment: 'partners',
    partnerOrgId: 'org-northfield',
    partnerTab: 'bogus' as never,
  });
  assert.equal(invalidTab.allowed, false);
  assert.equal(invalidTab.deniedReason, 'restricted_tab');

  // Delegated operator without partners.view fails closed on Partners segment & Partner 360.
  const baseOps = getOperatorOperations(seed);
  const baseExt = getExtendedOperations(seed);
  const noPartnersPerm = {
    ...seed,
    operatorOps: {
      ...baseOps,
      extended: {
        ...baseExt,
        staff: baseExt.staff.map((s) =>
          s.id === 'operator-support' ? { ...s, permissions: ['organisations.view' as const] } : s
        ),
      },
    },
  };
  const deniedRoute = resolveOperatorRoute(noPartnersPerm, 'operator-support', {
    area: 'directory',
    segment: 'partners',
    partnerOrgId: 'org-northfield',
  });
  assert.equal(deniedRoute.allowed, false);
  assert.equal(deniedRoute.deniedReason, 'segment_denied');
  assert.equal(projectPartnerDirectory(noPartnersPerm, 'operator-support').permitted, false);
  assert.equal(projectPartnerDirectory(noPartnersPerm, 'operator-support').items.length, 0);
  assert.equal(projectPartner360(noPartnersPerm, 'operator-support', 'org-northfield').permitted, false);
  assert.equal(projectPartner360(noPartnersPerm, 'operator-support', 'org-northfield').header, null);

  // Delegated operator with partners.view ONLY can still enter directory -> partners.
  const partnersOnly = {
    ...seed,
    operatorOps: {
      ...baseOps,
      extended: {
        ...baseExt,
        staff: baseExt.staff.map((s) =>
          s.id === 'operator-support' ? { ...s, permissions: ['partners.view' as const] } : s
        ),
      },
    },
  };
  assert.equal(getFirstPermittedArea(partnersOnly, 'operator-support'), 'directory');
  assert.equal(getFirstPermittedDirectorySegment(partnersOnly, 'operator-support'), 'partners');
  assert.equal(getFirstPermittedDirectorySegment(noPartnersPerm, 'operator-support'), 'organisations');
  assert.equal(getFirstPermittedDirectorySegment(seed, 'operator'), 'organisations');

  // C01 regression: omitted segment MUST resolve to the first permitted segment ('partners')
  // for a partners.view-only operator, while explicit Organisations routes remain denied.
  const defaultDirRoute = resolveOperatorRoute(partnersOnly, 'operator-support', {
    area: 'directory',
  });
  assert.equal(defaultDirRoute.allowed, true);
  assert.equal(defaultDirRoute.route.segment, 'partners');

  const deniedOrgSeg = resolveOperatorRoute(partnersOnly, 'operator-support', {
    area: 'directory',
    segment: 'organisations',
  });
  assert.equal(deniedOrgSeg.allowed, false);
  assert.equal(deniedOrgSeg.deniedReason, 'segment_denied');

  const deniedOrg360 = resolveOperatorRoute(partnersOnly, 'operator-support', {
    area: 'directory',
    segment: 'organisations',
    orgId: 'org-northfield',
  });
  assert.equal(deniedOrg360.allowed, false);
  assert.equal(deniedOrg360.deniedReason, 'segment_denied');

  assert.equal(
    projectOperatorShell(partnersOnly, 'operator-support').areas.find((a) => a.id === 'directory')?.permitted,
    true
  );
  assert.equal(
    resolveOperatorRoute(partnersOnly, 'operator-support', {
      area: 'directory',
      segment: 'partners',
      partnerOrgId: 'org-northfield',
    }).allowed,
    true
  );
  assert.equal(
    projectPartner360(partnersOnly, 'operator-support', 'org-northfield').header?.canViewOrganisation,
    false
  );
});

test('P2-SUSPEND: Operational access suspension preserves classification, claim status, and capability-scoped effects', () => {
  const seed = createInitialDemoState();
  const suspended = applyOperatorCommand(seed, 'operator', {
    kind: 'partnerAccess',
    id: 'org-northfield',
    suspended: true,
    reason: 'P2 verification suspension',
  }).nextState;

  const p360 = projectPartner360(suspended, 'operator', 'org-northfield');
  assert.equal(p360.header?.accessStatus, 'suspended');
  assert.equal(p360.header?.relationshipStatus, 'active');
  assert.equal(p360.header?.classification, 'recruitment');
  assert.equal(p360.header?.claimStatus, 'approved');
  assert.equal(p360.summary?.accessStatus, 'suspended');

  // Rift Valley must remain completely unaffected (tenant isolation).
  const rift = projectPartner360(suspended, 'operator', 'org-riftvalley');
  assert.equal(rift.header?.accessStatus, 'active');

  // Filter in Partners Directory reflects suspended state accurately.
  const suspDir = projectPartnerDirectory(suspended, 'operator', { accessStatus: 'suspended' });
  assert.deepEqual(suspDir.items.map((i) => i.id), ['org-northfield']);

  // Support cannot suspend/restore (read-only accessControl).
  const support360 = projectPartner360(suspended, 'operator-support', 'org-northfield');
  assert.equal(support360.accessControl?.canManage, false);
  assert.ok(support360.accessControl?.permissionNoteEn?.includes('partners.access'));

  // Restoring access clears suspension cleanly.
  const restored = applyOperatorCommand(suspended, 'operator', {
    kind: 'partnerAccess',
    id: 'org-northfield',
    suspended: false,
    reason: 'P2 verification restore',
  }).nextState;
  assert.equal(projectPartner360(restored, 'operator', 'org-northfield').header?.accessStatus, 'active');

  // Same-ID cross-navigation between Organisation 360 and Partner 360.
  const org360 = projectOrganisation360(restored, 'operator', 'org-northfield');
  const openPartner360 = org360.contextualActions.find((a) => a.id === 'act-open-partner-360');
  assert.equal(openPartner360?.destination?.partnerOrgId, 'org-northfield');
  assert.equal(openPartner360?.destination?.segment, 'partners');
});

test('P2-PRIVACY & P2-BOUNDARIES: Partner projections exclude private fields and respect commercial/audit/support permissions', () => {
  const seed = createInitialDemoState();
  const forbiddenKeys = [
    'email',
    'phone',
    'password',
    'claimEvidenceNote',
    'appealNote',
    'claimDeclineReason',
    'workRecords',
    'passports',
    'credentials',
    'inviteToken',
    'token',
    'recipient',
    'partnerDrafts',
    'partnerBatches',
    'rubric',
    'scores',
    'rankings',
    'price',
    'invoice',
    'balance',
  ];

  const collectKeys = (value: unknown, path = '', acc: { key: string; path: string }[] = []) => {
    if (!value || typeof value !== 'object') return acc;
    if (Array.isArray(value)) {
      value.forEach((item, idx) => collectKeys(item, `${path}[${idx}]`, acc));
      return acc;
    }
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const nextPath = path ? `${path}.${k}` : k;
      acc.push({ key: k, path: nextPath });
      collectKeys(v, nextPath, acc);
    }
    return acc;
  };

  for (const id of ['org-northfield', 'org-riftvalley']) {
    const p360 = projectPartner360(seed, 'operator', id);
    assert.equal(p360.permitted, true);
    assert.equal(p360.found, true);
    assert.equal(p360.notAPartner, false);
    assert.ok(p360.outcomes && p360.outcomes.unavailableMetrics.length >= 3);
    for (const metric of p360.outcomes.unavailableMetrics) {
      assert.equal(metric.available, false);
      assert.equal(metric.value, 'Unavailable');
    }
    for (const entry of collectKeys(p360)) {
      assert.equal(
        forbiddenKeys.includes(entry.key),
        false,
        `Forbidden key "${entry.key}" (${entry.path}) leaked in Partner 360 for ${id}`
      );
    }
  }

  // Non-partner returns zero partner data.
  const kigaliP360 = projectPartner360(seed, 'operator', 'org-kigali-advisory');
  assert.equal(kigaliP360.permitted, true);
  assert.equal(kigaliP360.found, true);
  assert.equal(kigaliP360.notAPartner, true);
  assert.equal(kigaliP360.header, null);
  assert.equal(kigaliP360.datasets, null);

  // Support cannot view commercial proposals; Commercial cannot view support case metadata.
  const supportNF = projectPartner360(seed, 'operator-support', 'org-northfield');
  assert.equal(supportNF.commercial, null);
  assert.equal(supportNF.summary?.pendingProposalCount, null);
  assert.ok(supportNF.summary?.openSupportCaseCount !== null);

  const commercialNF = projectPartner360(seed, 'operator-commercial', 'org-northfield');
  assert.ok(commercialNF.commercial && commercialNF.commercial.proposals.length >= 1);
  assert.equal(commercialNF.summary?.openSupportCaseCount, null);
  assert.ok(!commercialNF.attentionItems.some((i) => i.category === 'support_case'));

  // Directory privacy scan
  for (const entry of collectKeys(projectPartnerDirectory(seed, 'operator'))) {
    assert.equal(
      forbiddenKeys.includes(entry.key),
      false,
      `Forbidden key "${entry.key}" (${entry.path}) leaked in Partner Directory`
    );
  }
});

test('P2-CORR-001: Audit history uses exact organisation ID matching (no prefix collisions)', () => {
  const seed = createInitialDemoState();
  const baseOps = getOperatorOperations(seed);
  const withPrefixAudit = {
    ...seed,
    operatorOps: {
      ...baseOps,
      audit: [
        ...baseOps.audit,
        {
          id: 'aud-exact',
          actor: 'operator' as const,
          actorName: 'Admin',
          date: '2026-12-30',
          time: '10:00',
          action: 'partner_access_test_exact',
          scope: 'partner_workspace',
          target: 'org-northfield',
          reason: 'exact match test',
          outcome: 'completed' as const,
        },
        {
          id: 'aud-prefix-collision',
          actor: 'operator' as const,
          actorName: 'Admin',
          date: '2026-12-30',
          time: '10:01',
          action: 'partner_access_test_prefix',
          scope: 'partner_workspace',
          target: 'org-northfield-2',
          reason: 'prefix collision test',
          outcome: 'completed' as const,
        },
      ],
    },
  };

  const partnerRefs = projectPartner360(withPrefixAudit, 'operator', 'org-northfield').history?.entries.map(
    (e) => e.reference
  ) ?? [];
  assert.ok(partnerRefs.includes('aud-exact'), 'Exact org ID audit entry must be included');
  assert.ok(!partnerRefs.includes('aud-prefix-collision'), 'Prefix-overlapping audit entry must NOT leak');

  const orgRefs = projectOrganisation360(withPrefixAudit, 'operator', 'org-northfield').history?.entries.map(
    (e) => e.reference
  ) ?? [];
  assert.ok(orgRefs.includes('aud-exact'), 'Exact org ID audit entry must be included in Org 360');
  assert.ok(!orgRefs.includes('aud-prefix-collision'), 'Prefix-overlapping audit entry must NOT leak in Org 360');
});
