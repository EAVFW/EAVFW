import { useState } from 'react';
import { formatValue, useEav, useNavigation, useRecordList } from '@eavfw/core';
import type { RecordListState } from '@eavfw/core';

import { Link } from '../../../examples/own-ui/Link';
import { readListAddress, useListAddress } from '../../../examples/own-ui/listAddress';
import { DealPanel } from './ai-DealPanel';
import './ai-dealDesk.css';

/** The deals, and beside them the one the address asks for: its id, or `new`. */
export function DealDesk({ openId }: { openId?: string }) {
  const { texts } = useEav();
  const { createUrl, getParam } = useNavigation();
  const [start] = useState(() => readListAddress(getParam));
  const list = useRecordList({ entityName: 'deal', viewName: 'All', pageSize: 20, start });
  useListAddress(list);
  return (
    <div className="desk">
      <section aria-label={list.entity.pluralName}>
        <header>
          <h1>{list.entity.pluralName}</h1>
          <Link href={createUrl('deal')}>{texts.commands.create}</Link>
        </header>
        <input
          type="search"
          aria-label="Search"
          placeholder="Search"
          value={list.search}
          onChange={(event) => list.setSearch(event.target.value)}
        />
        <Stages list={list} />
        {list.error && <p role="alert">{list.error.message}</p>}
        <Deals list={list} openId={openId} />
        <Pages list={list} />
      </section>
      {openId ? (
        <DealPanel key={openId} recordId={openId === 'new' ? undefined : openId} />
      ) : (
        <p className="nothing">Choose a deal to see it here.</p>
      )}
    </div>
  );
}

/** One button for each stage in the manifest, and one for all of them. */
function Stages({ list }: { list: RecordListState }) {
  const column = list.columns.find(({ key }) => key === 'Stage');
  const chosen = list.filters.Stage?.value;
  const stages = [{ value: undefined, label: 'All' }, ...(column?.field.options ?? [])];
  return (
    <div role="group" aria-label={column?.label} className="stages">
      {stages.map(({ value, label }) => (
        <button
          key={label}
          aria-pressed={chosen === value}
          onClick={() =>
            list.setFilter('Stage', value === undefined ? null : { operator: 'equals', value })
          }
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/** The columns of the view, written as the manifest says. */
function Deals({ list, openId }: { list: RecordListState; openId?: string }) {
  const { model, texts } = useEav();
  const { recordUrl } = useNavigation();
  if (list.records.length === 0 && !list.isLoading) return <p>{texts.noMatches}</p>;
  return (
    <ul>
      {list.records.map((record) => (
        <li key={record.id} data-open={record.id === openId}>
          {list.columns.map(({ key, field, isPrimary }) => {
            const text = formatValue(model, field, record, texts);
            if (isPrimary)
              return (
                <Link key={key} href={recordUrl('deal', record.id)}>
                  {text}
                </Link>
              );
            return (
              <span key={key} data-column={key} data-value={String(record[field.logicalName])}>
                {text}
              </span>
            );
          })}
        </li>
      ))}
    </ul>
  );
}

function Pages({ list }: { list: RecordListState }) {
  const { texts } = useEav();
  const { page, pageSize, total = 0, setPage } = list;
  const count = Math.ceil(total / (pageSize ?? Infinity));
  if (count < 2) return null;
  return (
    <p>
      <button disabled={page === 0} onClick={() => setPage(page - 1)}>
        {texts.commands.previousPage}
      </button>
      {` ${page + 1} / ${count} `}
      <button disabled={page + 1 >= count} onClick={() => setPage(page + 1)}>
        {texts.commands.nextPage}
      </button>
    </p>
  );
}
