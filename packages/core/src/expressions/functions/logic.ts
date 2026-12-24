import type { ExpressionFunctions } from '../types';
import { compare, isEqual } from './compare';

export const logicFunctions: ExpressionFunctions = {
  equal: ([a, b]) => isEqual(a, b),
  equals: ([a, b]) => isEqual(a, b),
  not: ([value]) => !isTrue(value),
  bool: ([value]) => toFlag(value),
  greater: ([a, b]) => compare(a, b) > 0,
  greaterOrEquals: ([a, b]) => compare(a, b) >= 0,
  less: ([a, b]) => compare(a, b) < 0,
  lessOrEquals: ([a, b]) => compare(a, b) <= 0,
};

/** `if`, `and` and `or` stop as soon as they know the answer. */
export const lazyFunctions: Record<string, (args: readonly (() => unknown)[]) => unknown> = {
  and: (args) => args.every((read) => isTrue(read())),
  or: (args) => args.some((read) => isTrue(read())),
  if: ([condition, yes, no]) => (isTrue(condition?.()) ? yes : no)?.(),
};

const isTrue = (value: unknown): boolean => value === true;

function toFlag(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  const text = String(value).toLowerCase();
  if (text !== 'true' && text !== 'false') throw new Error('Neither yes nor no');
  return text === 'true';
}
