import { changeEntity, withView } from '../app/changeEntity';
import { describeParity } from '../harness/describeParity';
import { differs } from '../harness/differences';
import type { AppSetup } from '../harness/Ui';

const archive = { workflow: 'ArchiveOrder', title: 'Archive', text: 'Archive' };

/** A workflow that asks for nothing, and changes the first order. */
const archiveOrder: Partial<AppSetup> = {
  inOldUi: ({ RegisterWorkflowRibbonButton }) => RegisterWorkflowRibbonButton('Archive', archive),
  workflows: {
    ArchiveOrder: {
      run: (_, { Orders }) => void Object.assign(Orders[0], { name: 'New chain (archived)' }),
    },
  },
};

const archived = { trigger: 'Manual', payload: { selection: [] } };

describeParity([
  {
    name: 'a workflow that asks for nothing',
    setup: {
      ...archiveOrder,
      manifest: changeEntity(
        'Order',
        withView({
          columns: { Name: {} },
          ribbon: { Archive: archive },
        }),
      ),
    },
    run: async (user) => {
      await user.open('order');
      await user.command('Archive');
      const started = [{ to: 'POST workflows/ArchiveOrder/runs', body: archived }];
      await user.sends([], differs('startsAtOnce', started));
      const names = ['New chain', 'Brake pads', 'Oven door'];
      const newNames = ['New chain (archived)', 'Brake pads', 'Oven door'];
      await user.sees('rows', names, differs('startsAtOnce', newNames));
    },
  },
]);
