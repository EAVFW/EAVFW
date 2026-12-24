import { describeParity } from '../harness/describeParity';
import { differs } from '../harness/differences';
import type { User } from '../harness/User';

const CHAIN = 'New chain | Birch Bikes | Åben | 04-03-2026 09:30:00 | 249.5 | true';
const PADS = 'Brake pads | Birch Bikes | Klar |  | 180 | ';
const DOOR = 'Oven door | Alder Inn | Closed | 06-03-2026 09:30:00 |  | ';

const readsOrders = (user: User, filter: string) =>
  user.reads('Orders', `$filter=${filter}&$top=100&$skip=0`);

describeParity([
  {
    name: 'text: part of it, until it is cleared',
    run: async (user) => {
      await user.open('order');
      await user.filter('Name', 'Contains', 'pads');
      await user.sees('rows', [PADS]);
      await user.sees('pager', '1 - 1 of 1 (0 selected)');
      await readsOrders(user, "contains(name,'pads')");
      await user.clearFilter('Name');
      await user.sees('rows', [CHAIN, PADS, DOOR]);
    },
  },
  {
    name: 'text: all of it',
    run: async (user) => {
      await user.open('order');
      await user.filter('Name', 'Equals', 'Brake pads');
      await user.sees('rows', [PADS]);
      await readsOrders(user, "name eq 'Brake pads'");
    },
  },
  {
    name: 'a lookup by the name of the other record',
    run: async (user) => {
      await user.open('order');
      await user.filter('Customer', 'Contains', 'ald');
      await user.sees('rows', [DOOR]);
      await readsOrders(user, "contains(customer/name,'ald')");
    },
  },
  {
    name: 'a choice',
    run: async (user) => {
      await user.open('order');
      await user.filter('Status', 'Equals', 'Klar');
      await user.sees('rows', [PADS]);
      await readsOrders(user, 'status eq 1');
    },
  },
  {
    name: 'a number',
    run: async (user) => {
      await user.open('order');
      await user.filter('Price', 'Equals', '180');
      await user.sees('rows', [PADS]);
      await readsOrders(user, 'price eq 180');
    },
  },
  {
    name: 'yes or no',
    run: async (user) => {
      await user.open('order');
      await user.filter('Paid', 'Equals', 'true');
      await user.sees('rows', [CHAIN]);
      await readsOrders(user, 'paid eq true');
    },
  },
  {
    name: 'empty and not empty',
    run: async (user) => {
      await user.open('order');
      await user.filter('Price', 'Empty');
      await user.sees('rows', [DOOR]);
      await readsOrders(user, 'price eq null');
      await user.filter('Price', 'Not Empty');
      await user.sees('rows', [CHAIN, PADS]);
    },
  },
  {
    name: 'a date that is empty',
    run: async (user) => {
      await user.open('order');
      await user.filter('Received', 'Empty');
      await user.sees('rows', [CHAIN, PADS, DOOR], differs('datesCanBeEmpty', [PADS]));
    },
  },
  {
    name: 'two columns together, and the order of a third',
    run: async (user) => {
      await user.open('order');
      await user.filter('Customer', 'Equals', 'Birch Bikes');
      await user.filter('Price', 'Not Empty');
      await user.sort('Price', 'A to Z');
      await user.sees('rows', [PADS, CHAIN]);
    },
  },
  {
    name: 'nothing is found',
    run: async (user) => {
      await user.open('order');
      await user.filter('Name', 'Contains', 'kettle');
      await user.sees('rows', []);
      await user.sees(
        'pager',
        '1 - 0 of 0 (0 selected)',
        differs('emptyPager', '0 - 0 of 0 (0 selected)'),
      );
    },
  },
]);
