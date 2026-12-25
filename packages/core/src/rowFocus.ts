/** The first cell of a table's header or body that Tab goes to. */
const tabStopIn = (part: Element | null | undefined): HTMLElement | null =>
  part?.querySelector<HTMLElement>('[tabindex="0"]') ?? null;

/** From a row to the header. */
export const focusHeader = (row: HTMLElement): void =>
  tabStopIn(row.closest('table')?.tHead)?.focus();

/** From the header to the row that is the tab stop. Gives its place, or -1 without rows. */
export function focusRows(header: HTMLElement): number {
  const row = tabStopIn(header.closest('table')?.tBodies[0]);
  row?.focus();
  return row ? [...(row.parentElement?.children ?? [])].indexOf(row) : -1;
}

/** @param row - Any row of the table. */
export function focusRow(row: HTMLElement, index: number): void {
  const sibling = row.parentElement?.children[index];
  if (sibling instanceof HTMLElement) sibling.focus();
}

/**
 * The link in a row that a key moves to. Right goes from the row to its first link; from there the
 * keys stay among the links. Null when the key does something else.
 */
export function linkAfterKey(row: HTMLElement, key: string): HTMLElement | null {
  const links = [...row.querySelectorAll('a')];
  const index = links.findIndex((link) => link === document.activeElement);
  if (index === -1) {
    return key === 'ArrowRight' && row === document.activeElement ? (links[0] ?? null) : null;
  }
  const last = links.length - 1;
  const target = {
    ArrowRight: Math.min(index + 1, last),
    ArrowLeft: Math.max(index - 1, 0),
    Home: 0,
    End: last,
    PageDown: index,
    PageUp: index,
  }[key];
  return target === undefined ? null : links[target];
}

/** How many rows PageDown moves: to the row that starts within a page below this one. */
export function rowsPerPage(row: HTMLElement): number {
  const { height } = row.getBoundingClientRect();
  return Math.floor(pageHeight(row) / height) + 1;
}

/** The height of what the rows scroll in. */
function pageHeight(row: HTMLElement): number {
  for (let box = row.parentElement; box; box = box.parentElement) {
    const canScroll = /auto|scroll/.test(getComputedStyle(box).overflowY);
    if (canScroll && box.scrollHeight > box.clientHeight) return box.clientHeight;
  }
  return window.innerHeight;
}
