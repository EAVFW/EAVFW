import { BOTH_KITS, describeParity } from '../harness/describeParity';
import { differs } from '../harness/differences';
import type { User } from '../harness/User';

const TITLE = 'Data er ikke gemt';

const seesQuestion = (user: User) =>
  user.sees(
    'dialog',
    { title: TITLE, buttons: ['Gem og forsæt', 'Forlad side'] },
    differs('canStay', {
      title: TITLE,
      buttons: ['Gem og fortsæt', 'Forlad siden', 'Bliv her'],
    }),
  );

const leaves = (user: User) => user.answer('Forlad side', differs('appLanguage', 'Forlad siden'));

const NAMES = ['Birch Bikes | Aarhus', 'Alder Inn | Odense', 'Cedar School | '];

describeParity([
  {
    name: 'a link asks before changes are lost',
    run: async (user) => {
      await user.open('order/o1');
      await user.toggle('Paid');
      await user.follow('Customers');
      await seesQuestion(user);
      await leaves(user);
      await user.sees('place', 'customer');
      await user.sees('rows', NAMES);
    },
  },
  {
    name: 'the changes are saved on the way out',
    run: async (user) => {
      await user.open('order/o1');
      await user.toggle('Paid');
      await user.follow('Customers');
      await user.answer('Gem og forsæt', differs('appLanguage', 'Gem og fortsæt'));
      await user.sees('place', 'customer');
      await user.sends([{ to: 'PATCH Orders/o1', body: { paid: false } }]);
    },
  },
  {
    name: 'the next page starts with the new record that was saved on the way out',
    waiting: BOTH_KITS,
    run: async (user) => {
      await user.open('customer/new');
      await user.fill('Name', 'Dune Hotel');
      await user.follow('Orders');
      await user.answer('Gem og forsæt', differs('appLanguage', 'Gem og fortsæt'));
      await user.sees('place', 'order?customerid=created1');
      await user.command('New');
      await user.sees('place', 'order/new?customerid=created1');
      await user.sends([{ to: 'POST Customers', body: { name: 'Dune Hotel' } }]);
    },
  },
  {
    name: 'the way back asks too',
    run: async (user) => {
      await user.open('order');
      await user.follow('New chain');
      await user.toggle('Paid');
      await user.back();
      await seesQuestion(user);
      await leaves(user);
      await user.sees('place', 'order');
    },
  },
  {
    name: 'New asks too',
    run: async (user) => {
      await user.open('order/o1');
      await user.toggle('Paid');
      await user.command('New');
      await seesQuestion(user);
      await leaves(user);
      await user.sees('place', 'order/new');
    },
  },
  {
    name: 'nothing is asked when nothing was changed',
    run: async (user) => {
      await user.open('order/o1');
      await user.follow('Customers');
      await user.sees('place', 'customer');
      await user.sees('dialog', null);
    },
  },
]);
