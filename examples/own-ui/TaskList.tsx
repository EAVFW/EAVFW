import { useState } from 'react';
import {
  CommandScope,
  CurrentListContext,
  formatValue,
  toCurrentList,
  useCommandScope,
  useDelete,
  useEav,
  useNavigation,
  useRecordList,
} from '@eavfw/core';
import type { RecordListState } from '@eavfw/core';

import { DeleteQuestion } from './DeleteQuestion';
import { Link } from './Link';
import { readListAddress, useListAddress } from './listAddress';
import { makeCommand, Toolbar } from './Toolbar';

const PAGE_SIZE = 10;

/** The columns, the order and who may do what come from the view in the manifest. */
export function TaskList() {
  const { texts } = useEav();
  const { navigate, createUrl, getParam } = useNavigation();
  const [start] = useState(() => readListAddress(getParam));
  const list = useRecordList({ entityName: 'task', viewName: 'All', pageSize: PAGE_SIZE, start });
  useListAddress(list);
  const { selectedIds, entity, viewName } = list;
  const deletion = useDelete('task', selectedIds);
  const { create, delete: remove } = texts.commands;
  const scope = useCommandScope({
    standard: [
      makeCommand('new', create, () => navigate(createUrl('task'))),
      makeCommand('delete', remove, deletion.ask, selectedIds.length === 0 || deletion.isDeleting),
    ],
    ribbon: viewName && entity.views?.[viewName]?.ribbon,
  });
  return (
    <CurrentListContext.Provider value={toCurrentList(list)}>
      <CommandScope scope={scope}>
        <h1>{entity.pluralName}</h1>
        <Toolbar commands={scope.commands} />
        <DeleteQuestion deletion={deletion} count={selectedIds.length} />
        <input
          type="search"
          aria-label="Search"
          value={list.search}
          onChange={(event) => list.setSearch(event.target.value)}
        />
        <StatusFilter list={list} />
        {list.error && <p role="alert">{list.error.message}</p>}
        <TaskTable list={list} />
        <Pages list={list} />
      </CommandScope>
    </CurrentListContext.Provider>
  );
}

/** For a lookup, `isId: true` beside the value says that it is an id and not a name. */
function StatusFilter({ list }: { list: RecordListState }) {
  const status = list.columns.find(({ key }) => key === 'Status');
  const choose = (value: string) =>
    list.setFilter('Status', value ? { operator: 'equals', value: Number(value) } : null);
  return (
    <select
      aria-label={status?.label}
      value={String(list.filters.Status?.value ?? '')}
      onChange={(event) => choose(event.target.value)}
    >
      <option value="">All</option>
      {status?.field.options.map(({ value, label }) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
}

function TaskTable({ list }: { list: RecordListState }) {
  const { model, texts } = useEav();
  const { recordUrl } = useNavigation();
  const { columns, records, sort } = list;
  const getOrder = (logicalName: string) => {
    if (sort?.logicalName !== logicalName) return undefined;
    return sort.descending ? 'descending' : 'ascending';
  };
  return (
    <table>
      <thead>
        <tr>
          <th scope="col" />
          {columns.map(({ key, label, field }) => (
            <th key={key} scope="col" aria-sort={getOrder(field.logicalName)}>
              <button type="button" onClick={() => list.toggleSort(field.logicalName)}>
                {label}
              </button>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {records.map((record) => (
          <tr key={record.id}>
            <td>
              <input
                type="checkbox"
                aria-label={texts.selectRecord(String(record.name))}
                checked={list.selectedIds.includes(record.id)}
                onChange={() => list.select({ kind: 'toggle', id: record.id })}
              />
            </td>
            {columns.map(({ key, field, isPrimary }) => {
              const text = formatValue(model, field, record, texts);
              return (
                <td key={key}>
                  {isPrimary ? <Link href={recordUrl('task', record.id)}>{text}</Link> : text}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Pages({ list }: { list: RecordListState }) {
  const { texts } = useEav();
  const { page, total = 0, setPage } = list;
  const count = Math.max(1, Math.ceil(total / PAGE_SIZE));
  return (
    <p>
      <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>
        {texts.commands.previousPage}
      </button>
      {` Page ${page + 1} of ${count} `}
      <button type="button" disabled={page + 1 >= count} onClick={() => setPage(page + 1)}>
        {texts.commands.nextPage}
      </button>
    </p>
  );
}
