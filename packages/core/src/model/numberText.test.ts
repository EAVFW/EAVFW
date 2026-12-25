import { describe, expect, it } from 'vitest';

import { parseNumber, toNumberText } from './numberText';

describe('parseNumber', () => {
  it.each([
    ['1,5', '1030', 1.5],
    ['1.234,5', '1030', 1234.5],
    ['1.234', '1030', 1234],
    ['1.5', '1033', 1.5],
    ['1,234.5', '1033', 1234.5],
    [' -7 ', '1030', -7],
    ['1,', '1030', 1],
    ['', '1030', null],
  ])('reads %j in %s as %s', (text, locale, value) => {
    expect(parseNumber(text, locale, false)).toEqual({ ok: true, value });
  });

  it.each([
    ['1.5', '1030'],
    ['1,5', '1033'],
    ['12a', '1030'],
    ['1e5', '1033'],
    ['-', '1033'],
  ])('does not guess what %j means in %s', (text, locale) => {
    expect(parseNumber(text, locale, false)).toEqual({ ok: false, reason: 'notANumber' });
  });

  it.each([
    ['1,5', '1030'],
    ['1.5', '1030'],
    ['1.5', '1033'],
    ['1,5', '1033'],
    ['a', '1033'],
  ])('asks for a whole number when %j is written in %s for an integer', (text, locale) => {
    expect(parseNumber(text, locale, true)).toEqual({ ok: false, reason: 'notAWholeNumber' });
  });

  it('reads whole numbers for integers', () => {
    expect(parseNumber('1.000', '1030', true)).toEqual({ ok: true, value: 1000 });
  });
});

it('writes a number the way it is read', () => {
  expect(toNumberText(1234.5, '1030')).toBe('1234,5');
  expect(toNumberText(1234.5, '1033')).toBe('1234.5');
});
