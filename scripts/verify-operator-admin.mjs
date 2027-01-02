// COU-OP-ADM-001: Dedicated Playwright browser verification suite for the 5-tab Administration workspace.
// Usage: node scripts/verify-operator-admin.mjs <base-url> [screenshot-dir]
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');

const BASE_URL = process.env.BASE_URL || process.argv[2] || 'http://127.0.0.1:4247';
const SHOT_DIR = process.env.SAVE_SHOTS === '0' ? '' : (process.argv[3] || path.join(process.cwd(), 'docs/screenshots/cou-op-adm-001'));
if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });

let passed = 0;
let failed = 0;
const consoleErrors = [];
const pageErrors = [];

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
async function shot(page, name) {
  if (!SHOT_DIR) return;
  await page.screenshot({ path: path.join(SHOT_DIR, name), fullPage: true });
}

const personaSelect = (page) => page.locator('select').filter({ has: page.locator('option[value="bidder"]') }).first();
async function switchPersona(page, id) {
  if (!(await personaSelect(page).isVisible())) {
    await page.getByRole('button', { name: /prototype controls|demo tools|outils démo/i }).first().click();
    await pause(200);
  }
  await personaSelect(page).selectOption(id);
  await pause(400);
}
async function setLang(page, code) {
  const btn = page.getByRole('button', { name: code, exact: true }).first();
  if (await btn.isVisible()) {
    await btn.click();
    await pause(250);
  }
}

async function enterOperatorPersona(page, id) {
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await pause(300);
  await switchPersona(page, id);
  await setLang(page, 'EN');
  const adminBtn = page.locator('aside').getByRole('button', { name: /^Administration$/i });
  await adminBtn.click();
  await pause(250);
}

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));

  // 1. Admin persona — 5-tab navigation & default Summary
  await enterOperatorPersona(page, 'operator');
  const ws = page.locator('[data-testid="operator-admin-workspace"]');
  check('Administration workspace visible for Admin', await ws.isVisible());
  const tabs = ws.locator('nav[aria-label*="Administration"] [role="tab"]');
  check('Exactly 5 Administration tabs rendered', (await tabs.count()) === 5, `count=${await tabs.count()}`);
  check('Summary is default landing tab', await ws.locator('[data-testid="admin-tab-summary"]').isVisible());
  check('Needs attention shows Single administrator risk', (await ws.locator('[data-testid="admin-needs-attention"]').innerText()).includes('Single administrator risk'));
  await shot(page, '01-summary.png');

  // 2. Clickable Summary indicator -> Operator team
  await ws.getByRole('button', { name: /Active operators/i }).click();
  await pause(200);
  check('Clicking Active operators navigates to Operator team', await ws.locator('[data-testid="admin-tab-team"]').isVisible());
  await shot(page, '02-operator-team.png');

  // 3. Operator search & filter
  await ws.getByLabel(/Search operators/i).fill('maya');
  await pause(150);
  check('Search filters to Maya Niyonzima', (await ws.locator('[data-testid="admin-tab-team"]').innerText()).includes('Maya Niyonzima'));
  await ws.getByLabel(/Search operators/i).fill('');
  await pause(150);

  // 4. Simulated internal operator invitation
  await ws.getByRole('button', { name: /Invite internal operator/i }).click();
  await pause(200);
  const invitePanel = ws.locator('[data-testid="admin-invite-panel"]');
  check('Invite panel shows simulation disclaimer', (await invitePanel.innerText()).includes('No email is sent'));
  await invitePanel.getByPlaceholder(/Claire Uwimana/i).fill('Claire Uwimana');
  await invitePanel.getByPlaceholder(/claire\.uwimana/i).fill('claire.uwimana@demo.covouched.invalid');
  await invitePanel.getByPlaceholder(/Explain why/i).fill('Simulated continuity reviewer invitation.');
  await invitePanel.locator('input[type="checkbox"]').check();
  await shot(page, '04-simulated-invitation.png');
  await invitePanel.getByRole('button', { name: /Confirm simulated invitation/i }).click();
  await pause(250);
  check('Pending invitation appears in Operator team table', (await ws.locator('[data-testid="admin-tab-team"]').innerText()).includes('Pending invitation'));

  // 5. Inspect Operator detail + dedicated Suspend / Restore sheet
  const mayaRow = ws.locator('tr', { hasText: 'Maya Niyonzima' });
  await mayaRow.getByRole('button', { name: /Inspect/i }).click();
  await pause(200);
  const detail = ws.locator('[data-testid="admin-operator-detail"]');
  check('Operator detail renders for Maya', await detail.isVisible());
  await shot(page, '03-operator-detail.png');
  await detail.getByRole('button', { name: /Suspend operator/i }).click();
  await pause(150);
  const sheet = detail.locator('[data-testid="admin-status-sheet"]');
  check('Dedicated Suspend sheet renders with impact', await sheet.isVisible() && (await sheet.innerText()).includes('Impact:'));
  await shot(page, '05-suspend-restore.png');
  await sheet.locator('input:not([type="checkbox"])').fill('Temporary suspension test.');
  await sheet.locator('input[type="checkbox"]').check();
  await sheet.getByRole('button', { name: /Confirm suspension/i }).click();
  await pause(250);
  check('Operator status updates to Suspended', (await detail.innerText()).includes('Suspended'));

  // Restore Maya
  await detail.getByRole('button', { name: /Restore operator/i }).click();
  await pause(150);
  await detail.locator('[data-testid="admin-status-sheet"] input:not([type="checkbox"])').fill('Restored after test.');
  await detail.locator('[data-testid="admin-status-sheet"] input[type="checkbox"]').check();
  await detail.getByRole('button', { name: /Confirm restoration/i }).click();
  await pause(200);
  check('Operator restored back to Active', (await detail.innerText()).includes('Active'));

  // Self-modification & last-admin protection check on Alex
  await detail.getByRole('button', { name: /Back to operator team/i }).click();
  await pause(150);
  await ws.locator('tr', { hasText: 'Alex Nkurunziza' }).getByRole('button', { name: /Inspect/i }).click();
  await pause(200);
  check('Self-modification protection shown for Alex', (await ws.locator('[data-testid="admin-operator-detail"]').innerText()).includes('Self-modification protection'));
  check('Last administrator protection shown for Alex', (await ws.locator('[data-testid="admin-operator-detail"]').innerText()).includes('Last administrator protection'));

  // 6. Roles & permissions tab
  await ws.getByRole('tab', { name: /Roles & permissions/i }).click();
  await pause(200);
  const rolesTab = ws.locator('[data-testid="admin-tab-roles"]');
  check('Roles & permissions renders 25 permission keys & 13 groups', (await rolesTab.innerText()).includes('25 permission keys') && (await rolesTab.innerText()).includes('13 groups'));
  await shot(page, '06-roles-permissions.png');

  // 7. Platform settings tab (including CORR-02 real platform-setting change)
  await ws.getByRole('tab', { name: /Platform settings/i }).click();
  await pause(200);
  const settingsTab = ws.locator('[data-testid="admin-tab-settings"]');
  check('Platform settings shows both canonical settings and deferred policies', (await settingsTab.innerText()).includes('Partner batch onboarding') && (await settingsTab.locator('[data-testid="admin-deferred-policies"]').isVisible()));
  await shot(page, '07-platform-settings.png');
  const onboardingSection = settingsTab.locator('section', { hasText: /Partner batch onboarding/i }).first();
  await onboardingSection.getByRole('radio', { name: /Paused/i }).check();
  await onboardingSection.getByLabel(/Change reason/i).fill('CORR-02 browser verification pause.');
  await onboardingSection.locator('input[type="checkbox"]').check();
  await onboardingSection.getByRole('button', { name: /Apply configuration change/i }).click();
  await pause(200);

  // 8. Audit & activity tab
  await ws.getByRole('tab', { name: /Audit & activity/i }).click();
  await pause(200);
  const auditTab = ws.locator('[data-testid="admin-tab-audit"]');
  check('Audit & activity shows recorded invitation and status events', (await auditTab.innerText()).includes('operator:invitation-created'));
  await shot(page, '08-audit-activity.png');

  // 8b. CORR-02: Administrative activity card & recent activity link include platform settings changes
  await ws.getByRole('tab', { name: /Summary/i }).click();
  await pause(200);
  const activityCardBtn = ws.locator('[data-testid="admin-tab-summary"] button', { hasText: /Administrative activity/i });
  const activityCardCount = Number((await activityCardBtn.locator('strong').innerText()).trim());
  check('Administrative activity card count is positive after team and platform changes', activityCardCount >= 2, `count=${activityCardCount}`);
  await activityCardBtn.click();
  await pause(200);
  const areaSelect = auditTab.getByLabel(/Filter by area/i);
  check('Administrative activity card selects combined admin_platform filter', (await areaSelect.inputValue()) === 'admin_platform');
  const combinedText = await auditTab.innerText();
  check('Combined admin_platform filter displays platform setting event', combinedText.includes('configuration:onboarding-paused') && combinedText.includes('operator:invitation-created'));
  await areaSelect.selectOption('platform');
  await pause(150);
  check('Individual platform filter remains available', (await auditTab.innerText()).includes('configuration:onboarding-paused') && !(await auditTab.innerText()).includes('operator:invitation-created'));
  await areaSelect.selectOption('admin');
  await pause(150);
  check('Individual admin filter remains available', (await auditTab.innerText()).includes('operator:invitation-created') && !(await auditTab.innerText()).includes('configuration:onboarding-paused'));
  await ws.getByRole('tab', { name: /Summary/i }).click();
  await pause(200);
  await ws.getByRole('button', { name: /View audit log/i }).click();
  await pause(200);
  check('Recent administrative activity link selects admin_platform filter', (await auditTab.getByLabel(/Filter by area/i).inputValue()) === 'admin_platform');

  // 9. Open Existing tools and verify canonical sync
  await ws.getByRole('button', { name: /Open Existing tools/i }).click();
  await pause(250);
  check('Existing tools remains accessible', await page.locator('[data-testid="operator-existing-tools"]').isVisible());

  // 10. Restricted Commercial operator experience
  await enterOperatorPersona(page, 'operator-commercial');
  const comWs = page.locator('[data-testid="operator-admin-workspace"]');
  check('Commercial sees only 2 tabs (Summary, Audit & activity)', (await comWs.locator('[role="tab"]').count()) === 2);
  await shot(page, '09-restricted-commercial.png');

  // 11. French Summary
  await enterOperatorPersona(page, 'operator');
  await setLang(page, 'FR');
  await pause(250);
  const frText = await page.locator('[data-testid="operator-admin-workspace"]').innerText();
  check('French Summary renders localized labels', frText.includes('Équipe opérateur') && frText.includes('Rôles et autorisations'));
  await shot(page, '10-summary-fr.png');

  // 12. Mobile Summary (390px)
  await setLang(page, 'EN');
  await page.setViewportSize({ width: 390, height: 844 });
  await pause(250);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('Mobile 390px layout has no horizontal page overflow', overflow <= 2, `overflow=${overflow}px`);
  await shot(page, '11-summary-mobile.png');

  check('Zero unexpected console errors', consoleErrors.length === 0, consoleErrors.join('; '));
  check('Zero unexpected page errors', pageErrors.length === 0, pageErrors.join('; '));

  console.log(`\nSummary: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
} finally {
  await browser.close();
}
