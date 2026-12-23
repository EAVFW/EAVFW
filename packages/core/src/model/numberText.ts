import { notBuilt } from '../notBuilt';

export type ParsedNumber =
  | { ok: true; value: number | null }
  | { ok: false; reason: 'notANumber' | 'notAWholeNumber' };

/** Reads what was typed in a number field. Danish writes a comma before the decimals. */
export type ParseNumber = (text: string, locale: string, integer: boolean) => ParsedNumber;

export const parseNumber: ParseNumber = notBuilt('parseNumber');
