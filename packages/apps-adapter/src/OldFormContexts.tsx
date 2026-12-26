import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ContextType, PropsWithChildren } from 'react';
import { FormDataContext } from '@eavfw/apps';
import { useCurrentRecord, useEav, useReload } from '@eavfw/core';
import type { CurrentRecord } from '@eavfw/core';
import { EAVFormContext } from '@eavfw/forms';
import type { EAVFormContextActions, EAVFormContextState } from '@eavfw/forms';
import { getRecordSWR } from '@eavfw/manifest';
import type { IRecord } from '@eavfw/manifest';

import { changeRecord } from './changeRecord';

type Values = CurrentRecord['values'];
type OldState = EAVFormContextState<Values>;
/** What `useEAVForm` gives beside the collected value. */
type OldActions = EAVFormContextActions<Values, OldState>;
type OldFormData = ContextType<typeof FormDataContext>;

const NO_ERRORS = {} as OldFormData['extraErrors'];

const toState = (formValues: Values): OldState => ({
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
  const useCollector: OldActions['useCollector'] = (collect) => [collect(state), all, ''];
  const all: OldActions = { ...actions, useCollector };
  const form: ContextType<typeof EAVFormContext> = {
    purpose: 'form',
    actions: all,
    state,
    etag: '',
  };
  const data: OldFormData = {
    mutate: () => void reload(),
    record: expanded,
    isLoading: false,
    onChangeCallback: (values, context) => {
      changeRecord(record, expanded, values);
      context?.onCommit?.();
    },
    addExpand,
    extraErrors: NO_ERRORS,
  };
  return (
    <FormDataContext.Provider value={data}>
      <EAVFormContext.Provider value={form}>{children}</EAVFormContext.Provider>
    </FormDataContext.Provider>
  );
}

/** Two changes in the same handler both count, though nothing is drawn between them. */
function useOldActions(record: CurrentRecord, values: IRecord): Omit<OldActions, 'useCollector'> {
  const newest = useRef({ record, values });
  useEffect(() => {
    newest.current = { record, values };
  });
  return useMemo(() => {
    const onChange: OldActions['onChange'] = (change) => {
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
      updateState: (change) =>
        onChange((values) =>
          change(toState(values) as Parameters<typeof change>[0], { replaceState: false }),
        ),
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
