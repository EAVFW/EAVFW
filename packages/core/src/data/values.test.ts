import { expect, it } from 'vitest';

import { isSameValue } from './values';

it('treats empty values alike but keeps false and 0', () => {
  expect(isSameValue('', null)).toBe(true);
  expect(isSameValue(false, null)).toBe(false);
  expect(isSameValue(0, undefined)).toBe(false);
});
