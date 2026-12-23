import type { UiKit } from '@eavfw/core/kit';

import { CommandBar } from './CommandBar';
import { DateField } from './DateField';
import { Dialog } from './Dialog';
import { Button, Loading, Message, Progress } from './feedback';
import * as fields from './fields';
import { Frame } from './Frame';
import { iconNames } from './icons';
import * as listTools from './listTools';
import { LookupField } from './LookupField';
import { Navigation } from './Navigation';
import * as page from './page';
import { Table } from './Table';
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
  Message,
  Progress,
  Loading,
  Button,
  Dialog,
  ...listTools,
  Table,
  ...fields,
  DateField,
  LookupField,
};
