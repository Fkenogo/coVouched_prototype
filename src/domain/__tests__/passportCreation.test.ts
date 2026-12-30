import test from 'node:test';
import assert from 'node:assert/strict';
import { connectionOverview } from '../personalWorkspace';
import {
  addDraftSkill,
  addDraftWorkRecord,
  associateStandaloneSkill,
  calculateUniqueElapsedMonths,
  publicSkills,
  validateWorkRecordInput,
  addEvidence,
  addLanguage,
  addQualification,
  certificateReviewOrganisations,
  certificatesSharedWith,
  createInitialDemoState,
  endsBeforeStart,
  ensurePassportDraft,
  importCvRecords,
  inviteVerifier,
  itemVisibilityChoice,
  normalisePassportDraft,
  ownerSkillSuggestions,
  projectOwnerPassport,
  projectPublicPassport,
  projectPublicSearch,
  publishCreatedPassport,
  qualificationTrust,
  recordCertificateReview,
  recordTrust,
  registerDemoAccount,
  removeDraftSkill,
  removeDraftWorkRecord,
  removeEvidence,
  removeQualification,
  removeLanguage,
  replaceEvidence,
  requestCertificateReview,
  respondToVerificationInvitation,
  saveCreationDraft,
  searchSkills,
  setCreationStep,
  setFieldVisibility,
  setItemVisibility,
  setPassportVisibilityChoice,
  setProfilePhoto,
  setRecordSkillLink,
  startWorkPassport,
  updateDraftProfile,
  updateDraftWorkRecord,
  updateLanguage,
  updateQualification,
  validateEvidence,
  validateProfile,
  validateQualification,
  withdrawCertificateReview,
  CREATION_STEPS,
  type DemoState,
  type QualificationInput,
  type WorkRecordInput,
} from '../index';

const ALL: Parameters<typeof projectPublicSearch>[2] = {
  country: 'all',
  sector: 'all',
  skill: 'all',
  availability: 'all',
  evidenceSource: 'all',
};

function registrant(): DemoState {
  const res = registerDemoAccount(createInitialDemoState(), {
    fullName: 'Test Registrant',
    email: 'test.registrant@example.org',
    password: 'Passw0rdtest',
  });
  assert.equal(res.outcome, 'created');
  if (res.outcome !== 'created') throw new Error('unreachable');
  return ensurePassportDraft(startWorkPassport(res.nextState));
}

const work = (over: Partial<WorkRecordInput> = {}): WorkRecordInput => ({
  engagementType: 'employment',
  organisationName: 'Lakeview Health Partners',
  roleTitle: 'Field coordinator',
  startDate: '2022-02',
  endDate: '2024-01',
  isOngoing: false,
  location: 'Bujumbura',
  country: 'Burundi',
  sector: 'Health',
  description: 'Coordinated field teams.',
  skills: ['Coordination'],
  visibility: 'private',
  ...over,
});

const qual = (over: Partial<QualificationInput> = {}): QualificationInput => ({
  kind: 'degree',
  institutionName: 'University of Burundi',
  title: 'BSc Public Health',
  field: 'Public health',
  startDate: '2016-09',
  endDate: '2020-07',
  status: 'completed',
  ...over,
});

const profile = (s: DemoState) =>
  updateDraftProfile(s, {
    headline: 'Community health coordinator',
    country: 'Burundi',
    city: 'Bujumbura',
    summary: 'I coordinate community programmes.',
    telephone: '+257 79 111 222',
    dateOfBirth: '1992-04-12',
  });

const OWNER = 'jeanne' as const;
const ownerId = () => OWNER;

/* ------------------------------------------------------------------ Draft persistence */

test('draft starts blank for a new registrant and survives a JSON round trip (save and resume)', () => {
  let s = registrant();
  assert.equal(s.passportDraft?.profile.headline, '');
  assert.equal(s.passportDraft?.profile.country, '');
  s = profile(s);
  s = addDraftWorkRecord(s, ownerId(), work()).nextState;
  s = setCreationStep(s, 'education');
  s = saveCreationDraft(s);
  // localStorage persistence is JSON: simulate leaving and returning.
  const resumed = JSON.parse(JSON.stringify(s)) as DemoState;
  assert.equal(resumed.passportDraft?.currentStep, 'education');
  assert.equal(resumed.passportDraft?.profile.headline, 'Community health coordinator');
  assert.equal(resumed.workRecords.filter((r) => r.ownerId === OWNER).length, 1);
  // Re-entering must not wipe the draft.
  assert.equal(ensurePassportDraft(resumed).passportDraft?.profile.city, 'Bujumbura');
});

test('Back and Continue keep entered information; steps are remembered and visited', () => {
  let s = profile(registrant());
  s = setCreationStep(s, 'experience');
  s = setCreationStep(s, 'profile');
  assert.equal(s.passportDraft?.profile.summary, 'I coordinate community programmes.');
  assert.deepEqual(s.passportDraft?.visited, ['profile', 'experience']);
});

/* ------------------------------------------------------------------ Validation */

test('profile validation: required fields, optional private fields not required', () => {
  const s = registrant();
  const empty = validateProfile(s.passportDraft!.profile, s.currentReferenceDate);
  assert.deepEqual(Object.keys(empty).sort(), ['city', 'country', 'headline']);
  const ok = validateProfile(profile(s).passportDraft!.profile, s.currentReferenceDate);
  assert.deepEqual(ok, {});
  // telephone and date of birth are optional
  const noOptional = validateProfile(
    { ...profile(s).passportDraft!.profile, telephone: '', dateOfBirth: '' },
    s.currentReferenceDate
  );
  assert.deepEqual(noOptional, {});
});

test('profile validation: bad telephone, impossible, future and too-young dates of birth', () => {
  const base = profile(registrant()).passportDraft!.profile;
  const ref = '2026-06-01';
  assert.equal(validateProfile({ ...base, telephone: 'abc' }, ref).telephone, 'telephoneInvalid');
  assert.equal(validateProfile({ ...base, telephone: '123' }, ref).telephone, 'telephoneInvalid');
  assert.equal(validateProfile({ ...base, dateOfBirth: '1990-02-31' }, ref).dateOfBirth, 'dobInvalid');
  assert.equal(validateProfile({ ...base, dateOfBirth: '2030-01-01' }, ref).dateOfBirth, 'dobFuture');
  assert.equal(validateProfile({ ...base, dateOfBirth: '2015-01-01' }, ref).dateOfBirth, 'dobTooYoung');
  assert.equal(validateProfile({ ...base, summary: 'x'.repeat(501) }, ref).summary, 'summaryLong');
  assert.equal(validateProfile({ ...base, headline: 'ab' }, ref).headline, 'headlineShort');
});

test('qualification validation: required, completed needs a completion date, date order', () => {
  assert.deepEqual(validateQualification(qual()), {});
  assert.equal(validateQualification(qual({ institutionName: ' ' })).institutionName, 'institutionRequired');
  assert.equal(validateQualification(qual({ title: '' })).title, 'qualificationRequired');
  assert.equal(validateQualification(qual({ kind: 'degree', field: '' })).field, 'fieldRequired');
  assert.equal(validateQualification(qual({ kind: 'short_course', field: '' })).field, undefined);
  assert.equal(validateQualification(qual({ endDate: '' })).endDate, 'completionRequired');
  assert.equal(validateQualification(qual({ status: 'in_progress', endDate: '' })).endDate, undefined);
  assert.equal(validateQualification(qual({ startDate: '2020-09', endDate: '2020-01' })).endDate, 'dateOrder');
  assert.equal(validateQualification(qual({ startDate: '2020/09' })).startDate, 'monthInvalid');
});

test('qualifications are self-declared, private by default, deduplicated and removable', () => {
  let s = registrant();
  const r1 = addQualification(s, qual());
  assert.equal(r1.errors, undefined);
  s = r1.nextState;
  assert.equal(s.passportDraft!.qualifications.length, 1);
  assert.equal(s.passportDraft!.qualifications[0].visibility, 'private');
  assert.equal(qualificationTrust(s, s.passportDraft!.qualifications[0].id).trust, 'self_declared');
  const dup = addQualification(s, qual({ institutionName: 'university of burundi' }));
  assert.equal(dup.errors?.title, 'duplicate');
  assert.equal(dup.nextState.passportDraft!.qualifications.length, 1);
  const id = s.passportDraft!.qualifications[0].id;
  s = removeQualification(s, id);
  assert.equal(s.passportDraft!.qualifications.length, 0);
});

/* ------------------------------------------------------------------ Organisation reuse */

test('an organisation added in one record is reused, not duplicated, in another and in a qualification', () => {
  let s = registrant();
  const before = s.organisations.length;
  s = addDraftWorkRecord(s, ownerId(), work({ organisationName: 'Nyungwe Field Trust' })).nextState;
  assert.equal(s.organisations.length, before + 1);
  const created = s.organisations.find((o) => o.name === 'Nyungwe Field Trust')!;
  assert.equal(created.claimStatus, 'unclaimed');
  assert.equal(created.representatives.length, 0);
  s = addDraftWorkRecord(
    s,
    ownerId(),
    work({ organisationName: 'nyungwe field trust', roleTitle: 'Programme assistant', startDate: '2024-03' })
  ).nextState;
  assert.equal(s.organisations.length, before + 1, 'case variant reuses the entry');
  const ids = s.workRecords.filter((r) => r.ownerId === OWNER).map((r) => r.versions[0].organisationId);
  assert.equal(new Set(ids).size, 1);
  s = addQualification(s, qual({ institutionName: 'Nyungwe Field Trust', kind: 'short_course', title: 'Field safety' })).nextState;
  assert.equal(s.organisations.length, before + 1, 'qualification institution reuses the same entry');
  assert.equal(s.passportDraft!.qualifications[0].institutionId, created.id);
});

test('adding an organisation grants no authority or verification', () => {
  let s = registrant();
  s = addDraftWorkRecord(s, ownerId(), work({ organisationName: 'Brand New Org' })).nextState;
  const org = s.organisations.find((o) => o.name === 'Brand New Org')!;
  assert.equal(org.claimStatus, 'unclaimed');
  assert.deepEqual(org.representatives, []);
  const rec = s.workRecords.find((r) => r.ownerId === OWNER)!;
  assert.equal(recordTrust(s, rec.id), 'self_declared');
});

/* ------------------------------------------------------------------ Duplicates and import */

test('no duplicate records when adding the same entry twice or importing twice', () => {
  let s = registrant();
  assert.equal((s = addDraftWorkRecord(s, ownerId(), work()).nextState).workRecords.filter((r) => r.ownerId === OWNER).length, 1);
  const again = addDraftWorkRecord(s, ownerId(), work({ roleTitle: '  field COORDINATOR ' }));
  assert.equal(again.added, false);
  const batch = [work({ roleTitle: 'Trainer', startDate: '2020-01' }), work({ roleTitle: 'Analyst', startDate: '2019-01' })];
  const first = importCvRecords(s, ownerId(), batch);
  assert.deepEqual([first.added, first.skipped], [2, 0]);
  const second = importCvRecords(first.nextState, ownerId(), batch);
  assert.deepEqual([second.added, second.skipped], [0, 2]);
  assert.equal(second.nextState.workRecords.filter((r) => r.ownerId === OWNER).length, 3);
});

test('imported records are private drafts marked as imports; the extracted headline never overwrites the user\'s', () => {
  let s = registrant();
  const a = importCvRecords(s, ownerId(), [work()], 'Extracted headline');
  const rec = a.nextState.workRecords.find((r) => r.ownerId === OWNER)!;
  assert.equal(rec.visibility, 'private');
  assert.equal(rec.sourceOrigin, 'cv_import');
  assert.equal(a.nextState.passportDraft!.profile.headline, 'Extracted headline');
  s = updateDraftProfile(a.nextState, { headline: 'My own headline' });
  const b = importCvRecords(s, ownerId(), [work({ roleTitle: 'Other', startDate: '2018-01' })], 'Extracted headline');
  assert.equal(b.nextState.passportDraft!.profile.headline, 'My own headline');
});

test('editing a draft record changes it in place without creating versions, and refuses a duplicate', () => {
  let s = registrant();
  s = addDraftWorkRecord(s, ownerId(), work()).nextState;
  s = addDraftWorkRecord(s, ownerId(), work({ roleTitle: 'Trainer', startDate: '2020-01' })).nextState;
  const id = s.workRecords.find((r) => r.versions[0].roleTitle === 'Trainer')!.id;
  const edited = updateDraftWorkRecord(s, id, work({ roleTitle: 'Senior trainer', startDate: '2020-01' }));
  const rec = edited.nextState.workRecords.find((r) => r.id === id)!;
  assert.equal(rec.versions.length, 1);
  assert.equal(rec.versions[0].roleTitle, 'Senior trainer');
  const clash = updateDraftWorkRecord(s, id, work());
  assert.equal(clash.duplicate, true);
});

test('removing a draft record also removes its linked evidence', () => {
  let s = registrant();
  s = addDraftWorkRecord(s, ownerId(), work()).nextState;
  const id = s.workRecords.find((r) => r.ownerId === OWNER)!.id;
  s = addEvidence(s, { kind: 'reference_letter', name: 'Letter', fileLabel: 'sample-reference-letter.pdf (fictional)', linkedType: 'work_record', linkedId: id }).nextState;
  assert.equal(s.passportDraft!.evidence.length, 1);
  const res = removeDraftWorkRecord(s, id);
  assert.equal(res.error, undefined);
  assert.equal(res.nextState.passportDraft!.evidence.length, 0);
});

/* ------------------------------------------------------------------ Skills and languages */

test('multiple languages with self-described proficiency; edit, remove, no duplicates', () => {
  let s = registrant();
  s = addLanguage(s, 'Kirundi', 'native').nextState;
  s = addLanguage(s, 'French', 'fluent').nextState;
  s = addLanguage(s, 'English', 'professional').nextState;
  assert.equal(s.passportDraft!.languages.length, 3);
  assert.equal(addLanguage(s, 'french', 'basic').errors?.name, 'languageDuplicate');
  assert.equal(addLanguage(s, '', 'basic').errors?.name, 'languageRequired');
  assert.equal(addLanguage(s, 'Swahili', '').errors?.proficiency, 'proficiencyRequired');
  const fr = s.passportDraft!.languages.find((l) => l.name === 'French')!;
  s = updateLanguage(s, fr.id, 'French', 'native').nextState;
  assert.equal(s.passportDraft!.languages.find((l) => l.id === fr.id)!.proficiency, 'native');
  assert.equal(updateLanguage(s, fr.id, 'Kirundi', 'native').errors?.name, 'languageDuplicate');
  s = removeLanguage(s, fr.id);
  assert.deepEqual(s.passportDraft!.languages.map((l) => l.name), ['Kirundi', 'English']);
});

test('standalone skills: add, de-duplicate, suggest, removal keeps record skills', () => {
  let s = registrant();
  s = addDraftWorkRecord(s, ownerId(), work({ skills: ['Coordination', 'Reporting'] })).nextState;
  const offered = () => ownerSkillSuggestions(s, 'jeanne', 'en', s.passportDraft!.skills, 20).map((x) => x.label);
  assert.ok(offered().includes('Coordination') && offered().includes('Reporting'));
  assert.equal(s.passportDraft!.skills.length, 0, 'suggesting never adds');
  s = addDraftSkill(s, 'Coordination').nextState;
  assert.equal(addDraftSkill(s, ' coordination ').error, 'skillDuplicate');
  assert.equal(addDraftSkill(s, '').error, 'skillRequired');
  assert.ok(!offered().includes('Coordination') && offered().includes('Reporting'));
  s = addDraftSkill(s, 'Data collection').nextState;
  const id = s.workRecords.find((r) => r.ownerId === OWNER)!.id;
  s = setRecordSkillLink(s, id, 'Data collection', true);
  assert.ok(s.workRecords.find((r) => r.id === id)!.versions[0].skills.includes('Data collection'));
  s = removeDraftSkill(s, 'Data collection');
  assert.ok(!s.passportDraft!.skills.includes('Data collection'));
  assert.ok(s.workRecords.find((r) => r.id === id)!.versions[0].skills.includes('Data collection'));
});

/* ------------------------------------------------------------------ Evidence */

test('evidence is tied to a specific record, private by default and does not confirm anything', () => {
  let s = registrant();
  s = addDraftWorkRecord(s, ownerId(), work()).nextState;
  s = addQualification(s, qual()).nextState;
  const recId = s.workRecords.find((r) => r.ownerId === OWNER)!.id;
  const qId = s.passportDraft!.qualifications[0].id;
  const f = 'sample-certificate.pdf (fictional)';
  const bad = validateEvidence(s, { kind: 'certificate', name: 'Degree', fileLabel: f, linkedType: 'work_record', linkedId: '' });
  assert.equal(bad.linkedId, 'evidenceLinkRequired');
  assert.equal(validateEvidence(s, { kind: 'certificate', name: 'x', fileLabel: f, linkedType: 'work_record', linkedId: 'nope' }).linkedId, 'evidenceLinkMissing');
  assert.equal(validateEvidence(s, { kind: 'certificate', name: 'x', linkedType: 'qualification', linkedId: qId }).fileLabel, 'fileOrUrlRequired');
  assert.deepEqual(validateEvidence(s, { kind: 'certificate', name: 'x', url: 'https://example.org/c', linkedType: 'qualification', linkedId: qId }), {});
  assert.equal(validateEvidence(s, { kind: 'portfolio_link', name: 'x', url: 'javascript:alert(1)', linkedType: 'work_record', linkedId: recId }).url, 'urlInvalid');
  assert.equal(validateEvidence(s, { kind: 'portfolio_link', name: 'x', linkedType: 'work_record', linkedId: recId }).url, 'urlRequired');
  assert.equal(validateEvidence(s, { kind: 'certificate', name: '', fileLabel: f, linkedType: 'qualification', linkedId: qId }).name, 'evidenceNameRequired');
  s = addEvidence(s, { kind: 'certificate', name: 'BSc certificate', fileLabel: f, linkedType: 'qualification', linkedId: qId }).nextState;
  s = addEvidence(s, { kind: 'portfolio_link', name: 'Field report', url: 'https://example.org/report', linkedType: 'work_record', linkedId: recId }).nextState;
  const ev = s.passportDraft!.evidence;
  assert.equal(ev.length, 2);
  assert.ok(ev.every((e) => e.visibility === 'private' && e.simulated === true));
  assert.equal(ev.find((e) => e.kind === 'certificate')!.linkedId, qId);
  assert.equal(ev.find((e) => e.kind === 'portfolio_link')!.linkedId, recId);
  // linked, but still not confirmed
  assert.equal(recordTrust(s, recId), 'evidence_attached');
  assert.equal(qualificationTrust(s, qId).trust, 'certificate_provided');
  assert.equal(s.attestations.filter((a) => a.recordId === recId).length, 0);
  assert.equal(addEvidence(s, { kind: 'portfolio_link', name: 'field report', url: 'https://example.org/report', linkedType: 'work_record', linkedId: recId }).errors?.name, 'evidenceDuplicate');
});

/* ------------------------------------------------------------------ Activation and projections */

function full(): DemoState {
  let s = profile(registrant());
  s = addDraftWorkRecord(s, ownerId(), work()).nextState;
  s = addDraftWorkRecord(s, ownerId(), work({ roleTitle: 'Independent evaluator', organisationName: '', engagementType: 'freelance', startDate: '2024-03', endDate: undefined, isOngoing: true })).nextState;
  s = addQualification(s, qual()).nextState;
  s = addLanguage(s, 'French', 'fluent').nextState;
  s = addLanguage(s, 'Kirundi', 'native').nextState;
  s = addDraftSkill(s, 'Programme coordination').nextState;
  const recId = s.workRecords.find((r) => r.versions[0].roleTitle === 'Field coordinator')!.id;
  s = addEvidence(s, { kind: 'reference_letter', name: 'Secret reference letter', fileLabel: 'sample-reference-letter.pdf (fictional)', linkedType: 'work_record', linkedId: recId }).nextState;
  return s;
}

const publish = (s: DemoState): DemoState => {
  const res = publishCreatedPassport(s);
  assert.ok(res.ok);
  return (res as Extract<typeof res, { ok: true }>).nextState;
};
const passportOf = (s: DemoState) => s.passports.find((p) => p.ownerId === OWNER)!;
const viewAs = (s: DemoState, viewer: 'aline' | 'visitor' = 'aline') => {
  const v = projectPublicPassport(s, passportOf(s).id, viewer);
  assert.ok(v.authorized);
  return v as Extract<typeof v, { authorized: true }>;
};
const hit = (s: DemoState, query = 'Test Registrant') => projectPublicSearch(s, query, ALL).find((x) => x.ownerId === OWNER);
const recordId = (s: DemoState, title: string) => s.workRecords.find((r) => r.ownerId === OWNER && r.versions[0].roleTitle === title)!.id;

test('the journey has four steps, with no skills or evidence step', () => {
  assert.deepEqual(CREATION_STEPS, ['profile', 'experience', 'education', 'review']);
});

test('nothing is public before publishing; publishing needs a complete profile and happens once', () => {
  const s = full();
  assert.equal(passportOf(s).status, 'unclaimed_draft');
  assert.equal(hit(s), undefined);
  assert.deepEqual(publishCreatedPassport(registrant()), { ok: false, error: 'profile_incomplete' });
  const n = publish(s);
  assert.deepEqual(publishCreatedPassport(n), { ok: false, error: 'already_active' });
});

test('publishing with the defaults shows records but never phone, date of birth, email or evidence', () => {
  const s = publish(full());
  const view = viewAs(s);
  assert.equal(view.records.length, 2);
  assert.equal(view.qualifications.length, 1);
  assert.equal(view.languages.length, 2);
  assert.equal(view.headlineEn, 'Community health coordinator');
  assert.equal(view.telephone, undefined);
  assert.equal(view.birth, undefined);
  for (const json of [JSON.stringify(view), JSON.stringify(hit(s))]) {
    for (const secret of ['+257 79 111 222', '1992-04-12', 'test.registrant@example.org', 'Secret reference letter', 'sample-reference-letter']) {
      assert.ok(!json.includes(secret), `must not contain ${secret}`);
    }
  }
});

test('private activation: active, summary only in Discover, detail withheld from others, owner sees everything', () => {
  const n = publish(setPassportVisibilityChoice(full(), 'private'));
  assert.equal(passportOf(n).status, 'active');
  assert.equal(passportOf(n).visibility, 'private');
  assert.deepEqual([hit(n)!.skills, hit(n)!.work, hit(n)!.qualification], [[], undefined, undefined]);
  assert.equal(projectPublicPassport(n, passportOf(n).id, 'aline').authorized, false);
  assert.equal(projectPublicPassport(n, passportOf(n).id, 'visitor').authorized, false);
  assert.equal(projectOwnerPassport(n, OWNER).records.length, 2);
});

test('choices made during review are applied at publish, field by field and record by record', () => {
  let s = full();
  const hidden = recordId(s, 'Independent evaluator');
  s = setItemVisibility(s, 'work_record', hidden, 'private');
  assert.equal(itemVisibilityChoice(s, 'work_record', hidden), 'private');
  assert.ok(s.workRecords.every((r) => r.ownerId !== OWNER || r.visibility === 'private'), 'drafts stay private until publish');
  s = setItemVisibility(s, 'language', s.passportDraft!.languages[1].id, 'private');
  s = setFieldVisibility(s, 'summary', 'private');
  const view = viewAs(publish(s));
  assert.deepEqual(view.records.map((r) => r.activeVersion.roleTitle), ['Field coordinator']);
  assert.deepEqual(view.languages.map((l) => l.name), ['French']);
  assert.equal(view.bioEn, '');
});

test('visibility changes after publication reach Discover, the public passport and search filters at once', () => {
  let s = publish(full());
  assert.ok(hit(s, 'Bujumbura'));
  assert.ok(hit(s, 'Programme coordination'));
  s = setFieldVisibility(s, 'location', 'private');
  s = setFieldVisibility(s, 'skills', 'private');
  s = setFieldVisibility(s, 'headline', 'private');
  // D35: headline and location belong to the minimum summary card.
  assert.equal(hit(s)!.city, 'Bujumbura');
  assert.ok(hit(s)!.headlineEn);
  assert.equal(hit(s, 'Programme coordination'), undefined);
  s = setFieldVisibility(s, 'telephone', 'public');
  s = setFieldVisibility(s, 'dob', 'public');
  assert.equal(viewAs(s).telephone, '+257 79 111 222');
  assert.deepEqual(viewAs(s).birth, { date: '1992-04-12' });
  s = updateDraftProfile(s, { dobDisplay: 'age' });
  assert.deepEqual(viewAs(s).birth, { age: 34 });
  assert.ok(!JSON.stringify(viewAs(s)).includes('1992-04-12'));
  s = setFieldVisibility(s, 'telephone', 'private');
  assert.equal(viewAs(s).telephone, undefined);
  s = setItemVisibility(s, 'qualification', s.passportDraft!.qualifications[0].id, 'private');
  assert.equal(viewAs(s).qualifications.length, 0);
  s = setPassportVisibilityChoice(s, 'private');
  assert.equal(hit(s)!.work, undefined);
  assert.equal(hit(s, 'Programme coordination'), undefined);
});

test('profile picture: fixture only, replace, remove, and its own visibility', () => {
  let s = publish(setProfilePhoto(full(), 'fixture-blue'));
  const first = viewAs(s).photo;
  assert.ok(first?.startsWith('data:image/svg+xml'));
  s = setProfilePhoto(s, 'fixture-green');
  assert.notEqual(viewAs(s).photo, first);
  assert.equal(setProfilePhoto(s, 'https://example.org/me.png'), s);
  // D35: a supplied photograph is part of the minimum summary.
  assert.equal(hit(s)!.photo, viewAs(s).photo);
  s = setProfilePhoto(s, '');
  assert.equal(viewAs(s).photo, undefined);
});

/* ------------------------------------------------------------------ Date precision */

test('date of birth: incomplete, impossible and leap-year dates', () => {
  const base = profile(registrant()).passportDraft!.profile;
  const check = (dateOfBirth: string) => validateProfile({ ...base, dateOfBirth }, '2026-12-01').dateOfBirth;
  assert.equal(check('1992--'), 'dobIncomplete');
  assert.equal(check('1992-02-'), 'dobIncomplete');
  assert.equal(check('1992-02-29'), undefined);
  assert.equal(check('1993-02-29'), 'dobInvalid');
});

test('qualification dates: an unknown month is stored as unknown, never as January; ongoing has no end', () => {
  let s = addQualification(registrant(), qual({ startDate: '2016', endDate: '2020' })).nextState;
  let q = s.passportDraft!.qualifications[0];
  assert.deepEqual([q.startDate, q.endDate, q.startMonthUnknown, q.endMonthUnknown], ['2016', '2020', true, true]);
  s = updateQualification(s, q.id, qual({ startDate: '2016-09', endDate: '2020', status: 'in_progress' })).nextState;
  q = s.passportDraft!.qualifications[0];
  assert.deepEqual([q.startDate, q.endDate, q.startMonthUnknown, q.endMonthUnknown], ['2016-09', '', false, false]);
  assert.equal(validateQualification(qual({ startDate: '2020-09', endDate: '2020' })).endDate, undefined, 'same year, month unknown');
  assert.equal(validateQualification(qual({ startDate: '2021', endDate: '2020-12' })).endDate, 'dateOrder');
  assert.equal(validateQualification(qual({ startDate: '-09' })).startDate, 'monthInvalid');
  assert.equal(endsBeforeStart('2020', '2020-01'), false);
});

/* ------------------------------------------------------------------ Certificates and evidence access */

const FILE = 'sample-certificate.pdf (fictional)';
function withCertificate() {
  // An academic institution reviews only its own awards, so the certificate is one Horizon awarded.
  let s = addQualification(profile(registrant()), qual({ institutionName: 'Horizon Skills Institute' })).nextState;
  const qId = s.passportDraft!.qualifications[0].id;
  s = addEvidence(s, { kind: 'certificate', name: 'Confidential BSc scan', fileLabel: FILE, url: 'https://example.org/private-cert', linkedType: 'qualification', linkedId: qId }).nextState;
  return { s, qId, evId: s.passportDraft!.evidence[0].id };
}

test('a file or URL alone is Certificate provided; only an authorised issuer confirmation verifies it', () => {
  const base = withCertificate();
  let s = base.s;
  const trust = () => qualificationTrust(s, base.qId).trust;
  assert.equal(trust(), 'certificate_provided');
  const org = certificateReviewOrganisations(s, s.passportDraft!.qualifications[0].institutionId).find((o) => o.id === 'org-horizon')!;
  assert.ok(org);
  assert.equal(certificatesSharedWith(s, 'hr').length, 0, 'nothing is shared until the owner shares it');
  s = requestCertificateReview(s, base.evId, org.id).nextState;
  const reviewId = s.passportDraft!.certificateReviews[0].id;
  for (const viewer of ['aline', 'mariam', 'visitor', OWNER] as const) {
    assert.equal(certificatesSharedWith(s, viewer).length, 0, `${viewer} has no access`);
    assert.equal(recordCertificateReview(s, viewer, reviewId, { method: 'issuer_confirmation', outcome: 'confirmed', scope: 'x' }).error, 'not_authorised');
  }
  assert.equal(certificatesSharedWith(s, 'hr').length, 1);
  assert.equal(recordCertificateReview(s, 'hr', reviewId, { method: 'issuer_confirmation', outcome: 'confirmed', scope: ' ' }).error, 'scope_required');

  const looked = recordCertificateReview(s, 'hr', reviewId, { method: 'document_review', outcome: 'confirmed', scope: 'Title and year' }).nextState;
  assert.equal(qualificationTrust(looked, base.qId).trust, 'certificate_provided', 'looking at a document does not verify it');
  assert.equal(qualificationTrust(looked, base.qId).review?.method, 'document_review');

  s = recordCertificateReview(s, 'hr', reviewId, { method: 'issuer_confirmation', outcome: 'confirmed', scope: 'Title and year' }).nextState;
  const result = qualificationTrust(s, base.qId);
  assert.equal(result.trust, 'certificate_verified');
  assert.equal(result.review?.reviewedAt, s.currentReferenceDate);
  assert.equal(result.review?.scope, 'Title and year');
  assert.ok(s.passportDraft!.certificateReviews[0].reviewerName);

  const replaced = replaceEvidence(s, base.evId, { kind: 'certificate', name: 'Another scan', fileLabel: FILE, linkedType: 'qualification', linkedId: base.qId }).nextState;
  assert.equal(qualificationTrust(replaced, base.qId).trust, 'certificate_provided', 'a new document needs a new review');
  assert.equal(qualificationTrust(removeEvidence(s, base.evId), base.qId).trust, 'self_declared');
  const edited = updateQualification(s, base.qId, qual({ title: 'MSc Public Health' })).nextState;
  assert.equal(qualificationTrust(edited, base.qId).trust, 'certificate_provided', 'a changed claim needs a new review');
});

test('a negative outcome or a withdrawn share never verifies, and evidence never appears in any public view', () => {
  const base = withCertificate();
  let s = requestCertificateReview(base.s, base.evId, 'org-horizon').nextState;
  const reviewId = s.passportDraft!.certificateReviews[0].id;
  const no = recordCertificateReview(s, 'hr', reviewId, { method: 'issuer_confirmation', outcome: 'not_confirmed', scope: 'Title' }).nextState;
  assert.equal(qualificationTrust(no, base.qId).trust, 'certificate_provided');
  assert.equal(certificatesSharedWith(withdrawCertificateReview(s, reviewId), 'hr').length, 0);
  const published = publish(s);
  const json = JSON.stringify([viewAs(published), viewAs(published, 'visitor'), hit(published)]);
  for (const secret of ['Confidential BSc scan', 'private-cert', FILE]) assert.ok(!json.includes(secret), secret);
});

/* ------------------------------------------------------------------ Skills */

test('skill search works in both languages without duplicates, and contextual suggestions are owner-only', () => {
  const en = searchSkills('project man', 'en');
  assert.ok(en.length > 0);
  assert.equal(new Set(en.map((x) => x.toLowerCase())).size, en.length);
  assert.ok(searchSkills('gestion', 'fr').length > 0);
  assert.equal(searchSkills('', 'en').length, 0);
  assert.equal(searchSkills('project man', 'en', en).some((x) => en.includes(x)), false);
  let s = addDraftWorkRecord(registrant(), OWNER, work({ skills: ['Private craft'] })).nextState;
  s = addQualification(s, qual({ skills: ['Epidemiology basics'] })).nextState;
  const mine = ownerSkillSuggestions(s, OWNER, 'en');
  assert.equal(mine.find((x) => x.label === 'Private craft')?.source, 'Field coordinator');
  assert.equal(mine.find((x) => x.label === 'Epidemiology basics')?.source, 'BSc Public Health');
  assert.deepEqual(ownerSkillSuggestions(s, 'aline', 'en').filter((x) => x.label === 'Private craft'), []);
  assert.equal(s.passportDraft!.skills.length, 0, 'never added automatically');
  assert.ok(!searchSkills('Private craft', 'en').includes('Private craft'), 'private text never enters the shared list');
});

/* ------------------------------------------------------------------ Mixed statuses */

test('cards summarise visible records only: self-declared, mixed, and empty', () => {
  let s = publish(full());
  assert.deepEqual(hit(s)!.trust, { confirmed: 0, selfDeclared: 3 });
  const rec = recordId(s, 'Field coordinator');
  s = inviteVerifier(s, {
    recordId: rec,
    invitedById: OWNER,
    intendedVerifierId: 'mariam',
    sourceType: 'peer',
    relationshipLabel: 'Colleague',
    scopeFields: ['roleTitle', 'dates'],
    expiresAt: '2027-02-01',
  });
  const inv = s.invitations.find((i) => i.recordId === rec)!;
  s = respondToVerificationInvitation(s, inv.id, 'mariam', 'confirmed').nextState;
  assert.equal(recordTrust(s, rec), 'peer_confirmed');
  assert.deepEqual(hit(s)!.trust, { confirmed: 1, selfDeclared: 2 });
  assert.equal(viewAs(s).records.find((r) => r.recordId === rec)!.trust, 'peer_confirmed');
  const hiddenConfirmed = setItemVisibility(s, 'work_record', rec, 'private');
  assert.deepEqual(hit(hiddenConfirmed)!.trust, { confirmed: 0, selfDeclared: 2 });
  let none = s;
  for (const r of none.workRecords.filter((x) => x.ownerId === OWNER)) none = setItemVisibility(none, 'work_record', r.id, 'private');
  none = setItemVisibility(none, 'qualification', none.passportDraft!.qualifications[0].id, 'private');
  assert.equal(hit(none)!.hasPublicClaims, true, 'a visible headline is still a self-declared claim');
  for (const f of ['headline', 'summary', 'skills'] as const) none = setFieldVisibility(none, f, 'private');
  for (const l of none.passportDraft!.languages) none = setItemVisibility(none, 'language', l.id, 'private');
  assert.equal(hit(none)!.hasPublicClaims, true, 'the headline stays on the summary card');
  assert.deepEqual(hit(none)!.trust, { confirmed: 0, selfDeclared: 0 });
  assert.equal(hit(none)!.publicRecordCount, 0);
  assert.ok(!hit(s)!.matchReasons.includes('public_passport'));
});

/* ------------------------------------------------------------------ Older saved drafts */

test('a saved draft from the six-step journey keeps its data, evidence links and choices', () => {
  const current = full().passportDraft!;
  const { fields, publishMode, hiddenItems, certificateReviews, ...rest } = current;
  const old = {
    ...rest,
    currentStep: 'evidence',
    visited: ['profile', 'evidence'],
    skipped: ['evidence'],
    summaryVisibility: 'private',
    skillsVisibility: 'private',
  } as unknown as typeof current;
  const up = normalisePassportDraft(old);
  assert.equal(up.currentStep, 'review');
  assert.deepEqual(up.visited, ['profile']);
  assert.deepEqual(up.skipped, []);
  assert.deepEqual(up.evidence, current.evidence);
  assert.equal(up.fields.telephone, 'private');
  assert.equal(up.fields.dob, 'private');
  const activated = normalisePassportDraft({ ...old, activatedAs: 'public' } as typeof current);
  assert.equal(activated.fields.summary, 'private', 'what was already published stays as chosen');
  assert.equal(activated.fields.skills, 'private');
});

test('seeded personas are unaffected by the gating (no creation draft)', () => {
  const s = createInitialDemoState();
  const aline = s.passports.find((p) => p.ownerId === 'aline')!;
  const view = projectPublicPassport(s, aline.id, 'grace');
  assert.ok(view.authorized);
  if (view.authorized) {
    assert.ok(view.skills.length > 0);
    assert.deepEqual(view.qualifications, []);
    assert.deepEqual(view.languages, []);
  }
});

test('connection lists respect a hidden headline', () => {
  let s = publish(full());
  s = {
    ...s,
    relationships: [
      { id: 'rel-x', fromPersonId: 'grace', toPersonId: OWNER, type: 'professional', status: 'accepted', sharedContext: 'Fictional', createdAt: '2026-12-01' },
      ...s.relationships,
    ],
  } as DemoState;
  const entry = () => connectionOverview(s, 'grace').connected.find((c) => c.personId === OWNER)!;
  assert.notEqual(entry().headlineEn, '');
  s = setFieldVisibility(s, 'headline', 'private');
  assert.equal(entry().headlineEn, '');
  assert.equal(entry().headlineFr, '');
});

test('work dates: year-only, ongoing and ordering never invent a month', () => {
  assert.equal(validateWorkRecordInput(work({ startDate: '2018', endDate: '2019' })), null);
  assert.equal(validateWorkRecordInput(work({ startDate: '2019', endDate: '2019-03' })), null);
  assert.equal(validateWorkRecordInput(work({ startDate: '2020', endDate: undefined, isOngoing: true })), null);
  assert.equal(validateWorkRecordInput(work({ startDate: '2020', endDate: '2019' })), 'validation.dateOrderInvalid');
  assert.equal(validateWorkRecordInput(work({ startDate: '2020-05', endDate: '2020-04' })), 'validation.dateOrderInvalid');
  assert.equal(validateWorkRecordInput(work({ startDate: '-05' })), 'validation.startDateRequired');
  assert.equal(validateWorkRecordInput(work({ endDate: '' })), 'validation.endDateRequired');
  const s = addDraftWorkRecord(registrant(), ownerId(), work({ startDate: '2018', endDate: '2019' })).nextState;
  const rec = s.workRecords.find((r) => r.ownerId === OWNER)!;
  assert.equal(rec.versions[0].startDate, '2018');
  assert.equal(calculateUniqueElapsedMonths([rec], s.currentReferenceDate), 0, 'unknown months are not counted');
});

test('a draft saved on the old Skills step resumes at Review with nothing lost', () => {
  const s = full();
  const old = {
    ...s.passportDraft!,
    currentStep: 'skills',
    visited: ['profile', 'experience', 'education', 'skills'],
    skipped: ['skills'],
  } as unknown as NonNullable<DemoState['passportDraft']>;
  const next = normalisePassportDraft(old);
  assert.equal(next.currentStep, 'review');
  assert.deepEqual(next.visited, ['profile', 'experience', 'education']);
  assert.deepEqual(next.skipped, []);
  assert.deepEqual(next.skills, ['Programme coordination']);
  assert.equal(next.languages.length, 2);
  assert.equal(next.evidence.length, 1);
  assert.equal(normalisePassportDraft(next), next);
});

test('a standalone skill can be moved to one record and is not duplicated', () => {
  let s = full();
  const id = recordId(s, 'Field coordinator');
  s = associateStandaloneSkill(s, 'Programme coordination', 'work_record', id);
  assert.deepEqual(s.passportDraft!.skills, []);
  assert.deepEqual(s.workRecords.find((r) => r.id === id)!.versions[0].skills, ['Coordination', 'Programme coordination']);
  const q = s.passportDraft!.qualifications[0].id;
  assert.equal(associateStandaloneSkill(s, 'Not held', 'qualification', q), s);
});

test('public skills come from visible records only, once each', () => {
  let s = full();
  s = addDraftWorkRecord(s, ownerId(), work({ roleTitle: 'Hidden adviser', startDate: '2019-01', endDate: '2019-06', skills: ['Secretskill', 'coordination'] })).nextState;
  s = setItemVisibility(s, 'work_record', recordId(s, 'Hidden adviser'), 'private');
  const skills = () => publicSkills(s, s.people[OWNER]);
  assert.ok(!skills().includes('Coordination'), 'unpublished records add nothing');
  s = publish(s);
  assert.deepEqual(skills().filter((x) => x.toLowerCase() === 'coordination').length, 1);
  assert.ok(!skills().includes('Secretskill'));
  assert.equal(projectPublicSearch(s, 'Secretskill', ALL).length, 0);
  assert.equal(projectPublicSearch(s, '', { ...ALL, skill: 'Secretskill' }).length, 0);
  s = setFieldVisibility(s, 'skills', 'private');
  assert.ok(skills().includes('Coordination') && !skills().includes('Programme coordination'));
  s = setItemVisibility(s, 'work_record', recordId(s, 'Field coordinator'), 'private');
  s = setItemVisibility(s, 'work_record', recordId(s, 'Independent evaluator'), 'private');
  assert.ok(!skills().includes('Coordination'));
});

test('Discover omits placeholders and private highlights, and summarises visible records', () => {
  let s = publish(full());
  let card = hit(s)!;
  assert.equal(card.sectorEn, '');
  assert.equal(card.sectorFr, '');
  assert.equal(card.work!.roleTitle, 'Independent evaluator', 'ongoing work is the latest');
  assert.equal(card.qualification!.title, 'BSc Public Health');
  assert.deepEqual(card.trust, { confirmed: 0, selfDeclared: 3 });
  for (const r of s.workRecords.filter((x) => x.ownerId === OWNER)) s = setItemVisibility(s, 'work_record', r.id, 'private');
  s = setItemVisibility(s, 'qualification', s.passportDraft!.qualifications[0].id, 'private');
  card = hit(s)!;
  assert.equal(card.work, undefined);
  assert.equal(card.qualification, undefined);
  assert.equal(card.publicRecordCount, 0);
  assert.deepEqual(card.trust, { confirmed: 0, selfDeclared: 0 });
});

test('making a passport private withdraws it from institutional summaries already shortlisted', () => {
  const s = publish(full());
  assert.ok(publicSkills(s, s.people[OWNER]).length > 0);
  const hidden = setPassportVisibilityChoice(s, 'private');
  const after = { ...hidden, passports: hidden.passports.map((p) => (p.ownerId === OWNER ? { ...p, visibility: 'private' as const } : p)) };
  assert.deepEqual(publicSkills(after, after.people[OWNER]), []);
  assert.deepEqual(hit(after)!.skills, []);
});
