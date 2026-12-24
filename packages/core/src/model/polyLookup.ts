import type { AttributeDefinition, EntityDefinition, IRecord } from '@eavfw/manifest';

import { getNavigationName, getTypeInfo } from './EntityModel';
import type { EntityModel } from './EntityModel';
import { readPath } from './readPath';
import type { FieldModel } from './types';

/**
 * Where a polymorphic lookup keeps what it points at:
 * - `inline`: in a lookup for each kind on the record itself.
 * - `split`: in a table for each kind, with a row that points at both records.
 * - `between`: in a record of its own that has a lookup for each kind.
 */
export type PolyStorage = 'inline' | 'split' | 'between';

export function getPolyStorage(attribute: AttributeDefinition): PolyStorage {
  const { split, inline } = getTypeInfo(attribute).props;
  if (split) return 'split';
  return inline ? 'inline' : 'between';
}

/** The entity's own lookup to one kind of record, with the way to it in its name. */
function findLookup(
  model: EntityModel,
  entity: EntityDefinition | undefined,
  referenceType: string,
  way = '',
): FieldModel[] {
  const wanted = model.find(referenceType)?.logicalName;
  if (!entity || !wanted) return [];
  const found = Object.entries(model.attributes(entity))
    .filter(([, attribute]) => getTypeInfo(attribute).name === 'lookup')
    .map(([key, attribute]) => model.field(key, attribute))
    .find(({ lookupEntity }) => lookupEntity === wanted);
  return found ? [{ ...found, logicalName: `${way}${found.logicalName}` }] : [];
}

/** The lookups behind a polymorphic lookup, one for each kind of record. */
export function getTargets(model: EntityModel, attribute: AttributeDefinition): FieldModel[] {
  const { props } = getTypeInfo(attribute);
  const kinds = (props.referenceTypes as string[] | undefined) ?? [];
  const owner = model.entities.find(({ attributes }) =>
    Object.values(attributes).includes(attribute),
  );
  const storage = getPolyStorage(attribute);
  return kinds.flatMap((kind) => {
    if (storage === 'inline') return findLookup(model, owner, kind);
    if (storage === 'between') {
      const between = model.find(String(props.referenceType));
      return findLookup(model, between, kind, `${getNavigationName(attribute.logicalName)}/`);
    }
    const name = `${owner?.logicalName}${model.find(kind)?.logicalName}reference`;
    return findLookup(model, model.find(name), kind, `${name}s/0/`);
  });
}

/** The lookup that is filled in on a record, if any. */
export const findFilledTarget = (field: FieldModel, record: object): FieldModel | undefined =>
  field.targets.find(({ logicalName }) => readPath(record, logicalName));

export interface PointsAt {
  /** The kind of record. */
  entityName: string;
  id: string;
  record: IRecord | undefined;
}

/** The record a lookup of either kind points at. */
export function getPointedAt(field: FieldModel, record: object): PointsAt | null {
  const lookup = field.kind === 'polylookup' ? findFilledTarget(field, record) : field;
  const id = lookup?.lookupEntity && readPath(record, lookup.logicalName);
  if (!lookup?.lookupEntity || !id) return null;
  const related = readPath(record, getNavigationName(lookup.logicalName));
  return {
    entityName: lookup.lookupEntity,
    id: String(id),
    record: related as IRecord | undefined,
  };
}

/** False when the value is in rows of another table, which a list cannot be sorted by. */
export const isStored = ({ kind, attribute }: FieldModel): boolean =>
  kind !== 'polylookup' || getPolyStorage(attribute) !== 'split';
