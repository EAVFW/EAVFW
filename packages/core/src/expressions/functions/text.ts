import type { ExpressionFunctions } from '../types';

export const textFunctions: ExpressionFunctions = {
  concat: (args) => args.map(toText).join(''),
  toLower: ([text]) => toText(text).toLowerCase(),
  toUpper: ([text]) => toText(text).toUpperCase(),
  trim: ([text]) => toText(text).trim(),
  string: ([value]) => toText(value),
  int: ([value]) => toWholeNumber(value),
};

/** Nothing is an empty text. */
export function toText(value: unknown): string {
  if (value === null || value === undefined) return '';
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}

function toWholeNumber(value: unknown): number {
  const isText = typeof value === 'string' && value.trim() !== '';
  const number = isText || typeof value === 'number' || typeof value === 'boolean';
  const result = number ? Math.round(Number(value)) : NaN;
  if (Number.isNaN(result)) throw new Error('Not a number');
  return result;
}
