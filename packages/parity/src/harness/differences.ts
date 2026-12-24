/**
 * Where the new UI is meant to differ from `@eavfw/apps`, and why. A scenario that meets one names
 * it and says what the new UI does instead. It fails if the two are in fact the same.
 */
export const DIFFERENCES = {
  deleteAsksFirst: 'Delete cannot be undone, so the new UI asks before it sends anything.',
} as const;

export type DifferenceName = keyof typeof DIFFERENCES;

/** What the new UI does instead of what the scenario says about the old one. */
export interface Difference<T> {
  name: DifferenceName;
  instead: T;
}

export const differs = <T>(name: DifferenceName, instead: T): Difference<T> => ({ name, instead });
