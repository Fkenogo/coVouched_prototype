import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activateEvaluation, applyToPosting, browsePostings, createInitialDemoState, extractRequirements, findAssignment, findPosting,
  getAgencyState, getOpportunityState, matchRequirement, potentialMatches, previewEvaluationHandover, projectPublicPassport,
  publicPosting, publishPosting, recommendedPostings, requestPresentation, respondToPresentation, savePosting, setApplicationStatus,
  setRecommended, SAMPLE_OPPORTUNITY_JD, eligibleView, listHandovers, assignmentOrigins, requestItems,
  type DemoState, type PersonaId, type Posting, type PostingInput,
} from '..';

const NF = 'org-northfield';
const BANK = 'org-glbank';
const agency: PersonaId = 'agency-admin';
const bank: PersonaId = 'bank-admin';
const ok = (r: { nextState: DemoState; error?: string }) => { assert.equal(r.error, undefined); return r.nextState; };
const refused = (r: { error?: string }, code: string) => assert.equal(r.error, code);
const fresh = createInitialDemoState;
const postingIdOf = (r: { data?: unknown }) => (r.data as { postingId: string }).postingId;

const input = (patch: Partial<PostingInput> = {}): PostingInput => ({
  title: 'Structured Outreach Officer', description: 'Synthetic structured requirements test.', type: 'employment', country: 'Burundi', city: 'Bujumbura', arrangement: 'onsite',
  requirements: [
    { id: '', kind: 'experience', value: '3', need: 'mandatory', mandatory: true },
    { id: '', kind: 'qualification', value: 'bachelor', need: 'mandatory', mandatory: true },
    { id: '', kind: 'skill', value: 'Grant Reporting', need: 'mandatory', mandatory: true },
    { id: '', kind: 'language', value: 'English', level: 'professional', need: 'desirable', mandatory: false },
    { id: '', kind: 'evidence', value: 'certificate', need: 'desirable', mandatory: false },
    { id: '', kind: 'available_from', value: '2027-01-15', need: 'desirable', mandatory: false },
    { id: '', kind: 'skill', value: 'Stakeholder Communications', need: 'not_specified', mandatory: false },
  ],
  closingDate: '2027-03-31', network: true, ...patch,
});

test('structured requirements keep need levels; not specified rows never reach applicants or matching', () => {
  let s = fresh();
  const created = savePosting(s, bank, BANK, input());
  const id = postingIdOf(created);
  s = ok(created);
  s = ok(publishPosting(s, bank, id));
  const shown = publicPosting(s, findPosting(s, id)!);
  assert.ok(!shown.requirements.some((r) => r.value === 'Stakeholder Communications'));
  assert.deepEqual([...new Set(shown.requirements.map((r) => r.need))].sort(), ['desirable', 'mandatory']);
  const rel = recommendedPostings(s, 'aline').find((x) => x.posting.id === id)!;
  assert.ok(rel);
  assert.ok(!rel.relevance.matches.some((m) => m.requirement.value === 'Stakeholder Communications'));
  const status = (kind: string, value: string) => rel.relevance.matches.find((m) => m.requirement.kind === kind && m.requirement.value === value)!;
  assert.equal(status('experience', '3').status, 'met');
  assert.equal(status('qualification', 'bachelor').status, 'met');
  assert.equal(status('qualification', 'bachelor').basis, 'inferred');
  assert.match(status('qualification', 'bachelor').explanation.en, /inferred/i);
  assert.equal(status('evidence', 'certificate').status, 'visibility_restricted');
  assert.equal(status('available_from', '2027-01-15').status, 'not_established');
  assert.equal(status('language', 'English').status, 'not_established');
  // A requirement with no public evidence is not a failure: fewer public months never prove less experience.
  assert.match(status('experience', '3').explanation.en, /public/i);
});

test('unsupported attributes are never reported as met; language compares only stored proficiency', () => {
  const s = fresh();
  const view = eligibleView(s, 'aline')!;
  const evidence = matchRequirement(view, { id: '1', kind: 'evidence', value: 'certificate', need: 'mandatory', mandatory: true });
  assert.equal(evidence.status, 'visibility_restricted');
  const date = matchRequirement(view, { id: '2', kind: 'available_from', value: '2027-01-01', need: 'mandatory', mandatory: true });
  assert.equal(date.status, 'not_established');
  const lang = matchRequirement(view, { id: '3', kind: 'language', value: 'English', level: 'native', need: 'mandatory', mandatory: true });
  assert.equal(lang.status, 'not_established');
  const have = { ...view, languages: [{ id: 'l', name: 'English', proficiency: 'basic' as const }] };
  assert.equal(matchRequirement(have, { id: '4', kind: 'language', value: 'English', level: 'professional', need: 'mandatory', mandatory: true }).status, 'not_met');
  // An unrecognised legacy qualification value is never treated as met by any award.
  const unknown = matchRequirement(view, { id: '5', kind: 'qualification', value: 'legacy-level', need: 'mandatory', mandatory: true });
  assert.equal(unknown.status, 'not_established');
  assert.match(unknown.explanation.en, /not recognised/);
});

test('publishing refuses restricted or unconfirmed requirements; drafts can keep suggestions for review', () => {
  let s = fresh();
  refused(savePosting(s, bank, BANK, input({ requirements: [{ id: '', kind: 'age', value: 'under 40', need: 'mandatory', mandatory: true }] })), 'posting_restricted_requirement');
  const draft = savePosting(s, bank, BANK, input({ requirements: [
    { id: '', kind: 'other', value: 'Familiar with similar programmes', need: 'not_specified', mandatory: false, unconfirmed: true, sourceText: 'Familiar with similar programmes' },
  ] }));
  const id = postingIdOf(draft);
  let next = ok(draft);
  refused(publishPosting(next, bank, id), 'posting_unconfirmed_requirement');
  // The draft persists the unconfirmed suggestion for later review.
  assert.equal(findPosting(next, id)!.requirements[0].unconfirmed, true);
  next = ok(savePosting(next, bank, id ? BANK : BANK, input({ requirements: [] }), id) as never);
  refused(publishPosting(next, bank, id), 'posting_requirement_required');
});

test('synthetic extraction populates structured groups; ambiguous lines stay unconfirmed and restricted lines are ignored', () => {
  const sample = extractRequirements(SAMPLE_OPPORTUNITY_JD);
  const kinds = sample.requirements.map((r) => `${r.kind}:${r.value}:${r.need}:${r.unconfirmed ?? false}`);
  assert.ok(kinds.includes('qualification:bachelor:mandatory:false'));
  assert.ok(kinds.includes('field:Communications:mandatory:false'));
  assert.ok(kinds.includes('experience:3:mandatory:false'));
  assert.ok(kinds.includes('skill:Grant Reporting:mandatory:false'));
  assert.ok(kinds.includes('skill:Community Outreach:desirable:false'));
  assert.ok(kinds.includes('language:French:desirable:false'));
  assert.ok(kinds.includes('project:Baseline survey:desirable:false'));
  assert.ok(kinds.includes('evidence:certificate:desirable:false'));
  assert.ok(kinds.includes('verification:confirmed_record:desirable:false'));
  assert.ok(kinds.includes('available_from:2027-02-01:desirable:false'));
  const sampleAmbiguous = sample.requirements.filter((r) => r.unconfirmed);
  assert.equal(sampleAmbiguous.length, 1);
  assert.equal(sampleAmbiguous[0].kind, 'other');
  assert.equal(sampleAmbiguous[0].need, 'not_specified');
  assert.ok(sampleAmbiguous[0].reviewNote);
  assert.deepEqual(sample.ignored.map((x) => x.text), ['Age under 45']);
  const found = extractRequirements(SAMPLE_OPPORTUNITY_JD + '\n- Desirable: Experience with similar programmes or equivalent\n- Age under 45\n- Gender: female');
  assert.equal(found.requirements.filter((r) => r.unconfirmed).length, 2);
  assert.ok(found.ignored.every((x) => x.reason === 'restricted'));
  assert.equal(found.ignored.length, 3);
  assert.ok(!found.requirements.some((r) => /age under|gender/i.test(r.value)));
  // Legitimate work lines mentioning gender or women are not swept into restricted attributes.
  const mixed = extractRequirements('Role: Programme Officer\n- Desirable: Gender equality reporting\n- Desirable: Experience with female entrepreneurs\n- Gender: female\n- Age: under 45\n- Male candidates only');
  assert.deepEqual(mixed.ignored.map((x) => x.text).sort(), ['Age: under 45', 'Gender: female', 'Male candidates only'].sort());
  assert.ok(!mixed.ignored.some((x) => /Gender equality|female entrepreneurs/.test(x.text)));
});

test('versions increment on edits; requirement version only changes when requirements change; handover freezes a copy', () => {
  let s = fresh();
  const created = savePosting(s, bank, BANK, input());
  const id = postingIdOf(created);
  s = ok(created);
  assert.deepEqual([findPosting(s, id)!.version, findPosting(s, id)!.requirementVersion], [1, 1]);
  const sameReq = findPosting(s, id)!;
  s = ok(savePosting(s, bank, BANK, { ...sameReq, title: 'Structured Outreach Officer II' }, id));
  assert.deepEqual([findPosting(s, id)!.version, findPosting(s, id)!.requirementVersion], [2, 1]);
  s = ok(savePosting(s, bank, BANK, { ...findPosting(s, id)!, requirements: [...findPosting(s, id)!.requirements, { id: '', kind: 'role', value: 'Outreach Officer', need: 'desirable', mandatory: false }] }, id));
  assert.deepEqual([findPosting(s, id)!.version, findPosting(s, id)!.requirementVersion], [3, 2]);
  s = ok(publishPosting(s, bank, id));
  s = ok(applyToPosting(s, 'aline', id, { message: '', recordIds: [], credentialIds: [], contact: false, consent: true }));
  const app = getOpportunityState(s).applications.at(-1)!;
  s = ok(setApplicationStatus(s, bank, app.id, 'shortlisted'));
  const preview = previewEvaluationHandover(s, bank, id)!;
  assert.equal(preview.postingVersion, 3);
  assert.equal(preview.requirementVersion, 2);
  assert.deepEqual(preview.applicationIds, [app.id]);
  assert.equal(getOpportunityState(s).handovers!.length, 0);
  refused(activateEvaluation(s, bank, id, {}), 'handover_review_required');
  const activated = activateEvaluation(s, bank, id, { reviewed: true });
  s = ok(activated);
  const handover = getOpportunityState(s).handovers![0];
  assert.equal(handover.postingVersion, 3);
  assert.equal(handover.requirementVersion, 2);
  assert.equal(handover.publisherName, 'Great Lakes Bank');
  assert.equal(handover.provenance[0].applicationId, app.id);
  assert.equal(listHandovers(s, bank, handover.assignmentId).length, 1);
  assert.equal(assignmentOrigins(s, bank, handover.assignmentId)[0].postingId, id);
  // A later requirement edit: the old handover still carries its frozen copy; reusing its rubric is refused.
  s = ok(savePosting(s, bank, BANK, { ...findPosting(s, id)!, requirements: [...findPosting(s, id)!.requirements, { id: '', kind: 'skill', value: 'Workshop Facilitation', need: 'mandatory', mandatory: true }] }, id));
  assert.equal(findPosting(s, id)!.requirementVersion, 3);
  assert.equal(getOpportunityState(s).handovers![0].requirements.length, handover.requirements.length);
  const app2 = ok(applyToPosting(s, 'kevin', id, { message: '', recordIds: [], credentialIds: [], contact: false, consent: true }));
  s = ok(setApplicationStatus(app2, bank, getOpportunityState(app2).applications.at(-1)!.id, 'shortlisted'));
  assert.equal(previewEvaluationHandover(s, bank, id, { assignmentId: handover.assignmentId })!.requirementsChanged, true);
  refused(activateEvaluation(s, bank, id, { assignmentId: handover.assignmentId, reviewed: true }), 'posting_requirements_changed');
  const freshHandover = activateEvaluation(s, bank, id, { createNew: true, reviewed: true });
  assert.equal(freshHandover.error, undefined);
  assert.notEqual((freshHandover.data as { assignmentId: string }).assignmentId, handover.assignmentId);
  assert.equal(getOpportunityState(freshHandover.nextState).handovers!.at(-1)!.requirementVersion, 3);
});

test('D49: confidential-client application never grants presentation consent; recipient context is fixed and specific', () => {
  const clientName = 'Lakeshore Health Trust';
  let s = fresh();
  const p = findPosting(s, 'post-northfield-grants')!;
  assert.equal(p.confidential, true);
  assert.equal(publicPosting(s, p).hiringClient, null);
  s = ok(applyToPosting(s, 'aline', p.id, { message: 'Interested.', recordIds: [], credentialIds: [], contact: false, consent: true }));
  assert.equal(getAgencyState(s).presentations.length, 0);
  const app = getOpportunityState(s).applications.at(-1)!;
  s = ok(setApplicationStatus(s, agency, app.id, 'shortlisted'));
  s = ok(activateEvaluation(s, agency, p.id, { reviewed: true }));
  const { assignmentId } = getOpportunityState(s).applications.find((a) => a.id === app.id)!;
  assert.ok(assignmentId);
  assert.equal(getAgencyState(s).presentations.length, 0);
  const requested = requestPresentation(s, agency, assignmentId!, 'aline');
  s = ok(requested);
  const pres = getAgencyState(s).presentations.at(-1)!;
  assert.equal(pres.status, 'awaiting');
  assert.equal(pres.consentScope, 'present_to_recipient');
  assert.equal(pres.recipientConfidential, true);
  assert.equal(pres.recipientName, '');
  assert.equal(pres.opportunityTitle, p.title);
  assert.ok(pres.assignmentTitleEn);
  assert.equal(pres.requestedByPersonId, agency);
  assert.ok(!JSON.stringify(pres).includes(clientName));
  assert.ok(!JSON.stringify(pres).includes('client-2'));
  const listed = requestItems(s, 'aline').filter((i) => i.type === 'presentation');
  assert.equal(listed.at(-1)?.confidentialWho, true);
  assert.match(listed.at(-1)?.detail ?? '', /^Confidential hiring client · /);
  assert.ok(!JSON.stringify(listed).includes(clientName));
  // No presentation is possible until the person grants this specific request.
  s = ok(setRecommended(s, agency, assignmentId!, 'aline', 'Recommended for review.'));
  assert.ok(!listHandovers(s, agency, assignmentId!).some((h) => h.confidential === false));
  s = ok(respondToPresentation(s, 'aline', pres.id, 'granted'));
  assert.equal(getAgencyState(s).presentations.find((x) => x.id === pres.id)!.status, 'granted');
  s = ok(respondToPresentation(s, 'aline', pres.id, 'withdrawn'));
  assert.equal(getAgencyState(s).presentations.find((x) => x.id === pres.id)!.status, 'withdrawn');
});

test('D49: non-confidential client recipient is named in the specific request', () => {
  let s = fresh();
  s = ok(applyToPosting(s, 'aline', 'post-northfield-logistics', { message: '', recordIds: [], credentialIds: [], contact: false, consent: true }));
  const app = getOpportunityState(s).applications.at(-1)!;
  s = ok(setApplicationStatus(s, agency, app.id, 'shortlisted'));
  const act = activateEvaluation(s, agency, 'post-northfield-logistics', { reviewed: true });
  s = ok(act);
  const { assignmentId } = act.data as { assignmentId: string };
  s = ok(requestPresentation(s, agency, assignmentId, 'aline'));
  const pres = getAgencyState(s).presentations.at(-1)!;
  assert.equal(pres.recipientConfidential, false);
  assert.ok(pres.recipientName && pres.recipientName !== '');
  assert.equal(pres.opportunityTitle, 'Regional Logistics Coordinator');
  assert.equal(pres.consentScope, 'present_to_recipient');
});

test('commercial boundary: structured creation, publication, matching and shortlisting stay free; no billing state changes', () => {
  let s = fresh();
  const before = JSON.stringify(s.institutional);
  const billing = /"(billing|payments|rates|charges|invoice|unitsUsed|creditsUsed|subscription|plan)"/i;
  const created = savePosting(s, bank, BANK, input({ requirements: [
    { id: '', kind: 'qualification', value: 'master', need: 'mandatory', mandatory: true },
    { id: '', kind: 'project', value: 'Baseline survey', need: 'desirable', mandatory: false },
    { id: '', kind: 'verification', value: 'confirmed_record', need: 'desirable', mandatory: false },
  ] }));
  const id = postingIdOf(created);
  s = ok(created);
  s = ok(savePosting(s, bank, BANK, { ...findPosting(s, id)!, title: 'Free structured creation' }, id));
  s = ok(publishPosting(s, bank, id));
  assert.ok(potentialMatches(s, bank, id));
  s = ok(applyToPosting(s, 'aline', id, { message: '', recordIds: [], credentialIds: [], contact: false, consent: true }));
  const app = getOpportunityState(s).applications.at(-1)!;
  s = ok(setApplicationStatus(s, bank, app.id, 'shortlisted'));
  assert.equal(JSON.stringify(s.institutional), before);
  assert.ok(!billing.test(JSON.stringify(s)));
  // No unit is deducted by activation either; no billing state is introduced. It remains a simulation.
  s = ok(activateEvaluation(s, bank, id, { reviewed: true }));
  assert.ok(!billing.test(JSON.stringify(s).replace(/"charge"/g, '')));
  assert.ok(!JSON.stringify(s.institutional).includes('unitsUsed'));
});
