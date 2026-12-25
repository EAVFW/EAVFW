import { changeEntity, withForm, withView } from '../app/changeEntity';
import { approveCommand } from '../extensions/approveCommand';
import { finishCommand } from '../extensions/finishCommand';
import { remindCommand } from '../extensions/remindCommand';
import { describeParity } from '../harness/describeParity';
import { differs } from '../harness/differences';
import type { AppSetup } from '../harness/Ui';

const SAVED = 'Entity have been saved!';
const onList = (ribbon: object) => ({ manifest: changeEntity('Order', withView({ ribbon })) });
const onForm = (ribbon: object) => ({ manifest: changeEntity('Order', withForm({ ribbon })) });

const acceptInTwoSteps = {
  Accept: {
    text: 'Accept',
    workflow: {
      actions: {
        Fill: { type: 'UpdateRecord', inputs: { data: { status: 2 } } },
        Store: { type: 'SaveForm', runAfter: { Fill: ['Succeeded'] } },
      },
    },
  },
};

const receipt = { workflow: 'SendReceipt', text: 'Send receipt', title: 'Send a receipt' };

/** A workflow that asks for a name and is never done. */
const sendReceipt: Partial<AppSetup> = {
  inOldUi: ({ RegisterWorkflowRibbonButton }) => RegisterWorkflowRibbonButton('Receipt', receipt),
  workflows: {
    SendReceipt: {
      metadata: {
        schema: {
          type: 'object',
          required: ['name'],
          properties: { name: { type: 'string', title: 'Title' } },
        },
      },
      isEndless: true,
    },
  },
};

const archive = { workflow: 'ArchiveOrder', title: 'Archive', text: 'Archive' };

/** A workflow that asks for nothing, and changes the first order. */
const archiveOrder: Partial<AppSetup> = {
  inOldUi: ({ RegisterWorkflowRibbonButton }) => RegisterWorkflowRibbonButton('Archive', archive),
  workflows: {
    ArchiveOrder: {
      run: (_, { Orders }) => void Object.assign(Orders[0], { name: 'New chain (archived)' }),
    },
  },
};

const archived = { selection: [] };

describeParity([
  {
    name: 'a command of the app works on the selected rows',
    setup: { ...remindCommand, ...onList({ Remind: {} }) },
    run: async (user) => {
      await user.open('order');
      await user.sees('commands', ['New', 'Save (off)', 'Delete (off)', 'Remind (off)']);
      await user.selectRow('New chain');
      await user.sees('commands', ['New', 'Save (off)', 'Delete', 'Remind']);
      await user.command('Remind');
      await user.sends([{ to: 'POST reminders', body: { orders: ['o1'] } }]);
    },
  },
  {
    name: 'a command can show the list anew',
    setup: {
      ...finishCommand,
      manifest: changeEntity('Order', withView({ columns: { Name: {} }, ribbon: { Finish: {} } })),
    },
    run: async (user) => {
      await user.open('order');
      await user.command('Finish');
      await user.sends([{ to: 'PATCH Orders/o1', body: { name: 'New chain (done)' } }]);
      const names = ['New chain', 'Brake pads', 'Oven door'];
      const newNames = ['New chain (done)', 'Brake pads', 'Oven door'];
      await user.sees('rows', names, differs('listShownAnew', newNames));
    },
  },
  {
    name: 'a command with roles is there for those who have them',
    setup: onList({ Export: { text: 'Export', roles: { allowed: ['Manager'] } } }),
    run: async (user) => {
      await user.open('order');
      await user.sees(
        'commands',
        ['New', 'Save (off)', 'Delete (off)', 'Export'],
        differs('commandsFollowRoles', ['New', 'Save (off)', 'Delete (off)']),
      );
    },
  },
  {
    name: 'a command nothing answers to',
    setup: onList({ Export: { text: 'Export' } }),
    run: async (user) => {
      await user.open('order');
      await user.sees(
        'commands',
        ['New', 'Save (off)', 'Delete (off)', 'Export'],
        differs('commandsNeedCode', ['New', 'Save (off)', 'Delete (off)']),
      );
    },
  },
  {
    name: 'a command on a form asks, changes the record and saves it',
    setup: { ...approveCommand, ...onForm({ Approve: {} }) },
    run: async (user) => {
      await user.open('order/o1');
      await user.command('Approve');
      await user.answer('Yes');
      await user.sees('commands', ['New', 'Save (off)', 'Approve (off)']);
      await user.sends([{ to: 'PATCH Orders/o1', body: { status: 1 } }]);
      await user.seesText('The order is approved');
    },
  },
  {
    name: 'a command of the manifest alone fills in values and saves',
    setup: onForm(acceptInTwoSteps),
    run: async (user) => {
      await user.open('order/o1');
      await user.command('Accept');
      await user.sees('messages', [SAVED], differs('appLanguage', ['Gemt']));
      await user.sends([{ to: 'PATCH Orders/o1', body: { status: 2 } }]);
    },
  },
  {
    name: 'a workflow asks for what it needs before it starts, for the record of the form',
    setup: { ...sendReceipt, ...onForm({ Receipt: receipt }) },
    run: async (user) => {
      await user.open('order/o1');
      await user.command('Send receipt');
      await user.seesText('Send a receipt');
      await user.fill('Title', 'Marc');
      await user.fill('Title', 'March');
      await user.answer('Start');
      const body = { trigger: 'Manual', payload: { name: 'March', selection: [] } };
      await user.sends([{ to: 'POST Orders/o1/workflows/SendReceipt/runs', body }]);
    },
  },
  {
    name: 'a workflow above a list starts with the values of the selected row',
    setup: { ...sendReceipt, ...onList({ Receipt: receipt }) },
    run: async (user) => {
      await user.open('order');
      await user.selectRow('New chain');
      await user.command('Send receipt');
      await user.sees('fields', { 'Title *': 'New chain' });
      await user.fill('Title', 'Marc');
      await user.fill('Title', 'March');
      await user.answer('Start');
      const payload = { name: 'March', selection: [{ id: 'o1', $type: 'order' }] };
      const to = 'workflows/SendReceipt/runs';
      await user.sends(
        [{ to: `POST Orders/undefined/${to}`, body: { trigger: 'Manual', payload } }],
        differs('workflowWithoutRecord', [{ to: `POST ${to}`, body: payload }]),
      );
      await user.workflowGets(payload);
    },
  },
  {
    name: 'commands are in the order the manifest gives them',
    setup: {
      ...sendReceipt,
      ...onForm({
        Receipt: { ...receipt, data: { order: -2 } },
        Late: { ...acceptInTwoSteps.Accept, text: 'Late' },
        Between: { ...acceptInTwoSteps.Accept, text: 'Between', data: { order: 0.5 } },
        First: { ...acceptInTwoSteps.Accept, text: 'First', data: { order: -1 } },
      }),
    },
    run: async (user) => {
      await user.open('order/o1');
      const ordered = ['First', 'New', 'Between', 'Save (off)'];
      await user.sees(
        'commands',
        [...ordered, 'Send receipt', 'Late'],
        differs('workflowsInOrder', ['Send receipt', ...ordered, 'Late']),
      );
    },
  },
  {
    name: 'New keeps the values in the address',
    run: async (user) => {
      await user.open('order/o3?customerid=c1');
      await user.command('New');
      await user.sees('place', 'order/new?customerid=c1');
    },
  },
  {
    name: 'a workflow that asks for nothing',
    setup: {
      ...archiveOrder,
      manifest: changeEntity(
        'Order',
        withView({
          columns: { Name: {} },
          ribbon: { Archive: archive },
        }),
      ),
    },
    run: async (user) => {
      await user.open('order');
      await user.command('Archive');
      const started = [{ to: 'POST workflows/ArchiveOrder/runs', body: archived }];
      await user.sends([], differs('startsAtOnce', started));
      const names = ['New chain', 'Brake pads', 'Oven door'];
      const newNames = ['New chain (archived)', 'Brake pads', 'Oven door'];
      await user.sees('rows', names, differs('startsAtOnce', newNames));
    },
  },
]);
