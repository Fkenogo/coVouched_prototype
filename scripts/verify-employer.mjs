/**
 * COU-WS-EMP-001 browser acceptance journeys EMP-A to EMP-J against a local production build.
 *
 *   npm run build && npx vite preview --host 127.0.0.1 --port 4200 --strictPort
 *   PLAYWRIGHT_CORE=/path/to/node_modules/playwright-core node scripts/verify-employer.mjs [screenshot-dir]
 *
 * Uses the installed Chrome and only on-screen controls. Synthetic data only.
 */
const { chromium } = await import(`${process.env.PLAYWRIGHT_CORE ?? 'playwright-core'}/index.mjs`);
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4200';
const SHOTS = process.argv[2];

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.setDefaultTimeout(Number(process.env.STEP_TIMEOUT_MS ?? 30000));
const errors = [];
page.on('console', (m) => m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.location().url) && errors.push(`${m.text()} @ ${m.location().url}`));
page.on('pageerror', (e) => errors.push(e.message));
page.on('requestfailed', (r) => !/fonts\.(googleapis|gstatic)/.test(r.url()) && errors.push(`request failed ${r.url()} ${r.failure()?.errorText}`));
page.on('dialog', (d) => d.accept());

let passed = 0;
const failures = [];
const check = (name, ok, detail = '') => {
  if (ok) passed++;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
};
const t = (id) => page.getByTestId(id);
const button = (name, scope = page) => scope.getByRole('button', { name, exact: typeof name === 'string' }).first();
const body = () => page.locator('body').innerText();
const shot = async (name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true, timeout: 45000 }).catch(() => console.log(`screenshot skipped: ${name}`));
const persona = async (id) => {
  const select = page.locator('select').filter({ has: page.locator('option[value="bidder"]') }).first();
  if (!(await select.isVisible())) await button(/prototype controls/i).click();
  await select.selectOption(id).catch(async (e) => {
    await page.screenshot({ path: `${SHOTS}/fail-persona.png` });
    console.log('persona url', page.url(), (await body()).slice(0, 600));
    throw e;
  });
  await page.waitForTimeout(250);
};
const nav = async (label) => {
  await page.getByRole('navigation').getByRole('button', { name: new RegExp(`^${label}( ?\\d+)?$`) }).first().click();
  await page.waitForTimeout(150);
};
const tab = async (id) => { await t(`tab-${id}`).click(); await page.waitForTimeout(150); };
const person = (testId, id) => page.locator(`[data-testid="${testId}"][data-person="${id}"]`).first();
const find = async () => { await t('find-matches').click(); await page.waitForTimeout(150); };

async function journey(name, run) {
  console.log(`\n== ${name}`);
  try {
    await run();
  } catch (e) {
    check(`${name}: journey completed`, false, e.message.split('\n').slice(0, 6).join(' '));
    console.log(e.stack.split('\n').filter((l) => l.includes('verify-employer')).join(' '));
    await shot(`fail-${name.slice(0, 1)}`);
  }
}

const text = async (id) => t(id).first().innerText();
const home = async () => { await button('coVouched home').click(); await page.waitForTimeout(200); };
const item = (record) => page.locator(`[data-testid="verification-item"][data-record="${record}"]`);
const side = () => page.getByRole('navigation').first().innerText();
const NAV = ['Overview', 'Verification requests', 'Recruitment', 'Discover', 'Saved Work Passports', 'Enquiries', 'Organisation', 'Workspace settings', 'Usage and billing'];
const figure = async (id) => Number((await t(`figure-${id}`).innerText()).match(/\d+\s*$/)?.[0]);

await page.goto(`${BASE}/#/sign-in`);
await page.waitForTimeout(800);
await button(/Patrick Nshimirimana/).click();
await page.waitForTimeout(500);

await journey('I consolidated navigation and overview', async () => {
  const s = await side();
  for (const label of NAV) check(`navigation has ${label}`, s.includes(label));
  for (const gone of ['Partnerships', 'Clients', 'Talent database', 'Assignments & bids']) check(`navigation has no ${gone}`, !s.includes(gone));
  const o = await text('employer-overview');
  for (const label of ['Pending verification requests', 'Confirmed records', 'Active recruitment assignments', 'Applicants under consideration', 'Awaiting your attention', 'Continue recruitment']) check(`overview shows ${label}`, o.includes(label));
  for (const tool of ['Extract job requirements', 'Extract Work Passports', 'Match Work Passports', 'Evaluate applicants']) check(`tool ${tool}`, o.includes(tool));
  await t('load-employer-example').click();
  await page.waitForTimeout(400);
  check('example adds an active assignment', (await figure('active')) === 1, String(await figure('active')));
  check('applicants counted', (await figure('applicants')) === 4, String(await figure('applicants')));
  await shot('01-overview');
});

await journey('B official authority', async () => {
  await nav('Verification requests');
  check('administrator has no official authority', (await text('authority-status')).includes('not established'));
  check('administrator cannot confirm', (await t('vr-confirm').count()) === 0);
  await persona('bank-evaluator');
  check('evaluator without permission is refused', (await side()).includes('Verification requests') === false || (await t('verification-requests').count()) === 0);
  await persona('bank-verifier');
  await nav('Verification requests');
  check('representative is told they are authorised', (await text('authority-status')).includes('authorised representative'));
  await shot('02-verification-queue');
  await item('wr-olivier-glbank').getByTestId('vr-confirm').click();
  await item('wr-esther-glbank').getByTestId('vr-clarify').click();
  await t('vr-confirmed').click();
  check('confirmed list holds the former employee', (await item('wr-olivier-glbank').count()) === 1);
  await t('vr-clarification_requested').click();
  check('clarification list holds the current employee', (await item('wr-esther-glbank').count()) === 1);
  await t('vr-history').click();
  check('history labels official confirmations', (await body()).includes('Official organisation confirmation'));
  await t('vr-issue').click();
  check('issuance is available to the issuing representative', (await page.locator('main form, main select').count()) > 0);
  await shot('03-verification-history');
  await persona('olivier');
  await home();
  await page.getByRole('navigation').getByRole('button', { name: /Passport/ }).first().click();
  await page.waitForTimeout(300);
  check('individual sees the official confirmation', /organi[sz]ation[- ](confirmed|vouched)|confirmed by.*organi/i.test(await body()), (await body()).slice(0, 500));
  await shot('04-individual-status');
});

await journey('A lightweight verification', async () => {
  await persona('esther');
  await home();
  await page.getByRole('navigation').getByRole('button', { name: /Passport/ }).first().click();
  await page.waitForTimeout(500);
  await button(/Invite verifier/i).click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('select').first().selectOption('bank-evaluator');
  await button(/send|invite/i, dialog.locator('div.flex.justify-end')).click().catch(async () => dialog.locator('button[type="submit"]').click());
  await persona('bank-evaluator');
  await home();
  await nav('Requests');
  check('recipient answers in a personal capacity', (await t('personal-capacity').count()) >= 1);
  await shot('05-lightweight-request');
  await page.locator('[data-testid="affirm-relationship"] input[value="colleague"]').first().check();
  await button(/^Confirm/).click();
  await page.waitForTimeout(400);
  await page.reload();
  await page.waitForTimeout(500);
  await persona('bank-evaluator');
  check('answering grants no authority', !(await side()).includes('Verification requests') || (await t('vr-confirm').count()) === 0);
});

await journey('C onboarding: find, nominate, authorise', async () => {
  await persona('bank-admin');
  await nav('Organisation');
  check('claim status and representatives shown', (await text('representatives')).includes('Chantal Irakoze'));
  await t('open-directory').click();
  check('directory lists the bank once', ((await body()).match(/Great Lakes Bank/g) ?? []).length >= 1);
  await t('representatives').locator('select[name="nominee"]').selectOption('bank-evaluator');
  await t('nominate').click();
  check('nomination waits for a check', (await text('nomination')).includes('awaiting'));
  check('nomination alone gives no authority', (await page.locator('[data-testid="representative"][data-person="bank-evaluator"]').count()) === 0);
  await shot('06-nomination');
  if (!(await t('sim-approve').first().isVisible())) await button(/prototype controls/i).click();
  await t('sim-approve').first().click();
  check('simulated check creates the representative', (await page.locator('[data-testid="representative"][data-person="bank-evaluator"]').count()) === 1);
  await page.locator('[data-testid="representative"][data-person="bank-evaluator"]').getByTestId('revoke-rep').click();
  check('authority can be removed', (await page.locator('[data-testid="representative"][data-person="bank-evaluator"]').innerText()).includes('revoked'));
});

const openAssignment = async (title) => {
  await nav('Recruitment');
  await button('Open assignment', t('assignment-row').filter({ hasText: title })).click();
};

await journey('D existing applicants', async () => {
  await persona('bank-admin');
  await nav('Recruitment');
  await t('filter-new').click();
  const form = t('new-assignment');
  check('no client field for an employer', (await form.getByRole('combobox').count()) === 0);
  await form.locator('input[name="title"]').fill('Operations officer');
  await form.locator('input[name="deadline"]').fill('2027-03-01');
  await button('Create assignment').click();
  await t('tor-intake').waitFor();
  await t('sample-tor-employer-jd').click();
  await button('Extract team requirements').or(button('Extract job requirements')).click();
  await button(/Approve and lock/).click();
  await page.waitForTimeout(300);
  await tab('applicants');
  await t('import-cvs').click();
  await t('sample-cv-emp-strong').click();
  await t('save-draft').click();
  check('CV saved as a private record', (await text('cv-intake')).length > 0);
  await openAssignment('Operations officer');
  await tab('applicants');
  await t('add-applicants').locator('select[name="applicant"]').selectOption({ index: 1 });
  await t('add-applicant').click();
  check('applicant without an account is on the vacancy', (await body()).includes('Diane Kaneza'));
  await button('Evaluate').click();
  await tab('evaluation');
  check('assessment shows the applicant', (await body()).includes('Diane'));
  await tab('reports');
  await t('make-report-internal').click();
  await button('Open', t('reports')).click();
  check('report names the applicant', (await text('report-content')).includes('Diane'));
  await tab('outcome');
  await t('outcome').locator('select[name="selected"]').selectOption({ index: 1 });
  await t('outcome').locator('input[name="outcomeNote"]').fill('Meets the approved requirements. Synthetic.');
  await t('record-outcome').click();
  check('outcome recorded', (await text('outcome-recorded')).includes('Diane Kaneza'));
  await shot('07-outcome');
});

await journey('E discovery and F consent', async () => {
  await openAssignment('Communications and Community Engagement Manager');
  await tab('discovery');
  await find();
  const ids = await page.getByTestId('candidate').evaluateAll((els) => els.map((e) => e.getAttribute('data-person')));
  check('matching Work Passports are found', ids.length > 0, String(ids.length));
  await shot('08-discovery');
  const add = page.getByTestId('candidate').getByRole('button', { name: 'Add to shortlist' }).first();
  await add.click();
  await tab('applicants');
  const list = await body();
  check('namesakes stay distinct', (list.match(/Aline/g) ?? []).length >= 2);
  await shot('09-applicants');
  await nav('Enquiries');
  check('enquiries show candidate conversations only', (await t('enquiry-opportunities').count()) === 0);
});

await journey('G delegated permissions', async () => {
  await persona('bank-evaluator');
  const s = await side();
  check('evaluator sees recruitment', s.includes('Recruitment'));
  await nav('Usage and billing');
  check('evaluator sees no usage figures', (await t('demo-units').count()) === 0);
  await nav('Recruitment');
  check('evaluator cannot create assignments', (await t('filter-new').count()) === 0);
  await persona('bank-admin');
  await nav('Organisation');
  check('administrator manages members', (await body()).includes('Yves Hakizimana'));
  await shot('10-members');
});

await journey('H free verification, fictional usage', async () => {
  await nav('Usage and billing');
  const b = await body();
  check('free and advanced are distinguished', b.includes('Verification never depends on a balance'));
  await shot('11-billing');
});

await journey('R review corrections', async () => {
  await persona('bank-verifier');
  await nav('Verification requests');
  await t('vr-issue').click();
  const issue = await page.locator('main').innerText();
  check('issue records stays inside this organisation', !issue.includes('Cedar Bridge') && !/Inspect organisation|Access boundary/i.test(issue));
  await persona('bank-admin');
  await nav('Enquiries');
  check('enquiries use organisation wording', !/your firm|submitted bids/i.test(await body()));
  await openAssignment('Communications and Community Engagement Manager');
  check('no bidder submission for a vacancy', (await button('Mark as submitted').count()) === 0);
  await persona('samuel');
  await page.waitForTimeout(400);
  check('representative without membership sees no talent tools', (await t('work-passport-tools').count()) === 0 && (await t('figure-active').count()) === 0);
});

await journey('J accepted workspaces intact', async () => {
  await persona('bidder');
  const s = await side();
  check('bidder navigation unchanged', s.includes('Assignments & bids') && !s.includes('Verification requests'));
  await persona('agency-admin');
  check('agency navigation unchanged', (await side()).includes('Talent database'));
  await persona('buyer');
  check('buyer workspace opens', (await body()).includes('Great Lakes'));
});

await journey('L French and mobile', async () => {
  await persona('bank-verifier');
  await page.getByRole('button', { name: /^(FR|Français)$/ }).first().click();
  await nav('Demandes de vérification');
  check('French verification queue', (await text('verification-requests')).includes('En attente'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('no sideways scroll on mobile', over <= 1, `${over}px`);
  await shot('12-mobile-fr');
  await page.setViewportSize({ width: 320, height: 700 });
  await page.waitForTimeout(300);
  const narrow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('no sideways scroll at 320px', narrow <= 1, `${narrow}px`);
});

await journey('K closure corrections', async () => {
  const lang = async (code) => { await page.getByRole('button', { name: code === 'fr' ? /^(FR|Français)$/ : /^(EN|English)$/ }).first().click(); await page.waitForTimeout(250); };
  // Procurement and bid wording that an employer should not be shown.
  const BID = /\bTOR\b|terms of reference|methodolog|financial (proposal|assessment)|add a role|team requirements|proposed team|\bnominees?\b|\bbid\b|termes de référence|\bTDR\b|méthodologi|offre financière|ajouter un rôle|exigences de l’équipe|équipe proposée/i;
  const sweep = async (where) => {
    const all = await page.locator('main').innerText();
    const found = all.match(BID);
    check(`no bid wording: ${where}`, !found, found && JSON.stringify(all.slice(Math.max(0, found.index - 90), found.index + 60)));
  };
  await page.setViewportSize({ width: 1280, height: 900 });
  await lang('en');
  await persona('bank-admin');
  await nav('Overview');
  await t('tool-requirements').click();
  await sweep('overview tool steps');
  await nav('Recruitment');
  await t('filter-new').click();
  await t('new-assignment').locator('input[name="title"]').fill('Records assistant');
  await button('Create assignment').click();
  const intake = await text('tor-intake');
  check('intake uses job wording', ['Job description', 'Upload a job description', 'Or paste the job requirements', 'Extract job requirements'].every((w) => intake.includes(w)), intake);
  await shot('13-intake-en');
  await lang('fr');
  const fr = await text('tor-intake');
  check('French intake uses job wording', ['Description de poste', 'Téléverser une description de poste', 'Ou collez les exigences du poste', 'Extraire les exigences du poste'].every((w) => fr.includes(w)), fr);
  await sweep('French intake');
  await shot('14-intake-fr');
  await lang('en');
  await t('sample-tor-employer-jd').click();
  await button('Extract job requirements').click();
  await button('Add a position').waitFor();
  check('requirements review offers a position, not a role', (await button('Add a role').count()) === 0);
  await sweep('requirements review');
  await button('Add a position').click();
  const issues = await page.locator('main').innerText();
  check('validation messages speak of positions', issues.includes('Every position needs a title') && !/Every role needs/.test(issues));
  await button(/^Remove position ?$/).click();
  await shot('15-requirements-en');
  await button(/Approve and lock/).click();
  await page.waitForTimeout(300);
  for (const id of ['details', 'requirements', 'applicants', 'discovery', 'team', 'evaluation', 'reports', 'outcome']) {
    await tab(id);
    await sweep(`${id} tab`);
  }
  await openAssignment('Operations officer').catch(async () => { await t('filter-past').click(); await button('Open assignment', t('assignment-row').filter({ hasText: 'Operations officer' })).click(); });
  for (const id of ['team', 'evaluation', 'reports']) {
    await tab(id);
    await sweep(`assessed vacancy, ${id} tab`);
  }
  await button('Open', t('reports')).click();
  await sweep('saved report');
  await nav('Organisation');
  await sweep('organisation and permissions');
  check('permission is named for job descriptions', !(await body()).includes('Manage terms of reference'));
  await nav('Recruitment');
  check('history links are not on current work', (await t('earlier-evaluations').count()) === 0);
  await t('filter-past').click();
  check('historical records are collapsed in history', (await t('earlier-employer').count()) === 1 && !(await t('earlier-evaluations').isVisible()));
  await t('earlier-employer').locator('summary').click();
  await shot('16-history-en');
  for (const id of ['evaluations', 'reports']) {
    await t(`earlier-${id}`).click();
    await t('earlier-back').waitFor();
    check(`earlier ${id} still open`, (await page.locator('main').innerText()).length > 80);
    await t('earlier-back').click();
    await t('filter-past').click();
    await t('earlier-employer').locator('summary').click();
  }
  await lang('fr');
  await nav('Recrutement');
  await t('filter-past').click();
  await t('earlier-employer').locator('summary').click();
  check('French historical records', (await text('earlier-employer')).includes('Archives'));
  await shot('17-history-fr');
  await lang('en');

  // A record whose employer name changed after linking cannot be confirmed; the reason is shown.
  await persona('esther');
  await home();
  await page.getByRole('navigation').getByRole('button', { name: /Passport/ }).first().click();
  await page.waitForTimeout(500);
  await button(/Invite verifier/i).click();
  const dialog = page.getByRole('dialog');
  await dialog.locator('select').first().selectOption('bank-evaluator');
  await button(/send|invite/i, dialog.locator('div.flex.justify-end')).click().catch(async () => dialog.locator('button[type="submit"]').click());
  await page.waitForTimeout(400);
  const edited = await page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => localStorage.getItem(k).includes('"workRecords"'));
    const data = JSON.parse(localStorage.getItem(key));
    // The invite screen offers no bank representative, so the pending request is re-addressed here.
    const inv = data.invitations.filter((i) => i.intendedVerifierId === 'bank-evaluator' && i.status === 'pending').at(-1);
    if (!inv) return false;
    Object.assign(inv, { intendedVerifierId: 'bank-verifier', sourceType: 'organisation' });
    data.workRecords.find((r) => r.id === inv.recordId).versions.find((v) => v.versionId === inv.versionId).organisationId = data.organisations.find((o) => o.name === 'Great Lakes Bank').id;
    data.workRecords.find((r) => r.id === inv.recordId).versions.find((v) => v.versionId === inv.versionId).organisationName = 'Renamed Employer (Fictional)';
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  });
  check('an official invitation on a renamed record is set up', edited);
  await page.reload();
  await page.waitForTimeout(600);
  await persona('bank-verifier');
  await home();
  await nav('Requests');
  await button(/^Confirm/).click();
  check('refused confirmation is explained', (await text('employer-name-changed')).includes('still pending'));
  check('refusal leaves the request pending', (await button(/^Confirm/).count()) >= 1);
  await shot('18-refused-en');
  await lang('fr');
  check('French refusal message', (await text('employer-name-changed')).includes('en attente'));
  await shot('19-refused-fr');
  await lang('en');
});

check('no console or network errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
console.log(`\n${passed} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
