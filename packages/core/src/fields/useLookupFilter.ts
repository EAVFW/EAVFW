import type { Values } from '../data/values';
import { useExpressionScope } from '../hooks/useExpressionScope';
import type { FieldModel } from '../model/types';
import { getLookupFilter } from './lookupFilter';

/**
 * The `filter` the manifest has on a lookup, with the values of the form filled in. For `useLookup`.
 *
 * @param values - Of the form. The filter follows them.
 * @returns Undefined when the lookup offers everything.
 * @example
 * ```ts
 * const filter = useLookupFilter(field, form.values);
 * const lookup = useLookup({ entityName: field.lookupEntity ?? '', selectedId, filter });
 * ```
 */
export const useLookupFilter = (field: FieldModel, values: Values): string | undefined =>
  getLookupFilter(field, useExpressionScope(values));
