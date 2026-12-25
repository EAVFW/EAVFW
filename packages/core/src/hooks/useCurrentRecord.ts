import { createContext, useContext } from 'react';
import type { EntityDefinition, IRecord } from '@eavfw/manifest';

import type { SaveResult } from '../data/saveRecord';
import type { RecordFormState } from '../data/useRecordForm';
import type { Values } from '../data/values';
import type { EntityModel } from '../model/EntityModel';

/** The record of the form around a component. */
export interface CurrentRecord {
  entityName: string;
  /** Null until it is saved the first time. */
  recordId: string | null;
  /** As the server sent it. Null until it is saved the first time. */
  record: IRecord | null;
  /** With what the user has changed. By logical name. As drawn: `setValue` shows here afterwards. */
  values: Values;
  /** `values` as they are now, for code that has waited for something since the page was drawn. */
  getValues: () => Values;
  isDirty: boolean;
  /** From the moment a save begins until the server has answered. */
  isSaving: boolean;
  /** Like typing in the field. The name is a logical name; the attribute need not be on the form. */
  setValue: (name: string, value: unknown) => void;
  /** Several at once. A name that is no attribute is kept as it is, and `undefined` drops it. */
  setValues: (changes: Values) => void;
  /** Checks first, and sends what was set just before. The fields and the page show what is wrong. */
  save: () => Promise<SaveResult>;
  /** Fetches the record again. What the user has changed stays. */
  reload: () => Promise<void>;
}

export const CurrentRecordContext = createContext<CurrentRecord | null>(null);

/**
 * The record of the form this component is in. Null outside a form, e.g. in a list.
 *
 * @example
 * ```tsx
 * const record = useCurrentRecord();
 * const close = async () => {
 *   record?.setValue('status', 1);
 *   await record?.save();
 * };
 * ```
 */
export const useCurrentRecord = (): CurrentRecord | null => useContext(CurrentRecordContext);

/** @throws When the entity has no attribute with this logical name. */
export function getAttribute(model: EntityModel, entity: EntityDefinition, name: string) {
  const field = model.findField(entity, name);
  if (!field) throw new Error(`"${entity.logicalName}" has no attribute named "${name}"`);
  return field;
}

/** For a page of your own: `<CurrentRecordContext.Provider value={toCurrentRecord(model, form)}>`. */
export function toCurrentRecord(model: EntityModel, form: RecordFormState): CurrentRecord {
  const { entity, record, values, isDirty, isSaving, save, reload } = form;
  return {
    entityName: entity.logicalName,
    recordId: form.recordId,
    record: record ?? null,
    values,
    getValues: form.getNewRecord,
    isDirty,
    isSaving,
    setValue: (name, value) => form.setValue(getAttribute(model, entity, name), value),
    setValues: form.setValues,
    save,
    reload,
  };
}
