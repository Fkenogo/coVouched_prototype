import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WorkRecordInput,
  addWorkRecord,
  calculateExperience,
  calculateQualifyingMonths,
  completePartnerCandidateClaim,
  createInitialDemoState,
  getActiveVersion,
  issueOrgRecordOffer,
  projectPublicPassport,
  stageSyntheticPartnerBatch,
  updatePartnerDraftRecord,
  editWorkRecord,
  validateWorkRecordInput,
} from '../index';
import { experienceText } from '../../i18n/passportRefine';

const REF = '2026-12-19';
const input = (patch: Partial<WorkRecordInput> = {}): WorkRecordInput => ({
  engagementType: 'employment', organisationName: 'Synthetic Co', roleTitle: 'Coordinator', startDate: '2025-01',
  isOngoing: true, location: 'Gitega', country: 'Burundi', sector: 'Health', description: 'Synthetic duties.',
  skills: [], visibility: 'public', ...patch,
});
const add = (s: ReturnType<typeof createInitialDemoState>, patch: Partial<WorkRecordInput>) => addWorkRecord(s, 'jeanne', input(patch));
const last = (s: ReturnType<typeof createInitialDemoState>) => s.workRecords.filter((r) => r.ownerId === 'jeanne').at(-1)!;
const experience = (...patches: Partial<WorkRecordInput>[]) => {
  let s = { ...createInitialDemoState(), workRecords: [] as ReturnType<typeof createInitialDemoState>['workRecords'] };
  for (const p of patches) s = add(s, p);
  return calculateExperience(s.workRecords, REF);
};

test('an ongoing record needs only a start year and never persists an end date', () => {
  assert.equal(validateWorkRecordInput(input({ startDate: '2025', endDate: undefined })), null);
  assert.equal(validateWorkRecordInput(input({ startDate: '' })), 'validation.startDateRequired');
  const s = add(createInitialDemoState(), { endDate: '2025-06' });
  assert.equal(getActiveVersion(last(s)).endDate, undefined);
});

test('completed work needs an end year, and both transitions save correctly', () => {
  assert.equal(validateWorkRecordInput(input({ isOngoing: false })), 'validation.endDateRequired');
  assert.equal(validateWorkRecordInput(input({ isOngoing: false, endDate: '-06' })), 'validation.endDateRequired');
  let s = add(createInitialDemoState(), {});
  const id = last(s).id;
  s = editWorkRecord(s, id, input({ isOngoing: false, endDate: '2025' })).nextState;
  assert.equal(getActiveVersion(last(s)).endDate, '2025');
  assert.equal(getActiveVersion(last(s)).isOngoing, false);
  s = editWorkRecord(s, id, input({ endDate: '2025' })).nextState;
  assert.equal(getActiveVersion(last(s)).endDate, undefined);
});

test('year-only values are kept as typed', () => {
  const s = add(createInitialDemoState(), { startDate: '2019', isOngoing: false, endDate: '2021' });
  const v = getActiveVersion(last(JSON.parse(JSON.stringify(s))));
  assert.deepEqual([v.startDate, v.endDate], ['2019', '2021']);
});

test('year-only dates make the total incomplete without inventing months', () => {
  assert.deepEqual(experience({ startDate: '2019', isOngoing: false, endDate: '2021' }), { months: 0, incomplete: true });
  assert.deepEqual(experience({ startDate: '2024' }), { months: 0, incomplete: true });
  // A known start month with a year-only end counts only the month that is certain.
  assert.deepEqual(experience({ startDate: '2024-03', isOngoing: false, endDate: '2025' }), { months: 1, incomplete: true });
  assert.deepEqual(
    experience({ startDate: '2025-01', isOngoing: false, endDate: '2025-03' }, { startDate: '2020', isOngoing: false, endDate: '2021' }),
    { months: 3, incomplete: true }
  );
});

test('overlapping known periods are counted once', () => {
  assert.deepEqual(
    experience({ startDate: '2025-01', isOngoing: false, endDate: '2025-06' }, { startDate: '2025-04', isOngoing: false, endDate: '2025-08' }),
    { months: 8, incomplete: false }
  );
});

test('months after the reference date are not elapsed', () => {
  assert.equal(experience({ startDate: '2026-10' }).months, 3);
  assert.equal(experience({ startDate: '2026-11', isOngoing: false, endDate: '2027-06' }).months, 2);
  assert.deepEqual(experience({ startDate: '2027-02' }), { months: 0, incomplete: false });
  assert.deepEqual(experience({ startDate: '2028' }), { months: 0, incomplete: false });
  const s = add({ ...createInitialDemoState(), workRecords: [] }, { startDate: '2026-11', isOngoing: false, endDate: '2027-06' });
  assert.equal(calculateQualifyingMonths(s.workRecords, REF).months, 2);
});

test('qualifying months keep their rules and report year-only records', () => {
  const s = add({ ...createInitialDemoState(), workRecords: [] }, { startDate: '2019', isOngoing: false, endDate: '2021' });
  const q = calculateQualifyingMonths(s.workRecords, REF);
  assert.deepEqual([q.months, q.incomplete, q.includedRecordIds.length], [0, true, 0]);
});

test('private records affect neither the public total nor its precision', () => {
  const base = createInitialDemoState();
  const before = projectPublicPassport(base, base.passports.find((p) => p.ownerId === 'aline')!.id, 'visitor');
  const s = addWorkRecord(base, 'aline', input({ startDate: '2001', isOngoing: false, endDate: '2003', visibility: 'private' }));
  const after = projectPublicPassport(s, s.passports.find((p) => p.ownerId === 'aline')!.id, 'visitor');
  assert.ok(before.authorized && after.authorized);
  if (before.authorized && after.authorized) {
    assert.equal(after.uniqueMonths, before.uniqueMonths);
    assert.equal(after.monthsIncomplete, false);
  }
});

test('partner drafts, claims and offers never keep an end date on ongoing work and require one otherwise', () => {
  const base = createInitialDemoState();
  const draft = base.partnerDrafts.find((d) => d.id === 'draft-jeanne-primary')!;
  const rec = draft.extractedRecords[0];
  const patched = updatePartnerDraftRecord(base, draft.id, rec.tempId, { isOngoing: true, endDate: '2025-06' });
  assert.equal(patched.partnerDrafts.find((d) => d.id === draft.id)!.extractedRecords[0].endDate, undefined);
  const staged = stageSyntheticPartnerBatch(base, 'org-northfield', 'daniel', 't', true, 'n', [{ ...rec, isOngoing: false, endDate: '' }], 'none');
  assert.equal(staged.errorKey, 'validation.endDateRequired');
  const ready = { ...base, partnerDrafts: base.partnerDrafts.map((d) => (d.id === draft.id ? { ...d, invitationStatus: 'sent' as const, duplicateStatus: 'resolved_separate' as const } : d)) };
  const claim = completePartnerCandidateClaim(ready, draft.invitationToken!, 'jeanne', [{ ...rec, isOngoing: false, endDate: undefined }], 'public');
  assert.equal(claim.errorKey, 'validation.endDateRequired');
  const org = base.organisations.find((o) => o.representatives.some((r) => r.canIssueOffers) && o.claimStatus === 'approved' && !o.isPartnerWorkspace)!;
  const offer = issueOrgRecordOffer(base, { orgId: org.id, issuedByPersonId: org.representatives.find((r) => r.canIssueOffers)!.personId, recipientPersonId: 'jeanne', engagementType: 'contract', roleTitle: 'R', startDate: '2025-01', isOngoing: false, location: 'G', country: 'Burundi', sector: 'S', description: 'D', skills: [] });
  assert.equal(offer.errorKey, 'validation.endDateRequired');
});

test('duration wording discloses incomplete precision in both languages', () => {
  assert.deepEqual(experienceText(8, false, 'en'), { total: '8 months of work' });
  assert.equal(experienceText(8, true, 'en').total, 'At least 8 months of work');
  assert.equal(experienceText(0, true, 'en').total, 'Total not calculated');
  assert.match(experienceText(0, true, 'fr').note!, /année/);
  assert.equal(experienceText(0, false, 'en').total, '0 months of work');
});
