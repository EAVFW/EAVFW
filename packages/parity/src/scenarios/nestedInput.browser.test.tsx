import type { Settings } from '../app/defineEntity';
import { changeEntity } from '../app/changeEntity';
import { describeParity } from '../harness/describeParity';
import { differs } from '../harness/differences';

const text = (title: string): Settings => ({ type: 'string', title });

const askFor = (name: string, property: Settings, more: Settings = {}) => ({
  manifest: changeEntity('Order', (entity) => ({
    ...entity,
    wizards: {
      TakeIn: {
        title: 'Take in an order',
        triggers: { receive: { ribbon: 'NEW' } },
        tabs: {
          WHO: {
            title: 'Who',
            onTransitionOut: { workflow: 'Calculate' },
            columns: {
              LEFT: {
                sections: {
                  MAIN: { schema: { type: 'object', properties: { [name]: property }, ...more } },
                },
              },
            },
          },
        },
      },
    },
  })),
  workflows: { Calculate: {} },
});

const place = { type: 'object', title: 'Place', properties: { city: text('City') } };

const sent = (values: object) => [
  { to: 'POST workflows/Calculate/runs', body: { trigger: 'Next', values } },
];

describeParity([
  {
    name: 'fields inside a field are filled in',
    setup: askFor('place', place),
    run: async (user) => {
      await user.open('order');
      await user.command('New');
      await user.sees('fields', { City: '' });
      await user.fill('City', 'Aarhus');
      await user.answer('Next', differs('appLanguage', 'Afslut'));
      await user.sends(sent({ place: { city: 'Aarhus' } }));
      await user.sees('steps', []);
    },
  },
  {
    name: 'rows are added to a list and removed',
    setup: askFor('guests', {
      type: 'array',
      title: 'Guests',
      items: { type: 'object', properties: { name: text('Name') } },
    }),
    run: async (user) => {
      await user.open('order');
      await user.command('New');
      await user.sees('fields', {});
      await user.answer('Add Item', differs('appLanguage', 'Tilføj'));
      await user.fill('Name', 'Ida');
      await user.answer('Remove', differs('appLanguage', 'Fjern'));
      await user.sees('fields', {});
      await user.answer('Add Item', differs('appLanguage', 'Tilføj'));
      await user.sees('fields', { Name: '' });
      await user.fill('Name', 'Bo');
      await user.answer('Next', differs('appLanguage', 'Afslut'));
      await user.sends(sent({ guests: [{ name: 'Bo' }] }));
      await user.sees('steps', []);
    },
  },
]);
