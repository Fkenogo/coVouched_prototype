/**
 * COU-WS-REC-001 browser acceptance journeys A–L against a local production build.
 *
 *   npm run build && npx vite preview --host 127.0.0.1 --port 4194 --strictPort
 *   PLAYWRIGHT_CORE=/path/to/node_modules/playwright-core node scripts/verify-recruitment.mjs [screenshot-dir]
 *
 * Uses the installed Chrome and only on-screen controls. Synthetic data only.
 */
const { chromium } = await import(`${process.env.PLAYWRIGHT_CORE ?? 'playwright-core'}/index.mjs`);
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4194';
const SHOTS = process.argv[2];

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.setDefaultTimeout(6000);
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(`${m.text()} @ ${m.location().url}`));
page.on('pageerror', (e) => errors.push(e.message));
page.on('requestfailed', (r) => errors.push(`request failed ${r.url()} ${r.failure()?.errorText}`));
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
const shot = async (name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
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
    console.log(e.stack.split('\n').filter((l) => l.includes('verify-recruitment')).join(' '));
    await shot(`fail-${name.slice(0, 1)}`);
  }
}

const text = async (id) => t(id).first().innerText();
const ADMIN = 'agency-admin';
const NAV = ['Overview', 'Talent database', 'Recruitment assignments', 'Discover', 'Saved Work Passports', 'Enquiries', 'Clients', 'Organisation', 'Workspace settings', 'Usage and billing'];

await page.goto(`${BASE}/#/sign-in`);
await page.waitForTimeout(800);
await button(/Sarah Namukasa/).click();
await page.waitForTimeout(400);

await journey('A overview and quick links', async () => {
  const side = await page.getByRole('navigation').first().innerText();
  for (const label of NAV) check(`navigation has ${label}`, side.includes(label));
  for (const gone of ['Partnerships', 'Candidate onboarding', 'Candidate invitations']) check(`navigation has no ${gone}`, !side.includes(gone));
  const o = await text('bidder-overview');
  for (const label of ['Represented talent', 'Pending representation requests', 'Imported candidates awaiting claim', 'Active recruitment assignments', 'Candidate responses awaited']) check(`overview shows ${label}`, o.includes(label));
  for (const tool of ['Extract job requirements', 'Extract Work Passports', 'Match Work Passports', 'Evaluate candidates']) check(`tool ${tool}`, o.includes(tool));
  await shot('01-overview');
  await t('tool-passports').click();
  await t('tool-start').click();
  check('CV tool opens CV intake in the talent database', await t('cv-intake').isVisible());
  await nav('Overview');
  await t('bulk-onboarding').click();
  check('bulk onboarding opens the import panel', await t('bulk-import').isVisible());
  await nav('Overview');
  await t('tool-match').click();
  await t('tool-start').click();
  check('match tool opens discovery', await t('search-within').isVisible());
});

let claim;
await journey('B bulk onboarding', async () => {
  await nav('Talent database');
  await t('open-bulk').click();
  await t('sample-database').click();
  await t('import-database').click();
  await t('batch').first().waitFor();
  check('database rows imported', (await t('batch-item').count()) === 3);
  check('duplicate is held for a decision', (await page.locator('[data-testid="batch-item"][data-status="possible_duplicate"]').count()) === 1);
  await button('Skip').click();
  await shot('02-import');
  await t('view-drafts').click();
  await page.getByLabel('Select Brian Ssentongo').check();
  await t('invite-selected').click();
  await t('view-invitations').click();
  const row = await t('claim-row').filter({ hasText: 'Brian' }).innerText();
  claim = { reference: row.match(/CLM-\d{4}-[A-Z0-9]+/)[0], email: 'brian.ssentongo@example.com' };
  check('simulated invitation has a reference', Boolean(claim.reference));
  await persona('visitor');
  await page.goto(`${BASE}/#/sign-in`);
  await t('claim-cv').locator('summary').click();
  await t('claim-cv').locator('input[name="claimReference"]').fill(claim.reference);
  await t('claim-cv').locator('input[name="claimEmail"]').fill(claim.email);
  await button('Review the information', t('claim-cv')).click();
  check('claim screen speaks of the agency', (await text('claim-cv')).includes('Northfield'));
  await t('claim-cv').locator('input[type="password"]').fill('synthetic-pass-1');
  await t('claim-accept').click();
  await page.waitForTimeout(600);
  await nav('Requests');
  check('claiming leaves representation as a separate question', (await t('my-request').count()) === 1 && (await t('my-agency').count()) === 0);
  await t('accept-representation').click();
  await nav('Profile');
  check('accepted agency shown', (await text('agency-active')).includes('Northfield'));
  await shot('03-claimed-accepted');
});

await journey('C individual CV onboarding', async () => {
  await persona(ADMIN);
  await nav('Talent database');
  await t('open-cv').click();
  await t('sample-cv-civil').click();
  await t('save-draft').click();
  await button('Invite to claim', t('cv-intake')).click();
  check('CV draft saved privately and invited', (await text('cv-intake')).includes('Claim invitation sent'));
});

await journey('D existing passport request and accept', async () => {
  await persona(ADMIN);
  await nav('Discover');
  await person('candidate', 'esther').getByTestId('request-representation').click();
  check('request is pending', (await person('candidate', 'esther').innerText()).includes('Representation requested'));
  check('no second request offered', (await person('candidate', 'esther').getByTestId('request-representation').count()) === 0);
  await persona('esther');
  await nav('Requests');
  await t('accept-representation').click();
  await persona(ADMIN);
  await nav('Talent database');
  await t('view-represented').click();
  check('accepted person appears under Represented talent', (await person('candidate', 'esther').innerText()).includes('Represented since'));
  await shot('04-represented');
});

await journey('E decline, end, non-exclusive', async () => {
  await persona('aline');
  await nav('Profile');
  const represented = (await text('agency-active')).includes('Northfield');
  await nav('Requests');
  check('two agencies may approach the same person', represented && (await text('agency-requests')).includes('Rift Valley'));
  await t('decline-representation').click();
  check('declined', (await t('my-request').count()) === 0);
  await t('offer-interested').click();
  check('interest recorded', (await text('agency-opportunities')).includes('You are interested'));
  await shot('05-individual');
  await persona('esther');
  await nav('Profile');
  await t('end-my-representation').click();
  check('the individual can end it', (await t('my-agency').count()) === 0);
  await persona(ADMIN);
  await nav('Talent database');
  await person('candidate', 'grace').getByTestId('end-representation').click();
  check('the agency can end it', (await person('candidate', 'grace').count()) === 0);
});

await journey('F assignment, match, shortlist, evaluate', async () => {
  await persona(ADMIN);
  await nav('Recruitment assignments');
  await t('filter-new').click();
  check('no buyer bidding for an agency', (await t('linkable').count()) === 0);
  const form = t('new-assignment');
  await form.locator('input[name="title"]').fill('Communications officer');
  await form.getByRole('combobox').first().fill('Lakeshore Health Trust');
  await form.locator('input[name="deadline"]').fill('2027-03-01');
  await button('Create assignment').click();
  await t('tor-intake').waitFor();
  await t('sample-tor-no-weights').click();
  await button('Extract team requirements').click();
  await button('Approve and lock requirements').click();
  await page.waitForTimeout(200);
  await tab('discovery');
  await find();
  await person('candidate', 'aline').getByRole('button', { name: 'Add to shortlist' }).click();
  await t('within-wider').uncheck().catch(() => page.locator('input[name="within-wider"]').uncheck());
  check('search-within narrows the pool', !(await text('discovery')).includes('Samuel Kato'));
  await page.locator('input[name="within-wider"]').check();
  await tab('shortlist');
  await button('Evaluate').click();
  await tab('evaluation');
  check('evaluation matrix shows the candidate', (await body()).includes('Aline'));
  await shot('06-evaluation');
});

await journey('G due diligence', async () => {
  await tab('diligence');
  const card = person('diligence-candidate', 'aline');
  const value = await card.innerText();
  for (const row of ['Verified work experience', 'Self-declared experience', 'Confirmed qualifications', 'Unconfirmed qualifications', 'Missing information']) check(`due diligence row ${row}`, value.includes(row));
  await card.locator('[data-testid^="diligence-"]').filter({ hasText: /Request/ }).first().click();
  check('request recorded', (await card.innerText()).includes('Awaiting response'));
  await shot('07-due-diligence');
});

await journey('H opportunity offer and response', async () => {
  await tab('recommended');
  const card = person('recommend-candidate', 'aline');
  check('an evidence request leaves interest unasked', (await card.innerText()).includes('Not asked'));
  await card.getByTestId('ask-interest').click();
  check('interest can still be asked afterwards', (await card.getByTestId('ask-interest').count()) === 0);
  await button('Offer this opportunity', card).click();
  await t('offer-form').locator('textarea[name="offerMessage"]').fill('Would you be interested? Synthetic.');
  await t('send-offer').click();
  check('offer awaiting reply', (await card.innerText()).includes('Offer awaiting reply'));
  await card.getByTestId('ask-permission').click();
  await card.getByTestId('recommend').click();
  await tab('reports');
  await t('make-client-report').click();
  check('no report without permission', (await text('client-reports')).includes('permitted presentation'));
  await persona('aline');
  await nav('Requests');
  await t('offer-interested').first().click();
  await t('grant-presentation').click();
});

const reopen = async () => {
  await persona(ADMIN);
  await nav('Recruitment assignments');
  await button('Open assignment', t('assignment-row').filter({ hasText: 'Communications officer' })).click();
};

await journey('I recommendation and client report', async () => {
  await reopen();
  await tab('recommended');
  check('interest and permission shown', (await person('recommend-candidate', 'aline').innerText()).includes('Granted'));
  check('final recommended list', (await text('final-list')).includes('Aline'));
  await tab('reports');
  await t('make-client-report').click();
  await button('Open', t('client-reports')).click();
  check('report names the candidate', (await text('client-report-content')).includes('Aline'));
  await t('share-client').click();
  check('sharing recorded', (await text('client-reports')).includes('Shared with client'));
  await shot('08-client-report');
  await nav('Clients');
  check('client lists the assignment', (await t('client').filter({ hasText: 'Lakeshore' }).innerText()).includes('Communications officer'));
});

await journey('J administrator and restricted member', async () => {
  await persona('daniel');
  await nav('Talent database');
  await t('view-represented').click();
  check('member cannot end representation', (await t('end-representation').count()) === 0);
  await nav('Clients');
  check('member cannot edit clients', (await t('client-form').count()) === 0);
  await nav('Organisation');
  check('member sees the shared organisation screen', (await body()).includes('Daniel'));
  await persona(ADMIN);
  await nav('Organisation');
  const members = await body();
  check('administrator sees both members', members.includes('Sarah Namukasa') && members.includes('Daniel Okello'));
  await shot('09-members');
});

await journey('K Buyer and Bidder intact', async () => {
  await persona('bidder');
  const side = await page.getByRole('navigation').first().innerText();
  check('bidder navigation unchanged', side.includes('Assignments & bids') && !side.includes('Talent database') && !side.includes('Clients'));
  await nav('Discover');
  check('bidder has no search-within or representation', (await t('search-within').count()) === 0 && (await t('request-representation').count()) === 0);
  await persona('buyer');
  check('buyer workspace opens', (await body()).includes('Great Lakes'));
});

await journey('M earlier partner records stay reachable', async () => {
  await persona(ADMIN);
  await nav('Recruitment assignments');
  await t('earlier-records').click();
  for (const id of ['assignments', 'onboarding', 'invitations', 'reports', 'partnerships']) {
    await t(`earlier-${id}`).click();
    check(`earlier ${id} opens`, !/access denied/i.test(await body()) && (await t('bidder-assignments').count()) === 0);
    await shot(`11-earlier-${id}`);
  }
  await t('earlier-onboarding').click();
  check('earlier partner draft is reachable', (await body()).includes('Jeanne'));
  await nav('Overview');
  check('Overview leaves the earlier screens', (await t('bidder-overview').count()) === 1 && (await t('earlier-tabs').count()) === 0);
  await nav('Recruitment assignments');
  check('assignments are the current ones again', (await t('earlier-records').count()) === 1);
});

await journey('L French and mobile', async () => {
  await persona(ADMIN);
  await page.getByRole('button', { name: /^(FR|Français)$/ }).first().click();
  await page.waitForTimeout(200);
  await nav('Base de talents');
  check('French talent database', (await text('talent-database')).includes('Talents représentés'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('no sideways scroll on mobile', over <= 1, `${over}px`);
  await shot('10-mobile-fr');
});

check('no console or network errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
console.log(`\n${passed} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
