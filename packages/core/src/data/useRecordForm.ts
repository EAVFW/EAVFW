import { useCallback, useMemo, useState } from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { useClientContext, useJsonFetcher } from '@eavfw/manifest';
import type { IRecord } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import { getNavigationName } from '../model/EntityModel';
import { buildFormModel } from '../model/formModel';
import { isSameValue, saveRecord } from './saveRecord';
import type { SaveErrors, SaveResult, Values } from './saveRecord';

const omit = <T>(record: Record<string, T>, key: string): Record<string, T> =>
  Object.fromEntries(Object.entries(record).filter(([name]) => name !== key));

const NO_ERRORS: SaveErrors = { fields: {}, general: [] };

export interface RecordFormOptions {
  entityName: string;
  /** Leave out to create a new record. */
  recordId?: string;
  formName?: string;
  /** Initial values for a new record, e.g. the parent it is created from. */
  defaults?: Values;
}

/** Load, edit and save one record. Knows nothing about how the form looks. */
export function useRecordForm({ entityName, recordId, formName, defaults }: RecordFormOptions) {
  const { model, texts } = useEav();
  const entity = model.get(entityName);
  const form = useMemo(() => buildFormModel(model, entity, formName), [model, entity, formName]);
  const { onRequestInit } = useClientContext();
  const [baseUrl, fetcher] = useJsonFetcher();
  const { mutate: mutateCache } = useSWRConfig();

  const expand = useMemo(
    () =>
      Object.entries(model.attributes(entity))
        .map(([key, attribute]) => model.field(key, attribute))
        .filter((field) => field.lookupEntity)
        .map((field) => getNavigationName(field.logicalName))
        .join(','),
    [model, entity],
  );
  const records = `${baseUrl}/entities/${entity.collectionSchemaName}`;
  const key = recordId
    ? `${records}/records/${recordId}${expand ? `?$expand=${expand}` : ''}`
    : null;
  const { data, error, mutate } = useSWR<{ value: IRecord }>(key, {
    fetcher,
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
  });
  const record = recordId ? data?.value : undefined;

  const initial = useMemo<Values>(() => {
    if (recordId) return record ?? {};
    const values: Values = {};
    for (const attribute of Object.values(model.attributes(entity))) {
      if (attribute.default !== undefined) values[attribute.logicalName] = attribute.default;
    }
    return { ...values, ...defaults };
  }, [model, entity, recordId, record, defaults]);

  const [changes, setChanges] = useState<Values>({});
  const [errors, setErrors] = useState<SaveErrors>(NO_ERRORS);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const setValue = useCallback(
    (logicalName: string, value: unknown) => {
      setIsSaved(false);
      setErrors((old) => ({ ...old, fields: omit(old.fields, logicalName) }));
      setChanges((old) => {
        const rest = omit(old, logicalName);
        return isSameValue(value, initial[logicalName]) ? rest : { ...rest, [logicalName]: value };
      });
    },
    [initial],
  );

  const save = useCallback(async (): Promise<SaveResult> => {
    const values = recordId ? changes : { ...initial, ...changes };
    const missing = form.tabs
      .flatMap((tab) => tab.columns.flatMap((c) => c.sections.flatMap((s) => s.fields)))
      .filter((field) => field.required && !field.readOnly && field.kind !== 'boolean')
      .filter((field) => isSameValue({ ...initial, ...changes }[field.logicalName], undefined));
    if (missing.length > 0) {
      const fields = Object.fromEntries(missing.map((f) => [f.logicalName, [texts.required]]));
      const invalid = { fields, general: [] };
      setErrors(invalid);
      return { ok: false, errors: invalid };
    }

    setIsSaving(true);
    try {
      const result = await saveRecord({
        model,
        entityName,
        recordId,
        values,
        baseUrl,
        onRequestInit,
      });
      setErrors(result.ok ? NO_ERRORS : result.errors);
      if (!result.ok) return result;
      if (recordId) await mutate();
      // Keep what the user typed while the request was running.
      setChanges((now) =>
        Object.fromEntries(Object.entries(now).filter(([name, value]) => value !== changes[name])),
      );
      setIsSaved(true);
      await mutateCache((other) => typeof other === 'string' && other.startsWith(`${records}?`));
      return result;
    } finally {
      setIsSaving(false);
    }
  }, [
    recordId,
    changes,
    initial,
    form,
    texts,
    model,
    entityName,
    baseUrl,
    onRequestInit,
    mutate,
    mutateCache,
    records,
  ]);

  return {
    entity,
    form,
    record,
    values: useMemo<Values>(() => ({ ...initial, ...changes }), [initial, changes]),
    setValue,
    save,
    errors,
    loadError: error as Error | undefined,
    isLoading: !!recordId && !record && !error,
    isDirty: Object.keys(changes).length > 0,
    isSaving,
    isSaved,
  };
}

export type RecordFormState = ReturnType<typeof useRecordForm>;
