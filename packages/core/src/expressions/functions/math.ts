import type { ExpressionFunction, ExpressionFunctions } from '../types';
import { toNumberFrom, toWholeNumber } from './numbers';

export const mathFunctions: ExpressionFunctions = {
  add: ofTwo((a, b) => a + b),
  sub: ofTwo((a, b) => a - b),
  mul: ofTwo((a, b) => a * b),
  /** Of two whole numbers: how many times the second goes into the first. */
  div: ofTwo((a, b) => {
    if (b === 0) throw new Error('Division by zero');
    return Number.isInteger(a) && Number.isInteger(b) ? Math.trunc(a / b) : a / b;
  }),
  mod: ofTwo((a, b) => {
    if (b === 0) throw new Error('Division by zero');
    return a % b;
  }),
  int: ([value]) => toWholeNumber(value),
  float: ([value]) => toNumberFrom(value),
  /** A whole number from the first up to, but not, the second. */
  rand: ofTwo((from, to) => {
    if (to <= from) throw new Error('No number between these');
    return from + Math.floor(Math.random() * (to - from));
  }),
  max: (args) => Math.max(...toNumbers(args)),
  min: (args) => Math.min(...toNumbers(args)),
};

function ofTwo(work: (a: number, b: number) => number): ExpressionFunction {
  return (args) => {
    const [a, b] = args.map(toNumber);
    return work(a, b);
  };
}

function toNumber(value: unknown): number {
  if (typeof value !== 'number') throw new Error('Not a number');
  return value;
}

/** One list, or the numbers themselves. */
function toNumbers(args: readonly unknown[]): number[] {
  const [first] = args;
  const numbers: readonly unknown[] = Array.isArray(first) ? first : args;
  if (numbers.length === 0) throw new Error('No numbers');
  return numbers.map(toNumber);
}
