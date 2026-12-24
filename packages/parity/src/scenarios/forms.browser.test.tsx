import { changeEntities, changeEntity, withForm } from '../app/changeEntity';
import { place, tab } from '../app/defineEntity';
import type { EntityEntry, Settings } from '../app/defineEntity';
import { formScripts, refinedForm } from '../extensions/formCode';
import { helloPanel } from '../extensions/panels';
import { BOTH_KITS, describeParity } from '../harness/describeParity';
import { differs } from '../harness/differences';

const HELLO = 'Drawn by the app';

const withTabs = (tabs: Settings, columns: Settings = { Name: place('GENERAL') }) =>
  withForm({ layout: { tabs }, columns });

/** An entity with more in its form for dialogs. */
const withQuick = (change: Settings) => (entity: EntityEntry) => ({
  ...entity,
  forms: { ...entity.forms, Quick: { ...entity.forms?.Quick, ...change } },
});

const short = {
  type: 'Main',
  name: 'Short',
  layout: { tabs: { GENERAL: tab('General', 'LEFT') } },
  columns: { Name: place('GENERAL') },
};

describeParity([
  {
    name: 'a record has more than one form',
    setup: {
      manifest: changeEntity('Customer', (entity) => ({
        ...entity,
        forms: { ...entity.forms, Short: short },
      })),
    },
    waiting: BOTH_KITS,
    run: async (user) => {
      await user.open('customer/c1');
      const main = { 'Name *': 'Birch Bikes', City: 'Aarhus', Notes: '' };
      await user.sees('fields', main);
      await user.chooseForm('Short');
      await user.sees('fields', main, differs('formPicker', { 'Name *': 'Birch Bikes' }));
    },
  },
  {
    name: 'a section can have columns of its own',
    setup: {
      manifest: changeEntity(
        'Customer',
        withTabs(
          {
            GENERAL: {
              title: 'General',
              columns: {
                WHOLE: {
                  sections: {
                    MAIN: {
                      columns: {
                        FIRST: { sections: { A: {} } },
                        SECOND: { sections: { B: {} } },
                      },
                    },
                  },
                },
              },
            },
          },
          { Name: place('GENERAL', 'FIRST', 'A'), City: place('GENERAL', 'SECOND', 'B') },
        ),
      ),
    },
    waiting: BOTH_KITS,
    run: async (user) => {
      await user.open('customer/c1');
      await user.sees('fieldLines', [], differs('columnsInSections', ['Name City']));
    },
  },
  {
    name: 'a section can have a size of its own',
    setup: {
      manifest: changeEntity(
        'Customer',
        withTabs(
          {
            GENERAL: {
              title: 'General',
              columns: {
                LEFT: {
                  sections: { MAIN: {}, SMALL: { styles: { container: { width: '200px' } } } },
                },
              },
            },
          },
          { Name: place('GENERAL'), City: place('GENERAL', 'LEFT', 'SMALL') },
        ),
      ),
    },
    waiting: BOTH_KITS,
    run: async (user) => {
      await user.open('customer/c1');
      await user.sees('fieldLines', ['Name', 'City']);
      await user.sees('narrowFields', ['City']);
    },
  },
  {
    name: 'the app draws a whole tab',
    setup: {
      ...helloPanel,
      manifest: changeEntity(
        'Customer',
        withTabs({ GENERAL: tab('General', 'LEFT'), HELLO: { title: 'Hello', control: 'Hello' } }),
      ),
    },
    run: async (user) => {
      await user.open('customer/c1');
      await user.openTab('Hello');
      await user.seesText(HELLO);
      await user.sees('place', 'customer/c1?tabName=HELLO');
    },
  },
  {
    name: 'the app draws a section',
    setup: {
      ...helloPanel,
      manifest: changeEntity(
        'Customer',
        withTabs({
          GENERAL: {
            title: 'General',
            columns: { LEFT: { sections: { MAIN: {}, HELLO: { control: 'Hello' } } } },
          },
        }),
      ),
    },
    run: async (user) => {
      await user.open('customer/c1');
      await user.sees('fields', { 'Name *': 'Birch Bikes' });
      await user.seesText(HELLO);
    },
  },
  {
    name: 'the app changes a form from its record',
    setup: refinedForm,
    waiting: BOTH_KITS,
    run: async (user) => {
      await user.open('order/o1');
      await user.sees('tabs', ['> General', 'Money']);
      await user.open('order/o3');
      await user.sees('tabs', ['> General']);
    },
  },
  {
    name: 'the app looks at the values before a dialog saves',
    setup: {
      ...formScripts,
      manifest: changeEntity(
        'Customer',
        withQuick({ scripts: { preSave: { check: 'needsCity' } } }),
      ),
    },
    waiting: BOTH_KITS,
    run: async (user) => {
      await user.open('order/new');
      await user.createFor('Customer');
      await user.fill('Name', 'Dune Hotel');
      await user.answer('Save', differs('appLanguage', 'Gem'));
      const open = { title: 'Opret customer', buttons: ['Gem', 'Annuller'] };
      await user.sees('dialog', null, differs('checkedBeforeSave', open));
      await user.inNewUi('checkedBeforeSave', async () => {
        await user.seesText('Give a city as well');
        await user.fill('City', 'Skive');
        await user.answer('Gem');
        await user.sees('dialog', null);
      });
    },
  },
  {
    name: 'a dialog can have other words on its buttons',
    setup: {
      manifest: changeEntity(
        'Customer',
        withQuick({ buttons: { save: { text: 'Add' }, cancel: { text: 'Not now' } } }),
      ),
    },
    run: async (user) => {
      await user.open('order/new');
      await user.createFor('Customer');
      await user.seesText('Not now');
      await user.fill('Name', 'Dune Hotel');
      await user.answer('Add');
      await user.sees('dialog', null);
    },
  },
  {
    name: 'the app does something when a form opens',
    setup: {
      ...formScripts,
      manifest: changeEntities({
        Customer: withForm({ scripts: { onInit: { hello: 'greet' } } }),
      }),
    },
    waiting: BOTH_KITS,
    run: async (user) => {
      await user.open('customer/c1');
      await user.sees('header', ['Birch Bikes', 'Customer']);
      await user.sends([{ to: 'POST greetings', body: { entityName: 'customer' } }]);
    },
  },
]);
