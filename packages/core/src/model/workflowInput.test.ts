import { expect, it } from 'vitest';

import { EntityModel } from './EntityModel';
import { getFields } from './formModel';
import { testManifest } from './testManifest';
import { readWorkflowInput } from './workflowInput';
import type { WorkflowMetadata } from './workflowInput';

const model = new EntityModel(testManifest, '1033');
const metadata: WorkflowMetadata = {
  schema: {
    required: ['name'],
    properties: {
      name: { type: 'string', title: 'Title', description: 'What it is called' },
      copies: { type: ['null', 'integer'], default: 1 },
      price: { type: 'number' },
      isUrgent: { type: 'boolean' },
      day: { type: 'string', format: 'date' },
      size: { type: 'string', enum: ['s', 'l'], enumNames: ['Small', 'Large'] },
      way: { oneOf: [{ const: 7, title: 'By post' }] },
      text: { type: 'string' },
      sender: { type: 'string', default: 'office' },
      place: { type: 'object' },
    },
  },
  uiSchema: {
    text: { 'ui:widget': 'textarea' },
    sender: { 'ui:widget': 'hidden' },
    place: { 'ui:widget': 'MapPicker' },
  },
};
const read = (row: Parameters<typeof readWorkflowInput>[2] = null) => {
  const input = readWorkflowInput(model, metadata, row);
  if (!input) throw new Error('It asks for something');
  return input;
};

it('asks for nothing when the workflow needs nothing', () => {
  expect(readWorkflowInput(model, {}, null)).toBeNull();
  expect(readWorkflowInput(model, { schema: { properties: {} } }, null)).toBeNull();
});

it('makes a field of each property', () => {
  const fields = getFields(read().form.tabs);
  expect(fields.map(({ logicalName, kind }) => `${logicalName}: ${kind}`)).toEqual([
    'name: text',
    'copies: integer',
    'price: decimal',
    'isUrgent: boolean',
    'day: date',
    'size: choice',
    'way: choice',
    'text: multiline',
    'place: unsupported',
  ]);
  expect(fields[0]).toMatchObject({
    label: 'Title',
    description: 'What it is called',
    required: true,
  });
  expect(fields.at(-1)?.control).toBe('MapPicker');
});

it('starts with what the row and the schema say, and gives the workflow its own values', () => {
  const { defaults, toPayload } = read({ id: 'r', name: 'Lamp', size: 'l', other: 'x' });
  expect(defaults).toMatchObject({ name: 'Lamp', copies: 1, size: 1, price: null });
  expect(defaults).not.toHaveProperty('other');
  expect(toPayload({ ...defaults, way: 0, text: '', unknown: 1 })).toEqual({
    name: 'Lamp',
    copies: 1,
    size: 'l',
    way: 7,
    sender: 'office',
  });
});
