import { useState } from 'react';
import type { PointerEvent, ReactNode } from 'react';
import {
  Button,
  dropdownClassNames,
  inputClassNames,
  makeStyles,
  mergeClasses,
  Popover,
  PopoverSurface,
  shorthands,
  Subtitle2,
  tokens,
  typographyStyles,
} from '@fluentui/react-components';
import {
  ArrowDown16Regular,
  ArrowUp16Regular,
  ChevronDown16Regular,
  Dismiss20Regular,
} from '@fluentui/react-icons';
import type { ColumnPanel, TableColumn, TableProps, TabStopProps } from '@eavfw/core/kit';

import { limitWidth, widthOfContents } from './columnWidths';
import { Funnel, Icon } from './icons';
import { metrics } from './metrics';
import { FocusReturn, useSharedStyles } from './shared';

const useStyles = makeStyles({
  header: {
    ...typographyStyles.body1Strong,
    position: 'relative',
    boxSizing: 'border-box',
    height: metrics.headerHeight,
    padding: 0,
    textAlign: 'start',
  },
  inside: { display: 'flex', alignItems: 'center', height: '100%' },
  label: {
    flex: '1 1 0',
    minWidth: 0,
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    padding: '0 8px 0 12px',
    '& svg': { flex: 'none' },
  },
  clickable: {
    ':hover': { backgroundColor: tokens.colorNeutralBackground1Hover },
    ':hover:active': { backgroundColor: tokens.colorNeutralBackground1Pressed },
  },
  numeric: { justifyContent: 'flex-end' },
  hint: { display: 'flex', marginRight: '-4px', color: tokens.colorNeutralStrokeAccessible },
  resizer: {
    position: 'absolute',
    insetBlock: 0,
    right: 0,
    width: '8px',
    cursor: 'col-resize',
    touchAction: 'none',
  },
  panel: {
    boxSizing: 'border-box',
    width: metrics.panelWidth,
    padding: '7px',
    borderRadius: tokens.borderRadiusSmall,
    [`& .${inputClassNames.root}, & .${dropdownClassNames.root}`]: {
      borderRadius: tokens.borderRadiusSmall,
      ...shorthands.borderColor(tokens.colorNeutralStrokeAccessible),
    },
    [`& .${inputClassNames.input}`]: { padding: '0 8px' },
    [`& .${dropdownClassNames.button}`]: { paddingLeft: '8px' },
  },
  panelTop: {
    display: 'flex',
    alignItems: 'start',
    justifyContent: 'space-between',
    minHeight: '48px',
  },
  panelTitle: { margin: 0, fontWeight: tokens.fontWeightBold },
  panelClose: { color: tokens.colorBrandForeground1 },
});

export interface ColumnHeaderProps {
  column: TableColumn;
  width: number;
  onResize: (width: number) => void;
  onSort: TableProps['onSort'];
  panel: ColumnPanel | null;
  /** For the control with a key: the column's own, or `panelButtonKey`. */
  stop: (key: string) => TabStopProps;
}

export const panelButtonKey = (columnKey: string): string => `${columnKey}:panel`;

export function ColumnHeader({ column, width, onResize, onSort, panel, stop }: ColumnHeaderProps) {
  const styles = useStyles();
  const [cell, setCell] = useState<HTMLTableCellElement | null>(null);
  const isPanelOpen = panel?.openKey === column.key;
  return (
    <th
      ref={setCell}
      scope="col"
      aria-sort={column.sort ?? undefined}
      title={column.label}
      className={styles.header}
    >
      <div className={styles.inside}>
        <Label column={column} onSort={onSort} panel={panel} stop={stop(column.key)} />
        {onSort && panel && (
          <Button
            appearance="subtle"
            size="small"
            {...stop(panelButtonKey(column.key))}
            icon={<ChevronDown16Regular />}
            aria-label={panel.buttonLabel(column.label)}
            title={panel.buttonLabel(column.label)}
            aria-haspopup="dialog"
            aria-expanded={isPanelOpen}
            onClick={() => panel.onOpenChange(column.key)}
          />
        )}
      </div>
      <Resizer
        width={width}
        onResize={onResize}
        onFit={() => cell && onResize(widthOfContents(cell))}
      />
      {panel && isPanelOpen && cell && <Panel panel={panel} target={cell} />}
    </th>
  );
}

const SORT_ICONS = { ascending: ArrowUp16Regular, descending: ArrowDown16Regular };

interface LabelProps extends Pick<ColumnHeaderProps, 'column' | 'onSort' | 'panel'> {
  stop: TabStopProps;
}

function Label({ column, onSort, panel, stop }: LabelProps) {
  const styles = useStyles();
  const shared = useSharedStyles();
  const SortIcon = column.sort && SORT_ICONS[column.sort];
  const openPanel = panel && (() => panel.onOpenChange(column.key));
  const onClick = onSort ? () => onSort(column.key) : openPanel;
  const className = mergeClasses(styles.label, column.isNumeric && styles.numeric);
  const content: ReactNode = (
    <>
      {column.filterHint && (
        <span
          role="img"
          aria-label={column.filterHint}
          title={column.filterHint}
          className={styles.hint}
        >
          <Funnel />
        </span>
      )}
      <Icon name={column.icon} />
      <span className={shared.cutText}>{column.node ?? column.label}</span>
      {SortIcon && <SortIcon aria-hidden />}
    </>
  );
  if (!onClick) return <div className={className}>{content}</div>;
  return (
    <button
      type="button"
      {...stop}
      className={mergeClasses(shared.plainButton, className, styles.clickable)}
      aria-haspopup={onSort ? undefined : 'dialog'}
      aria-expanded={onSort ? undefined : panel?.openKey === column.key}
      onClick={onClick}
    >
      {content}
    </button>
  );
}

interface ResizerProps extends Pick<ColumnHeaderProps, 'width' | 'onResize'> {
  onFit: () => void;
}

function Resizer({ width, onResize, onFit }: ResizerProps) {
  const styles = useStyles();
  const [start, setStart] = useState<{ x: number; width: number } | null>(null);
  const begin = (event: PointerEvent<HTMLElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setStart({ x: event.clientX, width });
  };
  return (
    <span
      className={styles.resizer}
      onDoubleClick={onFit}
      onPointerDown={begin}
      onPointerMove={(event) =>
        start && onResize(limitWidth(start.width + event.clientX - start.x))
      }
      onPointerUp={() => setStart(null)}
      onPointerCancel={() => setStart(null)}
    />
  );
}

/** Lines up with the side of the column that is nearest to the edge of the window. */
const sideOf = (column: HTMLElement): 'start' | 'end' => {
  const { left, right } = column.getBoundingClientRect();
  return left + right > window.innerWidth ? 'end' : 'start';
};

function Panel({ panel, target }: { panel: ColumnPanel; target: HTMLElement }) {
  const styles = useStyles();
  const close = () => panel.onOpenChange(null);
  return (
    <Popover
      open
      trapFocus
      withArrow
      positioning={{ target, position: 'below', align: sideOf(target), offset: 3 }}
      onOpenChange={(_, data) => !data.open && close()}
    >
      <PopoverSurface aria-label={panel.title} className={styles.panel}>
        <FocusReturn />
        <div className={styles.panelTop}>
          <Subtitle2 as="h2" className={styles.panelTitle}>
            {panel.title}
          </Subtitle2>
          <Button
            appearance="subtle"
            icon={<Dismiss20Regular className={styles.panelClose} />}
            aria-label={panel.closeLabel}
            onClick={close}
          />
        </div>
        {panel.content}
      </PopoverSurface>
    </Popover>
  );
}
