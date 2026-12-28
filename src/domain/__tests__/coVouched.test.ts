import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROTOTYPE_VERSION,
  addToPartnerShortlist,
  calculateUniqueElapsedMonths,
  claimPartnerDraftByToken,
  completePartnerCandidateClaim,
  createInitialDemoState,
  createShareGrant,
  editWorkRecord,
  expireOrRevokeAttestation,
  getAuthorizedWorkspaces,
  orgConfirmSharedRecord,
  orgRespondToSharedRecord,
  projectForYouSuggestions,
  projectInvitedVerifier,
  projectOrganisationWorkspace,
  projectPartnerWorkspace,
  projectPublicPassport,
  projectPublicSearch,
  projectShareRecipient,
  removeFromPartnerShortlist,
  resolveEffectiveEvidence,
  resolvePartnerDuplicate,
  respondToEnquiry,
  respondToVerificationInvitation,
  revokeShareGrant,
  sendPartnerEnquiry,
  sendPartnerInvitation,
  setPassportVisibilityAndActivate,
  stageSyntheticPartnerBatch,
  submitOrgClaim,
  toggleRepAuthority,
  updatePartnerDraftRecord,
  validatePartnerInvitationForCandidate,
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
  // D34: a private passport is discoverable, with the minimum summary and nothing else.
  const mariam = results.find((r) => r.ownerId === 'mariam')!;
  assert.equal(mariam.visibility, 'private');
  assert.deepEqual([mariam.skills, mariam.work, mariam.qualification, mariam.publicRecordCount], [[], undefined, undefined, 0]);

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

test('v0.2.2 Workspace Access: Authorised workspaces per persona & cross-partner isolation', () => {
  const state = createInitialDemoState();

  const visitorWs = getAuthorizedWorkspaces(state, 'visitor');
  assert.equal(visitorWs.personalAvailable, false);
  assert.equal(visitorWs.organisations.length, 0);
  assert.equal(visitorWs.partners.length, 0);

  const samuelWs = getAuthorizedWorkspaces(state, 'samuel');
  assert.equal(samuelWs.organisations.length, 1);
  assert.equal(samuelWs.organisations[0].org.id, 'org-cedar');
  assert.equal(samuelWs.organisations[0].rep.canManageRepresentatives, false);
  assert.equal(samuelWs.partners.length, 0);

  const danielWs = getAuthorizedWorkspaces(state, 'daniel');
  assert.equal(danielWs.partners.length, 1);
  assert.equal(danielWs.partners[0].id, 'org-northfield');

  // Cross-partner isolation: Daniel sees org-northfield drafts only, denied org-riftvalley
  const northfield = projectPartnerWorkspace(state, 'org-northfield', 'daniel');
  assert.equal(northfield.authorized, true);
  if (northfield.authorized) {
    assert.ok(!northfield.drafts.some((d) => d.id === 'draft-riftvalley-isolated'));
  }
  const riftvalley = projectPartnerWorkspace(state, 'org-riftvalley', 'daniel');
  assert.equal(riftvalley.authorized, false);
});

test('v0.2.2 Organisation Workspace: Scoped decisions, already-processed block, and re-review flag', () => {
  let state = createInitialDemoState();

  // First decision on Grace's pending Cedar Bridge record: clarification_requested
  const clarRes = orgRespondToSharedRecord(
    state,
    'org-cedar',
    'samuel',
    'wr-grace-cedar-pending',
    'clarification_requested',
    'Please confirm August 2024 end month.'
  );
  assert.equal(clarRes.errorKey, undefined);
  state = clarRes.nextState;

  // Then confirm after clarification
  const confRes = orgRespondToSharedRecord(
    state,
    'org-cedar',
    'samuel',
    'wr-grace-cedar-pending',
    'confirmed',
    'Confirmed against Cedar Bridge archive.'
  );
  assert.equal(confRes.errorKey, undefined);
  state = confRes.nextState;

  // Attempting another decision without allowReReview is blocked
  const duplicateDecision = orgRespondToSharedRecord(
    state,
    'org-cedar',
    'samuel',
    'wr-grace-cedar-pending',
    'declined',
    'Duplicate attempt'
  );
  assert.equal(duplicateDecision.errorKey, 'error.alreadyProcessedNeedsReview');

  // With allowReReview = true, decision updates cleanly
  const reReviewDecision = orgRespondToSharedRecord(
    state,
    'org-cedar',
    'samuel',
    'wr-grace-cedar-pending',
    'declined',
    'Corrected upon re-review',
    true
  );
  assert.equal(reReviewDecision.errorKey, undefined);
});

test('v0.2.2 Candidate Token Gates & Two-Step Review (never auto-publishes before explicit activation)', () => {
  let state = createInitialDemoState();

  // 1. Unresolved duplicate blocks candidate validation even if token string matches
  const unresolvedCheck = validatePartnerInvitationForCandidate(
    state,
    'invite-jeanne-single-use-2026',
    'jeanne'
  );
  assert.equal(unresolvedCheck.ok, false);
  if (!unresolvedCheck.ok) {
    assert.equal(unresolvedCheck.errorKey, 'error.resolveDuplicatesFirst');
  }

  // 2. Resolved duplicate but unsent invitation is rejected
  state = resolvePartnerDuplicate(state, 'draft-jeanne-primary', 'resolved_separate');
  const unsentCheck = validatePartnerInvitationForCandidate(
    state,
    'invite-jeanne-single-use-2026',
    'jeanne'
  );
  assert.equal(unsentCheck.ok, false);
  if (!unsentCheck.ok) {
    assert.equal(unsentCheck.errorKey, 'error.invitationNotSent');
  }

  // 3. Unconsented batch blocks invitation and candidate validation
  const unconsentedState: typeof state = {
    ...state,
    partnerBatches: state.partnerBatches.map((b) =>
      b.id === 'batch-northfield-2026-q4' ? { ...b, consentConfirmed: false } : b
    ),
  };
  const unconsentedSend = sendPartnerInvitation(unconsentedState, 'draft-jeanne-primary', 'daniel');
  assert.equal(unconsentedSend.errorKey, 'error.partnerConsentRequired');
  const unconsentedValidate = validatePartnerInvitationForCandidate(
    unconsentedState,
    'invite-jeanne-single-use-2026',
    'jeanne'
  );
  assert.equal(unconsentedValidate.ok, false);
  if (!unconsentedValidate.ok) {
    assert.equal(unconsentedValidate.errorKey, 'error.partnerConsentRequired');
  }

  // 4. Declined token is rejected
  const declinedCheck = validatePartnerInvitationForCandidate(
    state,
    'invite-grace-declined-2026',
    'grace'
  );
  assert.equal(declinedCheck.ok, false);
  if (!declinedCheck.ok) {
    assert.equal(declinedCheck.errorKey, 'error.invitationDeclined');
  }

  // 5. Partner sends invite -> Step 1 validation returns draft WITHOUT publishing Jeanne's passport
  const sent = sendPartnerInvitation(state, 'draft-jeanne-primary', 'daniel');
  assert.equal(sent.errorKey, undefined);
  state = sent.nextState;

  const validCheck = validatePartnerInvitationForCandidate(
    state,
    'invite-jeanne-single-use-2026',
    'jeanne'
  );
  assert.equal(validCheck.ok, true);
  // Confirm Jeanne still does NOT appear in public search before explicit activation
  assert.equal(
    projectPublicSearch(state, 'Jeanne', {
      country: 'all',
      sector: 'all',
      skill: 'all',
      availability: 'all',
      evidenceSource: 'all',
    }).length,
    0
  );

  // 6. Candidate edits extracted record and chooses Private visibility during Step 2 activation
  if (validCheck.ok) {
    const editedRecords = validCheck.draft.extractedRecords.map((r, i) =>
      i === 0 ? { ...r, roleTitle: 'Coordinatrice de santé communautaire (Relue)' } : r
    );
    const completeRes = completePartnerCandidateClaim(
      state,
      'invite-jeanne-single-use-2026',
      'jeanne',
      editedRecords,
      'private'
    );
    assert.equal(completeRes.errorKey, undefined);
    state = completeRes.nextState;

    const jeannePassport = state.passports.find((p) => p.ownerId === 'jeanne')!;
    assert.equal(jeannePassport.status, 'active');
    assert.equal(jeannePassport.visibility, 'private');
    assert.ok(
      state.workRecords.some(
        (wr) =>
          wr.ownerId === 'jeanne' &&
          wr.versions[0].roleTitle === 'Coordinatrice de santé communautaire (Relue)'
      )
    );
  }
});

test('v0.2.3 Seed & Walkthrough: Schema version, Cedar Bridge queue/history, offer states, and Lakeview non-authority claim', () => {
  const state = createInitialDemoState();
  assert.equal(PROTOTYPE_VERSION, 'coVouched-EX-001-v0.4.0');
  assert.equal(state.schemaVersion, PROTOTYPE_VERSION);

  const cedarProj = projectOrganisationWorkspace(state, 'org-cedar', 'samuel');
  assert.equal(cedarProj.authorized, true);
  if (cedarProj.authorized) {
    assert.equal(typeof cedarProj.representative.canVerifyRecords, 'boolean');
    assert.equal(typeof cedarProj.representative.canIssueOffers, 'boolean');
    assert.equal(typeof cedarProj.representative.canManageRepresentatives, 'boolean');

    // 1 pending + 1 completed verification record seeded for Cedar Bridge
    const pending = cedarProj.sharedRecordsForVerification.filter(
      (i) => i.decisionState === 'pending'
    );
    const completed = cedarProj.sharedRecordsForVerification.filter(
      (i) => i.decisionState === 'confirmed'
    );
    assert.ok(pending.some((i) => i.record.id === 'wr-grace-cedar-pending'));
    assert.ok(completed.some((i) => i.record.id === 'wr-aline-cedar'));

    // Both pending and declined offers present
    assert.ok(cedarProj.issuedOffers.some((o) => o.status === 'pending_acceptance'));
    assert.ok(cedarProj.issuedOffers.some((o) => o.status === 'declined'));
  }

  // Lakeview claim transitions to under_review WITHOUT granting representative authority
  const claimed = submitOrgClaim(state, 'org-lakeview', 'grace', 'Demo certificate #1');
  const lakeview = claimed.organisations.find((o) => o.id === 'org-lakeview')!;
  assert.equal(lakeview.claimStatus, 'under_review');
  assert.equal(lakeview.representatives.length, 0);
  const lakeviewWs = projectOrganisationWorkspace(claimed, 'org-lakeview', 'grace');
  assert.equal(lakeviewWs.authorized, false);
});

test('v0.2.4 Partner Walkthrough: Public-only shortlist isolation, private boundary enforcement, and Partner enquiry -> Candidate response', () => {
  let state = createInitialDemoState();

  // 1. Cross-partner isolation for shortlists & enquiries
  const northfieldInitial = projectPartnerWorkspace(state, 'org-northfield', 'daniel');
  assert.equal(northfieldInitial.authorized, true);
  if (northfieldInitial.authorized) {
    assert.ok(northfieldInitial.shortlist.some((s) => s.item.passportId === 'pp-aline'));
    assert.ok(!northfieldInitial.shortlist.some((s) => s.item.id === 'sl-riftvalley-isolated'));
    assert.ok(northfieldInitial.enquiries.some((e) => e.id === 'enq-northfield-aline'));
    assert.ok(!northfieldInitial.enquiries.some((e) => e.id === 'enq-riftvalley-isolated'));
  }

  // 2. Unclaimed draft (Jeanne) & private passport (Mariam) cannot be added to shortlist or enquired
  const blockedShortlistJeanne = addToPartnerShortlist(
    state,
    'org-northfield',
    'daniel',
    'pp-jeanne',
    'Test Assignment'
  );
  assert.equal(blockedShortlistJeanne.errorKey, 'error.shortlistPublicOnly');

  const blockedShortlistMariam = addToPartnerShortlist(
    state,
    'org-northfield',
    'daniel',
    'pp-mariam',
    'Test Assignment'
  );
  assert.equal(blockedShortlistMariam.errorKey, 'error.shortlistPublicOnly');

  const blockedEnquiryJeanne = sendPartnerEnquiry(
    state,
    'org-northfield',
    'daniel',
    'jeanne',
    'Health brief',
    'Message'
  );
  assert.equal(blockedEnquiryJeanne.errorKey, 'error.enquiryPublicOnly');

  // 3. Adding Grace (public) to shortlist succeeds, excludes private audit record & private contacts
  const addGrace = addToPartnerShortlist(
    state,
    'org-northfield',
    'daniel',
    'pp-grace',
    'Great Lakes Roster',
    'Kigali cold-chain operations'
  );
  assert.equal(addGrace.errorKey, undefined);
  state = addGrace.nextState;

  const afterGraceAdd = projectPartnerWorkspace(state, 'org-northfield', 'daniel');
  assert.equal(afterGraceAdd.authorized, true);
  if (afterGraceAdd.authorized) {
    const serialized = JSON.stringify(afterGraceAdd.shortlist);
    assert.ok(!serialized.includes('Confidential Internal Audit Advisor'));
    assert.ok(!serialized.includes('grace.mutesi@example.com'));
  }

  // 4. If a shortlisted owner changes visibility to private, shortlist projection withholds profile details
  const gracePrivateState = setPassportVisibilityAndActivate(state, 'grace', 'private', false);
  const afterGracePrivate = projectPartnerWorkspace(gracePrivateState, 'org-northfield', 'daniel');
  assert.equal(afterGracePrivate.authorized, true);
  if (afterGracePrivate.authorized) {
    const graceEntry = afterGracePrivate.shortlist.find((s) => s.item.passportId === 'pp-grace')!;
    assert.equal(graceEntry.isCurrentlyDiscoverable, false);
    assert.equal(graceEntry.publicDetail, null);
  }

  // 5. Removing all shortlist items yields clean empty shortlist
  if (afterGraceAdd.authorized) {
    for (const s of afterGraceAdd.shortlist) {
      const rem = removeFromPartnerShortlist(state, 'org-northfield', 'daniel', s.item.id);
      assert.equal(rem.errorKey, undefined);
      state = rem.nextState;
    }
    const emptyProj = projectPartnerWorkspace(state, 'org-northfield', 'daniel');
    assert.equal(emptyProj.authorized, true);
    if (emptyProj.authorized) {
      assert.equal(emptyProj.shortlist.length, 0);
    }
  }

  // 6. Send purpose-specific enquiry to Grace -> Grace accepts -> reflected in Partner Enquiries without contact leak
  const sentEnq = sendPartnerEnquiry(
    state,
    'org-northfield',
    'daniel',
    'grace',
    'Q1 Rwanda Cold-Chain Procurement Advisory',
    'Are you available for a 4-week logistics review in Kigali?'
  );
  assert.equal(sentEnq.errorKey, undefined);
  state = sentEnq.nextState;

  const createdEnq = state.enquiries.find(
    (e) => e.partnerOrgId === 'org-northfield' && e.toPersonId === 'grace'
  )!;
  assert.equal(createdEnq.status, 'pending');

  assert.equal(respondToEnquiry(state, 'daniel', createdEnq.id, 'accepted'), state);
  state = respondToEnquiry(state, 'grace', createdEnq.id, 'accepted');
  const afterRespond = projectPartnerWorkspace(state, 'org-northfield', 'daniel');
  assert.equal(afterRespond.authorized, true);
  if (afterRespond.authorized) {
    const updatedEnq = afterRespond.enquiries.find((e) => e.id === createdEnq.id)!;
    assert.equal(updatedEnq.status, 'accepted');
    assert.ok(!JSON.stringify(afterRespond.enquiries).includes('grace.mutesi@example.com'));
  }
});


