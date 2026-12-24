import type { ReactNode } from 'react';

export interface PageHeaderProps {
  title: string;
  subtitle: string | null;
  /** Keep the h1 for screen readers without drawing it. */
  isTitleHidden: boolean;
  /** Usually Tabs. */
  children?: ReactNode;
}

export interface TabItem {
  key: string;
  title: string;
  /** Said and shown when something inside needs attention; null when nothing does. */
  errorHint: string | null;
  /** Why the tab cannot be opened yet; null when it can. */
  disabledHint: string | null;
}

/** The strip only. Tab ids are `${idBase}-tab-${key}`; core draws `${idBase}-panel`. */
export interface TabsProps {
  idBase: string;
  label: string;
  items: TabItem[];
  selectedKey: string;
  onSelect: (key: string) => void;
}

/**
 * Side by side, sharing the room equally; the space between them may come out of the later ones.
 * Stacked when there is no room. The last card of a column fills it.
 */
export interface ColumnsProps {
  columns: Array<{ key: string; content: ReactNode }>;
}

/** A card. */
export interface SectionProps {
  title: string | null;
  /** Takes the height that is left, and gives it to a Table that does the same. */
  fillsHeight: boolean;
  /** Above the content: a CommandBar, Picker or Search. */
  toolbar: ReactNode;
  children?: ReactNode;
}

/** The only layout part, so core needs no styles. Wraps when a row has no room. */
export interface StackProps {
  direction: 'row' | 'column';
  align: 'start' | 'end' | 'between';
  children: ReactNode;
}
