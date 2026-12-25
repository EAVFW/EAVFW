import { changeEntity, withFields } from '../app/changeEntity';
import { lookup } from '../app/defineEntity';
import { describeParity } from '../harness/describeParity';
import { differs } from '../harness/differences';

const customerIs = (name: string) => ({
  Name: '',
  'Customer *': name,
  Status: '',
  Received: '',
  Paid: false,
});

describeParity([
  {
    name: 'the choices are the records of the other table',
    run: async (user) => {
      await user.open('order/new');
      await user.openChoices('Customer');
      await user.sees(
        'options',
        ['Birch Bikes', 'Alder Inn', 'Cedar School'],
        differs('choicesByName', ['Alder Inn', 'Birch Bikes', 'Cedar School']),
      );
    },
  },
  {
    name: 'typing narrows the choices',
    run: async (user) => {
      await user.open('order/new');
      await user.openChoices('Customer');
      await user.fill('Customer', 'ced');
      await user.sees('options', ['Cedar School']);
      await user.choose('Customer', 'Cedar School');
      await user.sees(
        'fields',
        customerIs('ced'),
        differs('chosenNameShown', customerIs('Cedar School')),
      );
    },
  },
  {
    name: 'another record is chosen',
    run: async (user) => {
      await user.open('order/o1');
      await user.choose('Customer', 'Cedar School');
      await user.command('Save');
      await user.sends([{ to: 'PATCH Orders/o1', body: { customerid: 'c3' } }]);
    },
  },
  {
    name: 'Enter in an open list changes nothing',
    run: async (user) => {
      await user.open('order/o1');
      await user.openChoices('Customer');
      await user.keys('{Enter}');
      await user.sees('commands', ['New', 'Save (off)']);
    },
  },
  {
    name: 'an erased name can be saved at once',
    run: async (user) => {
      await user.open('order/o1');
      await user.openChoices('Customer');
      await user.fill('Customer', '');
      await user.sees('commands', ['New', 'Save']);
    },
  },
  {
    name: 'Enter after an erased name erases it',
    setup: {
      manifest: changeEntity('Order', withFields([[lookup('Customer', 'Customer')]])),
    },
    run: async (user) => {
      await user.open('order/o1');
      await user.fill('Customer', '');
      await user.keys('{Enter}');
      await user.command('Save');
      await user.sends([{ to: 'PATCH Orders/o1', body: { customerid: null } }]);
    },
  },
  {
    name: 'a dialog starts in its first field',
    run: async (user) => {
      await user.open('order/new');
      await user.createFor('Customer');
      await user.fill('City', 'Dune');
      await user.sees('errors', {}, differs('requiredFirst', { Name: 'Udfyld feltet' }));
    },
  },
  {
    name: 'a record is made for the lookup, and saved with this one',
    run: async (user) => {
      await user.open('order/new');
      await user.createFor('Customer');
      await user.sees('fields', { 'Name *': '', City: '' });
      await user.fill('Name', 'Dune Hotel');
      await user.answer('Save', differs('appLanguage', 'Gem'));
      await user.sees('dialog', null);
      await user.sees(
        'fields',
        customerIs(''),
        differs('dialogCreatesAtOnce', customerIs('Dune Hotel')),
      );
      await user.fill('Name', 'Lamp');
      await user.command('Save');
      await user.sends(
        [{ to: 'POST Orders', body: { name: 'Lamp' } }],
        differs('dialogCreatesAtOnce', [
          { to: 'POST Orders', body: { name: 'Lamp', customer: { name: 'Dune Hotel' } } },
        ]),
      );
    },
  },
]);
