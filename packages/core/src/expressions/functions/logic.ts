import type { ExpressionFunctions } from '../types';
import { compare, isEqual } from './compare';

export const logicFunctions: ExpressionFunctions = {
  equal: ([a, b]) => isEqual(a, b),
  equals: ([a, b]) => isEqual(a, b),
  not: ([value]) => !isTrue(value),
  and: (args) => args.every(isTrue),
  or: (args) => args.some(isTrue),
  bool: ([value]) => toFlag(value),
  if: ([condition, yes, no]) => (isTrue(condition) ? yes : no),
  greater: ([a, b]) => compare(a, b) > 0,
  greaterOrEquals: ([a, b]) => compare(a, b) >= 0,
  less: ([a, b]) => compare(a, b) < 0,
  lessOrEquals: ([a, b]) => compare(a, b) <= 0,
};

const isTrue = (value: unknown): boolean => value === true;

function toFlag(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  const text = String(value).toLowerCase();
  if (text !== 'true' && text !== 'false') throw new Error('Neither yes nor no');
  return text === 'true';
}
