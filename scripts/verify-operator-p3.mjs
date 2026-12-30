// Focused Phase 3 browser verification & screenshot script for COU-OP-ALIGN-002-P3-REV-001.
// Runs with PLAYWRIGHT_CORE=... BASE_URL=http://127.0.0.1:4243 node scripts/verify-operator-p3.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4243';
const OUT = join(process.cwd(), 'docs/screenshots/cou-op-align-002-p3');
mkdirSync(OUT, { recursive: true });

let passed = 0;
let failed = 0;
const failures = [];

function check(name, cond, detail = '') {
  if (cond) {
    passed += 1;
    console.log(`PASS: ${name}`);
  } else {
    failed += 1;
    failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
    console.error(`FAIL: ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
page.setDefaultTimeout(15000);

const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => {
  if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.location().url)) {
    errors.push(`console.error: ${m.text()}`);
  }
});

const shot = async (name) => {
  await page.screenshot({ path: join(OUT, `${name}.png`), fullPage: true, timeout: 30000 });
};

const personaSelect = () => page.locator('select').filter({ has: page.locator('option[value="bidder"]') }).first();
const switchPersona = async (personaId) => {
  if (!(await personaSelect().isVisible())) {
    await page.getByRole('button', { name: /prototype controls|demo tools|outils démo/i }).first().click();
    await pause(200);
  }
  await personaSelect().selectOption(personaId);
  await pause(450);
};

const setLang = async (lang) => {
  const btn = page.getByRole('button', { name: lang, exact: true }).first();
  if (await btn.isVisible()) {
    await btn.click();
    await pause(250);
  }
};

const openIndividuals = async () => {
  await page.getByRole('button', { name: /^Directory|^Annuaire/ }).first().click();
  await pause(250);
  await page.getByRole('tab', { name: /^Individuals|^Personnes/ }).first().click();
  await pause(300);
};

try {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await pause(400);

  // 1. Admin lands on Directory -> Individuals
  await switchPersona('operator');
  await setLang('EN');
  await openIndividuals();

  check('P3-UI-01: Individuals container renders', await page.getByTestId('operator-p3-individuals').isVisible());
  check('P3-UI-02: Population indicators render', await page.getByTestId('individuals-population-indicators').isVisible());
  check('P3-UI-03: Initial search-first empty state shown (no account table)', await page.getByTestId('individuals-initial-state').isVisible());
  check('P3-UI-04: Search results table NOT auto-rendered on landing', (await page.getByTestId('individuals-search-results').count()) === 0);

  const popText = await page.getByTestId('individuals-population-indicators').innerText();
  check('P3-UI-05: Registered individuals metric visible', /Registered individuals/i.test(popText));
  check('P3-UI-06: Work Passport metric visible', /With a Work Passport/i.test(popText));
  check('P3-UI-07: Active 30d metric honestly unavailable', /Unavailable/i.test(popText));
  await shot('01-en-admin-individuals-landing-desktop');

  // 2. Anti-enumeration checks
  await page.getByTestId('individuals-search-input').fill('*');
  await page.getByTestId('individuals-search-submit').click();
  await pause(200);
  check('P3-UI-08: Wildcard query blocked', /blocked|enumeration/i.test(await page.getByTestId('operator-p3-individuals').innerText()));

  // 3. Targeted search by exact email (no contact leakage)
  await page.getByTestId('individuals-search-input').fill('aline.ndayizeye@example.com');
  await page.getByTestId('individuals-search-submit').click();
  await pause(250);
  const resultsEl = page.getByTestId('individuals-search-results');
  check('P3-UI-09: Exact email lookup returns Aline row', await resultsEl.locator('[data-individual-ref="aline"]').isVisible());
  const resultsText = await resultsEl.innerText();
  check('P3-UI-10: Email address NOT leaked in search results', !resultsText.includes('aline.ndayizeye@example.com'));
  check('P3-UI-11: Phone number NOT leaked in search results', !resultsText.includes('+257 79 000 112'));
  check('P3-UI-12: Exact email match badge shown', /Exact email match/i.test(resultsText));

  // 4. Open Compact Account Summary
  await resultsEl.locator('[data-individual-ref="aline"]').getByRole('button', { name: /Open summary/i }).click();
  await pause(300);
  const summaryEl = page.getByTestId('individual-account-summary');
  check('P3-UI-13: Compact Account Summary panel opens', await summaryEl.isVisible());
  const summaryText = await summaryEl.innerText();
  check('P3-UI-14: Summary shows account ref and country', summaryText.includes('aline') && summaryText.includes('Burundi'));
  check('P3-UI-15: Summary shows Work Passport status & visibility only', /Created · Active/i.test(summaryText) && /Public/i.test(summaryText));
  check('P3-UI-16: Summary does NOT leak Work Passport content/skills', !/Stakeholder Communications/i.test(summaryText));
  check('P3-UI-17: Summary shows linked support case SUP-002', summaryText.includes('SUP-002'));
  await shot('02-en-admin-individuals-summary-desktop');

  // 5. Account administration: Suspend & Restore
  await page.getByTestId('individual-admin-action-open').click();
  await pause(150);
  await page.getByTestId('individual-admin-reason').fill('P3 browser verification suspension');
  await summaryEl.locator('input[type="checkbox"]').check();
  await page.getByTestId('individual-admin-confirm').click();
  await pause(300);
  const afterSuspendText = await summaryEl.innerText();
  check('P3-UI-18: Suspend updates status and audit trail', /Suspended/i.test(afterSuspendText) && afterSuspendText.includes('account:suspended'));

  await page.getByTestId('individual-admin-action-open').click();
  await pause(150);
  await page.getByTestId('individual-admin-reason').fill('P3 browser verification restore');
  await summaryEl.locator('input[type="checkbox"]').check();
  await page.getByTestId('individual-admin-confirm').click();
  await pause(300);
  const afterRestoreText = await summaryEl.innerText();
  check('P3-UI-19: Restore returns status to active and appends audit', /account:restored/.test(afterRestoreText));

  // 6. French translation check
  await setLang('FR');
  const frText = await page.getByTestId('operator-p3-individuals').innerText();
  check('P3-UI-20: French labels render', /Indicateurs agrégés|Résumé compact/i.test(frText));
  await shot('03-fr-admin-individuals-summary-desktop');
  await setLang('EN');

  // 7. Support role read-only account administration
  await switchPersona('operator-support');
  await openIndividuals();
  await page.getByTestId('individuals-search-input').fill('aline');
  await page.getByTestId('individuals-search-submit').click();
  await pause(250);
  await page.locator('[data-individual-ref="aline"]').getByRole('button', { name: /Open summary/i }).click();
  await pause(250);
  check('P3-UI-21: Support sees read-only account admin notice', /Read-only access/i.test(await page.getByTestId('individual-account-summary').innerText()));
  check('P3-UI-22: Support cannot open suspend confirmation', (await page.getByTestId('individual-admin-action-open').count()) === 0);

  // 8. Commercial role sees aggregates only; search restricted
  await switchPersona('operator-commercial');
  await openIndividuals();
  check('P3-UI-23: Commercial sees population indicators', await page.getByTestId('individuals-population-indicators').isVisible());
  check('P3-UI-24: Commercial search fails closed (restricted)', await page.getByTestId('individuals-search-restricted').isVisible());
  check('P3-UI-25: Commercial has no search input', (await page.getByTestId('individuals-search-input').count()) === 0);
  await shot('04-en-commercial-individuals-restricted-desktop');

  // 9. Mobile 390px layout & overflow check
  await page.setViewportSize({ width: 390, height: 844 });
  await switchPersona('operator');
  const hideToolsBtn = page.getByRole('button', { name: /hide tools|masquer les outils/i }).first();
  if (await hideToolsBtn.isVisible()) {
    await hideToolsBtn.click();
    await pause(200);
  }
  await openIndividuals();
  await page.getByTestId('individuals-search-input').fill('aline');
  await page.getByTestId('individuals-search-submit').click();
  await pause(300);
  const mobileOverflow1 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('P3-UI-26: Mobile 390px landing/results zero overflow', mobileOverflow1 <= 0, `overflow=${mobileOverflow1}px`);
  await page.locator('[data-individual-card-ref="aline"]').getByRole('button', { name: /Open summary/i }).click();
  await pause(300);
  const mobileOverflow2 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('P3-UI-27: Mobile 390px Account Summary zero overflow', mobileOverflow2 <= 0, `overflow=${mobileOverflow2}px`);
  await shot('05-en-individuals-summary-mobile-390');

  check('P3-UI-28: Zero console or page errors', errors.length === 0, errors.join('; '));
} finally {
  await browser.close();
}

console.log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  console.error('FAILURES:\n' + failures.join('\n'));
  process.exit(1);
}
