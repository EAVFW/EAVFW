import { changeEntity, withFields, withForm } from '../app/changeEntity';
import { attribute, defineEntity, lookup, place } from '../app/defineEntity';
import { withEntities, withNotes } from '../app/moreEntities';
import { makeTables } from '../app/tables';
import { doubleControl } from '../extensions/doubleControl';
import { describeParity } from '../harness/describeParity';
import { differs } from '../harness/differences';

type Fields = Parameters<typeof withFields>[0];
const withOrderFields = (...fields: Fields) => ({
  manifest: changeEntity('Order', withFields(fields)),
});
const text = (key: string, more?: object) => attribute(key, 'string', { ...more });

const EXTRAS = { type: 'choices', logicalName: 'extra', options: { Bell: 1, Lamp: 2, Bag: 3 } };

const withExtras = () => {
  const { entities } = withOrderFields([attribute('Extras', EXTRAS)]).manifest;
  const extra = defineEntity('Extra', 'Extras', {
    attributes: {
      Order: lookup('Order', 'Order'),
      Extra: attribute('Extra', { type: 'choice', options: EXTRAS.options }),
    },
  });
  const rows = [{ id: 'x1', orderid: 'o1', extra: 1 }];
  return {
    manifest: withEntities({ ...entities, Extra: extra }),
    tables: { ...makeTables(), Extras: rows as never },
  };
};

describeParity([
  {
    name: 'an address and a phone number are texts',
    setup: withOrderFields(
      [attribute('Email', { type: 'string', format: 'email' })],
      [attribute('Site', { type: 'string', format: 'uri' })],
      [attribute('Phone', { type: 'string', format: 'phone' })],
    ),
    run: async (user) => {
      await user.open('order/o1');
      await user.fill('Email', 'shop@workshop.test');
      await user.fill('Site', 'https://workshop.test/');
      await user.fill('Phone', '12 34 56 78');
      await user.command('Save');
      const body = {
        email: 'shop@workshop.test',
        site: 'https://workshop.test/',
        phone: '12 34 56 78',
      };
      await user.sends([{ to: 'PATCH Orders/o1', body }]);
    },
  },
  {
    name: 'a text is not longer than the manifest allows',
    setup: withOrderFields([attribute('Code', { type: 'string', maxLength: 5 })]),
    run: async (user) => {
      await user.open('order/o1');
      await user.fill('Code', 'abcdefghij');
      await user.command('Save');
      const saved = [{ to: 'PATCH Orders/o1', body: { code: 'abcdefghij' } }];
      await user.sends(saved, differs('limitsAreChecked', []));
    },
  },
  {
    name: 'a share is written in percent',
    setup: {
      ...withOrderFields([attribute('Rate', 'decimal'), { control: 'PercentageControl' }]),
      tables: { Orders: [{ ...makeTables().Orders[0], rate: 0.25 }] },
    },
    run: async (user) => {
      await user.open('order/o1');
      const writable = { Name: 'New chain', Rate: '25' };
      const old = { Name: 'New chain', Rate: '25%' };
      await user.sees('fields', old, differs('percentCanBeWritten', writable));
      await user.inNewUi('percentCanBeWritten', async () => {
        await user.fill('Rate', '12,5');
        await user.command('Save');
        await user.sends([{ to: 'PATCH Orders/o1', body: { rate: 0.125 } }]);
      });
    },
  },
  {
    name: 'a field can have a schema of its own',
    setup: withOrderFields([
      text('Size'),
      {
        schema: { title: 'Size', type: 'string', enum: ['Small', 'Large'] },
        uiSchema: { 'ui:field': 'StringField' },
      },
    ]),
    run: async (user) => {
      await user.open('order/o1');
      const labelled = { Name: 'New chain', Size: '' };
      const fields = { Name: 'New chain', size: '' };
      await user.sees('fields', fields, differs('schemaFieldHasLabel', labelled));
      await user.choose('Size', 'Large');
      await user.command('Save');
      await user.sends([{ to: 'PATCH Orders/o1', body: { size: 'Large' } }]);
    },
  },
  {
    name: 'a control of the app changes the value',
    setup: {
      ...doubleControl,
      manifest: changeEntity(
        'Order',
        withForm({
          columns: { Name: place('GENERAL'), Parts: { ...place('GENERAL'), control: 'Double' } },
        }),
      ),
    },
    run: async (user) => {
      await user.open('order/o1');
      await user.seesText('Parts');
      await user.press('Double 1');
      await user.seesText('Double 2');
      await user.command('Save');
      await user.sends([{ to: 'PATCH Orders/o1', body: { parts: 2 } }]);
    },
  },
  {
    name: 'a control of the app can be without a label',
    setup: {
      ...doubleControl,
      ...withOrderFields([attribute('Pieces', 'integer'), { control: 'Double', label: false }]),
    },
    run: async (user) => {
      await user.open('order/o1');
      await user.seesText('Double');
      await user.seesNoText('Pieces');
    },
  },
  {
    name: 'a control nobody has made',
    setup: withOrderFields([text('Tone'), { control: 'Nobody' }]),
    run: async (user) => {
      await user.open('order/o1');
      const instead = { Name: 'New chain', Tone: '' };
      await user.sees('fields', { Name: 'New chain' }, differs('plainControlInstead', instead));
    },
  },
  {
    name: 'ids and days have a field',
    setup: withOrderFields([attribute('Code', 'guid')], [attribute('Due', 'date')]),
    run: async (user) => {
      await user.open('order/o1');
      const instead = { Name: 'New chain', Code: '', Due: '' };
      await user.sees('fields', { Name: 'New chain' }, differs('everyKindOfField', instead));
    },
  },
  {
    name: 'a description opens beside the field',
    setup: withOrderFields([text('Colour', { description: 'As on the frame' })]),
    run: async (user) => {
      await user.open('order/o1');
      await user.seesNoText('As on the frame');
      await user.press('Info', differs('aboutNamesField', 'Om Colour'));
      await user.seesText('As on the frame');
    },
  },
  {
    name: 'a field can be locked, turned off or left out',
    setup: withOrderFields(
      [text('Colour', { readonly: true })],
      [text('Tone'), { disabled: true }],
      [text('Gone'), { visible: false }],
    ),
    run: async (user) => {
      await user.open('order/o1');
      const fields = { Name: 'New chain', Colour: ' (locked)', Tone: ' (locked)' };
      await user.sees('fields', fields);
    },
  },
  {
    name: 'a field with roles is for those who have one of them',
    setup: withOrderFields(
      [text('Tone'), { roles: { allowed: ['Mechanic'] } }],
      [text('Shade'), { roles: { allowed: ['Mechanic', 'Administrator'] } }],
    ),
    run: async (user) => {
      await user.open('order/o1');
      await user.sees('fields', { Name: 'New chain', Shade: '' });
    },
  },
  {
    name: 'a field can have a size of its own',
    setup: withOrderFields([text('Tone'), { styles: { container: { width: '200px' } } }]),
    run: async (user) => {
      await user.open('order/o1');
      await user.sees('fields', { Name: 'New chain', Tone: '' });
      await user.sees('narrowFields', ['Tone']);
    },
  },
  {
    name: 'of fields that exclude each other one is on',
    setup: withOrderFields(
      [attribute('Mail', 'boolean'), { radio_group: 'answer' }],
      [attribute('Text', 'boolean'), { radio_group: 'answer' }],
    ),
    run: async (user) => {
      await user.open('order/o1');
      await user.toggle('Mail');
      await user.toggle('Text');
      await user.sees(
        'fields',
        { Name: 'New chain', Mail: true, Text: true },
        differs('oneOfSeveralIsShown', { Name: 'New chain', Mail: false, Text: true }),
      );
      await user.command('Save');
      await user.sends([{ to: 'PATCH Orders/o1', body: { mail: false, text: true } }]);
    },
  },
  {
    name: 'a new record starts with the values of the manifest',
    setup: withOrderFields([text('Tone', { default: 'Red' })]),
    run: async (user) => {
      await user.open('order/new');
      await user.sees('fields', { Name: '', Tone: 'Red' });
    },
  },
  {
    name: 'a form can have start values of its own',
    setup: withOrderFields([text('Tone'), { default: 'Red' }]),
    run: async (user) => {
      await user.open('order/new');
      await user.sees('fields', { Name: '', Tone: 'Red' });
    },
  },
  {
    name: 'several choices are records of their own',
    setup: withExtras(),
    run: async (user) => {
      await user.open('order/o1');
      await user.sees('fields', { Name: 'New chain', Extras: 'Bell' });
      await user.choose('Extras', 'Lamp');
      await user.choose('Extras', 'Bell');
      await user.command('Save');
      const body = { extras: [{ extra: 2 }], 'extras@deleted': ['x1'] };
      await user.sends([{ to: 'PATCH Orders/o1', body }]);
    },
  },
  {
    name: 'a lookup can point at records of several kinds',
    setup: withNotes,
    run: async (user) => {
      await user.open('note/n1');
      await user.chooseOfKind('About', 'Order', 'Oven door');
      await user.command('Save');
      const saved = (body: object) => [{ to: 'PATCH Notes/n1', body }];
      await user.sends(
        saved({ orderid: 'o3' }),
        differs('oneKindAtATime', saved({ customerid: null, orderid: 'o3' })),
      );
    },
  },
  {
    name: 'a lookup offers what fits the record',
    setup: withOrderFields([
      lookup('Next', 'Order', { filter: "customerid eq '{{record/customerid}}'" }),
    ]),
    run: async (user) => {
      await user.open('order/o1');
      await user.openChoices('Next');
      await user.sees(
        'options',
        ['New chain', 'Brake pads'],
        differs('choicesByName', ['Brake pads', 'New chain']),
      );
    },
  },
  {
    name: 'a value in the middle of a filter text',
    setup: {
      ...withOrderFields(
        [text('Kind')],
        [lookup('Next', 'Order', { filter: "contains(name,'Brake {{record/kind}}')" })],
      ),
      tables: { ...makeTables(), Orders: makeTables().Orders.map((o) => ({ ...o, kind: 'pads' })) },
    },
    run: async (user) => {
      await user.open('order/o1');
      await user.openChoices('Next');
      await user.sees('options', ['Brake pads']);
    },
  },
  {
    name: 'a lookup nothing is created from',
    setup: withOrderFields([lookup('Customer', 'Customer'), { disableCreate: true }]),
    run: async (user) => {
      await user.open('order/o1');
      await user.openChoices('Customer');
      await user.sees('canCreate', true, differs('createCanBeOff', false));
    },
  },
]);
