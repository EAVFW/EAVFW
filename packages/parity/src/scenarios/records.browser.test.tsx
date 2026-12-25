import { describeParity } from '../harness/describeParity';
import { differs } from '../harness/differences';

const SAVED = 'Entity have been saved!';
const GENERAL = {
  Name: 'New chain',
  'Customer *': 'Birch Bikes',
  Status: 'Åben',
  Received: '2026-03-04T09:30',
  Paid: true,
};

describeParity([
  {
    name: 'a record shows its values, one tab at a time',
    run: async (user) => {
      await user.open('order/o1');
      await user.sees('header', ['New chain', 'Order']);
      await user.sees('commands', ['New', 'Save (off)']);
      await user.sees('tabs', ['> General', 'Money']);
      await user.sees('fields', GENERAL);
      await user.openTab('Money');
      await user.sees('tabs', ['General', '> Money']);
      await user.sees('place', 'order/o1?tabName=MONEY');
      await user.sees(
        'fields',
        { Price: '249.5', Parts: '1' },
        differs('numbersInLanguage', { Price: '249,5', Parts: '1' }),
      );
    },
  },
  {
    name: 'a tab has its own address',
    run: async (user) => {
      await user.open('order/o1?tabName=MONEY');
      await user.sees('tabs', ['General', '> Money']);
    },
  },
  {
    name: 'a change is saved',
    run: async (user) => {
      await user.open('order/o1');
      await user.fill('Name', 'Chain and ring');
      await user.sees('commands', ['New', 'Save']);
      await user.command('Save');
      await user.sees('messages', [SAVED], differs('appLanguage', ['Gemt']));
      await user.sends([{ to: 'PATCH Orders/o1', body: { name: 'Chain and ring' } }]);
      await user.sendsUnchanged(true, differs('savesOnlyChanges', false));
      await user.sees('fields', { ...GENERAL, Name: 'Chain and ring' });
      await user.sees('commands', ['New', 'Save (off)']);
      await user.fill('Name', 'Chain, ring and pedals');
      await user.sees('commands', ['New', 'Save']);
      await user.command('Save');
      const name = 'Chain, ring and pedals';
      const asFirstRead = { modifiedon: '2026-03-04T09:30:00Z', rowversion: 'AAAAAAAAB4=' };
      await user.sends(
        [{ to: 'PATCH Orders/o1', body: { name, ...asFirstRead } }],
        differs('savesOnlyChanges', [{ to: 'PATCH Orders/o1', body: { name } }]),
      );
      await user.sees('commands', ['New', 'Save (off)']);
      await user.open('order/o1');
      await user.sees('fields', { ...GENERAL, Name: 'Chain, ring and pedals' });
    },
  },
  {
    name: 'every kind of field is saved as its kind of value',
    run: async (user) => {
      await user.open('order/o2');
      await user.choose('Status', 'Closed');
      await user.fill('Received', '2026-04-05T10:15');
      await user.toggle('Paid');
      await user.openTab('Money');
      await user.fill('Price', '12.5', differs('numbersInLanguage', '12,5'));
      await user.fill('Parts', '7');
      await user.command('Save');
      const received = new Date('2026-04-05T10:15').toISOString();
      const body = { status: 2, received, paid: true, price: 12.5, parts: 7 };
      await user.sends([{ to: 'PATCH Orders/o2', body }]);
    },
  },
  {
    name: 'an emptied field is saved as nothing',
    run: async (user) => {
      await user.open('order/o1?tabName=MONEY');
      await user.fill('Price', '');
      await user.fill('Parts', '');
      await user.command('Save');
      await user.sends([{ to: 'PATCH Orders/o1', body: { price: null, parts: null } }]);
    },
  },
  {
    name: 'Save and Close goes back to where the user came from',
    run: async (user) => {
      await user.open('order');
      await user.follow('Brake pads');
      await user.fill('Name', 'Brakes');
      await user.command('Save and Close');
      await user.sees('place', 'order');
      await user.sends([{ to: 'PATCH Orders/o2', body: { name: 'Brakes' } }]);
    },
  },
  {
    name: 'a new record gets its own address when it is saved',
    run: async (user) => {
      await user.open('order');
      await user.command('New');
      await user.sees('place', 'order/new');
      await user.sees('header', ['Order']);
      await user.sees('tabs', ['General (off)', 'Money (off)']);
      await user.fill('Name', 'Bell');
      await user.choose('Customer', 'Cedar School');
      await user.command('Save');
      await user.sees('place', 'order/created1');
      await user.sees('header', ['Bell', 'Order']);
      await user.sees('tabs', ['> General', 'Money']);
      await user.sends([{ to: 'POST Orders', body: { name: 'Bell', customerid: 'c3' } }]);
      await user.back();
      await user.sees('place', 'order');
    },
  },
  {
    name: 'a new record starts with the values in its address',
    run: async (user) => {
      await user.open('order/new?customerid=c2');
      await user.sees('fields', {
        Name: '',
        'Customer *': 'Alder Inn',
        Status: '',
        Received: '',
        Paid: false,
      });
    },
  },
  {
    name: 'a required field without a value',
    run: async (user) => {
      await user.open('order/new');
      await user.toggle('Paid');
      await user.command('Save');
      await user.sees('errors', {}, differs('requiredFirst', { Customer: 'Udfyld feltet' }));
      await user.sends([{ to: 'POST Orders', body: { paid: true } }], differs('requiredFirst', []));
    },
  },
  {
    name: 'the server refuses a value',
    run: async (user) => {
      await user.open('customer/c3');
      await user.fill('Name', 'Birch Bikes');
      await user.command('Save');
      await user.sends([{ to: 'PATCH Customers/c3', body: { name: 'Birch Bikes' } }]);
      await user.sees(
        'messages',
        ['An error happened!'],
        differs('appLanguage', ['Posten blev ikke gemt']),
      );
      await user.sees('errors', {}, differs('errorsAtFields', { Name: 'Navnet er brugt' }));
    },
  },
]);
