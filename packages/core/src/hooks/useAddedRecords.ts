import { useEffect, useRef } from 'react';
import type { IRecord } from '@eavfw/manifest';

import type { Values } from '../data/values';
import { useEav } from '../EavProvider';
import { useCurrentRecord } from './useCurrentRecord';

const toRows = (value: unknown): Values[] => (Array.isArray(value) ? (value as Values[]) : []);
const getId = (row: Values) => (row as Partial<IRecord>).id;

/**
 * New records of another entity that are saved together with the record of the form around this
 * component. They are kept in its values under the name of their collection, e.g. `orders`.
 */
export function useAddedRecords(entityName: string) {
  const { model } = useEav();
  const parent = useCurrentRecord();
  const latest = useRef(parent);
  useEffect(() => {
    latest.current = parent;
  });
  const name = model.get(entityName).collectionSchemaName.toLowerCase();
  const getStored = (from: typeof parent) => toRows((from?.record as Values | null)?.[name]);
  const getAdded = (from: typeof parent, values: Values | undefined) => {
    const stored = getStored(from);
    const isStored = (row: Values) =>
      stored.some((other) => other === row || (getId(row) && getId(other) === getId(row)));
    return toRows(values?.[name]).filter((row) => !isStored(row));
  };
  const records = getAdded(parent, parent?.values);

  /** Whoever asks may have waited since the page was drawn, and a save may have ended meanwhile. */
  const change = (update: (rows: Values[]) => Values[]) => {
    const now = latest.current;
    const next = update(getAdded(now, now?.getValues()));
    const known = getStored(now).filter(getId);
    now?.setValues({ [name]: next.length > 0 ? [...known, ...next] : undefined });
  };
  /** Not when it has been sent, or it would be sent again. */
  const changeOne = (index: number, next: Values[]) => {
    if (latest.current?.isSaving) return;
    change((rows) => rows.flatMap((row) => (row === records[index] ? next : [row])));
  };
  return {
    records,
    /** False outside a form. */
    canAdd: parent !== null,
    /** While they are being saved they can neither be changed nor removed. */
    isSaving: parent?.isSaving ?? false,
    add: (record: Values) => change((rows) => [...rows, record]),
    replace: (index: number, record: Values) => changeOne(index, [record]),
    remove: (index: number) => changeOne(index, []),
  };
}

export type AddedRecords = ReturnType<typeof useAddedRecords>;
