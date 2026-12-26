/** COU-WS-BID-001-CORR-001 corrections. Synthetic data only. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../index';
import type { DemoState, PersonaId } from '../types';

type Id = Exclude<PersonaId, 'visitor'>;
const FIRM = 'org-kigali-advisory';
const BUYER_ASG = 'asg-glpa-2026-019';
const PASS = 'Walkthrough-2026';

const must = <T extends { nextState: DemoState; error?: string }>(res: T): T => {
  assert.equal(res.error, undefined);
  return res;
};

const withDraft = (s: DemoState) => {
  const { notInterpreted, ...profile } = d.parseCv(d.SAMPLE_BID_CVS[0].text);
  const res = must(d.saveCvDraft(s, 'bidder', FIRM, { profile, notInterpreted, sourceFile: 'cv.txt' }));
  return { s: res.nextState, draftId: (res.data as { draftId: Id }).draftId };
};

const claimFirmOnly = (s: DemoState, draftId: Id) => {
  const sent = must(d.sendClaimInvitation(s, 'bidder', FIRM, draftId));
  const ref = (sent.data as { reference: string }).reference;
  return must(d.respondToClaim(sent.nextState, ref, { email: 'claire.niyonsaba@example.com', password: PASS, accept: true, visibility: 'firm' })).nextState;
};

const evaluate = (s: DemoState, id: string, roleId: string, personId: Id) => {
  s = must(d.shortlistCandidate(s, 'bidder', id, roleId, personId)).nextState;
  const view = d.firmView(s, FIRM);
  const key = d.teamMembers(view, d.findAssignment(view, id)!).find((m) => m.personId === personId && m.roleId === roleId)!.key;
  return d.stripFirmView(must(d.evaluateTeamMember(view, 'bidder', id, key)).nextState);
};

/** A linked assignment with one confirmed candidate, ready to stage. */
function confirmed(personId: Id, from = d.createInitialDemoState()) {
  const made = must(d.createLinkedAssignment(from, 'bidder', FIRM, BUYER_ASG));
  const id = (made.data as { assignmentId: string }).assignmentId;
  const roleId = d.getActiveRubric(d.findAssignment(made.nextState, id)!)!.roles[0].id;
  let s = evaluate(made.nextState, id, roleId, personId);
  s = must(d.sendCandidateRequest(s, 'bidder', id, roleId, personId, { kinds: ['participation'], message: 'm' })).nextState;
  const e = d.listEngagements(s, 'bidder', FIRM).at(-1)!;
  s = e.enquiryId ? d.respondToEnquiry(s, personId, e.enquiryId, 'accepted') : must(d.recordResponse(s, 'bidder', e.id, 'interested', '')).nextState;
  s = must(d.recordResponse(s, 'bidder', e.id, 'confirmed', '')).nextState;
  const exerciseId = d.getBidderState(s).assignments.find((a) => a.id === id)!.exerciseId!;
  return { s, id, roleId, exerciseId };
}

const active = (s: DemoState, exerciseId: string) =>
  d.getEvaluationState(s).bidExercises.find((b) => b.id === exerciseId)!.nominees.filter((n) => n.status !== 'replaced');

function submit(p: ReturnType<typeof confirmed>) {
  let s = must(d.prepareSubmission(p.s, 'bidder', p.id)).nextState;
  const staged = active(s, p.exerciseId)[0];
  s = must(d.submitBidExercise(s, 'bidder', p.exerciseId, true)).nextState;
  const submission = d.getEvaluationState(s).submissions.find((x) => x.sourceExerciseId === p.exerciseId)!;
  return { staged, submission, nominee: submission.nominees[0] };
}

/** What the buyer is told when it receives no Work Passport evidence. */
function assertNoPassportClaim(r: ReturnType<typeof submit>) {
  assert.equal(r.staged.hasWorkPassport, false);
  assert.equal(r.staged.personId, undefined);
  assert.equal(r.nominee.hasWorkPassport, false);
  assert.equal(r.submission.snapshot.items.length, 0);
  assert.match(r.nominee.evidenceScopeNote!, /No Work Passport evidence/);
  assert.doesNotMatch(r.nominee.evidenceScopeNote!, /Authorised|supplied by bidder/);
  assert.doesNotMatch(JSON.stringify(r.submission), /Umoja Health Network/);
}

test('CORR-J: public authorised records are cited to the buyer and received', () => {
  const r = submit(confirmed('olivier'));
  assert.equal(r.nominee.hasWorkPassport, true);
  assert.equal(r.nominee.personId, 'olivier');
  assert.ok(r.submission.snapshot.items.length > 0);
});

test('CORR-J: a passport shared only with the firm is not presented to the buyer as evidence', () => {
  const made = withDraft(d.createInitialDemoState());
  const s = claimFirmOnly(made.s, made.draftId);
  assertNoPassportClaim(submit(confirmed(made.draftId, s)));
});

test('CORR-J: an unclaimed CV draft is named without any passport or evidence claim', () => {
  const made = withDraft(d.createInitialDemoState());
  assertNoPassportClaim(submit(confirmed(made.draftId, made.s)));
});

test('CORR-J: records the holder shared with the buyer are cited and received', () => {
  const made = withDraft(d.createInitialDemoState());
  let s = claimFirmOnly(made.s, made.draftId);
  const evaluation = d.getEvaluationState(s);
  s = {
    ...s,
    evaluation: {
      ...evaluation,
      candidateShares: [...evaluation.candidateShares, {
        id: 'share-buyer-test', assignmentId: BUYER_ASG, personId: made.draftId,
        recordIds: s.workRecords.filter((r) => r.ownerId === made.draftId).map((r) => r.id), credentialIds: [],
        status: 'granted', requestedAt: s.currentReferenceDate, respondedAt: s.currentReferenceDate,
        requestedByPersonId: 'buyer', purposeEn: 'Test grant', purposeFr: 'Test',
      }],
    },
  };
  const r = submit(confirmed(made.draftId, s));
  assert.equal(r.nominee.hasWorkPassport, true);
  assert.equal(r.nominee.personId, made.draftId);
  assert.ok(r.submission.snapshot.items.length > 0);
});

test('CORR-J: a public passport with nothing the buyer may read is not cited', () => {
  let s = d.createInitialDemoState();
  s = {
    ...s,
    workRecords: s.workRecords.map((r) => (r.ownerId === 'olivier' ? { ...r, visibility: 'private' as const } : r)),
    credentials: s.credentials.map((c) => (c.ownerId === 'olivier' ? { ...c, visibility: 'private' as const } : c)),
  };
  const r = submit(confirmed('olivier', s));
  assert.equal(r.nominee.hasWorkPassport, false);
  assert.equal(r.submission.snapshot.items.length, 0);
});

test('CORR-J: evidence withdrawn after staging stops the submission', () => {
  const p = confirmed('olivier');
  let s = must(d.prepareSubmission(p.s, 'bidder', p.id)).nextState;
  s = { ...s, passports: s.passports.map((x) => (x.ownerId === 'olivier' ? { ...x, visibility: 'private' as const } : x)) };
  assert.equal(d.submitBidExercise(s, 'bidder', p.exerciseId, true).error, 'nominees_not_confirmed');
});

test('CORR: preparing a submission reports what it added and removed', () => {
  const p = confirmed('olivier');
  const first = must(d.prepareSubmission(p.s, 'bidder', p.id));
  // The seeded draft already names someone who is not confirmed, and they come out.
  assert.deepEqual(first.data, { added: 1, removed: 1, updated: 0 });
  assert.deepEqual(must(d.prepareSubmission(first.nextState, 'bidder', p.id)).data, { added: 0, removed: 0, updated: 0 });
  const e = d.listEngagements(first.nextState, 'bidder', FIRM).at(-1)!;
  // The candidate becomes unavailable, so preparing again only takes them out.
  const declined = must(d.recordResponse(first.nextState, 'bidder', e.id, 'unavailable', 'Withdrew')).nextState;
  const removal = must(d.prepareSubmission(declined, 'bidder', p.id));
  assert.deepEqual(removal.data, { added: 0, removed: 1, updated: 0 });
  assert.equal(active(removal.nextState, p.exerciseId).length, 0);
});

const found = (s: DemoState, filters: d.SearchFilters) => d.searchWorkPassports(s, 'bidder', FIRM, { filters }).map((m) => m.personId as string);

test('CORR-E: sector, organisation, position and country of assignment filter on the records themselves', () => {
  const s = d.createInitialDemoState();
  assert.deepEqual(found(s, { sector: 'information design' }), ['kevin']);
  assert.deepEqual(found(s, { organisation: 'umoja health' }), ['olivier']);
  assert.deepEqual(found(s, { position: 'logistics coordinator' }), ['esther']);
  // Aline lives in Burundi and has one assignment recorded in Rwanda.
  assert.ok(found(s, { workCountry: 'Rwanda' }).includes('aline'));
  assert.ok(!found(s, { workCountry: 'Rwanda' }).includes('olivier'));
});

test('CORR-E: a CV that states no country of assignment does not match one', () => {
  const made = withDraft(d.createInitialDemoState());
  const country = d.parseCv(d.SAMPLE_BID_CVS[0].text).country || 'Rwanda';
  assert.ok(!found(made.s, { workCountry: country }).includes(made.draftId));
  assert.ok(found(made.s, { organisation: 'a' }).includes(made.draftId));
});

/** The consulting example, built with the same commands the screens use. */
function consulting() {
  const made = must(d.createIndependentAssignment(d.createInitialDemoState(), 'bidder', { orgId: FIRM, title: 'Industrial park access works', clientName: 'Synthetic Development Authority', deadline: '2027-02-15' }));
  const id = (made.data as { assignmentId: string }).assignmentId;
  const tor = d.TEAM_SAMPLE_TORS.find((t) => t.id === 'consulting')!;
  const attached = must(d.addManualDocumentText(made.nextState, 'bidder', id, { name: tor.name, category: 'tor', text: tor.text }));
  const docId = d.findAssignment(attached.nextState, id)!.sourceDocuments!.at(-1)!.id;
  let s = must(d.draftTeamRequirements(attached.nextState, 'bidder', id, [docId])).nextState;
  s = must(d.approveTeamRequirements(s, 'bidder', id, { complianceOnly: true, amendmentReason: '' })).nextState;
  const ids: Record<string, Id> = {};
  for (const cv of d.SAMPLE_BID_CVS.filter((c) => ['team-lead', 'civil', 'civil-junior', 'environment'].includes(c.id))) {
    const { notInterpreted, ...profile } = d.parseCv(cv.text);
    const res = must(d.saveCvDraft(s, 'bidder', FIRM, { profile, notInterpreted, sourceFile: cv.fileName }));
    s = res.nextState;
    ids[cv.id] = (res.data as { draftId: Id }).draftId;
  }
  const roles = d.getActiveRubric(d.findAssignment(s, id)!)!.roles;
  const match = (title: RegExp) => {
    const role = roles.find((r) => title.test(r.titleEn))!;
    return d.searchWorkPassports(s, 'bidder', FIRM, { assignmentId: id, criteria: d.roleCriteria(s, id, role.id) });
  };
  return { s, id, ids, roles, match };
}

test('CORR-L: the synthetic consulting TOR yields four roles with requirements', () => {
  const c = consulting();
  assert.deepEqual(c.roles.map((r) => r.titleEn), ['Team Leader', 'Civil Infrastructure Engineer', 'Environmental Specialist', 'Stakeholder Engagement Specialist']);
});

test('CORR-D/E: different roles give different results, separating unmet from missing', () => {
  const c = consulting();
  const of = (list: d.CandidateMatch[], cv: string) => list.find((m) => m.personId === c.ids[cv])!;
  const civil = c.match(/Civil/);
  const environment = c.match(/Environmental/);
  assert.equal(civil[0].personId, c.ids.civil);
  assert.equal(of(civil, 'civil').summary.mandatoryNotMet, 0);
  assert.equal(of(civil, 'civil').summary.missing, 0);
  assert.ok(of(civil, 'civil-junior').summary.mandatoryNotMet > 0);
  assert.ok(of(environment, 'environment').summary.missing > 0);
  assert.equal(of(environment, 'environment').summary.mandatoryNotMet, 0);
  assert.notDeepEqual(civil.map((m) => m.personId), environment.map((m) => m.personId));
});

test('CORR preview: the loaded example has reviewed assessments, a confirmed member and a report, once', () => {
  const made = must(d.loadConsultingExample(d.createInitialDemoState(), 'bidder', FIRM));
  const s = made.nextState;
  const id = (made.data as { assignmentId: string }).assignmentId;
  const plan = d.teamPlan(s, 'bidder', id);
  const civil = plan.find((r) => /Civil/.test(r.role.titleEn))!;
  assert.equal(civil.candidates.length, 2);
  assert.ok(civil.confirmed);
  assert.equal(civil.confirmed!.reviewed, true);
  assert.ok(plan.some((r) => !r.confirmed));
  assert.equal(d.listReports(s, 'bidder', FIRM, id).length, 1);
  assert.equal(d.loadConsultingExample(s, 'bidder', FIRM).error, 'example_already_loaded');
  assert.equal(d.loadConsultingExample(d.createInitialDemoState(), 'member-801', FIRM).error, 'institutional_permission_required');
});

const standings = (s: DemoState, p: ReturnType<typeof confirmed>, who: Id = 'bidder') => d.nomineeStandings(s, who, p.id);
const stagedId = (s: DemoState, p: ReturnType<typeof confirmed>) => active(s, p.exerciseId)[0].id;

test('R2-1: a submitted nominee is never relabelled as unconfirmed by a later change', () => {
  const p = confirmed('olivier');
  let s = must(d.prepareSubmission(p.s, 'bidder', p.id)).nextState;
  const id = stagedId(s, p);
  assert.equal(standings(s, p)![id], 'confirmed');
  s = d.syncSubmittedStage(must(d.submitBidExercise(s, 'bidder', p.exerciseId, true)).nextState);
  const e = d.listEngagements(s, 'bidder', FIRM).at(-1)!;
  s = must(d.recordResponse(s, 'bidder', e.id, 'unavailable', 'Later change')).nextState;
  assert.equal(standings(s, p)![id], 'submitted');
});

test('R2-2: without access to assessments no standing is claimed either way', () => {
  const p = confirmed('olivier');
  let s = must(d.prepareSubmission(p.s, 'bidder', p.id)).nextState;
  s = must(d.addInvitation(s, 'bidder', FIRM, { name: 'Divine Staff', roleTitle: 'Writer', permissions: ['bid.prepare'] })).nextState;
  const accepted = d.acceptInvitation(s, s.orgInvitations![0].reference, { email: 'divine@example.com', password: PASS });
  s = must(accepted).nextState;
  assert.equal(standings(s, p, accepted.personId as Id), undefined);
});

test('R2-3: confirmation is matched on role and person, not on a name', () => {
  const p = confirmed('olivier');
  let s = must(d.prepareSubmission(p.s, 'bidder', p.id)).nextState;
  const staged = active(s, p.exerciseId)[0];
  const evaluation = d.getEvaluationState(s);
  const copies = [
    { ...staged, id: 'other-role', roleId: 'some-other-role' },
    { ...staged, id: 'namesake', personId: undefined, hasWorkPassport: false },
  ];
  s = { ...s, evaluation: { ...evaluation, bidExercises: evaluation.bidExercises.map((b) => (b.id === p.exerciseId ? { ...b, nominees: [...b.nominees, ...copies] } : b)) } };
  const out = standings(s, p)!;
  assert.equal(out[staged.id], 'confirmed');
  assert.equal(out['other-role'], 'earlier');
  assert.equal(out.namesake, 'earlier');
});

test('R2-9: a candidate who claimed their passport is filtered on their records again', () => {
  const made = withDraft(d.createInitialDemoState());
  const s = claimFirmOnly(made.s, made.draftId);
  const country = s.workRecords.find((r) => r.ownerId === made.draftId)!.versions.at(-1)!.country;
  assert.ok(found(s, { workCountry: country }).includes(made.draftId));
});

test('R2-10: re-staging the same person is reported as an update, not an addition and a removal', () => {
  const p = confirmed('olivier');
  const s = must(d.prepareSubmission(p.s, 'bidder', p.id)).nextState;
  const evaluation = d.getEvaluationState(s);
  // The draft names the same person the old way, without their Work Passport.
  const reworded = { ...s, evaluation: { ...evaluation, bidExercises: evaluation.bidExercises.map((e) => (e.id === p.exerciseId ? { ...e, nominees: e.nominees.map((n) => (n.personId === 'olivier' ? { ...n, personId: undefined, hasWorkPassport: false } : n)) } : e)) } };
  assert.deepEqual(must(d.prepareSubmission(reworded, 'bidder', p.id)).data, { added: 0, removed: 0, updated: 1 });
});

test('R2-N1: duplicate entries for one person never produce a negative or invented count', () => {
  const p = confirmed('olivier');
  const s = must(d.prepareSubmission(p.s, 'bidder', p.id)).nextState;
  const staged = active(s, p.exerciseId)[0];
  const evaluation = d.getEvaluationState(s);
  const old = (id: string) => ({ ...staged, id, personId: undefined, hasWorkPassport: false });
  const draft = (nominees: (rest: typeof staged[]) => typeof staged[]) => ({ ...s, evaluation: { ...evaluation, bidExercises: evaluation.bidExercises.map((e) => (e.id === p.exerciseId ? { ...e, nominees: nominees(e.nominees) } : e)) } });
  // Two old entries, no correct one: one is updated, the spare one is removed.
  const two = draft((all) => [...all.filter((n) => n.id !== staged.id), old('old-1'), old('old-2')]);
  assert.deepEqual(must(d.prepareSubmission(two, 'bidder', p.id)).data, { added: 0, removed: 1, updated: 1 });
  // The correct entry plus a stale one: only a removal happened.
  const extra = draft((all) => [...all, old('old-1')]);
  assert.deepEqual(must(d.prepareSubmission(extra, 'bidder', p.id)).data, { added: 0, removed: 1, updated: 0 });
});
