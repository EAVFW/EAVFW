import type { FieldKind, FieldModel, Settings } from '../model/types';

const KINDS: Record<string, FieldKind> = {
  string: 'text',
  integer: 'integer',
  number: 'decimal',
  boolean: 'boolean',
};

export interface SchemaField {
  field: FieldModel;
  /** The number of the option for a value, or the value itself when there are no options. */
  toShown: (value: unknown) => unknown;
  toStored: (shown: unknown) => unknown;
}

/** The kinds of schema that are one value. */
export const isKnownSchema = (schema: unknown): boolean =>
  String((schema as Settings | undefined)?.type ?? '') in KINDS;

/**
 * A field that the form describes with a JSON schema instead of the attribute.
 *
 * @returns Null when the form has no schema for it, or one that is more than a value.
 */
export function readSchema(field: FieldModel): SchemaField | null {
  const schema = field.settings.schema as Settings | undefined;
  if (!schema || !isKnownSchema(schema)) return null;
  const { title, description, enumNames } = schema;
  const choices = Array.isArray(schema.enum) ? (schema.enum as unknown[]) : null;
  const names = Array.isArray(enumNames) ? (enumNames as unknown[]) : [];
  const widget = (field.settings.uiSchema as Settings | undefined)?.['ui:widget'];
  const kind = widget === 'textarea' ? 'multiline' : KINDS[String(schema.type)];
  return {
    toShown: (value) => (choices ? findIndex(choices, value) : value),
    toStored: (shown) => (choices ? (choices[Number(shown ?? -1)] ?? null) : shown),
    field: {
      ...field,
      kind: choices ? 'choice' : kind,
      format: undefined,
      label: typeof title === 'string' ? title : field.label,
      description: typeof description === 'string' ? description : field.description,
      options: (choices ?? []).map((choice, value) => ({
        value,
        label: String(names[value] ?? choice),
      })),
    },
  };
}

const findIndex = (choices: unknown[], value: unknown): number | null => {
  const index = choices.indexOf(value);
  return index < 0 ? null : index;
};
