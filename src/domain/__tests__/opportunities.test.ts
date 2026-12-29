import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activateEvaluation, applyToPosting, assignmentOrigins, browsePostings, captureInstitutionalSnapshot, closePosting, createInitialDemoState,
  extractRequirements, findPosting, firmView, getAgencyState, getBidderState, getOpportunityState, inviteToPosting, invitable, isRepresented,
  listApplications, listClientReports, listPostings, offerPosting, openTo, potentialMatches, presentable, publicPosting, publishPosting,
  recommendedPostings, requestPresentation, savePosting, saveWorkPassport, setApplicationStatus, setOpportunityRecommendations,
  withdrawApplication, offerOpportunity, resetRegistrantSlot, clientShownToCandidate, SAMPLE_OPPORTUNITY_JD, type DemoState, type PersonaId, type PostingInput,
} from '..';
import { has, reveals } from '../textMatch';

const NF = 'org-northfield';
const BANK = 'org-glbank';
const agency: PersonaId = 'agency-admin';
const bank: PersonaId = 'bank-admin';
const ok = (r: { nextState: DemoState; error?: string }) => { assert.equal(r.error, undefined); return r.nextState; };
const refused = (r: { error?: string }, code: string) => assert.equal(r.error, code);
const fresh = createInitialDemoState;
const ids = (s: DemoState, who: PersonaId) => recommendedPostings(s, who).map((r) => r.posting.id);

const input = (patch: Partial<PostingInput> = {}): PostingInput => ({
  title: 'Outreach Officer', description: 'Synthetic.', type: 'employment', country: 'Burundi', city: 'Bujumbura', arrangement: 'onsite',
  requirements: [{ id: '', kind: 'skill', value: 'Community Outreach', mandatory: true }], closingDate: '2027-01-31', network: true, ...patch,
});
const apply = (s: DemoState, who: PersonaId, id: string, recordIds: string[] = [], credentialIds: string[] = []) =>
  applyToPosting(s, who, id, { message: 'Interested.', recordIds, credentialIds, contact: false, consent: true });
const appOf = (s: DemoState, who: PersonaId, postingId: string) => getOpportunityState(s).applications.find((a) => a.personId === who && a.postingId === postingId)!;

test('an employer drafts, then publishes, a structured opportunity for itself only', () => {
  let s = fresh();
  const made = savePosting(s, bank, BANK, input({ clientId: 'client-1', confidential: true }));
  // Naming an agency client is not something an employer may do.
  refused(made, 'institutional_permission_required');
  const res = savePosting(s, bank, BANK, input());
  s = ok(res);
  const id = (res.data as { postingId: string }).postingId;
  assert.equal(findPosting(s, id)!.status, 'draft');
  assert.ok(!browsePostings(s, 'aline').some((p) => p.id === id));
  s = ok(publishPosting(s, bank, id));
  assert.equal(publicPosting(s, findPosting(s, id)!).publisherType, 'employer');
  assert.ok(ids(s, 'aline').includes(id));
});

test('an agency needs a client and the client’s authorisation to publish', () => {
  let s = fresh();
  const res = savePosting(s, agency, NF, input());
  s = ok(res);
  const id = (res.data as { postingId: string }).postingId;
  refused(publishPosting(s, agency, id), 'posting_client_required');
  s = ok(savePosting(s, agency, NF, input({ clientId: 'client-1' }), id));
  refused(publishPosting(s, agency, id), 'posting_client_authorisation_required');
  s = ok(savePosting(s, agency, NF, input({ clientId: 'client-1', clientAuthorised: true }), id));
  s = ok(publishPosting(s, agency, id));
  assert.equal(publicPosting(s, findPosting(s, id)!).hiringClient, 'Cedar Bridge Communications');
});

test('a confidential client never appears in what a person can read, and cannot be typed into it', () => {
  const s = fresh();
  const shown = publicPosting(s, findPosting(s, 'post-northfield-grants')!);
  assert.equal(shown.hiringClient, null);
  assert.equal(shown.confidential, true);
  assert.ok(!JSON.stringify([shown, browsePostings(s, 'aline'), recommendedPostings(s, 'aline')]).match(/Lakeshore|client-2/));
  refused(savePosting(s, agency, NF, input({ clientId: 'client-2', confidential: true, description: 'Join Lakeshore Health Trust.' })), 'posting_names_client');
  const offered = ok(offerPosting(s, agency, 'post-northfield-grants', ['grace'], 'For you.'));
  assert.equal(getAgencyState(offered).opportunities.at(-1)!.clientName, '');
});

test('recommendations: relevant, partial, non-matching and private passports', () => {
  const s = fresh();
  const engagement = (who: PersonaId) => recommendedPostings(s, who).find((r) => r.posting.id === 'post-bank-engagement');
  assert.equal(engagement('aline')!.relevance.allMandatoryShown, true);
  assert.equal(engagement('kevin')!.relevance.allMandatoryShown, false);
  assert.equal(engagement('grace'), undefined);
  assert.deepEqual(ids(s, 'mariam'), []);
  assert.ok(ids(s, 'grace').includes('post-northfield-logistics'));
  assert.ok(ids(s, 'aline').includes('post-northfield-grants'));
  // Unstated information is unknown, never "not held".
  assert.equal(engagement('aline')!.relevance.matches.find((m) => m.requirement.value === 'French')!.status, 'not_established');
});

test('private records and a private passport are never read by matching', () => {
  let s = fresh();
  s = { ...s, workRecords: s.workRecords.map((r) => (r.ownerId === 'aline' ? { ...r, visibility: 'private' as const } : r)) };
  const hidden = { ...s, passports: s.passports.map((p) => (p.ownerId === 'aline' ? { ...p, visibility: 'private' as const } : p)) };
  assert.deepEqual(ids(hidden, 'aline'), []);
  assert.ok(browsePostings(hidden, 'mariam').length >= 3);
});

test('turning recommendations off stops matching and nothing else', () => {
  let s = ok(apply(fresh(), 'aline', 'post-bank-engagement'));
  const before = potentialMatches(s, bank, 'post-bank-engagement')!;
  s = setOpportunityRecommendations(s, 'aline', false);
  assert.deepEqual(ids(s, 'aline'), []);
  assert.equal(potentialMatches(s, bank, 'post-bank-engagement')!.all, before.all - 1);
  assert.ok(appOf(s, 'aline', 'post-bank-engagement'));
  s = ok(offerPosting(s, agency, 'post-northfield-grants', ['aline'], 'For you.'));
  assert.ok(openTo(s, findPosting(s, 'post-northfield-grants')!, 'aline'));
});

test('an application shares only what was ticked, once, and a private holder may apply', () => {
  let s = fresh();
  refused(applyToPosting(s, 'aline', 'post-bank-engagement', { message: '', recordIds: [], credentialIds: [], contact: false, consent: false }), 'application_consent_required');
  s = ok(apply(s, 'aline', 'post-bank-engagement', ['wr-aline-cedar', 'wr-olivier-confirmed']));
  assert.deepEqual(appOf(s, 'aline', 'post-bank-engagement').shared.recordIds, ['wr-aline-cedar']);
  refused(apply(s, 'aline', 'post-bank-engagement'), 'already_applied');
  s = ok(apply(s, 'mariam', 'post-bank-engagement'));
  assert.equal(listApplications(s, bank, 'post-bank-engagement').length, 3);
});

test('applying to an agency creates no representation and gives the client nothing', () => {
  const s = ok(apply(fresh(), 'kevin', 'post-northfield-logistics', ['wr-kevin-design']));
  assert.equal(isRepresented(s, NF, 'kevin'), false);
  assert.equal(getAgencyState(s).representations.filter((r) => r.personId === 'kevin').length, 0);
  assert.equal(getAgencyState(s).presentations.length, 0);
});

test('withdrawal hides the content and allows a new application', () => {
  let s = ok(apply(fresh(), 'aline', 'post-bank-engagement', ['wr-aline-cedar']));
  const a = appOf(s, 'aline', 'post-bank-engagement');
  refused(withdrawApplication(s, bank, a.id), 'application_owner_only');
  s = ok(withdrawApplication(s, 'aline', a.id));
  const seen = listApplications(s, bank, 'post-bank-engagement').find((x) => x.id === a.id)!;
  assert.deepEqual(seen.shared.recordIds, []);
  assert.equal(seen.message, '');
  refused(setApplicationStatus(s, bank, a.id, 'shortlisted'), 'stage_not_allowed');
  ok(apply(s, 'aline', 'post-bank-engagement'));
});

test('closed and expired opportunities take no application', () => {
  let s = fresh();
  refused(apply(s, 'aline', 'post-bank-records'), 'posting_not_available');
  refused(apply({ ...s, currentReferenceDate: '2027-02-01' }, 'aline', 'post-bank-engagement'), 'posting_not_available');
  s = ok(closePosting(s, bank, 'post-bank-engagement'));
  assert.equal(appOf(s, 'olivier', 'post-bank-engagement').status, 'closed');
  refused(apply(s, 'aline', 'post-bank-engagement'), 'posting_not_available');
});

test('one opportunity across network and targeted offer yields one application', () => {
  let s = ok(offerPosting(fresh(), agency, 'post-northfield-logistics', ['aline'], 'Thought of you.'));
  s = ok(offerPosting(s, agency, 'post-northfield-logistics', ['aline'], 'Again.'));
  assert.equal(getAgencyState(s).opportunities.filter((o) => o.postingId === 'post-northfield-logistics').length, 1);
  s = ok(apply(s, 'aline', 'post-northfield-logistics'));
  refused(apply(s, 'aline', 'post-northfield-logistics'), 'already_applied');
  refused(offerPosting(s, agency, 'post-northfield-logistics', ['kevin'], 'Hi.'), 'representation_required');
});

test('a targeted-only opportunity is visible only to those it was sent to', () => {
  let s = fresh();
  const res = savePosting(s, agency, NF, input({ clientId: 'client-1', clientAuthorised: true, network: false }));
  s = ok(res);
  const id = (res.data as { postingId: string }).postingId;
  s = ok(publishPosting(s, agency, id));
  assert.ok(!browsePostings(s, 'kevin').some((p) => p.id === id));
  refused(apply(s, 'kevin', id), 'posting_not_available');
  s = ok(offerPosting(s, agency, id, ['grace'], 'For you.'));
  ok(apply(s, 'grace', id));
});

test('invitations respect contact rules', () => {
  let s = fresh();
  assert.ok(invitable(s, agency, NF).includes('aline'));
  s = ok(saveWorkPassport(s, bank, BANK, 'kevin'));
  s = ok(inviteToPosting(s, bank, 'post-bank-engagement', ['kevin'], 'Have a look.'));
  assert.ok(s.enquiries.some((e) => e.toPersonId === 'kevin' && e.purpose === 'Community Engagement Officer'));
  refused(inviteToPosting(s, bank, 'post-bank-engagement', ['mariam'], 'Hello.'), 'invitation_not_permitted');
});

test('organisations cannot read or act on one another’s applications', () => {
  const s = fresh();
  assert.deepEqual(listApplications(s, bank, 'post-northfield-logistics'), []);
  assert.deepEqual(listApplications(s, agency, 'post-bank-engagement'), []);
  assert.deepEqual(listPostings(s, agency, BANK), []);
  refused(setApplicationStatus(s, bank, 'app-grace-logistics', 'shortlisted'), 'institutional_permission_required');
  refused(savePosting(s, bank, BANK, input(), 'post-northfield-logistics'), 'institutional_permission_required');
});

test('member permissions separate drafting, publishing, shortlisting, spending and client sharing', () => {
  let s = fresh();
  const made = savePosting(s, 'daniel', NF, input());
  s = ok(made);
  refused(publishPosting(s, 'daniel', (made.data as { postingId: string }).postingId), 'institutional_permission_required');
  assert.equal(listApplications(s, 'daniel', 'post-northfield-logistics').length, 1);
  refused(activateEvaluation(s, 'daniel', 'post-northfield-logistics', {}), 'institutional_permission_required');
  assert.deepEqual(listPostings(s, 'bank-evaluator', BANK), []);
});

test('manual shortlisting is free and evaluation activation carries only consented evidence', () => {
  for (const [who, org, postingId, applicationId] of [[bank, BANK, 'post-bank-engagement', 'app-olivier-engagement'], [agency, NF, 'post-northfield-logistics', 'app-grace-logistics']] as const) {
    let s = fresh();
    refused(activateEvaluation(s, who, postingId, {}), 'nothing_to_evaluate');
    s = ok(setApplicationStatus(s, who, applicationId, 'shortlisted'));
    assert.equal(getBidderState(s).assignments.filter((a) => a.orgId === org).length, getBidderState(fresh()).assignments.filter((a) => a.orgId === org).length);
    const res = activateEvaluation(s, who, postingId, { reviewed: true });
    s = ok(res);
    const { assignmentId } = res.data as { assignmentId: string };
    const a = getOpportunityState(s).applications.find((x) => x.id === applicationId)!;
    assert.equal(a.assignmentId, assignmentId);
    assert.equal(findPosting(s, postingId)!.assignmentId, assignmentId);
    const snapshot = captureInstitutionalSnapshot(firmView(s, org), assignmentId, a.personId, 'x');
    assert.deepEqual(snapshot.items.map((i) => i.refId).sort(), [...a.shared.recordIds, ...a.shared.credentialIds].sort());
    assert.equal(assignmentOrigins(s, who, assignmentId)[0].postingId, postingId);
    // Withdrawal ends the access the application gave.
    const withdrawn = ok(withdrawApplication(s, a.personId, a.id));
    assert.equal(withdrawn.evaluation!.candidateShares.find((x) => x.id === `appshare-${a.id}`)!.status, 'revoked');
  }
});

test('an agency applicant reaches a client only through the existing permission', () => {
  let s = ok(setApplicationStatus(fresh(), agency, 'app-grace-logistics', 'shortlisted'));
  const res = activateEvaluation(s, agency, 'post-northfield-logistics', { reviewed: true });
  s = ok(res);
  const { assignmentId } = res.data as { assignmentId: string };
  assert.deepEqual(presentable(s, assignmentId), []);
  assert.deepEqual(listClientReports(s, agency, assignmentId), []);
  ok(requestPresentation(s, agency, assignmentId, 'grace'));
});

test('a job description is read into requirements the publisher can amend', () => {
  const { title, requirements } = extractRequirements(SAMPLE_OPPORTUNITY_JD);
  assert.equal(title, 'Monitoring and Reporting Officer');
  const find = (kind: string) => requirements.filter((r) => r.kind === kind).map((r) => [r.value, r.mandatory]);
  assert.deepEqual(find('qualification'), [['bachelor', true]]);
  assert.deepEqual(find('experience'), [['3', true]]);
  assert.deepEqual(find('skill'), [['Grant Reporting', true], ['Community Outreach', false]]);
  assert.deepEqual(find('language'), [['French', false]]);
  assert.deepEqual(find('field'), [['Communications', true]]);
});

test('review: an offer cannot point to another organisation’s opportunity', () => {
  const s = createInitialDemoState();
  const res = offerOpportunity(s, 'agency-admin', 'org-northfield', ['aline'], { title: 'x', clientName: '', message: 'hi', postingId: 'post-bank-engagement' });
  assert.equal(res.error, 'posting_not_available');
});

test('review: a confidential client cannot be named through proficiency or a message', () => {
  const s = createInitialDemoState();
  const p = findPosting(s, 'post-northfield-grants')!;
  const client = getAgencyState(s).clients.find((c) => c.id === p.clientId)!.name;
  const named = { ...p, requirements: [{ id: '', kind: 'language' as const, value: 'French', level: client.toUpperCase().replace(' ', '  '), mandatory: true }] };
  assert.equal(savePosting(s, 'agency-admin', 'org-northfield', named, p.id).error, 'posting_names_client');
  assert.equal(offerPosting(s, 'agency-admin', p.id, ['aline'], `Work with ${client}`).error, 'posting_names_client');
});

test('review: a publisher cannot forge a withdrawal', () => {
  const s = createInitialDemoState();
  assert.ok(setApplicationStatus(s, 'bank-admin', 'app-olivier-engagement', 'withdrawn' as never).error);
});

test('review: resetting the registrant leaves no opportunity data behind', () => {
  const s = createInitialDemoState();
  const hub = s.opportunityHub!;
  const dirty = { ...s, opportunityHub: { ...hub, applications: [...hub.applications, { ...hub.applications[0], id: 'app-x', personId: 'jeanne' as const }], saved: [{ personId: 'jeanne' as const, postingId: 'post-bank-engagement' }], recommendationsOff: ['jeanne' as const] } };
  const clean = resetRegistrantSlot(dirty).opportunityHub!;
  assert.equal([...clean.applications, ...clean.saved].some((x) => x.personId === 'jeanne'), false);
  assert.deepEqual(clean.recommendationsOff, []);
});

test('review: one client’s assignment cannot take another client’s applicants, and the mask stays', () => {
  let s = fresh();
  s = ok(setApplicationStatus(s, agency, 'app-grace-logistics', 'shortlisted'));
  const first = activateEvaluation(s, agency, 'post-northfield-logistics', { reviewed: true });
  s = ok(first);
  const { assignmentId } = first.data as { assignmentId: string };
  s = ok(apply(s, 'aline', 'post-northfield-grants'));
  s = ok(setApplicationStatus(s, agency, appOf(s, 'aline', 'post-northfield-grants').id, 'shortlisted'));
  refused(activateEvaluation(s, agency, 'post-northfield-grants', { assignmentId, reviewed: true }), 'assignment_client_mismatch');

  const own = activateEvaluation(s, agency, 'post-northfield-grants', { reviewed: true });
  s = ok(own);
  const other = (own.data as { assignmentId: string }).assignmentId;
  const p = findPosting(s, 'post-northfield-grants')!;
  s = ok(savePosting(s, agency, NF, { ...p, assignmentId: undefined }, p.id));
  assert.equal(clientShownToCandidate(s, other, 'Named Client'), '');
});

test('review: a record edited after applying is not handed to the assignment', () => {
  let s = fresh();
  const record = s.workRecords.find((r) => r.ownerId === 'aline')!;
  s = ok(apply(s, 'aline', 'post-bank-engagement', [record.id]));
  const a = appOf(s, 'aline', 'post-bank-engagement');
  assert.ok(a.shared.recordVersions?.[record.id]);
  // A minor edit keeps the version id and changes the text.
  s = { ...s, workRecords: s.workRecords.map((r) => (r.id === record.id ? { ...r, versions: r.versions.map((v) => ({ ...v, description: 'EDITED-AFTER' })) } : r)) };
  s = ok(setApplicationStatus(s, bank, a.id, 'shortlisted'));
  s = ok(activateEvaluation(s, bank, 'post-bank-engagement', { reviewed: true }));
  assert.deepEqual(s.evaluation!.candidateShares.find((x) => x.id === `appshare-${a.id}`)!.recordIds, []);
});

test('review: a direct offer cannot name a confidential client', () => {
  const s = createInitialDemoState();
  const client = getAgencyState(s).clients.find((c) => c.id === 'client-2')!.name;
  const base = { title: 'Grants lead', clientName: client, message: 'hi', postingId: 'post-northfield-grants' };
  assert.equal(offerOpportunity(s, 'agency-admin', 'org-northfield', ['aline'], { ...base, message: `For ${client}` }).error, 'posting_names_client');
  const sent = offerOpportunity(s, 'agency-admin', 'org-northfield', ['aline'], base).nextState;
  assert.equal(getAgencyState(sent).opportunities.at(-1)!.clientName, '');
});

test('review: revoking an application’s access is a refusal unless a later application follows the withdrawal', () => {
  let s = ok(setApplicationStatus(fresh(), bank, 'app-olivier-engagement', 'shortlisted'));
  s = ok(activateEvaluation(s, bank, 'post-bank-engagement', { reviewed: true }));
  const { assignmentId } = findPosting(s, 'post-bank-engagement')!;
  // The holder revokes the grant directly, then a second application waits for the same assignment.
  s = { ...s, evaluation: { ...s.evaluation!, candidateShares: s.evaluation!.candidateShares.map((x) => (x.id === 'appshare-app-olivier-engagement' ? { ...x, status: 'revoked' as const } : x)) } };
  const first = getOpportunityState(s).applications.find((a) => a.id === 'app-olivier-engagement')!;
  s = { ...s, opportunityHub: { ...s.opportunityHub!, applications: [...s.opportunityHub!.applications, { ...first, id: 'app-second', assignmentId: undefined }] } };
  refused(activateEvaluation(s, bank, 'post-bank-engagement', { assignmentId, reviewed: true }), 'applicant_declined_access');
});

test('review: name matching copes with trailing punctuation and other scripts', () => {
  assert.equal(has('Work with Acme Ltd today', 'Acme Ltd.'), true);
  assert.equal(has('Работа в Вода Траст', 'Вода Траст'), true);
  assert.equal(has('Anything at all', 'Вода Траст'), false);
  assert.equal(has('Anything', '()'), false);
});

test('review: a name is found in any spelling or script, without refusing ordinary words', () => {
  assert.equal(reveals('LakeshoreHealthTrusts', 'Lakeshore Health Trust'), true);
  assert.equal(reveals('加入北京银行工作', '北京银行'), true);
  assert.equal(reveals('Join Acme株式会社', 'Acme'), true);
  assert.equal(reveals('Community lead', 'UN'), false);
  for (const t of ['GIZs lead', 'Lead GIZ2026', 'With G I Z', 'At G.I.Z. today']) assert.equal(reveals(t, 'GIZ'), true);
  assert.equal(reveals('Work with WHO', 'W.H.O.'), true);
  const s = createInitialDemoState();
  const res = offerOpportunity(s, 'agency-admin', 'org-northfield', ['aline'], { title: 'LakeshoreHealthTrust lead', clientName: '', message: 'hi', postingId: 'post-northfield-grants' });
  assert.equal(res.error, 'posting_names_client');
});

test('review: a revocation made before withdrawing is still a refusal', () => {
  let s = ok(setApplicationStatus(fresh(), bank, 'app-olivier-engagement', 'shortlisted'));
  s = ok(activateEvaluation(s, bank, 'post-bank-engagement', { reviewed: true }));
  const { assignmentId } = findPosting(s, 'post-bank-engagement')!;
  s = { ...s, evaluation: { ...s.evaluation!, candidateShares: s.evaluation!.candidateShares.map((x) => (x.id === 'appshare-app-olivier-engagement' ? { ...x, status: 'revoked' as const } : x)) } };
  s = ok(withdrawApplication(s, 'olivier', 'app-olivier-engagement'));
  const first = getOpportunityState(s).applications.find((a) => a.id === 'app-olivier-engagement')!;
  s = { ...s, opportunityHub: { ...s.opportunityHub!, applications: [...s.opportunityHub!.applications, { ...first, id: 'app-second', status: 'shortlisted' as const, assignmentId: undefined }] } };
  refused(activateEvaluation(s, bank, 'post-bank-engagement', { assignmentId, reviewed: true }), 'applicant_declined_access');
});
