import { changeEntity, withFields } from '../app/changeEntity';
import { attribute, lookup } from '../app/defineEntity';
import type { EntityEntry } from '../app/defineEntity';
import { describeParity } from '../harness/describeParity';
import { differs } from '../harness/differences';

const step = {
  title: 'Who',
  columns: {
    LEFT: {
      sections: {
        MAIN: {
          schema: { type: 'object', properties: { name: { type: 'string', title: 'Name' } } },
        },
      },
    },
  },
};
const withWizard = changeEntity('Order', (entity: EntityEntry) => ({
  ...entity,
  wizards: {
    TakeIn: {
      title: 'Take in an order',
      triggers: { receive: { ribbon: 'NEW' } },
      tabs: { WHO: step },
    },
  },
}));

describeParity([
  {
    name: 'a change that is undone',
    run: async (user) => {
      await user.open('order/o1');
      await user.fill('Name', 'Chain and ring');
      await user.sees('commands', ['New', 'Save']);
      await user.fill('Name', 'New chain');
      await user.sees(
        'commands',
        ['New', 'Save'],
        differs('undoneIsUnchanged', ['New', 'Save (off)']),
      );
    },
  },
  {
    name: 'Escape in a dialog with something in it',
    run: async (user) => {
      await user.open('order/new');
      await user.createFor('Customer');
      await user.fill('Name', 'Dune Hotel');
      await user.keys('{Escape}');
      const question = {
        title: 'Data er ikke gemt',
        buttons: ['Gem og fortsæt', 'Forlad siden', 'Bliv her'],
      };
      await user.sees('dialog', null, differs('closingAsksFirst', question));
    },
  },
  {
    name: 'Escape in a wizard with something in it',
    setup: { manifest: withWizard },
    run: async (user) => {
      await user.open('order');
      await user.command('New');
      await user.fill('Name', 'Bell');
      await user.keys('{Escape}');
      const question = { title: 'Du er ikke færdig', buttons: ['Luk', 'Annuller'] };
      await user.sees('dialog', null, differs('closingAsksFirst', question));
    },
  },
  {
    name: 'a lookup is left with a name in it that was not chosen',
    setup: {
      manifest: changeEntity(
        'Order',
        withFields([[lookup('Customer', 'Customer')], [attribute('Tone', 'string')]]),
      ),
    },
    run: async (user) => {
      await user.open('order/o1');
      await user.sees('fields', { Name: 'New chain', Customer: 'Birch Bikes', Tone: '' });
      await user.fill('Customer', 'Dune');
      const untouched = differs('typedNameChangesNothing', ['New', 'Save (off)']);
      await user.sees('commands', ['New', 'Save'], untouched);
      await user.fill('Tone', 'Calm');
      await user.command('Save');
      const body = { customerid: null, tone: 'Calm' };
      await user.sends(
        [{ to: 'PATCH Orders/o1', body }],
        differs('typedNameChangesNothing', [{ to: 'PATCH Orders/o1', body: { tone: 'Calm' } }]),
      );
    },
  },
]);
