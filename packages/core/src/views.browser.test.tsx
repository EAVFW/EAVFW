import type { EntityDefinition, ViewDefinition } from '@eavfw/manifest';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { RecordTable } from './components/RecordTable';
import { useRecordList } from './data/useRecordList';
import type { Extensions, ListViewProps } from './extensions';
import { testAppManifest, testRecords, withTask } from './testAppManifest';
import { button, open, row, server, textbox } from './testPage';

const { views } = testAppManifest.entities.Task;
const withView = (change: ViewDefinition) =>
  withTask({ views: { All: { ...views?.All, ...change } } as EntityDefinition['views'] });

const Board = ({ list, settings }: ListViewProps) => (
  <ul aria-label={`Board of ${settings.title}`}>
    {list.records.map(({ id, name }) => (
      <li key={id}>
        <button onClick={() => list.select({ kind: 'only', id })}>{String(name)}</button>
      </li>
    ))}
  </ul>
);
const extensions = { views: { Board } };
const board = page.getByRole('list', { name: 'Board of All tasks' });
const pager = (text: string) => page.getByText(text);

describe('a view the app draws', () => {
  it('has the records, the selection and the commands of the list, and its pages', async () => {
    await open('/task', { extensions, manifest: withView({ control: 'Board' }) });
    await expect.element(board).toBeVisible();
    await expect.element(button('Delete')).toBeDisabled();
    await button('Task 2').click();
    await expect.element(button('Delete')).toBeEnabled();
    await expect.element(pager('1 - 3 of 3 (1 selected)')).toBeVisible();
  });

  it('can be the usual table with headers and a query of its own', async () => {
    const Loud = ({ list }: ListViewProps) => (
      <RecordTable list={list} fillsHeight drawHeader={({ label }) => <em>{label}!</em>} />
    );
    const added: Extensions = {
      views: { Loud },
      refineListQuery: (query) => ({ ...query, $filter: "contains(name,'2')" }),
    };
    await open('/task', { extensions: added, manifest: withView({ type: 'Loud' }) });
    await expect.element(page.getByText('Name!')).toBeVisible();
    await expect.element(row('Task 2')).toBeVisible();
    const filters = server.lists('Tasks').map((query) => query.get('$filter'));
    expect(new Set(filters)).toEqual(new Set(["contains(name,'2')"]));
  });

  it('takes the whole place when it is the type of the view', async () => {
    await open('/task', { extensions, manifest: withView({ type: 'Board' }) });
    await expect.element(board).toBeVisible();
    expect(pager('of 3').elements()).toEqual([]);
  });

  it('is a table, and says so, when the app has not registered it', async () => {
    await open('/task', { manifest: withView({ type: 'Board' }) });
    await expect.element(row('Task 1')).toBeVisible();
    await expect.element(page.getByText('Board')).toBeVisible();
  });
});

describe('the pages of a view', () => {
  const tasks = (count: number) =>
    Array.from({ length: count }, (_task, index) => testRecords.task(index + 1));

  it('are as long as the view says', async () => {
    await open('/task', { manifest: withView({ paging: { pageSize: 2 } }) });
    await expect.element(pager('1 - 2 of 3')).toBeVisible();
    await button('Next page').click();
    await expect.element(row('Task 3')).toBeVisible();
    await expect.element(button('Next page')).toBeDisabled();
  });

  it.each([false, { enabled: false, pageSize: 2 }])('are off with %o', async (paging) => {
    server.tables.Tasks = tasks(130);
    await open('/task', { manifest: withView({ paging }) });
    await expect.element(row('Task 130')).toBeInTheDocument();
    expect(server.lists('Tasks').at(-1)?.has('$top')).toBe(false);
    expect(pager('of 130').elements()).toEqual([]);
  });
});

it('has a panel for another filter where a link has filtered by an id', async () => {
  const garden = '0f8fad5b-d9cb-469f-a165-70867728950e';
  const filters = { 'Project Id': { operator: 'equals', value: garden, isId: true } } as const;
  function OfGarden() {
    return (
      <RecordTable
        list={useRecordList({ entityName: 'task', viewName: 'All', start: { filters } })}
        fillsHeight={false}
      />
    );
  }
  await open('/task', {
    extensions: { views: { OfGarden } },
    manifest: withView({ control: 'OfGarden' }),
  });
  const asked = () => server.lists('Tasks').at(-1)?.get('$filter');
  await expect.poll(asked).toBe(`projectid eq ${garden}`);
  await button('Filter Project Id').click();
  await expect.element(textbox('Value')).toHaveValue('');
  await textbox('Value').fill('House');
  await button('Apply').click();
  await expect.poll(asked).toBe("contains(project/name,'House')");
});
