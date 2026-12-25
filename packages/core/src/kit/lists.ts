import type { ReactNode } from 'react';

import type { IconName, NavigateProps } from './shared';

/** Choose one of a few: view, area, filter operator. Not a record field. */
export interface PickerProps {
  label: string;
  isLabelHidden: boolean;
  options: Array<{ key: string; label: string }>;
  selectedKey: string;
  onSelect: (key: string) => void;
}

export interface SearchProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export interface TableColumn {
  key: string;
  label: string;
  /** Drawn instead of the label, which is still its name. */
  node?: ReactNode;
  isNumeric: boolean;
  icon: IconName | null;
  sort: 'ascending' | 'descending' | null;
  /** Said for a filtered column, and shown as an icon; null when not filtered. */
  filterHint: string | null;
}

export interface TableCell {
  key: string;
  content: string;
  href: string | null;
  /** Drawn instead of the content, which is still its text. */
  node?: ReactNode;
}

export interface TableRow {
  id: string;
  /** Names the row for screen readers and its checkbox. */
  label: string;
  href: string;
  cells: TableCell[];
}

/** What the user did to the selection. Core works out the result. */
export type SelectionGesture =
  /**
   * `only`: click on the row. `toggle`: checkbox, Ctrl+click. `range`: Shift with a click or a key
   * that moves, from the anchor to here. `addRange`: Ctrl+Shift+click, a range beside what is
   * selected. `anchor`: a move that leaves the selection alone; the next range starts here. What
   * Space and a plain move mean is the kit's choice (`RowKeyboard`).
   */
  | { kind: 'only' | 'toggle' | 'range' | 'addRange' | 'anchor'; id: string }
  /** `all`: the header's checkbox, Ctrl+A. `clear`: that checkbox when all are chosen, Escape. */
  | { kind: 'all' | 'clear' };

export interface TableSelection {
  selectedIds: string[];
  onGesture: (gesture: SelectionGesture) => void;
  texts: { selectAll: string; selectRow: (rowLabel: string) => string };
}

/** Opens at a column header. Core draws the content with kit parts. */
export interface ColumnPanel {
  openKey: string | null;
  onOpenChange: (columnKey: string | null) => void;
  /** Name of the button that opens it. */
  buttonLabel: (columnLabel: string) => string;
  title: string;
  closeLabel: string;
  content: ReactNode;
}

export interface TableProps extends NavigateProps {
  /** Accessible name of the table. */
  label: string;
  columns: TableColumn[];
  rows: TableRow[];
  /** A click on the header sorts. Null: the header itself does not. */
  onSort: ((columnKey: string) => void) | null;
  /** Opened by its own button when `onSort` is set, otherwise by the header. */
  columnPanel: ColumnPanel | null;
  /** Null when rows cannot be selected. */
  selection: TableSelection | null;
  /**
   * Enter opens the focused row in both modes. With `doubleClick`, one click on a row reports the
   * gesture `only`, or `toggle` or `range` with Ctrl or Shift. `useTableRows` does all of this.
   */
  openOn: 'click' | 'doubleClick';
  onOpen: (id: string) => void;
  isLoading: boolean;
  loadingLabel: string;
  emptyText: string;
  /**
   * Scrolls inside the height it is given, under a header that stays. False: grows.
   * Without room for every column a kit scrolls sideways or leaves out columns from the end, and
   * tells the contract tests which.
   */
  fillsHeight: boolean;
  /** Follows the last row. The kit decides whether it scrolls with the rows. */
  pager: ReactNode;
}

/** An action is null when it is not possible, e.g. `onNext` on the last page. */
export interface PagerProps {
  /** E.g. "1 - 100 of 240 (2 selected)". */
  summary: string;
  /** E.g. "Page 1". */
  current: string;
  onFirst: (() => void) | null;
  onPrevious: (() => void) | null;
  onNext: (() => void) | null;
  texts: { first: string; previous: string; next: string };
}

export interface CardItem {
  id: string;
  title: string;
  /** Null when there is none. */
  subtitle: string | null;
  href: string;
  lines: Array<{ key: string; label: string; content: string }>;
  /** A `CommandBar`. Draws nothing for a record without commands. */
  commands: ReactNode;
}

/** A list for a narrow window. The title of a card is a link to the record. */
export interface CardsProps extends NavigateProps {
  /** Accessible name of the list. */
  label: string;
  items: CardItem[];
  isLoading: boolean;
  loadingLabel: string;
  emptyText: string;
  pager: ReactNode;
}
