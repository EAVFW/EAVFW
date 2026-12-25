import { beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { useCommand, useCurrentList } from './hooks';
import { testAppManifest, withTaskView } from './testAppManifest';
import { button, isAt, open, PRESETS, row } from './testPage';

const done: string[][] = [];

function FinishCommand() {
  const list = useCurrentList();
  const ids = list?.selectedIds ?? [];
  useCommand({
    key: 'finish',
    label: 'Finish',
    isDisabled: ids.length === 0,
    onRun: () => void done.push(ids),
  });
  return null;
}
const extensions = { commands: { Finish: FinishCommand, Archive: FinishCommand } };

const manifest = withTaskView({
  mobile: true,
  columns: {
    Status: {},
    Name: {},
    'Project Id': { useAsCardSubtitle: true },
    Hours: { visible: false },
  },
  ribbon: { Finish: { visibleOnCard: "@equals(record().name, 'Task 2')" } },
});
const cards = page.getByRole('list', { name: 'Tasks', exact: true });
const card = (name: string) => cards.getByRole('listitem').filter({ hasText: name });

beforeEach(async () => {
  done.length = 0;
  await page.viewport(600, 900);
  return () => page.viewport(1280, 900);
});

describe.each(PRESETS)('a list in a narrow window with the %s preset', (_, preset) => {
  it('is cards when the view says so', async () => {
    await open('/task', { preset, manifest });
    await expect.element(card('Task 1')).toHaveTextContent('Task 1GardenStatus:Open');
    await expect.element(page.getByText('1 - 3 of 3', { exact: true })).toBeVisible();
    await card('Task 1').getByRole('link', { name: 'Task 1' }).click();
    await isAt('/task/t1');
  });

  it('has the commands of a record on its card', async () => {
    await open('/task', { preset, manifest, extensions });
    await card('Task 2').getByRole('button', { name: 'Finish' }).click();
    expect(done).toEqual([['t2']]);
    await expect.element(card('Task 1').getByRole('button')).not.toBeInTheDocument();
  });

  it('is a table when the view says nothing', async () => {
    await open('/task', { preset, manifest: testAppManifest });
    await expect.element(row('Task 1')).toBeVisible();
    await expect.element(button('Delete')).toBeVisible();
    await expect.element(cards).not.toBeInTheDocument();
  });
});
