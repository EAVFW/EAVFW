import { useMemo, useState } from 'react';
import { useSWRConfig } from 'swr';
import { useClientContext } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import { buildFormModel, getFields } from '../model/formModel';
import { getStartValues, readAddressValues } from '../model/startValues';
import type { FieldModel } from '../model/types';
import {
  checkFields,
  dropSaved,
  editField,
  editLookupDraft,
  NO_EDITS,
  toNewRecord,
} from './formEdits';
import { omit } from './omit';
import { saveRecord } from './saveRecord';
import type { SaveResult } from './saveRecord';
import type { SaveErrors } from './serverErrors';
import { useOpenTabs } from './useOpenTabs';
import { useRecord } from './useRecord';
import type { Values } from './values';

const NO_ERRORS: SaveErrors = { fields: {}, general: [] };

export interface RecordFormOptions {
  entityName: string;
  /** Leave out to create a new record. */
  recordId?: string;
  formName?: string;
  /** Initial values for a new record. They win over the attributes' defaults and the address. */
  defaults?: Values;
  /** The record is saved together with another one, so every tab is open from the start. */
  isDraft?: boolean;
}

/** Load, edit and save one record. Knows nothing about how the form looks. */
export function useRecordForm(options: RecordFormOptions) {
  const { entityName, recordId, formName, defaults, isDraft = false } = options;
  const { model, texts, user, preset, navigation } = useEav();
  const entity = model.get(entityName);
  const form = useMemo(
    () => buildFormModel(model, entity, { formName, user, defaultForm: preset.defaultForm }),
    [model, entity, formName, user, preset],
  );
  const { onRequestInit } = useClientContext();
  const { mutate: mutateCache } = useSWRConfig();
  const { record, error, reload, list, baseUrl } = useRecord(entity, recordId);

  /** Set when a new record is saved, so saving once more does not make another one. */
  const [created, setCreated] = useState<{ id: string; values: Values } | null>(null);
  const isNew = !recordId && !created;
  const address = JSON.stringify(
    recordId || isDraft ? {} : readAddressValues(model, entity, navigation.getParam),
  );
  const initial = useMemo<Values>(() => {
    if (recordId) return record ?? {};
    if (created) return created.values;
    return { ...getStartValues(model, entity, JSON.parse(address)), ...defaults };
  }, [model, entity, recordId, record, created, address, defaults]);

  const [edits, setEdits] = useState(NO_EDITS);
  const [errors, setErrors] = useState<SaveErrors>(NO_ERRORS);
  const [isSaving, setIsSaving] = useState(false);
  /** How the last save went, until the user has read it or, when it went well, moved on. */
  const [outcome, setOutcome] = useState<'saved' | 'failed' | null>(null);
  const values = useMemo<Values>(
    () => ({ ...initial, ...edits.changes }),
    [initial, edits.changes],
  );

  const { tabs, openTabs, isTabLocked, openTabsWithErrors } = useOpenTabs(form, isNew, isDraft);

  const forgetError = ({ logicalName }: FieldModel) => {
    setOutcome((old) => (old === 'saved' ? null : old));
    setErrors((old) => ({ ...old, fields: omit(old.fields, logicalName) }));
  };
  const check = (): SaveErrors | null => {
    const fields = checkFields(getFields(openTabs), values, texts, model.locale);
    const found = { fields, general: [] };
    setErrors(found);
    return Object.keys(fields).length > 0 ? found : null;
  };

  const save = async (): Promise<SaveResult> => {
    const invalid = check();
    setOutcome(invalid ? 'failed' : null);
    if (invalid) return { ok: false, errors: invalid };
    const id = recordId ?? created?.id;
    const saved = edits;
    setIsSaving(true);
    try {
      const result = await saveRecord({
        model,
        entityName,
        recordId: id,
        values: id ? saved.changes : toNewRecord(getFields(form.tabs), values),
        baseUrl,
        onRequestInit,
      });
      setErrors(result.ok ? NO_ERRORS : result.errors);
      setOutcome(result.ok ? 'saved' : 'failed');
      if (!result.ok) {
        openTabsWithErrors(result.errors.fields);
        return result;
      }
      if (recordId) await reload();
      else setCreated({ id: result.id, values });
      setEdits((now) => dropSaved(now, saved));
      await mutateCache((key) => typeof key === 'string' && key.startsWith(`${list}?`));
      return result;
    } finally {
      setIsSaving(false);
    }
  };

  return {
    entity,
    form,
    tabs,
    openTabs,
    isTabLocked,
    record,
    values,
    /** Numbers as typed. */
    typed: edits.typed,
    setValue: (field: FieldModel, value: unknown) => {
      forgetError(field);
      setEdits((old) => editField(old, initial, field, value, model.locale));
    },
    /** Point a lookup at a new record that is saved together with this one. */
    setDraft: (field: FieldModel, draft: Values) => {
      forgetError(field);
      setEdits((old) => editLookupDraft(old, field, draft));
    },
    /** Marks what is missing or wrong, and returns it. Null when nothing is. */
    check,
    /** What a new record would be saved with. */
    getNewRecord: () => toNewRecord(getFields(form.tabs), values),
    save,
    createdId: created?.id ?? null,
    errors,
    loadError: error,
    isLoading: !!recordId && !record && !error,
    isDirty: Object.keys(edits.changes).length > 0,
    isSaving,
    outcome,
    dismissOutcome: () => setOutcome(null),
  };
}

export type RecordFormState = ReturnType<typeof useRecordForm>;
