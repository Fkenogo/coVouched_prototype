// COU-OP-OPS-001: Browser verification for 6-area navigation and 7-tab Operations workspace.
// Usage: node scripts/verify-operator-ops.mjs <base-url> [screenshot-dir]
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');

const BASE_URL = process.env.BASE_URL || process.argv[2] || 'http://127.0.0.1:4245';
const SHOT_DIR = process.env.SAVE_SHOTS === '0' ? '' : (process.argv[3] || path.join(process.cwd(), 'docs/screenshots/cou-op-ops-001'));
if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });

let passed = 0;
let failed = 0;
function check(label, cond, detail = '') {
  if (cond) {
    passed += 1;
    console.log(`PASS: ${label}`);
  } else {
    failed += 1;
    console.error(`FAIL: ${label}${detail ? ` (${detail})` : ''}`);
  }
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const consoleErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(msg.location().url)) consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(err.message));

  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await pause(300);

  const personaSelect = () => page.locator('select').filter({ has: page.locator('option[value="bidder"]') }).first();
  async function switchPersona(id) {
    if (!(await personaSelect().isVisible())) {
      await page.getByRole('button', { name: /prototype controls|demo tools|outils démo/i }).first().click();
      await pause(200);
    }
    await personaSelect().selectOption(id);
    await pause(400);
  }
  async function setLang(code) {
    const btn = page.getByRole('button', { name: code, exact: true }).first();
    if (await btn.isVisible()) {
      await btn.click();
      await pause(250);
    }
  }
  async function shot(name) {
    if (!SHOT_DIR) return;
    await page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`), fullPage: true });
  }

  // 1. Admin — 6 primary nav areas (no standalone Services)
  await switchPersona('operator');
  await setLang('EN');
  const navText = await page.locator('aside[aria-label="Alternative B operator navigation"]').innerText();
  const expectedOrder = ['Overview', 'Directory', 'Trust & Safety', 'Operations', 'Commercial', 'Administration'];
  const indices = expectedOrder.map((label) => navText.indexOf(label));
  check('OPS-01: 6 primary nav areas present in approved order', indices.every((i, idx) => i >= 0 && (idx === 0 || i > indices[idx - 1])), JSON.stringify(indices));
  check('OPS-02: Standalone Services removed from primary nav', !/^Services$/m.test(navText));
  check('OPS-03: Existing tools preserved', navText.includes('Existing tools'));

  // 2. Open Operations -> lands on Summary with 7 tabs
  await page.locator('aside').getByRole('button', { name: /^Operations$/i }).click();
  await pause(250);
  check('OPS-04: Operations workspace renders', await page.locator('[data-testid="operator-ops"]').isVisible());
  check('OPS-05: Summary is the default landing tab', await page.locator('[data-testid="ops-summary-tab"]').isVisible());
  const tabs = await page.locator('[role="tablist"][aria-label="Operations workspace tabs"] [role="tab"]').allInnerTexts();
  check('OPS-06: All 7 Operations tabs visible for Admin', tabs.length === 7, tabs.join(', '));
  check('OPS-07: Summary renders 6 clickable cards', (await page.locator('[data-testid="ops-cards"] button').count()) === 6);
  check('OPS-08: Summary renders Needs Attention', await page.locator('[data-testid="ops-needs-attention"]').isVisible());
  await shot('01-ops-summary-desktop');

  // 3. Visit each operational tab & ensure Summary is NOT repeated
  for (const tabId of ['health', 'delivery', 'support', 'onboarding', 'incidents', 'notices']) {
    await page.locator(`[data-testid="ops-tab-${tabId}"]`).click();
    await pause(200);
    check(`OPS-TAB-${tabId}: tab renders`, await page.locator(`[data-testid="ops-${tabId}-tab"]`).isVisible());
    check(`OPS-TAB-${tabId}: does not repeat Summary cards`, (await page.locator('[data-testid="ops-cards"]').count()) === 0);
    await shot(`02-ops-${tabId}-desktop`);
  }

  // 4. Summary card navigation & contextual record detail
  await page.locator('[data-testid="ops-back-to-summary"]').click();
  await pause(150);
  // CORR-02: Customer support Summary card opens canonical panel filtered to unresolved (excludes SUP-006)
  const supCardText = await page.locator('[data-testid="ops-card-support"]').innerText();
  const supCardCount = Number(supCardText.match(/\d+/)?.[0] ?? '0');
  await page.locator('[data-testid="ops-card-support"]').click();
  await pause(200);
  const supFilter = page.getByLabel(/Case status filter/i);
  check('CORR-02: Support card opens panel with unresolved filter', (await supFilter.inputValue()) === 'unresolved');
  const supTabTextUnresolved = await page.locator('[data-testid="ops-support-tab"]').innerText();
  check('CORR-02: Unresolved drill-down excludes resolved SUP-006', !supTabTextUnresolved.includes('SUP-006') && supTabTextUnresolved.includes(`${supCardCount} cases`), `count=${supCardCount}`);
  await supFilter.selectOption('all');
  await pause(150);
  const supTabTextAll = await page.locator('[data-testid="ops-support-tab"]').innerText();
  check('CORR-02: Switching filter to all includes resolved SUP-006', supTabTextAll.includes('SUP-006'));

  // Direct tab click opens with all statuses
  await page.locator('[data-testid="ops-back-to-summary"]').click();
  await pause(100);
  await page.locator('[data-testid="ops-tab-support"]').click();
  await pause(150);
  check('CORR-02: Direct Customer support tab defaults to all statuses', (await page.getByLabel(/Case status filter/i).inputValue()) === 'all');

  await page.locator('[data-testid="ops-back-to-summary"]').click();
  await pause(150);
  await page.locator('[data-testid="ops-card-incidents"]').click();
  await pause(200);
  check('OPS-NAV-INC: Incidents card opens Incidents tab', await page.locator('[data-testid="ops-incidents-tab"]').isVisible());
  await page.locator('[data-testid="ops-incident-row-INC-001"]').click();
  await pause(150);
  check('OPS-INC-DETAIL: INC-001 detail opens', await page.locator('[data-testid="ops-incident-detail"]').isVisible());

  // CORR-03: Resolving INC-001 on the same date (2026-12-19) preserves transition in history
  const incDetail = page.locator('[data-testid="ops-incident-detail"]');
  await incDetail.locator('select').selectOption('resolved');
  await incDetail.locator('input[type="text"], input:not([type])').first().fill('CORR-03 same-day resolve');
  await incDetail.getByRole('button', { name: /Update incident/i }).click();
  await pause(200);
  check('CORR-03: Same-day resolution transition appears in INC-001 history', (await incDetail.innerText()).includes('CORR-03 same-day resolve'));

  // 5. Notice preview & simulated publish disclaimer
  await page.locator('[data-testid="ops-tab-notices"]').click();
  await pause(150);
  await page.locator('[data-testid="ops-notice-row-NTC-001"]').click();
  await pause(150);
  check('OPS-NTC-DETAIL: NTC-001 detail opens', await page.locator('[data-testid="ops-notice-detail"]').isVisible());
  await page.getByRole('button', { name: /^Preview$/i }).click();
  await pause(100);
  check('OPS-NTC-PREVIEW: Simulated preview disclaimer visible', await page.locator('[data-testid="ops-notice-preview"]').isVisible());

  // 6. Delivery exception detail & link to org
  await page.locator('[data-testid="ops-tab-delivery"]').click();
  await pause(150);
  await page.locator('[data-testid="ops-delivery-row-DLV-012"]').click();
  await pause(150);
  check('OPS-DLV-DETAIL: DLV-012 detail opens', await page.locator('[data-testid="ops-delivery-detail"]').isVisible());

  // 7. Support operator restricted tabs
  await switchPersona('operator-support');
  await page.locator('aside').getByRole('button', { name: /^Operations$/i }).click();
  await pause(200);
  const supportTabs = await page.locator('[role="tablist"][aria-label="Operations workspace tabs"] [role="tab"]').allInnerTexts();
  check('OPS-PERM-SUP: Support sees 4 tabs (Summary + Delivery + Support + Onboarding)', supportTabs.length === 4, supportTabs.join(', '));
  check('OPS-PERM-SUP-NO-INC: Support does not see Incidents tab', (await page.locator('[data-testid="ops-tab-incidents"]').count()) === 0);

  // 8. Commercial operator restricted tabs
  await switchPersona('operator-commercial');
  await page.locator('aside').getByRole('button', { name: /^Operations$/i }).click();
  await pause(200);
  const commTabs = await page.locator('[role="tablist"][aria-label="Operations workspace tabs"] [role="tab"]').allInnerTexts();
  check('OPS-PERM-COM: Commercial sees 2 tabs (Summary + Onboarding)', commTabs.length === 2, commTabs.join(', '));
  check('OPS-PERM-COM-NO-SUP: Commercial does not see Customer support tab', (await page.locator('[data-testid="ops-tab-support"]').count()) === 0);

  // 9. French parity
  await switchPersona('operator');
  await setLang('FR');
  await page.locator('aside').getByRole('button', { name: /^Opérations$/i }).click();
  await pause(200);
  const frTabText = await page.locator('[role="tablist"]').first().innerText();
  check('OPS-FR: French Operations tabs render', frTabText.includes('Résumé') && frTabText.includes('État des services') && frTabText.includes('Avis de service'), frTabText);
  await shot('03-ops-summary-fr');

  // 10. Mobile 390px layout
  await page.setViewportSize({ width: 390, height: 844 });
  await setLang('EN');
  await pause(250);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  check('OPS-MOBILE: No horizontal overflow at 390px', !overflow);
  await shot('04-ops-summary-mobile-390');

  check('OPS-NO-ERRORS: Zero console/page errors', consoleErrors.length === 0, consoleErrors.join(' | '));
} finally {
  await browser.close();
}

console.log(`TOTAL: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
