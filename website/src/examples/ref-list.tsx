import { formatValue, useEav, useNavigation, useRecordList } from '@eavfw/core';

/** The view in the manifest decides the columns and their order. */
export function DealList() {
  const { model, texts } = useEav();
  const { recordUrl } = useNavigation();
  const list = useRecordList({ entityName: 'deal', pageSize: 10 });
  return (
    <>
      <input
        type="search"
        aria-label="Search"
        value={list.search}
        onChange={(event) => list.setSearch(event.target.value)}
      />
      <ul>
        {list.records.map((deal) => (
          <li key={deal.id}>
            <a href={recordUrl('deal', deal.id)}>
              {list.columns
                .map(({ field }) => formatValue(model, field, deal, texts))
                .join(', ')}
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
