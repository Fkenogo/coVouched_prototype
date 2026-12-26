/**
 * COU-WS-BID-001-CORR-001 browser journeys CORR-A to L, plus a reconstructed Buyer regression.
 * The original Buyer CORR-001 script was never committed; this is not a rerun of it.
 *
 *   npm run build && npx vite preview --host 127.0.0.1 --port 4193 --strictPort
 *   PLAYWRIGHT_CORE=/path/to/node_modules/playwright-core node scripts/verify-bidder-corr.mjs [screenshot-dir]
 *
 * Uses the installed Chrome and only on-screen controls. Synthetic data only.
 */
const { chromium } = await import(`${process.env.PLAYWRIGHT_CORE ?? 'playwright-core'}/index.mjs`);
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4193';
const SHOTS = process.argv[2];

const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
let passed = 0;
const failures = [];
let page;

const t = (id) => page.getByTestId(id);
const button = (name, scope = page) => scope.getByRole('button', { name, exact: typeof name === 'string' }).first();
const body = () => page.locator('body').innerText();
const shot = async (name) => SHOTS && page.screenshot({ path: `${SHOTS}/corr-${name}.png`, fullPage: true });
const check = (name, ok, detail = '') => {
  if (ok) passed++;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
};
const persona = async (id) => {
  const select = page.locator('select').filter({ has: page.locator('option[value="bidder"]') }).first();
  if (!(await select.isVisible())) await button(/prototype controls/i).click();
  await select.selectOption(id);
  await page.waitForTimeout(250);
};
const nav = async (label) => {
  await page.getByRole('navigation').getByRole('button', { name: label, exact: true }).first().click();
  await page.waitForTimeout(150);
};
const tab = async (id) => { await t(`tab-${id}`).click(); await page.waitForTimeout(150); };
const person = (testId, id) => page.locator(`[data-testid="${testId}"][data-person="${id}"]`).first();
const candidate = (name) => t('candidate').filter({ has: page.getByRole('heading', { name }) }).first();
const names = () => t('candidate').locator('h3').allInnerTexts();
const role = async (label) => { await t('discovery').locator('select[name="role"]').selectOption({ label }); };
const find = async () => { await t('find-matches').click(); await page.waitForTimeout(150); };
const tool = async (id) => { await nav('Overview'); await t(`tool-${id}`).click(); await t('tool-panel').waitFor(); };

/** A clean browser with nothing stored, signed in as the bid manager. */
async function fresh() {
  if (page) await page.context().close();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  page = await context.newPage();
  page.setDefaultTimeout(6000);
  page.on('console', (m) => m.type() === 'error' && errors.push(`${m.text()} @ ${m.location().url}`));
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('requestfailed', (r) => errors.push(`request failed ${r.url()} ${r.failure()?.errorText}`));
  page.on('dialog', (d) => d.accept());
  await page.goto(`${BASE}/#/sign-in`);
  await page.waitForTimeout(800);
  await button(/Eric Mugisha/).click();
  await page.waitForTimeout(400);
}

async function journey(name, run) {
  console.log(`\n== ${name}`);
  try {
    await run();
  } catch (e) {
    check(`${name}: journey completed`, false, e.message.split('\n').slice(0, 6).join(' '));
    console.log(e.stack.split('\n').filter((l) => l.includes('verify-bidder')).join(' '));
    await shot(`fail-${name.split(' ')[0]}`);
  }
}

const CIVIL = 'Civil Infrastructure Engineer';
const ENVIRONMENT = 'Environmental Specialist';
const STAKEHOLDER = 'Stakeholder Engagement Specialist';
const UPLOADED_CV = `Samuel Nkurunziza
Email: samuel.nkurunziza@example.com
Location: Kigali, Rwanda
Headline: Civil infrastructure engineer

EXPERIENCE
Civil Infrastructure Engineer — Ruzizi Works Consortium (Fictional) | 2015-02 – 2024-11 | Kigali
- Designed civil infrastructure: access roads and drainage, and supervised works.

EDUCATION
Bachelor degree in Civil Engineering — Great Lakes University (Fictional) | 2014

REGISTRATIONS
Registered Professional Engineer — Engineers Board (Fictional) | 2018
`;

await fresh();

await journey('CORR-A direct access', async () => {
  const tools = await t('work-passport-tools').innerText();
  for (const label of ['Extract team requirements', 'Extract Work Passports', 'Match Work Passports', 'Evaluate candidates']) check(`Overview offers ${label}`, tools.includes(label));
  await shot('01-overview');
  await tool('passports');
  await t('tool-start').click();
  check('Extract Work Passports opens CV intake', await t('cv-intake').isVisible());
  await tool('match');
  await t('tool-start').click();
  check('Match opens discovery with assignment choice and independent requirements', await t('discovery').locator('select[name="assignment"]').isVisible() && await t('discovery').locator('textarea[name="extra"]').isVisible());
  await tool('evaluate');
  check('Evaluate explains when nothing is eligible', (await t('tool-panel').innerText()).includes('No assignment has approved requirements'));
  await tool('requirements');
  await t('tool-start').click();
  check('Upload requirements opens assignment creation', await t('new-assignment').isVisible());
  await nav('Assignments & bids');
  check('navigation is not stuck on the tool’s starting point', (await t('new-assignment').count()) === 0);
});

await journey('CORR-B extraction', async () => {
  await tool('requirements');
  await t('tool-start').click();
  const form = t('new-assignment');
  await form.locator('input[name="title"]').fill('Industrial park access works');
  await form.getByRole('combobox').first().fill('Synthetic Development Authority');
  await button('Create assignment').click();
  await t('sample-tor-consulting').click();
  const text = await t('tor-intake').locator('textarea[name="torText"]').inputValue();
  await t('tor-intake').locator('input[type="file"]').setInputFiles({ name: 'TOR_consulting.txt', mimeType: 'text/plain', buffer: Buffer.from(text) });
  await button('Approve and lock requirements').waitFor();
  const values = await t('team-evaluation').locator('input').evaluateAll((els) => els.map((e) => e.value));
  check('four roles read from the uploaded TOR', [ 'Team Leader', CIVIL, ENVIRONMENT, STAKEHOLDER ].every((r) => values.includes(r)), values.join(' | '));
  const title = t('team-evaluation').locator('input').nth(values.indexOf('Team Leader'));
  await title.fill('Team Leader (programme)');
  await shot('02-review');
  await button('Approve and lock requirements').click();
  await t('discovery').waitFor();
  check('approval leads to candidate discovery', await t('role-requirements').isVisible());
  await tab('requirements');
  check('the correction was saved', (await t('team-evaluation').innerText()).includes('Team Leader (programme)'));
  check('the next action is finding candidates', (await button('Find matching candidates').count()) === 1);
  await button('Find matching candidates').click();
});

await journey('CORR-C/D requirements-driven discovery', async () => {
  await role(CIVIL);
  const shown = await t('role-requirements').innerText();
  check('requirements and version are shown without retyping', shown.includes('Version 1') && shown.includes('civil engineering'), shown);
  check('nothing typed into the extra requirements', (await t('discovery').locator('textarea[name="extra"]').inputValue()) === '');
  check('nothing is searched until asked', (await t('candidate').count()) === 0);
  await shot('03-ready');
  await find();
  const before = await names();
  check('CV candidate not yet found', !before.includes('Samuel Nkurunziza'), before.join());
});

await journey('CORR-F CV extraction into matching', async () => {
  await t('discovery-add-cv').click();
  await t('cv-intake').locator('input[type="file"]').setInputFiles({ name: 'CV_Samuel_synthetic.txt', mimeType: 'text/plain', buffer: Buffer.from(UPLOADED_CV) });
  await t('cv-review').waitFor();
  await shot('04-cv-review');
  await t('save-draft').click();
  for (const id of ['civil-junior', 'environment', 'team-lead']) {
    await t(`sample-cv-${id}`).click();
    await t('save-draft').click();
    await page.waitForTimeout(150);
  }
  check('four private drafts saved', (await t('cv-draft').count()) === 4);
  await t('discovery-add-cv').click();
  const civil = candidate('Samuel Nkurunziza');
  check('the uploaded draft is matched without leaving the role', await civil.isVisible());
  check('strong candidate is listed first', (await names())[0] === 'Samuel Nkurunziza', (await names()).join());
});

await journey('CORR-D/E evidence states', async () => {
  const strong = await candidate('Samuel Nkurunziza').getByTestId('match-summary').innerText();
  const junior = await candidate('Yves Hakizimana').getByTestId('match-summary').innerText();
  check('unmet mandatory requirement is shown', /not met/.test(junior), junior);
  check('strong candidate has nothing unmet', !/not met/.test(strong), strong);
  const civil = await names();
  await role(ENVIRONMENT);
  check('a new role asks to run again', (await t('candidate').count()) === 0);
  await find();
  const environment = await names();
  check('different roles give different results', environment.join() !== civil.join(), `${civil.join()} | ${environment.join()}`);
  const gap = await candidate('Solange Irakoze').getByTestId('match-summary').innerText();
  check('missing evidence is not reported as failure', /missing evidence/.test(gap) && !/not met/.test(gap), gap);
  await shot('05-environment');
});

await journey('CORR-G secondary filters', async () => {
  await role(CIVIL);
  await find();
  const requirements = await t('role-requirements').innerText();
  const all = await names();
  await t('discovery').getByText('Filters', { exact: true }).click();
  await t('discovery').locator('input[name="organisation"]').fill('Ruzizi');
  check('organisation filter narrows the results', (await names()).join() === 'Samuel Nkurunziza', (await names()).join());
  await t('discovery').locator('input[name="organisation"]').fill('');
  await t('discovery').locator('input[name="position"]').fill('civil infrastructure');
  check('position filter keeps position holders only', (await names()).length > 0 && (await names()).every((n) => ['Samuel Nkurunziza', 'Yves Hakizimana'].includes(n)));
  await t('discovery').locator('input[name="position"]').fill('');
  await t('discovery').locator('input[name="years"]').fill('5');
  check('duration filter drops the junior', (await names()).includes('Samuel Nkurunziza') && !(await names()).includes('Yves Hakizimana'));
  await t('discovery').locator('input[name="years"]').fill('');
  check('filters leave the requirements unchanged', (await t('role-requirements').innerText()) === requirements && (await names()).length === all.length);
});

await journey('CORR-H shortlist, evaluate, prefer', async () => {
  await button('Add to shortlist', candidate('Samuel Nkurunziza')).click();
  await button('Add to shortlist', candidate('Yves Hakizimana')).click();
  await tab('shortlist');
  await button('Evaluate').click();
  await button('Evaluate').click();
  await button('Open evaluation matrix').click();
  check('contextual entry opens the matrix', (await t('matrix-table').innerText()).includes('Samuel Nkurunziza'));
  await tool('evaluate');
  await t('tool-panel').getByRole('button', { name: 'Industrial park access works' }).click();
  check('direct entry opens the same matrix', (await t('matrix-table').innerText()).includes('Samuel Nkurunziza'));
  await t('matrix-table').getByRole('button', { name: /View details: Samuel Nkurunziza/ }).click();
  await page.getByText('Requirement assessment', { exact: true }).click();
  await button('Evidence').click();
  await page.getByLabel('Reason (required)').first().fill('Checked against the synthetic CV.');
  await button('Record decision').click();
  await shot('06-decision');
  check('an authorised assessment is recorded', (await body()).includes('Reviewer decision') && (await button('Correct the decision').count()) === 1);
  await tab('team');
  const prefs = await t('team-role').filter({ hasText: CIVIL }).innerText();
  check('preference goes to the eligible candidate', /Preference 1[\s\S]*Samuel/.test(prefs), prefs.slice(0, 300));
  check('preference is not confirmation or readiness', /Roles ready\s*0 \/ 4/.test((await t('count-ready').innerText()).replace(/\n/g, ' ')));
  await shot('07-team');
});

await journey('CORR-L participation, team and report', async () => {
  const first = t('team-role').filter({ hasText: CIVIL }).getByTestId('ranked').filter({ hasText: 'Samuel' }).first();
  await button(/^Approach$/, first).click();
  await t('request-form').locator('textarea').fill('Will you join this synthetic team?');
  await button('Send request').click();
  await button('Simulate: interested', first).click();
  await button('Confirm as team member', first).click();
  check('member confirmed', (await t('role-selected').filter({ hasText: 'Samuel' }).count()) === 1);
  await tab('reports');
  await t('make-report-team').click();
  await button('Open', t('reports').locator('li').first()).click();
  check('report names the confirmed member', (await t('report-content').innerText()).includes('Samuel Nkurunziza'));
  await shot('08-report');
});

await journey('CORR-I unified assignment actions', async () => {
  await nav('Assignments & bids');
  check('each assignment offers one opening action', (await t('assignment-row').first().getByRole('button').allInnerTexts()).join() === 'Open assignment');
  const row = t('exercise-row').first();
  check('the existing bid offers one primary action', (await row.getByRole('button').allInnerTexts()).join() === 'Continue team preparation', (await row.getByRole('button').allInnerTexts()).join());
  await button('Continue team preparation', row).click();
  await t('discovery').waitFor();
  await tab('reports');
  const linked = t('linked-submission');
  check('earlier nominations are marked as not confirmed', (await linked.getByTestId('nominee-standing').first().innerText()).includes('Does not match the confirmed team'));
  check('there is no second way to pick nominees', !(await linked.innerText()).includes('Add nominee or alternative'));
  await shot('09-linked');
});

await journey('CORR-J buyer landing page shows no private material', async () => {
  await persona('buyer');
  const text = await body();
  check('buyer sees no firm CV candidate or assignment', !text.includes('Samuel Nkurunziza') && !text.includes('Industrial park access works'));
});

await journey('CORR-K permissions and lifecycle', async () => {
  await persona('bidder');
  await nav('Organisation');
  await button('Invite member').click();
  await page.getByLabel(/^Name/).fill('Divine Staff');
  await page.getByText('Choose access').click();
  // The invitation starts with report viewing, which includes reading assessments; remove it first.
  const preset = page.getByRole('checkbox', { checked: true });
  while (await preset.count()) await preset.first().uncheck();
  await page.getByRole('checkbox', { name: /Search for candidates/ }).check();
  await button('Add pending invitation').click();
  const ref = (await body()).match(/INV-\d{4}-[A-Z0-9]+/)[0];
  await persona('visitor');
  await page.goto(`${BASE}/#/sign-in`);
  await t('accept-invitation').locator('summary').click();
  await t('accept-invitation').locator('input').nth(0).fill(ref);
  await t('accept-invitation').locator('input').nth(1).fill('divine@example.com');
  await t('accept-invitation').locator('input').nth(2).fill('Walkthrough-2026');
  await button('Accept invitation').click();
  await page.waitForTimeout(500);
  for (const id of ['requirements', 'passports', 'evaluate']) {
    await tool(id);
    check(`search-only member cannot start ${id}`, (await t('tool-panel').innerText()).includes('does not include') && (await t('tool-start').count()) === 0);
  }
  await persona('bidder');
  await nav('Assignments & bids');
  await button('Open assignment', t('assignment-row').filter({ hasText: 'Industrial park' })).click();
  await button('Mark as completed').click();
  await tab('discovery');
  check('a closed assignment has no matching action', (await t('find-matches').count()) === 0 && (await body()).includes('Discovery is closed'));
});

await fresh();
await journey('CORR-preview worked example', async () => {
  await t('load-example').click();
  await page.waitForTimeout(300);
  check('example appears with progress', (await t('bidder-overview').innerText()).includes('Industrial park access works (synthetic example)'));
  check('load button disappears', (await t('load-example').count()) === 0);
  await tool('evaluate');
  await t('tool-panel').getByRole('button', { name: /Industrial park/ }).click();
  check('completed evaluation example opens', (await t('matrix-table').innerText()).includes('Samuel Nkurunziza'));
  await shot('10-example');
});

await journey('CORR mobile and French', async () => {
  await nav('Overview');
  await button('FR').click();
  await page.setViewportSize({ width: 390, height: 844 });
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('mobile FR overview with tools: no horizontal overflow', (await overflow()) <= 1, String(await overflow()));
  check('tools are in French', (await t('work-passport-tools').innerText()).includes('Évaluer les candidats'));
  await t('tool-evaluate').click();
  await t('tool-panel').getByRole('button').first().click();
  await tab('discovery');
  await find();
  check('mobile FR discovery: no horizontal overflow', (await overflow()) <= 1, String(await overflow()));
  await shot('11-mobile-fr');
});

await fresh();
await journey('BUYER reconstructed regression', async () => {
  await persona('buyer');
  await nav('Evaluations');
  await button(/^1\. Create evaluation$/).click();
  const create = t('team-evaluation');
  await create.getByLabel(/Evaluation name/).fill('Buyer regression evaluation');
  await button('Synthetic TOR without weights', create).click();
  await button('Create and extract team requirements', create).click();
  await button('Approve and lock requirements').waitFor();
  check('buyer keeps its own next step, not the bidder wording', (await button('Find matching candidates').count()) === 0);
  await button('Approve and lock requirements').click();
  await page.waitForTimeout(300);
  const team = t('team-evaluation');
  check('approval leads to the proposed team step', (await team.innerText()).includes('Add a proposed member'));
  check('buyer sees no bidder matching controls', (await t('find-matches').count()) === 0 && (await t('discovery').count()) === 0);
  await team.locator('input[type="search"]').fill('Olivier');
  check('buyer must still ask for access or add a permitted passport', (await team.getByRole('button', { name: /Request access|Add to role/ }).count()) > 0);
  await team.getByRole('button', { name: /Request access|Add to role/ }).first().click();
  await button('4. Evaluation matrix').click();
  check('buyer matrix renders', (await t('team-evaluation').innerText()).length > 300);
  await button('Report and Audit').click();
  check('buyer report renders', (await t('team-evaluation').innerText()).includes('Buyer regression evaluation'));
  await shot('12-buyer');
});

await browser.close();
console.log(`\n${passed} passed, ${failures.length} failed, ${errors.length} console/page/network errors`);
for (const f of failures) console.log(`  FAIL ${f}`);
for (const e of errors) console.log(`  ERROR ${e}`);
process.exit(failures.length || errors.length ? 1 : 0);
