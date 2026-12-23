import { columnMetrics } from './metrics';

const { min, max, padding } = columnMetrics;
const NARROWEST = min + padding;
const WIDEST = max + padding;

export interface ColumnWidth {
  key: string;
  width: number;
}

export const limitWidth = (width: number): number => Math.max(NARROWEST, width);

/**
 * Columns that have no room even when all are narrow are left out, from the end. The room that is
 * left goes to the first columns.
 *
 * @param available - Room for the columns in pixels; null when it is not known yet.
 * @param resized - Widths the user has chosen, by column.
 */
export function fitColumns(
  available: number | null,
  keys: string[],
  resized: Readonly<Record<string, number>>,
): ColumnWidth[] {
  if (available === null) return keys.map((key) => ({ key, width: resized[key] ?? WIDEST }));
  const shown = keys.slice(0, Math.max(1, Math.floor(available / NARROWEST)));
  const used = shown.reduce((sum, key) => sum + (resized[key] ?? NARROWEST), 0);
  const left = { room: Math.max(0, available - used) };
  return shown.map((key) => {
    if (resized[key] !== undefined) return { key, width: resized[key] };
    const extra = Math.min(left.room, WIDEST - NARROWEST);
    left.room -= extra;
    return { key, width: NARROWEST + extra };
  });
}
