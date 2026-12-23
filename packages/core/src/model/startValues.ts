import type { EntityDefinition } from '@eavfw/manifest';

import type { EntityModel } from './EntityModel';
import type { FieldModel } from './types';

/** Attributes named in the address, as text, e.g. the parent of a new record. */
export function readAddressValues(
  model: EntityModel,
  entity: EntityDefinition,
  getParam: (name: string) => string | null,
): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, attribute] of Object.entries(model.attributes(entity))) {
    if (attribute.isPrimaryKey || attribute.isRowVersion) continue;
    const text = getParam(attribute.logicalName);
    if (text !== null && toFieldValue(model.field(key, attribute), text) !== undefined) {
      values[attribute.logicalName] = text;
    }
  }
  return values;
}

/** Undefined when the text cannot be a value for the field. */
function toFieldValue(field: FieldModel, text: string): unknown {
  switch (field.kind) {
    case 'integer':
    case 'decimal':
    case 'choice':
      return text.trim() === '' || Number.isNaN(Number(text)) ? undefined : Number(text);
    case 'boolean':
      return { true: true, false: false }[text.toLowerCase()];
    case 'unsupported':
      return undefined;
    default:
      return text;
  }
}

/** What a new record starts with: the attributes' defaults, then what the address says. */
export function getStartValues(
  model: EntityModel,
  entity: EntityDefinition,
  address: Record<string, string>,
): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const [key, attribute] of Object.entries(model.attributes(entity))) {
    const name = attribute.logicalName;
    if (attribute.default !== undefined) values[name] = attribute.default;
    if (address[name] !== undefined) {
      values[name] = toFieldValue(model.field(key, attribute), address[name]);
    }
  }
  return values;
}
