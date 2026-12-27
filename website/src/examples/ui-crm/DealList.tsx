import { formatValue, useEav, useNavigation, useRecordList } from '@eavfw/core';

import { Link } from './Link';

export function DealList() {
  const { model, texts } = useEav();
  const { recordUrl, createUrl } = useNavigation();
  const list = useRecordList({ entityName: 'deal' });
  const { entity, columns, records, total, error } = list;
  return (
    <main>
      <h1>
        {model.title(entity, true)} ({total ?? '…'})
      </h1>
      <Link href={createUrl('deal')}>New deal</Link>
      <input
        type="search"
        aria-label="Search"
        value={list.search}
        onChange={(event) => list.setSearch(event.target.value)}
      />
      {error && <p role="alert">{error.message}</p>}
      <table>
        <thead>
          <tr>
            {columns.map(({ key, label, field }) => (
              <th key={key}>
                <button onClick={() => list.toggleSort(field.logicalName)}>{label}</button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={record.id}>
              {columns.map(({ key, field, isPrimary }) => {
                const text = formatValue(model, field, record, texts);
                return (
                  <td key={key}>
                    {isPrimary ? <Link href={recordUrl('deal', record.id)}>{text}</Link> : text}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
