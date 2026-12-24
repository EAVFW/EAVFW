import type { EntityDefinition } from '@eavfw/manifest';

import type { EntityModel } from './EntityModel';
import { getPolyStorage } from './polyLookup';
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
      const [rows, , name] = target.logicalName.split('/');
      return {
        getFilter: (id) => `${rows}/any(ref: ref/${name} eq ${id})`,
        // The server makes the row from the kind and the id.
        getStartValues: (id) => ({ [logicalName]: `${target.lookupEntity}:${id}` }),
      };
    }
  }
}

const byName = (name: string): PointBack => ({
  getFilter: (id) => `${name} eq ${id}`,
  getStartValues: (id) => ({ [name]: id }),
});
