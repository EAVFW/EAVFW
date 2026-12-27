import type { Values } from '../data/values';
import type { ExpressionScope } from '../expressions';
import { readTextParts } from '../expressions/evaluate';
import type { TextPart } from '../expressions/evaluate';
import type { FieldModel } from '../model/types';
import { getTypeInfo } from '../model/EntityModel';
import { escapeQuotes, quote } from '../model/listModel';

/** Splits a text into what is written, and between that the names of the values to put in. */
const PLACEHOLDER = /\{\{\s*record\/([^}\s]+)\s*\}\}/;
const PLAIN = /^[\w.:+-]+$/;

/** What stands between quotes stays there, whatever the value has in it. */
function toLiteral(value: unknown, isQuoted: boolean): string {
  const text = String(value ?? '');
  if (isQuoted) return escapeQuotes(text);
  if (text === '') return 'null';
  return PLAIN.test(text) ? text : quote(text);
}

/** In one pass: what has been put in is not read again. */
function fillParts(parts: TextPart[], values: Values): string {
  let filled = '';
  let isQuoted = false;
  const write = (written: string) => {
    filled += written;
    if (written.split("'").length % 2 === 0) isQuoted = !isQuoted;
  };
  for (const { text, isResult } of parts) {
    if (isResult) filled += isQuoted ? escapeQuotes(text) : text;
    else {
      text.split(PLACEHOLDER).forEach((piece, index) => {
        if (index % 2 === 0) write(piece);
        else filled += toLiteral(values[piece], isQuoted);
      });
    }
  }
  return filled;
}

/**
 * Puts values of the form in a filter. Quotes are for what is a text: the server refuses an id or a
 * number between them.
 *
 * @example
 * fillFilter("customerid eq {{record/customerid}} and city eq '{{record/city}}'", {
 *   customerid: '0f8fad5b-d9cb-469f-a165-70867728950e',
 *   city: 'Ribe',
 * });
 * // "customerid eq 0f8fad5b-d9cb-469f-a165-70867728950e and city eq 'Ribe'"
 */
export const fillFilter = (filter: string, values: Values): string =>
  fillParts([{ text: filter, isResult: false }], values);

/** What a lookup offers. The form's filter wins over the attribute's. */
export function getLookupFilter(field: FieldModel, scope: ExpressionScope): string | undefined {
  const filter = field.settings.filter ?? getTypeInfo(field.attribute).props.filter;
  if (!filter) return undefined;
  const { values } = scope;
  const parts = readTextParts(String(filter), scope, (written) => fillFilter(written, values));
  return fillParts(parts, values) || undefined;
}
