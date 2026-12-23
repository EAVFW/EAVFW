import type { UiKit } from '@eavfw/core/kit';

import * as fields from './fields';
import * as layout from './layout';
import { Table } from './Table';

export { KitRoot } from './KitRoot';
export type { KitRootProps } from './KitRoot';

/** shadcn/ui. Render inside `KitRoot`, with `styles.css` run through Tailwind. */
export const shadcnKit: UiKit = { name: 'shadcn', ...layout, ...fields, Table };
