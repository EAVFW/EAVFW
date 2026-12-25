import { page, userEvent } from 'vitest/browser';

import { changeEntities, changeEntity, withFields } from '../app/changeEntity';
import { attribute, lookup, place, tab } from '../app/defineEntity';
import { makeTables } from '../app/tables';
import { editorControls } from '../extensions/editorControls';
import { describeParity } from '../harness/describeParity';
import { differs } from '../harness/differences';

const [order] = makeTables().Orders;

const withOrder = (fields: Parameters<typeof withFields>[0], values: object = {}) => ({
  manifest: changeEntity('Order', withFields(fields)),
  tables: { ...makeTables(), Orders: [{ ...order, ...values }] },
});

const makeForm = (name: string, field: string) => ({
  type: 'Modal',
  name,
  layout: { tabs: { GENERAL: tab('General', 'LEFT') } },
  columns: { [field]: place('GENERAL') },
});

const CREATE_FORMS = { Person: { type: 'Modal' }, Company: { type: 'Modal' } };

const NUMBER_SCHEMA = {
  schema: { title: 'Notes', type: 'integer' },
  uiSchema: { 'ui:field': 'NumberField' },
};

const nameIs = 'New chain';

describeParity([
  {
    name: 'a time of day',
    setup: withOrder([[attribute('Ready', 'time')]], { ready: '09:30:00' }),
    run: async (user) => {
      await user.open('order/o1');
      const instead = { Name: nameIs, Ready: '09:30' };
      await user.sees('fields', { Name: nameIs }, differs('everyKindOfField', instead));
      await user.inNewUi('everyKindOfField', async () => {
        await user.fill('Ready', '14:15');
        await user.command('Save');
        await user.sends([{ to: 'PATCH Orders/o1', body: { ready: '14:15:00' } }]);
      });
    },
  },
  {
    name: 'a duration is a whole number',
    setup: withOrder([[attribute('Minutes', 'integer'), { control: '@workshop/Duration' }]], {
      minutes: 45,
    }),
    run: async (user) => {
      await user.open('order/o1');
      const instead = { Name: nameIs, Minutes: '45' };
      await user.sees('fields', { Name: nameIs }, differs('plainControlInstead', instead));
      await user.inNewUi('plainControlInstead', async () => {
        await user.fill('Minutes', '90');
        await user.command('Save');
        await user.sends([{ to: 'PATCH Orders/o1', body: { minutes: 90 } }]);
      });
    },
  },
  {
    name: 'a field for whole numbers asks for one',
    setup: withOrder([[attribute('Pieces', 'integer')]]),
    run: async (user) => {
      await user.open('order/o1');
      await user.fill('Pieces', '1.5');
      await user.command('Save');
      const saved = [{ to: 'PATCH Orders/o1', body: { pieces: 1.5 } }];
      await user.sends(saved, differs('wholeNumbers', []));
      await user.inNewUi('wholeNumbers', () => user.seesText('Skriv et helt tal'));
    },
  },
  {
    name: 'a schema can ask for a whole number',
    setup: withOrder([[attribute('Notes', 'string'), NUMBER_SCHEMA]]),
    run: async (user) => {
      await user.open('order/o1');
      await user.fill('Notes', '1.5');
      await user.command('Save');
      const saved = [{ to: 'PATCH Orders/o1', body: { notes: 1.5 } }];
      await user.sends(saved, differs('wholeNumbers', []));
      await user.inNewUi('wholeNumbers', () => user.seesText('Skriv et helt tal'));
    },
  },
  {
    name: 'a file on the record itself',
    setup: withOrder([[attribute('Drawing', 'binary')]]),
    run: async (user) => {
      await user.open('order/o1');
      await user.seesText('Drawing');
      await user.shows('Vælg fil', false, differs('everyKindOfField', true));
      await user.inNewUi('everyKindOfField', async () => {
        const input = page.getByLabelText('Drawing');
        await userEvent.upload(input, new File(['a bell'], 'bell.txt'));
        await user.seesText('bell.txt');
        await user.command('Save');
        const body = { drawing: btoa('a bell') };
        await user.sends([{ to: 'PATCH Orders/o1', body }]);
      });
    },
  },
  {
    name: 'formatted text nobody has made an editor for',
    setup: withOrder([[attribute('Story', { type: 'text', format: 'html' })]], {
      story: '<p>Old</p>',
    }),
    run: async (user) => {
      await user.open('order/o1');
      const instead = { Name: nameIs, Story: '<p>Old</p>' };
      await user.sees('fields', { Name: nameIs }, differs('plainControlInstead', instead));
    },
  },
  {
    name: 'formatted text that cannot be changed',
    setup: withOrder([[attribute('Story', { type: 'text', format: 'html' }, { readonly: true })]], {
      story: '<p>Two <b>new</b> wheels</p><img src="x" onerror="document.body.append(\'Ran\')">',
    }),
    run: async (user) => {
      await user.open('order/o1');
      await user.shows('Two new wheels', false, differs('plainControlInstead', true));
      await user.seesNoText('Ran');
    },
  },
  {
    name: 'an app has editors of its own',
    setup: {
      ...editorControls,
      ...withOrder(
        [
          [attribute('Story', 'text'), { control: 'RichTextEditor' }],
          [attribute('Rules', 'text'), { control: { type: 'Code', language: 'JSON' } }],
        ],
        { story: '<p>Old</p>', rules: '{}' },
      ),
    },
    run: async (user) => {
      await user.open('order/o1');
      await userEvent.fill(page.getByLabelText('Formatted'), '<p>New</p>');
      await userEvent.fill(page.getByLabelText('Code in JSON'), '{"a":1}');
      await user.command('Save');
      const body = { story: '<p>New</p>', rules: '{"a":1}' };
      await user.sends([{ to: 'PATCH Orders/o1', body }]);
    },
  },
  {
    name: 'a new record for a lookup can be made with one of several forms',
    setup: {
      manifest: changeEntities({
        Order: withFields([[lookup('Customer', 'Customer', { forms: CREATE_FORMS })]]),
        Customer: (entity) => ({
          ...entity,
          forms: {
            ...entity.forms,
            Person: makeForm('A person', 'Name'),
            Company: makeForm('A company', 'City'),
          },
        }),
      }),
    },
    run: async (user) => {
      await user.open('order/new');
      await user.createFor('Customer');
      await user.inNewUi('formsToChooseFrom', () => user.answer('A company'));
      await user.sees('fields', { 'Name *': '' }, differs('formsToChooseFrom', { City: '' }));
    },
  },
  {
    name: 'the record a lookup points at',
    run: async (user) => {
      await user.open('order/o1');
      await user.sees('fieldLinks', [], differs('chosenRecordOpens', ['Åbn Birch Bikes']));
      await user.inNewUi('chosenRecordOpens', async () => {
        await user.follow('Åbn Birch Bikes');
        await user.sees('place', 'customer/c1');
      });
    },
  },
]);
