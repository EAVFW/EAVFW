import { changeEntity } from '../app/changeEntity';
import type { EntityEntry, Settings } from '../app/defineEntity';
import { helloPanel } from '../extensions/panels';
import { describeParity } from '../harness/describeParity';
import { differs } from '../harness/differences';
import type { Workflows } from '../harness/workflows';

const inOneSection = (settings: Settings): Settings => ({
  columns: { LEFT: { sections: { MAIN: settings } } },
});

const ask = (name: string, type: string, title: string): Settings =>
  inOneSection({ schema: { type: 'object', properties: { [name]: { type, title } } } });

const askForName = inOneSection({
  schema: {
    type: 'object',
    required: ['name'],
    properties: { name: { type: 'string', title: 'Name' } },
  },
});

const steps = {
  WHO: { title: 'Who', ...ask('name', 'string', 'Name') },
  WHAT: { title: 'What', ...ask('parts', 'integer', 'Parts') },
};

const takeIn = (tabs: Settings, trigger: Settings = { ribbon: 'NEW' }) => ({
  manifest: changeEntity('Order', (entity: EntityEntry) => ({
    ...entity,
    wizards: { TakeIn: { title: 'Take in an order', triggers: { receive: trigger }, tabs } },
  })),
});

const calculate: Workflows = {
  Calculate: {
    run: ({ values, payload }) => ({
      status: 'Succeded',
      body: { parts: 4 },
      actions: {
        Update: {
          type: 'UpdateWizardContext',
          body: {
            values: { parts: 4 },
            messages: {
              ready: {
                intent: 'success',
                title: 'The parts are counted',
                message: `For ${((values ?? payload) as Settings).name}`,
              },
            },
          },
        },
      },
    }),
  },
  Refuse: { run: () => ({ status: 'Failed', failedReason: 'The shelf is empty' }) },
};

const counted = {
  intent: 'success',
  title: 'The shelf is counted',
  message: 'There are four',
  toast: { timeout: 1000 },
};

const notify: Workflows = {
  Notify: {
    run: () => ({
      status: 'Succeded',
      actions: { Say: { type: 'UpdateWizardContext', body: { messages: { counted } } } },
    }),
  },
};

describeParity([
  {
    name: 'New opens a wizard that says so, and goes through its steps',
    setup: takeIn(steps),
    run: async (user) => {
      await user.open('order');
      await user.command('New');
      await user.seesText('Take in an order');
      await user.sees('steps', ['> Who', 'What (off)']);
      await user.sees('fields', { Name: '' });
      await user.fill('Name', 'Bell');
      await user.answer('Next', differs('appLanguage', 'Næste'));
      await user.sees('steps', ['Who', '> What']);
      await user.sees('fields', { Parts: '' });
      await user.answer('Next', differs('appLanguage', 'Afslut'));
      await user.sees('steps', []);
      await user.sees('place', 'order');
    },
  },
  {
    name: 'a step that asks for a name is left without one',
    setup: takeIn({ ...steps, WHO: { title: 'Who', ...askForName } }),
    run: async (user) => {
      await user.open('order');
      await user.command('New');
      await user.sees('steps', ['> Who', 'What (off)']);
      await user.answer('Next', differs('appLanguage', 'Næste'));
      const stays = differs('requiredFirst', ['> Who', 'What (off)']);
      await user.sees('steps', ['Who', '> What'], stays);
      await user.sees('errors', {}, differs('requiredFirst', { Name: 'Udfyld feltet' }));
    },
  },
  {
    name: 'a wizard has a command of its own',
    setup: takeIn(steps, { ribbon: {} }),
    run: async (user) => {
      await user.open('order');
      await user.sees('commands', ['New', 'Save (off)', 'Delete (off)', 'Receive']);
      await user.command('Receive');
      await user.sees('steps', ['> Who', 'What (off)']);
    },
  },
  {
    name: 'a wizard can be kept off the forms',
    setup: takeIn(steps, { ribbon: {}, visibleForForms: false }),
    run: async (user) => {
      await user.open('order');
      await user.sees('commands', ['New', 'Save (off)', 'Delete (off)', 'Receive']);
      await user.open('order/o1');
      await user.sees('commands', ['New', 'Save (off)']);
    },
  },
  {
    name: 'a wizard keeps what was filled in on an earlier step',
    setup: takeIn(steps),
    run: async (user) => {
      await user.open('order');
      await user.command('New');
      await user.fill('Name', 'Bell');
      await user.answer('Next', differs('appLanguage', 'Næste'));
      await user.openStep('Who');
      await user.sees('fields', { Name: 'Bell' });
    },
  },
  {
    name: 'a wizard has steps with other things than fields',
    setup: {
      ...helloPanel,
      ...takeIn({
        HELLO: { title: 'Hello', control: 'Hello' },
        TEXT: { title: 'Text', ...inOneSection({ html: '<b>Ring first</b>' }) },
      }),
    },
    run: async (user) => {
      await user.open('order');
      await user.command('New');
      await user.seesText('Drawn by the app');
      await user.answer('Next', differs('appLanguage', 'Næste'));
      await user.seesText('Ring first');
    },
  },
  {
    name: 'a wizard shows fields of the entity in a step',
    setup: takeIn({ WHO: { title: 'Who', ...inOneSection({ fields: { Name: {}, Parts: {} } }) } }),
    run: async (user) => {
      await user.open('order');
      await user.command('New');
      await user.sees('fields', { Name: '', Parts: '' });
      await user.inNewUi('wizardFields', async () => {
        await user.fill('Name', 'Bell');
        await user.sees('fields', { Name: 'Bell', Parts: '' });
      });
    },
  },
  {
    name: 'a wizard shows a form of an entity in a step',
    setup: takeIn({
      WHO: { title: 'Who', ...inOneSection({ form: { entity: 'customer', form: 'Quick' } }) },
    }),
    run: async (user) => {
      await user.open('order');
      await user.command('New');
      await user.sees('fields', {}, differs('wizardFields', { 'Name *': '', City: '' }));
    },
  },
  {
    name: 'a step runs a workflow, which fills in values and says something',
    setup: {
      workflows: calculate,
      ...takeIn({
        WHO: { ...steps.WHO, onTransitionOut: { workflow: 'Calculate' } },
        WHAT: steps.WHAT,
      }),
    },
    run: async (user) => {
      await user.open('order');
      await user.command('New');
      await user.fill('Name', 'Bell');
      await user.answer('Next', differs('appLanguage', 'Næste'));
      const body = { trigger: 'Next', values: { name: 'Bell' } };
      await user.sends([{ to: 'POST workflows/Calculate/runs', body }]);
      await user.sees('fields', { Parts: '4' });
      await user.seesText('The parts are counted');
      await user.seesText('For Bell');
    },
  },
  {
    name: 'a workflow can say something for a short while',
    setup: {
      workflows: notify,
      ...takeIn({
        WHO: { ...steps.WHO, onTransitionOut: { workflow: 'Notify' } },
        WHAT: steps.WHAT,
      }),
    },
    run: async (user) => {
      await user.open('order');
      await user.command('New');
      await user.fill('Name', 'Bell');
      await user.answer('Next', differs('appLanguage', 'Næste'));
      await user.seesText('The shelf is counted');
      await user.seesNoText('The shelf is counted');
      const body = { trigger: 'Next', values: { name: 'Bell' } };
      await user.sends([{ to: 'POST workflows/Notify/runs', body }]);
    },
  },
  {
    name: 'a step runs a workflow when it opens',
    setup: {
      workflows: { Calculate: { ...calculate.Calculate, takesTime: true } },
      ...takeIn({
        WHO: { ...steps.WHO, actions: { count: { text: 'Count the parts' } } },
        WHAT: {
          ...steps.WHAT,
          onTransitionIn: { workflow: 'Calculate', message: { message: 'Counting' } },
        },
      }),
    },
    run: async (user) => {
      await user.open('order');
      await user.command('New');
      await user.fill('Name', 'Bell');
      await user.answer('Count the parts');
      await user.seesText('Counting');
      const body = { trigger: 'count', payload: { name: 'Bell' } };
      await user.sends([{ to: 'POST workflows/Calculate/runs', body }]);
      await user.sees('fields', { Parts: '4' });
      await user.sees('steps', ['Who', '> What']);
    },
  },
  {
    name: 'a step stays open when its workflow fails',
    setup: {
      workflows: calculate,
      ...takeIn({
        WHO: { ...steps.WHO, onTransitionOut: { workflow: 'Refuse' } },
        WHAT: steps.WHAT,
      }),
    },
    run: async (user) => {
      await user.open('order');
      await user.command('New');
      await user.fill('Name', 'Bell');
      await user.answer('Next', differs('appLanguage', 'Næste'));
      const body = { trigger: 'Next', values: { name: 'Bell' } };
      await user.sends([{ to: 'POST workflows/Refuse/runs', body }]);
      const why = differs('failedStepCanBeTriedAgain', 'The shelf is empty');
      await user.seesText('Workflow Failed', why);
      await user.sees(
        'steps',
        ['Who (off)', 'What (off)'],
        differs('failedStepCanBeTriedAgain', ['> Who', 'What (off)']),
      );
    },
  },
]);
