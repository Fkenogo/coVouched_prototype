import test from 'node:test';
import assert from 'node:assert/strict';
import {
  agencyCan, claimWithAccount, createClientReport, createInitialDemoState, createIndependentAssignment, delegablePermissions, endRepresentation,
  askedToParticipate, deleteCvDraft, getAssignmentRole, projectPartnerWorkspace, sendCandidateRequest, teamPlan, firmCan, firmView, mayEditPartnerDraft, getAgencyState, getBidderState, getEvaluationState, importBatch, listClientReports, listRepresentations, loadRecruitmentExample,
  offerOpportunity, releaseClientReport, requestPresentation, requestRepresentation, resolveImportDuplicate, respondToClaim, respondToOpportunity,
  respondToPresentation, respondToRepresentation, searchWorkPassports, sendClaimInvitation, setAssignmentStage, setRecommended, type DemoState, type PersonaId,
} from '..';

const NF = 'org-northfield';
const admin: PersonaId = 'agency-admin';
const ok = (r: { nextState: DemoState; error?: string }) => { assert.equal(r.error, undefined); return r.nextState; };
const err = (r: { error?: string }, code: string) => assert.equal(r.error, code);

test('only the owner accepts; either side ends; one live relationship per agency; several agencies allowed', () => {
  let s = createInitialDemoState();
  err(respondToRepresentation(s, admin, 'rep-3', true), 'representation_owner_only');
  err(requestRepresentation(s, admin, NF, 'aline'), 'representation_exists');
  s = ok(respondToRepresentation(s, 'olivier', 'rep-3', true));
  s = ok(respondToRepresentation(s, 'aline', 'rep-4', true));
  assert.equal(getAgencyState(s).representations.filter((r) => r.personId === 'aline' && r.status === 'active').length, 2);
  s = ok(endRepresentation(s, 'aline', 'rep-1'));
  assert.equal(getAgencyState(s).representations.find((r) => r.id === 'rep-1')!.endedBy, 'individual');
  assert.equal(getAgencyState(s).representations.find((r) => r.id === 'rep-4')!.status, 'active');
  s = ok(endRepresentation(s, admin, 'rep-2'));
  s = ok(requestRepresentation(s, admin, NF, 'grace'));
  assert.ok(listRepresentations(s, admin, NF).some((r) => r.personId === 'grace' && r.status === 'pending'));
});

test('representation changes nothing on the Work Passport and opens no private record', () => {
  const before = createInitialDemoState();
  const s = ok(respondToRepresentation(before, 'olivier', 'rep-3', true));
  assert.deepEqual(s.passports, before.passports);
  assert.deepEqual(s.workRecords, before.workRecords);
  assert.deepEqual(s.evaluation, before.evaluation);
  const hidden = new Set(s.workRecords.filter((r) => r.visibility === 'private').map((r) => r.ownerId + r.versions[0].roleTitle));
  for (const m of searchWorkPassports(s, admin, NF, {})) for (const r of m.records) assert.ok(!hidden.has(m.personId + r.title) || m.source === 'cv');
});

test('the restricted member cannot do what only the administrator may, until delegated', () => {
  let s = createInitialDemoState();
  assert.ok(agencyCan(s, 'daniel', NF, 'talent.manage'));
  err(requestRepresentation(s, 'daniel', NF, 'esther'), 'institutional_permission_required');
  assert.ok(delegablePermissions(s, admin, NF, 'recruitment').includes('representation.manage'));
  assert.deepEqual(delegablePermissions(s, 'daniel', NF, 'recruitment'), []);
  s = { ...s, institutional: { ...s.institutional!, memberships: s.institutional!.memberships.map((m) => (m.id === 'mem-northfield-daniel' ? { ...m, permissions: [...m.permissions, 'representation.manage'] } : m)) } };
  ok(requestRepresentation(s, 'daniel', NF, 'esther'));
});

test('agency records are closed to other workspaces', () => {
  const s = createInitialDemoState();
  assert.equal(listRepresentations(s, 'bidder', NF).length, 0);
  assert.equal(firmCan(s, 'bidder', NF, 'discovery.search'), false);
  assert.equal(searchWorkPassports(s, 'bidder', NF, {}).length, 0);
  err(importBatch(s, 'bidder', 'org-kigali-advisory', { name: 'x', source: 'database', rows: [] }), 'institutional_permission_required');
});

test('import creates private drafts only; claiming does not accept representation; details are not retained', () => {
  let s = ok(loadRecruitmentExample(createInitialDemoState(), admin, NF));
  const batch = getAgencyState(s).batches[0];
  assert.ok(batch.items.every((i) => i.status === 'possible_duplicate' || !i.pending));
  assert.ok(!getAgencyState(s).representations.some((r) => getBidderState(s).drafts.some((d) => d.id === r.personId)));
  const draft = getBidderState(s).drafts.find((d) => d.status === 'claim_sent')!;
  assert.equal(s.people[draft.id], undefined);
  s = ok(respondToClaim(s, draft.claimReference!, { email: draft.email, password: 'synthetic-pass-1', accept: true }));
  const rep = getAgencyState(s).representations.find((r) => r.personId === draft.id)!;
  assert.equal(rep.status, 'pending');
});

test('a person with an account claims into it, privately and self-declared', () => {
  let s = createInitialDemoState();
  s = ok(importBatch(s, admin, NF, { name: 'db', source: 'database', rows: [{ sourceFile: 'row 2', notInterpreted: [], profile: { fullName: 'Esther Uwimana (CV)', email: s.people.esther.privateEmail, phone: '', headline: '', country: '', city: '', languages: [], skills: [], records: [], qualifications: [{ tempId: 'q1', kind: 'degree', title: 'BSc Synthetic', institutionName: '', year: '2020', sourceLine: '' }] } }] }));
  const id = getBidderState(s).drafts[0].id;
  s = ok(sendClaimInvitation(s, admin, NF, id));
  const reference = getBidderState(s).drafts[0].claimReference!;
  err(claimWithAccount(s, 'aline', reference), 'claim_not_found');
  s = ok(claimWithAccount(s, 'esther', reference));
  const added = s.credentials.find((c) => c.title === 'BSc Synthetic')!;
  assert.equal(added.ownerId, 'esther');
  assert.equal(new Set(s.credentials.map((c) => c.id)).size, s.credentials.length);
  assert.equal(added.visibility, 'private');
  assert.equal(getAgencyState(s).representations.find((r) => r.personId === 'esther')!.status, 'pending');
});

test('a possible duplicate waits for a decision and then drops the imported details', () => {
  let s = createInitialDemoState();
  s = ok(importBatch(s, admin, NF, { name: 'db', source: 'database', rows: [{ sourceFile: 'r', notInterpreted: [], profile: { fullName: 'Olivier Ndikumana', email: 'copy@example.com', phone: '', headline: '', country: '', city: '', languages: [], skills: [], records: [], qualifications: [] } }] }));
  const batch = getAgencyState(s).batches[0];
  assert.equal(batch.items[0].status, 'possible_duplicate');
  s = ok(resolveImportDuplicate(s, admin, batch.id, batch.items[0].key, false));
  assert.equal(getAgencyState(s).batches[0].items[0].pending, undefined);
  assert.equal(getBidderState(s).drafts.length, 0);
});

test('offers go only to represented people and interest shares nothing', () => {
  let s = createInitialDemoState();
  err(offerOpportunity(s, admin, NF, ['olivier'], { title: 'T', clientName: 'C', message: 'M' }), 'representation_required');
  s = ok(offerOpportunity(s, admin, NF, ['grace'], { title: 'T', clientName: 'C', message: 'M' }));
  const offer = getAgencyState(s).opportunities.at(-1)!;
  err(respondToOpportunity(s, 'aline', offer.id, true), 'representation_owner_only');
  const shares = getEvaluationState(s).candidateShares;
  s = ok(respondToOpportunity(s, 'grace', offer.id, true));
  assert.deepEqual(getEvaluationState(s).candidateShares, shares);
});

test('a client report needs recommendation and permission, and is withheld once permission goes', () => {
  let s = ok(loadRecruitmentExample(createInitialDemoState(), admin, NF));
  const id = getBidderState(s).assignments.find((a) => a.orgId === NF)!.id;
  err(createClientReport(s, admin, id), 'nothing_presentable');
  s = ok(setRecommended(s, admin, id, 'aline', 'Strong communications record.'));
  err(createClientReport(s, admin, id), 'nothing_presentable');
  s = ok(requestPresentation(s, admin, id, 'aline'));
  const ask = getAgencyState(s).presentations.at(-1)!;
  err(respondToPresentation(s, admin, ask.id, 'granted'), 'representation_owner_only');
  s = ok(respondToPresentation(s, 'aline', ask.id, 'granted'));
  s = ok(createClientReport(s, admin, id));
  const report = getAgencyState(s).clientReports[0];
  for (const r of s.workRecords.filter((x) => x.ownerId === 'aline' && x.visibility === 'private')) assert.ok(!report.content.includes(r.versions[0].roleTitle));
  err(releaseClientReport(s, 'daniel', report.id, 'export'), 'institutional_permission_required');
  ok(releaseClientReport(s, admin, report.id, 'share'));
  const withdrawn = ok(endRepresentation(s, 'aline', 'rep-1'));
  err(releaseClientReport(withdrawn, admin, report.id, 'share'), 'permission_withdrawn');
  assert.equal(listClientReports(withdrawn, admin, id)[0].content, '');
  const hidden = { ...s, workRecords: s.workRecords.map((r) => (r.ownerId === 'aline' ? { ...r, visibility: 'private' as const } : r)) };
  err(releaseClientReport(hidden, admin, report.id, 'export'), 'report_out_of_date');
  const dropped = ok(setRecommended(s, admin, id, 'aline', null));
  err(releaseClientReport(dropped, admin, report.id, 'share'), 'report_out_of_date');
  const ev = getEvaluationState(s);
  const removed = { ...s, evaluation: { ...ev, assignments: ev.assignments.map((x) => (x.id === id ? { ...x, shortlist: (x.shortlist ?? []).filter((e) => e.personId !== 'aline') } : x)) } };
  err(releaseClientReport(removed, admin, report.id, 'export'), 'report_out_of_date');
  const archived = ok(setAssignmentStage(s, admin, id, 'archived'));
  err(requestPresentation(archived, admin, id, 'grace'), 'assignment_closed');
  err(setRecommended(archived, admin, id, 'grace', 'x'), 'assignment_closed');
  err(createClientReport(archived, admin, id), 'assignment_closed');
  err(releaseClientReport(archived, admin, report.id, 'share'), 'assignment_closed');
});

test('an agency assignment is a recruitment assignment and never a buyer bid', () => {
  const s = createInitialDemoState();
  const made = createIndependentAssignment(s, admin, { orgId: NF, title: 'Officer', clientName: 'Lakeshore Health Trust', deadline: '' });
  const id = (made.data as { assignmentId: string }).assignmentId;
  assert.equal(getEvaluationState(ok(made)).assignments.find((a) => a.id === id)!.workspaceType, 'recruitment');
  assert.ok(firmView(s, NF));
});

test('declining a claim leaves no name, address or reference behind', () => {
  let s = ok(loadRecruitmentExample(createInitialDemoState(), admin, NF));
  let draft = getBidderState(s).drafts.find((d) => d.status === 'claim_sent')!;
  // A file named after the person must go too.
  const named = `${draft.fullName}.pdf`;
  s = { ...s, bidder: { ...getBidderState(s), drafts: getBidderState(s).drafts.map((d) => (d.id === draft.id ? { ...d, sourceFile: named } : d)) }, agency: { ...getAgencyState(s), batches: getAgencyState(s).batches.map((b) => ({ ...b, items: b.items.map((i) => (i.draftId === draft.id ? { ...i, sourceFile: named } : i)) })) } };
  s = ok(respondToClaim(s, draft.claimReference!, { email: draft.email, password: '', accept: false }));
  assert.ok(!JSON.stringify([getBidderState(s).drafts, getAgencyState(s).batches]).includes(named));
  const left = getBidderState(s).drafts.find((d) => d.id === draft.id)!;
  assert.deepEqual([left.status, left.fullName, left.email, left.claimReference], ['declined', '', '', undefined]);
  assert.ok(!JSON.stringify(getAgencyState(s).batches).includes(draft.fullName));
});

test('earlier partner drafts cannot be edited without the intake permission', () => {
  let s = createInitialDemoState();
  const draft = s.partnerDrafts.find((d) => d.partnerOrgId === NF)!;
  assert.ok(mayEditPartnerDraft(s, admin, draft.id));
  assert.ok(!mayEditPartnerDraft(s, 'bidder', draft.id));
  s = { ...s, institutional: { ...s.institutional!, memberships: s.institutional!.memberships.map((m) => (m.id === 'mem-northfield-daniel' ? { ...m, permissions: ['reports.view' as const] } : m)) } };
  assert.ok(!mayEditPartnerDraft(s, 'daniel', draft.id));
});

test('asking for evidence is not asking about interest', () => {
  let s = ok(loadRecruitmentExample(createInitialDemoState(), admin, NF));
  const id = getBidderState(s).assignments.find((a) => a.orgId === NF)!.id;
  const role = teamPlan(s, admin, id).find((r) => r.candidates.some((c) => c.personId === 'aline'))!.role.id;
  const found = () => teamPlan(s, admin, id).flatMap((r) => r.engagements).find((e) => e.personId === 'aline')!;
  s = ok(sendCandidateRequest(s, admin, id, role, 'aline', { kinds: ['evidence'], message: 'Evidence please' }));
  assert.equal(askedToParticipate(found()), false);
  s = ok(sendCandidateRequest(s, admin, id, role, 'aline', { kinds: ['participation', 'availability'], message: 'Interested?' }));
  assert.equal(askedToParticipate(found()), true);
});

const daniel = (s: DemoState, permissions: string[]): DemoState => ({ ...s, institutional: { ...s.institutional!, memberships: s.institutional!.memberships.map((m) => (m.id === 'mem-northfield-daniel' ? { ...m, permissions: permissions as never } : m)) } });

test('agency staff without assignment management do not act as owner', () => {
  const s = ok(loadRecruitmentExample(createInitialDemoState(), admin, NF));
  const id = getBidderState(s).assignments.find((a) => a.orgId === NF)!.id;
  const assignment = getEvaluationState(s).assignments.find((a) => a.id === id)!;
  assert.equal(getAssignmentRole(daniel(s, ['assignments.manage']), 'daniel', assignment), 'owner');
  assert.equal(getAssignmentRole(daniel(s, ['reports.view']), 'daniel', assignment), 'participant');
  assert.equal(getAssignmentRole(daniel(s, ['talent.manage']), 'daniel', assignment), null);
});

test('earlier partner drafts are not handed to staff without intake permission', () => {
  const s = createInitialDemoState();
  const full = projectPartnerWorkspace(s, NF, 'daniel');
  const limited = projectPartnerWorkspace(daniel(s, ['reports.view']), NF, 'daniel');
  assert.ok(full.authorized && full.drafts.length > 0);
  assert.ok(limited.authorized && !limited.drafts.length && !limited.batches.length && !limited.enquiries.length);
});

test('deleting a draft also clears a duplicate row naming the same person', () => {
  let s = createInitialDemoState();
  const row = { sourceFile: 'Zawadi Test.pdf', notInterpreted: [], profile: { fullName: 'Zawadi Test', email: 'zawadi@example.com', phone: '', headline: '', country: '' as const, city: '', languages: [], skills: [], records: [], qualifications: [] } };
  s = ok(importBatch(s, admin, NF, { name: 'one', source: 'database', rows: [row] }));
  s = ok(importBatch(s, admin, NF, { name: 'two', source: 'database', rows: [row] }));
  s = ok(deleteCvDraft(s, admin, NF, getBidderState(s).drafts[0].id));
  assert.ok(!JSON.stringify(getAgencyState(s).batches).includes('Zawadi'));
});
