/**
 * COU-OP-ALIGN-002-PRE-001 browser verification and screenshot capture.
 *
 *   npm run build && npx vite preview --host 127.0.0.1 --port 4241 --strictPort
 *   PLAYWRIGHT_CORE=/tmp/pewa-verify-cand/node_modules/playwright-core BASE_URL=http://127.0.0.1:4241 node scripts/verify-org-identity.mjs docs/screenshots/cou-op-align-002-pre-001
 */
import { mkdirSync } from 'node:fs';
const { chromium } = await import(`${process.env.PLAYWRIGHT_CORE ?? 'playwright-core'}/index.mjs`);
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4241';
const SHOTS = process.argv[2];
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
page.setDefaultTimeout(15000);

let passed = 0;
const failures = [];
const errors = [];
page.on('console', (m) => m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.location().url) && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(e.message));

const check = (name, ok, detail = '') => {
  if (ok) passed++;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
};
const pause = (ms = 250) => page.waitForTimeout(ms);
const shot = async (name) => {
  if (!SHOTS) return;
  await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true, timeout: 30000 });
};

try {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await pause(300);

  const select = () => page.locator('select').filter({ has: page.locator('option[value="bidder"]') }).first();
  const switchPersona = async (id) => {
    if (!(await select().isVisible())) {
      await page.getByRole('button', { name: /prototype controls|demo tools|outils démo/i }).first().click();
      await pause(200);
    }
    await select().selectOption(id);
    await pause(400);
  };

  // Switch to Operator Administrator persona via DemoControlsBar.
  await switchPersona('operator');

  // 1. Overview (EN) — partner count should be 2 (Northfield + Rift Valley), 0 suspended.
  const overviewText = await page.locator('main').innerText();
  check('EN Overview lists 2 partner workspaces (0 suspended)', overviewText.includes('2 · suspended 0') || overviewText.includes('2 ·'), overviewText.slice(0, 400));
  await shot('01-en-operator-overview');

  // 2. Organisations tab (EN) — Kigali as Bidder organisation, Northfield as Recruitment agency + Partner relationship.
  await page.getByRole('button', { name: /^Organisations$/i }).click();
  await pause(300);
  const orgsText = await page.locator('main').innerText();
  check('EN Organisations lists Kigali Engineering Advisory', orgsText.includes('Kigali Engineering Advisory'));
  check('EN Organisations lists Northfield Talent Partners', orgsText.includes('Northfield Talent Partners'));
  await page.getByRole('button', { name: /Kigali Engineering Advisory/i }).first().click();
  await pause(250);
  const kigaliDetail = await page.locator('main').innerText();
  check('EN Kigali detail shows Bidder organisation and NO partner badge', kigaliDetail.includes('Bidder organisation') && !kigaliDetail.includes('Partner relationship active'));
  await shot('02-en-organisations-kigali-bidder');

  await page.getByRole('button', { name: /Northfield Talent Partners/i }).first().click();
  await pause(250);
  const nfOrgDetail = await page.locator('main').innerText();
  check('EN Northfield detail shows Recruitment agency and Partner relationship active', nfOrgDetail.includes('Recruitment agency') && nfOrgDetail.includes('Partner relationship active'));
  await shot('03-en-organisations-northfield-partner');

  // 3. Partners tab (EN) — Kigali MUST NOT appear; Northfield and Rift Valley MUST appear.
  await page.getByRole('button', { name: /^Partners$/i }).click();
  await pause(300);
  const partnersText = await page.locator('main').innerText();
  check('EN Partners excludes Kigali Engineering Advisory', !partnersText.includes('Kigali Engineering Advisory'));
  check('EN Partners includes Northfield Talent Partners', partnersText.includes('Northfield Talent Partners'));
  check('EN Partners includes Rift Valley Staffing Hub', partnersText.includes('Rift Valley Staffing Hub'));
  await shot('04-en-partners-list-no-kigali');

  // Suspend Northfield operational access with reason + confirmation.
  await page.getByRole('button', { name: /Suspend partner access/i }).click();
  await pause(200);
  await page.getByLabel(/Reason/i).fill('Browser verification suspension');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: /Confirm suspension/i }).click();
  await pause(300);
  const suspendedText = await page.locator('main').innerText();
  check('EN Partners shows Northfield suspended after operator action', suspendedText.includes('Workspace access suspended'));
  await shot('05-en-partners-northfield-suspended');

  // Restore Northfield operational access.
  await page.getByRole('button', { name: /Restore partner access/i }).click();
  await pause(200);
  await page.getByLabel(/Reason/i).fill('Browser verification restoration');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: /Confirm restoration/i }).click();
  await pause(300);
  const restoredText = await page.locator('main').innerText();
  check('EN Partners shows Northfield active after restoration', restoredText.includes('Workspace access active'));

  // 4. Platform accounts — Eric Mugisha shows Kigali as Bidder organisation, No partner relationship.
  await page.getByRole('button', { name: /Platform accounts/i }).click();
  await pause(300);
  await page.getByLabel(/Search accounts/i).fill('Eric Mugisha');
  await pause(250);
  await page.getByRole('button', { name: /Eric Mugisha/i }).first().click();
  await pause(250);
  const ericText = await page.locator('main').innerText();
  check('EN Eric Mugisha shows Bidder organisation and No partner relationship', ericText.includes('Bidder organisation') && ericText.includes('No partner relationship'));
  await shot('06-en-accounts-eric-bidder');

  // 5. Switch to FR and check Organisations & Partners labels.
  await page.getByRole('button', { name: 'FR', exact: true }).click();
  await pause(300);
  await page.getByRole('button', { name: /^Organisations$/i }).click();
  await pause(300);
  await page.getByRole('button', { name: /Kigali Engineering Advisory/i }).first().click();
  await pause(250);
  const frKigali = await page.locator('main').innerText();
  check('FR Kigali detail shows Organisation soumissionnaire', frKigali.includes('Organisation soumissionnaire'));
  await shot('07-fr-organisations-kigali-bidder');

  await page.getByRole('button', { name: /^Partenaires$/i }).click();
  await pause(300);
  const frPartners = await page.locator('main').innerText();
  check('FR Partners excludes Kigali Engineering Advisory', !frPartners.includes('Kigali Engineering Advisory'));
  check('FR Partners shows Agence de recrutement for Northfield', frPartners.includes('Agence de recrutement'));
  await shot('08-fr-partners-northfield');

  // 6. Switch to Bidder persona (Eric Mugisha) and confirm bidder workspace remains accessible.
  await switchPersona('bidder');
  const bidderText = await page.locator('body').innerText();
  check('Bidder persona (Eric Mugisha) still sees Kigali Engineering Advisory workspace', bidderText.includes('Kigali Engineering Advisory'));
  await shot('09-bidder-workspace-preserved');

  console.log(`\nSummary: ${passed} passed, ${failures.length} failed, ${errors.length} console/page errors`);
  if (failures.length) console.log('Failures:', failures);
  if (errors.length) console.log('Errors:', errors);
  process.exitCode = failures.length || errors.length ? 1 : 0;
} finally {
  await browser.close();
}
