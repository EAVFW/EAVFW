import { useCommand, useCurrentRecord, useMessages, useWorkflow } from '@eavfw/core';

import type { AppSetup } from '../harness/Ui';
import type { OldApps } from '../oldUi/types/registrations';

const WORKFLOW = 'MakeInvoice';
const WORKING = 'Making the invoice';
const DONE = 'The invoice is made';

const makeOldCommand = (apps: OldApps) =>
  function InvoiceCommand({ name }: { name: string }) {
    const [{ id }] = apps.useEAVForm(({ formValues }) => formValues);
    const { addMessage } = apps.useMessageContext();
    const { showIndeterminateProgressIndicator, hideProgressBar } = apps.useProgressBarContext();
    const { mutate } = apps.useFormChangeHandlerProvider();
    const say = (text: string) => addMessage(name, () => <p className="ms-MessageBar">{text}</p>);
    const run = async () => {
      say(WORKING);
      showIndeterminateProgressIndicator();
      await apps.runWorkflow(
        WORKFLOW,
        'Manual',
        { copies: 2 },
        {
          currentEntityCollectionSchemaName: 'Orders',
          currentRecordId: String(id),
          refreshInterval: 20,
        },
      );
      hideProgressBar();
      say(DONE);
      mutate();
    };
    const onClick = () => void run();
    apps.useRibbon().registerButton({ key: name, text: 'Invoice', onClick }, [id]);
    return null;
  };

function InvoiceCommand() {
  const record = useCurrentRecord();
  const { show } = useMessages();
  const runWorkflow = useWorkflow();
  const run = async () => {
    if (!record?.recordId) return;
    show({ key: 'Invoice', intent: 'info', title: WORKING });
    await runWorkflow(WORKFLOW, {
      payload: { copies: 2 },
      record: { entityName: record.entityName, id: record.recordId },
    });
    show({ key: 'Invoice', intent: 'success', title: DONE });
    await record.reload();
  };
  useCommand({ key: 'Invoice', label: 'Invoice', onRun: () => void run() });
  return null;
}

/** A command whose code starts a workflow, tells how it goes and shows the record anew. */
export const invoiceCommand: Pick<AppSetup, 'inOldUi' | 'extensions'> = {
  inOldUi: (apps) => {
    const Command = makeOldCommand(apps);
    apps.RegistereRibbonButton('Invoice', ({ key }) => <Command key={key} name={key} />);
  },
  extensions: { commands: { Invoice: InvoiceCommand } },
};
