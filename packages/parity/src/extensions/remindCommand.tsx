import { useCommand, useCurrentList } from '@eavfw/core';

import type { AppSetup } from '../harness/Ui';
import type { OldApps } from '../oldUi/types/registrations';
import { post } from './post';

const makeOldCommand = ({ useRibbon, useSelectionContext }: OldApps) =>
  function RemindCommand({ name }: { name: string }) {
    const { registerButton } = useRibbon();
    const { selection, selectionDetails } = useSelectionContext();
    const onClick = () => {
      const orders = selection.getSelection().map(({ id }) => id);
      void post('reminders', { orders });
    };
    const disabled = selection.getSelection().length === 0;
    registerButton({ key: name, text: 'Remind', title: 'Remind', disabled, onClick }, [
      selectionDetails,
    ]);
    return null;
  };

function RemindCommand() {
  const selected = useCurrentList()?.selectedIds ?? [];
  useCommand({
    key: 'Remind',
    label: 'Remind',
    isDisabled: selected.length === 0,
    onRun: () => void post('reminders', { orders: selected }),
  });
  return null;
}

/** A command above a list, for the rows that are selected. */
export const remindCommand: Pick<AppSetup, 'inOldUi' | 'extensions'> = {
  inOldUi: (apps) => {
    const Command = makeOldCommand(apps);
    apps.RegistereRibbonButton('Remind', ({ key }) => <Command key={key} name={key} />);
  },
  extensions: { commands: { Remind: RemindCommand } },
};
