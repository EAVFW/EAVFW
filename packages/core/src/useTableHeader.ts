import type { KeyboardEvent } from 'react';

import type { TableProps } from './kit';
import { focusRows } from './rowFocus';
import { moveGesture } from './rowGestures';
import { stepFocus, useTabStop } from './tabStop';

/**
 * A table header with one tab stop, for a kit whose rows follow the rule `select`: Left, Right,
 * Home and End move between its controls, and ArrowDown goes to the rows.
 *
 * @param keys - The controls in the header, in order.
 */
export function useTableHeader({ rows, selection }: TableProps, keys: string[]) {
  const stop = useTabStop(keys);
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const header = event.currentTarget;
    // Keys pressed in an open panel arrive here too, through React.
    if (!header.contains(event.target as Node)) return;
    const step = { ArrowRight: 1, ArrowLeft: -1, Home: -keys.length, End: keys.length }[event.key];
    if (step) stepFocus([...header.querySelectorAll<HTMLElement>('button, input')], step);
    else if (event.key === 'ArrowDown') {
      const row = rows[focusRows(header)];
      if (row && selection?.selectedIds.length === 0) {
        selection.onGesture(moveGesture(event, row.id, 'select'));
      }
    } else return;
    event.preventDefault();
  };
  return { headerProps: { onKeyDown }, stop };
}
