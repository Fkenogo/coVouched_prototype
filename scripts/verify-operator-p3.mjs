// Comprehensive Phase 3 browser verification & screenshot script for COU-OP-ALIGN-002-P3-REV-001-CORR-001.
// Runs with PLAYWRIGHT_CORE=... BASE_URL=... node scripts/verify-operator-p3.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4245';
const OUT = join(process.cwd(), 'docs/screenshots/cou-op-align-002-p3-corr-001');
const SAVE_SHOTS = process.env.SAVE_SHOTS !== '0';
if (SAVE_SHOTS) mkdirSync(OUT, { recursive: true });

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
  if (!SAVE_SHOTS) return;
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

  // 1. Admin lands on Directory -> Individuals (CORR-02 landing structure)
  await switchPersona('operator');
  await setLang('EN');
  await openIndividuals();

  check('P3-CORR-01: Individuals container renders', await page.getByTestId('operator-p3-individuals').isVisible());
  check('P3-CORR-02: Population overview renders', await page.getByTestId('individuals-population-indicators').isVisible());
  check('P3-CORR-03: Needs Attention section renders', await page.getByTestId('individuals-needs-attention').isVisible());
  check('P3-CORR-04: Initial search-first empty state shown (no account table)', await page.getByTestId('individuals-initial-state').isVisible());
  check('P3-CORR-05: Search results table NOT auto-rendered on landing', (await page.getByTestId('individuals-search-results').count()) === 0);

  const popText = await page.getByTestId('individuals-population-indicators').innerText();
  check('P3-CORR-06: All 4 population cards show live synthetic figures (zero Unavailable)', !/Unavailable/i.test(popText));
  check('P3-CORR-07: Heading uses simplified "Find an individual"', /Find an individual/i.test(await page.getByTestId('operator-p3-individuals').innerText()));
  await shot('01-en-individuals-landing-desktop');

  // 2. Interactive population cards (CORR-03)
  await page.getByTestId('population-card-registered_individuals').click();
  await pause(200);
  const breakdownEl = page.getByTestId('population-breakdown-panel');
  check('P3-CORR-08: Clicking Registered card opens aggregate breakdown', await breakdownEl.isVisible());
  const regBreakdownText = await breakdownEl.innerText();
  check('P3-CORR-09: Breakdown includes Country, Account status, and Passport adoption', /By country/i.test(regBreakdownText) && /By account status/i.test(regBreakdownText) && /Work Passport adoption/i.test(regBreakdownText));
  await shot('03-en-population-card-expanded-desktop');

  await page.getByTestId('population-card-active_individuals_30d').click();
  await pause(150);
  check('P3-CORR-10: Clicking Active card shows activity periods breakdown', /Activity by period/i.test(await breakdownEl.innerText()));
  await page.getByTestId('population-card-new_registrations_30d').click();
  await pause(150);
  check('P3-CORR-11: Clicking New registrations card shows cohort onboarding', /Registrations by period/i.test(await breakdownEl.innerText()) && /onboarding/i.test(await breakdownEl.innerText()));
  await page.getByTestId('population-card-new_registrations_30d').click();
  await pause(150);

  // 3. Needs Attention worklist (CORR-05)
  const naEl = page.getByTestId('individuals-needs-attention');
  check('P3-CORR-12: Unresolved SUP-001, SUP-002, SUP-005, SUP-007, SUP-008 appear',
    (await naEl.getByTestId('needs-attention-item-SUP-001').isVisible()) &&
    (await naEl.getByTestId('needs-attention-item-SUP-002').isVisible()) &&
    (await naEl.getByTestId('needs-attention-item-SUP-005').isVisible()) &&
    (await naEl.getByTestId('needs-attention-item-SUP-007').isVisible()) &&
    (await naEl.getByTestId('needs-attention-item-SUP-008').isVisible())
  );
  check('P3-CORR-13: Resolved SUP-006 excluded by default', (await naEl.getByTestId('needs-attention-item-SUP-006').count()) === 0);
  await shot('04-en-needs-attention-worklist-desktop');

  await page.getByTestId('needs-attention-category').selectOption('verification');
  await pause(150);
  check('P3-CORR-14: Category filter narrows to SUP-002', (await naEl.getByTestId('needs-attention-item-SUP-002').isVisible()) && (await naEl.getByTestId('needs-attention-item-SUP-001').count()) === 0);
  await page.getByTestId('needs-attention-category').selectOption('all');
  await page.getByTestId('needs-attention-status').selectOption('all');
  await pause(150);
  check('P3-CORR-15: Status=all includes resolved SUP-006', await naEl.getByTestId('needs-attention-item-SUP-006').isVisible());
  await page.getByTestId('needs-attention-status').selectOption('unresolved');
  await pause(150);

  // 4. Live as-you-type search + Enter + Clear (CORR-01)
  const input = page.getByTestId('individuals-search-input');
  await input.fill('nday');
  await pause(200);
  check('P3-CORR-16: Live search updates WITHOUT pressing Enter or Search button', await page.getByTestId('individuals-search-results').isVisible());
  check('P3-CORR-17: Partial name "nday" finds Aline', await page.locator('[data-individual-ref="aline"]').isVisible());
  await shot('02-en-working-search-results-desktop');

  await input.fill('');
  await pause(200);
  check('P3-CORR-18: Clearing search input immediately clears stale results', await page.getByTestId('individuals-initial-state').isVisible());

  await input.fill('*');
  await pause(150);
  check('P3-CORR-19: Wildcard query blocked', /Generic symbols alone are not allowed/i.test(await page.getByTestId('operator-p3-individuals').innerText()));

  await input.fill('aline.ndayizeye@example.com');
  await input.press('Enter');
  await pause(200);
  const resultsText = await page.getByTestId('individuals-search-results').innerText();
  check('P3-CORR-20: Exact email lookup finds Aline via Enter key', await page.locator('[data-individual-ref="aline"]').isVisible());
  check('P3-CORR-21: Email & phone NOT leaked in search results', !resultsText.includes('aline.ndayizeye@example.com') && !resultsText.includes('+257 79 000 112'));

  // 5. Open Compact Account Summary + Support context (CORR-06)
  await page.locator('[data-individual-ref="aline"]').getByRole('button', { name: /Open summary/i }).click();
  await pause(250);
  const summaryEl = page.getByTestId('individual-account-summary');
  check('P3-CORR-22: Compact Account Summary opens', await summaryEl.isVisible());
  const summaryText = await summaryEl.innerText();
  check('P3-CORR-23: Summary shows synthetic dates and SUP-002 case', /synthetic/i.test(summaryText) && summaryText.includes('SUP-002'));
  check('P3-CORR-24: Summary does NOT leak Work Passport contents', !/Stakeholder Communications/i.test(summaryText));
  await shot('05-en-selected-individual-support-context-desktop');

  // Exact-case navigation to Support tool
  await summaryEl.getByRole('button', { name: /Open SUP-002 in Support/i }).click();
  await pause(300);
  check('P3-CORR-25: Exact-case link opens SUP-002 in Existing tools → Support', /Verification clarification dispute/i.test(await page.locator('main').innerText()));

  // Return to Individuals for Suspend/Restore test
  await openIndividuals();
  await page.getByTestId('needs-attention-item-SUP-002').getByRole('button', { name: /Open summary/i }).click();
  await pause(200);
  await page.getByTestId('individual-admin-action-open').click();
  await pause(150);
  await page.getByTestId('individual-admin-reason').fill('CORR-001 verification suspension');
  await page.getByTestId('individual-account-summary').locator('input[type="checkbox"]').check();
  await page.getByTestId('individual-admin-confirm').click();
  await pause(250);
  check('P3-CORR-26: Suspend updates status and appends audit', /account:suspended/.test(await page.getByTestId('individual-account-summary').innerText()));

  await page.getByTestId('individual-admin-action-open').click();
  await pause(150);
  await page.getByTestId('individual-admin-reason').fill('CORR-001 verification restore');
  await page.getByTestId('individual-account-summary').locator('input[type="checkbox"]').check();
  await page.getByTestId('individual-admin-confirm').click();
  await pause(250);
  check('P3-CORR-27: Restore returns status and appends audit', /account:restored/.test(await page.getByTestId('individual-account-summary').innerText()));

  // 6. French parity check
  await setLang('FR');
  const frText = await page.getByTestId('operator-p3-individuals').innerText();
  check('P3-CORR-28: French labels render', /Aperçu de la population/i.test(frText) && /À traiter/i.test(frText) && /Trouver une personne/i.test(frText));
  await setLang('EN');

  // 7. Persona switch resets local search input (CORR-07)
  await page.getByTestId('individuals-search-input').fill('grace');
  await pause(150);
  await switchPersona('operator-support');
  await openIndividuals();
  check('P3-CORR-29: Persona switch resets search input state', (await page.getByTestId('individuals-search-input').inputValue()) === '');
  await page.getByTestId('needs-attention-item-SUP-002').getByRole('button', { name: /Open summary/i }).click();
  await pause(200);
  check('P3-CORR-30: Support sees read-only account admin', (await page.getByTestId('individual-admin-action-open').count()) === 0);

  // 8. Commercial role: interactive aggregates OK, Needs Attention + Search restricted
  await switchPersona('operator-commercial');
  await openIndividuals();
  await page.getByTestId('population-card-individuals_with_work_passport').click();
  await pause(150);
  check('P3-CORR-31: Commercial can expand aggregate population card', await page.getByTestId('population-breakdown-panel').isVisible());
  check('P3-CORR-32: Commercial Needs Attention is restricted (zero case items)', (await page.locator('[data-testid^="needs-attention-item-"]').count()) === 0);
  check('P3-CORR-33: Commercial search fails closed', await page.getByTestId('individuals-search-restricted').isVisible());

  // 9. Mobile 390px overflow check
  await page.setViewportSize({ width: 390, height: 844 });
  await switchPersona('operator');
  const hideToolsBtn = page.getByRole('button', { name: /hide tools|masquer les outils/i }).first();
  if (await hideToolsBtn.isVisible()) {
    await hideToolsBtn.click();
    await pause(200);
  }
  await openIndividuals();
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('P3-CORR-34: Mobile 390px landing zero overflow', mobileOverflow <= 0, `overflow=${mobileOverflow}px`);
  await page.getByTestId('individuals-search-input').fill('aline');
  await pause(200);
  await page.locator('[data-individual-card-ref="aline"]').getByRole('button', { name: /Open summary/i }).click();
  await pause(250);
  const mobileOverflow2 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('P3-CORR-35: Mobile 390px Account Summary zero overflow', mobileOverflow2 <= 0, `overflow=${mobileOverflow2}px`);
  await shot('06-en-individuals-mobile-390');

  check('P3-CORR-36: Zero console or page errors', errors.length === 0, errors.join('; '));

  // INT-02: Jump-to-search contextual shortcuts focus search input + bounded worklist
  await page.setViewportSize({ width: 1280, height: 800 });
  await openIndividuals();
  const topJump = page.getByTestId('individuals-jump-to-search-top');
  const casesJump = page.getByTestId('individuals-jump-to-search-cases');
  const listEl = page.getByTestId('needs-attention-list');
  const listOverflowY = await listEl.evaluate((el) => getComputedStyle(el).overflowY);
  await topJump.click();
  await pause(150);
  const focusedAfterTop = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'));
  await casesJump.click();
  await pause(150);
  const focusedAfterCases = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'));
  check(
    'P3-INT-37: Jump-to-search shortcuts focus Find an individual input',
    focusedAfterTop === 'individuals-search-input' && focusedAfterCases === 'individuals-search-input',
    `top=${focusedAfterTop}, cases=${focusedAfterCases}`
  );
  check(
    'P3-INT-38: Needs Attention worklist container has bounded vertical scrolling',
    listOverflowY === 'auto' || listOverflowY === 'scroll',
    `overflowY=${listOverflowY}`
  );

  // INT-02 mobile: shortcut reachable at 390px with zero horizontal overflow
  await page.setViewportSize({ width: 390, height: 844 });
  await pause(250);
  await page.getByTestId('individuals-jump-to-search-top').click();
  await pause(400);
  const mobileFocus = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'));
  const inputBox = await page.getByTestId('individuals-search-input').boundingBox();
  const mobileOverflow3 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(
    'P3-INT-39: Mobile 390px shortcut focuses search in viewport with zero overflow',
    mobileFocus === 'individuals-search-input' && !!inputBox && inputBox.y >= 0 && inputBox.y < 844 && mobileOverflow3 <= 0,
    `focus=${mobileFocus}, y=${inputBox?.y}, overflow=${mobileOverflow3}px`
  );
} finally {
  await browser.close();
}

console.log(`\nSUMMARY: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  console.error('FAILURES:\n' + failures.join('\n'));
  process.exit(1);
}
