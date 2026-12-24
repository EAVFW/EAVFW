import { describe, expect, it } from 'vitest';

import { evaluate } from '../evaluate';
import type { ExpressionScope } from '../types';

const scope: ExpressionScope = {
  values: { list: [1, 2, 3], other: [2, 3, 4], place: { city: 'Ry', zip: 8680 }, none: null },
  user: null,
  functions: {},
};

const valueOf = (text: string) => {
  const result = evaluate(text, scope);
  return result.ok ? result.value : `failed: ${result.reason}`;
};

const LIST = "formvalue('list')";
const OTHER = "formvalue('other')";
const PLACE = "formvalue('place')";

describe('texts', () => {
  it.each([
    ["startsWith('Oak table', 'oak')", true],
    ["endsWith('Oak table', 'oak')", false],
    ["indexOf('Oak table', 'TABLE')", 4],
    ["lastIndexOf('a-b-a', 'a')", 4],
    ["indexOf('Oak', 'x')", -1],
    ["replace('a.b.c', '.', '$&')", 'a$&b$&c'],
    ["split('a;b', ';')", ['a', 'b']],
    ["substring('Oak table', 4)", 'table'],
    ["substring('Oak table', 0, 3)", 'Oak'],
    ["substring('Oak', 2, 5)", 'failed: Outside the text'],
  ])('%s', (text, expected) => {
    expect(valueOf(`@${text}`)).toEqual(expected);
  });

  it('guid is a new one each time', () => {
    expect(valueOf('@guid()')).toMatch(/^[0-9a-f-]{36}$/);
    expect(valueOf('@guid()')).not.toBe(valueOf('@guid()'));
  });
});

describe('numbers', () => {
  it.each([
    ["int('12')", 12],
    ["float('10.5')", 10.5],
    ["float('ten')", 'failed: Not a number'],
    ["formatNumber(1234.5, 'N2')", '1,234.50'],
    ["formatNumber(1234.5, 'N2', 'da-DK')", '1.234,50'],
    ["formatNumber(1234.5, 'F0')", '1235'],
    ["formatNumber(0.25, 'P0')", '25%'],
    ["formatNumber(7, 'D3')", '007'],
    ["formatNumber(1234.567, '#,##0.0#')", '1,234.57'],
    ["formatNumber(5, '00.00')", '05.00'],
    ["formatNumber(5, 'wide')", 'failed: "wide" is not a format for numbers'],
    ['bool(1)', true],
    ["bool('False')", false],
    ["bool('maybe')", 'failed: Neither yes nor no'],
    ['rand(4, 5)', 4],
    ['rand(5, 5)', 'failed: No number between these'],
  ])('%s', (text, expected) => {
    expect(valueOf(`@${text}`)).toEqual(expected);
  });
});

describe('lists', () => {
  it.each([
    [`length(${LIST})`, 3],
    ["length('Oak')", 3],
    ["empty('')", true],
    ["empty(formvalue('none'))", true],
    [`empty(${PLACE})`, false],
    [`contains(${LIST}, 2)`, true],
    [`contains(${LIST}, '2')`, false],
    [`contains(${PLACE}, 'city')`, true],
    ["contains('Oak table', 'tab')", true],
    [`first(${LIST})`, 1],
    [`last(${LIST})`, 3],
    [`skip(${LIST}, 1)`, [2, 3]],
    [`take(${LIST}, 2)`, [1, 2]],
    ["take('Oak', 1)", 'O'],
    [`join(${LIST}, ' + ')`, '1 + 2 + 3'],
    [`union(${LIST}, ${OTHER})`, [1, 2, 3, 4]],
    [`intersection(${LIST}, ${OTHER})`, [2, 3]],
    [`union(${PLACE}, ${PLACE})`, { city: 'Ry', zip: 8680 }],
    [`intersection(${PLACE}, ${PLACE})`, { city: 'Ry', zip: 8680 }],
    ["array('a')", ['a']],
    ["createArray('a', 1)", ['a', 1]],
    ['range(3, 2)', [3, 4]],
    ["skip('Oak', 1)", 'failed: Not a list'],
  ])('%s', (text, expected) => {
    expect(valueOf(`@${text}`)).toEqual(expected);
  });
});

describe('base64', () => {
  const file = (content: string) => ({
    '$content-type': 'application/octet-stream',
    $content: content,
  });
  it.each([
    ["base64('smør')", 'c23DuHI='],
    ["base64ToString('c23DuHI=')", 'smør'],
    ["base64ToBinary('c23DuHI=')", file('c23DuHI=')],
    ["binary('smør')", file('c23DuHI=')],
    ["dataUri('smør')", 'data:text/plain;charset=utf-8;base64,c23DuHI='],
    ["dataUriToBinary('data:,a')", file('ZGF0YTosYQ==')],
  ])('%s', (text, expected) => {
    expect(valueOf(`@${text}`)).toEqual(expected);
  });
});
