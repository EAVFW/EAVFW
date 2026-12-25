import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ContextType, PropsWithChildren } from 'react';
import { FormDataContext } from '@eavfw/apps';
import { useCurrentRecord, useEav, useReload } from '@eavfw/core';
import type { CurrentRecord } from '@eavfw/core';
import { EAVFormContext } from '@eavfw/forms';
import type { CollectedActions, EAVFormContextState } from '@eavfw/forms';
import { getRecordSWR } from '@eavfw/manifest';
import type { IRecord } from '@eavfw/manifest';

import { changeRecord } from './changeRecord';

const toState = (formValues: CurrentRecord['values']): EAVFormContextState => ({
  formValues,
  fieldMetadata: {},
  errors: {},
  isErrorsUpdated: false,
});

/** Answers `useEAVForm` and `useFormChangeHandlerProvider`. Neither is there outside a form. */
export function OldFormContexts({ children }: PropsWithChildren) {
  const record = useCurrentRecord();
  return record ? <InForm record={record}>{children}</InForm> : <>{children}</>;
}

function InForm({ record, children }: PropsWithChildren<{ record: CurrentRecord }>) {
  const { expanded, addExpand } = useExpanded(record);
  const reload = useReload();
  const actions = useOldActions(record, expanded);
  const state = toState(expanded);
  const form: ContextType<typeof EAVFormContext> = {
    purpose: 'form',
    actions: { ...actions, useCollector: (collect) => [collect(state), actions, ''] },
    state,
    etag: '',
  };
  const data: ContextType<typeof FormDataContext> = {
    mutate: () => void reload(),
    record: expanded,
    isLoading: false,
    onChangeCallback: (values, context) => {
      changeRecord(record, expanded, values);
      context?.onCommit?.();
    },
    addExpand,
    extraErrors: {},
  };
  return (
    <FormDataContext.Provider value={data}>
      <EAVFormContext.Provider value={form}>{children}</EAVFormContext.Provider>
    </FormDataContext.Provider>
  );
}

/** Two changes in the same handler both count, though nothing is drawn between them. */
function useOldActions(record: CurrentRecord, values: IRecord): CollectedActions {
  const newest = useRef({ record, values });
  useEffect(() => {
    newest.current = { record, values };
  });
  return useMemo(() => {
    const onChange: CollectedActions['onChange'] = (change) => {
      const before = newest.current.values;
      const after = structuredClone(before);
      const context: Parameters<typeof change>[1] = { skipValidation: false };
      change(after, context);
      newest.current.values = after;
      changeRecord(newest.current.record, before, after);
      context.onCommit?.();
      if (context.autoSave) void newest.current.record.save();
    };
    return {
      onChange,
      updateState: (change) => onChange((values) => change(toState(values), {})),
      runValidation: (onComplete) => onComplete?.(),
      addVisited: () => undefined,
    };
  }, []);
}

/** The values of the form, with what old code has asked to have expanded beside them. */
function useExpanded({ entityName, recordId, record, values }: CurrentRecord) {
  const { model } = useEav();
  const [expands, setExpands] = useState<string[]>([]);
  const addExpand = useCallback((expand: string) => {
    setExpands((old) => [...old, expand]);
    return () => setExpands((old) => old.filter((other) => other !== expand));
  }, []);
  const { record: more } = getRecordSWR(
    model.get(entityName).collectionSchemaName,
    recordId ?? '',
    `?$expand=${expands.join(',')}`,
    recordId !== null && expands.length > 0,
  );
  const expanded = useMemo(
    () => ({ ...more, ...record, ...values }) as IRecord,
    [more, record, values],
  );
  return { expanded, addExpand };
}
