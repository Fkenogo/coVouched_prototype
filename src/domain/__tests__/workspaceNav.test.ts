import test from 'node:test';
import assert from 'node:assert/strict';
import { activeNavSection, landingNavId, workspaceNav } from '../workspaceNav';

const sectionIds = (mode: Parameters<typeof workspaceNav>[0]['mode'], member = true) =>
  workspaceNav({ mode, member }).sections.map((s) => s.id);

test('every organization workspace lands on Overview', () => {
  for (const mode of ['organisation', 'recruitment', 'academic', 'procurement'] as const) {
    const nav = workspaceNav({ mode, member: true });
    assert.equal(activeNavSection(nav, landingNavId(nav)!)?.id, 'overview', mode);
  }
  const legacy = workspaceNav({ mode: 'organisation', member: false });
  assert.equal(activeNavSection(legacy, landingNavId(legacy)!)?.id, 'overview');
});

test('buyer keeps the five destinations in order', () => {
  assert.deepEqual(sectionIds('procurement'), ['overview', 'evaluations', 'saved', 'enquiries', 'organization', 'workspace', 'billing']);
});

test('a recruitment agency has its eleven destinations, with no function listed twice', () => {
  const nav = workspaceNav({ mode: 'recruitment', member: true });
  assert.deepEqual(nav.sections.map((s) => s.id), ['overview', 'talent', 'opportunities', 'assignments', 'discover', 'saved', 'enquiries', 'clients', 'organization', 'workspace', 'billing']);
  const all = [...nav.sections.flatMap((s) => s.entries), ...nav.tools].map((e) => e.id);
  assert.equal(new Set(all).size, all.length);
});

test('a bidder firm has its own eight destinations and no standalone directory or partnerships', () => {
  const nav = workspaceNav({ mode: 'organisation', member: true, bidderFirm: true });
  assert.deepEqual(nav.sections.map((s) => s.id), ['overview', 'assignments', 'discover', 'saved', 'enquiries', 'organization', 'workspace', 'billing']);
  const all = nav.sections.flatMap((s) => s.entries.map((e) => e.id));
  for (const gone of ['partnerships', 'directory', 'evaluations', 'reports', 'bidprep']) assert.ok(!all.includes(gone), gone);
});

test('unsupported destinations are left out, not shown empty', () => {
  assert.deepEqual(sectionIds('academic'), ['overview', 'verification', 'records', 'graduates', 'partnerships', 'enquiries', 'organization', 'workspace', 'billing']);
  assert.deepEqual(sectionIds('organisation', false), ['overview', 'organization']);
  assert.deepEqual(sectionIds('personal'), []);
});

test('no existing workspace function is lost', () => {
  const ids = (mode: Parameters<typeof workspaceNav>[0]['mode'], member = true) => {
    const nav = workspaceNav({ mode, member });
    return new Set([...nav.sections.flatMap((s) => s.entries), ...nav.tools].map((e) => e.id));
  };
  const has = (set: Set<string>, expected: string[]) => expected.forEach((id) => assert.ok(set.has(id), id));
  has(ids('organisation'), ['evaluations', 'bidprep', 'reports', 'partnerships', 'directory']);
  // Onboarding and invitations now live in the talent database; reports live inside each assignment.
  has(ids('recruitment'), ['talent', 'assignments', 'discover', 'saved', 'enquiries', 'clients']);
  // Issuance moved into Academic records, and audit history into each record.
  has(ids('academic'), ['verification', 'records', 'graduates', 'partnerships', 'enquiries']);
  has(ids('organisation', false), ['overview', 'requests', 'offers', 'directory', 'settings']);
});

test('employers have Opportunities beside Recruitment; bidder firms and buyers have none', () => {
  const employer = workspaceNav({ mode: 'organisation', member: true, employer: true }).sections.map((x) => x.id);
  assert.equal(employer.indexOf('opportunities'), employer.indexOf('assignments') - 1);
  for (const nav of [workspaceNav({ mode: 'organisation', member: true, bidderFirm: true }), workspaceNav({ mode: 'procurement', member: true })]) {
    assert.equal(nav.sections.some((x) => x.id === 'opportunities'), false);
  }
});
