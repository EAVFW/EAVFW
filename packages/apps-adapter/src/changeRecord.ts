import type { CurrentRecord } from '@eavfw/core';

type Values = CurrentRecord['values'];

const isSame = (one: unknown, other: unknown): boolean =>
  one === other || JSON.stringify(one ?? null) === JSON.stringify(other ?? null);

/** Old code gives all values back. Only what it changed is set, so the rest stays untouched. */
export function changeRecord(record: CurrentRecord, before: Values, after: Values): void {
  const names = Object.keys({ ...before, ...after });
  const changed = names.filter((name) => !isSame(before[name], after[name]));
  record.setValues(Object.fromEntries(changed.map((name) => [name, after[name] ?? null])));
}
