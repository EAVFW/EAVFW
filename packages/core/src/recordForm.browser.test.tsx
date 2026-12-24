import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { testAppManifest, withEntities } from './testAppManifest';
import { button, isAt, open, PRESETS, row, server, textbox } from './testPage';

const { Project, Task } = testAppManifest.entities;
const tab = (name: string) => page.getByRole('tab', { name });
const heading = (name: string) => page.getByRole('heading', { name, exact: true });

const withTabs = (entity: typeof Task, changes: Record<string, object>) => {
  const { tabs } = entity.forms?.Main.layout as { tabs: Record<string, object> };
  const changed = Object.entries(changes).map(([key, change]) => [
    key,
    { ...tabs[key], ...change },
  ]);
  const layout = { tabs: { ...tabs, ...Object.fromEntries(changed) } };
  return { forms: { Main: { ...entity.forms?.Main, layout } } };
};

const withColumn = (key: string, change: object) => {
  const main = Task.forms?.Main;
  const columns = { ...main?.columns, [key]: { ...main?.columns[key], ...change } };
  return { forms: { Main: { ...main, columns } } };
};

describe.each(PRESETS)('a record in %s', (_, preset) => {
  it('takes its new name as title once it is saved', async () => {
    await open('/task/t1', { preset });
    await textbox('Name').fill('Renamed');
    await expect.element(button('Save')).not.toHaveAttribute('aria-disabled', 'true');
    await expect.element(heading('Task 1')).toBeVisible();
    await button('Save').click();
    await expect.element(heading('Renamed')).toBeVisible();
    await expect.element(heading('Task 1')).not.toBeInTheDocument();
  });

  it('gets a tab that is left out while creating with the first save', async () => {
    const manifest = withEntities({ Task: withTabs(Task, { MORE: { visibleOnCreate: false } }) });
    await open('/task/new', { preset, manifest });
    await textbox('Name').fill('Paint');
    await expect.element(tab('General')).toBeVisible();
    await expect.element(tab('More')).not.toBeInTheDocument();
    await button('Save').click();
    await isAt('/task/created-4');
    await expect.element(tab('More')).toBeVisible();
  });

  it('keeps what was typed while another tab is open', async () => {
    await open('/task/t1', { preset });
    await textbox('Name').fill('Renamed');
    await tab('More').click();
    await expect.element(textbox('Budget')).toBeVisible();
    await expect.element(textbox('Name')).not.toBeInTheDocument();
    await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
    await tab('General').click();
    await expect.element(textbox('Name')).toHaveValue('Renamed');
    await expect.element(button('Save')).not.toHaveAttribute('aria-disabled', 'true');
    expect(server.sent('PATCH')).toEqual([]);
  });

  it('fetches related records when their tab is opened', async () => {
    await open('/project/p1', { preset });
    await expect.element(textbox('Name')).toHaveValue('Garden');
    expect(server.lists('Tasks')).toEqual([]);
    await tab('Tasks').click();
    await expect.element(row('Task 1')).toBeVisible();
    expect(server.lists('Tasks')).not.toEqual([]);
  });

  it('keeps the name of a field without its label', async () => {
    const manifest = withEntities({ Task: withColumn('Notes', { label: false }) });
    await open('/task/t1', { preset, manifest });
    await expect.element(textbox('Notes')).toBeVisible();
    const drawn = (label: string) =>
      page
        .getByText(label, { exact: true })
        .elements()
        .some((element) => element.getBoundingClientRect().width > 1);
    expect(drawn('Hours')).toBe(true);
    expect(drawn('Notes')).toBe(false);
  });

  it.each(['date', 'datetime'])('says that a %s is calculated on save', async (type) => {
    const Due = { ...Task.attributes.Due, type, readonly: true };
    const manifest = withEntities({ Task: { attributes: { ...Task.attributes, Due } } });
    await open('/task/t1', { preset, manifest });
    const due = textbox('Due');
    await expect.element(due).toHaveAttribute('placeholder', 'Calculated when you save');
    await expect.element(due).toHaveAttribute('readonly');
    expect(due.element().matches(':placeholder-shown')).toBe(true);
  });
});

it.each([
  ['shows', 'modern', PRESETS[1][1], true],
  ['leaves out', 'classic', PRESETS[0][1], false],
])('%s the titles of sections and related lists in %s', async (_, __, preset, isShown) => {
  const titled = { columns: { FIRST: { sections: { A: { title: 'Basics' } } } } };
  const manifest = withEntities({ Project: withTabs(Project, { GENERAL: titled }) });
  await open('/project/p1', { preset, manifest });
  await expect.element(textbox('Name')).toBeVisible();
  expect(heading('Basics').query() !== null).toBe(isShown);
  await tab('Tasks').click();
  await expect.element(row('Task 1')).toBeVisible();
  expect(page.getByRole('tabpanel').getByRole('heading', { name: 'Tasks' }).query() !== null).toBe(
    isShown,
  );
});
