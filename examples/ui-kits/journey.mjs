// The same journey in either look: list, create, required, save, reload, edit, leave with unsaved
// changes, related list with lookup, filter, narrow window.
// node journey.mjs http://localhost:5100/preview/shadcn shadcn
import fs from 'node:fs';
import { chromium } from 'playwright-core';

const [, , base, skin] = process.argv;
const words = {
  fluent: { create: 'New', save: 'Save', apply: 'Apply', value: 'Value' },
  shadcn: { create: 'Opret', save: 'Gem', apply: 'Anvend', value: 'Værdi' },
}[skin];

const browser = await chromium.launch({ executablePath: process.env.EAVFW_CHROMIUM || undefined });
const page = await browser.newPage({
  storageState: fs.existsSync('state.json') ? 'state.json' : undefined,
  viewport: { width: 1280, height: 800 },
  locale: 'da-DK',
});
page.setDefaultTimeout(12000);

let failed = 0;
const check = (name, isRight, detail = '') => {
  if (!isRight) failed++;
  console.log(isRight ? 'ok  ' : 'FAIL', name, isRight ? '' : detail);
};
const shot = (name) => page.screenshot({ path: `journey-${skin}-${name}.png` });

const noise = new Set();
page.on('pageerror', (error) => noise.add(error.message.slice(0, 300)));
page.on('console', (message) => message.type() === 'error' && noise.add(message.text()));
const writes = [];
page.on('request', (request) => {
  if (['POST', 'PATCH'].includes(request.method()) && request.url().includes('/records')) {
    writes.push(request.postData());
  }
});

const button = (name) => page.getByRole('button', { name, exact: true });
const field = (name) => page.getByRole('textbox', { name });
const lookup = (name) => page.getByRole('combobox', { name });
const leaveDialog = page.getByRole('alertdialog');
const name = `Journey ${skin} ${Date.now() % 1e6}`;

async function createAndReload() {
  await page.goto(`${base}/permission/`, { timeout: 90000 });
  await page.locator('tbody a').first().waitFor({ timeout: 30000 });
  await shot('list');
  await button(words.create).click();
  await page.waitForURL(/permission\/new/);
  await field('Navn').fill(name);
  await field('Beskrivelse').fill("With 'quotes' & signs");
  await button(words.save).click();
  await page.waitForURL(/permission\/[\da-f-]{36}/);
  check('a new record is saved and opened', writes.length === 1);
  await page.reload();
  await field('Navn').waitFor();
  check('it is there after a reload', (await field('Navn').inputValue()) === name);
  check('Save waits for a change', await button(words.save).isDisabled());
}

async function editAndLeave() {
  await field('Beskrivelse').fill('Edited');
  await button(words.save).click();
  await page.getByText('Gemt', { exact: true }).waitFor();
  check(
    'only the changed field is sent',
    writes.at(-1) === '{"description":"Edited"}',
    writes.at(-1),
  );
  await shot('saved');

  await field('Beskrivelse').fill('Not saved');
  await page.goBack();
  await leaveDialog.waitFor();
  await shot('leave');
  await leaveDialog.getByRole('button', { name: 'Bliv her' }).click();
  await page.waitForURL(/permission\/[\da-f-]{36}/);
  check('staying keeps the text', (await field('Beskrivelse').inputValue()) === 'Not saved');
  await field('Beskrivelse').fill('Edited');
}

async function addRelated() {
  await page.getByRole('tab').nth(1).click();
  await page.waitForURL(/tabName=/);
  await shot('related');
  const related = page.getByRole('tabpanel').getByRole('button', { name: words.create });
  await related.first().click();
  await page.waitForURL(/securityrolepermission\/new/);
  await field('Name').or(field('Navn')).fill(`${name} link`);
  check('the parent is filled in', await showsText(lookup('Permission'), name));
  await button(words.save).click();
  await page.getByText('Udfyld feltet').first().waitFor();
  await shot('required');
  await lookup('Security Role').click();
  const option = page.getByRole('option').first();
  const chosen = (await option.innerText()).trim();
  await option.click();
  check('the lookup shows the choice', await showsText(lookup('Security Role'), chosen));
  await button(words.save).click();
  await page.waitForURL(/securityrolepermission\/[\da-f-]{36}/);
}

/** Waits for the text, which may have to be fetched first. */
async function showsText(control, text) {
  const isShown = ([element, wanted]) => (element.value || element.innerText).includes(wanted);
  return page.waitForFunction(isShown, [await control.elementHandle(), text]).then(
    () => true,
    () => false,
  );
}

async function filterAndNarrow() {
  await page.goto(`${base}/permission/`);
  await page.locator('tbody a').first().waitFor();
  const header = page.getByRole('columnheader').filter({ hasText: 'Navn' });
  await header.getByRole('button').last().click();
  const panel = page.getByRole('dialog', { name: 'Filter' });
  await panel.getByRole('textbox', { name: words.value }).fill(name);
  await panel.getByRole('button', { name: words.apply }).click();
  await page.waitForFunction(() => document.querySelectorAll('tbody tr').length === 1);
  check('the filter finds the record', (await page.locator('tbody').innerText()).includes(name));
  await page.setViewportSize({ width: 390, height: 800 });
  const isTooWide = () => document.documentElement.scrollWidth > window.innerWidth;
  check('nothing sticks out in a narrow window', !(await page.evaluate(isTooWide)));
  await shot('narrow');
}

try {
  await createAndReload();
  await editAndLeave();
  await addRelated();
  await filterAndNarrow();
} catch (error) {
  check('the journey got to the end', false, error.message.slice(0, 500));
  await shot('stopped');
}
const errors = [...noise].filter((text) => !/Download the React|favicon/.test(text));
check('no errors in the browser', errors.length === 0, errors.slice(0, 6).join('\n     '));
await browser.close();
process.exit(failed ? 1 : 0);
