// Same journey for every skin: list, search, create, required, save, reload, edit, related list with lookup.
import { chromium } from 'playwright-core';
import fs from 'fs';
const [, , portal, skin] = process.argv;
const root = process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1148/';
const b = await chromium.launch({
  executablePath:
    root + fs.readdirSync(root).find((x) => x.startsWith('chrome')) + '/headless_shell',
});
const c = await b.newContext({
  storageState: 'state.json',
  viewport: { width: 1280, height: 800 },
  locale: 'da-DK',
});
const p = await c.newPage();
p.setDefaultTimeout(12000);
let failed = 0;
const ok = (n, v, x = '') => {
  if (!v) failed++;
  console.log(v ? 'ok  ' : 'FEJL', n, x);
};
const noise = [];
p.on('pageerror', (e) => noise.push('PAGEERROR ' + e.message.slice(0, 300)));
p.on('console', (m) => m.type() == 'error' && noise.push(m.text().slice(0, 300)));
p.on('response', (r) => r.status() >= 400 && noise.push(r.status() + ' ' + r.url()));
const writes = [];
p.on('request', (r) => {
  if (['POST', 'PATCH'].includes(r.method()) && r.url().includes('/records'))
    writes.push([r.method(), r.postData()]);
});
const name = `Snit ${skin} ${Date.now() % 1e6}`;
const shot = (n) => p.screenshot({ path: `slice-${skin}-${n}.png` });
const save = () => p.getByRole('button', { name: 'Gem', exact: true });
try {
  await p.goto(`${portal}/preview/${skin}/permission/`, { timeout: 90000 });
  const link = p.locator('table a').first();
  await link.waitFor({ timeout: 30000 });
  ok('liste viser navne', (await link.innerText()).trim().length > 0, await link.innerText());
  await shot('liste');
  await p.getByRole('button', { name: 'Opret', exact: true }).click();
  await p.waitForURL(/permission\/new/);
  const f = p.getByLabel('Navn');
  await f.fill(name);
  await p.getByLabel('Beskrivelse').fill("Prøve med 'citat' & tegn");
  await shot('ny');
  await save().click();
  await p.waitForURL(/permission\/[0-9a-f-]{36}/);
  ok('opret gemmer og åbner posten', writes.at(-1)?.[0] == 'POST');
  await p.reload();
  await f.waitFor();
  ok('værdien er der efter genindlæsning', (await f.inputValue()) == name);
  ok('Gem er slået fra uden ændringer', await save().isDisabled());
  await p.getByLabel('Beskrivelse').fill('Rettet');
  await save().click();
  await p.getByText('Gemt', { exact: true }).waitFor();
  ok(
    'ret sender kun det ændrede felt',
    writes.at(-1)[1] === '{"description":"Rettet"}',
    writes.at(-1)[1],
  );
  await shot('gemt');
  await p.reload();
  await f.waitFor();
  ok(
    'rettelsen er i databasen',
    (await p.getByLabel('Beskrivelse').inputValue()) == 'Rettet' && (await f.inputValue()) == name,
  );
  await p.getByRole('tab').nth(1).click();
  await p.getByRole('button', { name: 'Opret', exact: true }).waitFor();
  await shot('relateret');
  await p.getByRole('button', { name: 'Opret', exact: true }).click();
  await p.waitForURL(/securityrolepermission\/new/);
  await p.locator('#securityrolepermission_name').fill(name + ' kobling');
  const parent = p.locator('#securityrolepermission_permissionid');
  await p.waitForFunction(
    ([s, n]) => {
      const e = document.querySelector(s);
      return (e.value || e.textContent || '').includes(n);
    },
    ['#securityrolepermission_permissionid', name],
  );
  ok('forælderen er udfyldt med navn', true);
  await save().click();
  await p.getByText('Udfyld feltet').first().waitFor();
  ok('manglende påkrævet felt vises', true);
  ok(
    'felter man kan vælge i er ikke grå',
    await p
      .locator('#securityrolepermission_permissionid')
      .evaluate((e) =>
        ['rgb(255, 255, 255)', 'rgba(0, 0, 0, 0)'].includes(getComputedStyle(e).backgroundColor),
      ),
  );
  const red = await p.locator('#securityrolepermission_securityroleid').evaluate((e) => {
    for (let n = e, i = 0; i < 3; i++, n = n.parentElement) {
      const m = getComputedStyle(n).borderTopColor.match(/\d+/g).map(Number);
      if (m[0] > 140 && m[1] < 80) return true;
    }
    return false;
  });
  ok('fejlfeltet har rød kant', red);
  await shot('fejl');
  const role = p.locator('#securityrolepermission_securityroleid');
  await role.click();
  await p.getByRole('option').first().waitFor();
  await shot('opslag');
  const opt = await p.getByRole('option').first().innerText();
  await p.getByRole('option').first().click();
  ok(
    'opslag viser valget',
    ((await role.inputValue().catch(() => '')) || (await role.innerText())).includes(opt),
    opt,
  );
  await save().click();
  await p.waitForURL(/securityrolepermission\/[0-9a-f-]{36}/);
  ok('post med opslag gemmes', true);
  await p.goto(`${portal}/preview/${skin}/permission/`);
  await p.getByRole('searchbox').fill(name);
  await p.waitForFunction(() => document.querySelectorAll('tbody tr').length == 1);
  ok('søgning finder netop posten', (await p.locator('tbody').innerText()).includes(name));
  await p.setViewportSize({ width: 390, height: 800 });
  await p.waitForTimeout(300);
  ok(
    'ingen vandret rulning på mobil',
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  const box = await p.getByRole('button', { name: 'Opret', exact: true }).boundingBox();
  ok(
    'Opret er synlig på mobil',
    box && box.x + box.width <= 390 && box.y < 600,
    JSON.stringify(box),
  );
  await shot('mobil');
} catch (e) {
  ok('forløbet nåede igennem', false, e.message.slice(0, 500));
  await shot('stop');
  console.log(p.url());
}
const real = noise.filter((n) => !/Download the React|favicon/.test(n));
ok('ingen fejl i browseren', real.length == 0, [...new Set(real)].slice(0, 6).join('\n     '));
await b.close();
process.exit(failed ? 1 : 0);
