import type { Extensions } from '@eavfw/core';

declare function adaptRegistrations(): Extensions;

import { mergeExtensions, useCommand, useCurrentRecord } from '@eavfw/core';

function ApproveCommand() {
  const record = useCurrentRecord();
  const approve = async () => {
    record?.setValue('approved', true);
    await record?.save();
  };
  useCommand({ key: 'approve', label: 'Approve', onRun: approve });
  return null;
}

export const extensions = mergeExtensions(adaptRegistrations(), {
  commands: { approve: ApproveCommand }, // wins over the old one of that name
});
