import type { ComponentType, ReactNode } from 'react';

import type { LookupOption } from './data/useLookup';
import type { ChoiceOption } from './model/types';

/** Shared by every field control. `id` belongs on the focusable element. */
export interface FieldProps<T> {
  id: string;
  label: string;
  description?: string;
  required: boolean;
  readOnly: boolean;
  errors: string[];
  value: T | null;
  onChange: (value: T | null) => void;
}

export interface NumberFieldProps extends FieldProps<number> {
  integer: boolean;
}

export interface ChoiceFieldProps extends FieldProps<number> {
  options: ChoiceOption[];
  placeholder: string;
}

export interface DateFieldProps extends FieldProps<string> {
  withTime: boolean;
}

export interface LookupFieldProps extends FieldProps<string> {
  selectedLabel: string;
  options: LookupOption[];
  isLoading: boolean;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  search: string;
  onSearch: (text: string) => void;
  onSelect: (option: LookupOption | null) => void;
  texts: { search: string; clear: string; empty: string; loading: string; choose: string };
}

export interface ButtonProps {
  children: ReactNode;
  onClick: () => void;
  intent?: 'primary' | 'secondary';
  disabled?: boolean;
  busy?: boolean;
}

export interface MessageProps {
  intent: 'info' | 'success' | 'warning' | 'error';
  title: string;
  children?: ReactNode;
}

export interface TabsProps {
  label: string;
  items: Array<{ key: string; title: string; hasErrors: boolean; content: ReactNode }>;
}

export interface TableProps {
  label: string;
  columns: Array<{ key: string; label: string; isNumeric: boolean }>;
  rows: Array<{
    id: string;
    href: string;
    cells: Array<{ key: string; content: string; isLink: boolean }>;
  }>;
  sort?: { key: string; descending: boolean };
  onSort: (key: string) => void;
  onOpen: (id: string) => void;
  isLoading: boolean;
  emptyText: string;
}

export interface PagerProps {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
  texts: { previous: string; next: string; of: string };
}

export interface ShellProps {
  brand: string;
  groups: Array<{
    title: string;
    items: Array<{ key: string; title: string; href: string; isCurrent: boolean }>;
  }>;
  onNavigate: (href: string) => void;
  menuLabel: string;
  children: ReactNode;
}

/**
 * Everything a UI library must supply. The core renders only through these, so
 * a kit that satisfies this interface can run any manifest the core supports.
 */
export interface UiKit {
  name: string;
  Shell: ComponentType<ShellProps>;
  Page: ComponentType<{
    title: string;
    eyebrow?: string;
    actions?: ReactNode;
    children: ReactNode;
  }>;
  Tabs: ComponentType<TabsProps>;
  Columns: ComponentType<{ children: ReactNode }>;
  Section: ComponentType<{ title?: string; children: ReactNode }>;
  Button: ComponentType<ButtonProps>;
  Message: ComponentType<MessageProps>;
  Loading: ComponentType<{ label: string }>;
  Search: ComponentType<{ label: string; value: string; onChange: (value: string) => void }>;
  Table: ComponentType<TableProps>;
  Pager: ComponentType<PagerProps>;
  TextField: ComponentType<FieldProps<string>>;
  MultilineField: ComponentType<FieldProps<string>>;
  NumberField: ComponentType<NumberFieldProps>;
  BooleanField: ComponentType<FieldProps<boolean>>;
  ChoiceField: ComponentType<ChoiceFieldProps>;
  DateField: ComponentType<DateFieldProps>;
  LookupField: ComponentType<LookupFieldProps>;
}
