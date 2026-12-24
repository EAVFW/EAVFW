import { useCommand, useCurrentRecord } from '@eavfw/core';

/** A command with code of its own. The manifest places it: `"ribbon": { "addHour": {} }`. */
export function AddHourCommand() {
  const record = useCurrentRecord();
  const hours = Number(record?.values.hours ?? 0);
  useCommand({
    key: 'addHour',
    label: 'Add an hour',
    onRun: () => record?.setValue('hours', hours + 1),
  });
  return null;
}
