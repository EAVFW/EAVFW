import type { IRecord } from '@eavfw/manifest';

import type { Preset } from '../preset';
import { EntityModel, getNavigationName } from './EntityModel';
import type { FieldModel } from './types';

const CULTURES: Record<string, string> = { '1030': 'da-DK', '1033': 'en-US' };

/** Manifest locales are Windows LCIDs; the browser wants BCP 47. */
export const toCulture = (locale: string): string => CULTURES[locale] ?? 'en-US';

const pad = (value: number): string => String(value).padStart(2, '0');

/** `DD-MM-YYYY HH:MM:SS` in the user's time zone. */
function toFixedDateTime(text: string): string {
  const date = new Date(text);
  if (Number.isNaN(date.getTime())) return text;
  const day = [pad(date.getDate()), pad(date.getMonth() + 1), date.getFullYear()].join('-');
  return `${day} ${[date.getHours(), date.getMinutes(), date.getSeconds()].map(pad).join(':')}`;
}

/** A date is the same day everywhere, so the user's time zone must not move it. */
function toLocalDate(text: string, culture: string): string {
  const date = new Date(text.slice(0, 10));
  return Number.isNaN(date.getTime())
    ? text
    : date.toLocaleDateString(culture, { timeZone: 'UTC' });
}

function toLocalDateTime(text: string, culture: string): string {
  const date = new Date(text);
  return Number.isNaN(date.getTime())
    ? text
    : date.toLocaleString(culture, { dateStyle: 'medium', timeStyle: 'short' });
}

/** Text for a value in a list. Empty values give an empty string. */
export function formatValue(
  model: EntityModel,
  field: FieldModel,
  record: IRecord,
  words: { yes: string; no: string },
  format: Preset['cellFormat'] = 'local',
): string {
  const value = record[field.logicalName];
  if (field.kind === 'lookup' && field.lookupEntity) {
    const related = record[getNavigationName(field.logicalName)] as IRecord | undefined | null;
    return String(related?.[model.primaryField(model.get(field.lookupEntity))] ?? '');
  }
  if (value === null || value === undefined || value === '') return '';
  if (field.kind === 'choice') {
    return field.options.find((o) => o.value === Number(value))?.label ?? String(value);
  }
  if (format === 'fixed') {
    return field.kind === 'datetime' ? toFixedDateTime(String(value)) : String(value);
  }
  const culture = toCulture(model.locale);
  switch (field.kind) {
    case 'boolean':
      return value ? words.yes : words.no;
    case 'date':
      return toLocalDate(String(value), culture);
    case 'datetime':
      return toLocalDateTime(String(value), culture);
    case 'integer':
    case 'decimal':
      return Number(value).toLocaleString(culture);
    default:
      return String(value);
  }
}
