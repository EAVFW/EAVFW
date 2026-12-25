import { changeEntity, withFields, withForm, withView } from '../app/changeEntity';
import { attribute } from '../app/defineEntity';
import { visibleByPaid } from '../extensions/formCode';
import { describeParity } from '../harness/describeParity';
import { differs } from '../harness/differences';
import type { AppSetup } from '../harness/Ui';

const onList = (ribbon: object) => ({ manifest: changeEntity('Order', withView({ ribbon })) });
const onForm = (ribbon: object) => ({ manifest: changeEntity('Order', withForm({ ribbon })) });

/** Written with the last action first. */
const accept = {
  text: 'Accept',
  workflow: {
    actions: {
      Store: { type: 'SaveForm', runAfter: { Fill: ['Succeeded'] } },
      Fill: { type: 'UpdateRecord', inputs: { data: { status: 2 } } },
    },
  },
};

const print = { workflow: 'PrintOrder', text: 'Print', title: 'Print the order' };

/** A workflow that asks how many, and fails. */
const printOrder: Partial<AppSetup> = {
  inOldUi: ({ RegisterWorkflowRibbonButton }) => RegisterWorkflowRibbonButton('Print', print),
  workflows: {
    PrintOrder: {
      metadata: {
        schema: { type: 'object', properties: { copies: { type: 'string', title: 'Copies' } } },
      },
      run: () => ({ status: 'Failed', failedReason: 'The printer is out of paper' }),
    },
  },
};

describeParity([
  {
    name: 'a command can be turned off by the manifest',
    setup: onList({ delete: { disabled: true } }),
    run: async (user) => {
      await user.open('order');
      await user.selectRow('New chain');
      await user.sees('commands', ['New', 'Save (off)', 'Delete (off)']);
    },
  },
  {
    name: 'actions run in the order they wait for each other',
    setup: onForm({ Accept: accept }),
    run: async (user) => {
      await user.open('order/o1');
      await user.command('Accept');
      await user.sends([{ to: 'PATCH Orders/o1', body: { status: 2 } }]);
    },
  },
  {
    name: 'the workflow of a command fails',
    setup: { ...printOrder, ...onForm({ Print: print }) },
    run: async (user) => {
      await user.open('order/o1');
      await user.command('Print');
      await user.fill('Copies', '2');
      await user.answer('Start');
      const run = {
        to: 'POST Orders/o1/workflows/PrintOrder/runs',
        body: { trigger: 'Manual', payload: { copies: '2', selection: [] } },
      };
      await user.sends([run]);
      await user.workflowEnds();
      const open = { title: 'Print the order', buttons: ['Start', 'Annuller'] };
      await user.sees('dialog', { ...open, buttons: [] }, differs('failureIsTold', open));
      await user.shows('The printer is out of paper', false, differs('failureIsTold', true));
      await user.inNewUi('failureIsTold', async () => {
        await user.answer('Start');
        await user.sends([run]);
        await user.workflowEnds();
      });
    },
  },
  {
    name: 'a form can be without Save',
    setup: onForm({ save: { visible: false } }),
    run: async (user) => {
      await user.open('order/o1');
      await user.sees('commands', ['New', 'Save (off)'], differs('saveCanBeHidden', ['New']));
    },
  },
  {
    name: 'a field is there while its expression is true',
    setup: {
      ...visibleByPaid,
      manifest: changeEntity(
        'Order',
        withFields([
          [attribute('Paid', 'boolean')],
          [attribute('Receipt', 'string'), { visible: "@equals(formvalue('paid'), true)" }],
        ]),
      ),
    },
    run: async (user) => {
      await user.open('order/o1');
      await user.sees('fields', { Name: 'New chain', Paid: true, Receipt: '' });
      await user.toggle('Paid');
      await user.sees('fields', { Name: 'New chain', Paid: false });
      await user.toggle('Paid');
      await user.sees('fields', { Name: 'New chain', Paid: true, Receipt: '' });
    },
  },
]);
