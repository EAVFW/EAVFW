import { useCurrentRecord } from '@eavfw/core';

import type { AppSetup } from '../harness/Ui';
import type { OldApps } from '../oldUi/types/registrations';

const TEXT = 'Mark as urgent';

const makeOldControl = ({ useEAVForm }: OldApps) =>
  function OldUrgent() {
    const [, { onChange }] = useEAVForm(({ formValues }) => formValues);
    const mark = () =>
      onChange((values, context) => {
        Object.assign(values, { tone: 'Urgent' });
        Object.assign(context, { autoSave: true });
      });
    return <button onClick={mark}>{TEXT}</button>;
  };

function Urgent() {
  const record = useCurrentRecord();
  const mark = async () => {
    record?.setValue('tone', 'Urgent');
    await record?.save();
  };
  return <button onClick={() => void mark()}>{TEXT}</button>;
}

/** A control that saves the record when it changes its value. */
export const savingControl: Pick<AppSetup, 'inOldUi' | 'extensions'> = {
  inOldUi: (apps) => apps.RegistereControl('Urgent', makeOldControl(apps)),
  extensions: { controls: { Urgent } },
};
