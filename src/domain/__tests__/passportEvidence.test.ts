import test from 'node:test';
import assert from 'node:assert/strict';
import {
  acceptRelatedExperience,
  confirmedFieldsOf,
  submittedItemsAsNow,
  orgConfirmSharedRecord,
  withoutLapsedConfirmations,
  addManualDocumentText,
  addWorkRecord,
  approvalBlock,
  approveTeamEvaluation,
  approveTeamRequirements,
  createInitialDemoState,
  createShareGrant,
  createTeamEvaluation,
  declareConflict,
  draftTeamRequirements,
  editWorkRecord,
  evaluateTeamMember,
  expireOrRevokeAttestation,
  exportTeamReport,
  fieldStatuses,
  findAssignment,
  getCandidateDashboard,
  getEvaluationState,
  getOrganisationSettings,
  inviteVerifier,
  readApprovedReport,
  recordTeamDecision,
  requestPassportAccess,
  respondToTeamShare,
  respondToVerificationInvitation,
  rolesOf,
  saveBillingContact,
  saveOrganisationProfile,
  saveTeamDraft,
  setMemberAccess,
  versionForViewer,
  getActiveVersion,
  getTeamMatrix,
  SEEDED_TEAM_REFERENCE,
  type DemoState,
  type EvaluationResult,
  type WorkRecordInput,
  type ScopeField,
} from '../index';

const ok = (r: EvaluationResult): DemoState => {
  assert.equal(r.error, undefined);
  return r.nextState;
};

const input: WorkRecordInput = {
  engagementType: 'consultancy',
  organisationName: 'Test Org',
  roleTitle: 'Programme Adviser',
  startDate: '2020-01',
  endDate: '2021-12',
  isOngoing: false,
  location: 'Kigali',
  country: 'Rwanda',
  sector: 'Health',
  description: 'Fictional work.',
  skills: ['planning'],
  visibility: 'public',
} as WorkRecordInput;

const withRecord = (patch: Partial<WorkRecordInput>) => {
  const before = createInitialDemoState();
  const known = new Set(before.workRecords.map((r) => r.id));
  const state = addWorkRecord(before, 'aline', { ...input, ...patch });
  return { state, record: state.workRecords.find((r) => !known.has(r.id))! };
};

const seeded = () => {
  const state = createInitialDemoState();
  const assignment = getEvaluationState(state).assignments.find((a) => a.externalReference === SEEDED_TEAM_REFERENCE)!;
  const rows = (s: DemoState) => {
    const m = getTeamMatrix(s, 'buyer', assignment.id);
    assert.ok(m.authorized);
    return m.roles.flatMap((r) => r.rows);
  };
  const olivier = rows(state).find((r) => r.member.name.startsWith('Olivier'))!;
  return { state, id: assignment.id, olivier, rows };
};

test('a record holds several contribution roles, and editing keeps them when the caller omits them', () => {
  const { state, record } = withRecord({ contributionRole: 'advisor', additionalContributionRoles: ['lead', 'specialist'] });
  assert.deepEqual(rolesOf(getActiveVersion(record)), ['advisor', 'lead', 'specialist']);
  assert.equal(getActiveVersion(record).engagementType, 'consultancy');
  const edited = editWorkRecord(state, record.id, { ...input, location: 'Huye' }).nextState;
  assert.deepEqual(rolesOf(getActiveVersion(edited.workRecords.find((r) => r.id === record.id)!)), ['advisor', 'lead', 'specialist']);
});

test('a record without contribution tags stays usable and gains no invented role', () => {
  const { state, record } = withRecord({});
  assert.deepEqual(rolesOf(getActiveVersion(record)), []);
  assert.ok(fieldStatuses(state, record).every((f) => f.status !== 'confirmed'));
  assert.ok(createInitialDemoState().workRecords.filter((r) => r.ownerId === 'aline').every((r) => !getActiveVersion(r).contributionRole));
});

const confirmSome = () => {
  const { state, record } = withRecord({ contributionRole: 'lead', additionalContributionRoles: ['advisor'] });
  const invited = inviteVerifier(state, {
    recordId: record.id,
    invitedById: 'aline',
    intendedVerifierId: 'samuel',
    sourceType: 'supervisor_client',
    relationshipLabel: 'Client',
    relationship: 'client',
    scopeFields: ['roleTitle', 'dates', 'skills', 'contributionRoles'],
    expiresAt: '2027-03-01',
  });
  const invitationId = invited.invitations.find((i) => !state.invitations.some((x) => x.id === i.id))!.id;
  const answered = respondToVerificationInvitation(invited, invitationId, 'samuel', 'confirmed', undefined, { fields: ['roleTitle', 'dates'], roles: [], affirmation: 'client' });
  assert.equal(answered.errorKey, undefined);
  return { state: answered.nextState, record: answered.nextState.workRecords.find((r) => r.id === record.id)! };
};

test('confirmation covers only the fields the verifier ticked', () => {
  const { state, record } = confirmSome();
  const att = state.attestations.find((a) => a.recordId === record.id)!;
  assert.deepEqual(att.confirmedFields, ['roleTitle', 'dates']);
  assert.deepEqual(att.confirmedRoles, []);
  assert.equal(att.relationship, 'client');
  const statuses = fieldStatuses(state, record);
  assert.equal(statuses.filter((s) => s.status === 'confirmed').length, 2);
});

test('changing a confirmed field starts a new version; revoking removes the confirmation', () => {
  const { state, record } = confirmSome();
  const changed = editWorkRecord(state, record.id, { ...input, roleTitle: 'Programme Director', contributionRole: 'lead' });
  assert.equal(changed.createdNewVersion, true);
  const after = changed.nextState.workRecords.find((r) => r.id === record.id)!;
  assert.equal(after.versions.length, 2);
  assert.ok(fieldStatuses(changed.nextState, after).every((s) => s.status !== 'confirmed'));
  const revoked = expireOrRevokeAttestation(state, state.attestations.find((a) => a.recordId === record.id)!.id, 'revoke', 'test');
  assert.ok(fieldStatuses(revoked, record).every((s) => s.status !== 'confirmed'));
});

test('a supplied document does not confirm any field', () => {
  const { state, record } = withRecord({ contributionRole: 'lead' });
  const withDoc: DemoState = {
    ...state,
    attestations: [...state.attestations, { id: 'att-doc', recordId: record.id, versionId: record.activeVersionId, sourceType: 'document', issuerName: 'Upload', relationshipLabel: 'Document', scopeSummary: 'Contract', status: 'confirmed', issuedAt: '2026-01-01' } as DemoState['attestations'][number]],
  };
  assert.ok(fieldStatuses(withDoc, record).every((s) => s.status !== 'confirmed'));
});

test('contribution fields are hidden unless the sharing permission includes them', () => {
  const { state, record } = withRecord({ contributionRole: 'lead', visibility: 'private' });
  assert.equal(versionForViewer(state, record, false).contributionRole, undefined);
  assert.equal(versionForViewer(state, record, true).contributionRole, 'lead');
  assert.equal(createShareGrant(state, 'aline', 'earlier', [record.id], false).grant.includesContribution, false);
});

test('overlapping months count once, and year-only dates are flagged and not counted', () => {
  const t = seeded();
  const data = getCandidateDashboard(t.state, 'buyer', t.id, t.olivier.member.key)!;
  const five = data.experience.find((e) => e.required === 60)!;
  assert.equal(five.documented, 116);
  assert.equal(five.confirmed, 88);
  assert.equal(five.outstanding, 0);
  const esther = t.rows(t.state).find((r) => r.member.name.startsWith('Esther'))!;
  const hers = getCandidateDashboard(t.state, 'buyer', t.id, esther.member.key)!.experience[0];
  assert.equal(hers.documented, 0);
  assert.equal(hers.incomplete, true);
  assert.ok(hers.periods.some((p) => p.yearOnly));
  assert.equal(hers.outstanding, 60);
});

test('related experience needs a reason and permission, counts overlap once, and leaves the score alone', () => {
  const t = seeded();
  const data = getCandidateDashboard(t.state, 'buyer', t.id, t.olivier.member.key)!;
  const five = data.experience.find((e) => e.required === 60)!;
  assert.equal(five.relatedAwaiting, 15);
  const related = five.periods.find((p) => p.kind === 'related')!;
  const args = [t.id, t.olivier.member.key, five.criterion.id, related.record.item.refId] as const;
  assert.equal(acceptRelatedExperience(t.state, 'buyer', ...args, ' ').error, 'assessment_rationale_required');
  const lead = data.experience.find((e) => e.required === 36)!;
  assert.equal(acceptRelatedExperience(t.state, 'buyer', t.id, t.olivier.member.key, lead.criterion.id, related.record.item.refId, 'x').error, 'related_experience_not_permitted');
  const next = ok(acceptRelatedExperience(t.state, 'buyer', ...args, 'Outreach included public information work.'));
  const after = getCandidateDashboard(next, 'buyer', t.id, t.olivier.member.key)!;
  const now = after.experience.find((e) => e.required === 60)!;
  assert.equal(now.documented, 131);
  assert.equal(now.fromMatched, 116);
  assert.equal(now.overlapping, 4);
  assert.equal(after.row.weightedScore, data.row.weightedScore);
});

test('the score chart adds up to the recorded role score', () => {
  const t = seeded();
  const data = getCandidateDashboard(t.state, 'buyer', t.id, t.olivier.member.key)!;
  const total = data.scores.reduce((s, b) => s + b.points!, 0);
  assert.equal(Math.round(total * 100) / 100, data.row.score);
  assert.equal(data.scores.reduce((s, b) => s + b.criterion.weightPercent, 0), 100);
});

test('a mandatory leadership requirement cannot be marked not applicable; other positions carry no leadership rule', () => {
  const t = seeded();
  const lead = t.olivier.cells.find((c) => c.criterion.contributionRoles?.length)!;
  assert.equal(lead.criterion.mandatory, true);
  assert.equal(
    recordTeamDecision(t.state, 'buyer', t.id, t.olivier.member.key, lead.criterion.id, { status: 'not_applicable', rationale: 'individual contributor', score: null }).error,
    'mandatory_contribution_applies'
  );
  const esther = t.rows(t.state).find((r) => r.member.name.startsWith('Esther'))!;
  assert.deepEqual(getCandidateDashboard(t.state, 'buyer', t.id, esther.member.key)!.askedRoles, []);
});

const leadEvaluation = (confirm?: ScopeField[], sourceType: 'supervisor_client' | 'peer' = 'supervisor_client') => {
  let s: DemoState = createInitialDemoState();
  const known = new Set(s.workRecords.map((r) => r.id));
  s = addWorkRecord(s, 'aline', { ...input, description: 'communications work', contributionRole: 'lead', startDate: '2018-01' });
  const recordId = s.workRecords.find((r) => !known.has(r.id))!.id;
  if (confirm) {
    const before = s;
    s = inviteVerifier(s, { recordId, invitedById: 'aline', intendedVerifierId: 'samuel', sourceType, relationshipLabel: 'Client', scopeFields: ['dates', 'contributionRoles'], expiresAt: '2027-03-01' });
    const invitation = s.invitations.find((i) => !before.invitations.some((x) => x.id === i.id))!.id;
    s = respondToVerificationInvitation(s, invitation, 'samuel', 'confirmed', undefined, { fields: confirm, roles: ['lead'], affirmation: 'client' }).nextState;
  }
  const created = createTeamEvaluation(s, 'buyer', { orgId: 'org-glpa', workspaceType: 'procurement', title: 'Lead test' });
  s = ok(created);
  const id = (created.data as { assignmentId: string }).assignmentId;
  s = ok(addManualDocumentText(s, 'buyer', id, { name: 't.txt', category: 'tor', text: 'Role: Lead (100 points)\nExperience:\n- Mandatory: At least 1 year of experience leading communications work (100%)' }));
  s = ok(draftTeamRequirements(s, 'buyer', id, [findAssignment(s, id)!.sourceDocuments!.at(-1)!.id]));
  s = ok(saveTeamDraft(s, 'buyer', id, findAssignment(s, id)!.teamDraft!));
  s = ok(approveTeamRequirements(s, 'buyer', id, { complianceOnly: false }));
  const role = findAssignment(s, id)!.rubricVersions.at(-1)!.roles[0].id;
  s = ok(requestPassportAccess(s, 'buyer', id, 'aline', role));
  const share = getEvaluationState(s).candidateShares.filter((x) => x.assignmentId === id).at(-1)!;
  s = ok(respondToTeamShare(s, 'aline', share.id, 'granted', { recordIds: [], credentialIds: [], includeContribution: true }));
  const m = getTeamMatrix(s, 'buyer', id);
  assert.ok(m.authorized);
  s = ok(evaluateTeamMember(s, 'buyer', id, m.roles[0].rows[0].member.key, 'Checked again.'));
  const after = getTeamMatrix(s, 'buyer', id);
  assert.ok(after.authorized);
  return { state: s, assignmentId: id, recordId, cell: after.roles[0].rows[0].cells[0], key: after.roles[0].rows[0].member.key };
};

test('a contribution tag nobody confirmed cannot meet a mandatory contribution requirement', () => {
  assert.equal(leadEvaluation().cell.result?.suggestedStatus, 'pending_verification');
});

test('a confirmed role without confirmed dates does not confirm the duration', () => {
  const roleOnly = leadEvaluation(['contributionRoles']);
  assert.notEqual(roleOnly.cell.result?.suggestedStatus, 'met');
  assert.equal(getCandidateDashboard(roleOnly.state, 'buyer', roleOnly.assignmentId, roleOnly.key)!.experience[0].confirmed, 0);
  assert.equal(leadEvaluation(['dates', 'contributionRoles']).cell.result?.suggestedStatus, 'met');
});

test('a confirmation that records no scope and matches no invitation confirms no field', () => {
  const state = createInitialDemoState();
  const att = state.attestations.find((a) => a.id === 'att-grace-lakeview-peer')!;
  assert.deepEqual(confirmedFieldsOf({ ...att, confirmedFields: undefined }, { invitations: [] }), []);
});

test('approval needs an approver with no conflict and complete decisions, and the report is preserved', () => {
  const t = seeded();
  assert.equal(approvalBlock(t.state, 'buyer', t.id), 'approver_required');
  assert.equal(approvalBlock(t.state, 'buyer-approver', t.id), 'evaluation_incomplete');
  let s = t.state;
  for (const row of t.rows(s)) {
    for (const c of row.cells.filter((x) => x.criterion.mandatory && !x.decided)) {
      s = ok(recordTeamDecision(s, 'buyer', t.id, row.member.key, c.criterion.id, { status: 'partly_met', rationale: 'Reviewed.', score: c.criterion.weightPercent > 0 ? 50 : null }));
    }
  }
  assert.equal(approveTeamEvaluation(s, 'buyer-approver', t.id, ' ').error, 'approval_reason_required');
  const approved = ok(approveTeamEvaluation(s, 'buyer-approver', t.id, 'Checked.'));
  assert.equal(findAssignment(approved, t.id)!.teamReports!.length, 1);
  const read = readApprovedReport(approved, 'buyer', t.id, 1)!;
  assert.equal(read.restricted, false);
  assert.match(read.content, /Candidate evidence and confirmation scope/);
  const withdrawn = ok(respondToTeamShare(approved, 'aline', getEvaluationState(approved).candidateShares.filter((x) => x.assignmentId === t.id && x.personId === 'aline').at(-1)!.id, 'revoked'));
  const after = readApprovedReport(withdrawn, 'buyer', t.id, 1)!;
  assert.equal(after.restricted, true);
  assert.doesNotMatch(after.content, /Candidate evidence and confirmation scope/);
  const used = getCandidateDashboard(approved, 'buyer', t.id, t.olivier.member.key)!.records[0].item.refId;
  const hidden = { ...approved, workRecords: approved.workRecords.map((r) => (r.id === used ? { ...r, visibility: 'private' as const } : r)) };
  assert.equal(readApprovedReport(hidden, 'buyer', t.id, 1)!.restricted, true);
  const conflicted = declareConflict(s, 'buyer-approver', t.id, true, 'Related party.').nextState;
  assert.equal(approvalBlock(conflicted, 'buyer-approver', t.id), 'reviewer_conflict');
  assert.equal(exportTeamReport(conflicted, 'buyer-approver', t.id, 'csv').ok, false);
});

test('report and CSV carry outstanding items, declarations, evidence scope and experience', () => {
  const t = seeded();
  for (const format of ['csv', 'markdown'] as const) {
    const res = exportTeamReport(t.state, 'buyer', t.id, format);
    assert.ok(res.ok);
    for (const text of ['Outstanding requirements and verifications', 'no conflict declared', 'Contribution', 'Lead: confirmed', 'Documented qualifying', 'DEMO-WALKTHROUGH']) {
      assert.ok(res.content!.includes(text), `${format}: ${text}`);
    }
    assert.ok(!res.content!.includes('Private communications assignment'));
  }
  assert.ok(evaluateTeamMember(t.state, 'buyer', t.id, t.olivier.member.key, '').error);
});

test('only an organisation administrator changes settings or sees members and billing', () => {
  const s = createInitialDemoState();
  const profile = { displayName: 'GLPA', contactEmail: 'contact@example.org', address: '' };
  assert.equal(saveOrganisationProfile(s, 'buyer-evaluator', 'org-glpa', profile).error, 'org_admin_required');
  assert.equal(saveBillingContact(s, 'buyer-approver', 'org-glpa', { name: 'A', email: '' }).error, 'org_admin_required');
  assert.deepEqual(getOrganisationSettings(s, 'buyer-evaluator', 'org-glpa')!.members, []);
  assert.equal(getOrganisationSettings(s, 'hr', 'org-glpa'), null);
  assert.equal(saveOrganisationProfile(s, 'buyer', 'org-glpa', profile).error, undefined);
  assert.equal(setMemberAccess(s, 'buyer', 'mem-glpa-buyer', { suspended: true }).error, 'org_own_access');
  assert.equal(setMemberAccess(s, 'hr', 'mem-glpa-evaluator', { suspended: true }).error, 'org_admin_required');
  const suspended = setMemberAccess(s, 'buyer', 'mem-glpa-evaluator', { suspended: true }).nextState;
  assert.equal(getOrganisationSettings(suspended, 'buyer-evaluator', 'org-glpa'), null);
});

test('an organisation confirming a shared record confirms role title, organisation and dates only', () => {
  const { state, record } = withRecord({});
  const shared: DemoState = { ...state, workRecords: state.workRecords.map((r) => (r.id === record.id ? { ...r, sharedWithOrgIds: ['org-cedar'] } : r)) };
  const res = orgConfirmSharedRecord(shared, 'org-cedar', 'samuel', record.id);
  assert.equal(res.errorKey, undefined);
  const confirmed = fieldStatuses(res.nextState, record).filter((f) => f.status === 'confirmed').map((f) => f.field);
  assert.deepEqual(confirmed, ['roleTitle', 'organisationName', 'dates']);
});

test('a revoked confirmation is taken out of a submitted snapshot without changing its content', () => {
  const { state, record } = confirmSome();
  const item = {
    key: 'n1:work_record:x', evidenceType: 'work_passport_record', refId: record.id, versionId: record.activeVersionId,
    verificationSource: 'independently_confirmed',
    fields: { roleTitle: 'As submitted', confirmedFields: ['roleTitle', 'dates'], confirmedRoles: [], sources: ['client_vouched'] },
  } as unknown as Parameters<typeof withoutLapsedConfirmations>[1][number];
  assert.deepEqual(withoutLapsedConfirmations(state, [item])[0].fields.confirmedFields, ['roleTitle', 'dates']);
  const revoked = expireOrRevokeAttestation(state, state.attestations.find((a) => a.recordId === record.id)!.id, 'revoke', 'test');
  const after = withoutLapsedConfirmations(revoked, [item])[0];
  assert.deepEqual(after.fields.confirmedFields, []);
  assert.equal(after.verificationSource, 'self_declared');
  assert.equal(after.fields.roleTitle, 'As submitted');
});

test('a peer confirmation of role and dates does not count as independent', () => {
  const peer = leadEvaluation(['dates', 'contributionRoles'], 'peer');
  assert.notEqual(peer.cell.result?.suggestedStatus, 'met');
  assert.equal(getCandidateDashboard(peer.state, 'buyer', peer.assignmentId, peer.key)!.experience[0].confirmed, 0);
});

test('losing a supervisor’s backing is taken out even while a peer confirmation remains', () => {
  const { state, record } = confirmSome();
  const att = state.attestations.find((a) => a.recordId === record.id)!;
  const both: DemoState = { ...state, attestations: [...state.attestations, { ...att, id: 'att-peer-too', sourceType: 'peer', issuerPersonId: 'grace' }] };
  const item = {
    key: 'n1:work_record:x', evidenceType: 'work_passport_record', refId: record.id, versionId: record.activeVersionId,
    verificationSource: 'independently_confirmed',
    fields: { confirmedFields: ['roleTitle', 'dates'], confirmedRoles: [], vouchedRoles: [], datesVouched: true },
  } as unknown as Parameters<typeof withoutLapsedConfirmations>[1][number];
  const after = withoutLapsedConfirmations(expireOrRevokeAttestation(both, att.id, 'revoke', 'test'), [item])[0];
  assert.equal(after.fields.datesVouched, false);
  assert.equal(after.verificationSource, 'self_declared');
  assert.deepEqual(after.fields.confirmedFields, ['roleTitle', 'dates']);
});

test('a credential revoked after submission loses its standing; an unchanged one keeps it', () => {
  const state = createInitialDemoState();
  const credential = state.credentials.find((c) => c.validity === 'current' && c.authenticity === 'issuer_signed')!;
  const item = {
    key: 'n1:credential:x', evidenceType: 'credential', refId: credential.id, ownerPersonId: credential.ownerId,
    verificationSource: 'independently_confirmed', fields: { title: credential.title, validity: 'current' },
  } as unknown as Parameters<typeof submittedItemsAsNow>[3][number];
  const nominee = { id: 'n1', roleId: 'r1' } as Parameters<typeof submittedItemsAsNow>[2];
  assert.equal(submittedItemsAsNow(state, 'a', nominee, [item])[0].verificationSource, 'independently_confirmed');
  const revoked: DemoState = { ...state, credentials: state.credentials.map((c) => (c.id === credential.id ? { ...c, validity: 'revoked' as const } : c)) };
  const after = submittedItemsAsNow(revoked, 'a', nominee, [item])[0];
  assert.equal(after.verificationSource, 'self_declared');
  assert.equal(after.fields.validity, 'revoked');
});
