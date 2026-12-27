import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyTorExtraction, approveTeamRequirements, assignPanelMember, createBidderReport, createInitialDemoState, createReportDraft, createRubricAmendment,
  deleteCvDraft, draftTeamRequirements, exportBidderReport, exportEvaluationReport, exportTeamReport, getInstitutionalEvidenceReview, getInstitutionalMatrix, projectEvaluationAssignment, findAssignment, getActiveRubric, getAgencyState, getAssignmentRole, getBidderState, importBatch, listReports,
  loadRecruitmentExample, resolveImportDuplicate, respondToClaim, sendClaimInvitation, updateRubricRole, type CvProfile, type DemoState, type PersonaId,
} from '..';

const NF = 'org-northfield';
const admin: PersonaId = 'agency-admin';
const ok = (r: { nextState: DemoState; error?: string }) => { assert.equal(r.error, undefined); return r.nextState; };
const REFUSALS = ['assignment_not_authorized', 'institutional_permission_required', 'report_permission_required'];

/** Daniel holds exactly these permissions: no assignment management unless listed. */
const daniel = (s: DemoState, ...permissions: string[]): DemoState => ({ ...s, institutional: { ...s.institutional!, memberships: s.institutional!.memberships.map((m) => (m.id === 'mem-northfield-daniel' ? { ...m, permissions: permissions as never } : m)) } });

const example = () => {
  const s = ok(loadRecruitmentExample(createInitialDemoState(), admin, NF));
  return { s, id: getBidderState(s).assignments.find((a) => a.orgId === NF)!.id };
};
const roleId = (s: DemoState, id: string) => getActiveRubric(findAssignment(s, id)!)!.roles[0].id;

test('delegated requirements and rubric permissions work without assignment management', () => {
  const { s, id } = example();
  const amend = (x: DemoState) => createRubricAmendment(x, 'daniel', id, { reason: 'Clarified duties', authority: 'Client request' });
  assert.ok(REFUSALS.includes(amend(daniel(s, 'reports.view')).error!));
  const editor = daniel(s, 'rubric.edit');
  let x = ok(amend(editor));
  x = ok(updateRubricRole(x, 'daniel', id, roleId(x, id), { titleEn: 'Programme Lead' }));
  // The path the agency screen uses: draft from the documents, then approve.
  const doc = findAssignment(s, id)!.sourceDocuments!.at(-1)!.id;
  const drafted = ok(draftTeamRequirements(editor, 'daniel', id, [doc]));
  const terms = { complianceOnly: true, amendmentReason: 'Clarified duties' };
  assert.ok(REFUSALS.includes(approveTeamRequirements(drafted, 'daniel', id, terms).error!), 'editing does not include approval');
  const approved = ok(approveTeamRequirements(daniel(drafted, 'rubric.approve'), 'daniel', id, terms));
  assert.equal(getActiveRubric(findAssignment(approved, id)!)!.version, 2);
  assert.ok(!REFUSALS.includes(applyTorExtraction(daniel(s, 'tor.manage', 'rubric.edit'), 'daniel', id, 'none').error ?? ''));
  assert.ok(REFUSALS.includes(applyTorExtraction(daniel(s, 'tor.manage'), 'daniel', id, 'none').error!));
});

test('delegated panel management works alone, and a panel seat still limits its holder', () => {
  const { s, id } = example();
  assert.ok(!REFUSALS.includes(assignPanelMember(daniel(s, 'panel.manage'), 'daniel', id, admin, 'evaluator').error ?? ''));
  assert.ok(REFUSALS.includes(assignPanelMember(daniel(s, 'rubric.edit'), 'daniel', id, admin, 'evaluator').error!));
  const seated = ok(assignPanelMember(s, admin, id, 'daniel', 'evaluator'));
  assert.equal(getAssignmentRole(daniel(seated, 'rubric.edit', 'report.create'), 'daniel', findAssignment(seated, id)!), 'evaluator');
  assert.ok(REFUSALS.includes(createReportDraft(daniel(seated, 'report.create'), 'daniel', id).error!));
});

test('report creation, viewing and export are delegated separately', () => {
  const { s, id } = example();
  const author = daniel(s, 'report.create');
  assert.ok(!REFUSALS.includes(createReportDraft(author, 'daniel', id).error ?? ''));
  const made = ok(createBidderReport(author, 'daniel', id, 'internal'));
  const reportId = getBidderState(made).reports.at(-1)!.id;
  assert.equal(listReports(made, 'daniel', NF, id).length, 0, 'creating does not include reading');
  assert.equal(listReports(daniel(made, 'reports.view'), 'daniel', NF, id).length, 1);
  assert.ok('error' in exportBidderReport(daniel(made, 'reports.view'), 'daniel', reportId));
  assert.ok('content' in exportBidderReport(daniel(made, 'reports.view', 'report.export'), 'daniel', reportId));
  assert.ok(createBidderReport(daniel(s, 'reports.view'), 'daniel', id, 'internal').error);
});

test('export needs reading too, and requirement or report authors read no candidate material', () => {
  const { s, id } = example();
  const made = ok(createReportDraft(s, admin, id));
  const reportId = made.evaluation!.reports.at(-1)!.id;
  assert.equal(exportEvaluationReport(daniel(made, 'report.export'), 'daniel', reportId, 'csv').ok, false);
  // Past the permission check, only the report's own draft state stops it.
  assert.equal(exportEvaluationReport(daniel(made, 'report.export'), 'daniel', reportId, 'csv').error, 'report_export_denied');
  assert.equal(exportEvaluationReport(daniel(made, 'report.export', 'reports.view'), 'daniel', reportId, 'csv').error, 'report_not_approved');
  for (const only of ['rubric.edit', 'report.create', 'report.export', 'panel.manage']) {
    const x = daniel(made, only);
    assert.equal(projectEvaluationAssignment(x, 'daniel', id).authorized, false, only);
    assert.equal(getInstitutionalMatrix(x, 'daniel', id).authorized, false, only);
    assert.equal(getInstitutionalEvidenceReview(x, 'daniel', id, {}).authorized, false, only);
  }
  assert.notEqual(projectEvaluationAssignment(daniel(made, 'reports.view'), 'daniel', id).authorized, false);
});

test('a panel manager cannot seat themselves, and a seat alone opens no candidate material', () => {
  const { s, id } = example();
  assert.equal(assignPanelMember(daniel(s, 'panel.manage'), 'daniel', id, 'daniel', 'evaluator').error, 'self_assignment_not_permitted');
  const seated = ok(assignPanelMember(s, admin, id, 'daniel', 'evaluator'));
  assert.equal(projectEvaluationAssignment(daniel(seated, 'panel.manage'), 'daniel', id).authorized, false);
  assert.equal(getInstitutionalMatrix(daniel(seated, 'panel.manage'), 'daniel', id).authorized, false);
});

test('taking a team report away needs report viewing in an agency', () => {
  const { s, id } = example();
  assert.equal(exportTeamReport(daniel(s, 'report.export', 'shortlist.manage'), 'daniel', id, 'csv').ok, false);
  assert.equal(exportTeamReport(daniel(s, 'report.export', 'shortlist.manage', 'reports.view'), 'daniel', id, 'csv').ok, true);
});

test('a skipped namesake row keeps nothing about the person', () => {
  let s = load(createInitialDemoState(), 'one', row('a.pdf', 'sam.a@example.com'), row('unknown.pdf', ''));
  s = ok(resolveImportDuplicate(s, admin, getAgencyState(s).batches.at(-1)!.id, 'item-2', false));
  assert.equal(items(s)[1].name, '');
  assert.equal(items(s)[1].sourceFile, '');
  s = ok(deleteCvDraft(s, admin, NF, getBidderState(s).drafts.find((d) => d.email === 'sam.a@example.com')!.id));
  assert.ok(!JSON.stringify(items(s)).includes('Sam Lee'));
});

test('delegation does not outlive the membership', () => {
  const { s, id } = example();
  const gone = daniel(s, 'rubric.edit', 'report.create');
  const revoked = { ...gone, institutional: { ...gone.institutional!, memberships: gone.institutional!.memberships.map((m) => (m.id === 'mem-northfield-daniel' ? { ...m, authorityStatus: 'revoked' as never } : m)) } };
  assert.equal(getAssignmentRole(revoked, 'daniel', findAssignment(revoked, id)!), null);
  assert.ok(createReportDraft(revoked, 'daniel', id).error);
});

// ---------- Namesakes ----------

const profile = (email: string): CvProfile => ({ fullName: 'Sam Lee', email, phone: '', headline: '', country: '', city: '', languages: [], skills: [], records: [], qualifications: [] });
const row = (file: string, email: string) => ({ sourceFile: file, notInterpreted: [], profile: profile(email) });
const load = (s: DemoState, name: string, ...rows: ReturnType<typeof row>[]) => ok(importBatch(s, admin, NF, { name, source: 'database', rows }));
const items = (s: DemoState) => getAgencyState(s).batches.filter((b) => b.orgId === NF).flatMap((b) => b.items);

test('two candidates with identical names stay independent through import, deletion and decline', () => {
  let s = load(createInitialDemoState(), 'one', row('a.pdf', 'sam.a@example.com'), row('b.pdf', 'sam.b@example.com'));
  s = load(s, 'two', row('a-again.pdf', 'sam.a@example.com'), row('b-again.pdf', 'sam.b@example.com'));
  const [a, b] = getBidderState(s).drafts.filter((d) => d.orgId === NF && d.fullName === 'Sam Lee');
  assert.notEqual(a.id, b.id);
  assert.deepEqual(items(s).map((i) => i.draftId), [a.id, b.id, a.id, b.id]);

  const theirs = (x: DemoState) => items(x).filter((i) => i.draftId === b.id);
  const deleted = ok(deleteCvDraft(s, admin, NF, a.id));
  assert.deepEqual(theirs(deleted), theirs(s));
  assert.ok(items(deleted).filter((i) => i.draftId === a.id).every((i) => !i.name && !i.sourceFile));
  assert.deepEqual(getBidderState(deleted).drafts.find((d) => d.id === b.id), b);

  const invited = ok(sendClaimInvitation(s, admin, NF, a.id));
  const reference = getBidderState(invited).drafts.find((d) => d.id === a.id)!.claimReference!;
  const declined = ok(respondToClaim(invited, reference, { email: 'sam.a@example.com', password: '', accept: false }));
  assert.deepEqual(theirs(declined), theirs(s));
  assert.ok(!JSON.stringify([items(declined), getBidderState(declined).drafts]).includes('sam.a@'));
});

test('an undecided namesake row survives the other person being erased', () => {
  let s = load(createInitialDemoState(), 'one', row('a.pdf', 'sam.a@example.com'), row('unknown.pdf', ''));
  const held = getBidderState(s).drafts.find((d) => d.email === 'sam.a@example.com')!;
  const open = items(s)[1];
  assert.equal(open.status, 'possible_duplicate');
  assert.equal(open.matchDraftId, held.id);
  s = ok(deleteCvDraft(s, admin, NF, held.id));
  assert.equal(items(s)[1].name, 'Sam Lee');
  assert.equal(items(s)[1].matchDraftId, undefined);
  s = ok(resolveImportDuplicate(s, admin, getAgencyState(s).batches.at(-1)!.id, open.key, true));
  assert.equal(items(s)[1].status, 'imported');
});

test('a namesake row can be kept as a different person or skipped', () => {
  const s = load(createInitialDemoState(), 'one', row('a.pdf', 'sam.a@example.com'), row('unknown.pdf', ''));
  const batch = getAgencyState(s).batches.at(-1)!.id;
  const count = (x: DemoState) => getBidderState(x).drafts.filter((d) => d.fullName === 'Sam Lee').length;
  assert.equal(count(ok(resolveImportDuplicate(s, admin, batch, 'item-2', true))), 2);
  assert.equal(count(ok(resolveImportDuplicate(s, admin, batch, 'item-2', false))), 1);
});

test('erasure in one agency leaves another agency alone', () => {
  let s = load(createInitialDemoState(), 'one', row('a.pdf', 'sam.a@example.com'));
  const other = { id: 'batch-other', orgId: 'org-other-agency', name: 'x', source: 'database' as const, createdAt: s.currentReferenceDate, createdByPersonId: admin, items: [{ key: 'item-1', sourceFile: 'o.pdf', name: 'Sam Lee', status: 'possible_duplicate' as const, pending: { profile: profile('sam.a@example.com'), notInterpreted: [] } }] };
  s = { ...s, agency: { ...s.agency!, batches: [...s.agency!.batches, other] } };
  s = ok(deleteCvDraft(s, admin, NF, getBidderState(s).drafts.find((d) => d.email === 'sam.a@example.com')!.id));
  assert.deepEqual(s.agency!.batches.at(-1), other);
});
