import { changeEntity } from '../app/changeEntity';
import type { EntityEntry, Settings } from '../app/defineEntity';
import { describeParity } from '../harness/describeParity';
import { differs } from '../harness/differences';
import type { Workflow } from '../harness/workflows';

const sender = {
  title: 'Sender',
  columns: {
    LEFT: {
      sections: {
        MAIN: {
          logicalName: 'sender',
          schema: {
            type: 'object',
            required: ['name'],
            properties: { name: { type: 'string', title: 'Name' } },
          },
        },
      },
    },
  },
};

const takeIn = (step: Settings) => ({
  manifest: changeEntity('Order', (entity: EntityEntry) => ({
    ...entity,
    wizards: {
      TakeIn: {
        title: 'Take in an order',
        triggers: { receive: { ribbon: 'NEW' } },
        tabs: { SENDER: { ...sender, ...step } },
      },
    },
  })),
});

const thank: Workflow = {
  run: () => ({
    status: 'Succeded',
    actions: {
      Say: {
        type: 'UpdateWizardContext',
        body: { messages: { thanks: { intent: 'success', title: 'Thanks for the order' } } },
      },
    },
  }),
};
const values = { sender: { name: 'Bell' } };

describeParity([
  {
    name: 'the last step of a wizard runs its workflow with the values of its section, and closes',
    setup: {
      workflows: { Receive: thank },
      ...takeIn({
        onTransitionOut: { workflow: 'Receive' },
        actions: { Create: { text: 'Create it' } },
      }),
    },
    run: async (user) => {
      await user.open('order');
      await user.command('New');
      await user.fill('Name', 'Bell');
      await user.answer('Create it');
      await user.sends([
        { to: 'POST workflows/Receive/runs', body: { trigger: 'Create', values } },
      ]);
      await user.sees('steps', []);
      await user.inNewUi('lastWordsAreShown', () => user.seesText('Thanks for the order'));
    },
  },
  {
    name: 'a button of a wizard has a workflow of its own',
    setup: {
      workflows: { Receive: thank, Refuse: thank },
      ...takeIn({
        onTransitionOut: { workflow: 'Receive' },
        actions: { Refuse: { text: 'Refuse it', workflow: 'Refuse' } },
      }),
    },
    run: async (user) => {
      await user.open('order');
      await user.command('New');
      await user.fill('Name', 'Bell');
      await user.answer('Refuse it');
      const body = { trigger: 'Refuse', values };
      await user.sends(
        [{ to: 'POST workflows/Receive/runs', body }],
        differs('buttonsRunTheirWorkflow', [{ to: 'POST workflows/Refuse/runs', body }]),
      );
      await user.sees('steps', []);
    },
  },
]);
