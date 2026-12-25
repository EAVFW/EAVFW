import type { ManifestDefinition } from '@eavfw/manifest';

import { place } from './defineEntity';
import type { EntityEntry, Settings } from './defineEntity';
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

/** An entity with more in the form `Main`. Its columns come in place of the ones it had. */
export const withForm = (change: Settings) => (entity: EntityEntry) => ({
  ...entity,
  forms: { ...entity.forms, Main: { ...entity.forms?.Main, ...change } },
});

/** An entity with more in the view `All`. */
export const withView = (change: Settings) => (entity: EntityEntry) => ({
  ...entity,
  views: { ...entity.views, All: { ...entity.views?.All, ...change } },
});

type Field = [attribute: Settings, column?: Settings];

/** An entity with other fields on the first tab of `Main`, after its name. */
export const withFields =
  (fields: Field[], form: Settings = {}) =>
  (entity: EntityEntry) => {
    const own = fields.map(([attribute]) => [attribute.displayName, attribute]);
    const placed = fields.map(([{ displayName }, column]) => [
      displayName,
      { ...place('GENERAL'), ...column },
    ]);
    const columns = { Name: place('GENERAL'), ...Object.fromEntries(placed) };
    const attributes = { ...entity.attributes, ...Object.fromEntries(own) };
    return withForm({ ...form, columns })({ ...entity, attributes } as EntityEntry);
  };
