/** Reads a number, or a text with one. */
export function toNumberFrom(value: unknown): number {
  const isText = typeof value === 'string' && value.trim() !== '';
  const number = isText || typeof value === 'number' || typeof value === 'boolean';
  const result = number ? Number(value) : NaN;
  if (Number.isNaN(result)) throw new Error('Not a number');
  return result;
}

export const toWholeNumber = (value: unknown): number => Math.round(toNumberFrom(value));

const STANDARD_FORMAT = /^([NFPD])(\d{0,2})$/i;
/** Zeros and hashes, with a comma when thousands are kept apart. */
const OWN_FORMAT = /^([#0,]*)(?:\.(0*)(#*))?$/;

/**
 * A number as a text.
 *
 * @param format - `N2`, `F1`, `P0`, `D4`, or a pattern such as `#,##0.00`.
 * @param language - `en-US` when left out.
 */
export function formatNumber(value: number, format: string, language = 'en-US'): string {
  const write = (options: Intl.NumberFormatOptions) =>
    new Intl.NumberFormat(language, options).format(value);
  const standard = STANDARD_FORMAT.exec(format);
  if (standard) {
    const [, letter, digits] = standard;
    const kind = letter.toUpperCase();
    if (kind === 'D')
      return write({ minimumIntegerDigits: Number(digits) || 1, useGrouping: false });
    const count = digits === '' ? 2 : Number(digits);
    return write({
      style: kind === 'P' ? 'percent' : 'decimal',
      useGrouping: kind !== 'F',
      minimumFractionDigits: count,
      maximumFractionDigits: count,
    });
  }
  const own = OWN_FORMAT.exec(format);
  if (!own || format === '') throw new Error(`"${format}" is not a format for numbers`);
  const [, whole, zeros = '', hashes = ''] = own;
  return write({
    useGrouping: whole.includes(','),
    minimumIntegerDigits: Math.max(1, whole.replace(/[^0]/g, '').length),
    minimumFractionDigits: zeros.length,
    maximumFractionDigits: zeros.length + hashes.length,
  });
}
