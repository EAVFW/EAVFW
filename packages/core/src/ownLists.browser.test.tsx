import { useState } from 'react';
import { expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { useRecordCount, useRecordList, useReload } from './index';
import type { RecordListOptions } from './index';
import { testAppManifest, testRecords, withTaskView } from './testAppManifest';
import { openOwnUi } from './testOwnUi';
import { button, server } from './testPage';

function List(options: Partial<RecordListOptions>) {
  const list = useRecordList({ entityName: 'task', pageSize: 2, ...options });
  return (
    <>
      <output>{`Page ${list.page}, ${list.records.map(({ name }) => name).join()}`}</output>
      <input
        aria-label="Search"
        value={list.search}
        onChange={(event) => list.setSearch(event.target.value)}
      />
      <button onClick={() => list.setPage(1)}>Second page</button>
      <button onClick={() => list.setFilter('Name', { operator: 'contains', value: 'a' })}>
        Filter
      </button>
    </>
  );
}

const lastRequest = () => {
  const query = server.lists('Tasks').at(-1);
  return ['$filter', '$orderby', '$skip'].map((name) => query?.get(name));
};

it('begins with what it is given, and asks once', async () => {
  server.tables.Tasks = [1, 2, 3, 4, 5, 6].map(testRecords.task);
  const start = {
    search: 'paint',
    sort: { logicalName: 'name', descending: false },
    page: 2,
    filters: { Hours: { operator: 'equals', value: '4' } },
  } as const;
  await openOwnUi(<List start={start} />, testAppManifest);
  await expect.element(page.getByRole('status')).toHaveTextContent('Page 2, Task 5,Task 6');
  await expect.element(page.getByLabelText('Search')).toHaveValue('paint');
  expect(server.lists('Tasks')).toHaveLength(1);
  expect(lastRequest()).toEqual(["(hours eq 4) and (contains(name,'paint'))", 'name asc', '4']);
  await page.getByLabelText('Search').fill('');
  await expect.poll(lastRequest).toEqual(['hours eq 4', 'name asc', '0']);
});

it('shows the first page when the search, a filter or what is listed changes', async () => {
  server.tables.Tasks = [1, 2, 3, 4].map(testRecords.task);
  function Narrowed() {
    const [filter, setFilter] = useState('status eq 0');
    return (
      <>
        <List filter={filter} />
        <button onClick={() => setFilter('status eq 1')}>Closed</button>
      </>
    );
  }
  await openOwnUi(<Narrowed />, testAppManifest);
  const shown = page.getByRole('status');
  const change = [
    () => button('Closed').click(),
    () => page.getByLabelText('Search').fill('a'),
    () => button('Filter').click(),
  ];
  for (const act of change) {
    await button('Second page').click();
    await expect.element(shown).toHaveTextContent('Page 1, Task 3,Task 4');
    await act();
    await expect.element(shown).toHaveTextContent('Page 0, Task 1,Task 2');
  }
  const [closed] = server.lists('Tasks').filter((query) => query.get('$filter') === 'status eq 1');
  expect(closed.get('$skip')).toBe('0');
});

it('counts what a view shows, and again after a change', async () => {
  function Counts() {
    const all = useRecordCount({ entityName: 'task' });
    const open = useRecordCount({ entityName: 'task', viewName: 'All', filter: 'hours gt 2' });
    const nobody = useRecordCount({ entityName: 'project', isPaused: true });
    const reload = useReload();
    return (
      <>
        <output>{[all.count, open.count, nobody.count, open.error?.message].join()}</output>
        <button onClick={() => void reload()}>Reload</button>
      </>
    );
  }
  server.override = ({ url }) =>
    url.searchParams.get('$filter')?.includes('hours') ? { body: { count: 1 } } : undefined;
  await openOwnUi(<Counts />, withTaskView({ filter: 'status eq 0' }));
  await expect.element(page.getByRole('status')).toHaveTextContent('3,1,,');
  const filters = server.requests.map(({ url }) => url.searchParams.get('$filter')).sort();
  expect(filters).toEqual(['(status eq 0) and (hours gt 2)', 'status eq 0']);
  expect(server.lists('Tasks')).toEqual([]);
  server.tables.Tasks.pop();
  await button('Reload').click();
  await expect.element(page.getByRole('status')).toHaveTextContent('2,1,,');
});
