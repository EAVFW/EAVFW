import type { IRecord } from '@eavfw/manifest';

import type { Values } from '../data/values';
import { useEav } from '../EavProvider';
import { useCurrentRecord } from './useCurrentRecord';

const toRows = (value: unknown): Values[] => (Array.isArray(value) ? (value as Values[]) : []);

/**
 * New records of another entity that are saved together with the record of the form around this
 * component. They are kept in its values under the name of their collection, e.g. `orders`.
 */
export function useAddedRecords(entityName: string) {
  const { model } = useEav();
  const parent = useCurrentRecord();
  const name = model.get(entityName).collectionSchemaName.toLowerCase();
  const stored = toRows((parent?.record as Values | null | undefined)?.[name]);
  const records = toRows(parent?.values[name]).filter((record) => !stored.includes(record));

  const keep = (next: Values[]) => {
    const known = stored.filter((record) => (record as Partial<IRecord>).id);
    parent?.setValues({ [name]: next.length > 0 ? [...known, ...next] : undefined });
  };
  return {
    records,
    /** False outside a form. */
    canAdd: parent !== null,
    /** While they are being saved they can neither be changed nor removed. */
    isSaving: parent?.isSaving ?? false,
    add: (record: Values) => keep([...records, record]),
    replace: (index: number, record: Values) =>
      keep(records.map((old, position) => (position === index ? record : old))),
    remove: (index: number) => keep(records.filter((_, position) => position !== index)),
  };
}

export type AddedRecords = ReturnType<typeof useAddedRecords>;
