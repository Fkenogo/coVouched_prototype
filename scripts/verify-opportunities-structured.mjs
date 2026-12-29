/**
 * COU-WS-PER-001-OPP-CORR-001 focused structured-opportunity journeys A to O.
 *
 *   npm run build && npx vite preview --host 127.0.0.1 --port 4240 --strictPort
 *   PLAYWRIGHT_CORE=/path/to/node_modules/playwright-core BASE_URL=http://127.0.0.1:4240 node scripts/verify-opportunities-structured.mjs [screenshot-dir]
 *
 * Uses the installed Chrome and on-screen controls. Synthetic data only. Each journey starts
 * from a fresh browser profile so no journey depends on another's data.
 */
import { mkdirSync } from 'node:fs';
const { chromium } = await import(`${process.env.PLAYWRIGHT_CORE ?? 'playwright-core'}/index.mjs`);
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4240';
const SHOTS = process.argv[2];
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const KEY = 'covouched_demo_state_v1';

const browser = await chromium.launch({ channel: 'chrome' });
let page;
let passed = 0;
const failures = [];
const errors = [];
const check = (name, ok, detail = '') => {
  if (ok) passed++;
  else failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
};

const t = (id) => page.getByTestId(id);
const count = (id) => t(id).count();
const pause = () => page.waitForTimeout(200);
const text = async (id) => t(id).first().innerText();
const main = () => page.locator('main').innerText();
const body = () => page.locator('body').innerText();
const click = async (locator) => { await locator.first().click(); await pause(); };
const button = (name, scope = page) => scope.getByRole('button', { name, exact: typeof name === 'string' }).first();
const shot = async (name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true, timeout: 45000 }).catch(() => console.log(`screenshot skipped: ${name}`));

async function journey(name, run) {
  console.log(`\n== ${name}`);
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  page = await context.newPage();
  page.setDefaultTimeout(Number(process.env.STEP_TIMEOUT_MS ?? 15000));
  page.on('console', (m) => m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.location().url) && errors.push(`${name}: ${m.text()} @ ${m.location().url}`));
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  page.on('dialog', (d) => d.accept());
  try {
    await page.goto(`${BASE}/#/sign-in`);
    await page.waitForTimeout(700);
    await button(/Patrick Nshimirimana/).click();
    await pause();
    await run();
  } catch (e) {
    check(`${name}: journey completed`, false, e.message.split('\n').slice(0, 6).join(' '));
    await shot(`fail-${name.slice(0, 1)}`);
  }
  await context.close();
}

const select = () => page.locator('select').filter({ has: page.locator('option[value="bidder"]') }).first();
const persona = async (id) => {
  if (!(await select().isVisible())) await button(/prototype controls|demo tools|outils démo/i).first().click();
  await select().selectOption(id);
  await pause();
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
const setFrench = async () => {
  const mobile = page.locator('button[aria-label="Switch language"]');
  if (await mobile.isVisible()) {
    if ((await mobile.innerText()).trim() !== 'FR') { await mobile.click(); await pause(); }
    return;
  }
  const fr = page.getByRole('button', { name: /^(FR|Français)$/ }).first();
  if (!(await fr.isVisible())) await button(/prototype controls|demo tools|outils démo/i).first().click();
  await fr.click();
  await pause();
};
const setEnglish = async () => {
  const mobile = page.locator('button[aria-label="Switch language"]');
  if (await mobile.isVisible()) {
    if ((await mobile.innerText()).trim() !== 'EN') { await mobile.click(); await pause(); }
    return;
  }
  const en = page.getByRole('button', { name: /^(EN|English)$/ }).first();
  if (!(await en.isVisible())) await button(/prototype controls|demo tools|outils démo/i).first().click();
  await en.click();
  await pause();
};
const fillDetails = async ({ title, description, country = 'Burundi', city = 'Bujumbura', closingDate = '2027-04-15', type, arrangement }) => {
  if (title !== undefined) await page.locator('input[name="title"]').fill(title);
  if (description !== undefined) await page.locator('textarea[name="description"]').fill(description);
  if (country) await page.locator('select[name="country"]').selectOption(country);
  if (city !== undefined) await page.locator('input[name="city"]').fill(city);
  if (closingDate) await page.locator('input[name="closingDate"]').fill(closingDate);
  if (type) await page.locator('select[name="type"]').selectOption(type);
  if (arrangement) await page.locator('select[name="arrangement"]').selectOption(arrangement);
};

const group = (id) => page.locator(`[data-testid="requirement-group-editor"][data-group="${id}"]`);
const openGroup = async (id) => {
  const g = group(id);
  if ((await g.evaluate((e) => e.tagName)) === 'DETAILS' && !(await g.evaluate((e) => e.open))) {
    await g.locator('summary').click();
    await pause();
  }
  return g;
};
const addRow = async (groupId) => {
  const g = await openGroup(groupId);
  await g.getByTestId(groupId === 'skills_languages' ? 'add-requirement' : `add-req-${groupId}`).click();
  await pause();
  return g.locator('[data-testid="requirement-row"]').last();
};
const setKind = async (row, kind) => { await row.locator('select[name="requirementKind"]').selectOption(kind); await pause(); };
const setValue = async (row, value) => {
  const loc = row.locator('[name="requirementValue"]').first();
  const tag = await loc.evaluate((e) => e.tagName);
  if (tag === 'SELECT') await loc.selectOption(value);
  else await loc.fill(value);
};
const setNeed = async (row, need) => row.locator('select[name="requirementNeed"]').selectOption(need);
const stateOf = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), KEY);
const openNewPosting = async () => {
  await nav('Opportunities');
  if (await count('new-posting')) await click(t('new-posting'));
  else await click(t('quick-opportunity'));
  await t('posting-form').waitFor();
};
const fillStructuredBasics = async (rows = []) => {
  for (const spec of rows) {
    const row = await addRow(spec.group);
    if (spec.kind) await setKind(row, spec.kind);
    if (spec.value !== undefined) await setValue(row, spec.value);
    if (spec.need) await setNeed(row, spec.need);
  }
};

// ---------- A: shared Employer structured form, free draft and publish ----------
await journey('A Employer shared structured form, free draft and publish', async () => {
  const institutionalBefore = JSON.stringify((await stateOf()).institutional);
  await openNewPosting();
  for (const id of ['section-extraction', 'form-section-details', 'form-section-requirements', 'form-section-review', 'form-section-distribution']) check(`A form section ${id}`, (await count(id)) === 1);
  const shell = await main();
  check('A four numbered sections', shell.includes('1. Opportunity details') && shell.includes('2. Candidate requirements') && shell.includes('3. Requirements review') && shell.includes('4. Distribution and publication'));
  for (const gid of ['experience', 'projects', 'education', 'skills_languages', 'evidence', 'verification', 'availability']) {
    const g = await openGroup(gid);
    check(`A group ${gid} empty state`, await g.getByTestId('group-empty').first().isVisible());
  }
  const locked = group('restricted_eligibility');
  check('A restricted eligibility group is locked and inactive', (await locked.getAttribute('aria-disabled')) === 'true' && /Locked/.test(await locked.innerText()) && (await locked.locator('button, select').count()) === 0);
  check('A no age or gender requirement kind offered', (await page.locator('select[name="requirementKind"] option[value="age"]').count()) === 0 && (await page.locator('select[name="requirementKind"] option[value="gender"]').count()) === 0);
  await fillStructuredBasics([
    { group: 'experience', kind: 'experience', value: '3', need: 'mandatory' },
    { group: 'projects', kind: 'project', value: 'Baseline survey', need: 'desirable' },
    { group: 'education', kind: 'qualification', value: 'bachelor', need: 'mandatory' },
    { group: 'skills_languages', kind: 'skill', value: 'Grant Reporting', need: 'mandatory' },
    { group: 'skills_languages', kind: 'language', value: 'English', need: 'desirable' },
    { group: 'evidence', kind: 'evidence', value: 'certificate', need: 'desirable' },
    { group: 'verification', kind: 'verification', value: 'confirmed_record', need: 'desirable' },
    { group: 'availability', kind: 'availability', value: 'open_to_consultancy', need: 'desirable' },
    { group: 'availability', kind: 'engagement', value: 'project', need: 'desirable' },
    { group: 'availability', kind: 'available_from', value: '2027-02-01', need: 'desirable' },
    { group: 'skills_languages', kind: 'skill', value: 'Workshop Facilitation', need: 'not_specified' },
  ]);
  const expRow = page.locator('[data-testid="requirement-row"][data-kind="experience"]').first();
  const langRow = page.locator('[data-testid="requirement-row"][data-kind="language"]').first();
  const availRow = page.locator('[data-testid="requirement-row"][data-kind="available_from"]').first();
  check('A numeric, date, qualification and language inputs are structured', (await expRow.locator('[name="requirementValue"]').getAttribute('type')) === 'number' && (await availRow.locator('[name="requirementValue"]').getAttribute('type')) === 'date' && (await page.locator('[data-testid="requirement-row"][data-kind="qualification"] select[name="requirementValue"]').count()) === 1 && (await langRow.locator('select[name="requirementLevel"]').count()) === 1);
  await langRow.locator('select[name="requirementLevel"]').selectOption('professional');
  // Multi-select adds several skills at once. The extra rows stay repeatable and editable.
  const beforeSkills = await page.locator('[data-testid="requirement-row"][data-kind="skill"]').count();
  await page.locator('select[name="multiSkills"]').selectOption(['Community Outreach', 'Stakeholder Communications']);
  await click(t('add-selected-skills'));
  check('A multi-select adds repeatable skill rows', (await page.locator('[data-testid="requirement-row"][data-kind="skill"]').count()) === beforeSkills + 2);
  const needOptions = await page.locator('select[name="requirementNeed"]').first().locator('option').allInnerTexts();
  check('A every ordinary requirement offers Not specified, Mandatory and Desirable', ['Not specified (not used in matching)', 'Mandatory', 'Desirable'].every((x) => needOptions.includes(x)), needOptions.join('|'));
  // Remove one of the skills to demonstrate repeatable removal.
  await page.locator('[data-testid="requirement-row"][data-kind="skill"]').last().getByTestId('remove-requirement').click();
  await pause();
  await fillDetails({ title: 'Employer Structured Pilot', description: 'Structured requirements for a synthetic employer role.', country: 'Burundi', city: 'Bujumbura', closingDate: '2027-04-15', type: 'employment', arrangement: 'onsite' });
  const review = await text('form-section-review');
  check('A review summarises details, mandatory, desirable, verification and evidence', /Employer Structured Pilot/.test(review) && /Mandatory/.test(review) && /Desirable/.test(review) && /Verification requirements/.test(review) && /Supporting evidence requested/.test(review));
  check('A mandatory and desirable summaries separate the needs', /Qualification level/.test(await text('review-mandatory')) && /Grant Reporting/.test(await text('review-mandatory')) && /Language/.test(await text('review-desirable')) && /Certificate/.test(await text('review-evidence')) && /confirmed by an organisation/.test(await text('review-verification')));
  check('A Not specified is not in the active review summary', !(await text('review-mandatory')).includes('Workshop Facilitation') && !(await text('review-desirable')).includes('Workshop Facilitation'));
  check('A amend links target their sections', (await t('amend-details').getAttribute('href')) === '#form-section-details' && (await t('amend-requirements').getAttribute('href')) === '#form-section-requirements' && (await t('amend-distribution').getAttribute('href')) === '#form-section-distribution');
  check('A recipient summary names the employer', (await text('recipient-summary')).includes('Great Lakes Bank'));
  await shot('A1-employer-structured-form');
  await click(t('save-posting'));
  check('A saved first as a draft, manual creation free', /Draft/.test(await text('posting-detail')) && /free/i.test(await body()));
  check('A draft detail shows version 1', /Opportunity version 1 · requirements version 1/.test(await text('posting-versions')));
  await click(t('publish'));
  const detail = await text('posting-detail');
  check('A published free without units or payment', /Open/.test(detail) && (await text('services')).includes('Publication, automatic matching') && (await text('services')).includes('No payment or deduction happens here'));
  check('A publisher detail shows grouped requirements including Not specified rows marked unused', (await count('requirement-group')) >= 6 && /Workshop Facilitation/.test(detail) && /not used in matching/.test(detail));
  check('A structured creation did not change institutional or add billing state', JSON.stringify((await stateOf()).institutional) === institutionalBefore && !/"(billing|payments|rates|charges|invoice|unitsUsed|creditsUsed|subscription|plan)"/i.test(JSON.stringify(await stateOf())));
  await shot('A2-employer-structured-detail');
});

// ---------- B: shared Agency structured form and confidential disclosure controls ----------
await journey('B Agency shared structured form and confidential disclosure controls', async () => {
  await persona('agency-admin');
  await openNewPosting();
  for (const id of ['section-extraction', 'form-section-details', 'form-section-requirements', 'form-section-review', 'form-section-distribution']) check(`B shared form section ${id}`, (await count(id)) === 1);
  check('B agency gets the same locked restricted eligibility group', (await group('restricted_eligibility').getAttribute('aria-disabled')) === 'true');
  await fillStructuredBasics([{ group: 'skills_languages', kind: 'skill', value: 'Grant Reporting', need: 'mandatory' }]);
  await fillDetails({ title: 'Agency Structured Pilot', description: 'Synthetic agency role with a confidential client.', country: 'Burundi', city: 'Bujumbura', closingDate: '2027-05-01', type: 'consultancy', arrangement: 'remote' });
  await click(t('save-posting'));
  check('B draft can be saved without a client', /Draft/.test(await text('posting-detail')));
  await click(t('publish'));
  check('B publish refuses without a hiring client', (await text('posting-detail')).includes('Choose the hiring client'));
  await click(t('edit-posting'));
  await page.locator('select[name="client"]').selectOption('client-2');
  await page.locator('input[name="confidential"]').check();
  await page.locator('input[name="clientAuthorised"]').check();
  await pause();
  check('B confidential recipient is masked in the recipient summary', (await text('recipient-summary')).includes('Confidential hiring client (name withheld from applicants)'));
  const formText = await text('posting-form');
  check('B disclosure controls are primary and the name check is proportionate', formText.includes('Structured disclosure controls above are the main safeguard') && formText.includes('not a guarantee') && formText.includes('an application never grants it'));
  await page.locator('input[name="title"]').fill('Lakeshore Health Trust Programme Advisor');
  await click(t('save-posting'));
  check('B confidential client name in the title is refused', (await text('posting-form')).includes('The title or description names a confidential client'));
  await page.locator('input[name="title"]').fill('Confidential Programme Advisor');
  await page.locator('textarea[name="description"]').fill('Synthetic agency role with a confidential client. No client name is disclosed.');
  await click(t('save-posting'));
  await click(t('publish'));
  const pub = await text('posting-detail');
  check('B agency detail shows client on file and hidden from applicants', /Client on file/.test(pub) && /Lakeshore Health Trust/.test(pub) && /not shown to applicants/.test(pub));
  check('B agency publisher and confidential hiring client are labelled', /Recruitment agency/.test(pub) && /Hiring client: confidential/.test(pub));
  check('B publish is free and services stay labelled', (await text('services')).includes('Publication, automatic matching') && (await text('services')).includes('Estimate pending commercial configuration'));
  await shot('B-agency-structured-detail');
});

// ---------- C: synthetic extraction, ambiguous/unconfirmed, restricted ignored, review ----------
await journey('C Synthetic extraction, unconfirmed publish gate and restricted lines ignored', async () => {
  await openNewPosting();
  await click(t('jd-sample'));
  await click(t('jd-read'));
  check('C sample extraction populates structured groups', (await count('requirement-row')) >= 9);
  for (const kind of ['qualification', 'field', 'experience', 'skill', 'language', 'project', 'evidence', 'verification', 'available_from', 'other']) check(`C extracted kind ${kind}`, (await count('requirement-row') && await page.locator(`[data-testid="requirement-row"][data-kind="${kind}"]`).count()) >= 1);
  const ambiguous = page.locator('[data-testid="requirement-row"]').filter({ has: page.locator('[data-testid="unconfirmed-note"]') }).first();
  check('C ambiguous line stays unconfirmed and Not specified', (await ambiguous.count()) === 1 && (await ambiguous.getAttribute('data-kind')) === 'other' && (await ambiguous.locator('select[name="requirementNeed"]').inputValue()) === 'not_specified');
  check('C restricted age line is reported and ignored', (await text('extraction-ignored')).includes('Age under 45') && (await page.locator('[data-testid="requirement-row"][data-kind="age"]').count()) === 0);
  check('C review separates mandatory, desirable, verification and evidence', /Qualification level/.test(await text('review-mandatory')) && /Minimum years of experience/.test(await text('review-mandatory')) && /Language/.test(await text('review-desirable')) && /confirmed by an organisation/.test(await text('review-verification')) && /Certificate/.test(await text('review-evidence')));
  await fillDetails({ title: 'Monitoring and Reporting Officer (Extracted)', description: 'Synthetic extracted role.', country: 'Burundi', city: 'Bujumbura', closingDate: '2027-05-15' });
  await click(t('save-and-publish'));
  check('C publish is refused while a suggestion is unconfirmed', (await body()).includes('An extracted suggestion is still unconfirmed') && (await count('posting-form')) === 1);
  await ambiguous.getByTestId('remove-requirement').click();
  await pause();
  check('C removing the unconfirmed row clears the warning', (await count('unconfirmed-note')) === 0);
  await click(t('save-and-publish'));
  check('C after review the extracted structured posting publishes', /Open/.test(await text('posting-detail')));
  check('C published detail retains the extracted groups', (await count('requirement-group')) >= 6 && (await count('requirement-row')) >= 9);
  await shot('C-extracted-published');
});

// ---------- D: French review carry-forward on the structured form ----------
await journey('D French review carry-forward on structured requirements', async () => {
  await setFrench();
  await nav('Opportunités');
  if (await count('new-posting')) await click(t('new-posting'));
  else await click(t('quick-opportunity'));
  await t('posting-form').waitFor();
  await click(t('jd-sample'));
  await click(t('jd-read'));
  const shell = await main();
  for (const h of ['1. Détails de l’opportunité', '2. Exigences du candidat', '3. Vérification des exigences', '4. Diffusion et publication']) check(`D French heading ${h}`, shell.includes(h));
  for (const label of ['Expérience professionnelle', 'Projets et missions', 'Formation et qualifications', 'Compétences et langues', 'Justificatifs et documents', 'Exigences de vérification', 'Disponibilité et préférences d’engagement', 'Éligibilité personnelle restreinte']) check(`D French group ${label}`, shell.includes(label));
  const reviewShell = await text('form-section-review');
  check('D French review labels carry forward', /Obligatoire/.test(reviewShell) && /Souhaitable/.test(reviewShell) && /Exigences de vérification/.test(reviewShell) && /Justificatifs demandés/.test(reviewShell));
  check('D French extracted requirement labels and values', /Niveau de qualification/.test(await text('review-mandatory')) && /Licence/.test(await text('review-mandatory')) && /Années d’expérience minimales/.test(await text('review-mandatory')) && /Langue/.test(await text('review-desirable')));
  const ambiguous = page.locator('[data-testid="requirement-row"]').filter({ has: page.locator('[data-testid="unconfirmed-note"]') }).first();
  const needLabel = await ambiguous.locator('select[name="requirementNeed"] option:checked').innerText();
  check('D French ambiguous row is Non précisé and unconfirmed note is French', needLabel.startsWith('Non précisé') && /Ligne ambiguë/.test(await ambiguous.innerText()), await ambiguous.innerText());
  check('D French restricted warning and amend links', (await text('extraction-ignored')).includes('attributs personnels restreints') && (await t('amend-requirements').innerText()).includes('Modifier les exigences') && (await t('amend-distribution').innerText()).includes('Modifier la diffusion'));
  await shot('D-french-structured-review');
});

// ---------- E: realistic multi-group opportunity through publication and statuses ----------
await journey('E Realistic multi-group opportunity, recommendation and structured statuses', async () => {
  const title = 'Monitoring, Evaluation and Reporting Officer (Structured Walkthrough)';
  await openNewPosting();
  await click(t('jd-sample'));
  await click(t('jd-read'));
  await page.locator('[data-testid="requirement-row"]').filter({ has: page.locator('[data-testid="unconfirmed-note"]') }).first().getByTestId('remove-requirement').click();
  await pause();
  const lang = page.locator('[data-testid="requirement-row"][data-kind="language"]').first();
  await lang.locator('select[name="requirementLevel"]').selectOption('professional');
  await setNeed(lang, 'desirable');
  const availability = await addRow('availability');
  await setKind(availability, 'availability');
  await setValue(availability, 'open_to_consultancy');
  await setNeed(availability, 'desirable');
  const engagement = await addRow('availability');
  await setKind(engagement, 'engagement');
  await setValue(engagement, 'project');
  await setNeed(engagement, 'desirable');
  const unspecified = await addRow('skills_languages');
  await setKind(unspecified, 'skill');
  await setValue(unspecified, 'Workshop Facilitation');
  await setNeed(unspecified, 'not_specified');
  await fillDetails({ title, description: 'Design baseline surveys, track programme results and prepare donor reports. Synthetic structured multi-group opportunity.', country: 'Kenya', city: 'Nairobi', closingDate: '2027-03-15', type: 'project', arrangement: 'hybrid' });
  const reviewMandatory = await text('review-mandatory');
  const reviewDesirable = await text('review-desirable');
  check('E review separates mandatory and desirable groups', /Qualification level/.test(reviewMandatory) && /Minimum years of experience/.test(reviewMandatory) && /Grant Reporting/.test(reviewMandatory) && /Language/.test(reviewDesirable) && /Baseline survey/.test(reviewDesirable) && /Availability/.test(reviewDesirable) && /Engagement type/.test(reviewDesirable));
  check('E review includes verification, evidence and distribution', /confirmed by an organisation/.test(await text('review-verification')) && /Certificate/.test(await text('review-evidence')) && /Kenya/.test(await text('review-summary')) && /On the coVouched network/.test(await text('review-summary')));
  check('E Not specified row is absent from active review', !reviewMandatory.includes('Workshop Facilitation') && !reviewDesirable.includes('Workshop Facilitation'));
  await shot('E1-realistic-review');
  await click(t('save-and-publish'));
  const detail = await text('posting-detail');
  check('E published realistic opportunity', /Open/.test(detail) && /Opportunity version 1 · requirements version 1/.test(await text('posting-versions')));
  const groups = await page.locator('[data-testid="requirement-group"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-group')));
  check('E detail shows all seven ordinary requirement groups', ['experience', 'projects', 'education', 'skills_languages', 'evidence', 'verification', 'availability'].every((g) => groups.includes(g)), groups.join(','));
  check('E publisher sees Not specified row marked unused', /Workshop Facilitation/.test(detail) && /not used in matching/.test(detail));
  await shot('E2-employer-structured-detail');

  await persona('aline');
  await nav('Opportunities');
  const alineCard = page.locator('[data-testid="opportunity-card"]').filter({ hasText: title }).first();
  check('E realistic posting is recommended to Aline with a reason', (await alineCard.count()) === 1 && /public passport shows|Partly relevant/.test(await alineCard.innerText()));
  await alineCard.getByTestId('view-opportunity').click();
  await pause();
  const alineDetail = await text('opportunity-detail');
  check('E Aline detail shows Met, Not established and visibility-restricted statuses', /Met/.test(alineDetail) && /Not established/.test(alineDetail) && /Unavailable due to visibility/.test(alineDetail));
  check('E statuses are explained, not scored', (await count('requirement-reason')) >= 5 && /inferred from the title/.test(alineDetail) && /private and are not part of a public Work Passport/.test(alineDetail) && /available-from date/.test(alineDetail), `${await count('requirement-reason')} reasons`);
  check('E public applicant view excludes Not specified and private evidence', !alineDetail.includes('Workshop Facilitation') && /matching-legend/.test(await page.content()));
  check('E no ranking, score or automatic hiring language', !/ranking score|top candidate|% match|popular|sponsored|automatic hiring/i.test(alineDetail));
  await shot('E3-personal-structured-detail');

  await persona('kevin');
  await nav('Opportunities');
  const kevinCard = page.locator('[data-testid="opportunity-card"]').filter({ hasText: title }).first();
  check('E Kevin also receives the realistic posting', (await kevinCard.count()) === 1);
  await kevinCard.getByTestId('view-opportunity').click();
  await pause();
  const kevinDetail = await text('opportunity-detail');
  check('E Kevin shows Not met for a differing availability, with reason', /Not met/.test(kevinDetail) && /Public availability shows a different status/.test(kevinDetail) && /Not established/.test(kevinDetail) && /Unavailable due to visibility/.test(kevinDetail));
  await shot('E4-kevin-not-met');

  await persona('mariam');
  await nav('Opportunities');
  check('E private passport gets no automatic recommendation', (await count('opportunity-card')) === 0 && (await text('matching-explained')).includes('Private passports are never matched'));
  await click(t('tab-browse'));
  check('E private passport can still browse', (await count('opportunity-card')) > 0);
  await shot('E5-private-excluded');
});

// ---------- F: scoped application consent and free manual shortlist ----------
await journey('F Application evidence consent and free manual shortlisting', async () => {
  await persona('aline');
  await nav('Opportunities');
  await page.locator('[data-testid="opportunity-card"][data-posting="post-bank-mel"]').first().getByTestId('view-opportunity').click();
  await pause();
  await click(t('apply'));
  check('F apply review names the recipient and never a client for an employer', /Great Lakes Bank receives this application/.test(await text('apply-recipient')) && !/hiring client/.test(await text('apply-recipient')));
  const boxes = await t('apply-evidence').locator('label').allInnerTexts();
  check('F evidence items each show Public or Private and stay explicitly consented', boxes.length > 0 && boxes.every((b) => /Public|Private/.test(b)));
  check('F send is refused before consent', await t('send-application').isDisabled());
  await page.locator('input[name="consent"]').check();
  await click(t('send-application'));
  check('F application is received free', (await text('applied-status')).includes('Received'));
  await click(t('back-to-list'));
  await click(t('tab-applications'));
  check('F application appears in My applications', (await count('my-application')) === 1);
  await shot('F1-applied');

  await persona('bank-admin');
  await nav('Opportunities');
  await page.locator('[data-testid="posting"][data-posting="post-bank-mel"]').getByTestId('open-posting').click();
  await pause();
  const aline = page.locator('[data-testid="applicant"][data-person="aline"]').first();
  check('F publisher receives the application with shared evidence', (await aline.count()) === 1 && (await aline.getByTestId('shared-evidence').count()) === 1);
  check('F shortlisting is free and manual', /Shortlist \(free\)/.test(await aline.innerText()));
  await aline.getByTestId('shortlist').click();
  await pause();
  check('F manual shortlist updates status without units', /Shortlisted/.test(await aline.innerText()) && (await body()).includes('No units used'));
  check('F potential matches stay aggregate only', (await count('potential-matches')) === 1 && !/Aline|Grace|Kevin/.test(await text('potential-matches')));
  const services = await text('services');
  check('F core actions are free and chargeable services stay pending configuration', services.includes('free') && services.includes('pending commercial configuration') && services.includes('No payment or deduction happens here'));
  await shot('F2-shortlist-free');
});

// ---------- G: evaluation handover review, versions and provenance ----------
await journey('G Evaluation handover review, freeze and provenance', async () => {
  await persona('aline');
  await nav('Opportunities');
  await page.locator('[data-testid="opportunity-card"][data-posting="post-bank-mel"]').first().getByTestId('view-opportunity').click();
  await pause();
  await click(t('apply'));
  await page.locator('input[name="consent"]').check();
  await click(t('send-application'));
  await persona('bank-admin');
  await nav('Opportunities');
  await page.locator('[data-testid="posting"][data-posting="post-bank-mel"]').getByTestId('open-posting').click();
  await pause();
  const aline = page.locator('[data-testid="applicant"][data-person="aline"]').first();
  await aline.getByTestId('shortlist').click();
  await pause();
  check('G no handover exists before approval', (await count('handover-record')) === 0);
  const preview = await text('handover-preview');
  check('G preview states versions, publisher, client/recipient and applicants', /Opportunity version 1 · requirements version 1/.test(await text('handover-versions')) && /Publisher: Great Lakes Bank/.test(await text('handover-publisher')) && /The evaluation is for: Great Lakes Bank/.test(await text('handover-recipient')) && /Applicants \(1\): Aline Ndayizeye/.test(await text('handover-applicants')));
  check('G preview hands over the structured requirements grouped', (await t('handover-requirements').getByTestId('requirement-row').count()) >= 10 && /Education and qualifications/.test(await text('handover-requirements')) && /Verification requirements/.test(await text('handover-requirements')));
  check('G approval is disabled until reviewed', await t('activate-evaluation').isDisabled());
  await page.locator('input[name="handoverReviewed"]').check();
  check('G approval is enabled only after explicit review', !(await t('activate-evaluation').isDisabled()));
  await shot('G1-handover-review');
  await click(t('activate-evaluation'));
  const record = await text('handover-record');
  check('G frozen record records date, versions, applicant count and rubric', /2026-12-19 · opportunity v1 · requirements v1 · 1 applicant\(s\) · rubric v1/.test(record), record);
  check('G applicant is linked to an assignment', (await aline.getByTestId('open-assignment').count()) === 1);
  await aline.getByTestId('open-assignment').click();
  await pause();
  const origins = await text('application-origins');
  check('G provenance travels to the assignment', /Aline Ndayizeye/.test(origins) && /Monitoring, Evaluation and Reporting Officer/.test(origins) && /consented 2026-12-19/.test(origins));
  await shot('G2-handover-assignment');
});

// ---------- H: edit after handover never silently rewrites the rubric ----------
await journey('H Edit after handover refuses silent rubric rewrite and offers a new assignment', async () => {
  await persona('aline');
  await nav('Opportunities');
  await page.locator('[data-testid="opportunity-card"][data-posting="post-bank-mel"]').first().getByTestId('view-opportunity').click();
  await pause();
  await click(t('apply'));
  await page.locator('input[name="consent"]').check();
  await click(t('send-application'));
  await persona('bank-admin');
  await nav('Opportunities');
  await page.locator('[data-testid="posting"][data-posting="post-bank-mel"]').getByTestId('open-posting').click();
  await pause();
  const firstApplicant = () => page.locator('[data-testid="applicant"][data-person="aline"]').first();
  await firstApplicant().getByTestId('shortlist').click();
  await pause();
  await page.locator('input[name="handoverReviewed"]').check();
  await click(t('activate-evaluation'));
  check('H first handover approved', (await count('handover-record')) === 1);
  await shot('H1-first-handover');

  await persona('grace');
  await nav('Opportunities');
  await page.locator('[data-testid="opportunity-card"][data-posting="post-bank-mel"]').first().getByTestId('view-opportunity').click();
  await pause();
  await click(t('apply'));
  await page.locator('input[name="consent"]').check();
  await click(t('send-application'));
  await persona('bank-admin');
  await nav('Opportunities');
  await page.locator('[data-testid="posting"][data-posting="post-bank-mel"]').getByTestId('open-posting').click();
  await pause();
  const grace = page.locator('[data-testid="applicant"][data-person="grace"]').first();
  await grace.getByTestId('shortlist').click();
  await pause();
  await click(t('edit-posting'));
  const newReq = await addRow('skills_languages');
  await setKind(newReq, 'skill');
  await setValue(newReq, 'Workshop Facilitation');
  await setNeed(newReq, 'mandatory');
  await click(t('save-posting'));
  check('H edit bumps opportunity and requirement versions', /Opportunity version 2 · requirements version 2/.test(await text('posting-versions')));
  check('H old handover record remains frozen at version 1', (await count('handover-record')) === 1 && /opportunity v1 · requirements v1/.test(await text('handover-record')));
  check('H preview detects changed requirements for the existing assignment', (await count('handover-changed')) === 1 && /These requirements changed after an earlier handover/.test(await text('posting-detail')));
  check('H new requirement is in the new preview', /Workshop Facilitation/.test(await text('handover-requirements')));
  await page.locator('input[name="handoverReviewed"]').check();
  await click(t('activate-evaluation'));
  check('H silent rubric rewrite is refused', (await text('posting-detail')).includes('The requirements changed after an approved handover') && (await count('handover-record')) === 1);
  check('H applicant is not moved into the old assignment', (await grace.getByTestId('open-assignment').count()) === 0);
  await shot('H2-changed-requirements');
  await page.locator('select[name="evaluationAssignment"]').selectOption('');
  await pause();
  check('H choosing a new assignment clears the changed warning', (await count('handover-changed')) === 0);
  await page.locator('input[name="handoverReviewed"]').check();
  await click(t('activate-evaluation'));
  check('H new assignment handover is created and approved', (await count('handover-record')) === 2 && /requirements v2/.test(await t('handover-record').last().innerText()));
  check('H grace now links to the new assignment', (await grace.getByTestId('open-assignment').count()) === 1);
  const handovers = (await stateOf()).opportunityHub.handovers;
  check('H frozen copies differ: first has old requirements, second has the new one', handovers.length === 2 && handovers[0].requirementVersion === 1 && handovers[1].requirementVersion === 2 && !handovers[0].requirements.some((r) => r.value === 'Workshop Facilitation') && handovers[1].requirements.some((r) => r.value === 'Workshop Facilitation') && handovers[0].assignmentId !== handovers[1].assignmentId);
  await shot('H3-new-assignment');
});

// ---------- I: confidential client D49 ----------
await journey('I Confidential client: application never grants presentation consent', async () => {
  await persona('agency-admin');
  await nav('Opportunities');
  await page.locator('[data-testid="posting"][data-posting="post-northfield-grants"]').getByTestId('open-posting').click();
  await pause();
  check('I agency sees its confidential client marked hidden from applicants', /Lakeshore Health Trust/.test(await text('client-private')) && /not shown to applicants/.test(await text('client-private')));
  await persona('aline');
  await nav('Opportunities');
  const card = page.locator('[data-testid="opportunity-card"][data-posting="post-northfield-grants"]').first();
  check('I applicant card never names the confidential client', /confidential/i.test(await card.innerText()) && !/Lakeshore/.test(await card.innerText()));
  await card.getByTestId('view-opportunity').click();
  await pause();
  const detail = await text('opportunity-detail');
  check('I opportunity detail never names the confidential client', !detail.includes('Lakeshore') && /Hiring client: confidential/.test(detail));
  await click(t('apply'));
  const apply = await text('apply-recipient');
  check('I applying tells the person the client does not receive it and applying never grants permission', apply.includes('Northfield') && apply.includes('The hiring client does not receive it (this client is confidential)') && apply.includes('Applying never gives permission to present you to the client') && apply.includes('separate, specific permission naming the recipient and this opportunity'));
  await shot('I1-confidential-apply');
  await page.locator('input[name="consent"]').check();
  await click(t('send-application'));
  check('I application sent without creating any presentation permission', ((await stateOf()).agency.presentations ?? []).length === 0 && (await text('applied-status')).includes('Received'));
  await nav('Requests');
  check('I person has no presentation permission after applying', (await count('my-permission')) === 0);

  await persona('agency-admin');
  await nav('Opportunities');
  await page.locator('[data-testid="posting"][data-posting="post-northfield-grants"]').getByTestId('open-posting').click();
  await pause();
  const aline = page.locator('[data-testid="applicant"][data-person="aline"]').first();
  await aline.getByTestId('shortlist').click();
  await pause();
  check('I confidential handover preview names agency and confidential client context', /Publisher: Northfield/.test(await text('handover-publisher')) && /Lakeshore Health Trust \(confidential to applicants\)/.test(await text('handover-publisher')) && /Confidential hiring client/.test(await text('handover-recipient')));
  await page.locator('input[name="handoverReviewed"]').check();
  await click(t('activate-evaluation'));
  check('I activation creates a frozen handover without any presentation consent', (await count('handover-record')) === 1 && ((await stateOf()).agency.presentations ?? []).length === 0);
  await nav('Recruitment assignments');
  await page.locator('[data-testid="assignment-row"]').filter({ hasText: 'Grants and Donor Reporting Lead' }).getByRole('button', { name: 'Open assignment' }).click();
  await pause();
  await click(t('tab-recommended'));
  const candidate = page.locator('[data-testid="recommend-candidate"][data-person="aline"]').first();
  check('I permission request context names publisher, masked recipient and opportunity', /Northfield/.test(await text('ask-permission-context')) && /the confidential hiring client \(name withheld\)/.test(await text('ask-permission-context')) && /Grants and Donor Reporting Lead/.test(await text('ask-permission-context')) && !/Lakeshore/.test(await text('ask-permission-context')));
  await candidate.getByTestId('ask-permission').click();
  await pause();
  const pres = ((await stateOf()).agency.presentations ?? []).at(-1);
  check('I request stores specific recipient and opportunity scope, not the client name', pres && pres.status === 'awaiting' && pres.consentScope === 'present_to_recipient' && pres.recipientConfidential === true && pres.recipientName === '' && pres.opportunityTitle === 'Grants and Donor Reporting Lead' && pres.requestedByPersonId === 'agency-admin' && !JSON.stringify(pres).includes('Lakeshore') && !JSON.stringify(pres).includes('client-2'));
  await candidate.getByTestId('recommend').click();
  await pause();
  check('I candidate is recommended only for review', /Aline/.test(await text('final-list')));
  await click(t('tab-reports'));
  await click(t('make-client-report'));
  check('I no client report can present the candidate before consent', (await body()).includes('No recommended candidate has permitted presentation yet'));
  await shot('I2-awaiting-consent');

  await persona('aline');
  await nav('Requests');
  const permissionsView = await text('agency-permissions');
  check('I permission request shows the masked recipient, opportunity and specific scope', (await count('my-permission')) === 1 && /Confidential hiring client \(name withheld\)/.test(await text('permission-recipient')) && /Grants and Donor Reporting Lead/.test(permissionsView) && /specific permission lets/.test(await text('permission-scope')) && /separate from applying and from representation/.test(await text('permission-scope')) && /never includes private evidence/.test(await text('permission-scope')) && !/Lakeshore/.test(permissionsView), permissionsView);
  await shot('I3-confidential-permission');
  await click(t('grant-presentation'));
  check('I permission granted to that masked recipient', /Withdraw permission/.test(await text('my-agencies')));

  await persona('agency-admin');
  await nav('Recruitment assignments');
  await page.locator('[data-testid="assignment-row"]').filter({ hasText: 'Grants and Donor Reporting Lead' }).getByRole('button', { name: 'Open assignment' }).click();
  await pause();
  await click(t('tab-reports'));
  await click(t('make-client-report'));
  await click(button(/^Open$/, t('client-reports')));
  check('I consented candidate appears in the client report', /Aline/.test(await text('client-report-content')));
  await click(t('share-client'));
  check('I sharing is recorded', /Shared with client/.test(await text('client-reports')));
  await shot('I4-client-report-shared');

  await persona('aline');
  await nav('Requests');
  await click(button('Withdraw permission'));
  await persona('agency-admin');
  await nav('Recruitment assignments');
  await page.locator('[data-testid="assignment-row"]').filter({ hasText: 'Grants and Donor Reporting Lead' }).getByRole('button', { name: 'Open assignment' }).click();
  await pause();
  await click(t('tab-reports'));
  await click(button(/^Open$/, t('client-reports')));
  check('I withdrawal withholds the report contents', (await count('client-report-content')) === 0 && /withheld/.test(await text('client-reports')));
  await click(t('make-client-report'));
  check('I no new report presents the withdrawn candidate', (await body()).includes('No recommended candidate has permitted presentation yet'));
});

// ---------- J: disclosed client D49 names the recipient ----------
await journey('J Disclosed client: permission names the recipient and opportunity', async () => {
  await persona('agency-admin');
  await nav('Opportunities');
  await page.locator('[data-testid="posting"][data-posting="post-northfield-logistics"]').getByTestId('open-posting').click();
  await pause();
  const grace = page.locator('[data-testid="applicant"][data-person="grace"]').first();
  await grace.getByTestId('shortlist').click();
  await pause();
  check('J disclosed handover preview names the client', /Cedar Bridge/.test(await text('handover-publisher')) && /The evaluation is for: .*Cedar Bridge/.test(await text('handover-recipient')));
  await page.locator('input[name="handoverReviewed"]').check();
  await click(t('activate-evaluation'));
  await nav('Recruitment assignments');
  await page.locator('[data-testid="assignment-row"]').filter({ hasText: 'Regional Logistics Coordinator' }).getByRole('button', { name: 'Open assignment' }).click();
  await pause();
  await click(t('tab-recommended'));
  const candidate = page.locator('[data-testid="recommend-candidate"][data-person="grace"]').first();
  const context = await text('ask-permission-context');
  check('J disclosed recipient is named specifically for this opportunity', /Cedar Bridge/.test(context) && !/confidential hiring client/.test(context) && /Regional Logistics Coordinator/.test(context));
  await candidate.getByTestId('ask-permission').click();
  await pause();
  const pres = ((await stateOf()).agency.presentations ?? []).at(-1);
  check('J request stores disclosed recipient and scope', pres && pres.status === 'awaiting' && pres.recipientConfidential === false && /Cedar Bridge/.test(pres.recipientName) && pres.opportunityTitle === 'Regional Logistics Coordinator' && pres.consentScope === 'present_to_recipient');
  await persona('grace');
  await nav('Requests');
  check('J person sees the named recipient and opportunity in the specific permission', (await count('my-permission')) === 1 && /Cedar Bridge/.test(await text('permission-recipient')) && /Regional Logistics Coordinator/.test(await text('agency-permissions')) && /specific permission lets/.test(await text('permission-scope')));
  await shot('J-disclosed-permission');
  await click(t('grant-presentation'));
  check('J disclosed permission can be granted', /Withdraw permission/.test(await text('my-agencies')));
});

// ---------- K: institution-issued public credential (PR thread 4 UI evidence) ----------
await journey('K Institution-issued credential is publicly shown as issued', async () => {
  await persona('academic-registrar');
  await nav('Academic records');
  if (!(await count('issue-form'))) await click(t('open-issue'));
  const form = t('issue-form');
  await form.locator('[name="holderName"]').fill('Kevin Mwangi');
  await form.locator('[name="holderEmail"]').fill('kevin.mwangi@example.com');
  await form.locator('[name="studentRef"]').fill('HSI-27-401');
  await form.locator('[name="title"]').fill('Professional Certificate in Monitoring (Synthetic)');
  await form.locator('[name="kind"]').selectOption('certificate');
  await form.locator('[name="awardedDate"]').fill('2026-12-10');
  await click(t('issue-submit'));
  await persona('kevin');
  await nav('My Passport');
  const offered = page.locator('[data-testid="offered-record"]').filter({ hasText: 'Monitoring' }).first();
  await offered.waitFor();
  await offered.getByTestId('accept-record').click();
  await pause();
  const credential = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).credentials.find((c) => c.title.includes('Professional Certificate in Monitoring')), KEY);
  check('K accepted credential is private and institution-issued', credential && credential.visibility === 'private' && credential.authenticity === 'issuer_signed');
  // The prototype has no holder control yet for publishing a credential (same documented limit as verify-academic).
  await page.evaluate(([k, id]) => { const s = JSON.parse(localStorage.getItem(k)); s.credentials.find((x) => x.id === id).visibility = 'public'; localStorage.setItem(k, JSON.stringify(s)); }, [KEY, credential.id]);
  await page.reload();
  await page.waitForTimeout(700);
  await nav('My Passport');
  await click(t('preview-passport'));
  const issued = () => page.locator('[data-testid="public-credential"]').filter({ hasText: 'Professional Certificate in Monitoring' }).first();
  const pub = await issued().innerText();
  check('K public passport shows Issued by the institution', pub.includes('Professional Certificate in Monitoring') && /Issued by the institution/.test(pub) && !/Not confirmed by the institution/.test(pub), pub);
  await shot('K-institution-issued');
  await setFrench();
  await pause();
  const pubFr = await issued().innerText();
  check('K French public passport says Délivrée par l’établissement, not unconfirmed', /Délivrée par l’établissement/.test(pubFr) && !/Non confirmée par l’établissement/.test(pubFr), pubFr);
});

// ---------- L: mobile bottom navigation at 390px and 360px, EN and FR ----------
await journey('L Personal mobile bottom-nav fits Opportunities at 390px and 360px EN/FR', async () => {
  await persona('aline');
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    await pause();
    for (const lang of ['EN', 'FR']) {
      if (lang === 'FR') await setFrench(); else await setEnglish();
      await pause();
      const audit = await page.evaluate(() => {
        const nav = document.querySelector('nav[aria-label="Mobile personal navigation"]');
        if (!nav) return null;
        return [...nav.querySelectorAll('button')].map((b) => {
          const span = b.querySelector('[data-testid="mobile-nav-label"]');
          const br = b.getBoundingClientRect();
          const sr = span.getBoundingClientRect();
          return { label: span.textContent, fits: sr.left >= br.left - 0.5 && sr.right <= br.right + 0.5 && span.scrollWidth <= span.clientWidth + 1 && b.scrollWidth <= b.clientWidth + 1, ws: getComputedStyle(span).whiteSpace, sw: span.scrollWidth, cw: span.clientWidth };
        });
      });
      const wanted = lang === 'FR' ? 'Opportunités' : 'Opportunities';
      const item = audit?.find((x) => x.label === wanted);
      check(`L ${width}px ${lang} bottom nav has ${wanted}`, Boolean(item));
      check(`L ${width}px ${lang} all bottom-nav labels fit with no truncation`, Boolean(audit && audit.length >= 4 && audit.every((x) => x.fits && x.ws === 'nowrap')), JSON.stringify(audit));
      const mobileNav = page.getByRole('navigation', { name: 'Mobile personal navigation' });
      const navButton = mobileNav.getByRole('button', { name: wanted, exact: true });
      check(`L ${width}px ${lang} accessible name is unchanged`, (await navButton.count()) === 1);
      await navButton.click();
      await pause();
      const wide = await page.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length);
      check(`L ${width}px ${lang} Opportunities page opens with no sideways content`, (await count('personal-opportunities')) === 1 && wide === 0, String(wide));
      await shot(`L-${width}-${lang.toLowerCase()}-nav`);
    }
  }
});

// ---------- M: commercial boundaries, permissions and isolation ----------
await journey('M Commercial boundary, permissions and publisher isolation', async () => {
  const before = JSON.stringify((await stateOf()).institutional);
  await openNewPosting();
  await fillStructuredBasics([
    { group: 'experience', kind: 'experience', value: '2', need: 'mandatory' },
    { group: 'education', kind: 'qualification', value: 'bachelor', need: 'mandatory' },
    { group: 'projects', kind: 'project', value: 'Baseline survey', need: 'desirable' },
    { group: 'verification', kind: 'verification', value: 'confirmed_record', need: 'desirable' },
  ]);
  await fillDetails({ title: 'Free Structured Boundary Check', description: 'Synthetic free structured opportunity.', country: 'Burundi', city: 'Bujumbura', closingDate: '2027-06-01' });
  await click(t('save-and-publish'));
  check('M structured creation and publication are free and not unit-gated', /Open/.test(await text('posting-detail')) && /Publication is free/.test(await page.locator('body').innerText()) === false && /free/i.test(await text('services')));
  const services = await text('services');
  check('M chargeable services are labelled without a payment', (await count('chargeable-service')) === 4 && services.includes('Estimate pending commercial configuration') && services.includes('0.20') && services.includes('No payment or deduction happens here'));
  check('M no institutional or billing state changed on structured creation/publication', JSON.stringify((await stateOf()).institutional) === before && !/"(billing|payments|rates|charges|invoice|unitsUsed|creditsUsed|subscription|plan)"/i.test(JSON.stringify(await stateOf())));
  const afterPublish = JSON.stringify((await stateOf()).institutional);

  await persona('aline');
  await nav('Opportunities');
  const created = page.locator('[data-testid="opportunity-card"]').filter({ hasText: 'Free Structured Boundary Check' }).first();
  await created.getByTestId('apply').click();
  await page.locator('input[name="consent"]').check();
  await click(t('send-application'));
  await persona('bank-admin');
  await nav('Opportunities');
  const posting = page.locator('[data-testid="posting"]').filter({ hasText: 'Free Structured Boundary Check' }).first();
  await posting.getByTestId('open-posting').click();
  await pause();
  const applicant = page.locator('[data-testid="applicant"][data-person="aline"]').first();
  await applicant.getByTestId('shortlist').click();
  await pause();
  check('M application and manual shortlist do not change institutional or billing state', JSON.stringify((await stateOf()).institutional) === afterPublish && !/"(billing|payments|rates|charges|invoice|unitsUsed|creditsUsed|subscription|plan)"/i.test(JSON.stringify(await stateOf())));
  await page.locator('input[name="handoverReviewed"]').check();
  await click(t('activate-evaluation'));
  check('M activation is a labelled simulation and deducts no units', /Evaluation activated \(simulated\)\. No units were deducted\./.test(await body()) && (await count('handover-record')) === 1);
  check('M activation introduces no billing state and deducts no units', !/"(billing|payments|rates|charges|invoice|unitsUsed|creditsUsed|subscription|plan)"/i.test(JSON.stringify(await stateOf())) && !/unitsUsed|creditsUsed/.test(JSON.stringify(await stateOf())));

  await persona('daniel');
  await nav('Opportunities');
  await page.locator('[data-testid="assignment-row"]').count();
  const danielList = await main();
  check('M limited agency member can see opportunities but not publish or close', danielList.includes('Regional Logistics Coordinator') && (await count('publish')) === 0 && (await count('close-posting')) === 0);
  await page.locator('[data-testid="posting"][data-posting="post-northfield-logistics"]').getByTestId('open-posting').click();
  await pause();
  check('M limited member cannot authorise the chargeable service', await t('activate-evaluation').isDisabled());

  await persona('agency-admin');
  await nav('Opportunities');
  check('M agency does not see employer opportunities', !(await main()).includes('Free Structured Boundary Check') && !(await main()).includes('Community Engagement Officer'));
  await persona('bank-admin');
  await nav('Opportunities');
  check('M employer does not see agency opportunities', !(await main()).includes('Regional Logistics Coordinator'));

  await persona('bank-evaluator');
  const side = await page.getByRole('navigation').first().innerText();
  if (side.includes('Opportunities')) {
    await nav('Opportunities');
    check('M evaluator without opportunity permission sees no opportunity publisher screen', (await count('publisher-opportunities')) === 0);
  } else check('M evaluator without opportunity permission has no Opportunities navigation', true);
});

// ---------- N: French matching and handover labels ----------
await journey('N French structured matching and handover labels carry forward', async () => {
  await persona('aline');
  await setFrench();
  await nav('Opportunités');
  const card = page.locator('[data-testid="opportunity-card"][data-posting="post-bank-mel"]').first();
  await card.getByTestId('view-opportunity').click();
  await pause();
  const detail = await text('opportunity-detail');
  check('N French detail group and need labels', detail.includes('Exigences de vérification') && detail.includes('Disponibilité et préférences d’engagement') && detail.includes('Obligatoire') && detail.includes('Souhaitable'));
  check('N French matching statuses and explanation', detail.includes('Remplie') && detail.includes('Non établi') && detail.includes('Indisponible (visibilité)') && /déduit de l’intitulé/.test(detail) && detail.includes('pas un jugement d’aptitude'));
  check('N French public view excludes the Not specified row', !detail.includes('Workshop Facilitation'));
  await persona('bank-admin');
  await nav('Opportunités');
  await page.locator('[data-testid="posting"][data-posting="post-bank-engagement"]').getByTestId('open-posting').click();
  await pause();
  const applicant = page.locator('[data-testid="applicant"]').first();
  await applicant.getByTestId('shortlist').click();
  await pause();
  check('N French handover preview labels versions, publisher, recipient and applicants', /Version de l’opportunité 1 · version des exigences 1/.test(await text('handover-versions')) && /Publieur : Great Lakes Bank/.test(await text('handover-publisher')) && /L’évaluation est destinée à : Great Lakes Bank/.test(await text('handover-recipient')) && /Candidatures \(1\)/.test(await text('handover-applicants')));
  check('N French structured handover requirements and approval label', /Formation et qualifications/.test(await text('handover-requirements')) && /Compétences et langues/.test(await text('handover-requirements')) && (await t('activate-evaluation').innerText()).includes('Approuver la remise et activer l’évaluation (payant)') && /J’ai vérifié ces exigences structurées/.test(await text('handover-preview')));
  await shot('N-french-handover');
});

// ---------- O: withdrawal, recommendation opt-out and closed visibility ----------
await journey('O Withdrawal, recommendation opt-out and closed opportunity visibility', async () => {
  await persona('aline');
  await nav('Opportunities');
  const card = page.locator('[data-testid="opportunity-card"][data-posting="post-bank-mel"]').first();
  await card.getByTestId('view-opportunity').click();
  await pause();
  await click(t('apply'));
  await page.locator('input[name="consent"]').check();
  await click(t('send-application'));
  await click(t('back-to-list'));
  await click(t('tab-applications'));
  const mine = t('my-application').filter({ hasText: 'Monitoring, Evaluation and Reporting Officer' }).first();
  await mine.getByTestId('withdraw-application').click();
  await pause();
  check('O withdrawn application is shown as withdrawn', /Withdrawn/.test(await mine.innerText()));
  await click(t('tab-recommended'));
  await page.locator('input[name="opportunityRecommendations"]').uncheck();
  await pause();
  check('O recommendation opt-out stops automatic recommendations', (await count('opportunity-card')) === 0);
  await click(t('tab-applications'));
  check('O applications are kept after opt-out', (await count('my-application')) === 1);
  await click(t('tab-invitations'));
  check('O invitations remain available after opt-out', (await count('invitations')) === 1);
  await click(t('tab-browse'));
  check('O closed opportunity is not offered for browsing', (await page.locator('[data-testid="opportunity-card"][data-posting="post-bank-records"]').count()) === 0);
  await shot('O-withdrawn-opt-out');
  await persona('bank-admin');
  await nav('Opportunities');
  await page.locator('[data-testid="posting"][data-posting="post-bank-mel"]').getByTestId('open-posting').click();
  await pause();
  const aline = page.locator('[data-testid="applicant"][data-person="aline"]').first();
  check('O withdrawn applicant is listed and no shared evidence is shown', /withdrawn/i.test(await aline.innerText()) && (await aline.getByTestId('shared-evidence').count()) === 0);
});

check('no console or page errors across focused journeys', errors.length === 0, errors.slice(0, 6).join(' | '));
console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) console.log(failures.join('\n'));
await browser.close();
process.exit(failures.length ? 1 : 0);
