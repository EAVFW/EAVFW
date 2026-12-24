import { describeParity } from '../harness/describeParity';
import { differs } from '../harness/differences';
import { makeOrders, makeTables } from '../app/tables';

const COLUMNS = ['Name', 'Customer', 'Status', 'Received', 'Price', 'Paid'];
const CHAIN = 'New chain | Birch Bikes | Åben | 04-03-2026 09:30:00 | 249.5 | true';
const PADS = 'Brake pads | Birch Bikes | Klar |  | 180 | ';
const DOOR = 'Oven door | Alder Inn | Closed | 06-03-2026 09:30:00 |  | ';

describeParity([
  {
    name: 'a list shows the columns of its first view',
    run: async (user) => {
      await user.open('order');
      await user.sees('columns', COLUMNS);
      await user.sees('rows', [CHAIN, PADS, DOOR]);
      await user.sees('pager', '1 - 3 of 3 (0 selected)');
      await user.sees('commands', ['New', 'Save (off)', 'Delete (off)']);
      await user.reads('Orders', '$top=100&$skip=0');
    },
  },
  {
    name: 'a view has its own address and columns',
    run: async (user) => {
      await user.open('order');
      await user.sees('view', 'All');
      await user.chooseView('ByName');
      await user.sees('place', 'order?view=ByName');
      await user.sees('columns', ['Name', 'Status']);
    },
  },
  {
    name: 'the name in a row opens the record',
    run: async (user) => {
      await user.open('order');
      await user.follow('Brake pads');
      await user.sees('place', 'order/o2');
      await user.sees('header', ['Brake pads', 'Order']);
    },
  },
  {
    name: 'a double click on a row opens the record',
    run: async (user) => {
      await user.open('order');
      await user.openRow('Oven door');
      await user.sees('header', ['Oven door', 'Order']);
    },
  },
  {
    name: 'a lookup in a row opens the other record',
    run: async (user) => {
      await user.open('order');
      await user.follow('Alder Inn');
      await user.sees('place', 'customer/c2');
      await user.sees('header', ['Alder Inn', 'Customer']);
    },
  },
  {
    name: 'a column sorts both ways',
    run: async (user) => {
      await user.open('order');
      await user.sort('Name', 'A to Z');
      await user.sees('rows', [PADS, CHAIN, DOOR]);
      await user.reads('Orders', '$orderby=name asc&$top=100&$skip=0');
      await user.sort('Name', 'Z to A');
      await user.sees('rows', [DOOR, CHAIN, PADS]);
    },
  },
  {
    name: 'selected rows are deleted',
    run: async (user) => {
      await user.open('order');
      await user.selectRow('New chain');
      await user.sees('commands', ['New', 'Save (off)', 'Delete']);
      await user.sees(
        'pager',
        '1 - 3 of 3 (0 selected)',
        differs('selectedCount', '1 - 3 of 3 (1 selected)'),
      );
      await user.command('Delete');
      await user.sees(
        'dialog',
        null,
        differs('deleteAsksFirst', { title: 'Slet 1 post?', buttons: ['Slet', 'Annuller'] }),
      );
      await user.inNewUi('deleteAsksFirst', () => user.answer('Slet'));
      await user.sees('rows', [PADS, DOOR]);
      await user.sends([{ to: 'DELETE Orders/o1' }]);
    },
  },
  {
    name: 'a long list has pages',
    setup: { tables: { ...makeTables(), Orders: makeOrders(230) } },
    run: async (user) => {
      await user.open('order');
      await user.sees('pager', '1 - 100 of 230 (0 selected)');
      await user.nextPage();
      await user.sees('pager', '101 - 200 of 230 (0 selected)');
      await user.reads('Orders', '$top=100&$skip=100');
      await user.nextPage();
      await user.sees('pager', '201 - 230 of 230 (0 selected)');
    },
  },
]);
