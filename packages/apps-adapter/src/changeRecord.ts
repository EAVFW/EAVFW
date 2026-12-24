import type { CurrentRecord } from '@eavfw/core';

type Values = CurrentRecord['values'];

const isSame = (one: unknown, other: unknown): boolean =>
  one === other || JSON.stringify(one ?? null) === JSON.stringify(other ?? null);

/** Old code gives all values back. Only what it changed is set, so the rest stays untouched. */
export function changeRecord(record: CurrentRecord, before: Values, after: Values): void {
  for (const name of Object.keys({ ...before, ...after })) {
    if (!isSame(before[name], after[name])) record.setValue(name, after[name] ?? null);
  }
}
