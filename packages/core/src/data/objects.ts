import type { Values } from './values';

/** The same object each time, so nothing is worked out anew because of it. */
export const NO_VALUES: Values = {};

export const isObject = (value: unknown): value is Values =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const omit = <T>(record: Record<string, T>, ...keys: string[]): Record<string, T> =>
  Object.fromEntries(Object.entries(record).filter(([name]) => !keys.includes(name)));

export const pick = <T>(values: Record<string, T>, names: string[]): Record<string, T> =>
  Object.fromEntries(names.filter((name) => name in values).map((name) => [name, values[name]]));
