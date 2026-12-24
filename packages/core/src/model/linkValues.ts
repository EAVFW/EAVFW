import type { EntityModel } from './EntityModel';

/**
 * What a new record of an entity starts with to point at another one, by logical name. Empty when
 * it has no lookup of that kind.
 */
export function getLinkValues(
  model: EntityModel,
  entityName: string,
  to: { entityName: string; recordId: string },
): Record<string, string> {
  const entity = model.find(entityName);
  if (!entity) return {};
  const target = model.get(to.entityName).logicalName;
  const lookups = Object.entries(model.attributes(entity))
    .map(([key, attribute]) => model.field(key, attribute))
    .filter((field) => field.lookupEntity === target);
  return Object.fromEntries(lookups.map(({ logicalName }) => [logicalName, to.recordId]));
}
