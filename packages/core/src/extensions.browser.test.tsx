import { lazy, useState } from 'react';
import type { EntityDefinition } from '@eavfw/manifest';
import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';

import type { CellProps, CustomControlProps, Extensions, PanelProps } from './extensions';
import { useCommand, useCurrentList, useCurrentRecord } from './hooks';
import { testAppManifest, withTask } from './testAppManifest';
import { button, isAt, open, row, server, tab, textbox } from './testPage';

const task = testAppManifest.entities.Task;

/** The form and the view of tasks with something changed in them. */
const withForm = (change: object) =>
  withTask({ forms: { Main: { ...task.forms?.Main, ...change } } as EntityDefinition['forms'] });
const withView = (change: object) =>
  withTask({ views: { All: { ...task.views?.All, ...change } } as EntityDefinition['views'] });
const columns = task.forms?.Main.columns ?? {};
const warning = () => page.getByText('This page uses features that are not supported yet');

describe('a registered command', () => {
  /** Makes a new object and a new function in every render, as app code does. */
  const makeFinish = (rendered = vi.fn()) =>
    function Finish() {
      rendered();
      const record = useCurrentRecord();
      const [isDone, setIsDone] = useState(false);
      const finish = async () => {
        record?.setValue('notes', `${String(record.values.name)} is finished`);
        setIsDone(true);
      };
      useCommand({ key: 'finish', label: 'Finish', isDisabled: isDone, onRun: finish });
      return isDone ? <p>Well done</p> : null;
    };

  it('sees what is typed, changes the record and draws on the page', async () => {
    const rendered = vi.fn();
    const extensions = { commands: { finish: makeFinish(rendered) } };
    await open('/task/t1', { extensions, manifest: withForm({ ribbon: { finish: {} } }) });
    await textbox('Name').fill('Painting');
    await button('Finish').click();
    await expect.element(textbox('Notes')).toHaveValue('Painting is finished');
    await expect.element(page.getByText('Well done')).toBeVisible();
    await expect.element(button('Finish')).toBeDisabled();
    await expect.element(warning()).not.toBeInTheDocument();
    expect(rendered.mock.calls.length).toBeLessThan(30);
  });

  it('saves what it has just set, by the rules for the new values', async () => {
    function Approve() {
      const record = useCurrentRecord();
      const [isDone, setIsDone] = useState(false);
      const approve = async () => {
        record?.setValue('name', 'Closed');
        record?.setValue('notes', 'Approved');
        const first = await record?.save();
        record?.setValue('hours', 5);
        if (first?.ok) setIsDone(!!(await record?.save())?.ok);
      };
      useCommand({ key: 'approve', label: 'Approve', onRun: approve });
      return isDone ? <p>Well done</p> : null;
    }
    const closed = "@equals(formvalue('name'), 'Closed')";
    const Hours = { ...columns.Hours, visible: `@not(${closed.slice(1)})`, required: true };
    const manifest = withForm({ ribbon: { approve: {} }, columns: { ...columns, Hours } });
    await open('/task/t1', { extensions: { commands: { approve: Approve } }, manifest });
    await textbox('Name').fill('Open');
    await button('Approve').click();
    await expect.element(page.getByText('Well done')).toBeVisible();
    const sent = server.sent('PATCH').map(({ body }) => body);
    expect(sent).toEqual([{ name: 'Closed', notes: 'Approved' }, { hours: 5 }]);
  });

  it('makes one new record when it saves twice', async () => {
    function Twice() {
      const record = useCurrentRecord();
      const [isDone, setIsDone] = useState(false);
      const saveTwice = async () => {
        record?.setValue('name', 'Twice');
        await record?.save();
        record?.setValue('budget', 10);
        setIsDone(!!(await record?.save())?.ok);
      };
      useCommand({ key: 'twice', label: 'Save twice', onRun: saveTwice });
      return isDone ? <p>Well done</p> : null;
    }
    const manifest = withForm({ ribbon: { twice: {} } });
    await open('/task/new', { extensions: { commands: { twice: Twice } }, manifest });
    await button('Save twice').click();
    await expect.element(page.getByText('Well done')).toBeVisible();
    expect(server.sent('PATCH').map(({ body }) => body)).toEqual([{ budget: 10 }]);
    expect(server.sent('POST')).toHaveLength(1);
  });

  it('is hidden from those without the role, and by an expression', async () => {
    const extensions = { commands: { finish: makeFinish() } };
    const forManagers = withForm({ ribbon: { finish: { roles: { allowed: ['Manager'] } } } });
    const { unmount } = await open('/task/t1', { extensions, manifest: forManagers });
    await expect.element(textbox('Name')).toHaveValue('Task 1');
    await expect.element(button('Finish')).not.toBeInTheDocument();
    await unmount();

    const visible = "@equals(formvalue('name'), 'Ready')";
    await open('/task/t1', { extensions, manifest: withForm({ ribbon: { finish: { visible } } }) });
    await expect.element(textbox('Name')).toHaveValue('Task 1');
    await expect.element(button('Finish')).not.toBeInTheDocument();
    await textbox('Name').fill('Ready');
    await expect.element(button('Finish')).toBeVisible();
  });

  it('works on what is selected in a list, and can load it again', async () => {
    function Rename() {
      const list = useCurrentList();
      const rename = async () => {
        for (const { id } of list?.selectedRecords ?? []) {
          Object.assign(server.tables.Tasks.find((record) => record.id === id) ?? {}, {
            name: 'Renamed',
          });
        }
        await list?.reload();
      };
      const isDisabled = !list?.selectedIds.length;
      useCommand({ key: 'rename', label: 'Rename', isDisabled, onRun: rename });
      return null;
    }
    const manifest = withView({ ribbon: { rename: {} } });
    await open('/task', { manifest, extensions: { commands: { rename: Rename } } });
    await expect.element(button('Rename')).toBeDisabled();
    await row('Task 2').getByRole('checkbox').click();
    await button('Rename').click();
    await expect.element(row('Renamed')).toBeVisible();
    await expect.element(row('Task 2')).not.toBeInTheDocument();
  });

  it('keeps the order of the manifest, and leaves with the page', async () => {
    const make = (key: string) =>
      function Added() {
        useCommand({ key, label: key, onRun: vi.fn() });
        return null;
      };
    const extensions = { commands: { first: make('first'), second: make('second') } };
    const manifest = withForm({ ribbon: { second: {}, first: {} } });
    await open('/task/t1', { extensions, manifest });
    await expect.element(button('second')).toBeVisible();
    const names = page
      .getByRole('toolbar')
      .getByRole('button')
      .elements()
      .map((element) => element.textContent);
    expect(names.indexOf('second')).toBe(names.indexOf('first') - 1);
    await page.getByRole('navigation').getByRole('link', { name: 'Projects' }).click();
    await isAt('/project');
    await expect.element(button('second')).not.toBeInTheDocument();
  });
});

describe('a registered component', () => {
  const Stars = ({ id, label, value, onChange }: CustomControlProps) => (
    <button id={id} onClick={() => onChange(Number(value) + 1)}>
      {`${label}: ${'*'.repeat(Number(value))}`}
    </button>
  );
  const settings = { ...columns, Hours: { ...columns.Hours, control: 'Stars' } };

  it('is the control of a field, and may be loaded when it is shown', async () => {
    const extensions: Extensions = { controls: { Stars: lazy(async () => ({ default: Stars })) } };
    await open('/task/t2', { extensions, manifest: withForm({ columns: settings }) });
    await button('Hours: **').click();
    await expect.element(button('Hours: ***')).toBeVisible();
    await button('Save').click();
    await expect.poll(() => server.sent('PATCH')[0]?.body).toEqual({ hours: 3 });
  });

  it('is a cell in a list', async () => {
    const Bar = ({ value, record }: CellProps) => (
      <b>{`${record.name}: ${'#'.repeat(Number(value))}`}</b>
    );
    const manifest = withView({ columns: { Name: {}, Hours: { control: 'Bar' } } });
    await open('/task', { manifest, extensions: { cells: { Bar } } });
    await expect.element(row('Task 3')).toHaveTextContent('Task 3: ###');
  });

  it('fills a tab or a section', async () => {
    const Map = ({ place, settings: { zoom }, entityName }: PanelProps) => (
      <p>{`${place} of ${String(entityName)}, zoom ${String(zoom)}`}</p>
    );
    const layout = {
      tabs: {
        GENERAL: { columns: { FIRST: { sections: { A: { control: 'Map', zoom: 3 } } } } },
        MAP: { title: 'Map', control: 'Map', zoom: 9 },
      },
    };
    const extensions = { panels: { Map } };
    await open('/task/t1', { extensions, manifest: withForm({ layout, columns: {} }) });
    await expect.element(page.getByText('section of task, zoom 3')).toBeVisible();
    await tab('Map').click();
    await expect.element(page.getByText('tab of task, zoom 9')).toBeVisible();
    await expect.element(warning()).not.toBeInTheDocument();
  });
});

describe('expressions on a form', () => {
  const visible = "@equals(formvalue('done'), true)";

  it('show a field for some values, and do not ask for it while it is hidden', async () => {
    const form = { ...columns, Notes: { ...columns.Notes, visible, required: true } };
    await open('/task/t1', { manifest: withForm({ columns: form }) });
    await expect.element(textbox('Name')).toBeVisible();
    await expect.element(textbox('Notes')).not.toBeInTheDocument();
    await textbox('Name').fill('Changed');
    await button('Save').click();
    await expect.element(page.getByText('Saved', { exact: true })).toBeVisible();

    await page.getByRole('checkbox', { name: 'Done' }).click();
    await expect.element(textbox('Notes')).toBeVisible();
    await button('Save').click();
    await expect.element(page.getByText('Fill in this field')).toBeVisible();
    expect(server.sent('PATCH')).toHaveLength(1);
  });

  it("can use the app's own functions", async () => {
    const form = { ...columns, Notes: { ...columns.Notes, visible: '@isSunny()' } };
    const manifest = withForm({ columns: form });
    const extensions = { functions: { isSunny: () => false } };
    await open('/task/t1', { extensions, manifest });
    await expect.element(textbox('Name')).toBeVisible();
    await expect.element(textbox('Notes')).not.toBeInTheDocument();
    await expect.element(warning()).not.toBeInTheDocument();
  });
});

it('cleans HTML from the manifest', async () => {
  const html = '<h3>Read <em>this</em></h3><img src="x" onerror="document.title = \'changed\'">';
  const layout = {
    tabs: { GENERAL: { columns: { FIRST: { sections: { A: { html } } } } } },
  };
  await open('/task/t1', { manifest: withForm({ layout, columns: {} }) });
  await expect.element(page.getByRole('heading', { name: 'Read this' })).toBeVisible();
  expect(document.querySelector('[onerror]')).toBeNull();
});
