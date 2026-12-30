/**
 * COU-WS-PER-001 Personal workspace journeys (PER-A to PER-M) against a local production build.
 *
 *   npm run build && npx vite preview --host 127.0.0.1 --port 4220 --strictPort
 *   PLAYWRIGHT_CORE=/path/to/node_modules/playwright-core BASE_URL=http://127.0.0.1:4220 node scripts/verify-personal.mjs [screenshot-dir]
 *
 * Uses the installed Chrome and only on-screen controls. Synthetic data only.
 */
import { mkdirSync } from 'node:fs';
const { chromium } = await import(`${process.env.PLAYWRIGHT_CORE ?? 'playwright-core'}/index.mjs`);
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4220';
const SHOTS = process.argv[2];
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.setDefaultTimeout(6000);
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(e.message));
page.on('dialog', (d) => d.accept());

let passed = 0;
let failed = 0;
const check = (name, ok, detail = '') => {
  ok ? passed++ : failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
};
const t = (id) => page.getByTestId(id);
const pause = () => page.waitForTimeout(200);
const main = () => page.locator('main').innerText();
const shot = async (name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
const select = () => page.locator('select').filter({ has: page.locator('option[value="bidder"]') }).first();
const persona = async (id) => {
  if (!(await select().isVisible())) await page.getByRole('button', { name: /prototype controls/i }).first().click();
  await select().selectOption(id);
  await pause();
};
const nav = async (label) => {
  const side = page.getByRole('navigation').getByRole('button', { name: new RegExp(`^${label}( ?\\d+)?$`) }).filter({ visible: true });
  if (await side.count()) await side.first().click();
  else {
    await page.locator('header button[aria-expanded]').last().click();
    await page.getByRole('button', { name: new RegExp(`^${label}( ?\\d+)?$`) }).filter({ visible: true }).last().click();
  }
  await pause();
};
async function journey(name, run) {
  console.log(`\n== ${name}`);
  try {
    await run();
  } catch (e) {
    check(`${name}: journey completed`, false, e.message.split('\n').slice(0, 5).join(' '));
    await shot(`fail-${name.slice(0, 5)}`);
  }
}
const card = (name) => t('discover-card').filter({ hasText: name }).first();

await page.goto(`${BASE}/#/sign-in`);
await page.waitForTimeout(800);
await page.getByRole('button', { name: /Aline/ }).first().click();
await page.waitForTimeout(400);

await journey('PER-A navigation', async () => {
  const side = await page.getByRole('navigation').first().innerText();
  const all = await page.locator('body').innerText();
  for (const label of ['For You', 'My Passport', 'Discover', 'Requests', 'Connections', 'Profile', 'Settings']) check(`navigation has ${label}`, all.includes(label));
  check('no standalone Recruitment Agencies or Share & Privacy', !/Recruitment Agencies|Share & Privacy|Settings & PWA/.test(side));
});

await journey('PER-B For You', async () => {
  await nav('For You');
  for (const id of ['for-you-welcome', 'for-you-record', 'for-you-attention', 'for-you-opportunities', 'for-you-activity']) check(`shows ${id}`, (await t(id).count()) === 1);
  for (const id of ['quick-add', 'quick-cv', 'quick-verify', 'quick-share']) check(`quick action ${id}`, (await t(id).count()) === 1);
  await shot('01-for-you');
  await nav('Settings');
  await t('personalisation').uncheck();
  await nav('For You');
  check('personalisation off keeps passport, requests and activity', (await t('for-you-record').count()) === 1 && (await t('for-you-attention').count()) === 1 && (await t('for-you-connections').count()) === 0);
  await nav('Settings');
  await t('personalisation').check();
});

await journey('PER-C My Passport', async () => {
  await nav('My Passport');
  const cats = await t('passport-categories').innerText();
  for (const c of ['Work experience', 'Qualifications', 'Professional credentials', 'Skills', 'Recommendations']) check(`category ${c}`, cats.includes(c));
  check('preview and share actions', (await t('preview-passport').count()) === 1 && (await t('share-passport').count()) === 1);
  await t('record-details').first().locator('summary').first().click();
  check('record details expand', await t('record-details').first().evaluate((e) => e.open));
  await shot('02-my-passport');
});

const TITLE = 'Certificate in Field Logistics (Synthetic)';
const mine = () => t('qualification').filter({ hasText: TITLE });
await journey('PER-D and PER-E qualification type, invitation and publication', async () => {
  await nav('My Passport');
  const form = t('add-qualification');
  await form.locator('summary').click();
  await form.locator('input[name="qualification"]').fill(TITLE);
  await form.locator('input[name="institution"]').fill('Lakeside Training Centre (Synthetic)');
  await form.locator('input[name="awarded"]').fill('2024-05-30');
  await t('declare').click();
  check('a record type must be chosen', (await mine().count()) === 0);
  await t('declare-kind').selectOption('certificate');
  await t('declare').click();
  await pause();
  check('added with its recorded type', (await mine().count()) === 1 && (await mine().innerText()).includes('Academic qualification'));
  await mine().getByTestId('invite-institution').click();
  check('invitation recorded, nothing claimed as sent', (await mine().getByTestId('invite-recorded').innerText()).includes('Nothing has been sent'));
  await mine().locator('[data-testid$="-private"]').click();
  await t('preview-passport').click();
  await pause();
  check('private qualification not in the public view', !(await main()).includes(TITLE));
  await nav('My Passport');
  await mine().locator('[data-testid$="-public"]').click();
  await t('preview-passport').click();
  await pause();
  check('published qualification shows publicly', (await main()).includes(TITLE));
  await shot('10-published-qualification');
});

await journey('PER-F discovery cards', async () => {
  await nav('Discover');
  const priv = card('Mariam');
  check('private passport is discoverable', (await priv.getAttribute('data-visibility')) === 'private');
  const text = await priv.innerText();
  check('private card offers Private Work Passport', text.includes('Private Work Passport') && text.includes('controlled by the passport holder'));
  check('public card offers Open Work Passport', (await card('Grace').innerText()).includes('Open Work Passport'));
  await shot('08-discover-cards');
  await priv.screenshot(SHOTS ? { path: `${SHOTS}/09-private-card.png` } : {});
  await card('Grace').screenshot(SHOTS ? { path: `${SHOTS}/09-public-card.png` } : {});
});

await journey('PER-G and H private access: request, approve, withdraw', async () => {
  await nav('Discover');
  await card('Mariam').getByTestId('card-open').click();
  await pause();
  check('restricted details are not shown', (await t('private-passport').count()) === 1 && !(await main()).includes('Work history'));
  await t('access-purpose').fill('Comparing notes on a community health programme');
  await t('access-send').click();
  check('request is pending', (await t('access-pending').count()) === 1);
  await persona('mariam');
  await nav('Requests');
  await shot('03-requests');
  await t('access-approve').click();
  await persona('aline');
  await nav('Discover');
  await card('Mariam').getByTestId('card-open').click();
  await pause();
  check('approved viewer opens the permitted view', (await t('private-passport').count()) === 0);
  await persona('mariam');
  await nav('Requests');
  await t('requests-history').click();
  await t('access-withdraw').click();
  await persona('aline');
  await nav('Discover');
  await card('Mariam').getByTestId('card-open').click();
  await pause();
  check('withdrawal removes access', (await t('private-passport').count()) === 1);
});

await journey('PER-H requests hub', async () => {
  await nav('Requests');
  for (const id of ['requests-received', 'requests-sent', 'requests-history', 'requests-type', 'open-claim']) check(`has ${id}`, (await t(id).count()) === 1);
  await t('requests-history').click();
  check('history lists the access request', (await t('request-list').innerText()).includes('Private passport access'));
  check('evaluation permission is no longer in Requests', !(await main()).includes('permit evaluation'));
});

await journey('PER-I connections', async () => {
  await persona('grace');
  await nav('Connections');
  check('connected passports are shown as cards', (await t('connected-list').getByTestId('discover-card').count()) >= 1);
  check('relationship context is shown', (await t('connection-context').count()) >= 1);
  check('no follower or connection counts', !/followers|\d+ connections/i.test(await main()));
  await shot('04-connections');
  await t('connections-search').fill('zzzz');
  check('search filters the list', (await t('connected-list').count()) === 0);
  await t('connections-search').fill('');
  await persona('aline');
});

await journey('PER-J profile', async () => {
  await nav('Profile');
  await t('profile-headline').fill('Public health communication lead (synthetic)');
  await t('profile-save').click();
  await nav('For You');
  check('saved headline appears elsewhere', (await t('for-you-welcome').innerText()).includes('communication lead'));
  await nav('Profile');
  check('representation is managed here', (await t('agency-active').count()) === 1);
  await shot('05-profile');
});

await journey('PER-K settings', async () => {
  await nav('Settings');
  const view = await t('settings-view').innerText();
  for (const s of ['Privacy and permissions', 'Sharing and access', 'Personalisation', 'Language', 'Notifications', 'Account and security', 'App and device']) check(`section ${s}`, view.includes(s));
  check('no developer controls or terms', !/service worker|typeface|cache recovery|reset demo|PWA/i.test(view));
  check('planned PDF is not claimed', (await t('pdf-planned').innerText()).includes('not available'));
  check('evaluation permission lives here', (await t('evaluation-permission').count()) === 1);
  check('summary preview shown', (await t('summary-preview').count()) === 1);
  await t('summary-skills').uncheck();
  check('hiding skills updates the preview', (await t('summary-preview').getByTestId('discover-tags').count()) <= 1);
  await shot('06-settings');
  await t('visibility-private').check();
  check('private passport can close requests', (await t('allow-requests').count()) === 1);
  await t('visibility-public').check();
});

await journey('PER-M French and 390px', async () => {
  await nav('Settings');
  await t('settings-language').selectOption('fr');
  await page.setViewportSize({ width: 390, height: 844 });
  await pause();
  for (const [label, file] of [['Pour vous', 'for-you'], ['Mon passeport', 'my-passport'], ['Explorer', 'discover'], ['Demandes', 'requests'], ['Relations', 'connections'], ['Profil', 'profile'], ['Paramètres', 'settings']]) {
    await journey(`mobile ${file}`, async () => {
      await nav(label);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      check(`${file}: no sideways scroll`, over <= 1, `${over}px`);
      await shot(`fr-mobile-${file}`);
    });
  }
});

// COU-WS-PER-001-CORR-001. Each journey starts from fresh demo data.
const fresh = async () => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.evaluate(() => localStorage.clear());
  await page.goto(`${BASE}/#/sign-in`);
  await page.reload();
  await page.waitForTimeout(800);
  await page.getByRole('button', { name: /Aline/ }).first().click();
  await page.waitForTimeout(400);
};
const rec = (name) => t('recommendation').filter({ hasText: name }).first();
const PEOPLE = ['for-you-recommended', 'for-you-known'];

await journey('CORR-A to C recommendations', async () => {
  await fresh();
  await nav('For You');
  for (const id of PEOPLE) check(`${id} is populated`, (await t(id).getByTestId('recommendation').count()) >= 2);
  check('shared employer reason', (await rec('Grace').innerText()).includes('Cedar Bridge Communications, in overlapping periods'));
  check('study overlap is only a possibility', (await rec('Olivier').innerText()).includes('Possible overlap at Great Lakes University'));
  check('quick actions and activity remain', (await t('quick-add').count()) === 1 && (await t('for-you-activity').count()) === 1);
  check('nothing claims a viewed passport yet', !(await main()).includes('you viewed'));
  await shot('corr-01-for-you');
  await rec('Olivier').getByTestId('card-open').click();
  await pause();
  await nav('For You');
  check('browsing changes a recommendation', (await rec('Kevin').innerText()).includes('like Work Passports you viewed'));
  await t('for-you-discover').click();
  await pause();
  check('Discover is one step away', (await t('discover-card').count()) > 0);
  await nav('Settings');
  await t('personalisation').uncheck();
  await nav('For You');
  check('personalisation off removes both groups only', (await t('recommendation').count()) === 0 && (await t('for-you-off').count()) === 1 && (await t('for-you-record').count()) === 1);
});

await journey('CORR-D photograph', async () => {
  await fresh();
  const png = await page.screenshot({ clip: { x: 0, y: 0, width: 300, height: 300 } });
  await nav('Profile');
  const choose = () => t('photo-file').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: png });
  await t('photo-file').setInputFiles({ name: 'no.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
  check('a non-picture is refused', (await t('photo-controls').getByRole('alert').count()) === 1);
  await choose();
  await t('photo-preview').waitFor();
  await shot('corr-02-photo-preview');
  await t('photo-use').click();
  await pause();
  check('photo saved with replace and remove', (await t('photo-controls').locator('img').count()) === 1 && (await t('photo-controls').innerText()).includes('Replace photo'));
  await shot('corr-03-photo-saved');
  await nav('For You');
  check('photo shows on For You', (await page.locator('main img').count()) >= 1);
  await nav('Profile');
  await t('photo-remove').click();
  await pause();
  check('removing returns to initials', (await t('photo-controls').locator('img').count()) === 0);
});

await journey('CORR-E and F study dates', async () => {
  await fresh();
  await nav('My Passport');
  const form = t('add-qualification');
  await form.locator('summary').click();
  await form.locator('input[name="qualification"]').fill('Diploma in Rural Communications (Synthetic)');
  await form.locator('input[name="institution"]').fill('Hillview College (Synthetic)');
  await t('declare-kind').selectOption('diploma');
  const picker = async (part, year, month) => {
    await form.locator(`#declare-${part}`).selectOption(year);
    if (month) await form.locator(`#declare-${part}-month`).selectOption(month);
  };
  await picker('start', '2012', '09');
  await picker('end', '2016');
  await form.locator('input[name="awarded"]').fill('2016-07-15');
  await shot('corr-04-qualification-form');
  await t('declare').click();
  await pause();
  const added = t('qualification').filter({ hasText: 'Rural Communications' });
  const dates = await added.getByTestId('qualification-dates').innerText();
  check('period, optional month and separate award date are kept', /2012/.test(dates) && /2016/.test(dates) && /Awarded/.test(dates), dates);
  await shot('corr-05-qualification-saved');
  check('holder can edit their own entry', (await added.getByTestId('edit-qualification').count()) === 1);
});

await journey('CORR-G and H access wording, requests, connections', async () => {
  await fresh();
  await nav('Discover');
  check('count speaks of Work Passports found', /\d+ Work Passports found/.test(await main()));
  check('no create action for an existing holder', (await t('discover-create').count()) === 0);
  await card('Mariam').getByTestId('card-open').click();
  await pause();
  await t('access-purpose').fill('Synthetic request');
  await t('access-send').click();
  await pause();
  await nav('Discover');
  check('card shows the pending state', (await card('Mariam').innerText()).includes('Access requested'));
  await shot('corr-06-access-pending');
  await persona('mariam');
  await nav('Requests');
  check('one actionable presentation for the access request', (await t('access-approve').count()) === 1);
  await shot('corr-07-requests');
  await t('access-approve').click();
  await pause();
  await persona('aline');
  await nav('Discover');
  check('granted access changes the card action', (await card('Mariam').getByTestId('card-open').innerText()).includes('Open Work Passport'));
  await shot('corr-08-access-granted');
  await persona('mariam');
  await nav('Requests');
  await t('requests-history').click();
  await t('access-withdraw').click();
  await pause();
  await persona('aline');
  await nav('Discover');
  check('withdrawal returns the restricted card', (await card('Mariam').innerText()).includes('Private Work Passport'));
  await nav('Requests');
  check('representation request is not listed twice', (await t('request-row').filter({ hasText: /representation/i }).count()) === 0);
  await nav('Connections');
  check('accepted, pending and suggested are populated', (await t('connected-list').count()) === 1 && (await t('pending-list').count()) === 1 && (await t('suggested-list').count()) === 1);
  await shot('corr-09-connections');
});

await journey('CORR-I French and 390px', async () => {
  await fresh();
  await nav('Settings');
  await t('settings-language').selectOption('fr');
  await pause();
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [label, file] of [['Pour vous', 'for-you'], ['Explorer', 'discover'], ['Mon passeport', 'passport'], ['Profil', 'profile'], ['Relations', 'connections'], ['Demandes', 'requests']]) {
    await journey(`CORR mobile ${file}`, async () => {
      await nav(label);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      check(`${file}: no sideways scroll`, over <= 1, `${over}px`);
      await shot(`corr-fr-mobile-${file}`);
    });
  }
});

check('no console or page errors', errors.length === 0, errors.slice(0, 4).join(' | '));
console.log(`\n${passed} passed, ${failed} failed`);
await browser.close();
process.exit(failed ? 1 : 0);
