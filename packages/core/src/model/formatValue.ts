import type { IRecord } from '@eavfw/manifest';

import { EntityModel, getNavigationName } from './EntityModel';
import type { FieldModel } from './types';

const CULTURES: Record<string, string> = { '1030': 'da-DK', '1033': 'en-US' };

/** Manifest locales are Windows LCIDs; the browser wants BCP 47. */
export const toCulture = (locale: string): string => CULTURES[locale] ?? 'en-US';

/** Text for a value in a list. Empty values give an empty string. */
export function formatValue(
  model: EntityModel,
  field: FieldModel,
  record: IRecord,
  words: { yes: string; no: string },
): string {
  const value = record[field.logicalName];
  if (field.kind === 'lookup' && field.lookupEntity) {
    const related = record[getNavigationName(field.logicalName)] as IRecord | undefined | null;
    return String(related?.[model.primaryField(model.get(field.lookupEntity))] ?? '');
  }
  if (value === null || value === undefined || value === '') return '';
  const culture = toCulture(model.locale);
  switch (field.kind) {
    case 'boolean':
      return value ? words.yes : words.no;
    case 'choice':
      return field.options.find((o) => o.value === Number(value))?.label ?? String(value);
    case 'date':
      return new Date(String(value)).toLocaleDateString(culture);
    case 'datetime':
      return new Date(String(value)).toLocaleString(culture, {
        dateStyle: 'medium',
        timeStyle: 'short',
      });
    case 'integer':
    case 'decimal':
      return Number(value).toLocaleString(culture);
    default:
      return String(value);
  }
}
