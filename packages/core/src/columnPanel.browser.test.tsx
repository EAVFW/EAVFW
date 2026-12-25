import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { RecordTable } from './components/RecordTable';
import { useRecordList } from './data/useRecordList';
import { testAppManifest, withTask, withTaskView } from './testAppManifest';
import { dialog, open, PRESETS, row, server } from './testPage';

const { attributes } = testAppManifest.entities.Task;
const panel = dialog('Filter');
const value = panel.getByRole('textbox', { name: 'Value' });
const apply = panel.getByRole('button', { name: 'Apply' });
const openPanel = (column: string) =>
  page
    .getByRole('columnheader', { name: new RegExp(`^${column}`) })
    .getByRole('button')
    .last()
    .click();
const lastFilter = () => server.lists('Tasks').at(-1)?.get('$filter');

const RowVersion = {
  logicalName: 'rowversion',
  schemaName: 'RowVersion',
  displayName: 'Row Version',
  type: { type: 'binary' },
  isRowVersion: true,
};
const manifest = withTask({
  attributes: { ...attributes, 'Row Version': RowVersion } as typeof attributes,
  views: undefined,
});

describe.each(PRESETS)('the column panel with the %s preset', (_, preset) => {
  const withIds = { manifest, preset: { ...preset, showSystemColumns: true } };

  it('finds a record by its id', async () => {
    await open('/task', withIds);
    await openPanel('Id');
    await expect.element(value).toHaveValue('');
    await value.fill('0f8fad5b');
    await apply.click();
    await expect.element(panel.getByText('Enter a complete id')).toBeVisible();

    await value.fill('0f8fad5b-d9cb-469f-a165-70867728950e');
    await apply.click();
    await expect.poll(lastFilter).toBe('id eq 0f8fad5b-d9cb-469f-a165-70867728950e');
    await expect.element(panel).not.toBeInTheDocument();
  });

  it('only sorts by what cannot be filtered', async () => {
    await open('/task', withIds);
    await openPanel('Row Version');
    await expect.element(panel.getByRole('button', { name: 'A to Z' })).toBeVisible();
    await expect.element(apply).not.toBeInTheDocument();
  });

  it('stays open after sorting, and after Apply without a value', async () => {
    await open('/task', { preset });
    await row('Task 1').getByRole('checkbox').click();
    await openPanel('Name');
    await apply.click();
    await expect.element(panel).toBeVisible();
    await expect.element(page.getByText('(1 selected)')).toBeVisible();
    expect(server.lists('Tasks').some((query) => query.get('$filter'))).toBe(false);

    await panel.getByRole('button', { name: 'Z to A' }).click();
    await expect.poll(() => server.lists('Tasks').at(-1)?.get('$orderby')).toBe('name desc');
    await expect.element(panel).toBeVisible();
    await value.fill('Task');
    await apply.click();
    await expect.poll(lastFilter).toBe("contains(name,'Task')");
    await expect.element(panel).not.toBeInTheDocument();
  });
});

it('starts afresh where a link has filtered by an id', async () => {
  const garden = '0f8fad5b-d9cb-469f-a165-70867728950e';
  const filters = { 'Project Id': { operator: 'equals', value: garden, isId: true } } as const;
  function OfGarden() {
    const list = useRecordList({ entityName: 'task', start: { filters } });
    return <RecordTable list={list} fillsHeight={false} />;
  }
  await open('/task', {
    extensions: { views: { OfGarden } },
    manifest: withTaskView({ control: 'OfGarden' }),
  });
  // The page around it asks too, without a filter.
  const asked = () => server.lists('Tasks').map((query) => query.get('$filter'));
  await expect.poll(asked).toContain(`projectid eq ${garden}`);
  await openPanel('Project');
  await expect.element(value).toHaveValue('');
  await value.fill('House');
  await apply.click();
  await expect.poll(asked).toContain("contains(project/name,'House')");
});
