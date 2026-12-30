// Focused Phase 2 browser verification & screenshot script for COU-OP-ALIGN-002-P2.
// Runs with PLAYWRIGHT_CORE=/tmp/pewa-verify-cand/node_modules/playwright-core BASE_URL=http://127.0.0.1:4243 node scripts/verify-operator-p2.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4243';
const OUT = join(process.cwd(), 'docs/screenshots/cou-op-align-002-p2');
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

  // 1. Admin: Directory -> Partners segment
  await switchPersona('operator');
  await setLang('EN');
  await page.locator('aside').getByRole('button', { name: /^Directory$/i }).click();
  await pause(250);

  const partnersTab = page.getByRole('tab', { name: /^Partners \(2\)$/i });
  check('P2: Directory exposes active Partners (2) segment', await partnersTab.isVisible());
  await partnersTab.click();
  await pause(250);

  const pDir = page.locator('[data-testid="operator-p1-partner-directory"]');
  check('P2: Partners Directory renders for Administrator', await pDir.isVisible());

  const nfRow = page.locator('tr[data-partner-org-id="org-northfield"]');
  const rvRow = page.locator('tr[data-partner-org-id="org-riftvalley"]');
  const kgRow = page.locator('tr[data-partner-org-id="org-kigali-advisory"]');
  check('P2: Northfield Talent Partners appears in Partners segment', await nfRow.isVisible());
  check('P2: Rift Valley Staffing Hub appears in Partners segment', await rvRow.isVisible());
  check('P2: Kigali Engineering Advisory is EXCLUDED from Partners segment', (await kgRow.count()) === 0);

  const nfRowText = await nfRow.innerText();
  check('P2: Northfield retains Recruitment agency classification and Active status',
    nfRowText.includes('Recruitment agency') && nfRowText.includes('Partner relationship · Active')
  );
  await shot('01-en-admin-partners-directory-desktop');

  // Filter empty state & reset
  await pDir.getByPlaceholder(/Name, ID, city/i).fill('kigali');
  await pause(150);
  check('P2: Searching Kigali in Partners Directory shows empty state',
    await pDir.locator('[data-testid="operator-p1-empty"]').isVisible()
  );
  await pDir.getByRole('button', { name: /Reset filters/i }).click();
  await pause(150);
  check('P2: Reset filters restores both partners',
    (await nfRow.isVisible()) && (await rvRow.isVisible())
  );

  // 2. Partner 360 for Northfield (all 7 tabs + privacy scan)
  await nfRow.getByRole('button', { name: /Partner 360/i }).click();
  await pause(250);
  const p360 = page.locator('[data-testid="operator-p1-partner-360"]');
  check('P2: Northfield Partner 360 renders with canonical ID',
    (await p360.isVisible()) && (await p360.getAttribute('data-partner-org-id')) === 'org-northfield'
  );
  const sumText = await p360.innerText();
  check('P2: Summary separately displays Relationship status and Operational access',
    sumText.includes('Relationship status') && sumText.includes('Operational access')
  );
  await shot('02-en-partner360-northfield-summary-desktop');

  for (const [tabPattern, expectText] of [
    [/Relationship & contacts/i, 'Unavailable (not recorded in synthetic fixture)'],
    [/Datasets & onboarding/i, 'Onboarding stages & readiness'],
    [/Usage & adoption/i, 'Invitation claim rate'],
    [/Outcomes & value/i, 'Unavailable'],
    [/Commercial relationship/i, 'COM-001'],
    [/History & notes/i, 'Audit & notes scope'],
  ]) {
    await page.getByRole('tab', { name: tabPattern }).click();
    await pause(150);
    const txt = await p360.innerText();
    check(`P2: Tab ${tabPattern} displays expected content`, txt.toLowerCase().includes(expectText.toLowerCase()));
    check(`P2: Tab ${tabPattern} leaks no email or raw token`, !txt.includes('@') && !txt.includes('inviteToken'));
  }

  await page.getByRole('tab', { name: /Datasets & onboarding/i }).click();
  await pause(150);
  await shot('03-en-partner360-northfield-datasets-desktop');

  // 3. Same-ID navigation between Partner 360 and Organisation 360
  await page.locator('[data-testid="partner360-open-org360"]').click();
  await pause(200);
  const org360 = page.locator('[data-testid="operator-p1-org-360"]');
  check('P2: Partner 360 -> Organisation 360 preserves canonical ID org-northfield',
    (await org360.isVisible()) && (await org360.getAttribute('data-org-id')) === 'org-northfield'
  );
  await org360.getByRole('button', { name: /Partner 360/i }).click();
  await pause(200);
  check('P2: Organisation 360 -> Partner 360 preserves canonical ID org-northfield',
    (await p360.isVisible()) && (await p360.getAttribute('data-partner-org-id')) === 'org-northfield'
  );

  // 4. Guarded suspend / restore workflow inside Partner 360
  await page.getByRole('tab', { name: /^Summary$/i }).click();
  await pause(150);
  await page.locator('[data-testid="partner360-toggle-access-btn"]').click();
  await pause(150);
  await page.locator('[data-testid="partner360-access-reason"]').fill('Walkthrough test suspension');
  await page.getByLabel(/I confirm this capability-scoped/i).check();
  await page.locator('[data-testid="partner360-access-confirm"]').click();
  await pause(250);
  const suspText = await p360.innerText();
  check('P2: Suspending operational access updates badge while keeping classification and claim',
    suspText.includes('Suspended') && suspText.includes('Recruitment agency') && suspText.includes('Approved')
  );
  await shot('04-en-partner360-northfield-suspended-desktop');

  // Verify Rift Valley remains Active
  await page.getByRole('button', { name: /Back to Partners/i }).click();
  await pause(150);
  const rvAfter = await page.locator('tr[data-partner-org-id="org-riftvalley"]').innerText();
  check('P2: Suspending Northfield leaves Rift Valley Active (isolation)',
    rvAfter.includes('Partner relationship · Active')
  );

  // Restore Northfield access
  await page.locator('tr[data-partner-org-id="org-northfield"]').getByRole('button', { name: /Partner 360/i }).click();
  await pause(150);
  await page.locator('[data-testid="partner360-toggle-access-btn"]').click();
  await pause(150);
  await page.locator('[data-testid="partner360-access-reason"]').fill('Walkthrough test restore');
  await page.getByLabel(/I confirm this capability-scoped/i).check();
  await page.locator('[data-testid="partner360-access-confirm"]').click();
  await pause(250);
  check('P2: Restoring operational access returns Northfield to Active',
    (await p360.innerText()).includes('Partner relationship · Active')
  );

  // 5. Support persona (read-only access control + restricted Commercial tab)
  await switchPersona('operator-support');
  await page.locator('aside').getByRole('button', { name: /^Directory$/i }).click();
  await pause(150);
  await page.getByRole('tab', { name: /^Partners \(2\)$/i }).click();
  await pause(150);
  await page.locator('tr[data-partner-org-id="org-northfield"]').getByRole('button', { name: /Partner 360/i }).click();
  await pause(200);
  check('P2: Support persona sees read-only operational access note',
    await page.locator('[data-testid="partner360-access-readonly"]').isVisible()
  );
  await page.getByRole('tab', { name: /Commercial relationship/i }).click();
  await pause(150);
  check('P2: Support clicking Commercial relationship tab fails closed',
    await page.locator('[data-testid="operator-p1-denied"]').isVisible()
  );
  await shot('05-en-partner360-support-restricted-desktop');

  // 6. Commercial persona (Commercial tab allowed, support counts hidden)
  await switchPersona('operator-commercial');
  await page.locator('aside').getByRole('button', { name: /^Directory$/i }).click();
  await pause(150);
  await page.getByRole('tab', { name: /^Partners \(2\)$/i }).click();
  await pause(150);
  await page.locator('tr[data-partner-org-id="org-northfield"]').getByRole('button', { name: /Partner 360/i }).click();
  await pause(200);
  await page.getByRole('tab', { name: /Commercial relationship/i }).click();
  await pause(150);
  const comTxt = await p360.innerText();
  check('P2: Commercial persona views COM-001 proposal-only metadata and excludes SUP-004',
    comTxt.includes('COM-001') && comTxt.includes('Proposals only') && !comTxt.includes('SUP-004')
  );

  // 7. French experience
  await switchPersona('operator');
  await setLang('FR');
  await page.locator('aside').getByRole('button', { name: /^Annuaire$/i }).click();
  await pause(150);
  await page.getByRole('tab', { name: /^Partenaires \(2\)$/i }).click();
  await pause(200);
  await page.locator('tr[data-partner-org-id="org-northfield"]').getByRole('button', { name: /Partenaire 360/i }).click();
  await pause(200);
  const frTxt = await p360.innerText();
  check('P2: FR Partner 360 displays translated labels',
    frTxt.includes('Relation et contacts') && frTxt.includes('Jeux de données et intégration')
  );
  await shot('06-fr-partner360-northfield-desktop');

  // 8. Mobile 390px overflow check
  await setLang('EN');
  await page.setViewportSize({ width: 390, height: 844 });
  await pause(300);
  const overflowP360 = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  check('P2: Mobile 390px Partner 360 has no horizontal overflow', overflowP360);
  await shot('07-en-partner360-mobile-390');

  await page.getByRole('button', { name: /Back to Partners/i }).click();
  await pause(250);
  const overflowPDir = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  check('P2: Mobile 390px Partners Directory has no horizontal overflow', overflowPDir);
  await shot('08-en-partners-directory-mobile-390');

  // 9. C01: Delegated partners.view-only operator navigation (desktop)
  await page.setViewportSize({ width: 1280, height: 900 });
  await pause(200);
  const injectedOk = await page.evaluate(() => {
    const raw = localStorage.getItem('covouched_demo_state_v1');
    if (!raw) return false;
    const state = JSON.parse(raw);
    const baseOps = state.operatorOps || { suspended: [], audit: [], incidents: [], release: { version: 'v0.4.0' }, maintenanceNotice: '' };
    const ext = baseOps.extended || {
      staff: [
        { id: 'operator', role: 'admin', enabled: true, permissions: ['overview.view','accounts.view','operators.view','organisations.view','partners.view','onboarding.view','analytics.view','support.view','commercial.view','health.view','audit.view','configuration.view','evaluations.view','evaluations.flag','accounts.suspend','operators.manage','organisations.review','organisations.authority','partners.access','onboarding.assist','support.manage','commercial.propose','commercial.decide','health.manage','configuration.manage'] },
        { id: 'operator-support', role: 'support', enabled: true, permissions: ['partners.view'] },
        { id: 'operator-commercial', role: 'commercial', enabled: true, permissions: ['overview.view','organisations.view','partners.view','commercial.view'] },
      ],
      cases: [],
      commercialRequests: [],
      partnerOnboardingPaused: false,
      partnerAccessSuspended: [],
    };
    const staff = Array.isArray(ext.staff) ? [...ext.staff] : [];
    const idx = staff.findIndex((s) => s.id === 'operator-support');
    if (idx === -1) {
      staff.push({ id: 'operator-support', role: 'support', enabled: true, permissions: ['partners.view'] });
    } else {
      staff[idx] = { ...staff[idx], enabled: true, permissions: ['partners.view'] };
    }
    state.operatorOps = { ...baseOps, extended: { ...ext, staff } };
    localStorage.setItem('covouched_demo_state_v1', JSON.stringify(state));
    return true;
  });
  check('C01: Configured delegated partners.view-only operator in local demo state', injectedOk);
  await page.reload({ waitUntil: 'networkidle' });
  await pause(300);
  await switchPersona('operator-support');
  await setLang('EN');

  const poDir = page.locator('[data-testid="operator-p1-partner-directory"]');
  check('C01: Partners-only operator lands directly on Partners segment', await poDir.isVisible());
  check('C01: Partners-only operator sees Organisations (Restricted) tab',
    await page.getByRole('tab', { name: /Organisations \(Restricted\)/i }).isVisible()
  );
  check('C01: Partners-only operator sees Northfield and Rift Valley, excludes Kigali',
    (await page.locator('tr[data-partner-org-id="org-northfield"]').isVisible()) &&
    (await page.locator('tr[data-partner-org-id="org-riftvalley"]').isVisible()) &&
    (await page.locator('tr[data-partner-org-id="org-kigali-advisory"]').count()) === 0
  );
  await shot('09-en-partners-only-landing-desktop');

  // Click Organisations (Restricted) -> denied state shown inside Directory, tabs stay reachable
  await page.getByRole('tab', { name: /Organisations \(Restricted\)/i }).click();
  await pause(200);
  check('C01: Clicking Organisations tab fails closed with denied state while keeping segment tabs visible',
    (await page.locator('[data-testid="operator-p1-denied"]').isVisible()) &&
    (await page.getByRole('tab', { name: /Partners \(2\)/i }).isVisible())
  );
  await shot('10-en-partners-only-org-denied-desktop');

  // Return to Partners via segment tab, open Partner 360, verify no Org 360 button, return to Partners
  await page.getByRole('tab', { name: /Partners \(2\)/i }).click();
  await pause(200);
  await page.locator('tr[data-partner-org-id="org-northfield"]').getByRole('button', { name: /Partner 360/i }).click();
  await pause(200);
  check('C01: Partners-only operator opens Partner 360 without Organisation 360 cross-link',
    (await page.locator('[data-testid="operator-p1-partner-360"]').isVisible()) &&
    (await page.locator('[data-testid="partner360-open-org360"]').count()) === 0
  );
  await page.getByRole('button', { name: /Back to Partners/i }).click();
  await pause(200);
  check('C01: Back to Partners returns partners-only operator to Partners list', await poDir.isVisible());

  check('P2: No page/console errors during P2 suite', errors.length === 0, errors.join('; '));
} finally {
  await browser.close();
}

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  console.error('Failures:\n' + failures.map((f) => ` - ${f}`).join('\n'));
  process.exit(1);
}
