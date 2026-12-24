import { changeEntity, withView } from '../app/changeEntity';
import { place, tab } from '../app/defineEntity';
import type { EntityEntry } from '../app/defineEntity';
import { CHAIN, PADS } from '../app/shownRows';
import { describeParity } from '../harness/describeParity';
import { differs } from '../harness/differences';

const quickForm = {
  type: 'QuickCreate',
  name: 'Quick',
  layout: { tabs: { GENERAL: tab('General', 'LEFT') } },
  columns: { Name: place('GENERAL') },
};

/** The New above the orders of a customer opens a dialog, and the orders are saved with it. */
const withQuickOrders = changeEntity('Order', (order: EntityEntry) => ({
  ...withView({ ribbon: { new: { supportQuickCreate: true } } })(order),
  forms: { ...order.forms, Quick: quickForm },
}));

describeParity([
  {
    name: 'a tab lists the records that point at this one',
    run: async (user) => {
      await user.open('customer/c1');
      await user.sees('tabs', ['> General', 'Orders']);
      await user.openTab('Orders');
      await user.sees('listCommands', ['New Order', 'Delete (off)']);
      await user.sees('rows', [CHAIN, PADS]);
      await user.sees('pager', '1 - 2 of 2 (0 selected)');
    },
  },
  {
    name: 'its columns sort',
    run: async (user) => {
      await user.open('customer/c1?tabName=ORDERS');
      await user.sort('Name', 'A to Z');
      await user.sees('rows', [PADS, CHAIN]);
    },
  },
  {
    name: 'its New fills in the record it belongs to',
    run: async (user) => {
      await user.open('customer/c1?tabName=ORDERS');
      await user.listCommand('New Order');
      await user.sees('place', 'order/new?customerid=c1');
      await user.fill('Name', 'Pump');
      await user.command('Save');
      await user.sends([{ to: 'POST Orders', body: { customerid: 'c1', name: 'Pump' } }]);
    },
  },
  {
    name: 'a row opens its record',
    run: async (user) => {
      await user.open('customer/c1?tabName=ORDERS');
      await user.follow('Brake pads');
      await user.sees('header', ['Brake pads', 'Order']);
      await user.back();
      await user.sees('place', 'customer/c1?tabName=ORDERS');
    },
  },
  {
    name: 'its Delete deletes the selected rows',
    run: async (user) => {
      await user.open('customer/c1?tabName=ORDERS');
      await user.selectRow('Brake pads');
      await user.sees('listCommands', ['New Order', 'Delete']);
      await user.listCommand('Delete');
      await user.sees(
        'dialog',
        null,
        differs('deleteAsksFirst', { title: 'Slet 1 post?', buttons: ['Slet', 'Annuller'] }),
      );
      await user.inNewUi('deleteAsksFirst', () => user.answer('Slet'));
      await user.sees('rows', [CHAIN]);
      await user.sends([{ to: 'DELETE Orders/o2' }]);
    },
  },
  {
    name: 'two are created in a dialog, and saved with the record',
    setup: { manifest: withQuickOrders },
    run: async (user) => {
      await user.open('customer/c1?tabName=ORDERS');
      for (const name of ['Pump', 'Valve']) {
        await user.listCommand('New Order');
        await user.fill('Name', name);
        await user.answer('Save', differs('appLanguage', 'Gem'));
        await user.sees('dialog', null);
      }
      await user.command('Save');
      const orders = [{ name: 'Pump' }, { name: 'Valve' }];
      await user.sends([{ to: 'PATCH Customers/c1', body: { orders } }]);
    },
  },
  {
    name: 'a new record cannot have any yet',
    run: async (user) => {
      await user.open('customer/new');
      await user.sees('tabs', ['General (off)', 'Orders (off)']);
    },
  },
]);
