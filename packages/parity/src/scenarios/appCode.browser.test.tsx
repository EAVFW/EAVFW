import { changeEntity, withFields, withForm, withView } from '../app/changeEntity';
import { attachControl } from '../extensions/attachControl';
import { exportView } from '../extensions/exportView';
import { finishCommand } from '../extensions/finishCommand';
import { invoiceCommand } from '../extensions/invoiceCommand';
import { noteCommand } from '../extensions/noteCommand';
import { remindCommand } from '../extensions/remindCommand';
import { describeParity } from '../harness/describeParity';
import { differs } from '../harness/differences';

const NAMES = ['New chain', 'Brake pads', 'Oven door'];
const onForm = (ribbon: object) => ({ manifest: changeEntity('Order', withForm({ ribbon })) });
const invoice = { to: 'POST Orders/o1/workflows/MakeInvoice/runs' };

describeParity([
  {
    name: 'a command opens a dialog of the app',
    setup: { ...noteCommand, ...onForm({ Note: {} }) },
    run: async (user) => {
      await user.open('order/o1');
      await user.command('Add note');
      const title = 'Add a note';
      const actionFirst = differs('actionFirst', { title, buttons: ['Send', 'Cancel'] });
      await user.sees('dialog', { title, buttons: ['Cancel', 'Send'] }, actionFirst);
      await user.press('Use the usual note');
      await user.answer('Send');
      await user.sends([{ to: 'POST notes', body: { order: 'o1', text: 'Call first' } }]);
      await user.sees('dialog', null);
    },
  },
  {
    name: 'code of the app starts a workflow, says how it goes and shows the record anew',
    setup: {
      ...invoiceCommand,
      ...onForm({ Invoice: {} }),
      workflows: {
        MakeInvoice: {
          run: (_, { Orders }) => void Object.assign(Orders[0], { name: 'New chain (invoiced)' }),
        },
      },
    },
    run: async (user) => {
      await user.open('order/o1');
      await user.command('Invoice');
      const body = { trigger: 'Manual', payload: { copies: 2 } };
      await user.sends([{ ...invoice, body }]);
      await user.sees('messages', ['The invoice is made']);
      const shownAnew = differs('recordShownAnew', ['New chain (invoiced)', 'Order']);
      await user.sees('header', ['New chain', 'Order'], shownAnew);
      await user.sees('isWorking', false);
    },
  },
  {
    name: 'work of the app shows that it is going on',
    setup: {
      ...invoiceCommand,
      ...onForm({ Invoice: {} }),
      workflows: { MakeInvoice: { isEndless: true } },
    },
    run: async (user) => {
      await user.open('order/o1');
      await user.sees('isWorking', false);
      await user.command('Invoice');
      await user.sees('messages', ['Making the invoice']);
      await user.sees('isWorking', true);
      await user.sends([{ ...invoice, body: { trigger: 'Manual', payload: { copies: 2 } } }]);
    },
  },
  {
    name: 'a page of the app adds a command above its list',
    setup: {
      ...exportView,
      manifest: changeEntity('Order', withView({ type: 'Export', columns: { Name: {} } })),
    },
    run: async (user) => {
      await user.open('order');
      await user.sees('rows', NAMES);
      await user.sees('commands', ['New', 'Save (off)', 'Delete (off)', 'Export']);
      await user.selectRow('Brake pads');
      await user.command('Export');
      await user.sends([{ to: 'POST exports', body: { orders: ['o2'] } }]);
    },
  },
  {
    name: 'a list on a form has the commands of its view',
    setup: {
      ...remindCommand,
      manifest: changeEntity('Order', withView({ ribbon: { Remind: {} }, columns: { Name: {} } })),
    },
    run: async (user) => {
      await user.open('customer/c1?tabName=ORDERS');
      const standard = ['New Order', 'Delete (off)'];
      const standardFirst = differs('standardFirst', [...standard, 'Remind (off)']);
      await user.sees('listCommands', ['Remind (off)', ...standard], standardFirst);
      await user.selectRow('Brake pads');
      await user.listCommand('Remind');
      await user.sends([{ to: 'POST reminders', body: { orders: ['o2'] } }]);
      await user.sees('commands', ['New', 'Save (off)']);
    },
  },
  {
    name: 'a tab has commands of its own',
    setup: {
      ...noteCommand,
      manifest: changeEntity('Customer', (entity) => {
        const layout = entity.forms?.Main?.layout as { tabs: Record<string, object> };
        const { GENERAL, ORDERS } = layout.tabs;
        return withForm({
          layout: { tabs: { GENERAL, ORDERS: { ...ORDERS, ribbon: { Note: {} } } } },
        })(entity);
      }),
    },
    run: async (user) => {
      const standard = ['New', 'Save (off)'];
      await user.open('customer/c1');
      await user.sees('commands', standard);
      await user.openTab('Orders');
      await user.sees('commands', standard, differs('tabCommands', [...standard, 'Add note']));
      await user.openTab('General');
      await user.sees('commands', standard);
    },
  },
  {
    name: 'a command shows a list on a form anew',
    setup: {
      ...finishCommand,
      manifest: changeEntity('Order', withView({ ribbon: { Finish: {} }, columns: { Name: {} } })),
    },
    run: async (user) => {
      await user.open('customer/c1?tabName=ORDERS');
      await user.listCommand('Finish');
      await user.sends([{ to: 'PATCH Orders/o1', body: { name: 'New chain (done)' } }]);
      const shownAnew = differs('listShownAnew', ['New chain (done)', 'Brake pads']);
      await user.sees('rows', ['New chain', 'Brake pads'], shownAnew);
    },
  },
  {
    name: 'a control saves first and then goes on',
    setup: {
      ...attachControl,
      manifest: changeEntity(
        'Order',
        withFields([
          [{ displayName: 'Files', logicalName: 'files', type: 'string' }, { control: 'Attach' }],
        ]),
      ),
    },
    run: async (user) => {
      await user.open('order/o1');
      await user.press('Attach a file');
      await user.sends([{ to: 'POST attachments', body: { order: 'o1' } }]);
      await user.fill('Name', 'New chains');
      await user.press('Attach a file');
      await user.sends([
        { to: 'PATCH Orders/o1', body: { name: 'New chains' } },
        { to: 'POST attachments', body: { order: 'o1' } },
      ]);
    },
  },
]);
