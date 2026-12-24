import { useCommand, useCurrentList } from '@eavfw/core';

import type { AppSetup } from '../harness/Ui';
import type { OldApps } from '../oldUi/types/registrations';

const finishOrder = () =>
  fetch('/api/entities/Orders/records/o1', {
    method: 'PATCH',
    body: JSON.stringify({ name: 'New chain (done)' }),
  });

const makeOldCommand = ({ useRibbon, useModelDrivenViewContext }: OldApps) =>
  function FinishCommand({ name }: { name: string }) {
    const { mutate } = useModelDrivenViewContext();
    const onClick = () => void finishOrder().then(mutate);
    useRibbon().registerButton({ key: name, text: 'Finish', onClick }, [mutate]);
    return null;
  };

function FinishCommand() {
  const list = useCurrentList();
  useCommand({
    key: 'Finish',
    label: 'Finish',
    onRun: () => void finishOrder().then(list?.reload),
  });
  return null;
}

/** A command that changes a record on the server and shows the list anew. */
export const finishCommand: Pick<AppSetup, 'inOldUi' | 'extensions'> = {
  inOldUi: (apps) => {
    const Command = makeOldCommand(apps);
    apps.RegistereRibbonButton('Finish', ({ key }) => <Command key={key} name={key} />);
  },
  extensions: { commands: { Finish: FinishCommand } },
};
