import test from 'node:test';
import assert from 'node:assert/strict';
import { activeNavSection, landingNavId, workspaceNav } from '../workspaceNav';

const sectionIds = (mode: Parameters<typeof workspaceNav>[0]['mode'], member = true, orgId?: string) =>
  workspaceNav({ mode, member, orgId }).sections.map((s) => s.id);

test('every organization workspace lands on Overview', () => {
  for (const mode of ['organisation', 'recruitment', 'academic', 'procurement'] as const) {
    const nav = workspaceNav({ mode, member: true });
    assert.equal(activeNavSection(nav, landingNavId(nav)!)?.id, 'overview', mode);
  }
  const legacy = workspaceNav({ mode: 'organisation', member: false });
  assert.equal(activeNavSection(legacy, landingNavId(legacy)!)?.id, 'overview');
});

test('buyer, bidder and recruiter share the five destinations in order', () => {
  const five = ['overview', 'evaluations', 'organization', 'workspace', 'billing'];
  assert.deepEqual(sectionIds('procurement'), five);
  assert.deepEqual(sectionIds('organisation', true, 'org-kigali-advisory'), five);
  assert.deepEqual(sectionIds('recruitment'), five);
});

test('unsupported destinations are left out, not shown empty', () => {
  assert.deepEqual(sectionIds('academic'), ['overview', 'organization', 'workspace', 'billing']);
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
  has(ids('recruitment'), ['assignments', 'discover', 'saved', 'enquiries', 'partnerships', 'onboarding', 'invitations', 'reports']);
  has(ids('academic'), ['verification', 'issuance', 'partnerships', 'audit']);
  has(ids('organisation', false), ['overview', 'requests', 'offers', 'directory', 'settings']);
});
