import { getLookupDraft } from '../data/formEdits';
import { isObject, NO_VALUES } from '../data/objects';
import { isEmpty, isSameValue } from '../data/values';
import type { Values } from '../data/values';
import { readSchema } from '../fields/schemaField';
import { isId } from '../model/filterModel';
import { isSystemAttribute } from '../model/formModel';
import { parseNumber } from '../model/numberText';
import { readPolyLookup } from '../model/polyValues';
import { isBlank } from '../model/schemaValues';
import type { FieldKind, FieldModel } from '../model/types';
import type { Texts } from '../texts';
import { findBrokenLimits, isNumber } from './limits';

/** An empty one of these is an answer, or its value is not on the record. */
const NEVER_ASKED: FieldKind[] = ['boolean', 'choices', 'unsupported'];

export interface FormValues {
  values: Values;
  /** As they are on the server. Empty for a new record. */
  stored: Values;
}

/**
 * @param fields - Only those the user can reach; the server checks the rest.
 * @returns What is wrong, by the names of the fields.
 */
export function checkFields(
  fields: FieldModel[],
  formValues: FormValues,
  texts: Texts,
  locale: string,
): Record<string, string[]> {
  return Object.fromEntries(
    fields.flatMap((given): Found => {
      const field = readSchema(given)?.field ?? given;
      if (field.readOnly) return [];
      if (field.parts) return checkParts(field, formValues.values, texts, locale);
      const errors = checkField(field, formValues, texts, locale);
      return errors.length > 0 ? [[field.logicalName, errors]] : [];
    }),
  );
}

type Found = Array<[string, string[]]>;

/** What is inside a field is named after it: `place/city`, and `guests/0/name` in a list. */
function checkParts(field: FieldModel, values: Values, texts: Texts, locale: string): Found {
  const { logicalName: name, parts = [], kind, required } = field;
  const value = values[name];
  const check = (path: string, inner: unknown): Found => {
    const own = { values: isObject(inner) ? inner : NO_VALUES, stored: NO_VALUES };
    const found = Object.entries(checkFields(parts, own, texts, locale));
    return found.map(([part, errors]) => [`${path}/${part}`, errors]);
  };
  if (kind === 'list') {
    return (Array.isArray(value) ? value : []).flatMap((item, at) => check(`${name}/${at}`, item));
  }
  return required || !isBlank(value) ? check(name, value) : [];
}

function checkField(
  field: FieldModel,
  { values, stored }: FormValues,
  texts: Texts,
  locale: string,
): string[] {
  const { logicalName: name, kind } = field;
  const value = values[name];
  if (isEmpty(value)) {
    const isAsked = field.required && !NEVER_ASKED.includes(kind);
    const isMissing = isAsked && !isSystemAttribute(name) && !pointsAtRecord(field, values);
    return isMissing ? [texts.required] : [];
  }
  if (isNumber(field) && typeof value === 'string') {
    const parsed = parseNumber(value, locale, kind === 'integer');
    return parsed.ok ? [] : [texts[parsed.reason]];
  }
  // What was saved before the limit was set must not stop a change of something else.
  if (isSameValue(value, stored[name])) return [];
  if (field.format === 'id' && !isId(String(value))) return [texts.notAnId];
  return findBrokenLimits(field, value, texts.rules, locale);
}

/** What a lookup points at can be kept elsewhere on the record than under its own name. */
function pointsAtRecord(field: FieldModel, values: Values): boolean {
  if (field.kind !== 'polylookup') return getLookupDraft(values, field) !== null;
  const { id, draft } = readPolyLookup(field, values);
  return id !== null || draft !== null;
}
