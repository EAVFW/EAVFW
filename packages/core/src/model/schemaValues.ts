import { isObject } from '../data/objects';
import { isEmpty } from '../data/values';
import type { Values } from '../data/values';
import { getChoices, getInnerUi, getParts, getWidget } from './schemaProperties';
import type { Property } from './schemaProperties';
import type { Settings } from './types';

/** Whether nothing is filled in, neither here nor further in. */
export const isBlank = (value: unknown): boolean => {
  if (Array.isArray(value)) return value.length === 0;
  return isObject(value) ? Object.values(value).every(isBlank) : isEmpty(value);
};

/** A choice in a form is a number, and in a schema anything. Its place among them stands for it. */
export function toFieldValue(
  property: Property,
  ui: Settings | undefined,
  given: unknown,
): unknown {
  const value = given ?? property.default ?? null;
  const parts = getWidget(ui) ? null : getParts(property);
  if (parts?.isList) {
    const itemUi = getInnerUi(ui, 'items');
    const items = Array.isArray(value) ? value : [];
    return items.map((item) => toFieldValues(parts.inner, itemUi, item));
  }
  if (parts) {
    const values = toFieldValues(parts.inner, ui, value);
    return isBlank(values) ? null : values;
  }
  const choices = getChoices(property);
  if (!choices) return value;
  const at = choices.findIndex((choice) => choice.value === value);
  return at < 0 ? null : at;
}

/** What an object starts with. What is not in the schema is left out. */
export function toFieldValues(
  { properties = {} }: Property,
  ui: Settings | undefined,
  given: unknown,
): Values {
  const values = isObject(given) ? given : {};
  return Object.fromEntries(
    Object.entries(properties).map(([name, property]) => [
      name,
      toFieldValue(property, getInnerUi(ui, name), values[name]),
    ]),
  );
}

/** The other way. Null when there is nothing to send. */
export function toWorkflowValue(
  property: Property,
  ui: Settings | undefined,
  value: unknown,
): unknown {
  const parts = getWidget(ui) ? null : getParts(property);
  if (parts?.isList) {
    const itemUi = getInnerUi(ui, 'items');
    const items = Array.isArray(value) ? value : [];
    return items.map((item) => toWorkflowValues(parts.inner, itemUi, item));
  }
  if (parts) return isBlank(value) ? null : toWorkflowValues(parts.inner, ui, value);
  const choices = getChoices(property);
  return choices && typeof value === 'number' ? choices[value]?.value : value;
}

export function toWorkflowValues(
  { properties = {} }: Property,
  ui: Settings | undefined,
  given: unknown,
): Values {
  const values = isObject(given) ? given : {};
  return Object.fromEntries(
    Object.entries(properties)
      .map(([name, property]) => {
        const value = toWorkflowValue(property, getInnerUi(ui, name), values[name]);
        return [name, value] as const;
      })
      .filter(([, value]) => !isEmpty(value)),
  );
}
