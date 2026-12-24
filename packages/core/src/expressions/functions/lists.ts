import type { ExpressionFunction, ExpressionFunctions } from '../types';
import { isEqual } from './compare';
import { toWholeNumber } from './numbers';
import { toText } from './text';

/** Functions for lists. Some of them take a text or an object as well. */
export const listFunctions: ExpressionFunctions = {
  length: ([value]) => toSequence(value).length,
  empty: ([value]) => isEmpty(value),
  contains: ([within, wanted]) => contains(within, wanted),
  first: ([value]) => toSequence(value).at(0) ?? null,
  last: ([value]) => toSequence(value).at(-1) ?? null,
  skip: ([list, count]) => toList(list).slice(toCount(count)),
  take: ([value, count]) => toSequence(value).slice(0, toCount(count)),
  join: ([list, between]) => toList(list).map(toText).join(toText(between)),
  union: ofLists((lists) => withoutRepeats(lists.flat()), mergeObjects),
  intersection: ofLists(([first, ...others]) => keepShared(first, others), sharedEntries),
  array: ([value]) => [value],
  createArray: (args) => [...args],
  range: ([start, count]) => {
    const from = toWholeNumber(start);
    return Array.from({ length: toCount(count) }, (_, index) => from + index);
  },
};

type Entries = Record<string, unknown>;

const isObject = (value: unknown): value is Entries =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function toList(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error('Not a list');
  return value;
}

const toSequence = (value: unknown): string | unknown[] =>
  typeof value === 'string' ? value : toList(value);

function toCount(value: unknown): number {
  const count = toWholeNumber(value);
  if (count < 0) throw new Error('Less than nothing');
  return count;
}

function isEmpty(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  return isObject(value) ? Object.keys(value).length === 0 : toSequence(value).length === 0;
}

/** Part of a text, an item of a list or a name in an object. */
function contains(within: unknown, wanted: unknown): boolean {
  if (typeof within === 'string') return within.includes(toText(wanted));
  if (isObject(within)) return Object.hasOwn(within, String(wanted));
  return toList(within).some((item) => isEqual(item, wanted));
}

const withoutRepeats = (list: unknown[]): unknown[] =>
  list.filter((item, index) => list.findIndex((other) => isEqual(other, item)) === index);

const keepShared = (first: unknown[], others: unknown[][]): unknown[] =>
  withoutRepeats(first).filter((item) => others.every((list) => contains(list, item)));

/** The last one with a name decides its value. */
function mergeObjects(objects: Entries[]): Entries {
  return Object.assign({}, ...objects) as Entries;
}

function sharedEntries(objects: Entries[]): Entries {
  const shared = Object.entries(mergeObjects(objects)).filter(([name, value]) =>
    objects.every((object) => Object.hasOwn(object, name) && isEqual(object[name], value)),
  );
  return Object.fromEntries(shared);
}

/** Several lists, or several objects. */
function ofLists(
  ofThem: (lists: unknown[][]) => unknown[],
  ofObjects: (objects: Entries[]) => Entries,
): ExpressionFunction {
  return (args) => {
    if (args.length === 0) throw new Error('No lists');
    return args.every(isObject) ? ofObjects(args as Entries[]) : ofThem(args.map(toList));
  };
}
