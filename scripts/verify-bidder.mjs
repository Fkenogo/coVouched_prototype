/**
 * COU-WS-BID-001 browser acceptance journeys A–O against a local production build.
 *
 *   npm run build && npx vite preview --host 127.0.0.1 --port 4193 --strictPort
 *   PLAYWRIGHT_CORE=/path/to/node_modules/playwright-core node scripts/verify-bidder.mjs [screenshot-dir]
 *
 * Uses the installed Chrome and only on-screen controls. Synthetic data only.
 */
const { chromium } = await import(`${process.env.PLAYWRIGHT_CORE ?? 'playwright-core'}/index.mjs`);
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4193';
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
  await page.getByRole('navigation').getByRole('button', { name: label, exact: true }).first().click();
  await page.waitForTimeout(150);
};
const tab = async (id) => { await t(`tab-${id}`).click(); await page.waitForTimeout(150); };
const person = (testId, id) => page.locator(`[data-testid="${testId}"][data-person="${id}"]`).first();
const roleBox = (i) => t('team-role').nth(i);
/** Matching an assignment role is an explicit action. */
const find = async () => { await t('find-matches').click(); await page.waitForTimeout(150); };

async function journey(name, run) {
  console.log(`\n== ${name}`);
  try {
    await run();
  } catch (e) {
    check(`${name}: journey completed`, false, e.message.split('\n').slice(0, 6).join(' '));
    console.log(e.stack.split('\n').filter((l) => l.includes('verify-bidder')).join(' '));
    await shot(`fail-${name.slice(0, 1)}`);
  }
}

await page.goto(`${BASE}/#/sign-in`);
await page.waitForTimeout(800);
await button(/Eric Mugisha/).click();
await page.waitForTimeout(400);

const openAssignment = async (title) => {
  await nav('Assignments & bids');
  await t('filter-active').click().catch(() => {});
  await button('Open assignment', t('assignment-row').filter({ hasText: title })).click();
};

await journey('N navigation', async () => {
  const side = await page.getByRole('navigation').first().innerText();
  for (const label of ['Overview', 'Assignments & bids', 'Discover', 'Saved Work Passports', 'Enquiries', 'Organisation', 'Workspace settings', 'Usage and billing']) {
    check(`navigation has ${label}`, side.includes(label));
  }
  for (const gone of ['Partnerships', 'Organisation directory', 'HR evaluations', 'Private bid readiness', 'Reports and analytics']) {
    check(`navigation has no ${gone}`, !side.includes(gone));
  }
  check('overview counts the existing bid exercise', (await t('figure-active').innerText()).includes('1'));
  await shot('01-overview-start');
});

await journey('A independent assignment', async () => {
  await nav('Assignments & bids');
  await t('filter-new').click();
  const form = t('new-assignment');
  await form.locator('input[name="title"]').fill('Lake water sector communications team');
  await form.getByRole('combobox').first().fill('Cedar');
  check('organisation suggestions are offered', (await form.innerText()).includes('Cedar Bridge'));
  await form.getByRole('combobox').first().fill('Fictional Lake Water Board');
  check('a new organisation can be entered', (await form.innerText()).includes('unclaimed'));
  await form.locator('input[name="deadline"]').fill('2027-03-01');
  await button('Create assignment').click();
  await t('tor-intake').waitFor();
  await t('sample-tor-weighted').click();
  await button('Extract team requirements').click();
  const titles = await t('team-evaluation').locator('input').evaluateAll((els) => els.map((e) => e.value));
  check('roles extracted from the TOR', titles.includes('Supply and Logistics Specialist'), titles.join());
  await button('Approve and lock requirements').click();
  await page.waitForTimeout(200);
  check('requirements approved, then discovery opens', (await body()).includes('approved and locked') && (await t('discovery').isVisible()));
  await tab('requirements');
  check('requirements are locked', (await t('team-evaluation').innerText()).includes('Locked'));
  await shot('02-requirements');
});

await journey('B matching', async () => {
  await tab('discovery');
  const d = t('discovery');
  const names = async () => t('candidate').evaluateAll((els) => els.map((e) => e.dataset.person));
  check('nothing is searched until asked', (await t('candidate').count()) === 0 && await t('ready-to-match').isVisible());
  await find();
  const comms = await names();
  check('communications role finds Olivier', comms.includes('olivier'), comms.join());
  await d.locator('select[name="role"]').selectOption({ label: 'Supply and Logistics Specialist' });
  await find();
  const logistics = await names();
  check('logistics role gives different results', logistics.join() !== comms.join() && logistics.includes('esther'), logistics.join());
  check('reasons and gaps are shown', /mandatory requirements met/.test(await body()) && /(Evidence missing|Evidence unverified|Not met)/.test(await body()));
  check('preliminary basis is explained', (await t('result-count').innerText()).includes('not an evaluation score'));
  await d.getByText('Filters', { exact: true }).click();
  await d.locator('input[name="confirmedOnly"]').check();
  const filtered = await names();
  check('a filter changes the results', filtered.length < logistics.length, `${filtered.length} vs ${logistics.length}`);
  await d.locator('input[name="confirmedOnly"]').uncheck();
  await shot('03-discovery');
});

await journey('C CV intake', async () => {
  await nav('Saved Work Passports');
  await page.getByRole('tab', { name: 'From CVs' }).click();
  await t('cv-intake').locator('input[type="file"]').setInputFiles({
    name: 'CV_Claire_synthetic.txt', mimeType: 'text/plain',
    buffer: Buffer.from('Claire Niyonsaba\nEmail: claire.niyonsaba@example.com\nLocation: Bujumbura, Burundi\nEXPERIENCE\nCommunications Lead — Umoja Health Network (Fictional) | 2018-02 – 2024-12 | Bujumbura\n- Led bilingual communications campaigns.\nEDUCATION\nBachelor degree in Communications — Great Lakes University (Fictional) | 2014\nHobbies: hill walking\n'),
  });
  await t('cv-review').waitFor();
  check('uncertain lines are listed, not guessed', (await t('cv-review').innerText()).includes('not interpreted'));
  await t('cv-review').locator('input[name="headline"]').fill('Public health communications lead');
  await shot('04-cv-review');
  await t('save-draft').click();
  check('private draft saved', (await t('cv-draft').innerText()).includes('Private, unclaimed'));
  await openAssignment('Lake water');
  await tab('discovery');
  await find();
  const card = person('candidate', 'member-901');
  check('draft is discovered for the role', await card.isVisible());
  check('draft availability is unknown', (await card.innerText()).includes('Availability unknown'));
  await button('Add to shortlist', card).click();
  check('draft shortlisted', (await card.innerText()).includes('Shortlisted'));
});

await journey('E saved passports', async () => {
  const olivier = person('candidate', 'olivier');
  await button('Save', olivier).click();
  check('saved once, then disabled', await button('Saved', olivier).isDisabled());
  await nav('Assignments & bids');
  await t('filter-new').click();
  const form = t('new-assignment');
  await form.locator('input[name="title"]').fill('Second assignment for reuse');
  await form.getByRole('combobox').first().fill('Fictional Lake Water Board');
  await button('Create assignment').click();
  await t('sample-tor-weighted').click();
  await button('Extract team requirements').click();
  await button('Approve and lock requirements').click();
  await nav('Saved Work Passports');
  const value = await page.locator('select[name="target"] option').filter({ hasText: 'Second assignment for reuse — Communications Lead' }).getAttribute('value');
  await page.locator('select[name="target"]').selectOption(value);
  await button('Add to shortlist', person('candidate', 'olivier')).click();
  check('saved passport reused in another assignment', !(await page.getByRole('alert').count()));
  await shot('05-saved');
});

await journey('F comparison', async () => {
  await openAssignment('Lake water');
  await tab('discovery');
  await t('discovery').locator('select[name="role"]').selectOption({ label: 'Communications Lead' });
  await find();
  await button('Add to shortlist', person('candidate', 'olivier')).click();
  await button('Add to shortlist', person('candidate', 'aline')).click();
  await tab('shortlist');
  for (let i = 0; i < 3; i++) await button('Evaluate').click();
  check('three candidates evaluated', (await t('ranked').count()) === 3 && (await page.getByRole('button', { name: 'Evaluate', exact: true }).count()) === 0);
  await tab('evaluation');
  check('the shared evaluation matrix compares them', (await t('team-evaluation').innerText()).includes('Olivier Ndikumana') && (await t('team-evaluation').innerText()).includes('Claire Niyonsaba'));
  await shot('06-matrix');
  await tab('team');
  const prefs = await roleBox(0).innerText();
  check('preference order shown', prefs.includes('Preference 1') && prefs.includes('Preference 2'), prefs.slice(0, 200));
});

await journey('G alternative', async () => {
  const box = roleBox(0);
  const ids = await box.locator('[data-testid="ranked"]').evaluateAll((els) => els.map((e) => e.dataset.person));
  const [first, second] = ids;
  await button('Approach', person('ranked', first)).click();
  await t('request-form').locator('textarea').fill('Are you available from March 2027?');
  await button('Send request').click();
  check('first preference awaiting', (await person('ranked', first).innerText()).includes('Awaiting response'));
  await button('Simulate: unavailable', person('ranked', first)).click();
  check('unavailable recorded and next identified', (await person('ranked', second).innerText()).includes('Next to approach'));
  await button('Approach', person('ranked', second)).click();
  await t('request-form').locator('textarea').fill('Will you join the team?');
  await button('Send request').click();
  check('the firm cannot record interest for an account holder', (await button('Simulate: interested', person('ranked', second)).count()) === 0);
  await persona(second);
  await page.getByRole('button', { name: /Requests/ }).filter({ visible: true }).first().click();
  await button(/Accept/).click();
  await persona('bidder');
  await openAssignment('Lake water');
  await tab('team');
  await button('Confirm as team member', person('ranked', second)).click();
  check('alternative confirmed', (await t('role-selected').first().innerText()).includes('Selected:'));
  check('history preserved', (await person('ranked', first).innerText()).includes('History (2)'));
});

await journey('H readiness', async () => {
  const text = await t('proposed-team').innerText();
  check('one confirmed member', (await t('count-confirmed').innerText()).includes('1'));
  check('vacant roles are counted', (await t('count-vacant').innerText()).includes('2'), await t('count-vacant').innerText());
  check('unreviewed and vacant roles are not ready', /Roles ready\s*0 \/ 3/.test(await t('count-ready').innerText().then((x) => x.replace(/\n/g, ' '))));
  check('vacant roles are labelled', text.includes('Vacant'));
  // A second CV (French layout) fills the logistics role and is left awaiting a reply.
  await nav('Saved Work Passports');
  await page.getByRole('tab', { name: 'From CVs' }).click();
  await t('sample-cv-logistics').click();
  await t('save-draft').click();
  await openAssignment('Lake water');
  await tab('discovery');
  await t('discovery').locator('select[name="role"]').selectOption({ label: 'Supply and Logistics Specialist' });
  await find();
  await button('Add to shortlist', person('candidate', 'member-902')).click();
  await button('Add to shortlist', person('candidate', 'esther')).click();
  await tab('shortlist');
  await button('Evaluate').click();
  await button('Evaluate').click();
  await tab('team');
  check('a mandatory shortfall is never preferred', !(await person('ranked', 'esther').innerText()).includes('Preference'));
  await button('Approach', person('ranked', 'member-902')).click();
  await t('request-form').locator('textarea').fill('Could you share your registration evidence?');
  await button('Send request').click();
  check('a pending role is shown', (await t('count-awaiting').innerText()).includes('1'), await roleBox(1).innerText());
  await shot('07-proposed-team');
});

await journey('I reports and history', async () => {
  await tab('reports');
  await t('make-report-internal').click();
  await t('make-report-team').click();
  await button('Open', t('reports').locator('li').first()).click();
  const content = await t('report-content').innerText();
  check('internal report lists preferences and gaps', content.includes('Preference') && content.includes('Mandatory requirements and evidence gaps'));
  const [download] = await Promise.all([page.waitForEvent('download'), button('Export', t('reports').locator('li').first()).click()]);
  check('report exports', download.suggestedFilename().endsWith('.md'));
  await shot('08-reports');
  await tab('details');
  await button('Mark as completed').click();
  await nav('Assignments & bids');
  await t('filter-past').click();
  await button('Open assignment', t('assignment-row').filter({ hasText: 'Lake water' })).click();
  await tab('reports');
  await button('Open', t('reports').locator('li').first()).click();
  check('completed assignment keeps its report', (await t('report-content').innerText()) === content);
  await tab('evaluation');
  check('historical evaluation is readable', (await body()).includes('This assignment is closed'));
});

await journey('D claim and ownership', async () => {
  await nav('Saved Work Passports');
  await page.getByRole('tab', { name: 'From CVs' }).click();
  await button('Invite to claim', t('cv-draft').first()).click();
  const ref = (await t('claim-reference').innerText()).match(/CLM-\d{4}-[A-Z0-9]+/)[0];
  await persona('visitor');
  await page.goto(`${BASE}/#/sign-in`);
  await t('claim-cv').locator('summary').click();
  await page.locator('input[name="claimReference"]').fill(ref);
  await page.locator('input[name="claimEmail"]').fill('claire.niyonsaba@example.com');
  await button('Review the information').click();
  const claim = t('claim-cv');
  check('claimant sees the extracted details only', (await claim.innerText()).includes('Nothing is published') && !(await claim.innerText()).includes('Preference'));
  await claim.locator('input[name="headline"]').fill('Communications lead (corrected by me)');
  check('private is the default choice', await claim.locator('input[value="private"]').isChecked());
  await claim.locator('input[name="claimPassword"]').fill('Walkthrough-2026');
  await shot('09-claim');
  await t('claim-accept').click();
  await page.waitForTimeout(500);
  check('claimant signed in as owner', (await body()).includes('Claire Niyonsaba'));
  await persona('bidder');
  await nav('Saved Work Passports');
  await page.getByRole('tab', { name: 'From CVs' }).click();
  check('firm can no longer edit the claimed passport', (await t('cv-draft').first().innerText()).includes('cannot edit') && !(await t('cv-draft').first().getByRole('button', { name: 'Correct' }).count()));
});

await journey('J linked buyer assignment', async () => {
  await nav('Assignments & bids');
  await t('filter-active').click();
  await button('Continue team preparation', t('exercise-row').first()).click();
  await t('discovery').waitFor();
  await tab('requirements');
  check('buyer requirements are read-only', !(await page.getByRole('button', { name: 'Amend (new version)' }).count()));
  const confirmOlivier = async (message) => {
    await tab('discovery');
    await find();
    await button('Add to shortlist', person('candidate', 'olivier')).click();
    await tab('shortlist');
    await button('Evaluate').click();
    await tab('team');
    await button(/^(Approach|Ask again or for more)$/, person('ranked', 'olivier')).click();
    await t('request-form').locator('textarea').fill(message);
    await button('Send request').click();
    await persona('olivier');
    await nav('Requests').catch(async () => button(/Requests/).click());
    await button(/Accept/).click();
    await persona('bidder');
    await openAssignment('Communications');
    await tab('team');
    check('reply from Requests shows as interested', (await person('ranked', 'olivier').innerText()).includes('Interested'));
    await button('Confirm as team member', person('ranked', 'olivier')).click();
    await tab('reports');
    await t('prepare-submission').click();
  };
  await confirmOlivier('PRIVATE-NOTE: join our bid?');
  await tab('evaluation');
  await button('Remove', t('team-evaluation')).click();
  await tab('team');
  check('matrix removal clears the confirmed member', (await t('role-selected').first().innerText()).includes('No confirmed team member'));
  await tab('reports');
  const stale = t('linked-submission');
  await stale.getByRole('checkbox').last().check();
  await button(/Submit/, stale).click();
  check('removed nominee blocks the stale submission', (await stale.getByRole('alert').innerText()).includes('not a confirmed team member'));
  await confirmOlivier('PRIVATE-NOTE: new nomination request');
  const linked = t('linked-submission');
  await linked.getByRole('checkbox').last().check();
  await button(/Submit/, linked).click();
  check('authorised snapshot submitted', (await linked.innerText()).includes('submitted'));
  await shot('10-linked-submission');
  await persona('buyer');
  check('buyer sees no private bidder material', !(await body()).includes('PRIVATE-NOTE') && !(await body()).includes('Lake water sector'));
});

await journey('K delegated access', async () => {
  await persona('bidder');
  await nav('Organisation');
  await button('Invite member').click();
  await page.getByLabel(/^Name/).fill('Divine Staff');
  await page.getByText('Choose access').click();
  await page.getByRole('checkbox', { name: /Search for candidates/ }).check();
  await page.getByRole('checkbox', { name: /Manage shortlists and teams/ }).check();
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
  await nav('Discover');
  check('invited staff can search', (await t('candidate').count()) > 0);
  await nav('Saved Work Passports');
  await page.getByRole('tab', { name: 'From CVs' }).click();
  check('invited staff cannot add CVs', await t('intake-not-permitted').isVisible());
  await nav('Assignments & bids');
  check('invited staff cannot create assignments', !(await t('filter-new').count()));
  await shot('11-invited-member');
  await persona('bidder');
  await nav('Organisation');
  await button(/Edit access.*Divine Staff|Edit access for Divine Staff/).click();
  await page.getByRole('checkbox', { name: /Manage shortlists and teams/ }).uncheck();
  await button('Save access').click();
  await persona('member-1');
  await nav('Discover');
  check('revoked permission removes the save action', (await t('candidate').first().getByRole('button', { name: /^Saved?$/ }).count()) === 0);
});

await journey('L isolation', async () => {
  await persona('member-801');
  await nav('Saved Work Passports');
  check('other firm has an empty saved pool', (await body()).includes('Nothing saved yet'));
  await page.getByRole('tab', { name: 'From CVs' }).click();
  check('other firm sees no drafts', (await t('cv-draft').count()) === 0);
  await nav('Assignments & bids');
  const text = await body();
  check('other firm sees no assignments of the first', !text.includes('Lake water') && !text.includes('Second assignment'));
  await nav('Enquiries');
  await t('enquiry-candidates').click();
  check('other firm sees no candidate communications', (await t('engagement').count()) === 0);
});

await journey('M buyer preservation', async () => {
  await persona('buyer');
  await nav('Evaluations');
  const text = await t('team-evaluation').innerText();
  check('buyer evaluation steps unchanged', ['1. Create evaluation', '2. Team requirements', '3. Proposed team', '4. Evaluation matrix', 'Report and Audit'].every((s) => text.includes(s)));
  await button('4. Evaluation matrix').click();
  check('buyer matrix renders the walkthrough', (await t('team-evaluation').innerText()).includes('Olivier Ndikumana'));
  await button('Report and Audit').click();
  check('buyer report and audit renders', (await t('team-evaluation').innerText()).length > 400);
  await nav('Organization');
  check('buyer organisation management renders', (await body()).includes('Invite member'));
  check('bidder-only permission not offered to the buyer', !(await body()).includes('Add candidates from CVs'));
  await shot('12-buyer');
});

await journey('S shared consumers', async () => {
  for (const [id, name, expect] of [['daniel', 'recruitment', 'Northfield'], ['hr', 'organisation HR', 'Cedar'], ['buyer-evaluator', 'buyer evaluator', 'Great Lakes'], ['buyer-approver', 'buyer approver', 'Great Lakes'], ['aline', 'personal', 'Aline']]) {
    const before = errors.length;
    await persona(id);
    check(`${name} opens without errors`, (await body()).includes(expect) && errors.length === before);
  }
});

await journey('O language and mobile', async () => {
  await persona('bidder');
  await button('FR').click();
  await nav('Vue d’ensemble');
  check('French overview', (await body()).includes('Missions et offres'));
  await page.setViewportSize({ width: 390, height: 844 });
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  const go = async (label) => {
    const direct = page.getByRole('button', { name: label, exact: true }).filter({ visible: true });
    if (!(await direct.count())) await page.getByRole('button', { name: /menu|plus|more/i }).filter({ visible: true }).first().click();
    await direct.first().click();
    await page.waitForTimeout(250);
  };
  for (const [label, file] of [['Vue d’ensemble', 'overview'], ['Missions et offres', 'assignments'], ['Découvrir', 'discover'], ['Passeports enregistrés', 'saved'], ['Demandes', 'enquiries']]) {
    await go(label);
    check(`mobile FR ${file}: no horizontal overflow`, (await overflow()) <= 1, String(await overflow()));
    await shot(`13-mobile-fr-${file}`);
  }
  await go('Missions et offres');
  await t('filter-active').click();
  if (await t('assignment-row').count()) {
    await button('Ouvrir la mission', t('assignment-row').first()).click();
    for (const id of ['requirements', 'discovery', 'shortlist', 'evaluation', 'team', 'reports']) {
      await tab(id);
      check(`mobile FR assignment ${id}: no horizontal overflow`, (await overflow()) <= 1, String(await overflow()));
    }
    await shot('14-mobile-fr-reports');
  }
});

await browser.close();
console.log(`\n${passed} passed, ${failures.length} failed, ${errors.length} console/page/network errors`);
for (const f of failures) console.log(`  FAIL ${f}`);
for (const e of errors) console.log(`  ERROR ${e}`);
process.exit(failures.length || errors.length ? 1 : 0);
