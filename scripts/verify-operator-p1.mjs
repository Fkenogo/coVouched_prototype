// Focused Phase 1 browser verification & screenshot script for COU-OP-ALIGN-002-P1.
// Runs with PLAYWRIGHT_CORE=/tmp/pewa-verify-cand/node_modules/playwright-core BASE_URL=http://127.0.0.1:4242 node scripts/verify-operator-p1.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4242';
const OUT = join(process.cwd(), 'docs/screenshots/cou-op-align-002-p1');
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

try {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await pause(300);

  // 1. Admin: Alternative B shell & Overview / Needs Attention
  await switchPersona('operator');
  await setLang('EN');
  const shell = page.locator('[data-testid="operator-p1-shell"]');
  check('P1 shell renders for Administrator', await shell.isVisible());

  const navText = await page.locator('aside[aria-label="Alternative B operator navigation"]').innerText();
  for (const label of ['Overview', 'Directory', 'Trust & Safety', 'Operations', 'Commercial', 'Administration', 'Existing tools']) {
    check(`Alternative B nav includes "${label}"`, navText.includes(label));
  }
  check('Alternative B nav excludes retired standalone "Services"', !navText.includes('\nServices\n') && !/^Services$/m.test(navText));

  const ovText = await page.locator('[data-testid="operator-p1-overview"]').innerText();
  check('Overview shows synthetic disclosure and Needs Attention',
    ovText.includes('Synthetic data only') && ovText.includes('Needs Attention')
  );
  // C01 check: seeded approved org-glpa with 0 active representatives appears in Needs Attention.
  check('C01: Overview surfaces approved org-glpa with no active representative authority',
    await page.locator('[data-dedupe-key="org:org-glpa:authority_missing"]').isVisible()
  );
  // C01 check: orgs with valid active representative authority produce no authority warning.
  check('C01: Overview emits no false authority warning for org-cedar',
    (await page.locator('[data-dedupe-key="org:org-cedar:authority_missing"]').count()) === 0
  );

  // Privacy check: no raw private fields leaked in rendered overview text
  const ovForbidden = ['claimEvidenceNote', 'appealNote', 'password', '@'];
  for (const token of ovForbidden) {
    check(`Overview contains no "${token}"`, !ovText.includes(token));
  }
  await shot('01-en-admin-overview-desktop');

  // 2. Deduplication check on Needs Attention DOM elements
  const dedupeKeys = await page.locator('[data-dedupe-key]').evaluateAll((els) =>
    els.map((el) => el.getAttribute('data-dedupe-key'))
  );
  check('Needs Attention DOM items are deduplicated',
    dedupeKeys.length > 0 && new Set(dedupeKeys).size === dedupeKeys.length,
    `keys=${dedupeKeys.length}, unique=${new Set(dedupeKeys).size}`
  );

  // 3. Deferred area check (Administration remains deferred after D-C01 Commercial activation)
  await page.locator('aside').getByRole('button', { name: /Administration/i }).click();
  await pause(200);
  const deferredText = await page.locator('[data-testid="operator-p1-deferred"]').innerText();
  check('Deferred area shows honest Phase 2+ notice with no fake metrics',
    deferredText.includes('Deferred · Phase 2+') && deferredText.includes('Open Existing tools')
  );

  // 4. Unified Directory -> Organisations -> Kigali bidder profile
  await page.locator('aside').getByRole('button', { name: /^Directory$/i }).click();
  await pause(250);
  const dir = page.locator('[data-testid="operator-p1-directory"]');
  check('Directory renders for Administrator', await dir.isVisible());
  await dir.getByPlaceholder(/Name, ID, city/i).fill('kigali');
  await pause(200);
  const kigaliRow = page.locator('tr[data-org-id="org-kigali-advisory"]');
  const kigaliRowText = await kigaliRow.innerText();
  check('Directory shows Kigali as Bidder organisation with No partner relationship',
    kigaliRowText.includes('Bidder organisation') && kigaliRowText.includes('No partner relationship')
  );
  await shot('02-en-directory-kigali-desktop');

  await kigaliRow.getByRole('button', { name: /Open 360/i }).click();
  await pause(250);
  const kigali360 = page.locator('[data-testid="operator-p1-org-360"]');
  const kigali360Text = await kigali360.innerText();
  check('Kigali 360 displays canonical ID, Bidder organisation, No partner relationship',
    kigali360Text.includes('org-kigali-advisory') &&
    kigali360Text.includes('Bidder organisation') &&
    kigali360Text.includes('No partner relationship')
  );
  await shot('03-en-org360-kigali-bidder');

  // UX-001: Summary Memberships card navigates to People & access tab within same org
  const membershipsCard = page.locator('[data-testid="org360-summary-memberships"]');
  check('UX-001: Summary Memberships card is clickable and navigates to People & access',
    await membershipsCard.isVisible()
  );
  await membershipsCard.click();
  await pause(150);
  check('UX-001: Clicking Memberships opens People & access tab preserving org context',
    (await page.getByRole('tab', { name: /People & access/i }).getAttribute('aria-selected')) === 'true' &&
    (await page.locator('[data-testid="operator-p1-org-360"]').getAttribute('data-org-id')) === 'org-kigali-advisory'
  );

  // 5. Northfield recruitment agency + active partner relationship
  await page.getByRole('button', { name: /Back to Directory/i }).click();
  await pause(200);
  await dir.getByPlaceholder(/Name, ID, city/i).fill('northfield');
  await pause(200);
  const nfRow = page.locator('tr[data-org-id="org-northfield"]');
  const nfRowText = await nfRow.innerText();
  check('Directory shows Northfield as Recruitment agency AND Partner relationship Active',
    nfRowText.includes('Recruitment agency') && nfRowText.includes('Partner relationship · Active')
  );
  await nfRow.getByRole('button', { name: /Open 360/i }).click();
  await pause(250);
  const nf360Text = await page.locator('[data-testid="operator-p1-org-360"]').innerText();
  check('Northfield 360 links to Existing Partner tools without duplicating entity',
    nf360Text.includes('Open Partner tools') && nf360Text.includes('Recruitment agency')
  );
  await shot('04-en-org360-northfield-partner');

  // 6. Employer, Academic, and Procurement 360 tabs
  for (const [orgId, clsLabel, tabName] of [
    ['org-cedar', 'Employer', /Activity & adoption/i],
    ['org-horizon', 'Academic institution', /People & access/i],
    ['org-glpa', 'Procurement authority', /Activity & adoption/i],
  ]) {
    await page.getByRole('button', { name: /Back to Directory/i }).click();
    await pause(150);
    await dir.getByPlaceholder(/Name, ID, city/i).fill(orgId);
    await pause(150);
    await page.locator(`tr[data-org-id="${orgId}"]`).getByRole('button', { name: /Open 360/i }).click();
    await pause(200);
    await page.getByRole('tab', { name: tabName }).click();
    await pause(150);
    const txt = await page.locator('[data-testid="operator-p1-org-360"]').innerText();
    check(`Organisation 360 works for ${orgId} (${clsLabel})`, txt.includes(clsLabel));
    check(`Organisation 360 for ${orgId} leaks no email address`, !txt.includes('@'));
  }
  await shot('05-en-org360-procurement-activity');

  // UX-001: Clickable Organisation attention item on org-glpa navigates to People & access tab
  const glpaAttnLink = page.locator('[data-dedupe-key="org:org-glpa:authority_missing"]').getByRole('button', { name: /View people & access/i });
  check('UX-001: org-glpa authority warning exposes clickable navigation to People & access',
    await glpaAttnLink.isVisible()
  );
  await glpaAttnLink.click();
  await pause(150);
  check('UX-001: Clicking org-glpa attention item activates People & access tab',
    (await page.getByRole('tab', { name: /People & access/i }).getAttribute('aria-selected')) === 'true'
  );

  // 7. Support persona (re-enters fresh console, opens org-cedar, sees restricted Commercial tab)
  await switchPersona('operator-support');
  await page.locator('aside').getByRole('button', { name: /^Directory$/i }).click();
  await pause(200);
  await page.locator('[data-testid="operator-p1-directory"]').getByPlaceholder(/Name, ID, city/i).fill('org-cedar');
  await pause(150);
  await page.locator('tr[data-org-id="org-cedar"]').getByRole('button', { name: /Open 360/i }).click();
  await pause(200);
  const support360 = await page.locator('[data-testid="operator-p1-org-360"]').innerText();
  check('Support persona sees restricted Commercial tab indicator', support360.includes('Restricted'));
  await page.getByRole('tab', { name: /Commercial/i }).click();
  await pause(150);
  check('Support clicking Commercial tab fails closed with denied state',
    await page.locator('[data-testid="operator-p1-denied"]').isVisible()
  );
  await shot('06-en-support-restricted-commercial');

  // 8. Commercial persona overview
  await switchPersona('operator-commercial');
  await page.locator('aside').getByRole('button', { name: /^Overview$/i }).click();
  await pause(200);
  const comOv = await page.locator('[data-testid="operator-p1-overview"]').innerText();
  check('Commercial persona overview shows Pending proposals and excludes Open support cases',
    comOv.includes('Pending proposals') && !comOv.includes('Open support cases')
  );

  // 9. Existing tools preservation
  await page.locator('aside').getByRole('button', { name: /Existing tools/i }).click();
  await pause(250);
  check('Existing tools panel mounts cleanly', await page.locator('[data-testid="operator-existing-tools"]').isVisible());

  // 10. French experience (Admin)
  await switchPersona('operator');
  await setLang('FR');
  await page.locator('aside').getByRole('button', { name: /^Vue générale$/i }).click();
  await pause(250);
  const frOv = await page.locator('[data-testid="operator-p1-overview"]').innerText();
  check('FR Overview displays translated labels', frOv.includes('Vue générale') && frOv.includes('À traiter'));
  await shot('07-fr-admin-overview-desktop');

  // 11. Mobile 390px overflow check (EN & FR)
  await setLang('EN');
  await page.setViewportSize({ width: 390, height: 844 });
  await pause(300);
  const overflowOverview = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  check('Mobile 390px Overview has no horizontal overflow', overflowOverview);
  await shot('08-en-admin-overview-mobile-390');

  await page.getByRole('button', { name: /Console menu|Menu console/i }).click();
  await pause(200);
  await page.locator('#operator-p1-mobile-nav').getByRole('button', { name: /^Directory|^Annuaire/i }).click();
  await pause(250);
  const overflowDir = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  check('Mobile 390px Directory has no horizontal overflow', overflowDir);
  await shot('09-en-directory-mobile-390');

  // UX-001: Mobile 390px Organisation 360 overflow check
  const mobileSearch = page.locator('[data-testid="operator-p1-directory"]').getByPlaceholder(/Name, ID, city/i);
  await mobileSearch.fill('northfield');
  await pause(200);
  await page.locator('[data-testid="operator-p1-directory"]').getByRole('button', { name: /Open 360/i }).first().click();
  await pause(250);
  const overflowOrg360 = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  check('UX-001: Mobile 390px Organisation 360 has no horizontal overflow', overflowOrg360);
  await shot('10-en-org360-mobile-390');

  check('No page/console errors during P1 suite', errors.length === 0, errors.join('; '));
} finally {
  await browser.close();
}

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  console.error('Failures:\n' + failures.map((f) => ` - ${f}`).join('\n'));
  process.exit(1);
}
