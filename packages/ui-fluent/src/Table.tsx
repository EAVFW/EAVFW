import { useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent, RefObject } from 'react';
import { Checkbox, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { clickGesture, keyGesture } from '@eavfw/core/kit';
import type { TableColumn, TableProps, TableRow, TableSelection } from '@eavfw/core/kit';

import { ColumnHeader } from './ColumnHeader';
import { fitColumns } from './columnWidths';
import type { ColumnWidth } from './columnWidths';
import { Loading } from './feedback';
import { columnMetrics, metrics } from './metrics';
import { followLink, useSharedStyles } from './shared';

const CHECK = 'eavfw-row-check';

const useStyles = makeStyles({
  room: { position: 'relative', overflowX: 'auto' },
  fills: { flex: '1 1 0', minHeight: 0, overflowY: 'auto' },
  table: {
    tableLayout: 'fixed',
    borderCollapse: 'separate',
    borderSpacing: 0,
    minWidth: '100%',
    width: 'min-content',
  },
  head: {
    position: 'sticky',
    top: 0,
    zIndex: 1,
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow: `inset 0 -1px ${tokens.colorNeutralBackground5}`,
    [`& .${CHECK}`]: { opacity: 0 },
    [`&:hover .${CHECK}, & .${CHECK}:focus-within`]: { opacity: 1 },
  },
  row: {
    color: tokens.colorNeutralForeground2,
    boxShadow: `inset 0 -1px ${tokens.colorNeutralBackground1Hover}`,
    ':nth-child(odd)': { backgroundColor: tokens.colorNeutralBackground2 },
    ':hover': {
      backgroundColor: tokens.colorNeutralBackground1Hover,
      color: tokens.colorNeutralForeground2Hover,
    },
    ':focus-visible': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '-2px',
    },
    [`& .${CHECK}`]: { opacity: 0, '@media (hover: none)': { opacity: 1 } },
    [`&:hover .${CHECK}, & .${CHECK}:focus-within`]: { opacity: 1 },
  },
  selectedRow: {
    color: tokens.colorNeutralForeground2Selected,
    backgroundColor: tokens.colorNeutralBackground1Selected,
    ':nth-child(odd)': { backgroundColor: tokens.colorNeutralBackground1Selected },
    ':hover': { backgroundColor: tokens.colorNeutralBackground1Pressed },
    [`& .${CHECK}`]: { opacity: 1 },
  },
  canOpen: { cursor: 'pointer' },
  cell: {
    height: metrics.rowHeight,
    padding: '0 8px 1px 12px',
    fontSize: tokens.fontSizeBase200,
  },
  numeric: { textAlign: 'end' },
  link: {
    color: metrics.linkColour,
    textDecorationLine: 'none',
    ':hover': { textDecorationLine: 'underline' },
  },
  checkCell: { height: metrics.rowHeight, padding: 0, textAlign: 'center' },
  checkMark: { width: metrics.checkSize, height: metrics.checkSize },
  note: { padding: '12px' },
});

export function Table(props: TableProps) {
  const { columns, rows, selection, isLoading, fillsHeight } = props;
  const styles = useStyles();
  const room = useRef<HTMLDivElement>(null);
  const roomWidth = useWidth(room);
  const [resized, setResized] = useState<Record<string, number>>({});
  const [activeId, setActiveId] = useState<string | null>(null);

  const checkWidth = selection ? columnMetrics.check : 0;
  const widths = fitColumns(
    roomWidth === null ? null : roomWidth - checkWidth,
    columns.map((column) => column.key),
    resized,
  );
  const shown = widths.flatMap(({ key }) => columns.find((column) => column.key === key) ?? []);
  const tabStop = rows.some((row) => row.id === activeId) ? activeId : rows[0]?.id;
  return (
    <div ref={room} className={mergeClasses(styles.room, fillsHeight && styles.fills)}>
      <table aria-label={props.label} aria-busy={isLoading} className={styles.table}>
        <ColumnSizes widths={widths} checkWidth={checkWidth} />
        <thead className={styles.head}>
          <tr>
            {selection && (
              <th className={styles.checkCell}>
                <SelectAll rows={rows} selection={selection} />
              </th>
            )}
            {shown.map((column, index) => (
              <ColumnHeader
                key={column.key}
                column={column}
                width={widths[index].width}
                onResize={(width) => setResized((all) => ({ ...all, [column.key]: width }))}
                onSort={props.onSort}
                panel={props.columnPanel}
              />
            ))}
          </tr>
        </thead>
        <tbody onKeyDown={moveBetweenRows}>
          {rows.map((row) => (
            <Row
              key={row.id}
              row={row}
              columns={shown}
              table={props}
              isTabStop={row.id === tabStop}
              onActive={() => setActiveId(row.id)}
            />
          ))}
        </tbody>
      </table>
      <Note {...props} />
      {props.pager}
    </div>
  );
}

function Note({ isLoading, loadingLabel, rows, emptyText }: TableProps) {
  const styles = useStyles();
  const shared = useSharedStyles();
  if (!isLoading) return rows.length === 0 ? <div className={styles.note}>{emptyText}</div> : null;
  if (rows.length > 0) {
    return (
      <span role="status" className={shared.hidden}>
        {loadingLabel}
      </span>
    );
  }
  return (
    <div className={styles.note}>
      <Loading label={loadingLabel} shape="inline" />
    </div>
  );
}

/** The last column has no width: it takes what is left, so that rows reach the edge. */
function ColumnSizes({ widths, checkWidth }: { widths: ColumnWidth[]; checkWidth: number }) {
  return (
    <colgroup>
      {checkWidth > 0 && <col style={{ width: checkWidth }} />}
      {widths.map(({ key, width }) => (
        <col key={key} style={{ width }} />
      ))}
      <col />
    </colgroup>
  );
}

function SelectAll({ rows, selection }: { rows: TableRow[]; selection: TableSelection }) {
  const isAll = rows.length > 0 && rows.every((row) => selection.selectedIds.includes(row.id));
  return (
    <Check
      label={selection.texts.selectAll}
      isChecked={isAll}
      onToggle={() => selection.onGesture({ kind: isAll ? 'clear' : 'all' })}
    />
  );
}

interface CheckProps {
  label: string;
  isChecked: boolean;
  tabIndex?: number;
  onToggle: () => void;
}

function Check({ label, isChecked, tabIndex, onToggle }: CheckProps) {
  const styles = useStyles();
  return (
    <Checkbox
      shape="circular"
      className={CHECK}
      indicator={{ className: styles.checkMark }}
      aria-label={label}
      checked={isChecked}
      tabIndex={tabIndex}
      onChange={onToggle}
    />
  );
}

interface RowProps {
  row: TableRow;
  columns: TableColumn[];
  table: TableProps;
  isTabStop: boolean;
  onActive: () => void;
}

function Row({ row, columns, table, isTabStop, onActive }: RowProps) {
  const { selection, openOn, onOpen } = table;
  const styles = useStyles();
  const isSelected = selection?.selectedIds.includes(row.id);
  const tabIndex = isTabStop ? 0 : -1;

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
      tabIndex={tabIndex}
      aria-selected={isSelected}
      className={mergeClasses(
        styles.row,
        openOn === 'click' && styles.canOpen,
        isSelected && styles.selectedRow,
      )}
      onFocus={onActive}
      // Shift would mark the text between two clicks.
      onMouseDown={(event) => event.shiftKey && event.preventDefault()}
      onClick={onClick}
      onDoubleClick={(event) => {
        if (openOn === 'doubleClick' && !isOnControl(event)) onOpen(row.id);
      }}
      onKeyDown={onKeyDown}
    >
      {selection && (
        <td className={styles.checkCell}>
          <Check
            label={selection.texts.selectRow(row.label)}
            isChecked={isSelected ?? false}
            tabIndex={tabIndex}
            onToggle={() => selection.onGesture({ kind: 'toggle', id: row.id })}
          />
        </td>
      )}
      {columns.map((column) => (
        <Cell key={column.key} column={column} row={row} table={table} tabIndex={tabIndex} />
      ))}
    </tr>
  );
}

interface CellProps extends Pick<RowProps, 'row' | 'table'> {
  column: TableColumn;
  tabIndex: number;
}

function Cell({ column, row, table, tabIndex }: CellProps) {
  const styles = useStyles();
  const shared = useSharedStyles();
  const { content = '', href = null } = row.cells.find(({ key }) => key === column.key) ?? {};
  const open = () => (href === row.href ? table.onOpen(row.id) : href && table.onNavigate(href));
  return (
    <td
      title={content}
      className={mergeClasses(shared.cutText, styles.cell, column.isNumeric && styles.numeric)}
    >
      {href ? (
        <a href={href} tabIndex={tabIndex} className={styles.link} onClick={followLink(open)}>
          {content}
        </a>
      ) : (
        content
      )}
    </td>
  );
}

const isOnControl = (event: MouseEvent): boolean =>
  event.target instanceof Element && event.target.closest('a, button, input, label') !== null;

/** The table is one tab stop; arrows go from row to row. */
function moveBetweenRows(event: KeyboardEvent<HTMLElement>) {
  const row = event.target instanceof Element ? event.target.closest('tr') : null;
  const next = {
    ArrowDown: row?.nextElementSibling,
    ArrowUp: row?.previousElementSibling,
    Home: row?.parentElement?.firstElementChild,
    End: row?.parentElement?.lastElementChild,
  }[event.key];
  if (!(next instanceof HTMLElement)) return;
  event.preventDefault();
  next.focus();
}

/** Room inside the scrollbar. */
function useWidth(ref: RefObject<HTMLElement>): number | null {
  const [width, setWidth] = useState<number | null>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const measure = () => setWidth(element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}
