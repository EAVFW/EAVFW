import type { ExpressionFunctions } from '../types';
import { compare, isEqual } from './compare';

export const logicFunctions: ExpressionFunctions = {
  equal: ([a, b]) => isEqual(a, b),
  equals: ([a, b]) => isEqual(a, b),
  not: ([value]) => !isTrue(value),
  and: (args) => args.every(isTrue),
  or: (args) => args.some(isTrue),
  if: ([condition, yes, no]) => (isTrue(condition) ? yes : no),
  greater: ([a, b]) => compare(a, b) > 0,
  greaterOrEquals: ([a, b]) => compare(a, b) >= 0,
  less: ([a, b]) => compare(a, b) < 0,
  lessOrEquals: ([a, b]) => compare(a, b) <= 0,
};

const isTrue = (value: unknown): boolean => value === true;
