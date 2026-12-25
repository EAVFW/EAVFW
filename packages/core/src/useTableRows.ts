import { useState } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';

import type { TableProps, TableRow } from './kit';
import { followLink } from './links';
import { focusHeader, focusRow, linkAfterKey, rowsPerPage } from './rowFocus';
import {
  checkGesture,
  clickGesture,
  listGesture,
  moveGesture,
  rowAfterKey,
  spaceGesture,
} from './rowGestures';
import type { RowKeyboard } from './rowGestures';

/** Whether an event belongs to a control inside the row and not to the row. */
const isOnControl = (event: MouseEvent): boolean =>
  event.target instanceof Element && event.target.closest('a, button, input, label') !== null;

/**
 * How the rows of a table behave: one of them is the tab stop, keys move between them, and clicks
 * and keys select and open.
 */
export function useTableRows(table: TableProps, keyboard: RowKeyboard) {
  const { rows, selection, openOn, onOpen, onNavigate } = table;
  const [activeId, setActiveId] = useState<string | null>(null);
  const rowIds = rows.map((row) => row.id);
  const tabStop = activeId !== null && rowIds.includes(activeId) ? activeId : rowIds[0];

  const isLikeApps = keyboard === 'select';

  const tabIndexOf = (row: TableRow) => (row.id === tabStop ? 0 : -1);
  const tabIndexInside = (row: TableRow) => (isLikeApps ? -1 : tabIndexOf(row));

  const onMouseDown = (event: MouseEvent, row: TableRow) => {
    // Shift would mark the text between two clicks.
    if (event.shiftKey) event.preventDefault();
    if (!isLikeApps || openOn === 'click' || isOnControl(event)) return;
    const gesture = clickGesture(event, row.id);
    if (gesture.kind !== 'only' || selection?.selectedIds.includes(row.id)) return;
    selection?.onGesture(gesture);
  };

  const onClick = (event: MouseEvent<HTMLElement>, row: TableRow) => {
    if (isOnControl(event)) return;
    event.currentTarget.focus({ preventScroll: true });
    const gesture = clickGesture(event, row.id);
    if (openOn === 'click' && gesture.kind === 'only') onOpen(row.id);
    else selection?.onGesture(gesture);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>, row: TableRow) => {
    const element = event.currentTarget;
    const link = isLikeApps ? linkAfterKey(element, event.key) : null;
    if (link) {
      event.preventDefault();
      if (link === document.activeElement) return;
      link.focus();
      selection?.onGesture(moveGesture(event, row.id, keyboard));
      return;
    }
    const next = rowAfterKey(event.key, row.id, rowIds, isLikeApps ? rowsPerPage(element) : null);
    if (next !== null) {
      event.preventDefault();
      if (next !== row.id) {
        focusRow(element, rowIds.indexOf(next));
        selection?.onGesture(moveGesture(event, next, keyboard));
      } else if (isLikeApps && event.key === 'ArrowUp') focusHeader(element);
      return;
    }
    const isOnRow = event.target === element;
    if (isOnRow && event.key === 'Enter') onOpen(row.id);
    if (!selection) return;
    const gesture =
      isOnRow && event.key === ' '
        ? spaceGesture(event, row.id, keyboard)
        : listGesture(event, selection.selectedIds.length > 0);
    if (!gesture) return;
    event.preventDefault();
    // Escape must not also close a dialog around the table.
    event.stopPropagation();
    selection.onGesture(gesture);
  };

  return {
    /** For the element of a row. The elements of the rows are the only children of their parent. */
    rowProps: (row: TableRow) => ({
      tabIndex: tabIndexOf(row),
      'aria-selected': selection?.selectedIds.includes(row.id),
      onFocus: () => setActiveId(row.id),
      onMouseDown: (event: MouseEvent) => onMouseDown(event, row),
      onClick: (event: MouseEvent<HTMLElement>) => onClick(event, row),
      onDoubleClick: (event: MouseEvent) => {
        if (openOn === 'doubleClick' && !isOnControl(event)) onOpen(row.id);
      },
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => onKeyDown(event, row),
    }),
    /** For the checkbox of a row. */
    checkProps: (row: TableRow) => ({
      tabIndex: tabIndexInside(row),
      onClick: (event: MouseEvent<HTMLElement>) => {
        // A click with Shift does not move the focus by itself, see `onMouseDown`.
        event.currentTarget.focus({ preventScroll: true });
        selection?.onGesture(checkGesture(event, row.id));
      },
    }),
    /** For a link in a cell: to the row's own record or to another. */
    linkProps: (row: TableRow, href: string) => ({
      href,
      tabIndex: tabIndexInside(row),
      onClick: followLink(() => (href === row.href ? onOpen(row.id) : onNavigate(href))),
    }),
  };
}

export type TableRows = ReturnType<typeof useTableRows>;
