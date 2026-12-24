import type { EntityDefinition, ManifestDefinition } from '@eavfw/manifest';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { classicPreset, modernPreset } from './preset';
import { testAppManifest } from './testAppManifest';
import { button, dialog, open, row, server } from './testPage';

const panel = dialog('Filter');
const openPanel = (column: string) =>
  page.getByRole('columnheader', { name: column }).getByRole('button').last().click();

function withTask(change: Partial<EntityDefinition>, rest: object = {}): ManifestDefinition {
  const { entities } = testAppManifest;
  return {
    ...testAppManifest,
    ...rest,
    entities: { ...entities, Task: { ...entities.Task, ...change } },
  } as ManifestDefinition;
}

describe('a list of an entity without a view', () => {
  const manifest = withTask({ views: undefined });

  it.each([
    ['has the key with classicPreset', classicPreset, true],
    ['leaves the key out with modernPreset', modernPreset, false],
  ])('%s', async (_, preset, isShown) => {
    await open('/task', { manifest, preset });
    await expect.element(row('Task 1')).toBeVisible();
    const header = page.getByRole('columnheader', { name: 'Id', exact: true });
    await expect.poll(() => header.query() !== null).toBe(isShown);
    expect(row('Task 1').element().textContent?.includes('t1')).toBe(isShown);
  });
});

it.each([
  ['nothing', classicPreset, ''],
  ['a hint', modernPreset, 'Choose…'],
])('shows %s in an empty choice', async (_, preset, hint) => {
  await open('/task/new', { preset });
  const choice = page.getByRole('combobox', { name: 'Status' });
  await expect.element(choice).toBeVisible();
  expect((choice.element() as HTMLSelectElement).options[0].text).toBe(hint);
});

it('filters on no as well as yes', async () => {
  await open('/task', { manifest: withTask({ views: undefined }) });
  const filters = () => server.lists('Tasks').map((query) => query.get('$filter'));
  await openPanel('Done');
  await panel.getByRole('button', { name: 'Apply' }).click();
  await expect.poll(filters).toContain('done eq false');
  await openPanel('Done');
  await panel.getByRole('checkbox').click();
  await panel.getByRole('button', { name: 'Apply' }).click();
  await expect.poll(filters).toContain('done eq true');
});

it("keeps dialogs in the app's language, and uses the manifest's words when it has them", async () => {
  const remove = async () => {
    await expect.element(row('Task 1')).toBeVisible();
    await row('Task 1').getByRole('checkbox').click();
  };
  const app = await open('/task', { locale: '1030' });
  await remove();
  await button('Delete').click();
  await expect
    .element(page.getByRole('alertdialog').getByRole('button', { name: 'Slet' }))
    .toBeVisible();
  await app.unmount();

  const localization = { Delete: { value: 'fjern' } };
  await open('/task', { locale: '1030', manifest: withTask({}, { localization }) });
  await remove();
  await button('Fjern').click();
  await expect
    .element(page.getByRole('alertdialog').getByRole('button', { name: 'Fjern' }))
    .toBeVisible();
});
