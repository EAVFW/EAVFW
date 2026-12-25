import { isEmpty } from '../data/values';
import type { Values } from '../data/values';
import type { FieldModel } from '../model/types';

export interface FieldChange {
  field: FieldModel;
  value: unknown;
}

const isNothing = (value: unknown): boolean => isEmpty(value) || value === false;

const getDependants = (fields: FieldModel[], { key }: FieldModel): FieldModel[] =>
  fields.filter((field) => field.key !== key && field.settings.dependant === key);

/** Turning one of a `radio_group` on turns the others off. */
const getOthersInGroup = (fields: FieldModel[], { key, settings }: FieldModel): FieldModel[] =>
  settings.radio_group
    ? fields.filter((f) => f.key !== key && f.settings.radio_group === settings.radio_group)
    : [];

/** What else changes when a field does. */
export function findLinkedChanges(
  fields: FieldModel[],
  { field, value }: FieldChange,
): FieldChange[] {
  const turnedOff =
    value === true
      ? getOthersInGroup(fields, field).map((other) => ({ field: other, value: false }))
      : [];
  const emptied = isNothing(value)
    ? getDependants(fields, field).map((dependant) => ({ field: dependant, value: null }))
    : [];
  const rest = fields.filter((other) => other.key !== field.key);
  return [...turnedOff, ...emptied].flatMap((change) => [
    change,
    ...findLinkedChanges(rest, change),
  ]);
}

/** A field that depends on a yes or no is shown while that is yes. */
export function isWantedByParent(
  { settings }: FieldModel,
  fields: FieldModel[],
  values: Values,
): boolean {
  const parent = fields.find(({ key }) => key === settings.dependant);
  return parent?.kind !== 'boolean' || values[parent.logicalName] === true;
}

/** Fields that depend on another in the same section come right after it. */
export function placeAfterParents(fields: FieldModel[]): FieldModel[] {
  const hasParent = ({ settings }: FieldModel) =>
    fields.some(({ key }) => key === settings.dependant);
  const withDependants = (field: FieldModel): FieldModel[] => [
    field,
    ...getDependants(fields, field).flatMap(withDependants),
  ];
  const placed = fields.filter((field) => !hasParent(field)).flatMap(withDependants);
  return placed.length === fields.length ? placed : fields;
}
