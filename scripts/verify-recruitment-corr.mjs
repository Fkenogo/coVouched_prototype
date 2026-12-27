/**
 * COU-WS-REC-001-CORR-001 browser journeys against a local production build.
 *
 *   npm run build && npx vite preview --host 127.0.0.1 --port 4194 --strictPort
 *   PLAYWRIGHT_CORE=/path/to/node_modules/playwright-core node scripts/verify-recruitment-corr.mjs [screenshot-dir]
 *
 * Uses the installed Chrome and only on-screen controls. Synthetic data only.
 */
const { chromium } = await import(`${process.env.PLAYWRIGHT_CORE ?? 'playwright-core'}/index.mjs`);
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4194';
const SHOTS = process.argv[2];
const STEP_MS = Number(process.env.STEP_TIMEOUT_MS ?? 6000);
const DANIEL = 'member-mem-northfield-daniel';

const browser = await chromium.launch({ channel: 'chrome' });
let passed = 0;
const failures = [];
const errors = [];
const check = (name, ok, detail = '') => {
  if (ok) passed++;
  else failures.push(name);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
};

let page;
/** Each journey starts from a fresh browser profile, signed in as the agency administrator. */
async function journey(name, run) {
  console.log(`\n== ${name}`);
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  page = await context.newPage();
  page.setDefaultTimeout(STEP_MS);
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  try {
    await page.goto(`${BASE}/#/sign-in`);
    await button(/Sarah Namukasa/).click();
    await page.waitForTimeout(400);
    await run();
  } catch (e) {
    check(`${name}: journey completed`, false, e.message.split('\n').slice(0, 5).join(' '));
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/fail-${name.slice(0, 1)}.png`, fullPage: true }).catch(() => {});
  }
  await context.close();
}

const t = (id) => page.getByTestId(id);
const button = (name, scope = page) => scope.getByRole('button', { name, exact: typeof name === 'string' }).first();
const body = () => page.locator('body').innerText();
const text = async (id) => t(id).first().innerText();
const shot = async (name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true }).catch((e) => console.log(`screenshot ${name} skipped: ${e.message.split('\n')[0]}`));
const pause = () => page.waitForTimeout(250);
const persona = async (id) => {
  const select = page.locator('select').filter({ has: page.locator('option[value="bidder"]') }).first();
  if (!(await select.isVisible())) await button(/prototype controls/i).click();
  await select.selectOption(id);
  await pause();
};
const nav = async (label) => {
  await page.getByRole('navigation').getByRole('button', { name: new RegExp(`^${label}( ?\\(?\\d+\\)?)?$`) }).first().click();
  await pause();
};
const tab = async (id) => { await t(`tab-${id}`).click(); await pause(); };
const person = (testId, id) => page.locator(`[data-testid="${testId}"][data-person="${id}"]`).first();

/** The administrator gives Daniel exactly these permissions on screen, then Daniel signs in. */
const delegate = async (...permissions) => {
  await persona('agency-admin');
  await nav('Organisation');
  await t(DANIEL).locator('[data-edit-access]').click();
  const boxes = t('access-editor').locator('input[data-permission]');
  for (let i = 0; i < (await boxes.count()); i++) {
    const box = boxes.nth(i);
    await box.setChecked(permissions.includes(await box.getAttribute('data-permission')));
  }
  await button('Save access', t('access-editor')).click();
  await pause();
  await persona('daniel');
};
const openAssignment = async (title) => {
  await nav('Recruitment assignments');
  await button('Open assignment', t('assignment-row').filter({ hasText: title })).click();
  await pause();
};
const newAssignment = async (title) => {
  await nav('Recruitment assignments');
  await t('filter-new').click();
  const form = t('new-assignment');
  await form.locator('input[name="title"]').fill(title);
  await form.getByRole('combobox').first().fill('Lakeshore Health Trust');
  await form.locator('input[name="deadline"]').fill('2027-03-01');
  await button('Create assignment').click();
  await t('tor-intake').waitFor();
};
const importRows = async (...rows) => {
  await nav('Talent database');
  await t('open-bulk').click();
  await page.locator('textarea[name="csv"]').fill(['name,email,phone,headline,country,city,skills', ...rows].join('\n'));
  await t('import-database').click();
  await t('batch').first().waitFor();
};
const draft = (needle) => t('draft-row').filter({ hasText: needle });
const invite = async (needle) => {
  await t('view-drafts').click();
  await draft(needle).locator('input[type="checkbox"]').check();
  await t('invite-selected').click();
  await t('view-invitations').click();
  return (await t('claim-row').filter({ hasText: needle }).innerText()).match(/CLM-\d{4}-[A-Z0-9]+/)[0];
};

// ---------- Claiming with an existing account ----------

const claimAs = async (reference) => {
  await persona('esther');
  await nav('Recruitment Agencies');
  await t('agency-claim').locator('input[name="claimReference"]').fill(reference);
  await t('review-claim').click();
};

await journey('A claim with an existing account', async () => {
  await importRows('Esther Synthetic,esther@example.com,,Accountant,Uganda,Kampala,Accounting');
  const reference = await invite('Esther Synthetic');
  await persona('aline');
  await nav('Recruitment Agencies');
  await t('agency-claim').locator('input[name="claimReference"]').fill(reference);
  await t('review-claim').click();
  check('another account cannot preview the claim', (await t('claim-preview').count()) === 0);
  await claimAs(reference);
  check('the matching account previews the draft', (await text('claim-preview')).includes('Northfield'));
  await shot('corr-01-claim-preview');
  await t('claim-with-account').click();
  await pause();
  check('claim raises a representation request, not an acceptance', (await t('my-request').count()) >= 1 && (await t('my-agency').count()) === 0);
  await t('decline-representation').first().click();
  await pause();
  check('representation can be declined after claiming', (await t('my-agency').count()) === 0 && (await t('my-request').count()) === 0);
  await shot('corr-02-claimed-declined-representation');
});

await journey('B decline a claim with an existing account', async () => {
  await importRows('Esther Synthetic,esther@example.com,,Accountant,Uganda,Kampala,Accounting');
  const reference = await invite('Esther Synthetic');
  await claimAs(reference);
  await t('decline-claim').click();
  await pause();
  check('declining raises no representation request', (await t('my-request').count()) === 0);
  await persona('agency-admin');
  await nav('Talent database');
  await t('view-drafts').click();
  check('the declined draft keeps no personal details', !(await text('imported-drafts')).includes('Esther Synthetic') && (await text('imported-drafts')).includes('data removed'));
  await t('view-history').click();
  check('import history forgets the declined person', !(await text('import-history')).includes('Esther Synthetic'));
});

// ---------- Namesakes ----------

await journey('C namesakes stay independent', async () => {
  const rows = ['Sam Lee,sam.a@example.com,,Nurse,Uganda,Kampala,Nursing', 'Sam Lee,sam.b@example.com,,Engineer,Uganda,Kampala,Civil', 'Sam Lee,,,Driver,Uganda,Kampala,Driving'];
  await importRows(...rows);
  const status = async () => t('batch-item').evaluateAll((els) => els.map((e) => e.getAttribute('data-status')));
  check('two namesakes import and the unnamed-email row waits', JSON.stringify(await status()) === '["imported","imported","possible_duplicate"]', JSON.stringify(await status()));
  check('the waiting row says why', (await text('import-history')).includes('Same name as a draft you hold'));
  await shot('corr-03-namesakes-imported');
  await t('view-drafts').click();
  check('the two drafts are told apart by email', (await draft('sam.a@example.com').count()) === 1 && (await draft('sam.b@example.com').count()) === 1);
  await button('Delete', draft('sam.a@example.com')).click();
  await pause();
  check('deleting one leaves the other', (await draft('sam.a@example.com').count()) === 0 && (await draft('sam.b@example.com').count()) === 1);
  await t('view-history').click();
  const items = await t('batch-item').allInnerTexts();
  check('only the deleted record is erased from history', !items[0].includes('Sam Lee') && items[1].includes('Sam Lee') && items[2].includes('Sam Lee'), JSON.stringify(items));
  await shot('corr-04-namesake-deleted');
  await button('Different person: keep draft').click();
  await pause();
  check('the waiting namesake can be kept separately', (await status())[2] === 'imported');
  const reference = await invite('sam.b@example.com');
  await persona('visitor');
  await page.goto(`${BASE}/#/sign-in`);
  await t('claim-cv').locator('summary').click();
  await t('claim-cv').locator('input[name="claimReference"]').fill(reference);
  await t('claim-cv').locator('input[name="claimEmail"]').fill('sam.b@example.com');
  await button('Review the information', t('claim-cv')).click();
  await t('claim-decline').click();
  await pause();
  await page.goto(`${BASE}/#/sign-in`);
  await button(/Sarah Namukasa/).click();
  await nav('Talent database');
  await t('view-drafts').click();
  check('declining one namesake leaves the third', (await draft('Driver').count()) === 1 && (await draft('sam.b@example.com').count()) === 0);
});

// ---------- Delegated responsibilities ----------

await journey('D delegated requirements', async () => {
  await newAssignment('Programme officer');
  await delegate('tor.manage', 'rubric.edit');
  await openAssignment('Programme officer');
  await tab('requirements');
  await t('sample-tor-no-weights').click();
  await button('Extract team requirements').click();
  await pause();
  check('editor extracts requirements without managing assignments', (await t('requirements-approve-readonly').count()) === 1);
  await shot('corr-05-delegated-editor');
  await delegate('rubric.approve');
  await openAssignment('Programme officer');
  await tab('requirements');
  check('approver is not view-only', (await t('view-only').count()) === 0);
  await button('Approve and lock requirements').click();
  await pause();
  check('approver locks requirements without managing assignments', !(await body()).includes('institutional_permission') && (await button('Approve and lock requirements').count()) === 0);
  await tab('discovery');
  check('the approval opens discovery', !(await body()).includes('Approve the job requirements first'));
  await shot('corr-06-delegated-approver');
});

await journey('E delegated reports', async () => {
  await nav('Talent database');
  await t('view-history').click();
  await t('load-recruitment-example').click();
  await pause();
  const title = async () => { await nav('Recruitment assignments'); return t('assignment-row').filter({ hasText: 'Lakeshore' }).first(); };
  const open = async () => { await button('Open assignment', await title()).click(); await tab('reports'); };
  await delegate('report.create');
  await open();
  check('author may prepare a report', (await t('make-report-internal').count()) === 1);
  check('author is told reading is separate', (await text('reports')).includes('does not include reading reports'));
  await t('make-report-internal').click();
  await pause();
  check('report prepared without any other permission', (await body()).includes('Report prepared'));
  await shot('corr-07-report-author');
  await delegate('reports.view');
  await open();
  check('reader sees the report and no create button', (await text('reports')).includes('Internal assessment') && (await t('make-report-internal').count()) === 0);
  check('reader has no export control', (await t('reports').getByRole('button', { name: 'Export' }).count()) === 0);
  await shot('corr-08-report-reader');
});

await journey('E2 delegated panel management', async () => {
  await nav('Talent database');
  await t('view-history').click();
  await t('load-recruitment-example').click();
  await pause();
  await delegate('panel.manage');
  await nav('Recruitment assignments');
  await button('Open assignment', t('assignment-row').filter({ hasText: 'Lakeshore' })).click();
  await tab('reports');
  const panel = t('reviewer-panel');
  const select = panel.getByLabel('Add a reviewer');
  const names = await select.locator('option').allInnerTexts();
  check('panel manager can add others, not themselves', names.includes('Sarah Namukasa') && !names.includes('Daniel Okello'), JSON.stringify(names));
  await select.selectOption({ label: 'Sarah Namukasa' });
  await button('Assign', panel).click();
  await pause();
  check('reviewer assigned without managing assignments', (await panel.innerText()).includes('Declaration pending'));
  await shot('corr-08b-panel');
  await delegate('reports.view');
  await nav('Recruitment assignments');
  await button('Open assignment', t('assignment-row').filter({ hasText: 'Lakeshore' })).click();
  await tab('reports');
  check('no panel controls without panel management', (await t('reviewer-panel').count()) === 0);
});

await journey('F restricted member', async () => {
  await delegate('reports.view');
  await nav('Talent database');
  check('no intake controls', (await t('open-bulk').count()) === 0 && (await t('open-cv').count()) === 0 && (await t('no-intake').count()) === 1);
  await nav('Recruitment assignments');
  check('no assignment creation', (await t('filter-new').count()) === 0 || (await t('new-assignment').count()) === 0);
  await t('earlier-records').click();
  check('no earlier onboarding or invitation tabs', (await t('earlier-onboarding').count()) === 0 && (await t('earlier-invitations').count()) === 0);
  await nav('Organisation');
  check('no member administration', (await t(DANIEL).count()) === 0 && (await t('invitations').count()) === 0);
  await shot('corr-09-restricted');
});

// ---------- One complete assignment ----------

await journey('G assignment to client report, then withdrawal', async () => {
  const title = 'Communications officer';
  await newAssignment(title);
  await t('sample-tor-no-weights').click();
  await button('Extract team requirements').click();
  await shot('flow-01-requirements');
  await button('Approve and lock requirements').click();
  await pause();
  await tab('discovery');
  await t('find-matches').click();
  await pause();
  await shot('flow-02-discovery');
  await person('candidate', 'aline').getByRole('button', { name: 'Add to shortlist' }).click();
  await tab('shortlist');
  await shot('flow-03-shortlist');
  await button('Evaluate').click();
  await tab('evaluation');
  check('evaluation recorded', (await body()).includes('Aline'));
  await shot('flow-04-evaluation');
  await tab('diligence');
  check('due diligence shown', (await person('diligence-candidate', 'aline').innerText()).includes('Verified work experience'));
  await shot('flow-05-due-diligence');
  await tab('recommended');
  const card = () => person('recommend-candidate', 'aline');
  await card().getByTestId('ask-permission').click();
  await card().getByTestId('recommend').click();
  await tab('reports');
  await t('make-client-report').click();
  await pause();
  check('nothing is reported before consent', (await text('client-reports')).includes('permitted presentation'));
  await persona('aline');
  await nav('Recruitment Agencies');
  await t('grant-presentation').click();
  await shot('flow-06-consent');
  await persona('agency-admin');
  await openAssignment(title);
  await tab('recommended');
  check('recommendation listed', (await text('final-list')).includes('Aline'));
  await shot('flow-07-recommendation');
  await tab('reports');
  await t('make-client-report').click();
  await button('Open', t('client-reports')).click();
  check('client report names the consenting candidate', (await text('client-report-content')).includes('Aline'));
  await t('share-client').click();
  await pause();
  check('sharing recorded', (await text('client-reports')).includes('Shared with client'));
  await shot('flow-08-client-report');
  await persona('aline');
  await nav('Recruitment Agencies');
  await button('Withdraw permission').click();
  await pause();
  await persona('agency-admin');
  await openAssignment(title);
  await tab('reports');
  await button('Open', t('client-reports')).click();
  check('withdrawn report contents are withheld', (await t('client-report-content').count()) === 0 && (await text('client-reports')).includes('withheld'));
  await t('share-client').click();
  await pause();
  const after = await text('client-reports');
  check('sharing the old report again is refused', !after.includes('recorded (simulated)') && !(await body()).includes('Sharing with Lakeshore Health Trust recorded'));
  await t('make-client-report').click();
  await pause();
  check('no new report presents the withdrawn candidate', (await text('client-reports')).includes('permitted presentation'));
  await shot('flow-09-after-withdrawal');
});

// ---------- Mobile ----------

await journey('H mobile notification count and navigation', async () => {
  await persona('aline');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  check('the closed menu button shows the count', await t('menu-agency-count').isVisible());
  await shot('corr-10a-mobile-header');
  await page.locator('header button[aria-expanded]').last().click();
  const entry = page.getByRole('button', { name: /^Recruitment Agencies \(\d+\)$/ }).first();
  check('mobile menu shows the agency alert count', await entry.isVisible());
  await shot('corr-10-mobile-menu');
  await entry.click();
  await pause();
  check('the entry opens Recruitment Agencies', (await t('my-agencies').count()) === 1);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('no sideways scroll', over <= 1, `${over}px`);
  await shot('corr-11-mobile-agencies');
});

// ---------- Buyer: targeted checks of the shared screens changed here (not the earlier 80-check suite) ----------

await journey('I Buyer shared screens', async () => {
  await persona('buyer');
  await nav('Evaluations');
  const step = async (name) => { await button(name).click(); await pause(); };
  await step('2. Team requirements');
  check('Buyer requirements step is not view-only', (await t('view-only').count()) === 0);
  await step('3. Proposed team');
  check('Buyer team step is not view-only', (await t('view-only').count()) === 0);
  await step('4. Evaluation matrix');
  check('Buyer matrix shows the walkthrough candidates', (await t('team-evaluation').innerText()).includes('Olivier Ndikumana') && (await t('matrix-table').count()) >= 1);
  await shot('buyer-01-matrix');
  await step('Report and Audit');
  check('Buyer report and audit renders', (await t('report-audit').count()) === 1);
  await shot('buyer-02-report');
});

check('no console or page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
console.log(`\n${passed} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
