import { useEav, useRecordChanges, useRecordList } from '@eavfw/core';

import { Link } from './Link';

/** A column for each status. A card that is moved is saved, and moves back when that fails. */
export function TaskBoard() {
  const { navigation } = useEav();
  const list = useRecordList({ entityName: 'task', viewName: 'All', pageSize: 100 });
  const { records, change, savingIds, failures, dismiss } = useRecordChanges(list);
  const status = list.columns.find(({ field }) => field.logicalName === 'status')?.field;
  if (!status) return null;
  return (
    <>
      <h1>Board</h1>
      {list.error && <p role="alert">{list.error.message}</p>}
      {failures.map(({ id, message }) => (
        <p key={id} role="alert">
          {String(records.find((task) => task.id === id)?.name)}: {message}
          <button type="button" onClick={dismiss}>
            Close
          </button>
        </p>
      ))}
      {status.options.map(({ value, label }) => (
        <section key={value} aria-label={label}>
          <h2>{label}</h2>
          {records
            .filter((task) => task.status === value)
            .map((task) => (
              <article key={task.id} aria-busy={savingIds.includes(task.id)}>
                <Link href={navigation.recordUrl('task', task.id)}>{String(task.name)}</Link>
                <select
                  aria-label={`${status.label} of ${String(task.name)}`}
                  value={value}
                  onChange={(event) => void change(task.id, { status: Number(event.target.value) })}
                >
                  {status.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </article>
            ))}
        </section>
      ))}
    </>
  );
}
