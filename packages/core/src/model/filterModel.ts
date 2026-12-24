import type { EntityModel } from './EntityModel';
import { getNavigationName, getTypeInfo } from './EntityModel';
import { quote } from './listModel';
import { parseNumber } from './numberText';
import type { FieldModel } from './types';

export type FilterOperator = 'contains' | 'equals' | 'onDay' | 'isEmpty' | 'isNotEmpty';

/** What the column panel has set for one column. */
export interface ColumnFilter {
  operator: FilterOperator;
  /** As the field reports it: text, a choice's number, yes/no or a date. Null when not filled in. */
  value: string | number | boolean | null;
}

const isId = ({ attribute }: FieldModel): boolean => getTypeInfo(attribute).name === 'guid';
const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/**
 * What makes sense for a kind of value. The first is what the panel starts with, so it is one that
 * needs a value. Empty when the column cannot be filtered.
 */
export function getOperators(field: FieldModel): FilterOperator[] {
  switch (field.kind) {
    case 'text':
    case 'multiline':
    case 'lookup':
      return ['contains', 'equals', 'isEmpty', 'isNotEmpty'];
    case 'integer':
    case 'decimal':
    case 'choice':
    case 'boolean':
      return ['equals', 'isEmpty', 'isNotEmpty'];
    case 'date':
    case 'datetime':
      return ['onDay', 'isEmpty', 'isNotEmpty'];
    case 'unsupported':
      return isId(field) ? ['equals', 'isEmpty', 'isNotEmpty'] : [];
  }
}

export const needsValue = (operator: FilterOperator): boolean =>
  operator !== 'isEmpty' && operator !== 'isNotEmpty';

export type BuiltFilter =
  | { ok: true; filter: string | null }
  | { ok: false; reason: 'notANumber' | 'notAWholeNumber' | 'notAnId' };

const accept = (filter: string | null): BuiltFilter => ({ ok: true, filter });

/** OData for one column. A filter without a value filters nothing. */
export function buildColumnFilter(
  model: EntityModel,
  field: FieldModel,
  { operator, value }: ColumnFilter,
): BuiltFilter {
  if (operator === 'isEmpty') return accept(`${field.logicalName} eq null`);
  if (operator === 'isNotEmpty') return accept(`${field.logicalName} ne null`);
  if (value === null || value === '') return accept(null);

  const name = getFilterName(model, field);
  const text = String(value);
  switch (field.kind) {
    case 'integer':
    case 'decimal': {
      const parsed = parseNumber(text, model.locale, field.kind === 'integer');
      return parsed.ok ? accept(`${name} eq ${parsed.value}`) : parsed;
    }
    case 'choice':
      return accept(`${name} eq ${Number(value)}`);
    case 'boolean':
      return accept(`${name} eq ${value === true}`);
    case 'date':
    case 'datetime':
      return accept(onDay(name, text, field.kind === 'datetime'));
    case 'unsupported': {
      const id = text.trim();
      if (id === '') return accept(null);
      return ID.test(id) ? accept(`${name} eq ${id}`) : { ok: false, reason: 'notAnId' };
    }
    default:
      return accept(
        operator === 'equals' ? `${name} eq ${quote(text)}` : `contains(${name},${quote(text)})`,
      );
  }
}

/** A lookup is filtered by the name of the record it points at. */
function getFilterName(model: EntityModel, field: FieldModel): string {
  if (!field.lookupEntity) return field.logicalName;
  const primary = model.primaryField(model.get(field.lookupEntity));
  return `${getNavigationName(field.logicalName)}/${primary}`;
}

/** A moment belongs to the user's day. A date has no time zone. */
function onDay(name: string, text: string, isMoment: boolean): string | null {
  const [year, month, day] = text.slice(0, 10).split('-').map(Number);
  const midnight = (offset: number) =>
    isMoment
      ? new Date(year, month - 1, day + offset)
      : new Date(Date.UTC(year, month - 1, day + offset));
  const [from, to] = [midnight(0), midnight(1)];
  if (Number.isNaN(from.getTime())) return null;
  return `${name} ge ${from.toISOString()} and ${name} lt ${to.toISOString()}`;
}
