import type { Values } from '../data/values';
import { resolveText } from '../expressions';
import type { ExpressionScope } from '../expressions';
import type { FieldModel } from '../model/types';
import { getTypeInfo } from '../model/EntityModel';
import { escapeQuotes, quote } from '../model/listModel';

const PLACEHOLDER = /('?)\{\{\s*record\/([^}\s]+)\s*\}\}/g;
const PLAIN = /^[\w.:+-]+$/;

/** What stands between quotes stays there, whatever the value has in it. */
function toLiteral(value: unknown, opening: string): string {
  const text = String(value ?? '');
  if (opening) return opening + escapeQuotes(text);
  if (text === '') return 'null';
  return PLAIN.test(text) ? text : quote(text);
}

/**
 * Puts values of the form in a filter.
 *
 * @example
 * fillFilter("customerid eq '{{record/customerid}}'", { customerid: 'c1' });
 * // "customerid eq 'c1'"
 */
export const fillFilter = (filter: string, values: Values): string =>
  filter.replace(PLACEHOLDER, (_, opening: string, name: string) =>
    toLiteral(values[name], opening),
  );

/** What a lookup offers. The form's filter wins over the attribute's. */
export function getLookupFilter(field: FieldModel, scope: ExpressionScope): string | undefined {
  const filter = field.settings.filter ?? getTypeInfo(field.attribute).props.filter;
  if (!filter) return undefined;
  return fillFilter(resolveText(String(filter), scope) ?? '', scope.values) || undefined;
}
