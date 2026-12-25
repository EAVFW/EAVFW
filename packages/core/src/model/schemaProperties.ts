import { isObject, omit } from '../data/objects';
import type { Settings } from './types';

/** One property of a JSON schema, as far as a form can show it. */
export interface Property extends Settings {
  $ref?: string;
  title?: string;
  description?: string;
  type?: string | string[];
  format?: string;
  enum?: unknown[];
  enumNames?: string[];
  oneOf?: Property[];
  anyOf?: Property[];
  allOf?: Property[];
  const?: unknown;
  default?: unknown;
  readOnly?: boolean;
  required?: string[];
  properties?: Record<string, Property>;
  items?: Property;
}

export interface ObjectSchema {
  required?: string[];
  properties?: Record<string, Property>;
  /** What `$ref` points at. */
  definitions?: Record<string, Property>;
  $defs?: Record<string, Property>;
}

/** Those a form on the web has by itself. Any other is a control of the app. */
const STANDARD_WIDGETS =
  /^(textarea|text|password|email|uri|date|date-?time|time|updown|range|radio|select|checkbox|hidden)$/i;

export function getWidget(ui: Settings = {}): string | undefined {
  const widget = ui['ui:widget'];
  return typeof widget === 'string' && !STANDARD_WIDGETS.test(widget) ? widget : undefined;
}

/** What the schema says about how the parts of a property are drawn. */
export const getInnerUi = (ui: Settings | undefined, name: string): Settings | undefined => {
  const inner = ui?.[name];
  return isObject(inner) ? inner : undefined;
};

const isNull = ({ type }: Property): boolean => type === 'null';

/** The only thing it can be, besides nothing. */
const getOnlyChoice = ({ allOf, oneOf, anyOf }: Property): Property | null => {
  const choices = (allOf ?? oneOf ?? anyOf ?? []).filter((one) => !isNull(one));
  return choices.length === 1 && !('const' in choices[0]) ? choices[0] : null;
};

/**
 * The properties of a schema, with what they point at put in their place. One that points at what it
 * is inside of is left as it is, since it has no end.
 */
export const readProperties = (schema: ObjectSchema): Record<string, Property> =>
  resolveAll(schema.properties, { ...schema.definitions, ...schema.$defs }, []);

type Definitions = Record<string, Property>;

const resolveAll = (
  properties: Record<string, Property> = {},
  definitions: Definitions,
  outer: string[],
): Record<string, Property> =>
  Object.fromEntries(
    Object.entries(properties).map(([name, property]) => [
      name,
      resolve(property, definitions, outer),
    ]),
  );

function resolve(property: Property, definitions: Definitions, outer: string[]): Property {
  const { $ref, ...own } = property;
  if ($ref) {
    const name = $ref.split('/').at(-1) ?? '';
    const target = definitions[name];
    // Without its type it would be taken for a text.
    if (!target || outer.includes(name)) return { ...own, type: target?.type ?? 'object' };
    return resolve({ ...target, ...own }, definitions, [...outer, name]);
  }
  const only = getOnlyChoice(property);
  if (only) {
    return resolve({ ...only, ...omit(own, 'allOf', 'oneOf', 'anyOf') }, definitions, outer);
  }
  return {
    ...own,
    ...(own.properties && { properties: resolveAll(own.properties, definitions, outer) }),
    ...(own.items && { items: resolve(own.items, definitions, outer) }),
  };
}

/** The type without `null`, which any may be. */
export const getTypeName = ({ type }: Property): string | undefined =>
  Array.isArray(type) ? type.find((one) => one !== 'null') : type;

/** What is filled in as one: an object with properties, or a list of those. */
export function getParts(property: Property): { isList: boolean; inner: Property } | null {
  const type = getTypeName(property);
  const inner = type === 'array' ? property.items : property;
  if (!inner || getTypeName(inner) !== 'object' || !inner.properties) return null;
  if (type !== 'array' && type !== 'object') return null;
  return Object.keys(inner.properties).length > 0 ? { isList: type === 'array', inner } : null;
}

/** What can be chosen, and what each is called. Null when it can be anything. */
export const getChoices = (property: Property): Array<{ value: unknown; label: string }> | null =>
  property.enum?.map((value, at) => ({
    value,
    label: property.enumNames?.[at] ?? String(value),
  })) ??
  property.oneOf?.map((one) => ({ value: one.const, label: one.title ?? String(one.const) })) ??
  null;
