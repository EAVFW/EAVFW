import { useMemo, useState } from 'react';
import { useClientContext } from '@eavfw/manifest';
import type { EntityDefinition, FormDefinition } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import { getFields, getFormName } from '../model/formModel';
import { getRowCollections, isRowsName } from '../model/rowNames';
import type { FormModel, Settings, TabModel } from '../model/types';
import { getEditActions } from './editActions';
import { NO_VALUES } from './objects';
import { saveRecord } from './saveRecord';
import type { SaveResult } from './saveRecord';
import type { SaveErrors } from './serverErrors';
import { useSaveChecks } from './useFormCode';
import { useFormErrors } from './useFormErrors';
import { useLatestSave } from './useLatestSave';
import { useOpenTabs } from './useOpenTabs';
import { useRecordValues } from './useRecordValues';
import { useShownForm } from './useShownForm';
import type { Values } from './values';

/** Whose form it is when it is nobody's. */
const NO_ENTITY: EntityDefinition = {
  logicalName: '',
  schemaName: '',
  collectionSchemaName: '',
  displayName: '',
  pluralName: '',
  attributes: {},
};

const toSettings = (form: FormDefinition | undefined) =>
  form?.columns as unknown as Record<string, Settings> | undefined;

const getEntries = (form: FormModel): Record<string, Settings> =>
  Object.fromEntries(getFields(form.tabs).map(({ key, settings }) => [key, settings]));

export interface RecordFormOptions {
  /** Null for a `form` that asks for something else than a record. It is checked, but not saved. */
  entityName: string | null;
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
  /** Logical name of the lookup at the record it is saved together with. It need not be filled in. */
  knownLookup?: string;
}

/** Load, edit and save one record. Knows nothing about how the form looks. */
export function useRecordForm(options: RecordFormOptions) {
  const { entityName, recordId, formName, form: given, defaults, isDraft = false } = options;
  const { knownLookup } = options;
  const { model } = useEav();
  const entity = entityName === null ? NO_ENTITY : model.get(entityName);
  const { onRequestInit } = useClientContext();
  const entries = useMemo(
    () => (given ? getEntries(given) : toSettings(entity.forms?.[getFormName(entity, formName)])),
    [given, entity, formName],
  );
  const recordValues = useRecordValues({ entity, recordId, entries, defaults, isDraft });
  const { record, savedId, createdId, initial, values, edits, change } = recordValues;
  const { getNewestValues } = recordValues;
  const shownForm = useShownForm({ entity, formName, form: given, knownLookup }, values);
  const { form, fullForm, getFormFor } = shownForm;
  const isNew = !savedId;

  const [isSaving, setIsSaving] = useState(false);
  /** How the last save went, until the user closes the message or saves again. */
  const [outcome, setOutcome] = useState<'saved' | 'failed' | null>(null);
  const { tabs, openTabs, findOpenTabs, isTabLocked, openTabsWithErrors } = useOpenTabs(
    form,
    isNew,
    isDraft,
  );
  const { errors, find, setFound, forget, setFocus } = useFormErrors({
    openTabs,
    values,
    stored: record ?? NO_VALUES,
  });
  const askApp = useSaveChecks(entity.logicalName);

  const check = (only?: TabModel[]): SaveErrors | null => {
    const newest = getNewestValues();
    const newestForm = getFormFor(newest);
    const checkedTabs = only
      ? newestForm.tabs.filter((tab) => only.some(({ key }) => key === tab.key))
      : findOpenTabs(newestForm);
    const found = { fields: find(checkedTabs, newest), general: [] };
    setFound(found);
    return Object.keys(found.fields).length > 0 ? found : null;
  };
  /** Also with the checks of the app, and says in the form how it went. */
  const checkAll = async (): Promise<SaveErrors | null> => {
    const newest = getNewestValues();
    let found = check();
    if (!found) {
      const general = await askApp(getFormFor(newest), newest);
      if (general.length > 0) found = { fields: {}, general };
    }
    if (found) setFound(found);
    setOutcome(found ? 'failed' : null);
    return found;
  };

  const send = async (): Promise<SaveResult> => {
    const sent = recordValues.startSave();
    const sentValues = { ...initial, ...sent.changes };
    setIsSaving(true);
    try {
      const invalid = await checkAll();
      if (invalid) return { ok: false, errors: invalid };
      const result = await saveRecord({
        model,
        entityName: entity.logicalName,
        recordId: savedId,
        values: savedId ? sent.changes : sentValues,
        baseUrl: recordValues.baseUrl,
        onRequestInit,
      });
      if (!result.ok) {
        setFound(result.errors);
        setOutcome('failed');
        openTabsWithErrors(result.errors.fields);
        return result;
      }
      void recordValues.showSaved(result.id, sentValues);
      if (!recordId) recordValues.setCreatedId(result.id);
      recordValues.forgetSaved(sent, initial, (name) => isRowsName(model, entity, name));
      await recordValues.reloadLists(getRowCollections(model, entity, Object.keys(sent.changes)));
      setOutcome('saved');
      return result;
    } finally {
      recordValues.endSave();
      setIsSaving(false);
    }
  };
  const save = useLatestSave(send);
  const actions = getEditActions({
    model,
    entity,
    form: fullForm,
    initial,
    change,
    onChange: forget,
  });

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
    /** What the user has changed and not saved. The same object until something else is changed. */
    changes: edits.changes,
    /** Numbers as typed. */
    typed: edits.typed,
    ...actions,
    /**
     * Runs what changes the form, and returns a function that takes the change back. That one gives
     * false when it is too late: the change has been sent, or changed again.
     */
    changeForNow: recordValues.changeForNow,
    /**
     * Marks what is missing or wrong, and returns it. Null when nothing is. Saving checks by itself.
     * Give some tabs to check only those.
     */
    check,
    /** Like `check` for the whole form, and with the checks the app has registered for it. */
    checkAll,
    /** The user has come to a field, or gone on from it. A field is checked once it is left. */
    setFocus,
    /** Fetches the record again. What the user has changed stays. */
    reload: recordValues.reload,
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
