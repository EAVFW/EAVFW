/**
 * What a UI kit must draw. Kits import this from `@eavfw/core/kit` and nothing else from the core.
 *
 * - All words arrive as props. A kit adds no text, not even for screen readers.
 * - Callbacks report what the user did. A kit never fetches, routes or reads the manifest.
 * - A kit may keep state nobody else needs (hover, column width, an open menu).
 * - A link is a real <a href>. A plain click calls `onNavigate`/`onOpen`; a modified click is
 *   left to the browser (`isPlainClick`).
 * - `null` means "this does not exist here"; draw nothing for it.
 */
import type { ComponentType } from 'react';

import type { CommandBarProps } from './commands';
import type {
  ButtonProps,
  DialogProps,
  LoadingProps,
  MessageProps,
  ProgressProps,
} from './feedback';
import type {
  ChoiceFieldProps,
  DateFieldProps,
  FieldProps,
  LookupFieldProps,
  MultilineFieldProps,
  NumberFieldProps,
} from './fields';
import type { FrameProps, NavigationProps, TopBarProps } from './frame';
import type { PagerProps, PickerProps, SearchProps, TableProps } from './lists';
import type { ColumnsProps, PageHeaderProps, SectionProps, StackProps, TabsProps } from './page';
import type { IconName } from './shared';

export * from './shared';
export * from './frame';
export * from './commands';
export * from './page';
export * from './feedback';
export * from './lists';
export * from './fields';

/** Everything the core needs drawn. One object per UI library. */
export interface UiKit {
  name: string;
  /** Every icon name the kit can draw, `KnownIcon` included. Others are reported as gaps. */
  iconNames: readonly IconName[];

  Frame: ComponentType<FrameProps>;
  TopBar: ComponentType<TopBarProps>;
  Navigation: ComponentType<NavigationProps>;
  CommandBar: ComponentType<CommandBarProps>;

  PageHeader: ComponentType<PageHeaderProps>;
  Tabs: ComponentType<TabsProps>;
  Columns: ComponentType<ColumnsProps>;
  Section: ComponentType<SectionProps>;
  Stack: ComponentType<StackProps>;

  Message: ComponentType<MessageProps>;
  Progress: ComponentType<ProgressProps>;
  Loading: ComponentType<LoadingProps>;
  Dialog: ComponentType<DialogProps>;
  Button: ComponentType<ButtonProps>;

  Picker: ComponentType<PickerProps>;
  Search: ComponentType<SearchProps>;
  Table: ComponentType<TableProps>;
  Pager: ComponentType<PagerProps>;

  TextField: ComponentType<FieldProps<string>>;
  MultilineField: ComponentType<MultilineFieldProps>;
  NumberField: ComponentType<NumberFieldProps>;
  BooleanField: ComponentType<FieldProps<boolean>>;
  ChoiceField: ComponentType<ChoiceFieldProps>;
  DateField: ComponentType<DateFieldProps>;
  LookupField: ComponentType<LookupFieldProps>;
}

/** Every member that has a component; fixtures and tests are keyed by this. */
export type KitPart = Exclude<keyof UiKit, 'name' | 'iconNames'>;
