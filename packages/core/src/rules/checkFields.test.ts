import type { AttributeDefinition } from '@eavfw/manifest';
import { describe, expect, it } from 'vitest';

import { tripField } from '../fields/testPoly';
import { danishModel, permission, rolePermission } from '../model/testManifest';
import type { FieldModel, Settings } from '../model/types';
import { getTexts } from '../texts';
import { checkFields } from './checkFields';

const texts = getTexts('1030', 'app');
const name = danishModel.field('Name', permission.attributes.Name);
const amount = { ...name, logicalName: 'amount', kind: 'decimal' as const };
const lookup = danishModel.field('Permission', rolePermission.attributes.Permission);
const required = { ...name, required: true };

const check = (field: FieldModel, values: Settings, stored: Settings = {}) =>
  checkFields([field], { values, stored }, texts, '1030');

it('wants required fields and real numbers', () => {
  expect(check(required, {})).toEqual({ name: [texts.required] });
  expect(check(required, { name: 'A' })).toEqual({});
  expect(check(amount, { amount: 'x' })).toEqual({ amount: [texts.notANumber] });
  expect(check({ ...lookup, required: true }, { permission: { name: 'A' } })).toEqual({});
});

it('wants what the schema of the field asks for', () => {
  const whole = { ...name, settings: { schema: { type: 'integer' } } };
  expect(check(whole, { name: 'abc' })).toEqual({ name: [texts.notAWholeNumber] });
  expect(check(whole, { name: 7 })).toEqual({});
});

describe('fields inside a field', () => {
  const address = { ...name, logicalName: 'address', kind: 'group' as const, parts: [required] };
  const people = { ...address, logicalName: 'people', kind: 'list' as const };

  it('are checked once something in it is filled in, or it is required', () => {
    const parts = [required, amount];
    expect(check({ ...address, parts }, { address: { name: '' } })).toEqual({});
    expect(check({ ...address, parts }, { address: { amount: 2 } })).toEqual({
      'address/name': [texts.required],
    });
    expect(check({ ...address, required: true }, {})).toEqual({ 'address/name': [texts.required] });
  });

  it('are checked in each of a list', () => {
    expect(check({ ...people, required: true }, { people: [] })).toEqual({});
    expect(check(people, { people: [{ name: 'Ida' }, {}] })).toEqual({
      'people/1/name': [texts.required],
    });
  });
});

it('leaves alone what the user cannot fill in', () => {
  expect(check({ ...required, readOnly: true }, {})).toEqual({});
  expect(check({ ...required, kind: 'boolean' }, {})).toEqual({});
  expect(check({ ...required, logicalName: 'ownerid' }, {})).toEqual({});
});

it('finds what a lookup of several kinds points at, wherever it is kept', () => {
  const about = { ...tripField('Inline'), required: true };
  expect(check(about, {})).toEqual({ inlineid: [texts.required] });
  expect(check(about, { crewid: 'c1' })).toEqual({});
  expect(check(about, { crew: { name: 'Ann' } })).toEqual({});
});

it('wants whole ids', () => {
  const id = { ...name, format: 'id' as const };
  expect(check(id, { name: '0f8fad5b' })).toEqual({ name: [texts.notAnId] });
  expect(check(id, { name: '0f8fad5b-d9cb-469f-a165-70867728950e' })).toEqual({});
});

describe('limits', () => {
  const field = (type: object, settings: Settings = {}) =>
    danishModel.field('X', { logicalName: 'x', type } as unknown as AttributeDefinition, settings);
  const { rules } = texts;
  const text = field({ type: 'string', minLength: 2, maxLength: 4 });

  it.each([
    ['A', [rules.tooShort(2)]],
    ['AB', []],
    ['ABCD', []],
    ['ABCDE', [rules.tooLong(4)]],
    ['', []],
  ])('of the text "%s"', (x, errors) => {
    expect(check(text, { x }).x ?? []).toEqual(errors);
  });

  it('of a text come from the form before the attribute', () => {
    const own = field({ type: 'multilinetext', minLength: 2 }, { minLength: 3 });
    expect(check(own, { x: 'AB' })).toEqual({ x: [rules.tooShort(3)] });
  });

  it.each([
    [{ minimum: 1.5 }, 1, rules.atLeast('1,5')],
    [{ minimum: 1.5 }, 1.5, null],
    [{ maximum: 3 }, 4, rules.atMost('3')],
    [{ exclusiveMinimum: 0 }, 0, rules.above('0')],
    [{ exclusiveMaximum: 10 }, 10, rules.below('10')],
    [{ exclusiveMaximum: 10 }, 9.9, null],
  ])('%j of the number %d', (limit, x, error) => {
    const errors = check(field({ type: 'decimal', ...limit }), { x });
    expect(errors).toEqual(error ? { x: [error] } : {});
  });

  it('do not stop a value that was saved before them', () => {
    expect(check(text, { x: 'ABCDE' }, { x: 'ABCDE' })).toEqual({});
    expect(check(text, { x: 'ABCDEF' }, { x: 'ABCDE' })).toEqual({ x: [rules.tooLong(4)] });
  });
});
