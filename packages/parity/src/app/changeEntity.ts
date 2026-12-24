import type { ManifestDefinition } from '@eavfw/manifest';

import type { EntityEntry } from './defineEntity';
import { manifest } from './manifest';

type Change = (entity: EntityEntry) => object;

/** The workshop with some of its entities made different, by their key in the manifest. */
export const changeEntities = (changes: Record<string, Change>): ManifestDefinition => ({
  ...manifest,
  entities: Object.fromEntries(
    Object.entries(manifest.entities).map(([key, entity]) => [
      key,
      (changes[key]?.(entity) as EntityEntry | undefined) ?? entity,
    ]),
  ),
});

export const changeEntity = (key: string, change: Change): ManifestDefinition =>
  changeEntities({ [key]: change });
