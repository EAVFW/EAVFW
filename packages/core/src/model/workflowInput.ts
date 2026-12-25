import type { AttributeDefinition, IRecord } from '@eavfw/manifest';

import { omit } from '../data/objects';
import type { Values } from '../data/values';
import type { EntityModel } from './EntityModel';
import { oneSection, oneTab } from './oneTab';
import {
  getChoices,
  getInnerUi,
  getParts,
  getTypeName,
  getWidget,
  readProperties,
} from './schemaProperties';
import type { ObjectSchema, Property } from './schemaProperties';
import { toFieldValues, toWorkflowValues } from './schemaValues';
import type { FieldModel, FormModel, Settings } from './types';

/** What the server says about a workflow: a JSON schema, and how its fields are drawn. */
export interface WorkflowMetadata {
  schema?: ObjectSchema;
  uiSchema?: Record<string, Settings | undefined>;
}

/** What a workflow must know before it starts, as a form. */
export interface WorkflowInput {
  /** For `useRecordForm`, together with `defaults`. */
  form: FormModel;
  defaults: Values;
  /** The values of the form as the workflow wants them. */
  toPayload: (values: Values) => Values;
}

/**
 * @param row - Gives the values its attributes have in common with the workflow.
 * @returns Null when the workflow asks for nothing.
 */
export function readWorkflowInput(
  model: EntityModel,
  { schema = {}, uiSchema }: WorkflowMetadata,
  row: IRecord | null,
): WorkflowInput | null {
  const all: Property = { required: schema.required, properties: readProperties(schema) };
  if (Object.keys(all.properties ?? {}).length === 0) return null;
  return {
    form: oneTab('', [oneSection('default', getFieldsOf(model, all, uiSchema, false))]),
    defaults: toFieldValues(all, uiSchema, row),
    toPayload: (values) => toWorkflowValues(all, uiSchema, values),
  };
}

const getFieldsOf = (
  model: EntityModel,
  { properties = {}, required = [] }: Property,
  uiSchema: Settings = {},
  isReadOnly: boolean,
): FieldModel[] =>
  Object.entries(properties)
    .filter(([name]) => getInnerUi(uiSchema, name)?.['ui:widget'] !== 'hidden')
    .map(([name, property]) => {
      const ui = getInnerUi(uiSchema, name);
      const control = getWidget(ui);
      const readonly = isReadOnly || property.readOnly;
      const settings = { required: required.includes(name), readonly, control };
      const field = model.field(name, toAttribute(name, property, ui), settings);
      const parts = control ? null : getParts(property);
      if (!parts) return field;
      const { isList, inner } = parts;
      return {
        ...field,
        kind: isList ? 'list' : 'group',
        parts: getFieldsOf(model, inner, isList ? getInnerUi(ui, 'items') : ui, field.readOnly),
      };
    });

function toAttribute(name: string, property: Property, ui: Settings = {}): AttributeDefinition {
  const { title, description } = property;
  const limits = omit(property, 'enum', 'oneOf', 'type', 'default', 'properties', 'items');
  return {
    logicalName: name,
    schemaName: name,
    displayName: title ?? name,
    description,
    type: { ...limits, type: getType(property, ui), options: getOptions(property) },
  } as unknown as AttributeDefinition;
}

/** The name the manifest uses for the type. */
function getType(property: Property, ui: Settings): string {
  if (getChoices(property)) return 'choice';
  const name = getTypeName(property);
  if (name === 'number') return 'decimal';
  if (name !== 'string') return name ?? 'string';
  if (property.format === 'date') return 'date';
  if (property.format === 'date-time') return 'datetime';
  return ui['ui:widget'] === 'textarea' ? 'multilinetext' : 'string';
}

const KNOWN_TYPES = ['choice', 'decimal', 'integer', 'boolean', 'string', 'date', 'datetime'];

/** Whether there is a field for one value of the property without a widget of its own. */
export const isKnownProperty = (property: Property): boolean =>
  KNOWN_TYPES.includes(getType(property, {}));

const getOptions = (property: Property): Record<string, number> | undefined => {
  const choices = getChoices(property);
  return choices ? Object.fromEntries(choices.map(({ label }, at) => [label, at])) : undefined;
};
