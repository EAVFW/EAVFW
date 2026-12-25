import { useLayoutEffect, useRef, useState } from 'react';
import type { MouseEventHandler, RefObject } from 'react';
import { Checkbox, makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import { useTableHeader, useTableRows } from '@eavfw/core/kit';
import type {
  TableColumn,
  TableProps,
  TableRow,
  TableRows,
  TableSelection,
  TabStopProps,
} from '@eavfw/core/kit';

import { ColumnHeader, panelButtonKey } from './ColumnHeader';
import { fitColumns } from './columnWidths';
import type { ColumnWidth } from './columnWidths';
import { Loading } from './feedback';
import { columnMetrics, metrics } from './metrics';
import { useSharedStyles } from './shared';

const CHECK = 'eavfw-row-check';
const SELECT_ALL = 'select all';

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
    // Room for the header that stays, when a key moves up.
    scrollMarginTop: metrics.headerHeight,
    color: tokens.colorNeutralForeground2,
    userSelect: 'none',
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
    boxSizing: 'border-box',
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
  checkCell: {
    boxSizing: 'border-box',
    height: metrics.rowHeight,
    padding: 0,
    textAlign: 'center',
  },
  checkMark: { width: metrics.checkSize, height: metrics.checkSize },
  note: { padding: '12px' },
});

export function Table(props: TableProps) {
  const { columns, rows, selection, onSort, columnPanel, isLoading, fillsHeight } = props;
  const styles = useStyles();
  const room = useRef<HTMLDivElement>(null);
  const roomWidth = useWidth(room);
  const [resized, setResized] = useState<Record<string, number>>({});
  const behaviour = useTableRows(props, 'select');

  const checkWidth = selection ? columnMetrics.check : 0;
  const widths = fitColumns(
    roomWidth === null ? null : roomWidth - checkWidth,
    columns.map((column) => column.key),
    resized,
  );
  const shown = widths.flatMap(({ key }) => columns.find((column) => column.key === key) ?? []);
  const { headerProps, stop } = useTableHeader(props, [
    ...(selection ? [SELECT_ALL] : []),
    ...shown.flatMap(({ key }) => (onSort && columnPanel ? [key, panelButtonKey(key)] : [key])),
  ]);
  return (
    <div ref={room} className={mergeClasses(styles.room, fillsHeight && styles.fills)}>
      <table aria-label={props.label} aria-busy={isLoading} className={styles.table}>
        <ColumnSizes widths={widths} checkWidth={checkWidth} />
        <thead className={styles.head}>
          <tr {...headerProps}>
            {selection && (
              <th className={styles.checkCell}>
                <SelectAll rows={rows} selection={selection} stop={stop(SELECT_ALL)} />
              </th>
            )}
            {shown.map((column, index) => (
              <ColumnHeader
                key={column.key}
                column={column}
                width={widths[index].width}
                onResize={(width) => setResized((all) => ({ ...all, [column.key]: width }))}
                onSort={onSort}
                panel={columnPanel}
                stop={stop}
              />
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <Row key={row.id} row={row} columns={shown} table={props} behaviour={behaviour} />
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

interface SelectAllProps {
  rows: TableRow[];
  selection: TableSelection;
  stop: TabStopProps;
}

function SelectAll({ rows, selection, stop }: SelectAllProps) {
  const isAll = rows.length > 0 && rows.every((row) => selection.selectedIds.includes(row.id));
  return (
    <Check
      label={selection.texts.selectAll}
      isChecked={isAll}
      {...stop}
      onClick={() => selection.onGesture({ kind: isAll ? 'clear' : 'all' })}
    />
  );
}

interface CheckProps extends Partial<TabStopProps> {
  label: string;
  isChecked: boolean;
  onClick: MouseEventHandler<HTMLInputElement>;
}

function Check({ label, isChecked, ...props }: CheckProps) {
  const styles = useStyles();
  return (
    <Checkbox
      shape="circular"
      className={CHECK}
      indicator={{ className: styles.checkMark }}
      aria-label={label}
      checked={isChecked}
      {...props}
    />
  );
}

interface RowProps {
  row: TableRow;
  columns: TableColumn[];
  table: TableProps;
  behaviour: TableRows;
}

function Row({ row, columns, table, behaviour }: RowProps) {
  const { selection, openOn } = table;
  const styles = useStyles();
  const isSelected = selection?.selectedIds.includes(row.id);

  return (
    <tr
      {...behaviour.rowProps(row)}
      className={mergeClasses(
        styles.row,
        openOn === 'click' && styles.canOpen,
        isSelected && styles.selectedRow,
      )}
    >
      {selection && (
        <td className={styles.checkCell}>
          <Check
            label={selection.texts.selectRow(row.label)}
            isChecked={isSelected ?? false}
            {...behaviour.checkProps(row)}
          />
        </td>
      )}
      {columns.map((column) => (
        <Cell key={column.key} column={column} row={row} behaviour={behaviour} />
      ))}
    </tr>
  );
}

interface CellProps extends Pick<RowProps, 'row' | 'behaviour'> {
  column: TableColumn;
}

function Cell({ column, row, behaviour }: CellProps) {
  const styles = useStyles();
  const shared = useSharedStyles();
  const { content = '', href = null, node } = row.cells.find(({ key }) => key === column.key) ?? {};
  return (
    <td
      title={content}
      className={mergeClasses(shared.cutText, styles.cell, column.isNumeric && styles.numeric)}
    >
      {node ??
        (href ? (
          <a {...behaviour.linkProps(row, href)} className={styles.link}>
            {content}
          </a>
        ) : (
          content
        ))}
    </td>
  );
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
