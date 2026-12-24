import { describe, expect, it } from 'vitest';

import { canEvaluate, evaluate, resolveFlag, resolveText } from './evaluate';
import { isExpression } from './parse';
import type { ExpressionScope } from './types';

const scope: ExpressionScope = {
  values: { status: 50, name: 'Oak', empty: null, place: { city: 'Ry', rooms: [1, 2] } },
  record: { status: 30 },
  user: null,
  functions: { double: ([value]) => Number(value) * 2 },
};

const valueOf = (text: string) => {
  const result = evaluate(text, scope);
  return result.ok ? result.value : `failed: ${result.reason}`;
};

describe('isExpression', () => {
  it.each(['@equal(1,1)', 'Year @{year()}', '@@@{year()}'])('%s is one', (text) => {
    expect(isExpression(text)).toBe(true);
  });

  it.each(['@eavfw/SomeControl', 'ann@example.test', '@@{year()}', 'Name', 50, true, undefined])(
    '%s is not',
    (value) => {
      expect(isExpression(value)).toBe(false);
    },
  );
});

describe('evaluate', () => {
  it.each([
    ["@equal(formvalue('status'), 50)", true],
    ['@equals(record().status,50)', false],
    ["@equal(formvalue('status'), '50')", false],
    ["@equal(formvalue('empty'), null)", true],
    ["@and(true, not(equal(formvalue('name'), 'Ash')))", true],
    ['@or(false, false)', false],
    ["@if(equal(1, 1.0), 'yes', 'no')", 'yes'],
    ["@greaterOrEquals(formvalue('status'), 50)", true],
    ["@less(formvalue('empty'), 0)", true],
    ["@greater('b', 'a')", true],
    ['@div(11, 5)', 2],
    ['@div(11, 5.5)', 2],
    ['@mod(11, 5)', 1],
    ['@sub(-2, +3)', -5],
    ['@max(1, 3, 2)', 3],
    ["@formvalue('place').city", 'Ry'],
    ["@formvalue()['place']['rooms'][1]", 2],
    ["@formvalue('empty')?.city", null],
    ["@formvalue('place')?['zip']", null],
    ["@concat('it''s ', formvalue('name'))", "it's Oak"],
    ['@double(21)', 42],
    ["@if(true, 'a', div(1, 0))", 'a'],
    ["@if(false, div(1, 0), 'b')", 'b'],
    ["@if(empty(formvalue('empty')), 'none', substring(formvalue('empty'), 0, 3))", 'none'],
    ['@and(false, equal(div(1, 0), 1))', false],
    ['@or(true, equal(div(1, 0), 1))', true],
  ])('%s', (text, expected) => {
    expect(valueOf(text)).toEqual(expected);
  });

  it('puts values into a text', () => {
    expect(valueOf("a@@b @{formvalue('name')}, @{add(1, 2)}@{formvalue('empty')}.")).toBe(
      'a@b Oak, 3.',
    );
  });

  it('leaves everything else as it is', () => {
    expect(evaluate(true, scope)).toEqual({ ok: true, value: true });
    expect(valueOf('ann@example.test')).toBe('ann@example.test');
  });

  it.each([
    ['@equal(1, 1', /not an expression/],
    ['@equal(1, 1) and more', /not an expression/],
    ["Hi @{equal('a}", /not an expression/],
    ['@unknown()', /no function "unknown"/],
    ['@toString()', /no function "toString"/],
    ["@formvalue('empty').city", /no "city"/],
    ["@add('1', 2)", /Not a number/],
    ['@div(1, 0)', /zero/],
    ['@if(true, div(1, 0), 1)', /zero/],
    ['@and(true, equal(div(1, 0), 1))', /zero/],
    ["@greater('a', 1)", /compared/],
  ])('says why %s cannot be worked out', (text, reason) => {
    expect(valueOf(text)).toMatch(reason);
  });
});

it("gives the app's own function every argument, also when it has the name of a built-in one", () => {
  const functions = { if: (args: readonly unknown[]) => args.length };
  expect(evaluate('@if(true, 1, 2)', { ...scope, functions })).toEqual({ ok: true, value: 3 });
});

describe('a setting that may be an expression', () => {
  it('is yes or no, and otherwise the fallback', () => {
    expect(resolveFlag(false, scope, true)).toBe(false);
    expect(resolveFlag("@equal(formvalue('status'), 1)", scope, true)).toBe(false);
    expect(resolveFlag(undefined, scope, true)).toBe(true);
    expect(resolveFlag('@unknown()', scope, true)).toBe(true);
  });

  it('is a text, and otherwise as written', () => {
    expect(resolveText('In @{add(1, 1)} days', scope)).toBe('In 2 days');
    expect(resolveText('In @{unknown()} days', scope)).toBe('In @{unknown()} days');
  });

  it('can be checked without values', () => {
    expect(canEvaluate("@equal(formvalue('a').b, 1)", [])).toBe(true);
    expect(canEvaluate('@double(1)', [])).toBe(false);
    expect(canEvaluate('@double(1)', ['double'])).toBe(true);
    expect(canEvaluate('@equal(1', [])).toBe(false);
  });
});
