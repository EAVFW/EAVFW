import type { ManifestDefinition } from '@eavfw/manifest';

export type Settings = Record<string, unknown>;
export type EntityEntry = ManifestDefinition['entities'][string];

const toName = (key: string): string => key.replace(/\s/g, '');

/** An attribute as the build of a manifest leaves it: its type is an object, its names filled in. */
export const attribute = (key: string, type: string | Settings, more: Settings = {}): Settings => ({
  displayName: key,
  schemaName: toName(key),
  logicalName: toName(key).toLowerCase(),
  type: typeof type === 'string' ? { type } : type,
  ...more,
});

/** A lookup, with the names of the table it points at. */
export const lookup = (key: string, referenceType: string, more: Settings = {}): Settings => {
  const name = toName(key);
  const foreignKey = {
    principalTable: toName(referenceType).toLowerCase(),
    principalColumn: 'id',
    principalNameColumn: 'name',
    name: name.toLowerCase(),
  };
  const type = { type: 'lookup', referenceType, foreignKey, ...more };
  return attribute(key, type, { schemaName: `${name}Id`, logicalName: `${name.toLowerCase()}id` });
};

/** `['Status', { type: 'choice' }]` and so on, under their display names. */
export const attributes = (...list: Settings[]): Record<string, Settings> =>
  Object.fromEntries(list.map((entry) => [String(entry.displayName), entry]));

const system = attributes(
  attribute('Id', 'guid', { isPrimaryKey: true }),
  attribute('Modified On', { type: 'datetime', required: true }),
  attribute('Created On', { type: 'datetime', required: true }),
  lookup('Owner', 'Employee', { required: true }),
  lookup('Modified By', 'Employee', { required: true }),
  lookup('Created By', 'Employee', { required: true }),
  attribute('Row Version', 'binary', { isRowVersion: true }),
);

export const nameOf = (settings: Settings = {}): Settings =>
  attribute('Name', { type: 'string', ...settings }, { isPrimaryField: true });

/** An entity with a name, the fields every entity has, and a place in the navigation. */
export function defineEntity(key: string, pluralName: string, settings: Settings): EntityEntry {
  const { attributes: own, ...more } = settings;
  const entity = {
    logicalName: toName(key).toLowerCase(),
    schemaName: toName(key),
    collectionSchemaName: toName(pluralName),
    displayName: key,
    pluralName,
    sitemap: { app: 'Workshop', area: 'Shop', group: 'Work' },
    attributes: { Name: nameOf(), ...(own as Settings), ...system },
    ...more,
  };
  return entity as unknown as EntityEntry;
}

/** Where a field or a list sits on a form. */
export const place = (tab: string, column = 'LEFT', section = 'MAIN'): Settings => ({
  tab,
  column,
  section,
});

export const tab = (title: string, ...columns: string[]): Settings => ({
  title,
  columns: Object.fromEntries(columns.map((column) => [column, { sections: { MAIN: {} } }])),
});
