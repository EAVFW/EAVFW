import { changeEntity, withView } from '../app/changeEntity';
import { place } from '../app/defineEntity';
import type { EntityEntry, Settings } from '../app/defineEntity';
import { withNotes } from '../app/moreEntities';
import { makeOrders, makeTables } from '../app/tables';
import { boardView, loudCell, padsView } from '../extensions/panels';
import { remindCommand } from '../extensions/remindCommand';
import { describeParity } from '../harness/describeParity';
import { differs } from '../harness/differences';

const PHONE = 600;
const ORDERS = 'customer/c1?tabName=ORDERS';

const cards = {
  mobile: true,
  columns: {
    Name: { useAsCardTitle: true },
    Customer: { useAsCardSubtitle: true },
    Status: {},
    Price: { displayName: 'To pay' },
  },
};

/** The orders on a customer, shown through a view with these settings. */
const withRelated = (view: Settings) =>
  changeEntity('Order', (entity: EntityEntry) => withView(view)(entity));

/** New orders are made in a small form, from the list on this tab of a customer. */
const withQuickCreate = (tabName: string, more: Settings = {}) =>
  changeEntity('Order', (entity) => {
    const { Main } = entity.forms ?? {};
    const { Customer } = entity.attributes as Record<string, Settings>;
    const Quick = {
      type: 'QuickCreate',
      name: 'Quick',
      layout: { tabs: { GENERAL: Main?.layout.tabs.GENERAL } },
      columns: { Name: place('GENERAL'), ...more },
    };
    const type = {
      ...(Customer.type as Settings),
      forms: { Main: { type: 'Main', name: 'Main', ...place(tabName) } },
    };
    return {
      ...withView({ ribbon: { new: { supportQuickCreate: true } } })(entity),
      attributes: { ...entity.attributes, Customer: { ...Customer, type } },
      forms: { ...entity.forms, Quick },
    };
  });

describeParity([
  {
    name: 'a column can come from the record a lookup points at',
    setup: {
      manifest: changeEntity(
        'Order',
        withView({ columns: { Name: {}, 'Customer/City': { displayName: 'City' } } }),
      ),
    },
    run: async (user) => {
      await user.open('order');
      await user.sees('columns', ['Name', 'City']);
      await user.sees('rows', ['New chain | Aarhus', 'Brake pads | Aarhus', 'Oven door | Odense']);
    },
  },
  {
    name: 'a column can point at records of several kinds',
    setup: withNotes,
    run: async (user) => {
      await user.open('note');
      await user.sees('rows', ['Call back | Birch Bikes', 'Order more | Brake pads']);
    },
  },
  {
    name: 'the app draws a cell',
    setup: {
      ...loudCell,
      manifest: changeEntity(
        'Customer',
        withView({ columns: { Name: {}, City: { control: 'Loud' } } }),
      ),
    },
    run: async (user) => {
      await user.open('customer');
      await user.sees('rows', ['Birch Bikes | AARHUS', 'Alder Inn | ODENSE', 'Cedar School | ']);
    },
  },
  {
    name: 'the app draws a whole view',
    setup: { ...boardView, manifest: changeEntity('Customer', withView({ type: 'Board' })) },
    run: async (user) => {
      await user.open('customer');
      await user.seesText('A board');
      await user.sees('rows', []);
    },
  },
  {
    name: 'the app changes the query and the headers of a list',
    setup: {
      ...padsView,
      manifest: changeEntity('Order', withView({ type: 'Pads', columns: { Name: {} } })),
    },
    run: async (user) => {
      await user.open('order');
      await user.sees('rows', ['Brake pads']);
      await user.seesText('Name!');
    },
  },
  {
    name: 'the app draws a list in a form',
    setup: { ...boardView, manifest: withRelated({ control: 'Board' }) },
    run: async (user) => {
      await user.open(ORDERS);
      await user.seesText('A board with 2 cards');
      await user.sees('listCommands', ['New Order', 'Delete (off)']);
    },
  },
  {
    name: 'a list in a form can have small pages',
    setup: { manifest: withRelated({ paging: { pageSize: 1 } }) },
    run: async (user) => {
      await user.open(ORDERS);
      await user.sees('pager', '1 - 1 of 2 (0 selected)');
      await user.nextPage();
      await user.sees('pager', '2 - 2 of 2 (0 selected)');
    },
  },
  {
    name: 'a list in a form can be without pages',
    setup: {
      manifest: withRelated({ paging: false, columns: { Name: {} } }),
      tables: { ...makeTables(), Orders: makeOrders(3) },
    },
    run: async (user) => {
      await user.open(ORDERS);
      await user.sees('rows', ['Order 1', 'Order 2', 'Order 3']);
      await user.sees('pager', '');
    },
  },
  {
    name: 'a list in a form can be without New and Delete',
    setup: {
      manifest: withRelated({ ribbon: { new: { visible: false }, delete: { visible: false } } }),
    },
    run: async (user) => {
      await user.open(ORDERS);
      await user.sees('pager', '1 - 2 of 2 (0 selected)');
      await user.sees('listCommands', []);
    },
  },
  {
    name: 'New of a list in a form can open a small form',
    setup: { manifest: withQuickCreate('ORDERS') },
    run: async (user) => {
      await user.open(ORDERS);
      await user.listCommand('New Order');
      await user.sees('fields', { Name: '' });
      await user.fill('Name', 'Pump');
      await user.answer('Save', differs('appLanguage', 'Gem'));
      await user.sees('dialog', null);
      await user.command('Save');
      await user.sends([{ to: 'PATCH Customers/c1', body: { orders: [{ name: 'Pump' }] } }]);
    },
  },
  {
    name: 'a new record knows whose list it is in',
    setup: { manifest: withQuickCreate('ORDERS', { Customer: place('GENERAL') }) },
    run: async (user) => {
      await user.open(ORDERS);
      await user.listCommand('New Order');
      await user.sees(
        'fields',
        { Name: '', 'Customer *': '' },
        differs('knownRecord', { Name: '', Customer: '' }),
      );
      await user.fill('Name', 'Pump');
      await user.answer('Save', differs('appLanguage', 'Gem'));
      await user.sees('dialog', null);
      await user.command('Save');
      await user.sends([{ to: 'PATCH Customers/c1', body: { orders: [{ name: 'Pump' }] } }]);
    },
  },
  {
    name: 'a new record can have others with it from the start',
    setup: { manifest: withQuickCreate('GENERAL') },
    run: async (user) => {
      await user.open('customer/new');
      await user.fill('Name', 'Dune Hotel');
      await user.listCommand('New Order');
      await user.fill('Name', 'Pump');
      await user.answer('Save', differs('appLanguage', 'Gem'));
      await user.sees('dialog', null);
      await user.seesText('Pump');
      await user.command('Save');
      const withOrder = (order: object) => [
        { to: 'POST Customers', body: { name: 'Dune Hotel', orders: [order] } },
      ];
      await user.sends(
        withOrder({ name: 'Pump', entityName: 'order' }),
        differs('onlyValuesAreSent', withOrder({ name: 'Pump' })),
      );
    },
  },
  {
    name: 'a list can be cards on a phone',
    setup: { manifest: changeEntity('Order', withView(cards)) },
    width: PHONE,
    run: async (user) => {
      await user.open('order');
      await user.sees(
        'cards',
        [
          'New chain Birch Bikes Status: To pay: 249.5',
          'Brake pads Birch Bikes Status: To pay: 180',
          'Oven door Alder Inn Status: Closed To pay:',
        ],
        differs('choiceNamesOnCards', [
          'New chain Birch Bikes Status: Åben To pay: 249.5',
          'Brake pads Birch Bikes Status: Klar To pay: 180',
          'Oven door Alder Inn Status: Closed To pay:',
        ]),
      );
      await user.sees('rows', []);
    },
  },
  {
    name: 'a card has the commands of its record',
    setup: {
      ...remindCommand,
      manifest: changeEntity('Order', withView({ ...cards, ribbon: { Remind: {} } })),
    },
    width: PHONE,
    run: async (user) => {
      await user.open('order');
      await user.pressOn('Brake pads', 'Remind');
      const remind = (...orders: string[]) => [{ to: 'POST reminders', body: { orders } }];
      await user.sends(remind('o1', 'o2'), differs('cardIsOneRecord', remind('o2')));
    },
  },
  {
    name: 'a list that has no cards is a table on a phone too',
    width: PHONE,
    run: async (user) => {
      await user.open('customer');
      await user.sees('rows', ['Birch Bikes | Aarhus', 'Alder Inn | Odense', 'Cedar School | ']);
    },
  },
]);
