import type { EntityDefinition } from '@eavfw/manifest';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { classicPreset, modernPreset } from './preset';
import { testAppManifest, testRecords, withTask } from './testAppManifest';
import { button, isAt, open, PRESETS, row, server } from './testPage';

const { attributes, views } = testAppManifest.entities.Task;

describe.each(PRESETS)('a list with the %s preset', (_, preset) => {
  it('names the attributes it cannot show when the entity has no view', async () => {
    const shape = { logicalName: 'shape', schemaName: 'Shape', displayName: 'Form', type: 'point' };
    const drawn = { ...attributes, Shape: shape } as EntityDefinition['attributes'];
    const manifest = withTask({ views: undefined, attributes: drawn });
    const { unmount } = await open('/task', { preset, manifest });
    await expect.element(row('Task 1')).toBeVisible();
    const warning = page.getByRole('alert');
    await expect.element(warning).toHaveTextContent('Shape');
    await expect.element(warning).not.toHaveTextContent('Row Version');
    await unmount();

    await open('/task', { preset, manifest: withTask({ views: undefined }) });
    await expect.element(row('Task 1')).toBeVisible();
    await expect.element(warning).not.toBeInTheDocument();
  });

  it('has no checkboxes when the view has no selection, and still opens its rows', async () => {
    const All = { ...views?.All, selection: false };
    await open('/task', { preset, manifest: withTask({ views: { All } as typeof views }) });
    await expect.element(row('Task 2')).toBeVisible();
    expect(page.getByRole('checkbox').elements()).toEqual([]);
    await expect.element(page.getByText('1 - 3 of 3', { exact: true })).toBeVisible();
    await row('Task 2').getByText('Open').dblClick();
    await isAt('/task/t2');
  });

  it('gives a record without a name a link that opens it', async () => {
    server.tables.Tasks = [testRecords.task(1), { ...testRecords.task(2), name: '' }];
    await open('/task', { preset });
    await page.getByRole('link', { name: '<no name>' }).click();
    await isAt('/task/t2');
  });

  it('gives a new record the values in the address, and nothing else', async () => {
    const { unmount } = await open('/task?projectid=p1&view=Late', { preset });
    await button('New').click();
    await isAt('/task/new?projectid=p1');
    await unmount();

    await open('/task/t1?tabName=MORE&projectid=p1', { preset });
    await button('New').click();
    await isAt('/task/new?projectid=p1');
  });

  it("shows the reason for a refused delete in the app's language", async () => {
    server.override = ({ method }) =>
      method === 'DELETE'
        ? { status: 409, body: { errors: [{ Code: 'in-use', ErrorArgs: [3], Error: 'In use' }] } }
        : undefined;
    const errorMessages = { '1030': { 'in-use': 'Bruges af {0} andre' } };
    const manifest = withTask({}, { errorMessages });
    await open('/task', { preset, manifest, locale: '1030' });
    await row('Task 1').getByRole('checkbox').click();
    await button(preset === classicPreset ? 'Delete' : 'Slet').click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Slet' }).click();
    await expect.element(page.getByRole('alert')).toHaveTextContent('Bruges af 3 andre');
  });
});

it('searches with modernPreset from the first page, with nothing selected', async () => {
  server.tables.Tasks = Array.from({ length: 30 }, (_, index) => testRecords.task(index + 1));
  await open('/task', { preset: modernPreset });
  await button('Next page').click();
  await row('Task 26').getByRole('checkbox').click();
  await expect.element(page.getByText('26 - 30 of 30 (1 selected)')).toBeVisible();

  await page.getByRole('searchbox', { name: 'Search tasks' }).fill("O'Hara");
  await expect
    .poll(() => server.lists('Tasks').at(-1)?.get('$filter'))
    .toBe("contains(name,'O''Hara')");
  expect(server.lists('Tasks').at(-1)?.get('$skip')).toBe('0');
  await expect.element(page.getByText('1 - 25 of 30 (0 selected)')).toBeVisible();

  await row('Task 25').getByRole('checkbox').click();
  await expect.element(page.getByText('1 - 25 of 30 (1 selected)')).toBeVisible();
  await page.getByRole('searchbox', { name: 'Search tasks' }).fill('Task');
  await expect.element(page.getByText('1 - 25 of 30 (0 selected)')).toBeVisible();
});

it('has no search with classicPreset', async () => {
  await open('/task', { preset: classicPreset });
  await expect.element(row('Task 1')).toBeVisible();
  expect(page.getByRole('searchbox').elements()).toEqual([]);
});
