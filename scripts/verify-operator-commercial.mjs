// COU-OP-COM-001-P1: Dedicated Playwright browser verification suite for the 8-tab Commercial workspace.
// Usage: node scripts/verify-operator-commercial.mjs <base-url> [screenshot-dir]
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');

const BASE_URL = process.env.BASE_URL || process.argv[2] || 'http://127.0.0.1:4246';
const SHOT_DIR = process.env.SAVE_SHOTS === '0' ? '' : (process.argv[3] || path.join(process.cwd(), 'docs/screenshots/cou-op-com-001-p1'));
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
  await pause(350);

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

  // 1. Admin persona enters Commercial workspace
  await switchPersona('operator');
  await setLang('EN');
  const navCommercial = () => page.locator('aside').getByRole('button', { name: /^Commercial$/i });
  check('Commercial primary nav link visible', await navCommercial().isVisible());
  await navCommercial().click();
  await pause(300);

  check('Commercial workspace renders', await page.locator('[data-testid="operator-commercial-workspace"]').isVisible());
  check('Summary is default landing tab', await page.locator('[data-testid="com-panel-summary"]').isVisible());
  await shot('01-summary-en');

  // Currency selector separates BIF and USD
  const outBif = await page.locator('[data-testid="com-outstanding-amount"]').textContent();
  check('BIF outstanding displayed without USD mixing', outBif?.includes('BIF') && !outBif?.includes('USD'), outBif || '');
  await page.locator('[data-testid="com-summary-currency"]').selectOption('USD');
  await pause(150);
  const outUsd = await page.locator('[data-testid="com-outstanding-amount"]').textContent();
  check('USD outstanding separated properly', outUsd?.includes('USD') && outUsd?.includes('450.00'), outUsd || '');
  await page.locator('[data-testid="com-summary-currency"]').selectOption('BIF');
  await pause(150);

  // 2. All 8 tabs render and capture screenshots
  const tabs = [
    ['catalogue', '02-catalogue'],
    ['requests', '03-requests'],
    ['entitlements', '04-entitlements'],
    ['consumption', '05-consumption'],
    ['billing', '06-billing'],
    ['payments', '07-payments'],
    ['destinations', '08-destinations'],
  ];
  for (const [id, file] of tabs) {
    await page.locator(`[data-testid="com-tab-${id}"]`).click();
    await pause(250);
    check(`Tab ${id} panel renders`, await page.locator(`[data-testid="com-panel-${id}"]`).isVisible());
    await shot(file);
  }

  // 3. Connected journey: Billing multi-line & historical v1 snapshot
  await page.locator('[data-testid="com-tab-billing"]').click();
  await pause(200);
  await page.locator('[data-testid="com-bill-row-BILL-001"]').click();
  await pause(200);
  const billText = await page.locator('[data-testid="com-billing-detail"]').textContent();
  check('Billing BILL-001 retains historical v1 destination snapshot', Boolean(billText?.includes('0000-DEMO-0001-V1')));

  // 4. Connected journey: Payment separation of duties + CORR-01 / CORR-02 / CORR-03 checks
  await switchPersona('operator-commercial');
  await navCommercial().click();
  await pause(250);
  await page.locator('[data-testid="com-tab-payments"]').click();
  await pause(200);
  await page.locator('[data-testid="com-payment-row-PAY-002"]').click();
  await pause(200);
  check('Commercial officer blocked from self-confirming PAY-002', await page.locator('[data-testid="com-approval-restricted"]').isVisible());

  // CORR-01 & CORR-02: full customer list + malformed amount rejected
  await page.locator('[data-testid="com-record-payment-btn"]').click();
  await pause(150);
  const custSelect = page.locator('[data-testid="com-payment-customer-select"]');
  const custOptionsCount = await custSelect.locator('option').count();
  check('CORR-02: customer select shows all organisations (not truncated to 6)', custOptionsCount >= 10, String(custOptionsCount));
  check('CORR-02: selected org-glpa value matches displayed option', (await custSelect.inputValue()) === 'org-glpa');
  const amtInput = page.locator('[data-testid="com-payment-record-form"] input').first();
  await amtInput.fill('50000.5');
  await page.locator('[data-testid="com-payment-record-form"]').getByRole('button', { name: /save simulated record/i }).click();
  await pause(100);
  check('CORR-01: decimal amount 50000.5 rejected in form', await page.locator('[data-testid="com-payment-form-error"]').isVisible());
  await amtInput.fill('50000abc');
  await page.locator('[data-testid="com-payment-record-form"]').getByRole('button', { name: /save simulated record/i }).click();
  await pause(100);
  check('CORR-01: trailing text amount 50000abc rejected in form', await page.locator('[data-testid="com-payment-form-error"]').isVisible());

  // INT-01: excess payment against BILL-001 (300,000 BIF outstanding) fails closed in UI
  await page.locator('[data-testid="com-payment-bill-select"]').selectOption('BILL-001');
  await amtInput.fill('300001');
  await page.locator('[data-testid="com-payment-record-form"]').locator('input').nth(1).fill('EXCESS-UI');
  await page.locator('[data-testid="com-payment-record-form"]').locator('input').nth(2).fill('Excess test');
  await page.locator('[data-testid="com-payment-record-form"]').getByRole('button', { name: /save simulated record/i }).click();
  await pause(100);
  const excessErr = await page.locator('[data-testid="com-payment-form-error"]').textContent();
  check('INT-01: excess payment (> remaining balance) rejected in form', Boolean(excessErr?.includes('exceeds remaining balance')), excessErr || '');

  // CORR-03: Destination confirmation reason resets when switching target
  await page.locator('[data-testid="com-tab-destinations"]').click();
  await pause(200);
  await page.locator('[data-testid="com-dest-DEST-BI-BIF-BANK"]').getByRole('button', { name: /disable/i }).click();
  await pause(150);
  await page.locator('[data-testid="com-dest-confirm"] input').fill('Bank reason only');
  await page.locator('[data-testid="com-dest-DEST-BI-BIF-MOMO"]').getByRole('button', { name: /disable/i }).click();
  await pause(150);
  const momoReason = await page.locator('[data-testid="com-dest-confirm"] input').inputValue();
  check('CORR-03: destination toggle reason cleared when switching targets', momoReason === '', momoReason);

  // CORR-05: COM-002 maps to Assisted verification (unpriced)
  await page.locator('[data-testid="com-tab-requests"]').click();
  await pause(200);
  const com002Text = await page.locator('[data-testid="com-request-row-COM-002"]').textContent();
  check('CORR-05: COM-002 displays Assisted verification service', Boolean(com002Text?.includes('Assisted verification')), com002Text || '');

  // 5. Connected journey: Partner 360 -> Commercial link
  await page.locator('[data-testid="com-tab-requests"]').click();
  await pause(200);
  await page.locator('[data-testid="com-request-row-COM-001"]').click();
  await pause(200);
  check('Request detail shows Partner 360 link', await page.locator('[data-testid="com-request-open-customer"]').isVisible());
  await page.locator('[data-testid="com-request-open-customer"]').click();
  await pause(300);
  check('Partner 360 opens on Commercial tab with workspace link', await page.locator('[data-testid="partner360-open-commercial-workspace"]').isVisible());

  // 6. French parity check
  await navCommercial().click();
  await pause(250);
  await setLang('FR');
  await pause(250);
  const bodyFr = await page.locator('[data-testid="operator-commercial-workspace"]').textContent();
  check('French localization renders Commercial summary', Boolean(bodyFr?.includes('Résumé commercial') && bodyFr?.includes('Destinations de paiement')));
  await shot('09-summary-fr');

  // 7. Permission restriction: operator-support cannot access Commercial
  await switchPersona('operator-support');
  await setLang('EN');
  const supportComBtn = navCommercial();
  if (await supportComBtn.isVisible()) {
    await supportComBtn.click();
    await pause(250);
    const bodySup = await page.locator('body').textContent();
    check('Support persona denied Commercial workspace', !(await page.locator('[data-testid="operator-commercial-workspace"]').isVisible()), (bodySup || '').slice(0, 120));
  } else {
    check('Support persona has Commercial nav hidden or denied', true);
  }

  // 8. Mobile 390px overflow check
  await switchPersona('operator');
  await page.setViewportSize({ width: 390, height: 844 });
  await pause(250);
  const mobileMenuBtn = page.getByRole('button', { name: /console menu|menu console/i });
  if (await mobileMenuBtn.isVisible()) {
    await mobileMenuBtn.click();
    await pause(200);
    await page.locator('#operator-p1-mobile-nav').getByRole('button', { name: /^Commercial$/i }).click();
  } else {
    await navCommercial().click();
  }
  await pause(300);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check('Mobile 390px has no horizontal overflow on Commercial Summary', !overflow);
  await shot('10-summary-mobile-390');

  check('No unexpected console or page errors', consoleErrors.length === 0, consoleErrors.join(' | '));
} finally {
  await browser.close();
}

console.log(`\nCommercial browser verification: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
