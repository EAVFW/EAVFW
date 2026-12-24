import type { EntityDefinition } from '@eavfw/manifest';

import { getNavigationName, localize } from './EntityModel';
import type { EntityModel } from './EntityModel';
import type { FieldKind, FieldModel, Settings } from './types';

/** Kinds whose value fits in a cell. */
export const canBeListed = (kind: FieldKind): boolean =>
  !['unsupported', 'choices', 'file'].includes(kind);

/**
 * The field of a column in a view.
 *
 * @param key - An attribute, or the way to one through lookups: `Customer/City`.
 */
export function findColumnField(
  model: EntityModel,
  entity: EntityDefinition,
  key: string,
  settings: Settings = {},
): FieldModel | undefined {
  const own = model.attributes(entity)[key];
  if (own) return model.field(key, own, settings);
  const [first, ...rest] = key.split('/');
  const lookup = model.attributes(entity)[first];
  if (!lookup || rest.length === 0) return undefined;
  const { logicalName, lookupEntity } = model.field(first, lookup);
  if (!lookupEntity) return undefined;
  const found = findColumnField(model, model.get(lookupEntity), rest.join('/'), settings);
  return found && moveBehind(getNavigationName(logicalName), nameByTarget(model, found, settings));
}

/** The same field as it is reached from another record. */
const moveBehind = (way: string, field: FieldModel): FieldModel => ({
  ...field,
  logicalName: `${way}/${field.logicalName}`,
  targets: field.targets.map((target) => moveBehind(way, target)),
});

/** A lookup on another record is named after what it points at, unless the view has a name. */
function nameByTarget(model: EntityModel, field: FieldModel, settings: Settings): FieldModel {
  if (!field.lookupEntity || localize(settings, 'displayName', model.locale)) return field;
  return { ...field, label: model.title(model.get(field.lookupEntity)) };
}
