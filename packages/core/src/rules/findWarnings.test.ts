import type { AttributeDefinition } from '@eavfw/manifest';
import { expect, it } from 'vitest';

import { danishModel } from '../model/testManifest';
import { findWarnings } from './findWarnings';

const find = (validation: object, values = {}) => {
  const attribute = { logicalName: 'price', type: 'decimal', validation };
  const field = danishModel.field('Price', attribute as unknown as AttributeDefinition);
  return findWarnings(field, danishModel, { values, user: null, functions: {} });
};

const isLow = { isValid: "@less(formvalue('price'), 100)", type: 'warning' };

it('says what is unusual about a value', () => {
  const rule = { ...isLow, message: 'That is a lot' };
  expect(find({ rule }, { price: 150 })).toEqual(['That is a lot']);
  expect(find({ rule }, { price: 50 })).toEqual([]);
});

it('uses the words the manifest has for a code', () => {
  const rule = { ...isLow, message: 'Unused', messageCode: 'err-max', messageArgs: [100] };
  expect(find({ rule }, { price: 150 })).toEqual(['Højst 100 tegn']);
});

it('is only for warnings, and not for rules that cannot be worked out', () => {
  const values = { price: 150 };
  expect(find({ rule: { ...isLow, type: 'error', message: 'A' } }, values)).toEqual([]);
  expect(find({ rule: { ...isLow, isValid: '@unknown()', message: 'A' } }, values)).toEqual([]);
  expect(find({ rule: { expression: '@equal(1,2)', error: {} } }, values)).toEqual([]);
});
