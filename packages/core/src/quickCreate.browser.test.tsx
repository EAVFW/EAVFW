import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { testAppManifest, withTask } from './testAppManifest';
import { button, dialog, open, PRESETS, row, server, textbox } from './testPage';

const { attributes, forms, views } = testAppManifest.entities.Task;

/** Tasks with a small form, in a list on the first tab of the project. */
const quick = withTask({
  attributes: {
    ...attributes,
    'Project Id': {
      ...attributes['Project Id'],
      type: {
        type: 'lookup',
        referenceType: 'Project',
        forms: { Main: { type: 'Main', tab: 'GENERAL', column: 'FIRST', section: 'A' } },
      },
    } as unknown as (typeof attributes)[string],
  },
  forms: {
    ...forms,
    Quick: {
      type: 'QuickCreate',
      layout: { tabs: { ONLY: { columns: { FIRST: { sections: { A: {} } } } } } },
      columns: { Name: { tab: 'ONLY', column: 'FIRST', section: 'A' } },
    },
  } as unknown as typeof forms,
  views: { All: { ...views?.All, ribbon: { new: { supportQuickCreate: true } } } } as typeof views,
});

/** Fills in the small form for a task. */
async function addTask(name: string) {
  await button('New Task').click();
  await dialog('New Task').getByRole('textbox', { name: 'Name' }).fill(name);
  await dialog('New Task').getByRole('button', { name: 'Save', exact: true }).click();
  await expect.element(dialog('New Task')).not.toBeInTheDocument();
}

const rows = page.getByRole('table', { name: 'Tasks that are not saved yet' });

describe.each(PRESETS)('quick create with the %s preset', (_, preset) => {
  it('keeps new records in the form until it is saved, then shows them in the list', async () => {
    server.override = ({ method, body }) => {
      if (method !== 'PATCH') return undefined;
      server.tables.Tasks.push({ id: 't9', name: (body?.tasks as [{ name: string }])[0].name });
      return {};
    };
    await open('/project/p1', { preset, manifest: quick });
    await expect.element(row('Task 1')).toBeVisible();
    await addTask('Dig');
    await expect.element(rows.getByText('Dig')).toBeVisible();

    await button('Save').click();
    await expect.element(rows).not.toBeInTheDocument();
    await expect.element(row('Dig')).toBeVisible();
    expect(server.sent('PATCH').map(({ body }) => body)).toEqual([{ tasks: [{ name: 'Dig' }] }]);
  });

  it('lets a new record have others, which can be changed and dropped', async () => {
    await open('/project/new', { preset, manifest: quick });
    await textbox('Name').fill('Shed');
    expect(server.lists('Tasks')).toHaveLength(0);
    await addTask('Dig');
    await addTask('Paint');

    await rows.getByText('Dig').dblClick();
    await dialog('New Task').getByRole('textbox', { name: 'Name' }).fill('Dig a hole');
    await dialog('New Task').getByRole('button', { name: 'Save', exact: true }).click();
    await row('Paint').getByRole('button', { name: 'Remove' }).click();
    await expect.element(row('Paint')).not.toBeInTheDocument();

    await button('Save').click();
    await expect.poll(() => server.sent('POST').length).toBe(1);
    expect(server.sent('POST')[0].body).toEqual({ name: 'Shed', tasks: [{ name: 'Dig a hole' }] });
  });
});
