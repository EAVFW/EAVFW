import { parseNumber, toNumberText } from '../model/numberText';

/** Without the last digits that dividing by 100 adds. */
const tidy = (value: number): number => Number(value.toPrecision(12));

/** `0.25` is written `25`. */
export const toPercentText = (share: number, locale: string): string =>
  toNumberText(tidy(share * 100), locale);

/** What was typed as a share of 1, or the text itself when it is not a number. */
export function fromPercentText(text: string, locale: string): number | string | null {
  const parsed = parseNumber(text, locale, false);
  if (!parsed.ok) return text;
  return parsed.value === null ? null : tidy(parsed.value / 100);
}
