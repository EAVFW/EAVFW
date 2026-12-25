import { columnMetrics } from './metrics';

const { min, max, padding } = columnMetrics;
const NARROWEST = min + padding;
const WIDEST = max + padding;
/** What a fitted column has beside its contents, as in `@eavfw/apps`. */
const ROOM_AROUND = 52;

export interface ColumnWidth {
  key: string;
  width: number;
}

export const limitWidth = (width: number): number => Math.max(NARROWEST, width);

/** The width that shows all of what is in the rows below a header. */
export function widthOfContents(header: HTMLTableCellElement): number {
  const rows = [...(header.closest('table')?.tBodies[0].rows ?? [])];
  const contents = document.createRange();
  const widths = rows.map((row) => {
    contents.selectNodeContents(row.cells[header.cellIndex]);
    return contents.getBoundingClientRect().width;
  });
  return limitWidth(Math.ceil(Math.max(0, ...widths)) + ROOM_AROUND);
}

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
