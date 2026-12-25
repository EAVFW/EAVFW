import type { ManifestDefinition } from '@eavfw/manifest';

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const objects = (value: unknown): Array<[string, Json]> =>
  Object.entries(isObject(value) ? value : {}).filter((entry): entry is [string, Json] =>
    isObject(entry[1]),
  );
const typeName = ({ type }: Json): string =>
  String(isObject(type) ? type.type : (type ?? 'string')).toLowerCase();
const toSchemaName = (name: string): string => name.replace(/[^\p{L}\p{N}_]/gu, '');

const system = (type: unknown, rest: Json = {}): Json => ({ type, readonly: true, ...rest });
/** In a project they are written once, and merged into every entity. */
const COMMON: Json = {
  Id: { type: 'guid', isPrimaryKey: true },
  'Created On': system('datetime'),
  'Modified On': system('datetime'),
  'Row Version': system('binary', { isRowVersion: true }),
};

function completeAttribute(key: string, attribute: Json): Json {
  const isLookup = typeName(attribute) === 'lookup';
  const schemaName = attribute.schemaName ?? `${toSchemaName(key)}${isLookup ? 'Id' : ''}`;
  return {
    displayName: key,
    schemaName,
    logicalName: String(schemaName).toLowerCase(),
    ...attribute,
  };
}

/** Every attribute of the entity, one after the other. */
function makeForm(names: string[]): Json {
  const place = { tab: 'GENERAL', column: 'FIRST', section: 'MAIN' };
  return {
    type: 'Main',
    name: 'Main',
    layout: {
      tabs: { GENERAL: { title: 'General', columns: { FIRST: { sections: { MAIN: {} } } } } },
    },
    columns: Object.fromEntries(names.map((name) => [name, place])),
  };
}

function completeEntity(key: string, entity: Json, app: string, order: number): Json {
  const own = objects(entity.attributes);
  const attributes = [
    ...own,
    ...objects(COMMON).filter(([name]) => !own.some(([n]) => n === name)),
  ];
  const schemaName = String(entity.schemaName ?? toSchemaName(key));
  const pluralName = String(entity.pluralName ?? `${key}s`);
  const ownNames = own.map(([name]) => name);
  const columns = Object.fromEntries(ownNames.map((name) => [name, {}]));
  return {
    displayName: key,
    pluralName,
    schemaName,
    logicalName: schemaName.toLowerCase(),
    collectionSchemaName: toSchemaName(pluralName),
    sitemap: { app, area: 'Main', group: 'Records', order },
    views: { All: { title: `All ${pluralName.toLowerCase()}`, columns } },
    forms: { Main: makeForm(ownNames) },
    ...entity,
    attributes: Object.fromEntries(
      attributes.map(([name, attribute]) => [name, completeAttribute(name, attribute)]),
    ),
  };
}

/**
 * Fills in what a short manifest leaves out, so it can be shown at once. The names follow the rules
 * of the manifest tool. The tool does more, and it does not make forms and views.
 */
export function completeManifest(json: unknown): ManifestDefinition {
  if (!isObject(json)) throw new Error('A manifest is an object');
  const entities = objects(json.entities);
  if (entities.length === 0) throw new Error('The manifest needs at least one entity');
  for (const [name, entity] of entities) checkLookups(name, entity, entities);
  const apps = objects(json.apps).length > 0 ? json.apps : { App: { title: 'App' } };
  const [app] = Object.keys(apps as Json);
  return {
    ...json,
    apps,
    entities: Object.fromEntries(
      entities.map(([key, entity], index) => [key, completeEntity(key, entity, app, index)]),
    ),
  } as unknown as ManifestDefinition;
}

function checkLookups(entityName: string, { attributes }: Json, entities: Array<[string, Json]>) {
  for (const [name, attribute] of objects(attributes)) {
    if (typeName(attribute) !== 'lookup') continue;
    const target = (attribute.type as Json).referenceType;
    if (!entities.some(([key]) => key === target)) {
      throw new Error(`${entityName}: ${name} points at ${String(target)}, which is not an entity`);
    }
  }
}
