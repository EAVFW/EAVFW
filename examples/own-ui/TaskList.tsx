import { CommandScope, formatValue, useCommandScope, useEav, useRecordList } from '@eavfw/core';

interface TaskListProps {
  onOpen: (id: string) => void;
}

/** The columns, the order and the commands come from the view in the manifest. */
export function TaskList({ onOpen }: TaskListProps) {
  const { model, texts } = useEav();
  const list = useRecordList({ entityName: 'task', viewName: 'All', pageSize: 10 });
  const scope = useCommandScope({ standard: [], ribbon: { archive: {} } });
  const pages = Math.max(1, Math.ceil((list.total ?? 0) / 10));
  return (
    <CommandScope scope={scope}>
      <h1>{list.entity.pluralName}</h1>
      {scope.commands.map(({ key, label, isDisabled, onRun }) => (
        <button key={key} disabled={isDisabled} onClick={() => onRun?.()}>
          {label}
        </button>
      ))}
      <input
        type="search"
        aria-label="Search"
        value={list.search}
        onChange={(event) => list.setSearch(event.target.value)}
      />
      {list.error && <p role="alert">{list.error.message}</p>}
      <table>
        <thead>
          <tr>
            {list.columns.map(({ key, label, field }) => (
              <th key={key} scope="col">
                <button onClick={() => list.toggleSort(field.logicalName)}>{label}</button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {list.records.map((record) => (
            <tr key={record.id} onClick={() => onOpen(record.id)}>
              {list.columns.map(({ key, field }) => (
                <td key={key}>{formatValue(model, field, record, texts)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <button disabled={list.page === 0} onClick={() => list.setPage(list.page - 1)}>
        Previous
      </button>
      {` Page ${list.page + 1} of ${pages} `}
      <button disabled={list.page + 1 >= pages} onClick={() => list.setPage(list.page + 1)}>
        Next
      </button>
    </CommandScope>
  );
}
