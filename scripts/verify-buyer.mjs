/**
 * COU-WS-BUY-002 browser acceptance journeys A to K, and L for the CORR-001 submission policy, against a local production build.
 * This is new focused coverage; it is not the earlier, unavailable 80-check Buyer suite.
 *
 *   npm run build && npx vite preview --host 127.0.0.1 --port 4210 --strictPort
 *   PLAYWRIGHT_CORE=/path/to/node_modules/playwright-core node scripts/verify-buyer.mjs [screenshot-dir]
 *
 * Uses the installed Chrome and only on-screen controls. Synthetic data only.
 */
const { chromium } = await import(`${process.env.PLAYWRIGHT_CORE ?? 'playwright-core'}/index.mjs`);
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4210';
const SHOTS = process.argv[2];

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.setDefaultTimeout(Number(process.env.STEP_TIMEOUT_MS ?? 15000));
const errors = [];
page.on('console', (m) => m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.location().url) && errors.push(`${m.text()} @ ${m.location().url}`));
page.on('pageerror', (e) => errors.push(e.message));
page.on('requestfailed', (r) => !/fonts\.(googleapis|gstatic)/.test(r.url()) && errors.push(`request failed ${r.url()} ${r.failure()?.errorText}`));
page.on('dialog', (d) => d.accept());

let passed = 0;
const failures = [];
const check = (name, ok, detail = '') => {
  if (ok) passed++;
  else failures.push(name);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
};
const t = (id) => page.getByTestId(id);
const button = (name, scope = page) => scope.getByRole('button', { name, exact: typeof name === 'string' }).first();
const body = () => page.locator('body').innerText();
const main = () => page.locator('main').innerText();
const shot = async (name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true, timeout: 45000 }).catch(() => console.log(`screenshot skipped: ${name}`));
const controls = async () => {
  const select = page.locator('select').filter({ has: page.locator('option[value="bidder"]') }).first();
  if (!(await select.isVisible())) await button(/prototype controls|contrôles du prototype/i).click();
  return select;
};
const persona = async (id) => {
  await (await controls()).selectOption(id);
  await page.waitForTimeout(250);
};
const nav = async (label) => {
  await page.getByRole('navigation').getByRole('button', { name: new RegExp(`^${label}( ?\\d+)?$`) }).first().click();
  await page.waitForTimeout(150);
};
const step = async (name) => { await button(name).click(); await page.waitForTimeout(150); };
const tab = async (id) => { await t(`tab-${id}`).click(); await page.waitForTimeout(150); };
const person = (testId, id) => page.locator(`[data-testid="${testId}"][data-person="${id}"]`).first();
const figure = async (id) => Number((await t(`figure-${id}`).innerText()).match(/\d+\s*$/)?.[0]);
const overview = async () => { await nav('Overview'); await t('buyer-overview').waitFor(); };
const choose = async (match) => {
  const select = page.getByTestId('team-evaluation').locator('select').first();
  const value = await select.locator('option', { hasText: match }).first().getAttribute('value');
  await select.selectOption(value);
};

async function journey(name, run) {
  console.log(`\n== ${name}`);
  try {
    await run();
  } catch (e) {
    check(`${name}: journey completed`, false, e.message.split('\n').slice(0, 6).join(' '));
    await shot(`fail-${name.slice(0, 1)}`);
  }
}

const TITLE = 'Lake corridor design review';
const SIDE = ['Overview', 'Evaluations', 'Submitted Work Passports', 'Enquiries', 'Organisation', 'Workspace settings', 'Usage and billing'];

await page.goto(`${BASE}/#/sign-in`);
await page.waitForTimeout(800);
await button(/Diane Uwase/).click();
await page.waitForTimeout(500);

await journey('A overview, navigation and quick actions', async () => {
  await overview();
  const side = await page.getByRole('navigation').first().innerText();
  for (const label of SIDE) check(`navigation has ${label}`, side.includes(label));
  const text = await t('buyer-overview').innerText();
  for (const label of ['Active evaluations', 'Submissions received', 'Pending assessments', 'Completed evaluations', 'Items awaiting attention', 'Recent and ongoing evaluations', 'Upcoming submission deadlines', 'New evaluation']) check(`overview shows ${label}`, text.includes(label));
  await shot('01-overview');
  for (const [tool, opens] of [['requirements', 'tool-start'], ['passports', 'tool-panel'], ['evidence', 'tool-panel'], ['experts', 'tool-panel']]) {
    await t(`tool-${tool}`).click();
    check(`quick action ${tool} opens its workflow`, await t(opens).first().isVisible());
  }
  await t('tool-evidence').click();
  await t('tool-panel').locator('[data-testid^="tool-open-"]').first().click();
  check('evidence action lands on the evidence of one evaluation', await t('submitted-register').isVisible());
  await overview();
  await t('tool-experts').click();
  await t('tool-panel').locator('[data-testid^="tool-open-"]').first().click();
  check('assessment action lands on the matrix', (await main()).includes('Team Evaluation Matrix'));
});

await journey('B create an evaluation and its requirements', async () => {
  await overview();
  await t('new-evaluation').click();
  await page.getByLabel('Evaluation name (required)').fill(TITLE);
  await button('Synthetic TOR without weights').click();
  await button('Create and extract team requirements').click();
  await button('Approve and lock requirements').click();
  await page.waitForTimeout(300);
  check('requirements are locked', await button('3. Submissions').isEnabled());
  await step('5. Evaluation panel');
  const seat = async (name) => {
    const select = page.getByTestId('team-evaluation').locator('select').filter({ has: page.locator('option', { hasText: name }) }).first();
    await select.selectOption(await select.locator('option', { hasText: name }).first().getAttribute('value'));
    await button('Assign').click();
  };
  if (!(await button('I have no conflict').count())) await seat('Diane');
  await button('I have no conflict').click();
  check('panel declaration recorded', (await main()).includes('o conflict'));
});

await journey('C proposed team submitted through coVouched', async () => {
  await step('3. Submissions');
  await t('toggle-receiving').click();
  check('buyer opens the evaluation for submissions', (await t('submissions-panel').innerText()).includes('Submissions open'));
  await persona('bidder');
  await nav('Assignments & bids');
  await t('filter-new').click();
  await t('linkable').locator('li', { hasText: TITLE }).getByRole('button', { name: 'Prepare a team' }).click();
  await t('discovery').waitFor().catch(() => {});
  await tab('discovery');
  await t('find-matches').click();
  await button('Add to shortlist', person('candidate', 'olivier')).click();
  await tab('shortlist');
  await button('Evaluate').click();
  await tab('team');
  await button(/^(Approach|Ask again or for more)$/, person('ranked', 'olivier')).click();
  await t('request-form').locator('textarea').fill('PRIVATE-NOTE: join our bid?');
  await button('Send request').click();
  await persona('olivier');
  await nav('Requests').catch(async () => button(/Requests/).click());
  await button(/Accept/).click();
  await persona('bidder');
  await nav('Assignments & bids');
  await t('filter-active').click().catch(() => {});
  await button('Open assignment', t('assignment-row').filter({ hasText: TITLE })).click();
  await tab('team');
  await button('Confirm as team member', person('ranked', 'olivier')).click();
  await tab('reports');
  await t('prepare-submission').click();
  const linked = t('linked-submission');
  await linked.getByRole('checkbox').last().check();
  await button(/Submit/, linked).click();
  check('the firm submits its authorised snapshot', (await linked.innerText()).includes('submitted'));
  await persona('buyer');
  await nav('Evaluations');
  await choose(TITLE);
  await step('3. Submissions');
  check('buyer receives it, marked as submitted through coVouched', (await t('submissions-panel').innerText()).includes('Submitted through coVouched'));
  check('buyer sees no private bidder material', !(await body()).includes('PRIVATE-NOTE'));
});

await journey('D externally received submission from CVs', async () => {
  const intake = t('external-intake');
  await intake.locator('summary').click();
  await intake.locator('input[name="bidderName"]').fill('Rusizi Consult');
  await t('sample-comms').click();
  await t('add-expert').click();
  check('CV is extracted for review', (await t('extracted-expert').innerText()).includes('Claire Niyonsaba'));
  await t('record-submission').click();
  const panel = await t('submissions-panel').innerText();
  check('external submission is listed with its origin', panel.includes('Rusizi Consult (external)') && panel.includes('Received outside coVouched'));
  check('both routes are in the same evaluation', (await t('submission-row').count()) === 2, String(await t('submission-row').count()));
  await shot('02-submissions');
});

await journey('E submitted records and evidence', async () => {
  await nav('Submitted Work Passports');
  const register = t('submitted-register');
  await register.locator('select[name="assignment"]').selectOption({ label: await register.locator('select[name="assignment"] option', { hasText: TITLE }).innerText() });
  check('register lists both proposals', (await t('register-row').count()) === 2, String(await t('register-row').count()));
  const all = await register.innerText();
  check('CV record and Work Passport are distinguished', all.includes('Extracted CV record') && all.includes('Work Passport'));
  check('provenance is shown', all.includes('Rusizi Consult (external)') && all.includes('Received outside coVouched') && all.includes('Submitted through coVouched'));
  await register.locator('select[name="bidder"]').selectOption('Rusizi Consult (external)');
  check('filter by bidding organisation', (await t('register-row').count()) === 1);
  await register.locator('select[name="bidder"]').selectOption('');
  await register.locator('select[name="standing"]').selectOption('cv');
  check('filter by record kind', (await t('register-row').count()) === 1 && (await t('register-row').innerText()).includes('Claire'));
  await register.locator('select[name="standing"]').selectOption('');
  await register.locator('input[name="text"]').fill('zzz');
  check('search with no match says so', (await register.innerText()).includes('No submitted record matches'));
  await register.locator('input[name="text"]').fill('');
  await t('register-row').filter({ hasText: 'Claire' }).locator('summary').click();
  check('evidence is listed as declared, not confirmed', (await t('register-row').filter({ hasText: 'Claire' }).innerText()).includes('declared, not confirmed'));
  await shot('03-register');
});

await journey('F clarification and simulated response', async () => {
  await nav('Enquiries');
  const form = t('new-enquiry');
  const select = form.locator('select[name="target"]');
  const value = await select.locator('option', { hasText: 'Claire' }).first().getAttribute('value');
  await select.selectOption(value);
  await form.locator('textarea[name="question"]').fill('Please send the degree certificate.');
  await button('Send request', form).click();
  const row = t('enquiry-row').filter({ hasText: 'degree certificate' });
  check('request is outstanding and linked', (await row.innerText()).includes('Awaiting response') && (await row.innerText()).includes('Rusizi Consult'));
  await row.locator('input[name="external-response"]').fill('Certificate copy received by email.');
  await button('Record response', row).click();
  check('response is shown as recorded by an officer', (await row.innerText()).includes('Response recorded by an officer'));
  await shot('04-enquiries');
  await overview();
  check('response to review appears on the overview', (await t('attention').innerText()).includes('Response to review'));
});

await journey('G assessment of proposed candidates', async () => {
  await nav('Evaluations');
  await choose(TITLE);
  await step('6. Assessment');
  const picker = page.getByTestId('team-evaluation').locator('select').nth(1);
  const external = await picker.locator('option', { hasText: 'Rusizi' }).first().getAttribute('value');
  await picker.selectOption(external);
  await button(/View details: Claire/).click();
  await button(/^Evaluate Claire/).click();
  await page.waitForTimeout(300);
  check('external expert is assessed in the shared matrix', !(await main()).includes('have no current assessment'));
  await shot('05-assessment');
});

await journey('H compare and report', async () => {
  await step('7. Compare submissions');
  const table = await t('compare-submissions').innerText();
  check('competing submissions side by side', table.includes('Rusizi Consult (external)') && table.includes('Submitted through coVouched') && table.includes('Received outside coVouched'));
  check('no ranking', table.includes('Nothing is ranked'));
  await shot('06-compare');
  await t('compare-to-report').click();
  const picker = t('report-audit').locator('select').first();
  await picker.selectOption(await picker.locator('option', { hasText: 'Rusizi' }).first().getAttribute('value'));
  await button('Preview report').click();
  const report = await t('report-preview').innerText();
  check('report names the external submission', report.includes('Rusizi Consult (external)'));
  await shot('07-report');
});

await journey('I limited-permission member', async () => {
  await persona('buyer-evaluator');
  await overview();
  check('no create action', (await t('new-evaluation').count()) === 0);
  await t('tool-passports').click();
  check('intake tool explains the refusal', (await t('tool-panel').innerText()).includes('does not include'));
  await t('tool-requirements').click();
  check('requirements tool explains the refusal', (await t('tool-panel').innerText()).includes('does not include'));
  check('evaluations without a seat are not listed', !(await t('buyer-overview').innerText()).includes(TITLE));
  await nav('Submitted Work Passports');
  check('register hides evaluations without a seat', !(await t('submitted-register').innerText()).includes('Claire'));
  await nav('Enquiries');
  check('enquiries hide them too', !(await t('buyer-enquiries').innerText()).includes('degree certificate'));
  await shot('08-limited');
  await persona('bidder');
  check('a bidding firm has no buyer pages', !(await page.getByRole('navigation').first().innerText()).includes('Submitted Work Passports'));
  await persona('buyer');
});

await journey('J French and mobile', async () => {
  await overview();
  await button(/^FR$/).click().catch(async () => { await controls(); await button(/^FR$|Français/).click(); });
  await page.waitForTimeout(300);
  const fr = await t('buyer-overview').innerText();
  for (const label of ['Évaluations en cours', 'Offres reçues', 'Outils d’évaluation', 'À traiter', 'Nouvelle évaluation']) check(`French overview: ${label}`, fr.includes(label));
  await shot('09-overview-fr');
  await nav('Passeports soumis');
  check('French register', (await t('submitted-register').innerText()).includes('Dossier extrait d’un CV'));
  await shot('10-register-fr');
  await nav('Demandes');
  check('French enquiries', (await t('buyer-enquiries').innerText()).includes('Réponse saisie par un agent'));
  await nav('Évaluations');
  await choose(TITLE);
  await step('7. Comparer les offres');
  check('French comparison', (await t('compare-submissions').innerText()).includes('Reçue hors de coVouched'));
  await shot('11-compare-fr');
  await page.setViewportSize({ width: 390, height: 844 });
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check('mobile comparison fits', !(await wide()));
  await step('3. Offres');
  check('mobile submissions fit', !(await wide()));
  await shot('12-submissions-mobile-fr');
  await page.setViewportSize({ width: 1280, height: 900 });
});

await journey('K other workspaces keep their navigation', async () => {
  await (await controls()).selectOption('bidder');
  await page.waitForTimeout(300);
  await button(/^EN$/).click().catch(async () => { await controls(); await button(/^EN$|English/).click(); });
  const bidder = await page.getByRole('navigation').first().innerText();
  check('bidder navigation unchanged', ['Assignments & bids', 'Discover', 'Saved Work Passports', 'Enquiries'].every((l) => bidder.includes(l)));
});

await journey('L submission availability, closure and a formal procedure', async () => {
  const FORMAL = 'Formal road audit';
  const status = () => t('submissions-panel').getByTestId('submission-status').innerText();
  const buyerSubmissions = async () => { await persona('buyer'); await nav('Evaluations'); await choose(FORMAL); await step('3. Submissions'); };
  const firmSubmission = async () => {
    await persona('bidder');
    await nav('Assignments & bids');
    await t('filter-active').click().catch(() => {});
    await button('Open assignment', t('assignment-row').filter({ hasText: FORMAL })).click();
    await tab('reports');
  };
  const addExternal = async (name) => {
    const intake = t('external-intake');
    if (!(await intake.locator('input[name="bidderName"]').isVisible())) await intake.locator('summary').click();
    await intake.locator('input[name="bidderName"]').fill(name);
    await t('sample-comms').click();
    await t('add-expert').click();
    await t('record-submission').click();
    await page.waitForTimeout(200);
  };
  const assess = async () => {
    await step('6. Assessment');
    const picker = page.getByTestId('team-evaluation').locator('select').filter({ has: page.locator('option', { hasText: 'Ituri' }) });
    if (await picker.count()) await picker.first().selectOption(await picker.first().locator('option', { hasText: 'Ituri' }).first().getAttribute('value'));
    await button(/View details: Claire/).click();
    await button(/^Evaluate Claire/).click();
    await page.waitForTimeout(300);
  };

  await persona('buyer');
  await overview();
  await t('new-evaluation').click();
  await page.getByLabel('Evaluation name (required)').fill(FORMAL);
  await button('Synthetic TOR without weights').click();
  await button('Create and extract team requirements').click();
  await button('Approve and lock requirements').click();
  await page.waitForTimeout(300);
  await step('5. Evaluation panel');
  if (!(await button('I have no conflict').count())) {
    const select = page.getByTestId('team-evaluation').locator('select').filter({ has: page.locator('option', { hasText: 'Diane' }) }).first();
    await select.selectOption(await select.locator('option', { hasText: 'Diane' }).first().getAttribute('value'));
    await button('Assign').click();
  }
  await button('I have no conflict').click();
  await step('3. Submissions');
  check('a new evaluation reads as not yet open', (await status()).includes('not yet open'));
  const terms = t('submission-terms');
  await terms.locator('input[name="deadline"]').fill('2027-03-31');
  await terms.locator('input[name="assessAfterClose"]').check();
  await t('save-terms').click();
  check('the deadline and formal rule are published', (await status()).includes('2027-03-31') && await t('formal-rule').isVisible());
  await t('toggle-receiving').click();
  check('open status is shown and the terms are fixed', (await status()).includes('Submissions open') && (await t('submission-terms').count()) === 0);

  await persona('bidder');
  await nav('Assignments & bids');
  await t('filter-new').click();
  const offer = t('linkable').locator('li', { hasText: FORMAL });
  check('the firm sees it is open before taking it up', (await offer.innerText()).includes('Submissions open'));
  await offer.getByRole('button', { name: 'Prepare a team' }).click();
  await tab('reports');
  check('the firm sees the same status and deadline', /Submissions open · Submission deadline : 2027-03-31/.test(await t('linked-submission').getByTestId('submission-status').innerText()));

  await buyerSubmissions();
  await addExternal('Ituri Partners');
  await assess();
  check('formal assessment is unavailable while submissions are open', (await body()).includes('assessment starts only after submissions close'));
  await step('3. Submissions');
  await t('toggle-receiving').click();
  check('the buyer sees submissions closed', (await status()).includes('Submissions closed'));

  await firmSubmission();
  const linked = t('linked-submission');
  check('the firm sees closed before trying', (await linked.getByTestId('submission-status').innerText()).includes('Submissions closed'));
  await linked.getByRole('checkbox').last().check();
  check('the firm cannot submit after closure', await button(/Submit authorised/, linked).isDisabled());

  await buyerSubmissions();
  await addExternal('Kivu Advisory');
  check('a timely external submission is still recorded after closure', (await t('submissions-panel').innerText()).includes('Kivu Advisory (external)'));
  check('receipt and recording dates are both shown', /received \d{4}-\d{2}-\d{2}.*recorded \d{4}-\d{2}-\d{2}/.test(await t('submission-row').last().innerText()));
  await shot('13-closed-formal');
  await assess();
  check('formal assessment is available once closed', !(await body()).includes('assessment starts only after submissions close') && (await main()).includes('Claire'));
  await persona('buyer-evaluator');
  check('a limited member has no status or terms controls', (await t('toggle-receiving').count()) === 0 && (await t('submission-terms').count()) === 0);
  await persona('buyer');
});

check('no console, page or network errors', errors.length === 0, errors.slice(0, 3).join(' | '));
console.log(`\n${passed} passed, ${failures.length} failed`);
await browser.close();
process.exit(failures.length ? 1 : 0);
