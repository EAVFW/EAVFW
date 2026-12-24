import * as Popover from '@radix-ui/react-popover';
import { ArrowDown, ArrowUp, ChevronDown, Funnel, X } from 'lucide-react';
import type { ColumnPanel, TableColumn, TableProps } from '@eavfw/core/kit';

import { cn, insetFocusRing } from './cn';
import { Icon } from './icons';
import { useKitContainer } from './KitRoot';
import { IconButton } from './ui/button';
import { PopoverBox } from './ui/popover';

export interface ColumnHeaderProps {
  column: TableColumn;
  table: TableProps;
  className: string;
}

const headerButton = cn(
  'flex h-10 min-w-0 cursor-pointer items-center gap-1.5 rounded-sm px-3 font-medium hover:bg-accent',
  insetFocusRing,
);

/** The header sorts, and a button beside it opens the panel. Without sorting the header opens it. */
export function ColumnHeader({ column, table, className }: ColumnHeaderProps) {
  const { onSort, columnPanel } = table;
  const name = <HeaderName column={column} />;
  return (
    <th
      scope="col"
      aria-sort={column.sort ?? undefined}
      title={column.label}
      className={cn(
        'whitespace-nowrap border-b border-border bg-muted p-0 text-left font-medium text-foreground',
        className,
      )}
    >
      <div className={cn('flex items-center', column.isNumeric && 'justify-end')}>
        {onSort && (
          <button type="button" className={headerButton} onClick={() => onSort(column.key)}>
            {name}
          </button>
        )}
        {!onSort && !columnPanel && (
          <span className="flex h-10 items-center gap-1.5 px-3">{name}</span>
        )}
        {column.filterHint && (
          <span role="img" aria-label={column.filterHint} title={column.filterHint}>
            <Funnel aria-hidden className="mx-1 h-3.5 w-3.5 fill-current text-primary" />
          </span>
        )}
        {columnPanel && (
          <PanelOpener panel={columnPanel} column={column}>
            {onSort ? (
              <IconButton
                label={columnPanel.buttonLabel(column.label)}
                size="tiny"
                className="mr-1 text-muted-foreground"
              >
                <ChevronDown aria-hidden className="h-4 w-4" />
              </IconButton>
            ) : (
              <button type="button" className={headerButton}>
                {name}
                <ChevronDown aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
              </button>
            )}
          </PanelOpener>
        )}
      </div>
    </th>
  );
}

function HeaderName({ column }: { column: TableColumn }) {
  const Arrow = column.sort === 'descending' ? ArrowDown : ArrowUp;
  return (
    <>
      <Icon name={column.icon} />
      <span className="max-w-[min(16rem,30cqw)] truncate">{column.node ?? column.label}</span>
      {column.sort && <Arrow aria-hidden className="h-3.5 w-3.5 shrink-0 text-primary" />}
    </>
  );
}

interface PanelOpenerProps {
  panel: ColumnPanel;
  column: TableColumn;
  /** The button. */
  children: JSX.Element;
}

function PanelOpener({ panel, column, children }: PanelOpenerProps) {
  const container = useKitContainer();
  return (
    <Popover.Root
      open={panel.openKey === column.key && container !== null}
      onOpenChange={(isOpen) => panel.onOpenChange(isOpen ? column.key : null)}
    >
      <Popover.Trigger asChild>{children}</Popover.Trigger>
      <Popover.Portal container={container}>
        <PopoverBox aria-label={panel.title} className="w-72">
          <h2 className="m-0 mb-4 truncate pr-9 text-base font-semibold">{panel.title}</h2>
          {panel.content}
          <Popover.Close asChild>
            <IconButton label={panel.closeLabel} className="absolute right-3 top-3">
              <X aria-hidden className="h-4 w-4" />
            </IconButton>
          </Popover.Close>
        </PopoverBox>
      </Popover.Portal>
    </Popover.Root>
  );
}
