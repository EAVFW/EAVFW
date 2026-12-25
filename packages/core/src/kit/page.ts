import type { ReactNode } from 'react';

import type { IconName, ManifestCss, NavigateProps } from './shared';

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
  /** Id of what names it, when that is outside. */
  labelledBy?: string;
  /** Takes the height that is left, and gives it to a Table that does the same. */
  fillsHeight: boolean;
  /** Above the content: a CommandBar, Picker or Search. */
  toolbar: ReactNode;
  css?: ManifestCss;
  children?: ReactNode;
}

/** The only layout part, so core needs no styles. Wraps when a row has no room. */
export interface StackProps {
  direction: 'row' | 'column';
  /** `fill`: as `start`, and in a row the last child takes the room that is left. */
  align: 'start' | 'end' | 'between' | 'fill';
  children: ReactNode;
}

export interface StepItem {
  key: string;
  title: string;
  isDone: boolean;
  /** Cannot be opened now. */
  isDisabled: boolean;
}

/** The way through a wizard, as a list. The current one has `aria-current="step"`. */
export interface StepsProps {
  label: string;
  items: StepItem[];
  currentKey: string;
  onSelect: (key: string) => void;
  /** Said with a step that is done. */
  doneLabel: string;
  /** The step that is shown. The kit decides whether it is below the list or beside it. */
  children?: ReactNode;
}

export interface Tile {
  key: string;
  title: string;
  href: string;
  icon: IconName | null;
}

/** Large links to choose between, such as apps. */
export interface TilesProps extends NavigateProps {
  /** Accessible name of the list. */
  label: string;
  items: Tile[];
}

/** Already made safe by core. A kit gives it the look of the page's text, and nothing else. */
export interface HtmlContentProps {
  html: string;
}
