import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { wait } from './data/timers';
import { makeHold } from './testHold';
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

  it('sends a record once, also when another is added while it is being saved', async () => {
    const { isOver, release } = makeHold();
    const bodies = () => server.sent('PATCH').map(({ body }) => body);
    server.override = ({ method, body }) => {
      if (method !== 'PATCH') return undefined;
      const [{ name }] = body?.tasks as [{ name: string }];
      const isFirst = bodies().length === 1;
      return (isFirst ? isOver : Promise.resolve()).then(() => {
        server.tables.Tasks.push({ id: name, name });
        return {};
      });
    };
    await open('/project/p1', { preset, manifest: quick });
    await addTask('Dig');
    await button('Save').click();
    await expect.poll(bodies).toHaveLength(1);
    const remove = rows.getByRole('button', { name: 'Remove' });
    await expect.element(remove).toBeDisabled();
    await rows.getByText('Dig').dblClick();
    await expect.element(dialog('New Task')).not.toBeInTheDocument();

    await addTask('Paint');
    release();
    await expect.element(rows.getByText('Dig')).not.toBeInTheDocument();
    await expect.element(rows.getByText('Paint')).toBeVisible();
    await expect.element(row('Dig')).toBeVisible();

    await button('Save').click();
    await expect.element(rows).not.toBeInTheDocument();
    await expect.element(row('Paint')).toBeVisible();
    expect(bodies()).toEqual([{ tasks: [{ name: 'Dig' }] }, { tasks: [{ name: 'Paint' }] }]);
  });

  it.each(['the save', 'the check'])(
    'sends a record once when one is checked during the save and %s ends first',
    async (first) => {
      const save = makeHold();
      const check = makeHold();
      const { Quick } = quick.entities.Task.forms ?? {};
      const scripts = { preSave: { any: 'check' } };
      const manifest = withTask({
        ...quick.entities.Task,
        forms: { ...quick.entities.Task.forms, Quick: { ...Quick, scripts } } as typeof forms,
      });
      const bodies = () => server.sent('PATCH').map(({ body }) => body);
      let asked = 0;
      const checks = {
        check: async () => {
          asked += 1;
          if (asked === 2) await check.isOver;
          return null;
        },
      };
      server.override = ({ method }) =>
        method === 'PATCH' ? save.isOver.then(() => ({})) : undefined;
      await open('/project/p1', { preset, manifest, extensions: { checks } });
      await addTask('Dig');
      await button('Save').click();
      await expect.poll(bodies).toHaveLength(1);
      const form = dialog('New Task');
      await button('New Task').click();
      await form.getByRole('textbox', { name: 'Name' }).fill('Paint');
      await form.getByRole('button', { name: 'Save', exact: true }).click();
      await expect.poll(() => asked).toBe(2);
      const endSave = async () => {
        save.release();
        await expect.element(page.getByText('Saved', { exact: true })).toBeInTheDocument();
      };
      const endCheck = async () => {
        check.release();
        await expect.element(form).not.toBeInTheDocument();
      };
      await (first === 'the save' ? endSave() : endCheck());
      await (first === 'the save' ? endCheck() : endSave());
      await expect.element(rows.getByText('Paint')).toBeVisible();
      await expect.element(rows.getByText('Dig')).not.toBeInTheDocument();
      await button('Save').click();
      await expect
        .poll(bodies)
        .toEqual([{ tasks: [{ name: 'Dig' }] }, { tasks: [{ name: 'Paint' }] }]);
    },
  );

  it('drops a record that is cancelled while the app checks it', async () => {
    const { isOver, release } = makeHold();
    let asked = 0;
    const check = async () => {
      asked += 1;
      await isOver;
      return null;
    };
    const { Quick } = quick.entities.Task.forms ?? {};
    const scripts = { preSave: { any: 'check' } };
    const manifest = withTask({
      ...quick.entities.Task,
      forms: { ...quick.entities.Task.forms, Quick: { ...Quick, scripts } } as typeof forms,
    });
    await open('/project/p1', { preset, manifest, extensions: { checks: { check } } });
    await button('New Task').click();
    const form = dialog('New Task');
    const save = form.getByRole('button', { name: 'Save', exact: true });
    await form.getByRole('textbox', { name: 'Name' }).fill('Dig');
    await save.click();
    await expect.poll(() => asked).toBe(1);
    await expect.element(save).toHaveAttribute('aria-busy', 'true');
    await form.getByRole('button', { name: 'Cancel' }).click();
    await expect.element(form).not.toBeInTheDocument();
    release();
    await wait(100);
    await expect.element(rows).not.toBeInTheDocument();
  });

  it('fetches the list again after a save, and not when nothing was saved', async () => {
    await open('/project/p1', { preset, manifest: quick });
    await expect.element(row('Task 1')).toBeVisible();
    const fetched = server.lists('Tasks').length;
    await addTask('Dig');
    await rows.getByRole('button', { name: 'Remove' }).click();
    await expect.element(rows).not.toBeInTheDocument();
    expect(server.lists('Tasks')).toHaveLength(fetched);
  });
});
