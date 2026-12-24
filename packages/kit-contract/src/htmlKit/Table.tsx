import { useEffect, useRef } from 'react';
import { useTableRows } from '@eavfw/core/kit';
import type { ColumnPanel, TableColumn, TableProps, TableRow, TableRows } from '@eavfw/core/kit';

import { Icon } from './shared';

export function Table(props: TableProps) {
  const { columns, rows, selection, columnPanel, isLoading, fillsHeight } = props;
  const behaviour = useTableRows(props, 'focus');
  return (
    <div
      aria-busy={isLoading}
      style={fillsHeight ? { flex: 1, minHeight: 0, overflow: 'auto' } : { overflowX: 'auto' }}
    >
      <table aria-label={props.label}>
        <thead style={{ position: 'sticky', top: 0, background: 'Canvas' }}>
          <tr>
            {selection && (
              <th>
                <SelectAll rows={rows} selection={selection} />
              </th>
            )}
            {columns.map((column) => (
              <HeaderCell key={column.key} column={column} table={props} />
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <Row key={row.id} row={row} table={props} behaviour={behaviour} />
          ))}
        </tbody>
      </table>
      {columnPanel?.openKey && <Panel panel={columnPanel} />}
      {isLoading && <p role="status">{props.loadingLabel}</p>}
      {!isLoading && rows.length === 0 && <p>{props.emptyText}</p>}
      {props.pager}
    </div>
  );
}

function SelectAll({
  rows,
  selection,
}: Pick<TableProps, 'rows'> & Required<{ selection: NonNullable<TableProps['selection']> }>) {
  const isAll = rows.length > 0 && rows.every((row) => selection.selectedIds.includes(row.id));
  return (
    <input
      type="checkbox"
      aria-label={selection.texts.selectAll}
      checked={isAll}
      onChange={() => selection.onGesture({ kind: isAll ? 'clear' : 'all' })}
    />
  );
}

function HeaderCell({ column, table }: { column: TableColumn; table: TableProps }) {
  const { onSort, columnPanel } = table;
  const openPanel = columnPanel && (() => columnPanel.onOpenChange(column.key));
  const onClick = onSort ? () => onSort(column.key) : openPanel;
  const isPanelOpen = columnPanel?.openKey === column.key;
  const content = (
    <>
      <Icon name={column.icon} />
      {column.label}
    </>
  );
  return (
    <th scope="col" aria-sort={column.sort ?? undefined} title={column.label}>
      {onClick ? (
        <button type="button" aria-expanded={onSort ? undefined : isPanelOpen} onClick={onClick}>
          {content}
        </button>
      ) : (
        content
      )}
      {column.filterHint && <span role="img" aria-label={column.filterHint} />}
      {onSort && columnPanel && openPanel && (
        <button
          type="button"
          aria-label={columnPanel.buttonLabel(column.label)}
          aria-haspopup="dialog"
          aria-expanded={isPanelOpen}
          onClick={openPanel}
        />
      )}
    </th>
  );
}

/** Gives focus back to the button that opened it. */
function Panel({ panel }: { panel: ColumnPanel }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement;
    box.current?.querySelector('button')?.focus();
    return () => {
      if (opener instanceof HTMLElement) opener.focus();
    };
  }, []);
  const close = () => panel.onOpenChange(null);
  return (
    <div
      ref={box}
      role="dialog"
      aria-label={panel.title}
      onKeyDown={(event) => event.key === 'Escape' && close()}
    >
      <h2>{panel.title}</h2>
      <button type="button" onClick={close}>
        {panel.closeLabel}
      </button>
      {panel.content}
    </div>
  );
}

interface RowProps {
  row: TableRow;
  table: TableProps;
  behaviour: TableRows;
}

function Row({ row, table, behaviour }: RowProps) {
  const { columns, selection } = table;
  return (
    <tr {...behaviour.rowProps(row)}>
      {selection && (
        <td>
          <input
            type="checkbox"
            aria-label={selection.texts.selectRow(row.label)}
            checked={selection.selectedIds.includes(row.id)}
            tabIndex={behaviour.tabIndexOf(row)}
            onChange={() => selection.onGesture({ kind: 'toggle', id: row.id })}
          />
        </td>
      )}
      {row.cells.map(({ key, content, href }) => {
        const isNumeric = columns.find((column) => column.key === key)?.isNumeric;
        return (
          <td key={key} title={content} style={isNumeric ? { textAlign: 'right' } : undefined}>
            {href ? <a {...behaviour.linkProps(row, href)}>{content}</a> : content}
          </td>
        );
      })}
    </tr>
  );
}
