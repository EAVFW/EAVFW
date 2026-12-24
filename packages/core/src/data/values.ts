export type Values = Record<string, unknown>;

export const isEmpty = (value: unknown): boolean =>
  value === undefined || value === null || value === '';

/** Same value for the user, so editing back to the original is not a change. */
export const isSameValue = (a: unknown, b: unknown): boolean => (isEmpty(a) ? isEmpty(b) : a === b);
