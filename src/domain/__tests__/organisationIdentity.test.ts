import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_STORAGE_KEY,
  applyOperatorCommand,
  createInitialDemoState,
  getAuthorizedWorkspaceContexts,
  getAuthorizedWorkspaces,
  getExtendedOperations,
  getOrganisationClassification,
  getOrganisationClassificationLabel,
  getPartnerOperationalAccessStatus,
  hasActiveInstitutionalAccess,
  hasInstitutionalPermission,
  hasPartnerRelationship,
  isBidderFirm,
  isEmployer,
  isFirmMember,
  isPartnerAccessSuspended,
  isPartnerOperationalAccessBlocked,
  isPartnerOrganisation,
  isPlatformAccountActive,
  isRecruitmentAgency,
  normaliseOrganisationIdentity,
  normalisePartnerAccessSuspended,
  projectPartnerWorkspace,
  removeFromPartnerShortlist,
  sendPartnerEnquiry,
  addToPartnerShortlist,
  stageSyntheticPartnerBatch,
} from '../index';
import type { DemoState, Organisation } from '../types';
import { DATA_REVISION, loadDemoState, staleSave } from '../../services/persistence';

const publicPassport = (state: DemoState) =>
  state.passports.find((p) => p.status === 'active' && p.visibility === 'public')!;

test('AC-01 / AC-02 / AC-03: Kigali Engineering Advisory is classified as bidder only, preserves bidder access, and refuses partner suspension', () => {
  const s = createInitialDemoState();
  const kigali = s.organisations.find((o) => o.id === 'org-kigali-advisory')!;
  assert.ok(kigali);
  assert.equal(getOrganisationClassification(kigali), 'bidder');
  assert.equal(getOrganisationClassificationLabel('bidder', 'en'), 'Bidder organisation');
  assert.equal(getOrganisationClassificationLabel('bidder', 'fr'), 'Organisation soumissionnaire');
  assert.equal(isBidderFirm(s, 'org-kigali-advisory'), true);
  assert.equal(isRecruitmentAgency(s, 'org-kigali-advisory'), false);
  assert.equal(isEmployer(s, 'org-kigali-advisory'), false);
  assert.equal(hasPartnerRelationship(kigali), false);
  assert.equal(isPartnerOrganisation(s, 'org-kigali-advisory'), false);
  assert.equal(kigali.isPartnerWorkspace, undefined);
  assert.equal(getPartnerOperationalAccessStatus(s, 'org-kigali-advisory'), 'not_applicable');

  // Bidder workspace access remains authorised.
  assert.equal(hasActiveInstitutionalAccess(s, 'bidder', 'org-kigali-advisory', 'organisation'), true);
  assert.equal(isFirmMember(s, 'bidder', 'org-kigali-advisory'), true);
  assert.equal(projectPartnerWorkspace(s, 'org-kigali-advisory', 'bidder').authorized, true);
  assert.equal(getAuthorizedWorkspaces(s, 'bidder').partners.length, 0);

  // Operator partner-suspension command is refused for Kigali.
  const attempt = applyOperatorCommand(s, 'operator', {
    kind: 'partnerAccess',
    id: 'org-kigali-advisory',
    suspended: true,
    reason: 'Should fail for bidder-only org',
  });
  assert.equal(attempt.error, 'target');
  assert.equal(isPartnerAccessSuspended(attempt.nextState, 'org-kigali-advisory'), false);

  // Even if Kigali is injected into partnerAccessSuspended, its bidder workspace is not blocked.
  const injected: DemoState = {
    ...s,
    operatorOps: {
      ...s.operatorOps!,
      extended: {
        ...getExtendedOperations(s),
        partnerAccessSuspended: ['org-kigali-advisory'],
      },
    },
  };
  assert.equal(isPartnerOperationalAccessBlocked(injected, 'org-kigali-advisory'), false);
  assert.equal(isFirmMember(injected, 'bidder', 'org-kigali-advisory'), true);
  assert.equal(projectPartnerWorkspace(injected, 'org-kigali-advisory', 'bidder').authorized, true);
});

test('AC-04 / AC-05: Northfield Talent Partners remains one canonical org classified as recruitment agency with an active partner relationship', () => {
  const s = createInitialDemoState();
  const matches = s.organisations.filter((o) => o.id === 'org-northfield');
  assert.equal(matches.length, 1);
  const northfield = matches[0];
  assert.equal(getOrganisationClassification(northfield), 'recruitment');
  assert.equal(getOrganisationClassificationLabel('recruitment', 'en'), 'Recruitment agency');
  assert.equal(getOrganisationClassificationLabel('recruitment', 'fr'), 'Agence de recrutement');
  assert.equal(isRecruitmentAgency(s, 'org-northfield'), true);
  assert.equal(hasPartnerRelationship(northfield), true);
  assert.equal(isPartnerOrganisation(s, 'org-northfield'), true);
  assert.equal(getPartnerOperationalAccessStatus(s, 'org-northfield'), 'active');
  assert.equal(projectPartnerWorkspace(s, 'org-northfield', 'daniel').authorized, true);
});

test('AC-06 / AC-07 / AC-08 / AC-09 / AC-10 / AC-11: Partner suspension blocks partner capabilities across all entrypoints, stays distinct, respects permissions, and restores cleanly', () => {
  const s = createInitialDemoState();
  const passport = publicPassport(s);

  // AC-10: unauthorised operators cannot suspend partner access.
  assert.equal(
    applyOperatorCommand(s, 'operator-support', {
      kind: 'partnerAccess',
      id: 'org-northfield',
      suspended: true,
      reason: 'Not allowed',
    }).error,
    'denied'
  );
  assert.equal(
    applyOperatorCommand(s, 'operator-commercial', {
      kind: 'partnerAccess',
      id: 'org-northfield',
      suspended: true,
      reason: 'Not allowed',
    }).error,
    'denied'
  );

  // Suspend genuine partner Northfield.
  const suspendedRes = applyOperatorCommand(s, 'operator', {
    kind: 'partnerAccess',
    id: 'org-northfield',
    suspended: true,
    reason: 'Compliance check',
  });
  assert.equal(suspendedRes.error, undefined);
  const suspended = suspendedRes.nextState;

  // AC-06 / AC-07: blocked across projections, institutional contexts, firm membership and commands.
  assert.equal(getPartnerOperationalAccessStatus(suspended, 'org-northfield'), 'suspended');
  assert.equal(isPartnerOperationalAccessBlocked(suspended, 'org-northfield'), true);
  assert.equal(projectPartnerWorkspace(suspended, 'org-northfield', 'daniel').authorized, false);
  assert.equal(getAuthorizedWorkspaces(suspended, 'daniel').partners.length, 0);
  assert.equal(hasActiveInstitutionalAccess(suspended, 'daniel', 'org-northfield', 'recruitment'), false);
  assert.equal(hasInstitutionalPermission(suspended, 'daniel', 'org-northfield', 'shortlist.manage'), false);
  assert.equal(isFirmMember(suspended, 'daniel', 'org-northfield'), false);
  assert.equal(getAuthorizedWorkspaceContexts(suspended, 'daniel').some((c) => c.orgId === 'org-northfield'), false);
  assert.equal(stageSyntheticPartnerBatch(suspended, 'org-northfield', 'daniel', 'B', true, 'Note').errorKey, 'partner.denied');
  assert.equal(addToPartnerShortlist(suspended, 'org-northfield', 'daniel', passport.id, 'Label').errorKey, 'partner.denied');
  assert.equal(sendPartnerEnquiry(suspended, 'org-northfield', 'daniel', passport.ownerId, 'Purpose', 'Message').errorKey, 'partner.denied');

  // AC-08: unrelated organisations and partner Rift Valley remain unaffected.
  assert.equal(isFirmMember(suspended, 'bidder', 'org-kigali-advisory'), true);
  assert.equal(hasActiveInstitutionalAccess(suspended, 'bank-admin', 'org-glbank', 'organisation'), true);
  assert.equal(getPartnerOperationalAccessStatus(suspended, 'org-riftvalley'), 'active');

  // AC-11: account status, org claim status and rep authority remain distinct.
  assert.equal(isPlatformAccountActive(suspended, 'daniel'), true);
  const nf = suspended.organisations.find((o) => o.id === 'org-northfield')!;
  assert.equal(nf.claimStatus, 'approved');
  assert.equal(nf.representatives.find((r) => r.personId === 'daniel')?.authorityStatus, 'active');

  // AC-09: restoration reinstates only Northfield partner operational access.
  const restoredRes = applyOperatorCommand(suspended, 'operator', {
    kind: 'partnerAccess',
    id: 'org-northfield',
    suspended: false,
    reason: 'Review complete',
  });
  assert.equal(restoredRes.error, undefined);
  const restored = restoredRes.nextState;
  assert.equal(getPartnerOperationalAccessStatus(restored, 'org-northfield'), 'active');
  assert.equal(projectPartnerWorkspace(restored, 'org-northfield', 'daniel').authorized, true);
  assert.equal(hasActiveInstitutionalAccess(restored, 'daniel', 'org-northfield', 'recruitment'), true);
  assert.equal(isFirmMember(restored, 'daniel', 'org-northfield'), true);
});

test('AC-12: Legacy saved-state normalisation never infers partnerships from isPartnerWorkspace alone and removes Kigali from partnerAccessSuspended', () => {
  const seed = createInitialDemoState();
  const legacyUnknownOrg: Organisation = {
    id: 'org-legacy-custom',
    name: 'Legacy Custom Org',
    typeEn: 'Employer',
    typeFr: 'Employeur',
    country: 'Burundi',
    city: 'Bujumbura',
    isPartnerWorkspace: true,
    claimStatus: 'approved',
    representatives: [],
  };
  const legacyKigali: Organisation = {
    ...seed.organisations.find((o) => o.id === 'org-kigali-advisory')!,
    isPartnerWorkspace: true,
    partnerRelationship: undefined,
  };
  const legacyOrgs = seed.organisations
    .map((o) => (o.id === 'org-kigali-advisory' ? legacyKigali : o.id === 'org-northfield' ? { ...o, partnerRelationship: undefined, isPartnerWorkspace: true } : o))
    .concat(legacyUnknownOrg);

  const normalised = normaliseOrganisationIdentity(legacyOrgs, seed.organisations);
  const normKigali = normalised.find((o) => o.id === 'org-kigali-advisory')!;
  const normNorthfield = normalised.find((o) => o.id === 'org-northfield')!;
  const normUnknown = normalised.find((o) => o.id === 'org-legacy-custom')!;

  assert.equal(hasPartnerRelationship(normKigali), false);
  assert.equal(normKigali.isPartnerWorkspace, undefined);
  assert.equal(hasPartnerRelationship(normNorthfield), true);
  assert.equal(hasPartnerRelationship(normUnknown), false);
  assert.equal(normUnknown.isPartnerWorkspace, undefined);

  const cleanedSuspended = normalisePartnerAccessSuspended(
    ['org-kigali-advisory', 'org-legacy-custom', 'org-northfield', 'org-northfield'],
    normalised
  );
  assert.deepEqual(cleanedSuspended, ['org-northfield']);

  // Stale revision detection recognises old revision strings.
  assert.equal(DATA_REVISION, 'cou-op-align-002-pre-001');
  assert.ok(staleSave(JSON.stringify({ schemaVersion: seed.schemaVersion, dataRevision: 'ws-per-001-opp-corr-001' })));
  assert.equal(staleSave(JSON.stringify({ schemaVersion: seed.schemaVersion, dataRevision: DATA_REVISION })), null);
});

test('CORR-001: actual loadDemoState() normalises legacy saved state, preserves unrelated accepted data, and grants Kigali no extra authority', () => {
  const seed = createInitialDemoState();
  const prevWindow = (globalThis as { window?: unknown }).window;
  const store = new Map<string, string>();
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
      removeItem: (k: string) => { store.delete(k); },
    },
  };
  try {
    // 1. Legacy state with same schemaVersion but older dataRevision, Kigali misflagged,
    //    Northfield missing explicit partnerRelationship, stale suspension entries, unknown legacy org,
    //    and unrelated accepted state (language: 'fr' and workRecords preserved).
    const legacySaved = {
      ...seed,
      language: 'fr' as const,
      dataRevision: 'ws-per-001-opp-corr-001',
      organisations: seed.organisations
        .map((o) => {
          if (o.id === 'org-kigali-advisory') {
            return { ...o, isPartnerWorkspace: true, partnerRelationship: undefined };
          }
          if (o.id === 'org-northfield') {
            return { ...o, isPartnerWorkspace: true, partnerRelationship: undefined };
          }
          return o;
        })
        .concat({
          id: 'org-legacy-unknown',
          name: 'Legacy Unknown Org',
          typeEn: 'Organisation',
          typeFr: 'Organisation',
          country: 'Burundi',
          city: 'Bujumbura',
          isPartnerWorkspace: true,
          claimStatus: 'approved',
          representatives: [],
        }),
      operatorOps: {
        ...seed.operatorOps!,
        extended: {
          ...getExtendedOperations(seed),
          partnerAccessSuspended: [
            'org-kigali-advisory',
            'org-legacy-unknown',
            'org-northfield',
            'org-northfield',
          ],
        },
      },
    };
    const raw = JSON.stringify(legacySaved);
    store.set(DEMO_STORAGE_KEY, raw);

    // staleSave reports the old dataRevision as stale without mutating storage.
    assert.equal(staleSave(raw), raw);

    const loaded = loadDemoState();
    const kigali = loaded.organisations.find((o) => o.id === 'org-kigali-advisory')!;
    const northfield = loaded.organisations.find((o) => o.id === 'org-northfield')!;
    const unknown = loaded.organisations.find((o) => o.id === 'org-legacy-unknown')!;

    assert.equal(getOrganisationClassification(kigali), 'bidder');
    assert.equal(hasPartnerRelationship(kigali), false);
    assert.equal(kigali.isPartnerWorkspace, undefined);
    assert.equal(hasPartnerRelationship(northfield), true);
    assert.equal(hasPartnerRelationship(unknown), false);
    assert.equal(unknown.isPartnerWorkspace, undefined);
    assert.deepEqual(getExtendedOperations(loaded).partnerAccessSuspended, ['org-northfield']);
    // Unrelated accepted data preserved.
    assert.equal(loaded.language, 'fr');
    assert.equal(loaded.workRecords.length, seed.workRecords.length);

    // Kigali gains no extra issuing, verification or employer-only permissions.
    const kigaliRep = kigali.representatives.find((r) => r.personId === 'bidder')!;
    assert.equal(kigaliRep.canVerifyRecords, false);
    assert.equal(kigaliRep.canIssueOffers, false);
    assert.equal(kigaliRep.canManageRepresentatives, false);
    assert.equal(hasInstitutionalPermission(loaded, 'bidder', 'org-kigali-advisory', 'verification.respond'), false);
    assert.equal(hasInstitutionalPermission(loaded, 'bidder', 'org-kigali-advisory', 'records.issue'), false);
    // R2-C02: direct assertion for restricted employer/academic institutional authority on Kigali.
    assert.equal(hasInstitutionalPermission(loaded, 'bidder', 'org-kigali-advisory', 'academic.confirm'), false);
    assert.equal(hasInstitutionalPermission(loaded, 'bidder', 'org-kigali-advisory', 'academic.cohorts'), false);
    assert.equal(hasInstitutionalPermission(loaded, 'bidder', 'org-kigali-advisory', 'academic.invite'), false);

    // Direct removeFromPartnerShortlist is blocked for suspended genuine partner Northfield.
    assert.equal(
      removeFromPartnerShortlist(loaded, 'org-northfield', 'daniel', 'sl-any').errorKey,
      'partner.denied'
    );

    // 2. Old schemaVersion resets to seed while preserving UI language preference.
    store.set(DEMO_STORAGE_KEY, JSON.stringify({
      schemaVersion: 'older-schema',
      language: 'fr',
      organisations: [{ id: 'org-kigali-advisory', isPartnerWorkspace: true }],
    }));
    const resetLoaded = loadDemoState();
    assert.equal(resetLoaded.language, 'fr');
    assert.equal(resetLoaded.organisations.length, seed.organisations.length);
    assert.equal(hasPartnerRelationship(resetLoaded.organisations.find((o) => o.id === 'org-kigali-advisory')), false);
    assert.deepEqual(getExtendedOperations(resetLoaded).partnerAccessSuspended, []);
  } finally {
    if (prevWindow === undefined) delete (globalThis as { window?: unknown }).window;
    else (globalThis as { window?: unknown }).window = prevWindow;
  }
});
