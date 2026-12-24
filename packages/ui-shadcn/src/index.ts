import type { UiKit } from '@eavfw/core/kit';

import { Cards } from './Cards';
import { ChoicesField } from './ChoicesField';
import { CommandBar } from './CommandBar';
import { DateField } from './DateField';
import { Dialog } from './Dialog';
import { Button, Loading, Message, Progress } from './feedback';
import * as fields from './fields';
import { FieldFrame } from './FieldShell';
import { FileField } from './FileField';
import { Frame } from './Frame';
import { HtmlContent } from './HtmlContent';
import { iconNames } from './icons';
import * as listTools from './listTools';
import { LookupField } from './LookupField';
import { Navigation } from './Navigation';
import * as page from './page';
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
  ...page,
  Steps,
  Tiles,
  HtmlContent,
  Message,
  Toasts,
  Progress,
  Loading,
  Button,
  Dialog,
  ...listTools,
  Table,
  Cards,
  ...fields,
  DateField,
  LookupField,
  ChoicesField,
  TimeField,
  FileField,
  FieldFrame,
};
