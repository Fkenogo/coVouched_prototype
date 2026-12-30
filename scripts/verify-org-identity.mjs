/**
 * COU-OP-ALIGN-002-PRE-001-CORR-001 browser verification and screenshot capture.
 *
 *   npm run build && npx vite preview --host 127.0.0.1 --port 4241 --strictPort
 *   PLAYWRIGHT_CORE=/tmp/pewa-verify-cand/node_modules/playwright-core BASE_URL=http://127.0.0.1:4241 \
 *     node scripts/verify-org-identity.mjs docs/screenshots/cou-op-align-002-pre-001-corr-001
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

const select = () => page.locator('select').filter({ has: page.locator('option[value="bidder"]') }).first();
const switchPersona = async (id) => {
  if (!(await select().isVisible())) {
    await page.getByRole('button', { name: /prototype controls|demo tools|outils démo/i }).first().click();
    await pause(200);
  }
  await select().selectOption(id);
  await pause(450);
};
const setLang = async (code) => {
  const btn = page.getByRole('button', { name: code, exact: true }).first();
  if (await btn.isVisible()) {
    await btn.click();
    await pause(250);
  }
};

try {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await pause(300);

  // 1. Operator Administrator view — enter transitional Existing tools (legacy 13-tab console)
  await switchPersona('operator');
  await page.getByRole('button', { name: /^Existing tools/i }).first().click();
  await pause(250);
  const overviewText = await page.locator('[data-testid="operator-existing-tools"]').innerText();
  check('EN Overview lists 2 partner workspaces (0 suspended)', overviewText.includes('2 · suspended 0'));
  await shot('01-en-operator-overview');

  await page.getByRole('button', { name: /^Organisations$/i }).click();
  await pause(300);
  await page.getByRole('button', { name: /Kigali Engineering Advisory/i }).first().click();
  await pause(250);
  const kigaliDetail = await page.locator('main').innerText();
  check('EN Organisations: Kigali detail shows Bidder organisation and NO partner badge',
    kigaliDetail.includes('Kigali Engineering Advisory') &&
    kigaliDetail.includes('Bidder organisation') &&
    !kigaliDetail.includes('Partner relationship active')
  );
  await shot('02-en-organisations-kigali-bidder');

  await page.getByRole('button', { name: /Northfield Talent Partners/i }).first().click();
  await pause(250);
  const nfOrgDetail = await page.locator('main').innerText();
  check('EN Organisations: Northfield detail shows Recruitment agency and Partner relationship active',
    nfOrgDetail.includes('Northfield Talent Partners') &&
    nfOrgDetail.includes('Recruitment agency') &&
    nfOrgDetail.includes('Partner relationship active')
  );
  check('EN Organisations: Northfield representative authority is read-only here',
    nfOrgDetail.includes('Partner relationship operational access is managed from the Partners view')
  );
  await shot('03-en-organisations-northfield-readonly');

  // 2. Correction A: Onboarding -> Organisations tab consistency for partner orgs
  await page.getByRole('button', { name: /^Onboarding$/i }).click();
  await pause(300);
  await page.getByRole('tab', { name: /Organisations/i }).click();
  await pause(250);
  const riftCard = page.locator('article, div').filter({ hasText: 'Rift Valley Staffing Hub' }).filter({ hasText: 'Open partner view' }).last();
  const riftText = await riftCard.innerText();
  check('EN Onboarding: Rift Valley partner card does NOT offer Open representative authority',
    !riftText.includes('Open representative authority') &&
    !riftText.includes('Open claim review') &&
    riftText.includes('Open partner view') &&
    riftText.includes('Recruitment agency')
  );
  await shot('04-en-onboarding-organisations-partner-gated');

  // 3. Partners tab: verify Kigali absent, Northfield & Rift Valley active
  await page.getByRole('button', { name: /^Partners$/i }).click();
  await pause(300);
  const partnersText = await page.locator('main').innerText();
  check('EN Partners excludes Kigali Engineering Advisory', !partnersText.includes('Kigali Engineering Advisory'));
  check('EN Partners includes Northfield Talent Partners and Rift Valley Staffing Hub',
    partnersText.includes('Northfield Talent Partners') && partnersText.includes('Rift Valley Staffing Hub')
  );
  await page.getByRole('button', { name: /Northfield Talent Partners/i }).first().click();
  await pause(250);
  const nfBeforeSuspend = await page.locator('main').innerText();
  check('EN Partners: Northfield is active before suspension', nfBeforeSuspend.includes('Workspace access active'));

  // 4. Suspend Northfield partner access with explicit reason & confirmation
  const suspendReason = 'CORR-001 browser suspension check';
  await page.getByRole('button', { name: /Suspend partner access/i }).click();
  await pause(200);
  await page.getByLabel(/Reason/i).fill(suspendReason);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: /Confirm suspension/i }).click();
  await pause(350);
  const nfSuspended = await page.locator('main').innerText();
  check('EN Partners: Northfield shows Workspace access suspended and recorded reason',
    nfSuspended.includes('Workspace access suspended') && nfSuspended.includes(suspendReason)
  );
  await shot('05-en-partners-northfield-suspended');

  // 5. While suspended: check Overview count & Northfield org status remains distinct
  await page.getByTestId('operator-existing-tools').getByRole('button', { name: /^Overview$/i }).click();
  await pause(250);
  const overviewSuspended = await page.locator('main').innerText();
  check('EN Overview reports 1 suspended partner while suspended', overviewSuspended.includes('2 · suspended 1'));

  await page.getByRole('button', { name: /^Organisations$/i }).click();
  await pause(250);
  await page.getByRole('button', { name: /Northfield Talent Partners/i }).first().click();
  await pause(250);
  const nfOrgWhileSuspended = await page.locator('main').innerText();
  check('EN Organisations: Northfield keeps Approved claim status and Active rep authority during partner suspension',
    nfOrgWhileSuspended.includes('Approved') &&
    nfOrgWhileSuspended.includes('Partner access suspended') &&
    nfOrgWhileSuspended.includes('Active')
  );

  // 6. While suspended: enter customer persona Daniel Okello (Northfield)
  await switchPersona('daniel');
  const danielBody = await page.locator('body').innerText();
  check('Customer (Daniel) while Northfield suspended: Personal workspace stays accessible',
    danielBody.includes('Daniel Okello')
  );
  // Confirm Northfield recruitment workspace link is NOT shown in authorized workspace switcher
  const navTextSuspended = await page.locator('header, nav').allInnerTexts().then((arr) => arr.join('\n'));
  check('Customer (Daniel) while Northfield suspended: Northfield agency workspace is unavailable',
    !navTextSuspended.includes('Northfield Talent Partners')
  );
  await shot('06-customer-daniel-while-northfield-suspended');

  // 7. While suspended: enter Bidder persona Eric Mugisha (Kigali) -> stays accessible
  await switchPersona('bidder');
  const bidderBody = await page.locator('body').innerText();
  check('Customer (Eric Mugisha / Kigali) while Northfield suspended: bidder workspace remains accessible',
    bidderBody.includes('Kigali Engineering Advisory')
  );
  await shot('07-customer-bidder-kigali-unaffected');

  // 8. Restore Northfield partner access
  await switchPersona('operator');
  await page.getByRole('button', { name: /^Existing tools/i }).first().click();
  await pause(250);
  await page.getByRole('button', { name: /^Partners$/i }).click();
  await pause(250);
  await page.getByRole('button', { name: /Northfield Talent Partners/i }).first().click();
  await pause(250);
  const restoreReason = 'CORR-001 browser restoration check';
  await page.getByRole('button', { name: /Restore partner access/i }).click();
  await pause(200);
  await page.getByLabel(/Reason/i).fill(restoreReason);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: /Confirm restoration/i }).click();
  await pause(350);
  const nfRestored = await page.locator('main').innerText();
  check('EN Partners: Northfield restored to Workspace access active with reason recorded',
    nfRestored.includes('Workspace access active') && nfRestored.includes(restoreReason)
  );
  await shot('08-en-partners-northfield-restored');

  // 9. After restoration: Daniel sees Northfield workspace available again (R2-C03: scoped to header, nav)
  await switchPersona('daniel');
  const navTextRestored = await page.locator('header, nav').allInnerTexts().then((arr) => arr.join('\n'));
  check('Customer (Daniel) after restoration: Northfield workspace option is restored',
    navTextRestored.includes('Northfield Talent Partners')
  );
  await shot('09-customer-daniel-after-restoration');

  // 10. French verification for Kigali, Onboarding & Partners
  await switchPersona('operator');
  await setLang('FR');
  await page.getByRole('button', { name: /^Outils existants/i }).first().click();
  await pause(250);
  await page.getByRole('button', { name: /^Organisations$/i }).click();
  await pause(250);
  await page.getByRole('button', { name: /Kigali Engineering Advisory/i }).first().click();
  await pause(250);
  const frKigali = await page.locator('main').innerText();
  check('FR Organisations: Kigali shows Organisation soumissionnaire', frKigali.includes('Organisation soumissionnaire'));
  await shot('10-fr-organisations-kigali-bidder');

  await page.getByRole('button', { name: /^Partenaires$/i }).click();
  await pause(250);
  const frPartners = await page.locator('main').innerText();
  check('FR Partenaires excludes Kigali and shows Agence de recrutement',
    !frPartners.includes('Kigali Engineering Advisory') && frPartners.includes('Agence de recrutement')
  );
  await shot('11-fr-partners-northfield');

  await page.getByRole('button', { name: /Intégration/i }).click();
  await pause(250);
  await page.getByRole('tab', { name: /Organisations/i }).click();
  await pause(250);
  const frOnbRift = page.locator('article, div').filter({ hasText: 'Rift Valley Staffing Hub' }).filter({ hasText: 'Ouvrir la vue partenaire' }).last();
  const frOnbRiftText = await frOnbRift.innerText();
  check('FR Intégration: Rift Valley offers Ouvrir la vue partenaire and NOT authority action',
    frOnbRiftText.includes('Ouvrir la vue partenaire') && !frOnbRiftText.includes('Ouvrir l’autorité des représentants')
  );
  await shot('12-fr-onboarding-organisations-partner-gated');

  console.log(`\nSummary: ${passed} passed, ${failures.length} failed, ${errors.length} console/page errors`);
  if (failures.length) console.log('Failures:', failures);
  if (errors.length) console.log('Errors:', errors);
  process.exitCode = failures.length || errors.length ? 1 : 0;
} finally {
  await browser.close();
}
