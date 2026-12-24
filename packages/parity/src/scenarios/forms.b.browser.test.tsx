import { changeEntity, withFields } from '../app/changeEntity';
import { attribute, tab } from '../app/defineEntity';
import { savingControl } from '../extensions/savingControl';
import { describeParity } from '../harness/describeParity';

const height = '100%';
const whole = { container: { flexGrow: 1, height }, field: { height } };
const wholeTab = {
  title: 'General',
  columns: {
    LEFT: { sections: { MAIN: { styles: { container: { height }, field: { height } } } } },
  },
};

describeParity([
  {
    name: 'a control of the app saves the record it changes',
    setup: {
      ...savingControl,
      manifest: changeEntity(
        'Order',
        withFields([[attribute('Tone', 'string'), { control: 'Urgent' }]]),
      ),
    },
    run: async (user) => {
      await user.open('order/o1');
      await user.press('Mark as urgent');
      await user.sends([{ to: 'PATCH Orders/o1', body: { tone: 'Urgent' } }]);
    },
  },
  {
    name: 'a field that depends on a yes is there while it is yes',
    setup: {
      manifest: changeEntity(
        'Order',
        withFields([
          [attribute('Gift', 'boolean')],
          [attribute('Greeting', 'string'), { dependant: 'Gift' }],
        ]),
      ),
    },
    run: async (user) => {
      await user.open('order/o1');
      await user.sees('fields', { Name: 'New chain', Gift: false });
      await user.toggle('Gift');
      await user.sees('fields', { Name: 'New chain', Gift: true, Greeting: '' });
      await user.fill('Greeting', 'Enjoy');
      await user.toggle('Gift');
      await user.sees('fields', { Name: 'New chain', Gift: false });
    },
  },
  {
    name: 'a field can be as high as the page',
    setup: {
      manifest: changeEntity(
        'Order',
        withFields([[attribute('Memo', { type: 'multilinetext' }), { styles: whole }]], {
          layout: { tabs: { GENERAL: wholeTab, MONEY: tab('Money', 'LEFT') } },
        }),
      ),
    },
    run: async (user) => {
      await user.open('order/o1');
      await user.sees('fields', { Name: 'New chain', Memo: '' });
      await user.sees('tallFields', ['Memo']);
    },
  },
]);
