import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SKILL_CONCEPTS,
  createInitialDemoState,
  hasPersonalPassport,
  hasSkill,
  isEnglishOnlySkill,
  publicPerson,
  relatedSkills,
  sameSkill,
  searchSkills,
  uniqueSkills,
} from '../index';
import { TANOVA_SKILLS } from '../skillTanovaData';

test('canonical names and aliases find the canonical skill', () => {
  assert.equal(searchSkills('Kubernetes', 'en')[0], 'Kubernetes');
  assert.equal(searchSkills('k8s', 'en')[0], 'Kubernetes');
  assert.equal(searchSkills('JS', 'en')[0], 'JavaScript');
  assert.equal(searchSkills('postgres', 'en')[0], 'PostgreSQL');
  assert.equal(searchSkills('java', 'en')[0], 'Java');
});

test('concepts present in both libraries appear once, with the French label where it exists', () => {
  for (const q of ['python', 'sql', 'javascript', 'risk management', 'financial analysis']) {
    const found = searchSkills(q, 'en', [], 50);
    assert.equal(found.filter((x) => sameSkill(x, found[0])).length, 1, q);
    assert.equal(new Set(found.map((x) => x.toLowerCase())).size, found.length, q);
  }
  assert.deepEqual(uniqueSkills(['Python', 'Python (computer programming)']), ['Python']);
  assert.equal(searchSkills('python', 'fr')[0], 'Python (programmation informatique)');
  assert.ok(searchSkills('gestion des risques', 'fr').length > 0);
  assert.equal(SKILL_CONCEPTS.filter((c) => c.key.startsWith('tanova:')).length, TANOVA_SKILLS.length - 5);
});

test('related is not identical: saved labels are never merged through an alias or a near match', () => {
  assert.ok(!sameSkill('JS', 'JavaScript'), 'an alias is a search term only');
  assert.ok(!sameSkill('conflict management', 'Conflict Resolution'));
  assert.ok(!sameSkill('financial management', 'P&L Management'));
  assert.ok(!sameSkill('SQL Server', 'SQL'));
  assert.ok(!searchSkills('CV', 'en').includes('Computer Vision'));
  assert.deepEqual(uniqueSkills(['JS', 'My local craft', 'JavaScript']), ['JS', 'My local craft', 'JavaScript']);
});

test('custom skills stay custom and related skills are only offered', () => {
  const chosen = ['My local craft', 'Docker'];
  const offered = relatedSkills(chosen, 'en', 10);
  assert.ok(offered.length > 0 && !offered.some((x) => hasSkill(chosen, x)));
  assert.deepEqual(chosen, ['My local craft', 'Docker']);
  assert.deepEqual(relatedSkills(['My local craft'], 'en'), []);
  assert.ok(isEnglishOnlySkill('Docker') && !isEnglishOnlySkill('JavaScript') && !isEnglishOnlySkill('My local craft'));
});

test('institutional personas have no personal passport and are not given one', () => {
  const s = createInitialDemoState();
  for (const id of ['hr', 'buyer', 'buyer-evaluator', 'buyer-approver', 'bidder'] as const) assert.equal(hasPersonalPassport(s, id), false, id);
  assert.equal(hasPersonalPassport(s, 'aline'), true);
  assert.equal(createInitialDemoState().passports.length, s.passports.length);
});

test('a passport that is not public shows no skills, including standalone ones', () => {
  const s = createInitialDemoState();
  assert.ok(publicPerson(s, s.people.aline).skills.length > 0);
  const hidden = { ...s, passports: s.passports.map((p) => (p.ownerId === 'aline' ? { ...p, visibility: 'private' as const } : p)) };
  assert.deepEqual(publicPerson(hidden, hidden.people.aline).skills, []);
});
