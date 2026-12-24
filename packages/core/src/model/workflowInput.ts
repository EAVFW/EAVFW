import type { AttributeDefinition, IRecord } from '@eavfw/manifest';

import { omit } from '../data/omit';
import type { EntityModel } from './EntityModel';
import type { FormModel, Settings } from './types';

type Values = Record<string, unknown>;

interface Property extends Settings {
  title?: string;
  description?: string;
  type?: string | string[];
  format?: string;
  enum?: unknown[];
  enumNames?: string[];
  oneOf?: Array<{ const: unknown; title?: string }>;
  default?: unknown;
  readOnly?: boolean;
}

/** What the server says about a workflow: a JSON schema, and how its fields are drawn. */
export interface WorkflowMetadata {
  schema?: { required?: string[]; properties?: Record<string, Property> };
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
  { schema = {}, uiSchema = {} }: WorkflowMetadata,
  row: IRecord | null,
): WorkflowInput | null {
  const { properties = {}, required = [] } = schema;
  const entries = Object.entries(properties);
  if (entries.length === 0) return null;
  const fields = entries
    .filter(([name]) => uiSchema[name]?.['ui:widget'] !== 'hidden')
    .map(([name, property]) => {
      const settings = {
        required: required.includes(name),
        readonly: property.readOnly,
        control: getWidget(uiSchema[name]),
      };
      return model.field(name, toAttribute(name, property, uiSchema[name]), settings);
    });
  const start = entries.map(([name, property]): [string, unknown] => {
    const given = row?.[name] ?? property.default;
    return [name, given === undefined ? null : toFieldValue(property, given)];
  });
  return {
    form: toForm(fields),
    defaults: Object.fromEntries(start),
    toPayload: (values) =>
      Object.fromEntries(
        entries
          .map(([name, property]) => [name, toWorkflowValue(property, values[name])] as const)
          .filter(([, value]) => value !== null && value !== undefined && value !== ''),
      ),
  };
}

const toForm = (
  fields: FormModel['tabs'][0]['columns'][0]['sections'][0]['fields'],
): FormModel => ({
  name: null,
  tabs: [
    {
      key: 'input',
      title: '',
      visibleOnCreate: true,
      settings: {},
      columns: [{ key: 'input', sections: [{ key: 'input', fields, related: [], settings: {} }] }],
    },
  ],
  ribbon: undefined,
  buttons: { save: null, cancel: null },
  settings: {},
});

function toAttribute(name: string, property: Property, ui: Settings = {}): AttributeDefinition {
  const { title, description } = property;
  const limits = omit(property, 'enum', 'oneOf', 'type', 'default');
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
  const { type, format } = property;
  const name = Array.isArray(type) ? type.find((one) => one !== 'null') : type;
  if (name === 'number') return 'decimal';
  if (name !== 'string') return name ?? 'string';
  if (format === 'date') return 'date';
  if (format === 'date-time') return 'datetime';
  return ui['ui:widget'] === 'textarea' ? 'multilinetext' : 'string';
}

/** Whether there is a field for the property without a widget of its own. */
export const isKnownProperty = (property: Property): boolean =>
  ['choice', 'decimal', 'integer', 'boolean', 'string', 'date', 'datetime'].includes(
    getType(property, {}),
  );

/** Those a form on the web has by itself. Any other is a control of the app. */
const STANDARD_WIDGETS =
  /^(textarea|text|password|email|uri|date|date-?time|time|updown|range|radio|select|checkbox|hidden)$/i;

export function getWidget(ui: Settings = {}): string | undefined {
  const widget = ui['ui:widget'];
  return typeof widget === 'string' && !STANDARD_WIDGETS.test(widget) ? widget : undefined;
}

const getChoices = (property: Property): Array<{ value: unknown; label: string }> | null =>
  property.enum?.map((value, at) => ({
    value,
    label: property.enumNames?.[at] ?? String(value),
  })) ??
  property.oneOf?.map((one) => ({ value: one.const, label: one.title ?? String(one.const) })) ??
  null;

/** A choice in a form is a number, and in a schema anything. Its place among them stands for it. */
const getOptions = (property: Property): Record<string, number> | undefined => {
  const choices = getChoices(property);
  return choices ? Object.fromEntries(choices.map(({ label }, at) => [label, at])) : undefined;
};

function toFieldValue(property: Property, value: unknown): unknown {
  const choices = getChoices(property);
  if (!choices) return value;
  const at = choices.findIndex((choice) => choice.value === value);
  return at < 0 ? null : at;
}

const toWorkflowValue = (property: Property, value: unknown): unknown => {
  const choices = getChoices(property);
  return choices && typeof value === 'number' ? choices[value]?.value : value;
};
