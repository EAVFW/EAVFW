import type { UiKit } from '@eavfw/core/kit';

import { CommandBar } from './CommandBar';
import { Cards } from './Cards';
import * as feedback from './feedback';
import * as fields from './fields';
import * as frame from './frame';
import { LookupField } from './LookupField';
import * as page from './page';
import { Table } from './Table';

export { HtmlRoot } from './HtmlRoot';

/**
 * The contract in plain HTML, without design. The core's tests draw with it, and kits that are
 * wrong on purpose are made by replacing one part: `{ ...htmlKit, Dialog: BrokenDialog }`.
 */
export const htmlKit: UiKit = {
  name: 'html',
  iconNames: [
    'add',
    'save',
    'saveAndClose',
    'delete',
    'back',
    'close',
    'filter',
    'entity',
    'run',
    'attach',
  ],
  ...frame,
  CommandBar,
  ...page,
  ...feedback,
  Table,
  Cards,
  ...fields,
  LookupField,
};
