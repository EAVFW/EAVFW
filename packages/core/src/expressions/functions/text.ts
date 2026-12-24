import type { ExpressionFunctions } from '../types';
import { formatNumber, toNumberFrom, toWholeNumber } from './numbers';

export const textFunctions: ExpressionFunctions = {
  concat: (args) => args.map(toText).join(''),
  toLower: ([text]) => toText(text).toLowerCase(),
  toUpper: ([text]) => toText(text).toUpperCase(),
  trim: ([text]) => toText(text).trim(),
  string: ([value]) => toText(value),
  startsWith: ([text, start]) => toLower(text).startsWith(toLower(start)),
  endsWith: ([text, end]) => toLower(text).endsWith(toLower(end)),
  indexOf: ([text, part]) => toLower(text).indexOf(toLower(part)),
  lastIndexOf: ([text, part]) => toLower(text).lastIndexOf(toLower(part)),
  replace: ([text, old, by]) => toText(text).replaceAll(toText(old), () => toText(by)),
  split: ([text, between]) => toText(text).split(toText(between)),
  substring: ([text, start, length]) => cut(toText(text), start, length),
  formatNumber: ([value, format, language]) =>
    formatNumber(toNumberFrom(value), toText(format), toText(language) || undefined),
  guid: () => crypto.randomUUID(),
};

/** Texts are searched without regard to capital letters. */
const toLower = (value: unknown): string => toText(value).toLowerCase();

function cut(text: string, start: unknown, length: unknown): string {
  const from = toWholeNumber(start);
  const to = length === undefined ? text.length : from + toWholeNumber(length);
  if (from < 0 || to < from || to > text.length) throw new Error('Outside the text');
  return text.slice(from, to);
}

/** Nothing is an empty text. */
export function toText(value: unknown): string {
  if (value === null || value === undefined) return '';
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}
