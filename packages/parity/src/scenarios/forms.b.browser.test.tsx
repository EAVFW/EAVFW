import { changeEntity, withFields } from '../app/changeEntity';
import { attribute } from '../app/defineEntity';
import { savingControl } from '../extensions/savingControl';
import { describeParity } from '../harness/describeParity';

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
]);
