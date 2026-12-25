import { useState } from 'react';
import { useCommand, useConfirm, useCurrentRecord, useMessages } from '@eavfw/core';

import type { AppSetup } from '../harness/Ui';
import type { OldApps } from '../oldUi/types/registrations';

const QUESTION = 'Approve the order?';
const DONE = 'The order is approved';

const makeOldCommand = (apps: OldApps) =>
  function ApproveCommand({ name }: { name: string }) {
    const { registerButton, events } = apps.useRibbon();
    const { addMessage } = apps.useMessageContext();
    const [{ status }, { onChange }] = apps.useEAVForm(({ formValues }) => formValues);
    const [isOpen, setIsOpen] = useState(false);
    const disabled = status === 1;
    registerButton({ key: name, text: 'Approve', disabled, onClick: () => setIsOpen(true) }, [
      disabled,
    ]);
    const approve = () => {
      setIsOpen(false);
      onChange((values) => Object.assign(values, { status: 1 }));
      addMessage('approved', () => <p className="ms-MessageBar">{DONE}</p>);
      // eslint-disable-next-line no-restricted-globals -- The form must be drawn with the new value first.
      setTimeout(() => events.emit('onSave'));
    };
    return (
      <apps.SimpleDialog
        title={QUESTION}
        hideDialog={!isOpen}
        toggleHideDialog={() => setIsOpen(false)}
        primaryButton={{ children: 'Yes', onClick: approve }}
      >
        It is sent to the workshop.
      </apps.SimpleDialog>
    );
  };

function ApproveCommand() {
  const record = useCurrentRecord();
  const { show } = useMessages();
  const confirm = useConfirm();
  const approve = async () => {
    const text = 'It is sent to the workshop.';
    if (!record || !(await confirm({ title: QUESTION, text, confirmLabel: 'Yes' }))) return;
    record.setValue('status', 1);
    show({ key: 'approved', intent: 'success', title: DONE });
    await record.save();
  };
  useCommand({
    key: 'Approve',
    label: 'Approve',
    isDisabled: record?.values.status === 1,
    onRun: () => void approve(),
  });
  return null;
}

/** A command on a form: it asks, changes the record, saves it and says so. */
export const approveCommand: Pick<AppSetup, 'inOldUi' | 'extensions'> = {
  inOldUi: (apps) => {
    const Command = makeOldCommand(apps);
    apps.RegistereRibbonButton('Approve', ({ key }) => <Command key={key} name={key} />);
  },
  extensions: { commands: { Approve: ApproveCommand } },
};
