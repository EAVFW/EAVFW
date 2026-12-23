import type { IRecord } from '@eavfw/manifest';

import type { Texts } from '../texts';
import { getNavigationName } from '../model/EntityModel';
import { isSystemAttribute } from '../model/formModel';
import { parseNumber } from '../model/numberText';
import type { FieldModel } from '../model/types';
import { omit } from './omit';
import { isEmpty, isSameValue } from './saveRecord';
import type { Values } from './saveRecord';

/** What the user has changed and not saved. */
export interface FormEdits {
  /** By logical name. A record made from a lookup is kept under the lookup's navigation name. */
  changes: Values;
  /** Numbers as typed, so "1," is not rewritten while typing. */
  typed: Record<string, string>;
}

export const NO_EDITS: FormEdits = { changes: {}, typed: {} };

const isNumber = (field: FieldModel): boolean =>
  field.kind === 'integer' || field.kind === 'decimal';

/** Text that is not a number stays as text, and `checkFields` finds it. */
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
  const changes = omit(edits.changes, name, ...draftNames(field));
  if (!isSameValue(next, initial[name])) changes[name] = next;
  return { changes, typed };
}

const draftNames = (field: FieldModel): string[] =>
  field.kind === 'lookup' ? [getNavigationName(field.logicalName)] : [];

/** Point a lookup at a new record that is saved together with this one. */
export function editLookupDraft(edits: FormEdits, field: FieldModel, draft: Values): FormEdits {
  const changes = omit(edits.changes, field.logicalName);
  return { ...edits, changes: { ...changes, [getNavigationName(field.logicalName)]: draft } };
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

/** Everything a new record is created with. A new record in a lookup replaces the chosen id. */
export function toNewRecord(fields: FieldModel[], values: Values): Values {
  const replaced = fields.filter((field) => getLookupDraft(values, field));
  return omit(values, ...replaced.map((field) => field.logicalName));
}

/** After a save: keep what the user changed while it was running. */
export function dropSaved(now: FormEdits, saved: FormEdits): FormEdits {
  const changes = Object.fromEntries(
    Object.entries(now.changes).filter(([name, value]) => value !== saved.changes[name]),
  );
  const typed = Object.fromEntries(Object.entries(now.typed).filter(([name]) => name in changes));
  return { changes, typed };
}
