import type { ManifestDefinition } from '@eavfw/manifest';

import { notBuilt } from '../notBuilt';

export type GapKind =
  | 'attributeType'
  | 'control'
  | 'expression'
  | 'fieldOption'
  | 'fieldPlacement'
  | 'icon'
  | 'lookupOption'
  | 'layout'
  | 'command'
  | 'view'
  | 'viewColumn'
  | 'wizard'
  | 'dashboard';

/** Something in the manifest the core does not handle yet. */
export interface Gap {
  kind: GapKind;
  /** Null when it belongs to the app as a whole. */
  entityName: string | null;
  /** Where in the entity, from the outside in, e.g. `['forms', 'Main', 'columns', 'Name']`. */
  path: string[];
  /** What was found there, e.g. the name of the control. */
  detail: string;
}

/** What the app and the kit can already draw. */
export interface KnownNames {
  controls: readonly string[];
  icons: readonly string[];
}

/** The only place that decides what is not supported. Pages show the gaps that concern them. */
export type FindGaps = (manifest: ManifestDefinition, known: KnownNames) => Gap[];

export const findGaps: FindGaps = notBuilt('findGaps');
