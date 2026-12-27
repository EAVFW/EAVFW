import type { DragEvent } from 'react';
import { formatValue, useEav, useRecordChanges, useRecordList } from '@eavfw/core';
import type { FieldModel } from '@eavfw/core';
import type { IRecord } from '@eavfw/manifest';

import { Link } from './Link';
import './ownBoard.css';

/** A board in your own look. Lists, choices, formats and saving come from the hooks. */
export function OwnBoard({ entityName, by }: { entityName: string; by: FieldModel }) {
  const { model, navigation, texts } = useEav();
  const list = useRecordList({ entityName, pageSize: 100 });
  const { records, change, savingIds, failures, dismiss } = useRecordChanges(list);
  const details = list.columns.filter(({ isPrimary, key }) => !isPrimary && key !== by.key);
  const nameOf = (record?: IRecord) => String(record?.[model.primaryField(list.entity)] ?? '');

  const move = (id: string, value: string | number) => change(id, { [by.logicalName]: value });
  const drop = (event: DragEvent, value: string | number) => {
    event.preventDefault();
    void move(event.dataTransfer.getData('text/plain'), value);
  };

  return (
    <main className="board">
      <h1>{list.entity.pluralName}</h1>
      {failures.map(({ id, message }) => (
        <p key={id} role="alert">
          {nameOf(records.find((record) => record.id === id))}: {message}{' '}
          <button onClick={dismiss}>Close</button>
        </p>
      ))}
      <div className="board-columns">
        {by.options.map(({ value, label }) => {
          const cards = records.filter((record) => record[by.logicalName] === value);
          return (
            <section
              key={value}
              aria-label={label}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => drop(event, value)}
            >
              <h2>
                {label} <span>{cards.length}</span>
              </h2>
              {cards.map((record) => (
                <article
                  key={record.id}
                  draggable
                  aria-busy={savingIds.includes(record.id)}
                  onDragStart={(event) => event.dataTransfer.setData('text/plain', record.id)}
                >
                  <Link href={navigation.recordUrl(entityName, record.id)}>{nameOf(record)}</Link>
                  {details.map(({ key, field }) => (
                    <p key={key}>{formatValue(model, field, record, texts)}</p>
                  ))}
                  <select
                    aria-label={`${by.label} of ${nameOf(record)}`}
                    value={value}
                    onChange={(event) => void move(record.id, Number(event.target.value))}
                  >
                    {by.options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </main>
  );
}
