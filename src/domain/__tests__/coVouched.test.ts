import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateUniqueElapsedMonths,
  claimPartnerDraftByToken,
  createInitialDemoState,
  createShareGrant,
  editWorkRecord,
  expireOrRevokeAttestation,
  orgConfirmSharedRecord,
  projectForYouSuggestions,
  projectInvitedVerifier,
  projectOrganisationWorkspace,
  projectPublicPassport,
  projectPublicSearch,
  projectShareRecipient,
  resolveEffectiveEvidence,
  resolvePartnerDuplicate,
  respondToVerificationInvitation,
  revokeShareGrant,
  sendPartnerInvitation,
  stageSyntheticPartnerBatch,
  toggleRepAuthority,
} from '../index';

test('Check A & M: Public search and passport projections strictly exclude private records, credentials, contacts, and unclaimed drafts', () => {
  const state = createInitialDemoState();
  const results = projectPublicSearch(state, '', {
    country: 'all',
    sector: 'all',
    skill: 'all',
    availability: 'all',
    evidenceSource: 'all',
  });

  const ownerIds = results.map((r) => r.ownerId);
  assert.ok(ownerIds.includes('aline'));
  assert.ok(ownerIds.includes('grace'));
  assert.ok(ownerIds.includes('kevin'));
  assert.ok(!ownerIds.includes('jeanne'), 'Unclaimed/inactive Jeanne must not appear in public search');
  assert.ok(!ownerIds.includes('mariam'), 'Private passport Mariam must not appear in public search');

  const graceDetail = projectPublicPassport(state, 'pp-grace', 'visitor');
  assert.equal(graceDetail.authorized, true);
  if (graceDetail.authorized) {
    assert.ok(
      !graceDetail.records.some((r) => r.recordId === 'wr-grace-private-audit'),
      'Private work record must not appear in public passport view'
    );
  }

  const alineDetail = projectPublicPassport(state, 'pp-aline', 'visitor');
  assert.equal(alineDetail.authorized, true);
  if (alineDetail.authorized) {
    const serialized = JSON.stringify(alineDetail);
    assert.ok(!serialized.includes('aline.ndayizeye@example.com'));
    assert.ok(!serialized.includes('Horizon Skills Institute'));
  }

  const mariamDenied = projectPublicPassport(state, 'pp-mariam', 'visitor');
  assert.equal(mariamDenied.authorized, false);
});

test('Journey B: Overlapping roles do not double-count elapsed months', () => {
  const state = createInitialDemoState();
  const alineRecords = state.workRecords.filter(
    (r) => r.ownerId === 'aline' && (r.id === 'wr-aline-cedar' || r.id === 'wr-aline-outreach-2023')
  );
  // 2022-02..2024-11 = 34 months; 2023-03..2023-10 falls completely inside 2022-02..2024-11
  const uniqueMonths = calculateUniqueElapsedMonths(alineRecords, state.currentReferenceDate);
  assert.equal(uniqueMonths, 34);
});

test('Check D & K: Material edits preserve prior attestation as historical and mark new version unconfirmed', () => {
  const state = createInitialDemoState();
  const alineCedar = state.workRecords.find((r) => r.id === 'wr-aline-cedar')!;

  const { nextState, createdNewVersion } = editWorkRecord(state, 'wr-aline-cedar', {
    engagementType: 'employment',
    organisationId: 'org-cedar',
    organisationName: 'Cedar Bridge Communications',
    roleTitle: 'Lead Regional Communications Specialist',
    startDate: '2022-02',
    endDate: '2024-11',
    isOngoing: false,
    location: 'Bujumbura & Kampala',
    country: 'Burundi',
    sector: 'Public Health & Development Communications',
    description: alineCedar.versions[0].description,
    skills: alineCedar.versions[0].skills,
    visibility: 'public',
    materialChangeNote: 'Title updated to Lead',
  });

  assert.equal(createdNewVersion, true);
  const updatedRecord = nextState.workRecords.find((r) => r.id === 'wr-aline-cedar')!;
  const evidence = resolveEffectiveEvidence(
    updatedRecord,
    nextState.attestations,
    nextState.organisations,
    nextState.currentReferenceDate
  );

  assert.equal(evidence.primaryCategory, 'self_declared');
  assert.equal(evidence.needsRenewedConfirmation, true);
  assert.equal(evidence.historicalCount, 1);
  assert.equal(evidence.resolvedAttestations[0].lifecycleState, 'historical_version');
});

test('Check K: Expired and revoked attestations are never shown as active confirmed evidence', () => {
  let state = createInitialDemoState();
  const expiredRecord = state.workRecords.find((r) => r.id === 'wr-aline-expired-workshop')!;
  const expiredEvidence = resolveEffectiveEvidence(
    expiredRecord,
    state.attestations,
    state.organisations,
    state.currentReferenceDate
  );
  assert.equal(expiredEvidence.primaryCategory, 'self_declared');
  assert.equal(expiredEvidence.resolvedAttestations[0].lifecycleState, 'expired');

  state = expireOrRevokeAttestation(state, 'att-aline-cedar-org', 'revoke', 'Demo revocation');
  const cedarRec = state.workRecords.find((r) => r.id === 'wr-aline-cedar')!;
  const revokedEvidence = resolveEffectiveEvidence(
    cedarRec,
    state.attestations,
    state.organisations,
    state.currentReferenceDate
  );
  assert.equal(revokedEvidence.primaryCategory, 'self_declared');
  assert.equal(revokedEvidence.resolvedAttestations[0].lifecycleState, 'revoked');
});

test('Check E & L: Organisation authority isolation and revocation immediately invalidate org-confirmed display', () => {
  let state = createInitialDemoState();

  const cedarAllowed = projectOrganisationWorkspace(state, 'org-cedar', 'samuel');
  assert.equal(cedarAllowed.authorized, true);

  const horizonDenied = projectOrganisationWorkspace(state, 'org-horizon', 'samuel');
  assert.equal(horizonDenied.authorized, false);

  // Suspend Samuel's authority -> Aline's Cedar Bridge role must immediately lose active org-confirmed status
  state = toggleRepAuthority(state, 'org-cedar', 'samuel', 'revoked');
  const cedarRec = state.workRecords.find((r) => r.id === 'wr-aline-cedar')!;
  const evidence = resolveEffectiveEvidence(
    cedarRec,
    state.attestations,
    state.organisations,
    state.currentReferenceDate
  );
  assert.equal(evidence.primaryCategory, 'self_declared');
  assert.equal(evidence.resolvedAttestations[0].lifecycleState, 'authority_invalidated');

  const blockedConfirm = orgConfirmSharedRecord(state, 'org-cedar', 'samuel', 'wr-aline-cedar');
  assert.equal(blockedConfirm.errorKey, 'error.orgUnauthorized');
});

test('Check D & M: Verifier scope and expired invitation safeguards', () => {
  const state = createInitialDemoState();

  const wrongViewer = projectInvitedVerifier(state, 'inv-aline-mariam-pending', 'kevin');
  assert.equal(wrongViewer.authorized, false);

  const expiredResp = respondToVerificationInvitation(
    state,
    'inv-aline-expired',
    'grace',
    'confirmed'
  );
  assert.equal(expiredResp.errorKey, 'error.invitationExpired');
});

test('Check G: For You suggestions differ by persona and exclude private records', () => {
  const state = createInitialDemoState();
  const graceSuggestions = projectForYouSuggestions(state, 'grace');
  const kevinSuggestions = projectForYouSuggestions(state, 'kevin');

  assert.ok(graceSuggestions.some((s) => s.personId === 'kevin'));
  assert.ok(kevinSuggestions.some((s) => s.personId === 'grace'));
  assert.ok(!JSON.stringify(kevinSuggestions).includes('Confidential Internal Audit Advisor'));
});

test('Check H: Revoked share grant immediately blocks live recipient access', () => {
  const state = createInitialDemoState();
  const { nextState, grant } = createShareGrant(
    state,
    'aline',
    'Consultancy Test',
    ['wr-aline-cedar'],
    false,
    '2027-04-01'
  );

  const activeView = projectShareRecipient(nextState, grant.token);
  assert.equal(activeView.authorized, true);

  const revokedState = revokeShareGrant(nextState, grant.id);
  const revokedView = projectShareRecipient(revokedState, grant.token);
  assert.equal(revokedView.authorized, false);
  if (!revokedView.authorized) {
    assert.equal(revokedView.reasonCode, 'share_revoked');
  }
});

test('Check I & N: Partner consent gate, duplicate gating, single-use & intended-person claiming', () => {
  let state = createInitialDemoState();

  // Consent required before staging
  const noConsent = stageSyntheticPartnerBatch(
    state,
    'org-northfield',
    'daniel',
    'Batch A',
    false,
    ''
  );
  assert.equal(noConsent.errorKey, 'error.partnerConsentRequired');

  // Cannot send invitation while unresolved duplicate exists
  const blockedInvite = sendPartnerInvitation(state, 'draft-jeanne-primary');
  assert.equal(blockedInvite.errorKey, 'error.resolveDuplicatesFirst');

  // Resolve duplicate, send invite
  state = resolvePartnerDuplicate(state, 'draft-jeanne-primary', 'resolved_merged');
  const sentRes = sendPartnerInvitation(state, 'draft-jeanne-primary');
  assert.equal(sentRes.errorKey, undefined);
  state = sentRes.nextState;

  // Wrong person rejected
  const wrongClaim = claimPartnerDraftByToken(
    state,
    'invite-jeanne-single-use-2026',
    'kevin',
    'public'
  );
  assert.equal(wrongClaim.errorKey, 'error.wrongPersonInvite');

  // Expired invite rejected
  const expiredClaim = claimPartnerDraftByToken(
    state,
    'invite-kevin-expired-2025',
    'kevin',
    'public'
  );
  assert.equal(expiredClaim.errorKey, 'error.invitationExpired');

  // Intended person claims successfully
  const validClaim = claimPartnerDraftByToken(
    state,
    'invite-jeanne-single-use-2026',
    'jeanne',
    'public'
  );
  assert.equal(validClaim.errorKey, undefined);
  state = validClaim.nextState;

  // Single-use token reuse rejected
  const reusedClaim = claimPartnerDraftByToken(
    state,
    'invite-jeanne-single-use-2026',
    'jeanne',
    'public'
  );
  assert.equal(reusedClaim.errorKey, 'error.invitationAlreadyUsed');

  // Jeanne now appears in public search after explicit activation
  const searchAfter = projectPublicSearch(state, 'Jeanne', {
    country: 'all',
    sector: 'all',
    skill: 'all',
    availability: 'all',
    evidenceSource: 'all',
  });
  assert.equal(searchAfter.length, 1);
});
