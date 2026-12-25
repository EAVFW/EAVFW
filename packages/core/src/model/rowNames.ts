import type { EntityDefinition } from '@eavfw/manifest';

import { getTypeInfo } from './EntityModel';
import type { EntityModel } from './EntityModel';

/** Whether a name in the values of a record holds rows of another entity, or ids of such rows. */
export const isRowsName = (model: EntityModel, entity: EntityDefinition, name: string): boolean => {
  const field = model.findField(entity, name);
  return !field || field.kind === 'choices';
};

/** The collections that rows under these names are kept in. */
export function getRowCollections(
  model: EntityModel,
  entity: EntityDefinition,
  names: string[],
): string[] {
  const collections = names.flatMap((name) => {
    const rowsName = name.replace('@deleted', '');
    const field = model.findField(entity, rowsName);
    if (field?.kind === 'choices') {
      const { logicalName } = getTypeInfo(field.attribute).props;
      return model.get(String(logicalName)).collectionSchemaName;
    }
    const isKept = (collection: string) => collection.toLowerCase() === rowsName;
    return model.entities.map((other) => other.collectionSchemaName).filter(isKept);
  });
  return [...new Set(collections)];
}
