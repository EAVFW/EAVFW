import type { UiKit } from '@eavfw/core/kit';

import * as fields from './fields';
import * as layout from './layout';

/** Fluent UI v9. Render inside a `FluentProvider`. */
export const fluentKit: UiKit = { name: 'fluent', ...layout, ...fields };
