import type { IRecord } from '@eavfw/manifest';

/**
 * A value on a record or on one it points at.
 *
 * @example
 * readPath(order, 'customer/city'); // The city of the order's customer
 */
export const readPath = (record: object | null | undefined, path: string): unknown =>
  path
    .split('/')
    .reduce<unknown>((value, name) => (value as Record<string, unknown> | null)?.[name], record);

export const readRecord = (record: object | null | undefined, path: string): IRecord | undefined =>
  (readPath(record, path) as IRecord | null | undefined) ?? undefined;
