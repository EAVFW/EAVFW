import { ArrowDown, ArrowUp } from 'lucide-react';
import { isPlainClick } from '@eavfw/core/kit';
import type { TableProps } from '@eavfw/core/kit';

import { cn, focusRing } from './cn';

export function Table(props: TableProps) {
  const { columns, rows, sort, onSort, onOpen, isLoading, emptyText, label } = props;
  return (
    <div
      aria-busy={isLoading}
      className="overflow-x-auto rounded-lg border border-solid border-border"
    >
      <table aria-label={label} className="w-full text-sm">
        <thead className="bg-muted">
          <tr>
            {columns.map((column) => {
              const isSorted = sort?.key === column.key;
              const Arrow = sort?.descending ? ArrowDown : ArrowUp;
              return (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={isSorted ? (sort.descending ? 'descending' : 'ascending') : undefined}
                  className={cn('h-10 px-4 text-left', column.isNumeric && 'text-right')}
                >
                  <button
                    type="button"
                    onClick={() => onSort(column.key)}
                    className={cn(
                      'inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-sm font-medium text-muted-foreground hover:text-foreground',
                      isSorted && 'text-foreground',
                      focusRing,
                    )}
                  >
                    {column.label}
                    <Arrow aria-hidden className={cn('h-3.5 w-3.5', !isSorted && 'opacity-0')} />
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.id}
              onClick={() => onOpen(row.id)}
              className="cursor-pointer border-t border-solid border-border hover:bg-accent/60"
            >
              {row.cells.map((cell, index) => (
                <td
                  key={cell.key}
                  title={cell.content}
                  className={cn(
                    'max-w-72 truncate px-4 py-2.5',
                    columns[index].isNumeric && 'text-right tabular-nums',
                    !cell.isLink && 'text-muted-foreground',
                  )}
                >
                  {cell.isLink ? (
                    <a
                      href={row.href}
                      className={cn(
                        'rounded-sm font-medium text-foreground no-underline hover:underline',
                        focusRing,
                      )}
                      onClick={(event) => {
                        event.stopPropagation();
                        if (!isPlainClick(event)) return;
                        event.preventDefault();
                        onOpen(row.id);
                      }}
                    >
                      {cell.content}
                    </a>
                  ) : (
                    cell.content
                  )}
                </td>
              ))}
            </tr>
          ))}
          {isLoading &&
            rows.length === 0 &&
            [0, 1, 2].map((row) => (
              <tr key={row} className="border-t border-solid border-border">
                <td colSpan={columns.length} className="px-4 py-3">
                  <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
                </td>
              </tr>
            ))}
        </tbody>
      </table>
      {!isLoading && rows.length === 0 && (
        <p className="border-t border-solid border-border px-4 py-10 text-center text-sm text-muted-foreground">
          {emptyText}
        </p>
      )}
    </div>
  );
}
