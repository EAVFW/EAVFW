import { useMemo, useState } from 'react';
import { useClientContext } from '@eavfw/manifest';

import { useEav } from '../EavProvider';
import { useExpressionScope } from '../hooks/useExpressionScope';
import { buildFormModel, getFields } from '../model/formModel';
import { getStartValues, readAddressValues } from '../model/startValues';
import type { FieldModel, FormModel, TabModel } from '../model/types';
import { applyRules } from '../rules/applyRules';
import { checkFields, dropSaved, editField, editFields, editLookupDraft } from './formEdits';
import { omit } from './omit';
import { saveRecord } from './saveRecord';
import type { SaveResult } from './saveRecord';
import type { SaveErrors } from './serverErrors';
import { useEdits } from './useEdits';
import { useLatestSave } from './useLatestSave';
import { useOpenTabs } from './useOpenTabs';
import { useRecord } from './useRecord';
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
  const { model, texts, user, preset, navigation } = useEav();
  const entity = model.get(entityName);
  const fullForm = useMemo(
    () =>
      given ?? buildFormModel(model, entity, { formName, user, defaultForm: preset.defaultForm }),
    [given, model, entity, formName, user, preset],
  );
  const { onRequestInit } = useClientContext();
  /** Set when a new record is saved, so saving once more does not make another one. */
  const [createdId, setCreatedId] = useState<string | null>(null);
  const savedId = recordId ?? createdId ?? undefined;
  const isNew = !savedId;
  const { record, error, showSaved, reload, reloadLists, baseUrl } = useRecord(entity, savedId);
  const address = JSON.stringify(
    recordId || isDraft ? {} : readAddressValues(model, entity, navigation.getParam),
  );
  const initial = useMemo<Values>(() => {
    if (savedId) return record ?? {};
    return { ...getStartValues(model, entity, JSON.parse(address)), ...defaults };
  }, [model, entity, savedId, record, address, defaults]);

  const { edits, change, getNewest } = useEdits();
  const [errors, setErrors] = useState<SaveErrors>(NO_ERRORS);
  const [isSaving, setIsSaving] = useState(false);
  /** How the last save went, until the user closes the message or saves again. */
  const [outcome, setOutcome] = useState<'saved' | 'failed' | null>(null);
  const values = useMemo<Values>(
    () => ({ ...initial, ...edits.changes }),
    [initial, edits.changes],
  );

  const scope = useExpressionScope(values);
  const form = useMemo(() => applyRules(fullForm, scope), [fullForm, scope]);
  const { tabs, openTabs, findOpenTabs, isTabLocked, openTabsWithErrors } = useOpenTabs(
    form,
    isNew,
    isDraft,
  );

  const forgetError = ({ logicalName }: FieldModel) => {
    setErrors((old) => ({ ...old, fields: omit(old.fields, logicalName) }));
  };
  const check = (only?: TabModel[]): SaveErrors | null => {
    const newest = { ...initial, ...getNewest().changes };
    const newestForm = applyRules(fullForm, { ...scope, values: newest });
    const checkedTabs = only
      ? newestForm.tabs.filter((tab) => only.some(({ key }) => key === tab.key))
      : findOpenTabs(newestForm);
    const fields = checkFields(getFields(checkedTabs), newest, texts, model.locale);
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
        baseUrl,
        onRequestInit,
      });
      if (!result.ok) {
        setErrors(result.errors);
        setOutcome('failed');
        openTabsWithErrors(result.errors.fields);
        return result;
      }
      void showSaved(result.id, sentValues);
      if (!recordId) setCreatedId(result.id);
      change((now) => dropSaved(now, sent, initial));
      await reloadLists();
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
    reload,
    /** Several at once, by logical name, e.g. from a workflow. Other names are kept as they are. */
    setValues: (changes: Values) => {
      const names = Object.keys(changes);
      setErrors((old) => ({ ...old, fields: omit(old.fields, ...names) }));
      change((old) => editFields(old, initial, model, entity, changes));
    },
    /** What a new record would be saved with. */
    getNewRecord: () => ({ ...initial, ...getNewest().changes }),
    save,
    createdId,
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
