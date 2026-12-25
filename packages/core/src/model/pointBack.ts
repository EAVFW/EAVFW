import type { EntityDefinition } from '@eavfw/manifest';

import type { EntityModel } from './EntityModel';
import { getPolyStorage, isStored } from './polyLookup';
import type { FieldModel, PointBack } from './types';

/** How the records with a lookup are found from what it points at. Null when it cannot. */
export function getPointBack(
  model: EntityModel,
  entity: EntityDefinition,
  field: FieldModel,
): PointBack | null {
  const { logicalName, kind, targets } = field;
  if (kind === 'lookup') return byName(logicalName);
  const names = [entity, entity.TPT ? model.get(entity.TPT) : entity].map((e) => e.logicalName);
  const target = targets.find(({ lookupEntity }) => names.includes(lookupEntity ?? ''));
  if (!target) return null;
  switch (getPolyStorage(field.attribute)) {
    case 'inline':
      return byName(target.logicalName);
    case 'between':
      return { ...byName(target.logicalName), getStartValues: (id) => ({ [logicalName]: id }) };
    case 'split': {
      return {
        getFilter: (id) => getIdFilter(field, target, id),
        // The server makes the row from the kind and the id.
        getStartValues: (id) => ({ [logicalName]: `${target.lookupEntity}:${id}` }),
      };
    }
  }
}

/**
 * OData for the records with a lookup that points at an id.
 *
 * @param target - The field itself, or one of `targets` for a lookup at several kinds of record.
 */
export function getIdFilter(field: FieldModel, target: FieldModel, id: string): string {
  if (isStored(field)) return `${target.logicalName} eq ${id}`;
  const [rows, , name] = target.logicalName.split('/');
  return `${rows}/any(ref: ref/${name} eq ${id})`;
}

const byName = (name: string): PointBack => ({
  getFilter: (id) => `${name} eq ${id}`,
  getStartValues: (id) => ({ [name]: id }),
});
