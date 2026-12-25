import { place } from '../app/defineEntity';
import { makeNotes } from '../app/moreEntities';
import { makeTables } from '../app/tables';
import { describeParity } from '../harness/describeParity';
import type { Scenario } from '../harness/describeParity';
import { differs } from '../harness/differences';

type Storage = Parameters<typeof makeNotes>[0];
type Run = Scenario['run'];

const EMPTY = ['Call back | ', 'Order more | '];
const NAMES = ['Call back | Birch Bikes', 'Order more | Brake pads'];

const saved = (body: object) => [{ to: 'PATCH Notes/n1', body }];
const created = (body: object) => [{ to: 'POST Notes', body: { name: 'Ring', ...body } }];

const choose =
  (kind: string, name: string, check: Run): Run =>
  async (user) => {
    await user.open('note/n1');
    await user.chooseOfKind('About', kind, name);
    await user.command('Save');
    await check(user);
  };

const createNote =
  (body: object): Run =>
  async (user) => {
    await user.open('note/new');
    await user.fill('Name', 'Ring');
    await user.chooseOfKind('About', 'Order', 'Oven door');
    await user.command('Save');
    await user.sends(created(body));
  };

const onCustomer = {
  forms: { Main: { type: 'Main', name: 'Main', ...place('GENERAL', 'RIGHT') } },
};

const readList =
  (check: Run): Run =>
  async (user) => {
    await user.open('customer/c1');
    await user.sees('listCommands', ['New Note', 'Delete (off)']);
    await check(user);
  };

const createInList =
  (check: Run): Run =>
  async (user) => {
    await user.open('customer/c1');
    await user.listCommand('New Note');
    await user.fill('Name', 'Ring');
    await user.command('Save');
    await check(user);
  };

/** The same steps for each way to keep what a note is about. */
const scenariosFor = (storage: Storage, runs: Record<string, Run>): Scenario[] =>
  Object.entries(runs).map(([name, run]) => ({
    name: `${storage}: ${name}`,
    setup: makeNotes(storage, name.includes('list of') ? onCustomer : {}),
    run,
  }));

const page = (filter: string) => `$filter=${filter}&$top=100&$skip=0`;

describeParity([
  ...scenariosFor('inline', {
    'another record of the same kind': choose('Customer', 'Alder Inn', (user) =>
      user.sends(saved({ customerid: 'c2' })),
    ),
    'a new record points at one': createNote({ orderid: 'o3' }),
    'the list of a customer': readList(async (user) => {
      await user.sees('rows', ['Call back | Birch Bikes']);
      await user.reads('Notes', page('customerid eq c1'));
    }),
    'New in the list of a customer': createInList((user) =>
      user.sends(created({ customerid: 'c1' })),
    ),
  }),
  ...scenariosFor('between', {
    'another record of the same kind': choose('Customer', 'Alder Inn', (user) =>
      user.sends(saved({ aboutid: 'c2' })),
    ),
    'a record of another kind': choose('Order', 'Oven door', (user) =>
      user.sends(saved({ aboutid: 'o3' })),
    ),
    'a new record points at one': createNote({ aboutid: 'o3' }),
    'a column shows it': async (user) => {
      await user.open('note');
      await user.sees('rows', EMPTY, differs('columnsOfAnyKind', NAMES));
      await user.inNewUi('columnsOfAnyKind', async () => {
        await user.follow('Brake pads');
        await user.sees('place', 'order/o2');
      });
    },
    'the list of a customer': readList((user) =>
      user.reads('Notes', page('about/customerid eq c1')),
    ),
    'New in the list of a customer': createInList((user) => user.sends(created({ aboutid: 'c1' }))),
  }),
  ...scenariosFor('split', {
    'another record of the same kind': choose('Customer', 'Alder Inn', (user) => {
      const row = { $type: 'notecustomerreference', id: 's1', customerid: 'c2' };
      const note = { $type: 'note', id: 'n1', name: 'Call back' };
      const customer = { $type: 'customer', ...makeTables().Customers[0] };
      const whole = { ...row, noteid: 'n1', note, customer };
      return user.sends(
        saved({ notecustomerreferences: [whole] }),
        differs('valuesOfTheRowAlone', saved({ notecustomerreferences: [row] })),
      );
    }),
    'a record of another kind': choose('Order', 'Oven door', async (user) => {
      const noteorderreferences = [{ $type: 'order', orderid: 'o3' }];
      const gone = { notecustomerreferences: [], 'notecustomerreferences@deleted': ['s1'] };
      await user.sends(
        saved({ noteorderreferences }),
        differs('oneKindAtATime', saved({ ...gone, noteorderreferences })),
      );
    }),
    'a new record points at one': createNote({
      noteorderreferences: [{ $type: 'order', orderid: 'o3' }],
    }),
    'a column shows it': async (user) => {
      await user.open('note');
      const names = ['Call back | Birch Bikes', 'Order more | Brake pads'];
      await user.sees(
        'rows',
        ['Call back | ', 'Order more | '],
        differs('columnsOfAnyKind', names),
      );
    },
    'the list of a customer': readList((user) =>
      user.reads('Notes', page('notecustomerreferences/any(ref: ref/customerid eq c1)')),
    ),
    'New in the list of a customer': createInList((user) =>
      user.sends(created({ aboutid: 'customer:c1' })),
    ),
  }),
]);
