import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../index';
import { listedPerson } from '../passportPublic';
import { nomineeRefused } from '../evaluation';
import type { DemoState } from '../index';

const work = (o: Record<string, unknown> = {}) =>
  ({ engagementType: 'employment', organisationName: 'Probe Org', roleTitle: 'Officer', country: 'Burundi', location: 'Bujumbura', sector: 'Services', startDate: '2015-01', endDate: '2022-01', isOngoing: false, description: 'Office work', skills: ['Procurement'], contributionRole: 'advisor', contributionDescription: 'first', ...o }) as any;

function registrant(): DemoState {
  const r = d.registerDemoAccount(d.createInitialDemoState(), { fullName: 'Probe Person', email: 'probe@example.test', password: 'Probe-Pass-1234!', confirmPassword: 'Probe-Pass-1234!' } as any);
  if (!('nextState' in r)) return assert.fail('registration failed');
  return d.ensurePassportDraft(d.startWorkPassport((r as { nextState: DemoState }).nextState));
}
const profile = { headline: 'SECRET HEADLINE', country: 'Burundi', city: 'Bujumbura', summary: 'unreviewed summary' } as any;

function published(): DemoState {
  let s = d.addDraftWorkRecord(registrant(), 'jeanne', work()).nextState;
  s = d.setFieldVisibility(d.updateDraftProfile(s, profile), 'headline', 'private');
  const result = d.publishCreatedPassport(s);
  assert.ok(result.ok);
  return result.ok ? result.nextState : s;
}
function teamFor(state: DemoState) {
  const res = d.createTeamEvaluation(state, 'buyer', { orgId: 'org-glpa', workspaceType: 'procurement', title: 'Corrections' });
  assert.equal(res.error, undefined);
  return { state: res.nextState, id: (res.data as { assignmentId: string }).assignmentId };
}

test('changed skills or sector make a captured record stale and hold approval', () => {
  const s = d.withSeededTeamEvaluation(d.createInitialDemoState());
  const asg = s.evaluation!.assignments.find((a) => a.externalReference === d.SEEDED_TEAM_REFERENCE)!;
  const run = asg.teamEvaluations!.find((r) => r.snapshot.items.some((i) => i.evidenceType === 'work_passport_record'))!;
  const item = run.snapshot.items.find((i) => i.evidenceType === 'work_passport_record')!;
  const role = asg.teamEvaluations!.length ? asg.rubricVersions.at(-1)!.roles[0].id : '';
  const edit = (patch: object) => ({ ...s, workRecords: s.workRecords.map((r) => (r.id === item.refId ? { ...r, versions: r.versions.map((v) => ({ ...v, ...patch })) } : r)) });
  const found = (state: DemoState) => d.detectChangesInSnapshot(state, { ...run.snapshot, items: [item] }, asg.id, role).filter((c) => c.recordId === item.refId);
  const before = found(s).length;
  for (const patch of [{ skills: ['Something else'] }, { sector: 'Elsewhere' }]) {
    const changes = found(edit(patch));
    assert.equal(changes.length, before + 1);
    assert.equal(changes.at(-1)!.holdsApproval, true);
  }
});

test('editing a draft record keeps the new contribution role and description', () => {
  let s = d.addDraftWorkRecord(registrant(), 'jeanne', work()).nextState;
  const id = s.workRecords.filter((r) => r.ownerId === 'jeanne').at(-1)!.id;
  s = d.updateDraftWorkRecord(s, id, work({ contributionRole: 'lead', contributionDescription: 'second' })).nextState;
  const v = d.getActiveVersion(s.workRecords.find((r) => r.id === id)!);
  assert.deepEqual([v.contributionRole, v.contributionDescription], ['lead', 'second']);
  s = d.updateDraftWorkRecord(s, id, work({ contributionRole: undefined, contributionDescription: '' })).nextState;
  const cleared = d.getActiveVersion(s.workRecords.find((r) => r.id === id)!);
  assert.deepEqual([cleared.contributionRole, cleared.contributionDescription], [undefined, undefined]);
});

test('candidate search hides a private headline, and a private passport keeps only the name', () => {
  const t = teamFor(published());
  const hit = d.findTeamCandidates(t.state, 'buyer', t.id, 'Probe');
  assert.deepEqual(hit.map((x) => x.headline), ['']);
  const gone = { ...t.state, passports: t.state.passports.map((p) => (p.ownerId === 'jeanne' ? { ...p, visibility: 'private' as const } : p)) };
  const shown = listedPerson(gone, gone.people.jeanne);
  assert.deepEqual([shown.fullName, shown.headlineEn, shown.city, shown.country], ['Probe Person', '', '', '']);
});

test('a replacement registrant inherits no permission or evaluation grant', () => {
  const t = teamFor(published());
  let s = d.setEvaluationPermission(t.state, 'jeanne', true).nextState;
  s = d.requestPassportAccess(s, 'buyer', t.id, 'jeanne').nextState;
  const after = d.resetRegistrantSlot(s);
  assert.equal((after.evaluationPermissions ?? []).some((p) => p.personId === 'jeanne'), false);
  assert.equal(after.evaluation!.candidateShares.some((x) => x.personId === 'jeanne'), false);
});

test('claiming an invitation mid-creation publishes none of the unreviewed draft', () => {
  let s = d.updateDraftProfile(registrant(), profile);
  const draft = s.partnerDrafts.find((x) => x.intendedPersonId === 'jeanne')!;
  s = { ...s, partnerDrafts: s.partnerDrafts.map((x) => (x.id === draft.id ? { ...x, invitationStatus: 'sent' as const, duplicateStatus: 'none' as const } : x)), partnerBatches: s.partnerBatches.map((b) => (b.id === draft.batchId ? { ...b, consentConfirmed: true } : b)) };
  const claimed = d.completePartnerCandidateClaim(s, draft.invitationToken!, 'jeanne', draft.extractedRecords, 'public');
  assert.equal(claimed.errorKey, undefined);
  const seen = d.publicPerson(claimed.nextState, claimed.nextState.people.jeanne);
  assert.deepEqual([seen.headlineEn, seen.city, seen.bioEn], ['', '', '']);
});

test('only a named pending or declined request blocks a submitted nominee', () => {
  const t = teamFor(createState());
  const share = (status: string, holderSelects = false, roleId = 'r1') => ({ id: `${status}-${holderSelects}`, assignmentId: t.id, personId: 'aline', roleId, status, holderSelects, requestedAt: '2026-12-19', recordIds: [], credentialIds: [] }) as any;
  const withShares = (...shares: any[]) => ({ ...t.state, evaluation: { ...t.state.evaluation!, candidateShares: shares } });
  const blocked = (s: DemoState, role = 'r1') => nomineeRefused(s, t.id, 'aline', role);
  assert.equal(blocked(withShares()), false);
  assert.equal(blocked(withShares(share('requested'))), true);
  assert.equal(blocked(withShares(share('declined'))), true);
  assert.equal(blocked(withShares(share('declined')), 'r2'), false);
  assert.equal(blocked(withShares(share('granted'), share('requested'))), false);
  assert.equal(blocked(withShares(share('requested', true))), false);
  assert.equal(blocked(withShares(share('revoked'), share('requested'))), true);
});
function createState() {
  return d.createInitialDemoState();
}

test('the older CSV export neutralises formulas', () => {
  const s = d.createInitialDemoState();
  const evaluation = s.evaluation!;
  const report = evaluation.reports[0];
  assert.ok(report, 'a seeded report');
  const edited = {
    ...s,
    evaluation: {
      ...evaluation,
      reports: evaluation.reports.map((r) => (r.id === report.id ? { ...r, status: 'approved' as const } : r)),
      assignments: evaluation.assignments.map((a) => ({ ...a, titleEn: '=HYPERLINK("x")' })),
    },
  };
  const results = (Object.keys(s.people) as (keyof typeof s.people)[]).map((p) => d.exportEvaluationReport(edited, p, report.id, 'csv'));
  const exported = results.find((r) => r.ok);
  assert.ok(exported, 'somebody can export it');
  const unsafe = exported.content!.split('\n').filter((l) => /(^|,)"?[=@]/.test(l));
  assert.deepEqual(unsafe, []);
  assert.match(exported.content!, /'[=@]/);
});

test('a second claim does not re-hide a published passport, and a replaced registrant cannot claim the old invitation', () => {
  const s = published();
  const invite = s.partnerDrafts.find((x) => x.intendedPersonId === 'jeanne')!;
  const ready = {
    ...s,
    partnerDrafts: s.partnerDrafts.map((x) => (x.id === invite.id ? { ...x, invitationStatus: 'sent' as const, duplicateStatus: 'none' as const, invitationToken: 'TOKEN-OLD' } : x)),
    partnerBatches: s.partnerBatches.map((b) => (b.id === invite.batchId ? { ...b, consentConfirmed: true } : b)),
  };
  const unclaimedDraft = { ...ready, passportDraft: { ...ready.passportDraft!, activatedAs: undefined } };
  const claimed = d.completePartnerCandidateClaim(unclaimedDraft, 'TOKEN-OLD', 'jeanne', invite.extractedRecords, 'public');
  assert.equal(claimed.errorKey, undefined);
  const before = ready.workRecords.filter((r) => r.ownerId === 'jeanne');
  assert.ok(before.length && before.every((r) => r.visibility === 'public'));
  assert.ok(before.every((r) => claimed.nextState.workRecords.find((x) => x.id === r.id)!.visibility === 'public'));
  assert.deepEqual(claimed.nextState.passportDraft!.fields, ready.passportDraft!.fields);
  assert.equal(d.resetRegistrantSlot(ready).partnerDrafts.some((x) => x.invitationToken === 'TOKEN-OLD'), false);
});
