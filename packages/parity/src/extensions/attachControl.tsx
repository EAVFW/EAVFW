import { useCurrentRecord } from '@eavfw/core';

import type { AppSetup } from '../harness/Ui';
import type { OldApps } from '../oldUi/types/registrations';
import { post } from './post';

const attachTo = (order: unknown) => post('attachments', { order });

const makeOldControl = (apps: OldApps) =>
  function Attach() {
    const { canSave, events } = apps.useRibbon();
    const [{ id }] = apps.useEAVForm(({ formValues }) => formValues);
    const attach = () => {
      if (!canSave) {
        void attachTo(id);
        return;
      }
      const goOn = () => {
        events.off('saveComplete', goOn);
        void attachTo(id);
      };
      events.on('saveComplete', goOn);
      events.emit('onSave');
    };
    return <button onClick={attach}>Attach a file</button>;
  };

function Attach() {
  const record = useCurrentRecord();
  const attach = async () => {
    if (!record) return;
    const saved = record.isDirty ? await record.save() : { ok: true, id: record.recordId };
    if (saved.ok) await attachTo(saved.id);
  };
  return <button onClick={() => void attach()}>Attach a file</button>;
}

/** A control that needs the record as it is on the server, so it saves first and then goes on. */
export const attachControl: Pick<AppSetup, 'inOldUi' | 'extensions'> = {
  inOldUi: (apps) => apps.RegistereControl('Attach', makeOldControl(apps)),
  extensions: { controls: { Attach } },
};
