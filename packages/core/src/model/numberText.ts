import { toCulture } from './formatValue';

export type ParsedNumber =
  | { ok: true; value: number | null }
  | { ok: false; reason: 'notANumber' | 'notAWholeNumber' };

const separators = (locale: string) =>
  toCulture(locale) === 'da-DK'
    ? { decimal: ',', groups: /^([+-]?\d{1,3})((?:\.\d{3})+)(?=,|$)/ }
    : { decimal: '.', groups: /^([+-]?\d{1,3})((?:,\d{3})+)(?=\.|$)/ };

/** Reads what was typed in a number field. Danish writes a comma before the decimals. */
export function parseNumber(text: string, locale: string, integer: boolean): ParsedNumber {
  const { decimal, groups } = separators(locale);
  const plain = text
    .replace(/\s/g, '')
    .replace(groups, (_, first: string, rest: string) => first + rest.replace(/\D/g, ''));
  if (plain === '') return { ok: true, value: null };

  const isNumber = decimal === ',' ? /^[+-]?(\d+,?\d*|,\d+)$/ : /^[+-]?(\d+\.?\d*|\.\d+)$/;
  const value = isNumber.test(plain) ? Number(plain.replace(',', '.')) : NaN;
  if (integer ? Number.isInteger(value) : !Number.isNaN(value)) return { ok: true, value };
  return { ok: false, reason: integer ? 'notAWholeNumber' : 'notANumber' };
}

/** The text a number field starts with. No thousands separators, so it is easy to edit. */
export const toNumberText = (value: number, locale: string): string =>
  String(value).replace('.', separators(locale).decimal);
