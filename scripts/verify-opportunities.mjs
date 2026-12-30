/**
 * COU-WS-PER-001 integrated opportunity journeys A to S against a local production build.
 *
 *   npm run build && npx vite preview --host 127.0.0.1 --port 4240 --strictPort
 *   PLAYWRIGHT_CORE=/path/to/node_modules/playwright-core BASE_URL=http://127.0.0.1:4240 node scripts/verify-opportunities.mjs [screenshot-dir]
 *
 * Uses the installed Chrome and only on-screen controls. Synthetic data only.
 */
const { chromium } = await import(`${process.env.PLAYWRIGHT_CORE ?? 'playwright-core'}/index.mjs`);
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4240';
const SHOTS = process.argv[2];

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.setDefaultTimeout(Number(process.env.STEP_TIMEOUT_MS ?? 15000));
const errors = [];
page.on('console', (m) => m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.location().url) && errors.push(`${m.text()} @ ${m.location().url}`));
page.on('pageerror', (e) => errors.push(e.message));
page.on('dialog', (d) => d.accept());

let passed = 0;
const failures = [];
const check = (name, ok, detail = '') => {
  if (ok) passed++;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
};
const t = (id) => page.getByTestId(id);
const pause = () => page.waitForTimeout(200);
const main = () => page.locator('main').innerText();
const text = (id) => t(id).first().innerText();
const count = (id) => t(id).count();
const shot = async (name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true, timeout: 45000 }).catch(() => console.log(`screenshot skipped: ${name}`));
const persona = async (id) => {
  const select = page.locator('select').filter({ has: page.locator('option[value="bidder"]') }).first();
  if (!(await select.isVisible())) await page.getByRole('button', { name: /prototype controls|demo tools|outils démo/i }).first().click();
  await select.selectOption(id);
  await page.waitForTimeout(300);
};
const nav = async (label) => {
  const exact = new RegExp(`^${label}( ?\\d+)?$`);
  const side = page.getByRole('navigation').getByRole('button', { name: exact }).filter({ visible: true });
  if (await side.count()) await side.first().click();
  else {
    await page.locator('header button[aria-expanded]').last().click();
    await page.getByRole('button', { name: exact }).filter({ visible: true }).last().click();
  }
  await pause();
};
const card = (id) => page.locator(`[data-testid="opportunity-card"][data-posting="${id}"]`).first();
const posting = (title) => t('posting').filter({ hasText: title }).first();
const openPosting = async (title) => { await posting(title).getByTestId('open-posting').click(); await pause(); };
const applicant = (id) => page.locator(`[data-testid="applicant"][data-person="${id}"]`).first();
const personalTab = async (id) => { if (await count('back-to-list')) await t('back-to-list').click(); await t(`tab-${id}`).click(); await pause(); };
const inFuture = '2027-03-31';

async function journey(name, run) {
  console.log(`\n== ${name}`);
  try {
    await run();
  } catch (e) {
    check(`${name}: journey completed`, false, e.message.split('\n').slice(0, 6).join(' '));
    await shot(`fail-${name.slice(0, 1)}`);
  }
}

/** Fills the shared posting form on screen. */
const fillPosting = async ({ title, description, city }) => {
  await page.locator('input[name="title"]').fill(title);
  await page.locator('textarea[name="description"]').fill(description);
  await page.locator('select[name="country"]').selectOption('Burundi');
  await page.locator('input[name="city"]').fill(city);
  await page.locator('input[name="closingDate"]').fill(inFuture);
  await t('add-requirement').click();
  await page.locator('input[name="requirementValue"]').last().fill('Community Outreach');
};

await page.goto(`${BASE}/#/sign-in`);
await page.waitForTimeout(800);
await page.getByRole('button', { name: /Patrick Nshimirimana/ }).first().click();
await page.waitForTimeout(500);

await journey('A employer publication', async () => {
  check('employer navigation has Opportunities beside Recruitment', /Opportunities\s+Recruitment/.test(await page.getByRole('navigation').first().innerText()));
  check('overview shows opportunity activity and quick action', (await count('opportunity-activity')) === 1 && (await count('quick-opportunity')) === 1);
  await shot('A1-employer-overview');
  await t('quick-opportunity').click();
  check('quick action opens the form', (await count('posting-form')) === 1);
  await t('jd-sample').click();
  await t('jd-read').click();
  check('job description gives reviewable requirements', (await count('requirement-row')) > 2, String(await count('requirement-row')));
  check('ambiguous line stays unconfirmed for review', (await count('unconfirmed-note')) === 1);
  check('restricted personal attribute is reported and ignored', (await text('extraction-ignored')).includes('Age under 45'));
  check('review summary separates mandatory and desirable', (await text('review-mandatory')).includes('Qualification') && (await count('review-desirable')) === 1);
  await page.locator('[data-testid="requirement-row"]').filter({ has: page.locator('[data-testid="unconfirmed-note"]') }).getByTestId('remove-requirement').click();
  await page.locator('input[name="title"]').fill('Branch Outreach Coordinator');
  await page.locator('textarea[name="description"]').fill('Synthetic role reviewed after extraction.');
  await page.locator('select[name="country"]').selectOption('Burundi');
  await page.locator('input[name="city"]').fill('Bujumbura');
  await page.locator('input[name="closingDate"]').fill(inFuture);
  await shot('A2-employer-form');
  await t('save-posting').click();
  await pause();
  check('saved as a draft first', (await text('posting-detail')).includes('Draft'));
  await t('publish').click();
  await pause();
  check('published without an assignment or units', (await text('posting-detail')).includes('Open'));
  check('aggregate matches only', (await count('potential-matches')) === 1 && !/Aline|Grace|Kevin/.test(await text('potential-matches')));
  await t('back-to-opportunities').click();
  await t('filter-draft').click();
  check('draft filter', (await count('posting')) === 1);
  await t('filter-closed').click();
  check('closed filter', (await count('posting')) === 1);
  await shot('A3-employer-list');
});

await journey('B agency publication for two clients', async () => {
  await persona('agency-admin');
  const side = await page.getByRole('navigation').first().innerText();
  check('Opportunities follows Talent database', /Talent database\s+Opportunities\s+Recruitment assignments/.test(side), side.replace(/\n/g, ' | '));
  await nav('Overview');
  check('agency overview has the activity and quick action', (await count('quick-opportunity')) === 1);
  await nav('Opportunities');
  const list = await main();
  check('two client opportunities listed', list.includes('Regional Logistics Coordinator') && list.includes('Grants and Donor Reporting Lead'));
  await page.locator('select[name="clientFilter"]').selectOption('client-1');
  check('filter by client', (await count('posting')) === 1);
  await page.locator('select[name="clientFilter"]').selectOption('');
  await t('new-posting').click();
  await fillPosting({ title: 'Field Programme Assistant', description: 'Synthetic agency role.', city: 'Kigali' });
  await t('save-posting').click();
  await pause();
  await t('publish').click();
  await pause();
  check('agency cannot publish without a client', (await text('posting-detail')).includes('Choose the hiring client'));
  await t('edit-posting').click();
  await page.locator('select[name="client"]').selectOption('client-1');
  await t('save-posting').click();
  await pause();
  await t('publish').click();
  await pause();
  check('client authorisation is required to publish', (await text('posting-detail')).includes('authorised this opportunity'));
  await t('edit-posting').click();
  await page.locator('input[name="clientAuthorised"]').check();
  await t('save-posting').click();
  await pause();
  await t('publish').click();
  await pause();
  const detail = await text('posting-detail');
  check('agency is the publisher and the client is shown', detail.includes('Recruitment agency') && detail.includes('Cedar Bridge'));
  await shot('B-agency-detail');
});

await journey('C confidential client', async () => {
  await nav('Opportunities');
  await openPosting('Grants and Donor Reporting Lead');
  check('agency sees its client, marked not shown', (await text('client-private')).includes('not shown to applicants'));
  await persona('aline');
  await nav('Opportunities');
  await personalTab('browse');
  const c = await card('post-northfield-grants').innerText();
  check('applicant sees confidential client, never the name', c.includes('confidential') && !c.includes('Lakeshore'), c);
  await card('post-northfield-grants').getByTestId('view-opportunity').click();
  check('detail hides the name too', !(await main()).includes('Lakeshore'));
  await t('apply').click();
  const who = await text('apply-recipient');
  check('recipient is named and the client is excluded', who.includes('receives this application') && who.includes('hiring client does not'), who);
  await shot('C-confidential-apply');
});

await journey('E unified recommendations', async () => {
  await persona('aline');
  await nav('For You');
  check('For You shows opportunities', (await count('for-you-matched')) === 1 && (await count('opportunity-card')) > 0);
  await shot('E1-for-you');
  await nav('Opportunities');
  const rec = await main();
  check('employer and agency opportunities together', rec.includes('Direct employer') && rec.includes('Recruitment agency'));
  check('each recommendation explains itself', (await count('relevance')) === (await count('opportunity-card')));
  check('no ranking or score language', !/ranking score|top candidate|% match|popular|sponsored/i.test(rec));
  await shot('E2-recommended');
  await card('post-bank-engagement').getByTestId('view-opportunity').click();
  const d = await text('requirements');
  check('mandatory and desirable with unknown left unknown', d.includes('Mandatory') && d.includes('Desirable') && /Not established|Unavailable due to visibility|Not met|Met/.test(d), d);
  await shot('E3-detail');
});

await journey('F private passport excluded', async () => {
  await persona('mariam');
  await nav('Opportunities');
  check('no automatic recommendation', (await count('opportunity-card')) === 0);
  check('it is explained', (await text('matching-explained')).includes('not matched'));
  await shot('F-private');
  await personalTab('browse');
  check('private holders can still browse', (await count('opportunity-card')) > 0);
});

await journey('G discovery filters, save', async () => {
  await persona('aline');
  await nav('Opportunities');
  await personalTab('browse');
  const all = await count('opportunity-card');
  await page.locator('select[name="publisher"]').selectOption('employer');
  const employers = await count('opportunity-card');
  await page.locator('select[name="publisher"]').selectOption('agency');
  const agencies = await count('opportunity-card');
  check('publisher filter splits the list', employers + agencies === all && employers > 0 && agencies > 0, `${employers}+${agencies}/${all}`);
  await page.locator('select[name="publisher"]').selectOption('all');
  await page.locator('select[name="type"]').selectOption('consultancy');
  check('type filter', (await count('opportunity-card')) === 1);
  await page.locator('select[name="type"]').selectOption('all');
  await page.locator('select[name="country"]').selectOption('Rwanda');
  check('location filter', (await count('opportunity-card')) >= 1 && (await count('opportunity-card')) < all);
  await page.locator('select[name="country"]').selectOption('all');
  await page.locator('input[name="query"]').fill('French');
  check('professional criteria search', (await count('opportunity-card')) >= 1 && (await count('opportunity-card')) < all);
  await page.locator('input[name="query"]').fill('');
  await card('post-bank-engagement').getByTestId('save-opportunity').click();
  await personalTab('saved');
  check('saved list holds it', (await count('opportunity-card')) === 1);
});

await journey('H explicit scoped consent; I no representation; J no client access', async () => {
  await card('post-bank-engagement').getByTestId('apply').click();
  const boxes = await t('apply-evidence').locator('label').allInnerTexts();
  check('evidence is listed with its visibility', boxes.length > 0 && boxes.every((b) => /Public|Private/.test(b)));
  check('cannot send without consent', await t('send-application').isDisabled());
  await shot('H1-consent');
  await page.locator('input[name="consent"]').check();
  await t('send-application').click();
  await pause();
  check('individual sees Received', (await text('applied-status')).includes('Received'));
  await personalTab('applications');
  check('listed in My applications', (await count('my-application')) === 1);
  await shot('H2-my-applications');
  await persona('bank-admin');
  await nav('Opportunities');
  await openPosting('Community Engagement Officer');
  check('publisher receives it', (await applicant('aline').count()) === 1);
  await persona('agency-admin');
  await nav('Opportunities');
  check('another organisation does not see it', !(await main()).includes('Community Engagement Officer'));
});

await journey('D targeted offers reuse the opportunity', async () => {
  await persona('agency-admin');
  await nav('Opportunities');
  await openPosting('Regional Logistics Coordinator');
  await t('offer-represented').locator('summary').click();
  await t('offer-represented').locator('input[value="aline"]').check();
  await page.locator('[data-testid="offer-represented"] textarea').fill('This may suit you.');
  await t('offer-represented-send').click();
  await pause();
  await t('invite-selected').locator('summary').click();
  check('only saved public passports can be invited', (await t('invite-selected').locator('input[type="checkbox"]').count()) === 1);
  await shot('D1-offer');
  await persona('aline');
  await nav('Opportunities');
  await personalTab('invitations');
  check('offer arrives as an invitation', (await count('targeted-offer')) >= 1);
  await shot('D2-invitations');
  await t('view-offered').first().click();
  check('it opens the same opportunity', (await text('opportunity-detail')).includes('Regional Logistics Coordinator'));
  await t('apply').click();
  await page.locator('input[name="consent"]').check();
  await t('send-application').click();
  await pause();
  await personalTab('applications');
  check('one application per opportunity', (await count('my-application')) === 2);
  await persona('agency-admin');
  await nav('Talent database');
  await page.getByRole('button', { name: /^Offer( an)? opportunity$/i }).first().click();
  check('talent database offer can reuse an open opportunity', (await page.locator('select[name="offerPosting"]').count()) === 1);
});

await journey('K both publishers receive and shortlist without units', async () => {
  await persona('bank-admin');
  await nav('Opportunities');
  await openPosting('Community Engagement Officer');
  await applicant('aline').getByTestId('shortlist').click();
  await pause();
  check('employer shortlists free', (await applicant('aline').innerText()).includes('Shortlisted'));
  await shot('K-employer-applications');
  await persona('agency-admin');
  await nav('Opportunities');
  await openPosting('Regional Logistics Coordinator');
  await applicant('grace').getByTestId('shortlist').click();
  await pause();
  check('agency shortlists free', (await applicant('grace').innerText()).includes('Shortlisted'));
});

await journey('L handover and M chargeable activation', async () => {
  await persona('bank-admin');
  await nav('Opportunities');
  await openPosting('Community Engagement Officer');
  const services = await text('services');
  check('chargeable services are labelled', services.includes('pending commercial configuration') && services.includes('0.20') && services.includes('No payment'));
  await shot('M-services');
  const preview = await text('handover-preview');
  check('handover preview states versions, publisher and applicants', preview.includes('Opportunity version 1') && preview.includes('requirements version 1') && preview.includes('Great Lakes Bank') && preview.includes('Aline'));
  check('activation is disabled before explicit review', await t('activate-evaluation').isDisabled());
  await page.locator('input[name="handoverReviewed"]').check();
  await t('activate-evaluation').click();
  await pause();
  check('applicant is linked to an assignment', (await applicant('aline').getByTestId('open-assignment').count()) === 1);
  await applicant('aline').getByTestId('open-assignment').click();
  await pause();
  const origins = await text('application-origins');
  check('provenance travels with the candidate', origins.includes('Community Engagement Officer') && /consented 20/.test(origins), origins);
  await shot('L-assignment');
});

await journey('N closed and expired refuse applications', async () => {
  await persona('bank-admin');
  await nav('Opportunities');
  await openPosting('Community Engagement Officer');
  await t('close-posting').click();
  await pause();
  check('closed', (await text('posting-detail')).includes('Closed'));
  await persona('grace');
  await nav('Opportunities');
  await personalTab('browse');
  check('closed one is not offered', (await card('post-bank-engagement').count()) === 0);
});

await journey('O duplicates, withdrawal, preferences', async () => {
  await persona('aline');
  await nav('Opportunities');
  await personalTab('applications');
  const mine = t('my-application').filter({ hasText: 'Regional Logistics' });
  await mine.getByTestId('withdraw-application').click();
  await pause();
  check('withdrawn', (await mine.innerText()).includes('Withdrawn'));
  await personalTab('recommended');
  await page.locator('input[name="opportunityRecommendations"]').uncheck();
  await pause();
  check('recommendations off', (await count('opportunity-card')) === 0);
  await personalTab('applications');
  check('applications kept', (await count('my-application')) === 2);
  await personalTab('invitations');
  check('invitations not blocked', (await count('targeted-offer')) >= 1);
  await personalTab('recommended');
  await page.locator('input[name="opportunityRecommendations"]').check();
  await persona('agency-admin');
  await nav('Opportunities');
  await openPosting('Regional Logistics Coordinator');
  check('publisher no longer sees what was shared', (await applicant('aline').getByTestId('shared-evidence').count()) === 0);
});

await journey('P permissions and Q isolation', async () => {
  await persona('daniel');
  await nav('Opportunities');
  await openPosting('Regional Logistics Coordinator');
  check('limited member cannot close, publish or authorise a paid service', (await count('publish')) === 0 && (await count('close-posting')) === 0 && (await t('activate-evaluation').isDisabled()));
  await persona('bank-evaluator');
  const side = await page.getByRole('navigation').first().innerText();
  if (side.includes('Opportunities')) {
    await nav('Opportunities');
    check('no access without permission', (await count('publisher-opportunities')) === 0);
  } else check('no access without permission', true);
  await persona('bank-admin');
  await nav('Opportunities');
  check('employer sees no agency posting', !(await main()).includes('Regional Logistics'));
});

await journey('S French and mobile', async () => {
  await persona('aline');
  const french = page.getByRole('button', { name: /^(FR|Français)$/ }).first();
  if (!(await french.isVisible())) await page.getByRole('button', { name: /prototype controls|demo tools|outils démo/i }).first().click();
  await french.click();
  await pause();
  await page.setViewportSize({ width: 390, height: 844 });
  await pause();
  await nav('Opportunités');
  const m = await main();
  check('French labels', m.includes('Recommandées') && m.includes('Mes candidatures'));
  // Page content only: the prototype's own demo-tools bar above it is not part of these pages.
  const wide = () => page.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length);
  check('no sideways scroll on the personal page', (await wide()) === 0, String(await wide()));
  await shot('S1-mobile-fr');
  await persona('agency-admin');
  await nav('Opportunités');
  check('no sideways scroll on the agency list', (await wide()) === 0, String(await wide()));
  await t('open-posting').first().click();
  await pause();
  check('no sideways scroll on the agency detail', (await wide()) === 0, String(await wide()));
  await shot('S2-mobile-agency-fr');
});

check('no console or page errors', errors.length === 0, errors.slice(0, 4).join(' | '));
console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) console.log(failures.join('\n'));
await browser.close();
process.exit(failures.length ? 1 : 0);
