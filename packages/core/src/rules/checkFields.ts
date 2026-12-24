import { getLookupDraft } from '../data/formEdits';
import { isEmpty, isSameValue } from '../data/values';
import type { Values } from '../data/values';
import { readSchema } from '../fields/schemaField';
import { isId } from '../model/filterModel';
import { isSystemAttribute } from '../model/formModel';
import { parseNumber } from '../model/numberText';
import { readPolyLookup } from '../model/polyValues';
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

/** @param fields - Only those the user can reach; the server checks the rest. */
export function checkFields(
  fields: FieldModel[],
  formValues: FormValues,
  texts: Texts,
  locale: string,
): Record<string, string[]> {
  const found = fields
    .map((field) => readSchema(field)?.field ?? field)
    .filter((field) => !field.readOnly)
    .map((field) => [field.logicalName, checkField(field, formValues, texts, locale)] as const)
    .filter(([, errors]) => errors.length > 0);
  return Object.fromEntries(found);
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
