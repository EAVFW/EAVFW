import useSWR from 'swr';
import { useJsonFetcher } from '@eavfw/manifest';
import type { IRecord } from '@eavfw/manifest';

import type { RecordFormState } from '../data/useRecordForm';
import { useReadableError } from '../data/useReadableError';
import type { Values } from '../data/values';
import { useEav } from '../EavProvider';
import { getTypeInfo } from '../model/EntityModel';
import { toQueryString } from '../model/listModel';
import type { FieldModel } from '../model/types';

type Row = IRecord & Record<string, unknown>;

export interface ChoicesState {
  /** Values of the options that are on. */
  chosen: number[];
  choose: (chosen: number[]) => void;
  /** Nothing can be chosen until the saved ones are known. */
  isLoading: boolean;
  error: Error | undefined;
}

/**
 * Several choices are rows of their own, one for each option that is on. What is new and what is
 * gone is sent together with the record. While that is under way it can be added to, not undone.
 *
 * @example
 * ```tsx
 * const { chosen, choose } = useChoices(field, form);
 * ```
 */
export function useChoices(field: FieldModel, form: RecordFormState): ChoicesState {
  const { model } = useEav();
  const [baseUrl, fetcher] = useJsonFetcher();
  const name = field.logicalName;
  const stored = (form.record ?? {}) as Partial<Values>;
  const valueName = String(getTypeInfo(field.attribute).props.logicalName);
  const { collectionSchemaName } = model.get(valueName);
  const query = toQueryString({ $filter: `${form.entity.logicalName}id eq ${form.recordId}` });
  const { data, isValidating, error } = useSWR<{ items: Row[] }>(
    form.recordId ? `${baseUrl}/entities/${collectionSchemaName}?${query}` : null,
    { fetcher, revalidateOnFocus: false },
  );
  const readableError = useReadableError(error);
  const saved = data?.items ?? [];

  /** What the record itself holds was sent with it, and is among the saved ones. */
  const readChanges = <T>(key: string): T[] => {
    const value = form.values[key];
    return Array.isArray(value) && value !== stored[key] ? (value as T[]) : [];
  };
  const added = readChanges<Row>(name);
  const removed = readChanges<string>(`${name}@deleted`);
  const getValue = (row: Row) => Number(row[valueName]);
  const kept = saved.filter(({ id }) => !removed.includes(id));
  return {
    chosen: [...kept, ...added].map(getValue),
    choose: (chosen) => {
      if (isValidating) return;
      const isOn = (row: Row) => chosen.includes(getValue(row));
      const stillAdded = added.filter((row) => form.isSaving || isOn(row));
      const gone = saved.filter((row) => !isOn(row) || (form.isSaving && removed.includes(row.id)));
      const known = [...saved, ...stillAdded].map(getValue);
      const isNew = (value: number) => !known.includes(value);
      form.setValues({
        [name]: [...stillAdded, ...chosen.filter(isNew).map((value) => ({ [valueName]: value }))],
        [`${name}@deleted`]: gone.map(({ id }) => id),
      });
    },
    isLoading: isValidating,
    error: readableError,
  };
}
