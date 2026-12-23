import type { KeyboardEvent, MouseEvent } from 'react';
import { clickGesture, keyGesture } from '@eavfw/core/kit';
import type { TableProps, TableRow } from '@eavfw/core/kit';

import { cn, focusRing } from './cn';
import { ColumnHeader } from './ColumnHeader';
import { Bone } from './feedback';
import { followLink } from './followLink';
import { Checkbox } from './ui/checkbox';

/** The first column stays when the table scrolls sideways, beside the checkboxes. */
const stickyColumn = (index: number, table: TableProps): string | false =>
  index === 0 && cn('sticky', table.selection ? 'left-12' : 'left-0');

export function Table(props: TableProps) {
  const { columns, rows, selection, isLoading, fillsHeight } = props;
  return (
    <div
      className={cn(
        'mx-[calc(var(--card-inset,0px)*-1)] mb-[calc(var(--card-inset,0px)*-1)] min-w-0 border-t border-border first:mt-[calc(var(--card-inset,0px)*-1)] first:border-t-0',
        fillsHeight && 'flex min-h-0 flex-1 flex-col',
      )}
    >
      <div
        className={cn(
          'relative [container-type:inline-size]',
          fillsHeight ? 'min-h-0 overflow-auto' : 'overflow-x-auto',
        )}
      >
        <table
          aria-label={props.label}
          aria-busy={isLoading}
          className="w-full border-separate border-spacing-0 text-sm"
        >
          <thead>
            <tr>
              {selection && (
                <th className="sticky left-0 top-0 z-20 w-12 border-b border-border bg-muted p-0">
                  <SelectAll rows={rows} selection={selection} />
                </th>
              )}
              {columns.map((column, index) => (
                <ColumnHeader
                  key={column.key}
                  column={column}
                  table={props}
                  className={cn(
                    'sticky top-0 z-10',
                    stickyColumn(index, props),
                    index === 0 && 'z-20',
                  )}
                />
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <Row key={row.id} row={row} table={props} />
            ))}
          </tbody>
        </table>
        {isLoading && (
          <p role="status" className="sr-only">
            {props.loadingLabel}
          </p>
        )}
        {isLoading && rows.length === 0 && (
          <div className="space-y-4 px-5 py-4">
            <Bone className="h-4 w-2/3" />
            <Bone className="h-4 w-1/2" />
            <Bone className="h-4 w-3/5" />
          </div>
        )}
        {!isLoading && rows.length === 0 && (
          <p className="sticky left-0 m-0 px-5 py-12 text-center text-muted-foreground">
            {props.emptyText}
          </p>
        )}
      </div>
      {props.pager}
    </div>
  );
}

interface SelectAllProps {
  rows: TableRow[];
  selection: NonNullable<TableProps['selection']>;
}

function SelectAll({ rows, selection }: SelectAllProps) {
  const chosen = rows.filter((row) => selection.selectedIds.includes(row.id)).length;
  const isAll = rows.length > 0 && chosen === rows.length;
  return (
    <Checkbox
      label={selection.texts.selectAll}
      checked={isAll || (chosen > 0 && 'indeterminate')}
      onChange={() => selection.onGesture({ kind: isAll ? 'clear' : 'all' })}
    />
  );
}

function Row({ row, table }: { row: TableRow; table: TableProps }) {
  const { columns, selection, openOn, onOpen, onNavigate } = table;
  const isSelected = selection?.selectedIds.includes(row.id) ?? false;
  const cellColor = isSelected ? 'bg-accent' : 'bg-card group-hover:bg-muted';

  const onClick = (event: MouseEvent<HTMLElement>) => {
    if (isOnControl(event)) return;
    const gesture = clickGesture(event, row.id);
    if (openOn === 'click' && gesture.kind === 'only') onOpen(row.id);
    else selection?.onGesture(gesture);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter') onOpen(row.id);
    const gesture = keyGesture(event, row.id);
    if (!gesture || !selection) return;
    event.preventDefault();
    selection.onGesture(gesture);
  };
  return (
    <tr
      tabIndex={0}
      aria-selected={selection ? isSelected : undefined}
      // Shift+click selects rows, not text.
      onMouseDown={(event) => event.shiftKey && event.preventDefault()}
      onClick={onClick}
      onDoubleClick={(event) => {
        if (openOn === 'doubleClick' && !isOnControl(event)) onOpen(row.id);
      }}
      onKeyDown={onKeyDown}
      className="group cursor-pointer outline-none"
    >
      {selection && (
        <td className={cn(CELL, 'sticky left-0 z-[1] w-12 p-0', cellColor)}>
          <Checkbox
            label={selection.texts.selectRow(row.label)}
            checked={isSelected}
            onChange={() => selection.onGesture({ kind: 'toggle', id: row.id })}
          />
        </td>
      )}
      {row.cells.map(({ key, content, href }, index) => (
        <td
          key={key}
          title={content}
          className={cn(
            CELL,
            'max-w-[min(20rem,45cqw)] truncate px-3 py-2.5',
            index === 0 && 'z-[1]',
            index === 0 && !selection && 'pl-5',
            stickyColumn(index, table),
            columns.find((column) => column.key === key)?.isNumeric && 'text-right tabular-nums',
            cellColor,
          )}
        >
          {href ? (
            <a
              href={href}
              onClick={followLink(() => (href === row.href ? onOpen(row.id) : onNavigate(href)))}
              className={cn(
                'rounded-sm text-primary no-underline hover:underline',
                index === 0 && 'font-medium',
                focusRing,
                'focus-visible:ring-offset-0',
              )}
            >
              {content}
            </a>
          ) : (
            content
          )}
        </td>
      ))}
    </tr>
  );
}

/** The focus mark of a row is drawn by its cells, as they cover the row itself. */
const CELL =
  'border-b border-border group-focus-visible:border-b-2 group-focus-visible:border-ring group-focus-visible:bg-accent';

const isOnControl = (event: MouseEvent): boolean =>
  event.target instanceof Element && event.target.closest('a, button, input') !== null;
