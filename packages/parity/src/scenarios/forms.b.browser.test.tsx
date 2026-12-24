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
]);
