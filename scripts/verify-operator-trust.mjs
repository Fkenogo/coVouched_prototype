// Browser verification & screenshots for COU-OP-TRUST-001 (Trust & Safety experience prototype).
// Runs with PLAYWRIGHT_CORE=... BASE_URL=... node scripts/verify-operator-trust.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4245';
const OUT = join(process.cwd(), 'docs/screenshots/cou-op-trust-001-ux-001');
const SAVE_SHOTS = process.env.SAVE_SHOTS !== '0';
if (SAVE_SHOTS) mkdirSync(OUT, { recursive: true });

let passed = 0;
const failures = [];
function check(name, cond, detail = '') {
  if (cond) { passed += 1; console.log(`PASS: ${name}`); }
  else { failures.push(name); console.error(`FAIL: ${name}${detail ? ` — ${detail}` : ''}`); }
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ channel: 'chrome' });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
page.setDefaultTimeout(15000);
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => {
  if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.location().url)) errors.push(`console.error: ${m.text()}`);
});

const byId = (id) => page.getByTestId(id);
const shot = async (name) => {
  if (!SAVE_SHOTS) return;
  await page.evaluate(() => window.scrollTo(0, 0));
  await pause(300);
  await page.screenshot({ path: join(OUT, `${name}.png`), fullPage: true, timeout: 30000 });
};
const personaSelect = () => page.locator('select').filter({ has: page.locator('option[value="bidder"]') }).first();
const switchPersona = async (id) => {
  if (!(await personaSelect().isVisible())) {
    await page.getByRole('button', { name: /prototype controls|demo tools|outils démo/i }).first().click();
    await pause(200);
  }
  await personaSelect().selectOption(id);
  await pause(450);
};
const setLang = async (lang) => {
  const btn = page.getByRole('button', { name: lang, exact: true }).first();
  if (await btn.isVisible()) { await btn.click(); await pause(250); }
};
const openTrust = async () => {
  await page.getByRole('button', { name: /^(Trust & Safety|Confiance et sécurité)/ }).locator('visible=true').first().click();
  await pause(300);
};
const tab = async (name) => { await page.getByRole('tab', { name }).click(); await pause(250); };
const row = async (ref) => { await byId(`trust-row-${ref}`).click(); await pause(350); };
const rowCount = () => page.locator('[data-testid^="trust-row-"]').count();
const detailText = () => byId('trust-detail').innerText();
const reason = async (text) => { await byId('trust-actions').locator('textarea').fill(text); };
const action = async (name) => { await byId('trust-actions').getByRole('button', { name }).click(); await pause(350); };
const link = async (id) => { await byId(`trust-link-${id}`).click(); await pause(450); };

try {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await pause(400);
  await switchPersona('operator');
  await setLang('EN');

  // 1. Landing on dedicated Summary tab (6-tab UX-001 structure)
  await openTrust();
  check('TRUST-01: workspace is an active destination', await byId('operator-trust').isVisible());
  check('TRUST-02: six contextual tabs with Summary default',
    (await page.getByRole('tab', { name: /Summary|Verification activity|Claims & authority|Credential integrity|Reports & disputes|Moderation/ }).count()) === 6 &&
    (await page.getByRole('tab', { name: 'Summary' }).getAttribute('aria-selected')) === 'true');
  check('TRUST-03: five summary cards on Summary tab', (await byId('trust-cards').locator('button').count()) === 5);
  check('TRUST-04: Needs attention lists work on Summary tab', (await page.locator('[data-testid^="trust-attention-"]').count()) > 0);
  check('TRUST-05: operational worklist NOT rendered on Summary tab', (await byId('trust-worklist').count()) === 0);
  await shot('01-summary-landing');

  for (const key of ['verification', 'claims', 'credentials', 'disputes', 'moderation']) {
    await tab('Summary');
    const card = byId(`trust-card-${key}`);
    const expected = Number(await card.locator('strong').innerText());
    await card.click();
    await pause(350);
    if (key === 'verification') await shot('02-summary-card-navigation');
    check(`TRUST-CARD-${key}: count ${expected} reconciles and hides Summary blocks`,
      expected > 0 &&
      (await rowCount()) === expected &&
      (await byId('trust-cards').count()) === 0 &&
      (await byId('trust-needs-attention').count()) === 0,
      `rows=${await rowCount()}`);
  }

  // Needs Attention opens operational tab + record directly
  await tab('Summary');
  const firstAtt = byId('trust-needs-attention').locator('button').first();
  await firstAtt.click();
  await pause(350);
  check('TRUST-UX-01: Needs attention opens operational record without Summary blocks',
    (await byId('trust-detail').isVisible()) && (await byId('trust-cards').count()) === 0);
  await shot('03-needs-attention-record');

  // Back to Summary button works cleanly
  await byId('trust-back-to-summary').click();
  await pause(250);
  check('TRUST-UX-02: Back to Summary button returns to Summary tab',
    (await byId('trust-summary-tab').isVisible()) && (await page.getByRole('tab', { name: 'Summary' }).getAttribute('aria-selected')) === 'true');

  // 2. Verification activity, search and filters
  await tab('Verification activity');
  const allVer = await rowCount();
  await shot('04-verification-tab');
  const search = byId('trust-worklist').getByRole('searchbox');
  await search.pressSequentially('VER-024');
  check('TRUST-06: search by reference', (await rowCount()) === 1);
  await search.fill('');
  await search.pressSequentially('awaiting');
  check('TRUST-07: search by status', (await rowCount()) > 0 && (await rowCount()) < allVer);
  await search.fill('zzz');
  check('TRUST-08: empty search state', await byId('trust-worklist').getByText('No records match these filters.').isVisible());
  await search.fill('');
  await byId('trust-worklist').getByLabel('Filter by status').selectOption('completed');
  check('TRUST-09: status filter', (await rowCount()) > 0 && (await rowCount()) < allVer);
  await byId('trust-worklist').getByLabel('Filter by status').selectOption('all');
  await byId('trust-worklist').getByLabel('Filter by priority').selectOption('high');
  check('TRUST-10: priority filter', (await rowCount()) === 1);
  await byId('trust-worklist').getByLabel('Filter by priority').selectOption('all');
  await row('VER-024');
  await row('VER-021');
  check('TRUST-11: verification offers no certify control', (await byId('trust-detail').getByRole('button', { name: /verify|certify|confirm/i }).count()) === 0);
  await row('INV-ALINE-MARIAM-PENDING');
  check('TRUST-11b: existing request is oversight only', (await byId('trust-actions').count()) === 0 && (await detailText()).includes('Oversight only'));
  for (const ref of ['VER-021', 'VER-024']) {
    await row(ref);
    check(`TRUST-11c: ${ref} offers no outcome action`, (await byId('trust-actions').count()) === 0 && (await detailText()).includes('Oversight only'));
  }
  await row('VER-024');
  await byId('trust-detail').getByRole('button', { name: /Related: DSP-012/ }).click();
  await pause(350);
  check('TRUST-12: related dispute opens in its tab', (await detailText()).includes('DSP-012') && (await page.getByRole('tab', { name: 'Reports & disputes' }).getAttribute('aria-selected')) === 'true');

  // 3. Claims & authority
  await tab('Claims & authority');
  await shot('05-claims-tab');
  await row('CLM-TANGANYIKA');
  check('TRUST-13: claim controls offered', await byId('trust-actions').getByRole('button', { name: 'Approve claim' }).isVisible());
  await reason('Delegation letter reference checked (synthetic).');
  check('TRUST-14: approval needs confirmation', await byId('trust-actions').getByRole('button', { name: 'Approve claim' }).isDisabled());
  await link('org360');
  check('TRUST-15: Organisation 360 opens', (await page.locator('main, body').first().innerText()).includes('Tanganyika Works Cooperative') && (await byId('operator-trust').count()) === 0);
  await openTrust();
  check('TRUST-16: returning resumes the claim', (await detailText()).includes('CLM-TANGANYIKA'));
  await reason('Delegation letter reference checked (synthetic).');
  await byId('trust-actions').getByRole('checkbox').check();
  await action('Approve claim');
  check('TRUST-17: existing claim command records the decision', /Approved/.test(await detailText()) && (await byId('trust-actions').count()) === 0);
  await link('claim-controls');
  check('TRUST-18: existing claim controls reachable', await byId('operator-existing-tools').isVisible());
  await openTrust();

  // 4. Credential integrity
  await tab('Credential integrity');
  await shot('06-credential-tab');
  await row('CRD-018');
  check('TRUST-19: credential concern shows issuer', (await detailText()).includes('Horizon Skills Institute'));
  check('TRUST-20: no issue or revoke control', (await byId('trust-detail').getByRole('button', { name: /issue credential|revoke/i }).count()) === 0);
  await reason('Ask the institution to confirm the award (synthetic).');
  await action('Refer to issuing institution');
  check('TRUST-21: referral recorded', /Referred/.test(await detailText()));

  // 5. Reports & disputes
  await tab('Reports & disputes');
  await shot('07-disputes-tab');
  await row('DSP-004');
  await reason('Reviewing the role dates with the organisation (synthetic).');
  await action('Start review');
  check('TRUST-22: review started', /Investigating/.test(await detailText()));
  await reason('Holder asked to correct the dates in their own record (synthetic).');
  await action('Record resolution');
  check('TRUST-23: resolution recorded and closed', /Resolved/.test(await detailText()) && (await byId('trust-actions').count()) === 0);
  await row('SUP-002');
  check('TRUST-24: internal history labelled', (await byId('trust-history').innerText()).includes('not sent to customers'));
  await link('case-SUP-002');
  check('TRUST-25: exact support case opens', (await byId('operator-existing-tools').innerText()).includes('SUP-002'));
  await openTrust();
  await reason('Noted during Trust review (synthetic).');
  await action('Add internal note');
  check('TRUST-26: note added to the same case', (await byId('trust-history').innerText()).includes('Noted during Trust review'));
  await link('account');
  check('TRUST-27: compact account summary opens', (await byId('operator-trust').count()) === 0 && (await page.locator('body').innerText()).includes('Aline'));
  await openTrust();

  // 6. Moderation
  await tab('Moderation');
  await shot('08-moderation-tab');
  await row('MOD-003');
  check('TRUST-28: reported posting shows public fields', await byId('trust-posting').isVisible());
  await link('partner360');
  check('TRUST-29: Partner 360 opens', (await byId('operator-trust').count()) === 0 && (await page.locator('body').innerText()).includes('Rift'));
  await openTrust();
  await reason('Referred to partner restriction review (synthetic).');
  await action('Record referral');
  check('TRUST-30: moderation referral recorded', /Referred/.test(await detailText()));
  await row('SUP-007');
  check('TRUST-31: appeal is the existing case', (await detailText()).includes('Account restriction appeal'));

  // 7. Needs attention (on Summary tab)
  await tab('Summary');
  await byId('trust-needs-attention').locator('button').first().click();
  await pause(400);
  check('TRUST-32: Needs attention opens the matter', await byId('trust-detail').isVisible());
  await tab('Summary');
  check('TRUST-33: resolved matters are not in Needs attention', (await byId('trust-attention-DSP-004').count()) === 0);

  // Persistence across reload
  await page.reload({ waitUntil: 'networkidle' });
  await pause(500);
  await openTrust();
  await tab('Reports & disputes');
  check('TRUST-34: prototype outcome persists', (await byId('trust-row-DSP-004').innerText()).includes('Resolved'));

  // French (fresh entry after reload ensures default landing tab is verified)
  await page.reload({ waitUntil: 'networkidle' });
  await pause(400);
  await setLang('FR');
  await openTrust();
  check('TRUST-35a: French default landing tab is Résumé',
    (await page.getByRole('tab', { name: 'Résumé' }).getAttribute('aria-selected')) === 'true' &&
    (await byId('trust-cards').isVisible()) &&
    (await byId('trust-needs-attention').isVisible()));
  const fr = await byId('operator-trust').innerText();
  check('TRUST-35: French workspace', /Confiance et sécurité/.test(fr) && /Résumé/.test(fr) && /À traiter/.test(fr) && /Signalements et litiges/.test(fr) && !/Needs attention|Pending verifications/.test(fr));
  await setLang('EN');

  // Roles
  await switchPersona('operator-commercial');
  await openTrust();
  check('TRUST-36: commercial sees Summary and Claims only',
    (await page.getByRole('tab', { name: /Verification|Credential|Reports|Moderation/ }).count()) === 0 &&
    (await page.getByRole('tab', { name: /Summary|Claims & authority/ }).count()) === 2 &&
    (await byId('trust-cards').locator('button').count()) === 1);
  check('TRUST-37: commercial sees no case data', !/SUP-|DSP-|MOD-|CRD-|VER-|INV-/.test(await byId('operator-trust').innerText()));
  await shot('09-commercial-restricted');
  await switchPersona('operator-support');
  await openTrust();
  await tab('Claims & authority');
  await page.getByLabel('Filter by status').selectOption('all');
  check('TRUST-38: support has no claim decision control', (await page.getByRole('button', { name: 'Approve claim' }).count()) === 0);

  // Mobile 390px
  await switchPersona('operator');
  await page.setViewportSize({ width: 390, height: 844 });
  await pause(400);
  await openTrust();
  const overflow = async () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('TRUST-39: no horizontal overflow at 390px', (await overflow()) <= 0, `${await overflow()}px`);
  await shot('10-mobile-summary');
  await tab('Moderation');
  await row('MOD-006');
  check('TRUST-40: mobile detail opens in view', await byId('trust-detail').isVisible() && (await overflow()) <= 0);
  await page.setViewportSize({ width: 1280, height: 900 });
  await openTrust();
  await tab('Reports & disputes');
  await row('SUP-002');
  await reason('SECRET-INTERNAL-NOTE');
  await action('Add internal note');
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('covouched_demo_state_v1')));
  const audit = JSON.stringify(stored.operatorOps?.audit ?? []);
  check('TRUST-41: internal note text is not copied to the audit trail', audit.includes('case:note') && !audit.includes('SECRET-INTERNAL-NOTE') && JSON.stringify(stored).includes('SECRET-INTERNAL-NOTE'));

  // Return journey after the open record stops existing (authority restored in the existing control).
  await openTrust();
  await tab('Claims & authority');
  await row('AUT-HORIZON-MARIAM');
  await link('claim-controls');
  await byId('operator-existing-tools').getByText('Horizon Skills Institute').first().click();
  await pause(300);
  await page.getByRole('button', { name: 'Activate authority' }).first().click();
  await page.getByLabel('Reason (required)').fill('Delegation renewed (synthetic).');
  await page.getByLabel('I confirm this representative authority change.').check();
  await page.getByRole('button', { name: 'Confirm authority change' }).click();
  await pause(350);
  await openTrust();
  check('TRUST-42: returning after the record closes shows the workspace, not a denial',
    (await byId('trust-worklist').isVisible()) && (await byId('trust-row-AUT-HORIZON-MARIAM').count()) === 0);
  check('TRUST-43: CORR-02 returning after record closes keeps the Claims & authority tab selected',
    (await page.getByRole('tab', { name: 'Claims & authority' }).getAttribute('aria-selected')) === 'true');

  // CORR-01 + UX-06: Escalation uses dedicated audit-reason field AND preserves unsaved internal note draft.
  await tab('Reports & disputes');
  await row('SUP-002');
  await byId('trust-case-note').fill('PRIVATE-DO-NOT-AUDIT-NOTE');
  const escalateBtn = page.getByRole('button', { name: 'Escalate', exact: true });
  const disabledWithoutEscReason = await escalateBtn.isDisabled();
  await byId('trust-escalation-reason').fill('Escalated for senior review.');
  await escalateBtn.click();
  await pause(300);
  const draftAfterEsc = await byId('trust-case-note').inputValue();
  const storedAfterEsc = await page.evaluate(() => JSON.parse(localStorage.getItem('covouched_demo_state_v1')));
  const auditAfterEsc = JSON.stringify(storedAfterEsc.operatorOps?.audit ?? []);
  check('TRUST-44: CORR-01/UX-06 escalation keeps note text out of audit and preserves draft note',
    disabledWithoutEscReason && draftAfterEsc === 'PRIVATE-DO-NOT-AUDIT-NOTE' && auditAfterEsc.includes('Escalated for senior review.') && !auditAfterEsc.includes('PRIVATE-DO-NOT-AUDIT-NOTE'));

  // CORR-03: Commercial Claims detail is read-only with zero decision/enforcement actions.
  await switchPersona('operator-commercial');
  await openTrust();
  await tab('Claims & authority');
  await row('CLM-TANGANYIKA');
  check('TRUST-45: CORR-03 commercial claim detail has no decision or case actions',
    (await page.getByRole('button', { name: /Approve claim|Decline claim|Add internal note|Escalate|Record resolution/ }).count()) === 0);
} catch (error) {
  failures.push(`exception: ${error.message}`);
  console.error(error);
}

check('TRUST-99: no console or page errors', errors.length === 0, errors.join(' | '));
await browser.close();
console.log(`\nSummary: ${passed} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
