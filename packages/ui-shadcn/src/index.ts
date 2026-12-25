import type { UiKit } from '@eavfw/core/kit';

import { Cards } from './Cards';
import { ChoicesField } from './ChoicesField';
import { CommandBar } from './CommandBar';
import { DateField } from './DateField';
import { Dialog } from './Dialog';
import { Button, Loading, Message, Progress } from './feedback';
import { BooleanField, ChoiceField, MultilineField, NumberField, TextField } from './fields';
import { FieldFrame } from './FieldShell';
import { FileField } from './FileField';
import { Frame } from './Frame';
import { HtmlContent } from './HtmlContent';
import { iconNames } from './icons';
import { Pager, Picker, Search } from './listTools';
import { LookupField } from './LookupField';
import { Navigation } from './Navigation';
import { Columns, PageHeader, Section, Stack, Tabs } from './page';
import { Steps } from './Steps';
import { Table } from './Table';
import { Tiles } from './Tiles';
import { TimeField } from './TimeField';
import { Toasts } from './Toasts';
import { TopBar } from './TopBar';

export { KitRoot } from './KitRoot';
export type { KitRootProps } from './KitRoot';

/** shadcn/ui. Render inside `KitRoot`, with `styles.css` run through Tailwind. */
export const shadcnKit: UiKit = {
  name: 'shadcn',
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
  Steps,
  Tiles,
  HtmlContent,
  Message,
  Toasts,
  Progress,
  Loading,
  Dialog,
  Button,
  Picker,
  Search,
  Table,
  Pager,
  Cards,
  TextField,
  MultilineField,
  NumberField,
  BooleanField,
  ChoiceField,
  DateField,
  LookupField,
  ChoicesField,
  TimeField,
  FileField,
  FieldFrame,
};
