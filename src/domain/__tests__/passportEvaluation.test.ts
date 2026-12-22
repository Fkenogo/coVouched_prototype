import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialDemoState } from '../index';
import {
  captureInstitutionalSnapshot,
  detectShortlistEvidenceChanges,
  getShortlistProbe,
  suggestEvidenceMatch,
  getEvaluationState,
  revokeCandidateShare,
  suggestShortlistCriterion,
} from '../evaluation';
import { addInstitutionalShortlistCandidate, getInstitutionalEvidenceReview, getInstitutionalMatrix, searchInstitutionalCandidates } from '../institutional';
import type { DemoState, DraftQualification, WorkRecord } from '../types';
import type { RubricCriterion } from '../evaluationTypes';

const REF = '2026-12-19';

const qualification = (patch: Partial<DraftQualification> = {}): DraftQualification => ({
  id: 'q-logistics', kind: 'degree', institutionName: 'Synthetic University', title: 'Master of Logistics', field: 'Logistics',
  startDate: '2018-09', endDate: '2020-07', startMonthUnknown: false, endMonthUnknown: false, skills: [],
  status: 'completed', visibility: 'public', ...patch,
});

const record = (id: string, patch: Record<string, unknown> = {}): WorkRecord => ({
  id, ownerId: 'jeanne', visibility: 'public', activeVersionId: `${id}-v1`, sharedWithOrgIds: [], sourceOrigin: 'manual',
  versions: [{
    versionId: `${id}-v1`, versionNumber: 1, engagementType: 'employment', organisationName: 'Synthetic Co',
    roleTitle: 'Coordinator', startDate: '2025-01', endDate: '2025-12', isOngoing: false, location: '', country: 'Burundi',
    sector: 'Health', description: 'Synthetic duties.', skills: [], createdAt: REF, ...patch,
  }],
});

/** A guided passport for the registrant, published publicly unless said otherwise. */
function guided(
  qualifications: DraftQualification[],
  records: WorkRecord[] = [],
  visibility: 'public' | 'private' = 'public'
): DemoState {
  const s = createInitialDemoState();
  return {
    ...s,
    passports: [...s.passports.filter((p) => p.ownerId !== 'jeanne'), { id: 'pp-jeanne', ownerId: 'jeanne', status: 'active', visibility } as DemoState['passports'][number]],
    workRecords: [...s.workRecords.filter((r) => r.ownerId !== 'jeanne'), ...records],
    passportDraft: {
      ownerId: 'jeanne', qualifications, evidence: [], certificateReviews: [], languages: [], skills: [], hiddenItems: [], profile: {},
      fields: { headline: 'public', location: 'public', summary: 'public', skills: 'public' },
    } as unknown as DemoState['passportDraft'],
  };
}

const assignment = (s: DemoState) => getEvaluationState(s).assignments[0];
const criterion = (patch: Partial<RubricCriterion>): RubricCriterion => ({
  id: 'c-test', roleId: assignment(createInitialDemoState()).rubricVersions[0].roles[0].id, category: 'qualification',
  mandatory: true, titleEn: 'Test', titleFr: 'Test', relevanceKeywords: ['logistics'], ...patch,
} as RubricCriterion);

function suggest(s: DemoState, c: RubricCriterion) {
  const a = assignment(s);
  const snapshot = captureInstitutionalSnapshot(s, a.id, 'jeanne', a.rubricVersions[0].id);
  const entry = {
    id: 'sl', assignmentId: a.id, roleId: c.roleId, personId: 'jeanne' as const, addedByPersonId: 'daniel' as const,
    addedAt: REF, status: 'shortlisted' as const, snapshot, snapshotHistory: [], evidenceDecisions: [],
  };
  const { submission, nominee } = getShortlistProbe(s, a, entry);
  return { ...suggestEvidenceMatch(s, submission, nominee, c), snapshot, entry };
}

const ids = (s: DemoState) =>
  captureInstitutionalSnapshot(s, assignment(s).id, 'jeanne', 'r').items.map((i) => i.refId);

test('a public guided qualification reaches the evaluation snapshot once', () => {
  assert.deepEqual(ids(guided([qualification()])).filter((i) => i === 'q-logistics'), ['q-logistics']);
});

test('private qualifications, and anything on a private passport, stay out', () => {
  assert.ok(!ids(guided([qualification({ visibility: 'private' })])).includes('q-logistics'));
  assert.deepEqual(ids(guided([qualification()], [record('r1')], 'private')), []);
  const s = guided([], [], 'private');
  s.credentials = [...s.credentials, { id: 'cred-j', ownerId: 'jeanne', title: 'Master of Logistics', issuerName: 'X', issuedDate: '2020-01', authenticity: 'issuer_signed', validity: 'current', visibility: 'public' }];
  assert.deepEqual(ids(s), []);
});

test('an unrelated certificate does not meet a qualification criterion', () => {
  const r = suggest(guided([qualification({ id: 'q-art', kind: 'certificate', title: 'Watercolour painting', field: 'Art' })]), criterion({}));
  assert.equal(r.suggestedStatus, 'not_evidenced');
});

test('a self-declared relevant qualification is pending verification, not met', () => {
  const r = suggest(guided([qualification()]), criterion({}));
  assert.equal(r.suggestedStatus, 'pending_verification');
  assert.equal(r.confidence, 'self_declared');
});

test('a qualification still in progress does not count as held', () => {
  const r = suggest(guided([qualification({ status: 'in_progress', endDate: '' })]), criterion({}));
  assert.equal(r.suggestedStatus, 'not_evidenced');
});

const general = criterion({ category: 'general_experience', minimumThresholdMonths: 24 });

test('year-only dates that could cross the threshold are pending verification', () => {
  const r = suggest(guided([], [record('r1', { startDate: '2022', endDate: '2025' })]), general);
  assert.equal(r.suggestedStatus, 'pending_verification');
});

test('year-only dates that could never reach the threshold are an actual shortfall', () => {
  const r = suggest(guided([], [record('r1', { startDate: '2025', endDate: '2025' })]), general);
  assert.equal(r.suggestedStatus, 'partly_met');
});

test('an unrelated confirmed job does not make a self-declared total confirmed', () => {
  const s = guided([], [record('r1', { startDate: '2022-01', endDate: '2025-12' }), record('r2', { startDate: '2021-01', endDate: '2021-02' })]);
  s.attestations = [...s.attestations, { id: 'att-r2', recordId: 'r2', versionId: 'r2-v1', type: 'organisation', status: 'confirmed', createdAt: REF } as unknown as DemoState['attestations'][number]];
  assert.equal(suggest(s, general).confidence, 'self_declared');
});

test('a relevant degree is not evidence of project leadership', () => {
  const r = suggest(guided([qualification()]), criterion({ category: 'specific_experience', relevanceKeywords: ['logistics'] }));
  assert.equal(r.suggestedStatus, 'not_evidenced');
});

test('withdrawing visibility is reported as a change and the captured snapshot is untouched', () => {
  const s = guided([qualification()], [record('r1')]);
  const { entry } = suggest(s, general);
  assert.deepEqual(detectShortlistEvidenceChanges(s, entry), []);
  const hidden = guided([qualification({ visibility: 'private' })], [{ ...record('r1'), visibility: 'private' }]);
  assert.deepEqual(detectShortlistEvidenceChanges(hidden, entry).map((c) => c.key.split(':')[2]).sort(), ['q-logistics', 'r1']);
  assert.equal(entry.snapshot.items.length, 2);
});

test('minimum experience keeps uncertain candidates unless documented-only is chosen', () => {
  const s = guided([qualification()], [record('r1', { startDate: '2015', endDate: '2025' })]);
  const a = { id: 'asg-cedar-hr-001' };
  const search = (extra: object) => {
    const r = searchInstitutionalCandidates(s, 'hr', a.id, { minRelevantMonths: 24, ...extra });
    assert.ok(r.authorized);
    return r;
  };
  const open = search({});
  const found = open.candidates.find((c) => c.personId === 'jeanne')!;
  assert.equal(found.experienceUncertain, true);
  assert.ok(found.qualificationTitles.includes('Master of Logistics'));
  const strict = search({ documentedExperienceOnly: true });
  assert.ok(!strict.candidates.some((c) => c.personId === 'jeanne'));
  assert.deepEqual(strict.excluded.filter((e) => e.personId === 'jeanne').map((e) => [e.documentedMonths, e.maximumMonths]), [[0, 132]]);
});

test('the person can withdraw a share; the record stops reaching the assignment and only they can do it', () => {
  const s = guided([], [{ ...record('r1'), visibility: 'private' }]);
  const a = assignment(s);
  const evaluation = getEvaluationState(s);
  s.evaluation = { ...evaluation, candidateShares: [...evaluation.candidateShares, {
    id: 'share-1', assignmentId: a.id, personId: 'jeanne', recordIds: ['r1'], credentialIds: [], status: 'granted',
    requestedAt: REF, purposeEn: 'Synthetic', purposeFr: 'Synthétique',
  }] };
  assert.ok(captureInstitutionalSnapshot(s, a.id, 'jeanne', 'r').items.some((i) => i.refId === 'r1'));
  assert.ok(!captureInstitutionalSnapshot(s, 'asg-cedar-hr-001', 'jeanne', 'r').items.some((i) => i.refId === 'r1'));
  assert.equal(revokeCandidateShare(s, 'daniel', 'share-1').error, 'share_not_authorized');
  const revoked = revokeCandidateShare(s, 'jeanne', 'share-1');
  assert.equal(revoked.error, undefined);
  assert.deepEqual(captureInstitutionalSnapshot(revoked.nextState, a.id, 'jeanne', 'r').items, []);
});

test('the demonstration assignment shows each evidence outcome without seeding a decision', () => {
  const s = guided(
    [qualification({ title: 'Bachelor of Communications', field: 'Communications' })],
    [record('r1', { startDate: '2022', endDate: '2025', roleTitle: 'Communications officer' })]
  );
  const a = getEvaluationState(s).assignments.find((x) => x.id === 'asg-cedar-ev-demo')!;
  const rubric = a.rubricVersions[0];
  assert.deepEqual(a.shortlist, []);
  const statuses = (personId: 'jeanne' | 'grace' | 'aline') => {
    const added = addInstitutionalShortlistCandidate(s, 'hr', a.id, rubric.roles[0].id, personId);
    assert.equal(added.error, undefined);
    const x = getEvaluationState(added.nextState).assignments.find((y) => y.id === a.id)!;
    return Object.fromEntries(rubric.criteria.map((c) => [c.id, suggestShortlistCriterion(added.nextState, x, x.shortlist![0], c).suggestedStatus]));
  };
  assert.deepEqual(
    [statuses('jeanne')['c-ev-qual'], statuses('jeanne')['c-ev-reg'], statuses('jeanne')['c-ev-gen']],
    ['pending_verification', 'not_evidenced', 'pending_verification']
  );
  assert.equal(statuses('grace')['c-ev-reg'], 'pending_verification');
  assert.equal(statuses('aline')['c-ev-qual'], 'met');
  assert.equal(statuses('aline')['c-ev-gen'], 'partly_met');
  assert.equal(addInstitutionalShortlistCandidate(s, 'daniel', a.id, rubric.roles[0].id, 'aline').error, 'institutional_permission_required');
});

test('evidence review lists a qualification once, flags incomplete months and does not call it a registration', () => {
  let s = guided([qualification({ title: 'Bachelor of Communications', field: 'Communications' })], [record('r1', { startDate: '2022', endDate: '2025' })]);
  s = addInstitutionalShortlistCandidate(s, 'hr', 'asg-cedar-ev-demo', 'role-hr-comms', 'jeanne').nextState;
  const entry = getEvaluationState(s).assignments.find((x) => x.id === 'asg-cedar-ev-demo')!.shortlist![0];
  const review = getInstitutionalEvidenceReview(s, 'hr', 'asg-cedar-ev-demo', { entryId: entry.id, personId: 'jeanne' });
  assert.ok(review.authorized);
  const qual = review.criteria[0];
  assert.equal(qual.evidenceRefs.filter((r) => r.refId === 'q-logistics').length, 1);
  assert.equal(qual.qualifyingMonthsIncomplete, true);
  const matrix = getInstitutionalMatrix(s, 'hr', 'asg-cedar-ev-demo');
  assert.ok(matrix.authorized);
  assert.equal(matrix.rows.find((r) => r.personId === 'jeanne')!.evidenceStatus, 'self_declared');
});

test('a French-titled qualification is matched, and an unmatched one is left to the reviewer', () => {
  const rubric = getEvaluationState(createInitialDemoState()).assignments.find((x) => x.id === 'asg-cedar-ev-demo')!.rubricVersions[0];
  const degree = rubric.criteria.find((c) => c.id === 'c-ev-qual')!;
  const fr = suggest(guided([qualification({ title: 'Licence en santé publique', field: 'Santé publique' })]), degree);
  assert.equal(fr.suggestedStatus, 'pending_verification');
  const other = suggest(guided([qualification({ title: 'Licence en droit', field: 'Droit' })]), degree);
  assert.match(other.gapsEn[0], /could not be matched/);
});
