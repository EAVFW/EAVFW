import type { UiKit } from '@eavfw/core/kit';

import { CommandBar } from './CommandBar';
import { DateField } from './DateField';
import { Dialog } from './Dialog';
import { Button, Loading, Message, Progress } from './feedback';
import { BooleanField, ChoiceField, MultilineField, NumberField, TextField } from './fields';
import { Frame } from './Frame';
import { iconNames } from './icons';
import { Pager, Picker, Search } from './listTools';
import { LookupField } from './LookupField';
import { Navigation } from './Navigation';
import { Columns, PageHeader, Section, Stack, Tabs } from './page';
import { Table } from './Table';
import { TopBar } from './TopBar';

export { FluentRoot } from './FluentRoot';
export type { FluentRootProps } from './FluentRoot';

/** Fluent UI v9. Render inside `FluentRoot`. */
export const fluentKit: UiKit = {
  name: 'fluent',
  iconNames,
  Frame,
  TopBar,
  Navigation,
  CommandBar,
  PageHeader,
  Tabs,
  Columns,
  Section,
  Stack,
  Message,
  Progress,
  Loading,
  Dialog,
  Button,
  Picker,
  Search,
  Table,
  Pager,
  TextField,
  MultilineField,
  NumberField,
  BooleanField,
  ChoiceField,
  DateField,
  LookupField,
};
