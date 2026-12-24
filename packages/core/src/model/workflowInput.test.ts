import { describe, expect, it } from 'vitest';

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

describe('an object with fields of its own', () => {
  const size = { type: 'string', enum: ['s', 'l'] };
  const readSchema = (
    schema: WorkflowMetadata['schema'],
    uiSchema?: WorkflowMetadata['uiSchema'],
  ) => {
    const input = readWorkflowInput(model, { schema, uiSchema }, null);
    if (!input) throw new Error('It asks for something');
    return { ...input, fields: getFields(input.form.tabs) };
  };
  const guests = { type: 'array', items: { type: 'object', properties: { size } } };

  it('is a group, and an array of them is a list', () => {
    const { fields, defaults, toPayload } = readSchema({
      properties: {
        place: {
          type: 'object',
          required: ['city'],
          properties: { city: { type: 'string' }, size },
        },
        guests,
      },
    });
    expect(fields.map(({ kind }) => kind)).toEqual(['group', 'list']);
    expect(
      fields[0].parts?.map(({ logicalName, kind, required }) => [logicalName, kind, required]),
    ).toEqual([
      ['city', 'text', true],
      ['size', 'choice', false],
    ]);
    expect(defaults).toEqual({ place: null, guests: [] });
    expect(toPayload({ place: { city: '', size: 1 }, guests: [{ size: 0 }, {}] })).toEqual({
      place: { size: 'l' },
      guests: [{ size: 's' }, {}],
    });
    expect(toPayload(defaults)).toEqual({ guests: [] });
  });

  it('starts with the defaults inside it', () => {
    const properties = { city: { type: 'string', default: 'Aarhus' }, size };
    const { defaults } = readSchema({ properties: { place: { type: 'object', properties } } });
    expect(defaults).toEqual({ place: { city: 'Aarhus', size: null } });
  });

  it('can be described elsewhere in the schema', () => {
    const { fields } = readSchema({
      definitions: {
        Place: {
          type: 'object',
          properties: { city: { type: 'string' }, near: { $ref: '#/definitions/Place' } },
        },
      },
      properties: {
        from: { title: 'From', oneOf: [{ type: 'null' }, { $ref: '#/definitions/Place' }] },
        stops: { type: 'array', items: { $ref: '#/definitions/Place' } },
      },
    });
    expect(fields.map(({ label, kind }) => [label, kind])).toEqual([
      ['From', 'group'],
      ['stops', 'list'],
    ]);
    expect(fields[1].parts?.map(({ logicalName, kind }) => [logicalName, kind])).toEqual([
      ['city', 'text'],
      ['near', 'unsupported'],
    ]);
  });

  it('is no text when what it points at is not in the schema', () => {
    const { fields } = readSchema({ properties: { from: { $ref: '#/definitions/Place' } } });
    expect(fields[0].kind).toBe('unsupported');
  });

  it('is locked with all that is in it', () => {
    const { fields } = readSchema({ properties: { guests: { ...guests, readOnly: true } } });
    expect(fields[0].parts?.[0].readOnly).toBe(true);
  });

  it('is left to a control of the app that is named for it', () => {
    const { fields, toPayload } = readSchema(
      { properties: { guests } },
      { guests: { 'ui:widget': 'GuestPicker' } },
    );
    expect(fields[0]).toMatchObject({ control: 'GuestPicker', kind: 'unsupported' });
    expect(toPayload({ guests: [{ size: 's' }] })).toEqual({ guests: [{ size: 's' }] });
  });

  it('is not made of other lists', () => {
    const { fields } = readSchema({
      properties: { tags: { type: 'array', items: { type: 'string' } } },
    });
    expect(fields[0].kind).toBe('unsupported');
  });
});
