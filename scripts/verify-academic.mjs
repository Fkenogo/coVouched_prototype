/**
 * COU-WS-ACA-001 browser acceptance journeys A to K against a local production build.
 * (L, preservation of accepted workspaces, is the earlier verify-*.mjs scripts.)
 *
 *   npm run build && npx vite preview --host 127.0.0.1 --port 4200 --strictPort
 *   PLAYWRIGHT_CORE=/path/to/node_modules/playwright-core node scripts/verify-academic.mjs [screenshot-dir]
 *
 * Uses the installed Chrome and only on-screen controls. Synthetic data only.
 */
const { chromium } = await import(`${process.env.PLAYWRIGHT_CORE ?? 'playwright-core'}/index.mjs`);
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4200';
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
const button = (name, scope = page) => scope.getByRole('button', { name, exact: typeof name === 'string' }).first();
const body = () => page.locator('body').innerText();
const shot = async (name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true, timeout: 45000 }).catch(() => console.log(`screenshot skipped: ${name}`));
const pause = () => page.waitForTimeout(250);
const persona = async (id) => {
  const select = page.locator('select').filter({ has: page.locator('option[value="bidder"]') }).first();
  if (!(await select.isVisible())) await button(/prototype controls|commandes du prototype/i).click();
  await select.selectOption(id);
  await pause();
};
const nav = async (label) => {
  await page.getByRole('navigation').getByRole('button', { name: new RegExp(`^${label}( ?\\d+)?$`) }).first().click();
  await pause();
};
const go = async (route) => {
  if (route === 'sign-in') await page.evaluate(() => { location.hash = '#/sign-in'; });
  else await nav(route === 'my-passport' ? 'My Passport' : 'Requests');
  await pause();
};
const count = (id) => t(id).count();
const text = async (id) => t(id).first().innerText();
const click = async (locator) => { await locator.first().click(); await pause(); };
const record = (name) => page.locator('[data-testid="record"]').filter({ hasText: name }).first();
const figure = async (id) => Number((await t(`figure-${id}`).innerText()).match(/\d+\s*$/)?.[0]);
const fill = async (form, name, value) => form.locator(`[name="${name}"]`).fill(value);

async function journey(name, run) {
  console.log(`\n== ${name}`);
  try {
    await run();
  } catch (e) {
    check(`${name}: journey completed`, false, e.message.split('\n').slice(0, 6).join(' '));
    await shot(`fail-${name.slice(0, 1)}`);
  }
}

await page.goto(`${BASE}/#/sign-in`);
await page.waitForTimeout(800);
await button(/Patrick Nshimirimana/).click();
await page.waitForTimeout(500);

await journey('A overview and quick actions', async () => {
  await persona('academic-registrar');
  const side = await page.getByRole('navigation').first().innerText();
  for (const label of ['Overview', 'Verification requests', 'Academic records', 'Graduate onboarding', 'Partnerships', 'Enquiries', 'Organisation', 'Workspace settings', 'Usage and billing']) check(`navigation has ${label}`, side.includes(label), side);
  for (const id of ['pending', 'confirmed', 'issued', 'awaiting', 'programmes']) check(`figure ${id}`, Number.isFinite(await figure(id)));
  await shot('01-overview');
  for (const [action, target] of [['verify', 'academic-verification'], ['issue', 'issue-form'], ['import', 'csv'], ['invite', 'step-invite']]) {
    await nav('Overview');
    await click(t(`quick-${action}`));
    check(`quick action ${action} opens its workflow`, await t(target).first().isVisible());
  }
});

await journey('B individual verification', async () => {
  await persona('kevin');
  await go('my-passport');
  const form = t('add-qualification');
  await click(form.locator('summary'));
  await fill(form, 'qualification', 'Certificate in Bookkeeping (Synthetic)');
  await fill(form, 'institution', 'Horizon Skills Institute');
  await fill(form, 'awarded', '2025-06-30');
  await form.locator('[data-testid=declare-kind]').selectOption('certificate');
  await click(t('declare'));
  const mine = () => page.locator('[data-testid="qualification"]').filter({ hasText: 'Certificate in Bookkeeping' });
  check('declared qualification listed', (await mine().count()) === 1);
  await click(mine().getByTestId('request-verification'));
  check('request status shown', (await mine().getByTestId('request-status').innerText()).includes('Verification requested'));
  await persona('academic-registrar');
  await nav('Verification requests');
  const request = () => page.locator('[data-testid="request"]').filter({ hasText: 'Certificate in Bookkeeping' });
  await click(request().getByTestId('clarify'));
  check('clarification needs a note', (await count('academic-error')) === 1);
  await request().getByTestId('request-note').fill('Please give your student reference.');
  await click(request().getByTestId('clarify'));
  check('clarification requested', (await request().innerText()).includes('Clarification requested'));
  await shot('02-verification');
  await persona('kevin');
  await go('my-passport');
  await t('my-reply').first().fill('My reference is HSI-25-044.');
  await click(t('my-reply-send'));
  await persona('academic-registrar');
  await nav('Verification requests');
  await click(request().getByTestId('confirm'));
  check('request confirmed', (await request().innerText()).includes('Confirmed'));
  await persona('kevin');
  await go('my-passport');
  check('outcome on the qualification', (await mine().innerText()).match(/Confirmed/i) !== null, await mine().innerText());
});

await journey('C institution-initiated confirmation', async () => {
  await persona('grace');
  await go('my-passport');
  check('invitation offered to Grace', (await count('offered-record')) >= 1);
  await shot('03-offered');
  await click(t('accept-record'));
  check('accepted and gone from offers', (await count('offered-record')) === 0, await body().then((b) => b.slice(0, 200)));
  check('confirmed standing on passport', /Confirmed by the institution|Institution.confirmed/i.test(await text('academic-passport')), (await text('academic-passport')).slice(0, 500));
});

await journey('D lightweight response', async () => {
  await persona('academic-dean');
  check('scoped requests shown without a workspace', (await count('lightweight-academic')) === 1);
  const before = await count('light-request');
  check('at least one request', before >= 1, String(before));
  await shot('04-lightweight');
  await click(t('light-confirm'));
  check('request answered', (await count('light-request')) === before - 1);
});

await journey('M awarding authority (CORR-001)', async () => {
  // The dean has already confirmed Horizon's own award in D. Kevin's degree is another institution's.
  await persona('academic-dean');
  const wrong = () => page.locator('[data-testid="light-request"]').filter({ hasText: 'BSc Information Design' });
  check('lightweight: no confirm on another institution’s award', (await wrong().getByTestId('light-confirm').count()) === 0 && (await wrong().getByTestId('light-not-our-award').count()) === 1);
  await shot('04b-lightweight-not-our-award');
  await click(wrong().getByTestId('light-return'));
  check('lightweight: returned to the individual', (await wrong().count()) === 0);
  await persona('kevin');
  await go('my-passport');
  const degree = page.locator('[data-testid="qualification"][data-credential="cred-kevin-degree"]');
  check('holder told it was returned', (await degree.getByTestId('request-status').innerText()).includes('did not award'));
  check('holder offered no other institution', (await degree.getByTestId('request-verification').count()) === 0 && (await degree.getByTestId('no-verification-route').count()) === 1);
  await persona('academic-registrar');
  await nav('Verification requests');
  const other = () => page.locator('[data-testid="request"][data-request="cvreq-grace-registration"]');
  check('workspace: no official action on another body’s award', (await other().getByTestId('confirm').count()) + (await other().getByTestId('decline').count()) + (await other().getByTestId('clarify').count()) === 0);
  await shot('02b-workspace-not-our-award');
  await click(other().getByTestId('return-request'));
  check('workspace: returned', (await other().innerText()).includes('not our award'));
});

await journey('E individual issuance', async () => {
  await persona('academic-registrar');
  await nav('Academic records');
  if (!(await count('issue-form'))) await click(t('open-issue'));
  const form = t('issue-form');
  await click(t('issue-submit'));
  check('incomplete issue refused', (await count('academic-error')) >= 1);
  await fill(form, 'holderName', 'Kevin Mwangi');
  await fill(form, 'holderEmail', 'kevin.mwangi@example.com');
  await fill(form, 'studentRef', 'HSI-26-500');
  await fill(form, 'title', 'Professional Certificate in Stores Management (Synthetic)');
  await fill(form, 'awardedDate', '2026-12-01');
  await click(t('issue-submit'));
  check('record in the register with a reference', (await record('Stores Management').getByTestId('reference').count()) === 1);
  await shot('05-records');
  await persona('kevin');
  await go('my-passport');
  const offer = page.locator('[data-testid="offered-record"]').filter({ hasText: 'Stores Management' });
  check('holder receives it', (await offer.count()) === 1);
  await click(offer.getByTestId('accept-record'));
  const mine = page.locator('[data-testid="qualification"]').filter({ hasText: 'Stores Management' });
  check('private and institution-issued', /Private/.test(await mine.innerText()) && /Issued by the institution|Institution.issued/i.test(await mine.innerText()), await mine.innerText());
});

await journey('F cohort import, review, issue and invite', async () => {
  await persona('academic-registrar');
  await nav('Overview');
  await click(t('quick-import'));
  const total = async () => Number((await text('progress')).match(/^(\d+) records/)?.[1]);
  const before = await total();
  await click(t('run-import'));
  check('four rows imported', (await total()) === before + 4, `${before} -> ${await total()}`);
  const problems = await t('problem').evaluateAll((els) => els.map((e) => e.getAttribute('data-problem')));
  check('incomplete row flagged', problems.some((p) => p.includes('incomplete') || p.includes('email')), problems.join('|'));
  check('duplicate flagged', problems.some((p) => p.includes('duplicate')), problems.join('|'));
  await shot('06-import');
  const duplicate = page.locator('[data-testid="problem"][data-problem*="duplicate"]');
  while (await duplicate.count()) await click(duplicate.first().getByTestId('remove-draft'));
  for (const step of ['step-approve', 'step-issue', 'step-invite']) await click(t(step));
  check('Sandra invited', (await record('Sandra Atim').getByTestId('reference').count()) === 1, await record('Sandra Atim').innerText());
  await shot('07-cohort');
});

await journey('G new graduate claim', async () => {
  const reference = (await record('Sandra Atim').getByTestId('reference').innerText()).match(/ACA-\d{4}-[A-Z0-9]+/)[0];
  await persona('visitor');
  await go('sign-in');
  const form = t('academic-claim');
  await fill(form, 'academicReference', reference);
  await fill(form, 'academicEmail', 'someone.else@example.com');
  await fill(form, 'academicPassword', 'synthetic-pass-1');
  await click(t('claim-record'));
  check('wrong email refused', (await form.getByRole('alert').count()) === 1);
  await fill(form, 'academicEmail', 'sandra.atim@example.com');
  await click(t('claim-record'));
  await go('my-passport');
  const passport = await text('academic-passport');
  check('new holder sees the private record', passport.includes('Diploma in Business Management') && passport.includes('Private'), passport.slice(0, 400));
  await shot('08-claimed');
});

await journey('H partnership without representation', async () => {
  await persona('academic-registrar');
  await nav('Partnerships');
  const agency = page.locator('[data-testid="partnership"][data-kind="agency_introduction"]');
  check('agency introduction recorded', (await agency.count()) === 1);
  check('programme linked', (await agency.innerText()).includes('December 2026 graduating cohort'));
  check('no access stated', (await text('academic-partnerships')).includes('A partner gets no access'));
  await shot('09-partnerships');
});

await journey('I provenance, privacy and lifecycle', async () => {
  await persona('academic-registrar');
  await nav('Academic records');
  const row = () => record('Stores Management');
  await click(row().getByTestId('correct'));
  await row().locator('[name="newTitle"]').fill('Professional Certificate in Stores Management, Level 2 (Synthetic)');
  await row().locator('[name="reason"]').fill('Level omitted.');
  await click(row().getByTestId('apply-change'));
  await click(row().getByTestId('history'));
  check('correction keeps the earlier wording', (await row().getByTestId('history-list').innerText()).includes('previously'));
  await click(row().getByTestId('revoke'));
  await row().locator('[name="reason"]').fill('Issued in error.');
  await click(row().getByTestId('apply-change'));
  check('revoked record is kept', (await row().innerText()).includes('Revoked'));
  await persona('kevin');
  await go('my-passport');
  check('holder sees revocation', (await text('academic-passport')).includes('Revoked by the issuer'));
  await persona('academic-registrar');
  await nav('Enquiries');
  check('enquiries listed', (await count('enquiry')) >= 1);
  await t('reply-text').first().fill('Thank you, noted.');
  await click(t('send-reply'));
  await shot('10-enquiries');
});

await journey('J authority and permissions', async () => {
  await persona('academic-admin');
  await nav('Verification requests');
  check('admin told there is no authority', (await text('authority-status').catch(() => text('authority-note'))).includes('not an authorised representative'));
  const confirms = page.getByTestId('confirm');
  check('admin cannot confirm', (await confirms.count()) === 0 || (await confirms.first().isDisabled()));
  await nav('Academic records');
  check('admin cannot issue', (await count('open-issue')) === 0 && (await count('issue-form')) === 0);
  await persona('academic-staff');
  await nav('Academic records');
  check('limited staff cannot issue', (await count('open-issue')) === 0);
  await nav('Graduate onboarding');
  check('limited staff cannot invite', await t('step-invite').isDisabled());
  await shot('11-limited');
  await persona('academic-admin');
  await nav('Usage and billing');
  check('billing states no academic charge', (await count('academic-commercial')) === 1);
  await nav('Organisation');
  check('authorised representatives shown', /representative/i.test(await body()));
  await shot('11b-organisation');
  await persona('mariam');
  const b = await body();
  check('suspended member sees no records', !b.includes('Joel Haguma') && (await count('academic-overview')) === 0);
});

await journey('K French and mobile', async () => {
  await persona('academic-registrar');
  await click(button('FR'));
  await nav('Vue d’ensemble');
  check('French overview', (await text('academic-overview')).includes('Actions rapides'));
  await shot('12-overview-fr');
  await click(t('quick-issue'));
  await shot('13-records-fr');
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [id, name] of [['figure-pending', 'records'], ['quick-actions', 'overview']]) {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    check(`no horizontal scroll on mobile ${name}`, overflow <= 1, `${overflow}px`);
    await shot(`14-mobile-${name}`);
    if (id === 'figure-pending') { await page.setViewportSize({ width: 1280, height: 900 }); await nav('Vue d’ensemble'); await page.setViewportSize({ width: 390, height: 844 }); }
  }
});

await journey('N record type kept on acceptance (CORR-002)', async () => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await persona('academic-registrar');
  if ((await body()).includes('Vue d’ensemble')) await click(button('EN'));
  await nav('Academic records');
  if (!(await count('issue-form'))) await click(t('open-issue'));
  const form = t('issue-form');
  await fill(form, 'holderName', 'Kevin Mwangi');
  await fill(form, 'holderEmail', 'kevin.mwangi@example.com');
  await fill(form, 'studentRef', 'HSI-26-900');
  await fill(form, 'title', 'Licence en logistique');
  await form.locator('[name="kind"]').selectOption('degree');
  await fill(form, 'awardedDate', '2026-12-01');
  await click(t('issue-submit'));
  await persona('kevin');
  await go('my-passport');
  await click(page.locator('[data-testid="offered-record"]').filter({ hasText: 'Licence en logistique' }).getByTestId('accept-record'));
  const KEY = 'covouched_demo_state_v1';
  const stored = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)).credentials.find((c) => c.title === 'Licence en logistique'), KEY);
  const c = await stored();
  check('accepted degree keeps its type', c?.kind === 'degree', JSON.stringify(c));
  check('awarding identity, provenance and privacy kept', c?.issuerOrgId === 'org-horizon' && c?.authenticity === 'issuer_signed' && c?.visibility === 'private', JSON.stringify(c));
  // The one step not done on screen: the prototype has no holder control yet for publishing a credential.
  await page.evaluate(([k, id]) => { const s = JSON.parse(localStorage.getItem(k)); s.credentials.find((x) => x.id === id).visibility = 'public'; localStorage.setItem(k, JSON.stringify(s)); }, [KEY, c.id]);
  await page.reload();
  await page.waitForTimeout(800);
  await persona('hr');
  await nav('Recruitment');
  await click(t('filter-past'));
  await click(t('earlier-employer').locator('summary'));
  await click(t('earlier-evaluations'));
  // The candidate search is the evaluation’s second step.
  await page.getByLabel('Evaluation name (required)').fill('Record type check');
  await click(button('Create and enter requirements by hand'));
  await click(button('Add a position'));
  await click(button('Add a requirement'));
  const team = t('team-evaluation');
  await team.getByLabel('Position', { exact: true }).fill('Logistics Officer');
  await team.getByLabel('Position', { exact: true }).blur();
  const requirement = team.locator('input').and(team.getByLabel('Qualification'));
  await requirement.first().fill('Licence en logistique');
  await requirement.first().blur();
  await pause();
  await team.locator('select').filter({ has: page.locator('option[value="registration"]') }).first().selectOption('registration');
  await team.locator('select').filter({ has: page.locator('option[value="true"]') }).first().selectOption('true');
  await click(button('Approve and lock requirements'));
  await click(button(/3\. Proposed team/));
  await click(page.locator('li, div').filter({ hasText: 'Kevin Mwangi' }).filter({ has: page.getByRole('button', { name: 'Add to role' }) }).last().getByRole('button', { name: 'Add to role' }));
  await click(button(/4\. Evaluation matrix/));
  const row = (await t('matrix-table').locator('tbody tr').filter({ hasText: 'Kevin Mwangi' }).innerText()).replace(/\s+/g, ' ');
  check('the French degree does not meet a registration requirement', row.includes('Not met (0 of 1)') && row.includes('0 item(s)'), row);
  await shot('15-record-type');
});

check('no console or page errors', errors.length === 0, errors.slice(0, 5).join(' | '));
console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) console.log(failures.map((f) => ` - ${f}`).join('\n'));
await browser.close();
process.exit(failures.length ? 1 : 0);
