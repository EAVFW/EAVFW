import { useState } from 'react';
import { useClientContext } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import { getFields } from '../model/formModel';
import type { FieldModel, FormModel, TabModel } from '../model/types';
import { checkFields } from '../rules/checkFields';
import { dropSaved, editField, editFields, editLookupDraft } from './formEdits';
import { omit } from './omit';
import { saveRecord } from './saveRecord';
import type { SaveResult } from './saveRecord';
import type { SaveErrors } from './serverErrors';
import { useLatestSave } from './useLatestSave';
import { useOpenTabs } from './useOpenTabs';
import { useRecordValues } from './useRecordValues';
import { useShownForm } from './useShownForm';
import type { Values } from './values';

const NO_ERRORS: SaveErrors = { fields: {}, general: [] };

export interface RecordFormOptions {
  entityName: string;
  /** Leave out to create a new record. */
  recordId?: string;
  /** Leave out to use the first form. */
  formName?: string;
  /** A form that is not among the entity's, e.g. a wizard's. Give the same object every time. */
  form?: FormModel;
  /** Initial values for a new record. They win over the attributes' defaults and the address. */
  defaults?: Values;
  /** The record is saved together with another one, so every tab is open from the start. */
  isDraft?: boolean;
}

/** Load, edit and save one record. Knows nothing about how the form looks. */
export function useRecordForm(options: RecordFormOptions) {
  const { entityName, recordId, formName, form: given, defaults, isDraft = false } = options;
  const { model, texts } = useEav();
  const entity = model.get(entityName);
  const { onRequestInit } = useClientContext();
  const recordValues = useRecordValues({ entity, recordId, defaults, isDraft });
  const { record, savedId, createdId, initial, values, edits, change } = recordValues;
  const { getNewest, getNewestValues } = recordValues;
  const { form, getFormFor } = useShownForm({ entity, formName, form: given }, values);
  const isNew = !savedId;

  const [errors, setErrors] = useState<SaveErrors>(NO_ERRORS);
  const [isSaving, setIsSaving] = useState(false);
  /** How the last save went, until the user closes the message or saves again. */
  const [outcome, setOutcome] = useState<'saved' | 'failed' | null>(null);
  const { tabs, openTabs, findOpenTabs, isTabLocked, openTabsWithErrors } = useOpenTabs(
    form,
    isNew,
    isDraft,
  );

  const forgetError = ({ logicalName }: FieldModel) => {
    setErrors((old) => ({ ...old, fields: omit(old.fields, logicalName) }));
  };
  const check = (only?: TabModel[]): SaveErrors | null => {
    const newest = getNewestValues();
    const newestForm = getFormFor(newest);
    const checkedTabs = only
      ? newestForm.tabs.filter((tab) => only.some(({ key }) => key === tab.key))
      : findOpenTabs(newestForm);
    const formValues = { values: newest, stored: record ?? {} };
    const fields = checkFields(getFields(checkedTabs), formValues, texts, model.locale);
    const found = { fields, general: [] };
    setErrors(found);
    return Object.keys(fields).length > 0 ? found : null;
  };

  const send = async (): Promise<SaveResult> => {
    const invalid = check();
    setOutcome(invalid ? 'failed' : null);
    if (invalid) return { ok: false, errors: invalid };
    setIsSaving(true);
    const sent = getNewest();
    const sentValues = { ...initial, ...sent.changes };
    try {
      const result = await saveRecord({
        model,
        entityName,
        recordId: savedId,
        values: savedId ? sent.changes : sentValues,
        baseUrl: recordValues.baseUrl,
        onRequestInit,
      });
      if (!result.ok) {
        setErrors(result.errors);
        setOutcome('failed');
        openTabsWithErrors(result.errors.fields);
        return result;
      }
      void recordValues.showSaved(result.id, sentValues);
      if (!recordId) recordValues.setCreatedId(result.id);
      change((now) => dropSaved(now, sent, initial));
      await recordValues.reloadLists();
      setOutcome('saved');
      return result;
    } finally {
      setIsSaving(false);
    }
  };
  const save = useLatestSave(send);

  return {
    entity,
    /** With the manifest's rules applied: what is hidden for these values is not in it. */
    form,
    tabs,
    openTabs,
    isTabLocked,
    /** Null until it is saved the first time. */
    recordId: savedId ?? null,
    record,
    values,
    /** Numbers as typed. */
    typed: edits.typed,
    setValue: (field: FieldModel, value: unknown) => {
      forgetError(field);
      change((old) => editField(old, initial, field, value, model.locale));
    },
    /** Point a lookup at a new record that is saved together with this one. */
    setDraft: (field: FieldModel, draft: Values) => {
      forgetError(field);
      change((old) => editLookupDraft(old, field, draft));
    },
    /**
     * Marks what is missing or wrong, and returns it. Null when nothing is. Saving checks by itself.
     * Give some tabs to check only those.
     */
    check,
    /** Fetches the record again. What the user has changed stays. */
    reload: recordValues.reload,
    /** Several at once, by logical name, e.g. from a workflow. Other names are kept as they are. */
    setValues: (changes: Values) => {
      const names = Object.keys(changes);
      setErrors((old) => ({ ...old, fields: omit(old.fields, ...names) }));
      change((old) => editFields(old, initial, model, entity, changes));
    },
    /** What a new record would be saved with. */
    getNewRecord: getNewestValues,
    save,
    createdId,
    errors,
    loadError: recordValues.error,
    isLoading: !!recordId && !record && !recordValues.error,
    isDirty: Object.keys(edits.changes).length > 0,
    isSaving,
    outcome,
    dismissOutcome: () => setOutcome(null),
  };
}

export type RecordFormState = ReturnType<typeof useRecordForm>;
