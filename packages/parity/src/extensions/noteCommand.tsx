import { useState } from 'react';
import { ActionDialog, useCommand, useCurrentRecord } from '@eavfw/core';

import type { AppSetup } from '../harness/Ui';
import type { OldApps } from '../oldUi/types/registrations';
import { post } from './post';

interface NoteProps {
  text: string;
  onChange: (text: string) => void;
}

const Note = ({ text, onChange }: NoteProps) => (
  <button role="switch" aria-checked={!!text} onClick={() => onChange('Call first')}>
    Use the usual note
  </button>
);

const makeOldCommand = (apps: OldApps) =>
  function NoteCommand({ name }: { name: string }) {
    const [{ id }] = apps.useEAVForm(({ formValues }) => formValues);
    const [isOpen, setIsOpen] = useState(false);
    const [text, setText] = useState('');
    const onClick = () => setIsOpen(true);
    apps.useRibbon().registerButton({ key: name, text: 'Add note', onClick }, []);
    const close = () => setIsOpen(false);
    const send = () => void post('notes', { order: id, text }).then(close);
    return (
      <apps.SimpleDialog
        title="Add a note"
        hideDialog={!isOpen}
        toggleHideDialog={close}
        primaryButton={{ children: 'Send', disabled: !text, onClick: send }}
      >
        <Note text={text} onChange={setText} />
      </apps.SimpleDialog>
    );
  };

function NoteCommand() {
  const record = useCurrentRecord();
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState('');
  useCommand({ key: 'Note', label: 'Add note', onRun: () => setIsOpen(true) });
  if (!isOpen) return null;
  const close = () => setIsOpen(false);
  const send = () => post('notes', { order: record?.recordId, text }).then(close);
  return (
    <ActionDialog
      title="Add a note"
      action={{ label: 'Send', isDisabled: !text, onRun: send }}
      cancelLabel="Cancel"
      onClose={close}
    >
      <Note text={text} onChange={setText} />
    </ActionDialog>
  );
}

/** A command that opens a dialog with something of the app's own in it. */
export const noteCommand: Pick<AppSetup, 'inOldUi' | 'extensions'> = {
  inOldUi: (apps) => {
    const Command = makeOldCommand(apps);
    apps.RegistereRibbonButton('Note', ({ key }) => <Command key={key} name={key} />);
  },
  extensions: { commands: { Note: NoteCommand } },
};
