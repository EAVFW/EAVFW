import type { EntityDefinition, IRecord } from '@eavfw/manifest';

import type { Texts } from '../texts';
import { getNavigationName } from '../model/EntityModel';
import type { EntityModel } from '../model/EntityModel';
import { isSystemAttribute } from '../model/formModel';
import { parseNumber } from '../model/numberText';
import type { FieldModel } from '../model/types';
import { omit } from './omit';
import { isEmpty, isSameValue } from './values';
import type { Values } from './values';

/** What the user has changed and not saved. */
export interface FormEdits {
  /**
   * By logical name. A record made from a lookup is kept under the lookup's navigation name. What
   * is `undefined` has been replaced by the other of the two, and is never sent.
   */
  changes: Values;
  /** Numbers as typed, so "1," is not rewritten while typing. */
  typed: Record<string, string>;
}

export const NO_EDITS: FormEdits = { changes: {}, typed: {} };

const isNumber = (field: FieldModel): boolean =>
  field.kind === 'integer' || field.kind === 'decimal';

/**
 * Text that is not a number stays as text, and `checkFields` finds it. In a lookup that started with
 * a new record every choice is a change.
 */
export function editField(
  edits: FormEdits,
  initial: Values,
  field: FieldModel,
  value: unknown,
  locale: string,
): FormEdits {
  const name = field.logicalName;
  const typed = omit(edits.typed, name);
  let next = value;
  if (isNumber(field) && typeof value === 'string') {
    const parsed = parseNumber(value, locale, field.kind === 'integer');
    typed[name] = value;
    if (parsed.ok) next = parsed.value;
  }
  const draftNames = field.kind === 'lookup' ? [getNavigationName(name)] : [];
  const changes = omit(edits.changes, name, ...draftNames);
  const replacesDraft = getLookupDraft(initial, field) !== null;
  if (replacesDraft || !isSameValue(next, initial[name])) changes[name] = next;
  if (replacesDraft) changes[getNavigationName(name)] = undefined;
  return { changes, typed };
}

/** Several at once, by logical name. A name the entity does not have is kept as it is. */
export const editFields = (
  edits: FormEdits,
  initial: Values,
  model: EntityModel,
  entity: EntityDefinition,
  changes: Values,
): FormEdits =>
  Object.entries(changes).reduce((edited, [name, value]) => {
    const field = model.findField(entity, name);
    if (field) return editField(edited, initial, field, value, model.locale);
    return { ...edited, changes: { ...edited.changes, [name]: value } };
  }, edits);

/** Point a lookup at a new record that is saved together with this one, instead of the chosen id. */
export function editLookupDraft(edits: FormEdits, field: FieldModel, draft: Values): FormEdits {
  const name = field.logicalName;
  const changes = { ...edits.changes, [name]: undefined, [getNavigationName(name)]: draft };
  return { ...edits, changes };
}

/** The new record a lookup points at, or null when it points at a saved one or at nothing. */
export function getLookupDraft(values: Values, field: FieldModel): Values | null {
  const record = values[getNavigationName(field.logicalName)] as IRecord | null | undefined;
  return field.kind === 'lookup' && record && !record.id ? record : null;
}

/** @param fields - Only those the user can reach; the server checks the rest. */
export function checkFields(
  fields: FieldModel[],
  values: Values,
  texts: Texts,
  locale: string,
): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  for (const field of fields) {
    const value = values[field.logicalName];
    if (field.readOnly) continue;
    if (isNumber(field) && typeof value === 'string') {
      const parsed = parseNumber(value, locale, field.kind === 'integer');
      if (!parsed.ok) errors[field.logicalName] = [texts[parsed.reason]];
    }
    const isMissing = isEmpty(value) && !getLookupDraft(values, field);
    const isAsked = field.required && field.kind !== 'boolean' && field.kind !== 'unsupported';
    if (isMissing && isAsked && !isSystemAttribute(field.logicalName)) {
      errors[field.logicalName] = [texts.required];
    }
  }
  return errors;
}

/**
 * After a save: keep what the user changed while it was running. What was changed back is a change
 * from what is saved now.
 *
 * @param before - The values the saved changes were made to.
 */
export function dropSaved(now: FormEdits, saved: FormEdits, before: Values): FormEdits {
  const changedBack = Object.keys(saved.changes)
    .filter((name) => !(name in now.changes))
    .map((name) => [name, isRecord(saved.changes[name]) ? undefined : (before[name] ?? null)]);
  const changedOn = Object.entries(now.changes).filter(
    ([name, value]) => value !== saved.changes[name],
  );
  const typed = Object.entries(now.typed).filter(([name, text]) => text !== saved.typed[name]);
  return {
    changes: Object.fromEntries([...changedBack, ...changedOn]),
    typed: Object.fromEntries(typed),
  };
}

const isRecord = (value: unknown): boolean => typeof value === 'object' && value !== null;
