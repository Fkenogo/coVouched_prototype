/** COU-WS-BID-001: the bidder workspace journeys at domain level. Synthetic data only. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../index';
import type { DemoState, PersonaId } from '../types';

const FIRM = 'org-kigali-advisory';
const OTHER = 'org-nyanza';
const PASS = 'Walkthrough-2026';

const must = <T extends { nextState: DemoState; error?: string }>(res: T): T => {
  assert.equal(res.error, undefined);
  return res;
};
const idOf = (res: { data?: unknown }) => (res.data as { assignmentId: string }).assignmentId;

const TOR = `Synthetic TOR
Role: Communications Lead (60 points)
Qualifications:
- Mandatory: Bachelor degree in communications or public health (40%)
Experience:
- Mandatory: At least 3 years of experience in communications (60%)
Role: Logistics Specialist (40 points)
Experience:
- Mandatory: At least 5 years of experience in logistics (100%)
`;

/** An independent assignment with approved requirements, built with the shared engine commands. */
function prepared(client = 'Fictional Lake Water Board') {
  let s = d.createInitialDemoState();
  const made = must(d.createIndependentAssignment(s, 'bidder', { orgId: FIRM, title: 'Water sector communications team', clientName: client, deadline: '2027-03-01' }));
  const id = idOf(made);
  s = made.nextState;
  s = must(d.addManualDocumentText(s, 'bidder', id, { name: 'tor.txt', category: 'tor', text: TOR })).nextState;
  s = must(d.draftTeamRequirements(s, 'bidder', id, [d.findAssignment(s, id)!.sourceDocuments!.at(-1)!.id])).nextState;
  s = must(d.approveTeamRequirements(s, 'bidder', id, { complianceOnly: false })).nextState;
  const [comms, logistics] = d.getActiveRubric(d.findAssignment(s, id)!)!.roles.map((r) => r.id);
  return { s, id, comms, logistics };
}

const withDraft = (s: DemoState, sample = 0) => {
  const cv = d.parseCv(d.SAMPLE_BID_CVS[sample].text);
  const { notInterpreted, ...profile } = cv;
  const res = must(d.saveCvDraft(s, 'bidder', FIRM, { profile, notInterpreted, sourceFile: d.SAMPLE_BID_CVS[sample].fileName }));
  return { s: res.nextState, draftId: (res.data as { draftId: PersonaId }).draftId as Exclude<PersonaId, 'visitor'> };
};

const evaluate = (s: DemoState, id: string, roleId: string, personId: Exclude<PersonaId, 'visitor'>) => {
  s = must(d.shortlistCandidate(s, 'bidder', id, roleId, personId)).nextState;
  const view = d.firmView(s, FIRM);
  const key = d.teamMembers(view, d.findAssignment(view, id)!).find((m) => m.personId === personId && m.roleId === roleId)!.key;
  return d.stripFirmView(must(d.evaluateTeamMember(view, 'bidder', id, key)).nextState);
};

test('A: an assignment needs no registered buyer or procurement exercise, and adds the client to the library only', () => {
  const { s, id } = prepared();
  const meta = d.getBidderState(s).assignments.find((a) => a.id === id)!;
  assert.equal(meta.entry, 'independent');
  assert.equal(meta.linkedAssignmentId, undefined);
  const client = s.organisations.find((o) => o.id === meta.clientOrgId)!;
  assert.equal(client.claimStatus, 'unclaimed');
  assert.deepEqual(client.representatives, []);
  assert.equal(s.institutional!.memberships.some((m) => m.orgId === client.id), false);
});

test('B: matching follows the requirements and filters, and separates missing from not met', () => {
  const { s, id, comms, logistics } = prepared();
  const search = (roleId: string, filters = {}) => d.searchWorkPassports(s, 'bidder', FIRM, { assignmentId: id, criteria: d.roleCriteria(s, id, roleId), filters });
  const forComms = search(comms).map((m) => m.personId);
  const forLogistics = search(logistics).map((m) => m.personId);
  assert.ok(forComms.includes('olivier'));
  assert.ok(!forComms.includes('esther'));
  assert.ok(forLogistics.includes('esther') || forLogistics.includes('grace'));
  assert.ok(!forLogistics.includes('olivier'));
  assert.ok(search(comms, { confirmedOnly: true }).every((m) => m.confirmedCount > 0));
  assert.equal(search(comms, { query: 'no-such-word' }).length, 0);
  const statuses = new Set(search(comms).flatMap((m) => m.matches.map((x) => x.status)));
  assert.ok(statuses.has('met'));
  assert.ok(statuses.has('missing') || statuses.has('unverified') || statuses.has('not_met'));
  const typed = d.searchWorkPassports(s, 'bidder', FIRM, { criteria: d.criteriaFromText('At least 2 years of experience in information design') });
  assert.ok(typed.length >= 1 && typed.every((m) => m.matches.length === 1));
});

test('C: a CV is read without inventing anything, stays private to the firm and can be matched and shortlisted', () => {
  const parsed = d.parseCv(d.SAMPLE_BID_CVS[0].text);
  assert.equal(parsed.records.length, 2);
  assert.deepEqual([parsed.records[0].startDate, parsed.records[0].endDate], ['2018-02', '2024-12']);
  assert.ok(parsed.notInterpreted.some((l) => l.includes('Hobbies')));
  assert.equal(d.parseCv('just some prose about a person').records.length, 0);
  assert.equal(d.parseCv(d.SAMPLE_BID_CVS[1].text).records[0].isOngoing, true);

  const p = prepared();
  const { s, draftId } = withDraft(p.s);
  // Nothing about the draft is in the shared lists.
  assert.equal(s.people[draftId], undefined);
  assert.equal(s.passports.some((x) => x.ownerId === draftId), false);
  assert.equal(s.workRecords.some((x) => x.ownerId === draftId), false);
  assert.equal(d.projectPublicSearch(s, 'Claire', { country: 'all', sector: 'all', skill: 'all', availability: 'all', evidenceSource: 'all' }).length, 0);

  const found = d.searchWorkPassports(s, 'bidder', FIRM, { assignmentId: p.id, criteria: d.roleCriteria(s, p.id, p.comms) }).find((m) => m.personId === draftId)!;
  assert.equal(found.source, 'cv');
  assert.equal(found.availability, null);
  assert.equal(found.confirmedCount, 0);
  const after = evaluate(s, p.id, p.comms, draftId);
  assert.equal(after.passports.some((x) => x.ownerId === draftId), false);
  const role = d.teamPlan(after, 'bidder', p.id)[0];
  assert.equal(role.candidates[0].personId, draftId);
  assert.notEqual(role.candidates[0].eligibility, 'not_evaluated');
});

test('C: a matching name is flagged, never merged', () => {
  const s = d.createInitialDemoState();
  const profile = { ...d.parseCv(d.SAMPLE_BID_CVS[0].text), fullName: 'Olivier Ndikumana', email: 'other@example.com' };
  const first = d.saveCvDraft(s, 'bidder', FIRM, { profile, notInterpreted: [], sourceFile: 'x.txt' });
  assert.equal(first.error, 'possible_duplicate');
  assert.equal(first.nextState, s);
  const kept = must(d.saveCvDraft(s, 'bidder', FIRM, { profile, notInterpreted: [], sourceFile: 'x.txt', keepSeparate: true }));
  assert.equal(d.getBidderState(kept.nextState).drafts[0].duplicate!.resolution, 'kept_separate');
});

test('D: claiming gives the individual ownership, verifies nothing and publishes nothing unasked', () => {
  const p = prepared();
  let { s, draftId } = withDraft(p.s);
  s = evaluate(s, p.id, p.comms, draftId);
  s = must(d.createBidderReport(s, 'bidder', p.id, 'internal')).nextState;
  const reportId = d.getBidderState(s).reports[0].id;
  const sent = must(d.sendClaimInvitation(s, 'bidder', FIRM, draftId));
  s = sent.nextState;
  const ref = (sent.data as { reference: string }).reference;
  assert.equal((d.readClaim(s, ref, 'someone@else.com') as { error: string }).error, 'claim_not_found');
  const read = d.readClaim(s, ref, 'claire.niyonsaba@example.com') as { profile: d.CvProfile };
  assert.equal(JSON.stringify(read).includes('score'), false);

  const corrected = { ...read.profile, headline: 'Corrected headline' };
  const claimed = must(d.respondToClaim(s, ref, { email: 'claire.niyonsaba@example.com', password: PASS, accept: true, profile: corrected }));
  const next = claimed.nextState;
  const passport = next.passports.find((x) => x.ownerId === draftId)!;
  assert.equal(passport.visibility, 'private');
  assert.ok(next.workRecords.filter((r) => r.ownerId === draftId).every((r) => r.visibility === 'private'));
  assert.equal(next.attestations.some((a) => next.workRecords.some((r) => r.ownerId === draftId && r.id === a.recordId)), false);
  assert.equal(next.people[draftId].headlineEn, 'Corrected headline');
  // The firm kept no access, and its earlier report now withholds evidence detail without being rewritten.
  assert.equal(d.candidateSource(d.firmView(next, FIRM), FIRM, draftId), null);
  const report = d.readBidderReport(next, 'bidder', reportId)!;
  assert.equal(report.restricted, true);
  assert.equal(d.getBidderState(next).reports[0].detail, d.getBidderState(s).reports[0].detail);
  assert.equal(d.saveCvDraft(next, 'bidder', FIRM, { profile: corrected, notInterpreted: [], sourceFile: '', draftId }).error, 'draft_not_editable');

  const shared = must(d.respondToClaim(s, ref, { email: 'claire.niyonsaba@example.com', password: PASS, accept: true, visibility: 'firm' })).nextState;
  assert.equal(d.candidateSource(d.firmView(shared, FIRM), FIRM, draftId), 'shared');
  assert.equal(d.candidateSource(d.firmView(shared, OTHER), OTHER, draftId), null);

  const declined = must(d.respondToClaim(s, ref, { email: 'claire.niyonsaba@example.com', password: '', accept: false })).nextState;
  const gone = d.getBidderState(declined).drafts[0];
  assert.equal(gone.status, 'declined');
  assert.equal(gone.records.length + gone.email.length, 0);
  assert.equal(d.teamPlan(declined, 'bidder', p.id)[0].candidates.length, 0);
});

test('E: a saved reference is reused, never duplicated, and follows visibility', () => {
  const p = prepared();
  let s = must(d.saveWorkPassport(p.s, 'bidder', FIRM, 'olivier', 'Communications')).nextState;
  assert.equal(d.saveWorkPassport(s, 'bidder', FIRM, 'olivier').error, 'already_saved');
  const second = must(d.createIndependentAssignment(s, 'bidder', { orgId: FIRM, title: 'Second', clientName: 'Other client', deadline: '' }));
  s = second.nextState;
  assert.equal(d.searchWorkPassports(s, 'bidder', FIRM, { filters: { source: 'saved' } }).map((m) => m.personId).join(), 'olivier');
  const hidden = { ...s, passports: s.passports.map((x) => (x.ownerId === 'olivier' ? { ...x, visibility: 'private' as const } : x)) };
  assert.equal(d.searchWorkPassports(hidden, 'bidder', FIRM, { filters: { source: 'saved' } }).length, 0);
  assert.equal(d.listSaved(hidden, 'bidder', FIRM).length, 1);
});

test('F, G, H: preference order, a declined first choice, the next candidate and readiness', () => {
  const p = prepared();
  let s = evaluate(p.s, p.id, p.comms, 'olivier');
  s = evaluate(s, p.id, p.comms, 'aline');
  const withCv = withDraft(s);
  s = evaluate(withCv.s, p.id, p.comms, withCv.draftId);
  let role = d.teamPlan(s, 'bidder', p.id)[0];
  assert.equal(role.candidates.length, 3);
  assert.ok(role.preferred.length >= 2 && role.preferred.length <= 3);
  assert.ok(role.preferred.every((c) => c.eligibility !== 'ineligible'));
  const [first, second] = role.preferred;

  // Review order can be adjusted, with a reason, among suitable candidates only.
  assert.equal(d.setPreferenceOrder(s, 'bidder', p.id, p.comms, [second.personId], '').error, 'preference_reason_required');
  s = must(d.setPreferenceOrder(s, 'bidder', p.id, p.comms, [second.personId, first.personId], 'Client language need')).nextState;
  assert.equal(d.teamPlan(s, 'bidder', p.id)[0].preferred[0].personId, second.personId);
  s = must(d.setPreferenceOrder(s, 'bidder', p.id, p.comms, [first.personId, second.personId], 'Restored')).nextState;

  s = must(d.sendCandidateRequest(s, 'bidder', p.id, p.comms, first.personId, { kinds: ['participation'], message: 'Are you available?' })).nextState;
  let engagement = d.listEngagements(s, 'bidder', FIRM)[0];
  assert.equal(engagement.status, 'awaiting');
  assert.equal(d.recordResponse(s, 'bidder', engagement.id, 'confirmed', '').error, 'interest_required_before_confirmation');
  s = must(d.recordResponse(s, 'bidder', engagement.id, 'unavailable', 'Busy until June')).nextState;
  role = d.teamPlan(s, 'bidder', p.id)[0];
  assert.equal(role.next!.personId, second.personId);
  assert.equal(role.confirmed, undefined);

  s = must(d.sendCandidateRequest(s, 'bidder', p.id, p.comms, second.personId, { kinds: ['participation'], message: 'Join us?' })).nextState;
  engagement = d.listEngagements(s, 'bidder', FIRM).find((e) => e.personId === second.personId)!;
  if (engagement.enquiryId) s = d.respondToEnquiry(s, second.personId, engagement.enquiryId, 'accepted');
  else s = must(d.recordResponse(s, 'bidder', engagement.id, 'interested', '')).nextState;
  assert.equal(d.listEngagements(s, 'bidder', FIRM).find((e) => e.id === engagement.id)!.status, 'interested');
  s = must(d.recordResponse(s, 'bidder', engagement.id, 'confirmed', '')).nextState;

  const plan = d.teamPlan(s, 'bidder', p.id);
  const counts = d.teamCounts(plan);
  assert.equal(plan[0].confirmed!.personId, second.personId);
  assert.equal(plan[1].stage, 'vacant');
  assert.equal(counts.roles, 2);
  assert.equal(counts.vacant, 1);
  assert.equal(counts.confirmed, 1);
  assert.equal(counts.ready, 0, 'suggested evidence does not make a confirmed role ready');
  const view = d.firmView(s, FIRM);
  const matrix = d.getTeamMatrix(view, 'bidder', p.id);
  assert.ok(matrix.authorized);
  const row = matrix.roles[0].rows.find((item) => item.member.personId === second.personId)!;
  let reviewed = view;
  for (const cell of row.cells.filter((item) => item.criterion.mandatory)) {
    reviewed = must(d.recordTeamDecision(reviewed, 'bidder', p.id, row.member.key, cell.criterion.id, {
      status: 'met', rationale: 'Evidence reviewed for the synthetic assignment.',
    })).nextState;
  }
  assert.equal(d.teamPlan(d.stripFirmView(reviewed), 'bidder', p.id)[0].stage, 'ready');
});

test('F: a high score never makes someone eligible when a mandatory requirement is not met', () => {
  const p = prepared();
  const s = evaluate(p.s, p.id, p.logistics, 'olivier');
  const role = d.teamPlan(s, 'bidder', p.id)[1];
  assert.equal(role.preferred.filter((c) => c.eligibility === 'eligible').length, 0);
});

test('I: reports need permission, are kept and closed assignments are read-only', () => {
  const p = prepared();
  let s = evaluate(p.s, p.id, p.comms, 'olivier');
  const made = must(d.createBidderReport(s, 'bidder', p.id, 'internal'));
  s = made.nextState;
  const id = (made.data as { reportId: string }).reportId;
  const before = d.readBidderReport(s, 'bidder', id)!.content;
  assert.match(before, /Vacant/);
  const team = must(d.createBidderReport(s, 'bidder', p.id, 'team'));
  assert.equal(d.readBidderReport(team.nextState, 'bidder', (team.data as { reportId: string }).reportId)!.content.includes('Preference'), false);
  s = must(d.setAssignmentStage(s, 'bidder', p.id, 'completed')).nextState;
  assert.equal(d.shortlistCandidate(s, 'bidder', p.id, p.comms, 'aline').error, 'assignment_closed');
  assert.equal(d.readBidderReport(s, 'bidder', id)!.content, before);
  assert.equal(d.createBidderReport(s, 'bidder', p.id, 'internal').error, 'assignment_closed');
  assert.ok('content' in d.exportBidderReport(s, 'bidder', id));
});

test('J: a linked assignment copies the buyer requirements and submits only the authorised team', () => {
  let s = d.createInitialDemoState();
  const made = must(d.createLinkedAssignment(s, 'bidder', FIRM, 'asg-glpa-2026-019'));
  s = made.nextState;
  const id = idOf(made);
  const meta = d.getBidderState(s).assignments[0];
  assert.equal(meta.exerciseId, 'bidex-kigali-019');
  assert.equal(d.amendTeamRequirements(s, 'bidder', id).error, 'linked_requirements_fixed');
  const roleId = d.getActiveRubric(d.findAssignment(s, id)!)!.roles[0].id;
  s = evaluate(s, id, roleId, 'olivier');
  s = must(d.sendCandidateRequest(s, 'bidder', id, roleId, 'olivier', { kinds: ['participation'], message: 'PRIVATE-NOTE' })).nextState;
  const e = d.listEngagements(s, 'bidder', FIRM)[0];
  s = d.respondToEnquiry(s, 'olivier', e.enquiryId!, 'accepted');
  s = must(d.recordResponse(s, 'bidder', e.id, 'confirmed', '')).nextState;
  s = must(d.prepareSubmission(s, 'bidder', id)).nextState;
  s = must(d.submitBidExercise(s, 'bidder', meta.exerciseId!, true)).nextState;
  s = d.syncSubmittedStage(s);
  assert.equal(d.getBidderState(s).assignments[0].stage, 'submitted');
  const submission = d.getEvaluationState(s).submissions.find((x) => x.sourceExerciseId === meta.exerciseId)!;
  assert.ok(submission.nominees.some((n) => n.personId === 'olivier'));
  assert.equal(JSON.stringify(submission).includes('PRIVATE-NOTE'), false);
  assert.equal(d.listTeamEvaluations(s, 'buyer', FIRM, 'organisation').length, 0);
  assert.equal(d.getTeamMatrix(s, 'buyer', id).authorized, false);
  assert.equal(d.teamPlan(s, 'buyer', id).length, 0);
});

test('K: invited staff get the firm profile and only the permissions given; revoking takes effect', () => {
  const p = prepared();
  let s = must(d.addInvitation(p.s, 'bidder', FIRM, { name: 'Divine Staff', roleTitle: 'Researcher', permissions: ['discovery.search', 'shortlist.manage', 'bid.prepare'] })).nextState;
  const accepted = d.acceptInvitation(s, s.orgInvitations![0].reference, { email: 'divine@example.com', password: PASS });
  s = must(accepted).nextState;
  const who = accepted.personId!;
  assert.equal(s.people[who as 'member-1'].partnerOrgId, FIRM);
  assert.ok(d.searchWorkPassports(s, who, FIRM).length > 0);
  must(d.shortlistCandidate(s, who, p.id, p.comms, 'olivier'));
  assert.ok(d.getBidderExercisesForViewer(s, who).length > 0);
  assert.equal(d.createIndependentAssignment(s, who, { orgId: FIRM, title: 't', clientName: 'c', deadline: '' }).error, 'institutional_permission_required');
  assert.equal(d.saveCvDraft(s, who, FIRM, { profile: d.parseCv(d.SAMPLE_BID_CVS[0].text), notInterpreted: [], sourceFile: '' }).error, 'institutional_permission_required');
  assert.equal(d.createBidderReport(s, who, p.id, 'internal').error, 'institutional_permission_required');

  const membership = s.institutional!.memberships.find((m) => m.personId === who)!;
  s = must(d.updateMemberAccess(s, 'bidder', membership.id, { permissions: ['discovery.search'] })).nextState;
  assert.equal(d.shortlistCandidate(s, who, p.id, p.comms, 'olivier').error, 'institutional_permission_required');
  assert.equal(d.saveWorkPassport(s, who, FIRM, 'olivier').error, 'institutional_permission_required');
  assert.equal(d.getBidderExercisesForViewer(s, who).length, 0);

  // Search access alone does not open the firm's assessments.
  assert.equal(d.getTeamMatrix(s, who, p.id).authorized, false);
  assert.equal(d.teamPlan(s, who, p.id).length, 0);
  s = must(d.setMemberAccess(s, 'bidder', membership.id, { suspended: true })).nextState;
  assert.equal(d.searchWorkPassports(s, who, FIRM).length, 0);
  assert.equal(d.listBidderAssignments(s, who, FIRM).length, 0);
});

test('L: another firm cannot read or change this firm’s private records', () => {
  const p = prepared();
  let { s, draftId } = withDraft(p.s);
  s = evaluate(s, p.id, p.comms, draftId);
  s = must(d.sendCandidateRequest(s, 'bidder', p.id, p.comms, draftId, { kinds: ['interest'], message: 'private' })).nextState;
  s = must(d.createBidderReport(s, 'bidder', p.id, 'internal')).nextState;
  s = must(d.saveWorkPassport(s, 'bidder', FIRM, draftId)).nextState;
  const other: PersonaId = 'member-801';
  for (const org of [FIRM, OTHER]) {
    assert.equal(d.listDrafts(s, other, org).length, 0);
    assert.equal(d.listEngagements(s, other, org).length, 0);
    assert.equal(d.listReports(s, other, org).length, 0);
    assert.equal(d.listSaved(s, other, org).length, 0);
  }
  assert.equal(d.listBidderAssignments(s, other, FIRM).length, 0);
  assert.equal(d.teamPlan(s, other, p.id).length, 0);
  assert.equal(d.readBidderReport(s, other, d.getBidderState(s).reports[0].id), null);
  assert.equal(d.getTeamMatrix(d.firmView(s, OTHER), other, p.id).authorized, false);
  assert.equal(d.searchWorkPassports(s, other, OTHER).some((m) => m.personId === draftId), false);
  assert.equal(d.saveWorkPassport(s, other, OTHER, draftId).error, 'passport_not_available');
  assert.equal(d.shortlistCandidate(s, other, p.id, p.comms, 'olivier').error, 'assignment_not_found');
  assert.equal(d.saveCvDraft(s, other, FIRM, { profile: d.parseCv(''), notInterpreted: [], sourceFile: '' }).error, 'institutional_permission_required');
});

test('security: ids are not reused, a claim share is fixed and revocable, interest is the holder’s, email identifies no one', () => {
  let { s, draftId } = withDraft(d.createInitialDemoState());
  const second = withDraft(s, 1);
  s = must(d.deleteCvDraft(second.s, 'bidder', FIRM, draftId)).nextState;
  const third = withDraft(s, 0);
  assert.notEqual(third.draftId, second.draftId);
  s = third.s;

  const sent = must(d.sendClaimInvitation(s, 'bidder', FIRM, third.draftId));
  s = must(d.respondToClaim(sent.nextState, (sent.data as { reference: string }).reference, { email: 'claire.niyonsaba@example.com', password: PASS, accept: true, visibility: 'firm' })).nextState;
  const added = { ...s.workRecords.find((r) => r.ownerId === third.draftId)!, id: 'wr-added-later' };
  s = { ...s, workRecords: [...s.workRecords, added] };
  const shared = () => d.getEvaluationState(d.firmView(s, FIRM)).candidateShares.filter((x) => x.personId === third.draftId).flatMap((x) => x.recordIds);
  assert.ok(shared().length > 0 && !shared().includes('wr-added-later'));
  assert.equal(d.revokeFirmShare(s, 'bidder', third.draftId).error, 'share_not_authorized');
  s = must(d.revokeFirmShare(s, third.draftId, third.draftId)).nextState;
  assert.equal(d.candidateSource(d.firmView(s, FIRM), FIRM, third.draftId), null);

  const p = prepared();
  let t = evaluate(p.s, p.id, p.comms, 'olivier');
  t = must(d.sendCandidateRequest(t, 'bidder', p.id, p.comms, 'olivier', { kinds: ['participation'], message: 'm' })).nextState;
  const e = d.listEngagements(t, 'bidder', FIRM)[0];
  assert.equal(d.recordResponse(t, 'bidder', e.id, 'interested', '').error, 'candidate_must_answer');
  assert.equal(d.respondToEnquiry(t, 'bidder', e.enquiryId!, 'accepted'), t);
  assert.equal(d.recordResponse(t, 'bidder', e.id, 'confirmed', '').error, 'interest_required_before_confirmation');
  t = d.respondToEnquiry(t, 'olivier', e.enquiryId!, 'declined');
  assert.equal(d.recordResponse(t, 'bidder', e.id, 'unavailable', '').error, 'candidate_has_declined');

  const byEmail = d.possibleDuplicate(t, { fullName: 'Someone Else' });
  assert.equal(byEmail, undefined);
});

for (const remove of [d.removeCandidate, d.removeTeamMember]) {
test(`R2 B1: ${remove.name} ends a confirmation and blocks a stale nominee`, () => {
  const made = must(d.createLinkedAssignment(d.createInitialDemoState(), 'bidder', FIRM, 'asg-glpa-2026-019'));
  const id = idOf(made);
  let s = made.nextState;
  const meta = d.getBidderState(s).assignments[0];
  const roleId = d.getActiveRubric(d.findAssignment(s, id)!)!.roles[0].id;
  s = evaluate(s, id, roleId, 'olivier');
  s = must(d.sendCandidateRequest(s, 'bidder', id, roleId, 'olivier', { kinds: ['participation'], message: 'm' })).nextState;
  const e = d.listEngagements(s, 'bidder', FIRM)[0];
  s = d.respondToEnquiry(s, 'olivier', e.enquiryId!, 'accepted');
  s = must(d.recordResponse(s, 'bidder', e.id, 'confirmed', '')).nextState;
  s = must(d.prepareSubmission(s, 'bidder', id)).nextState;

  const key = d.teamPlan(s, 'bidder', id)[0].candidates[0].memberKey;
  s = must(d.setPreferenceOrder(s, 'bidder', id, roleId, ['olivier'], 'Preferred candidate')).nextState;
  s = must(remove(s, 'bidder', id, key)).nextState;
  assert.deepEqual(d.getBidderState(s).preferences.at(-1)?.order, []);
  assert.equal(d.submitBidExercise(s, 'bidder', meta.exerciseId!, true).error, 'nominees_not_confirmed');
  s = must(d.prepareSubmission(s, 'bidder', id)).nextState;
  const closed = must(d.setAssignmentStage(s, 'bidder', id, 'completed')).nextState;
  assert.equal(d.sendNomineeClarification(closed, 'bidder', meta.exerciseId!, 'unused', 'Evidence?').error, 'assignment_closed');
  const left = d.getEvaluationState(s).bidExercises.find((x) => x.id === meta.exerciseId)!.nominees.filter((n) => n.status !== 'replaced');
  assert.equal(left.length, 0);
  // Re-adding does not bring the confirmation back.
  s = evaluate(s, id, roleId, 'olivier');
  assert.equal(d.teamPlan(s, 'bidder', id)[0].confirmed, undefined);
  assert.equal(d.createRubricAmendment(s, 'bidder', id, { reason: 'r', authority: 'a' }).error, 'linked_requirements_fixed');  assert.equal(d.updateRubricRole(s, 'bidder', id, roleId, { titleEn: 'Changed' }).error, 'linked_requirements_fixed');
  assert.equal(d.approveRubric(s, 'bidder', id).error, 'linked_requirements_fixed');
  assert.equal(d.addManualDocumentText(s, 'bidder', id, { name: 'linked.txt', category: 'tor', text: TOR }).error, 'linked_requirements_fixed');
});
}

test('R2 B2: a colleague with the permissions does TOR intake on an assignment someone else created', () => {
  const p = prepared();
  let s = must(d.addInvitation(p.s, 'bidder', FIRM, { name: 'Colleague', permissions: ['tor.manage', 'rubric.edit'] })).nextState;
  const accepted = d.acceptInvitation(s, s.orgInvitations![0].reference, { email: 'colleague@example.com', password: PASS });
  s = must(accepted).nextState;
  must(d.addManualDocumentText(s, accepted.personId!, p.id, { name: 'b.txt', category: 'tor', text: TOR }));
});

test('R2 B3 and closed assignments: another firm’s id widens nothing, and closed records refuse engine commands', () => {
  const p = prepared();
  assert.equal(d.searchWorkPassports(p.s, 'member-801', OTHER, { assignmentId: p.id }).length, 0);
  let s = evaluate(p.s, p.id, p.comms, 'olivier');
  s = must(d.setAssignmentStage(s, 'bidder', p.id, 'completed')).nextState;
  const key = d.getEvaluationState(s).assignments.find((a) => a.id === p.id)!.shortlist![0].id;
  assert.equal(d.addTeamMember(s, 'bidder', p.id, p.comms, 'aline').error, 'assignment_closed');
  assert.equal(d.evaluateTeamMember(s, 'bidder', p.id, key, 'again').error, 'assignment_closed');
  assert.equal(d.amendTeamRequirements(s, 'bidder', p.id).error, 'assignment_closed');
  assert.equal(d.addManualDocumentText(s, 'bidder', p.id, { name: 'c', category: 'tor', text: TOR }).error, 'assignment_closed');
  assert.equal(d.updateRubricRole(s, 'bidder', p.id, p.comms, { titleEn: 'Changed' }).error, 'assignment_closed');
  assert.equal(d.approveRubric(s, 'bidder', p.id).error, 'assignment_closed');
  assert.equal(d.approveTeamEvaluation(s, 'bidder', p.id, 'Historical').error, 'assignment_closed');
  assert.ok(d.exportTeamMatrix(s, 'bidder', p.id, 'markdown').ok);
});

test('R2: accepting an evidence request does not confirm participation', () => {
  const { s: starting, id, comms } = prepared();
  let s = evaluate(starting, id, comms, 'olivier');
  s = must(d.sendCandidateRequest(s, 'bidder', id, comms, 'olivier', { kinds: ['evidence'], message: 'Evidence?' })).nextState;
  let engagement = d.listEngagements(s, 'bidder', FIRM)[0];
  s = d.respondToEnquiry(s, 'olivier', engagement.enquiryId!, 'accepted');
  assert.equal(d.recordResponse(s, 'bidder', engagement.id, 'confirmed', '').error, 'candidate_must_answer');

  s = must(d.sendCandidateRequest(s, 'bidder', id, comms, 'olivier', { kinds: ['participation'], message: 'Participate?' })).nextState;
  engagement = d.listEngagements(s, 'bidder', FIRM)[0];
  s = d.respondToEnquiry(s, 'olivier', engagement.enquiryId!, 'accepted');
  s = must(d.sendCandidateRequest(s, 'bidder', id, comms, 'olivier', { kinds: ['evidence'], message: 'Follow-up evidence?' })).nextState;
  assert.equal(d.listEngagements(s, 'bidder', FIRM)[0].status, 'interested');
  assert.equal(must(d.recordResponse(s, 'bidder', engagement.id, 'confirmed', '')).error, undefined);
});

test('R2: report readers withhold details if a record becomes private on a public passport', () => {
  const { s: starting, id, comms } = prepared();
  let s = evaluate(starting, id, comms, 'olivier');
  const result = must(d.createBidderReport(s, 'bidder', id, 'internal'));
  s = result.nextState;
  const report = d.getBidderState(s).reports[0];
  const ref = s.workRecords.find((record) => report.people.some((person) => person.refIds.includes(record.id)))!;
  assert.ok(ref);
  assert.equal(d.readBidderReport(s, 'bidder', report.id)?.restricted, false);

  s = { ...s, workRecords: s.workRecords.map((record) => record.id === ref.id ? { ...record, visibility: 'private' } : record) };
  assert.ok(d.candidateSource(d.firmView(s, FIRM), FIRM, 'olivier'));
  assert.equal('detail' in d.listReports(s, 'bidder', FIRM, id)[0], false);
  const read = d.readBidderReport(s, 'bidder', report.id)!;
  assert.equal(read.restricted, true);
  assert.equal(read.report.detail, report.summary);
  assert.equal(read.content, report.summary);
  assert.deepEqual(d.exportBidderReport(s, 'bidder', report.id), { filename: `${id}-internal-v1.md`, content: report.summary });
  assert.equal(d.getBidderState(s).reports[0].detail, report.detail);
});

test('R2 known: claiming after another firm deleted a draft changes only the claimant’s row, and erasure reaches reports', () => {
  const p = prepared();
  let { s, draftId } = withDraft(p.s);
  s = evaluate(s, p.id, p.comms, draftId);
  s = must(d.createBidderReport(s, 'bidder', p.id, 'internal')).nextState;
  assert.match(d.getBidderState(s).reports[0].detail, /Umoja Health Network/);
  s = must(d.deleteCvDraft(s, 'bidder', FIRM, draftId)).nextState;
  assert.equal(d.getBidderState(s).reports[0].detail.includes('Umoja Health Network'), false);
  const cv = d.parseCv(d.SAMPLE_BID_CVS[1].text);
  const theirs = must(d.saveCvDraft(s, 'member-801', OTHER, { profile: cv, notInterpreted: [], sourceFile: 'x' }));
  assert.notEqual((theirs.data as { draftId: string }).draftId, draftId);
});

test('security: a request made before claiming is not the holder’s answer, and the firm keeps no profile copy', () => {
  const p = prepared();
  let { s, draftId } = withDraft(p.s);
  s = evaluate(s, p.id, p.comms, draftId);
  s = must(d.sendCandidateRequest(s, 'bidder', p.id, p.comms, draftId, { kinds: ['participation'], message: 'm' })).nextState;
  const sent = must(d.sendClaimInvitation(s, 'bidder', FIRM, draftId));
  s = must(d.respondToClaim(sent.nextState, (sent.data as { reference: string }).reference, { email: 'claire.niyonsaba@example.com', password: PASS, accept: true, visibility: 'firm' })).nextState;
  const e = d.listEngagements(s, 'bidder', FIRM)[0];
  assert.equal(d.recordResponse(s, 'bidder', e.id, 'interested', '').error, 'candidate_must_answer');
  assert.equal(d.recordResponse(s, 'bidder', e.id, 'confirmed', '').error, 'candidate_must_answer');
  assert.equal(e.status, 'not_contacted');
  const kept = d.getBidderState(s).drafts[0];
  assert.equal(kept.records.length + kept.qualifications.length + kept.email.length + kept.headline.length, 0);
});

const claim = (s: DemoState, draftId: string, visibility: 'public' | 'firm' | 'private') => {
  const sent = must(d.sendClaimInvitation(s, 'bidder', FIRM, draftId));
  return must(d.respondToClaim(sent.nextState, (sent.data as { reference: string }).reference, { email: 'claire.niyonsaba@example.com', password: PASS, accept: true, visibility })).nextState;
};

test('PR12-1: reviewed languages survive the claim and stay searchable, without an invented proficiency', () => {
  for (const visibility of ['public', 'firm'] as const) {
    const made = withDraft(d.createInitialDemoState());
    const s = claim(made.s, made.draftId, visibility);
    const found = d.searchWorkPassports(s, 'bidder', FIRM, { filters: { language: 'Kirundi' } }).find((m) => m.personId === made.draftId);
    assert.ok(found, visibility);
    assert.ok(d.publicLanguages(s, made.draftId).every((l) => l.proficiency === undefined));
    if (visibility === 'firm') assert.equal(d.publicLanguages(s, made.draftId).length, 0);
  }
});

/** A linked assignment with one confirmed candidate staged in the buyer submission. */
function staged(personId: Exclude<PersonaId, 'visitor'>, from = d.createInitialDemoState()) {
  const made = must(d.createLinkedAssignment(from, 'bidder', FIRM, 'asg-glpa-2026-019'));
  const id = idOf(made);
  const roleId = d.getActiveRubric(d.findAssignment(made.nextState, id)!)!.roles[0].id;
  let s = evaluate(made.nextState, id, roleId, personId);
  s = must(d.sendCandidateRequest(s, 'bidder', id, roleId, personId, { kinds: ['participation'], message: 'm' })).nextState;
  const e = d.listEngagements(s, 'bidder', FIRM).at(-1)!;
  s = e.enquiryId ? d.respondToEnquiry(s, personId, e.enquiryId, 'accepted') : must(d.recordResponse(s, 'bidder', e.id, 'interested', '')).nextState;
  s = must(d.recordResponse(s, 'bidder', e.id, 'confirmed', '')).nextState;
  s = must(d.prepareSubmission(s, 'bidder', id)).nextState;
  const meta = d.getBidderState(s).assignments.find((a) => a.id === id)!;
  const nominees = (x: DemoState) => d.getEvaluationState(x).bidExercises.find((b) => b.id === meta.exerciseId)!.nominees.filter((n) => n.status !== 'replaced');
  return { s, id, roleId, meta, nominees };
}

test('PR12-2: a staged CV nominee who later claims is re-linked to their passport before submission', () => {
  const made = withDraft(d.createInitialDemoState());
  const p = staged(made.draftId, made.s);
  assert.equal(p.nominees(p.s)[0].personId, undefined);
  let s = claim(p.s, made.draftId, 'public');
  const key = d.teamPlan(s, 'bidder', p.id)[0].candidates[0].memberKey;
  s = d.stripFirmView(must(d.evaluateTeamMember(d.firmView(s, FIRM), 'bidder', p.id, key, 'after claim')).nextState);
  s = must(d.sendCandidateRequest(s, 'bidder', p.id, p.roleId, made.draftId, { kinds: ['participation'], message: 'again' })).nextState;
  const e = d.listEngagements(s, 'bidder', FIRM).at(-1)!;
  s = d.respondToEnquiry(s, made.draftId, e.enquiryId!, 'accepted');
  s = must(d.recordResponse(s, 'bidder', e.id, 'confirmed', '')).nextState;
  assert.equal(d.submitBidExercise(s, 'bidder', p.meta.exerciseId!, true).error, 'nominees_not_confirmed');
  s = must(d.prepareSubmission(s, 'bidder', p.id)).nextState;
  assert.equal(p.nominees(s)[0].personId, made.draftId);
  assert.equal(p.nominees(s)[0].hasWorkPassport, true);
  must(d.submitBidExercise(s, 'bidder', p.meta.exerciseId!, true));
});

test('PR12-3: a new CV entry never reuses the id of one still in the list', () => {
  const ids = new Set(Array.from({ length: 50 }, () => d.newCvEntryId('qual')));
  assert.equal(ids.size, 50);
});

const member = (s: DemoState, permissions: Parameters<typeof d.addInvitation>[3]['permissions']) => {
  const invited = must(d.addInvitation(s, 'bidder', FIRM, { name: 'Limited', permissions })).nextState;
  const res = d.acceptInvitation(invited, invited.orgInvitations![0].reference, { email: 'limited@example.com', password: PASS });
  return { s: must(res).nextState, who: res.personId! };
};

test('PR12-4: candidate replies, including superseded requests, stay hidden from a search-only member', () => {
  const p = staged('olivier');
  const followUp = must(d.sendCandidateRequest(p.s, 'bidder', p.id, p.roleId, 'olivier', { kinds: ['evidence'], message: 'proof?' })).nextState;
  const limited = member(followUp, ['discovery.search']);
  assert.equal(d.listGeneralEnquiries(limited.s, limited.who, FIRM).length, 0);
  assert.equal(d.listGeneralEnquiries(followUp, 'bidder', FIRM).length, 0);
});

test('PR12-5: a preparer who cannot read the team plan is refused, and the staged team is untouched', () => {
  const p = staged('olivier');
  const limited = member(p.s, ['bid.prepare', 'readiness.view']);
  const res = d.prepareSubmission(limited.s, limited.who, p.id);
  assert.equal(res.error, 'institutional_permission_required');
  assert.equal(p.nominees(res.nextState).length, 1);
});
