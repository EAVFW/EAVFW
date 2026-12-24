import { useEffect } from 'react';
import useSWR from 'swr';
import { useJsonFetcher } from '@eavfw/manifest';
import type { IRecord } from '@eavfw/manifest';

import type { RecordFormState } from '../data/useRecordForm';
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
 * gone is sent together with the record.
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
  const valueName = String(getTypeInfo(field.attribute).props.logicalName);
  const { collectionSchemaName } = model.get(valueName);
  const query = toQueryString({ $filter: `${form.entity.logicalName}id eq ${form.recordId}` });
  const { data, isLoading, isValidating, error, mutate } = useSWR<{ items: Row[] }>(
    form.recordId ? `${baseUrl}/entities/${collectionSchemaName}?${query}` : null,
    { fetcher, revalidateOnFocus: false },
  );
  const saved = data?.items ?? [];

  const added = form.values[name] as Row[] | undefined;
  const removed = form.values[`${name}@deleted`] as string[] | undefined;
  const isChanged = removed !== undefined;
  useEffect(() => {
    if (!isChanged) void mutate();
  }, [isChanged, mutate]);

  const kept = saved.filter(({ id }) => !removed?.includes(id));
  const rows = isChanged ? [...kept, ...(added ?? [])] : saved;
  return {
    chosen: rows.map((row) => Number(row[valueName])),
    choose: (chosen) => {
      const isGone = (row: Row) => !chosen.includes(Number(row[valueName]));
      const isSaved = (value: number) => saved.some((row) => Number(row[valueName]) === value);
      form.setValues({
        [name]: chosen.filter((value) => !isSaved(value)).map((value) => ({ [valueName]: value })),
        [`${name}@deleted`]: saved.filter(isGone).map(({ id }) => id),
      });
    },
    isLoading: isLoading || (isValidating && !isChanged),
    error: error as Error | undefined,
  };
}
