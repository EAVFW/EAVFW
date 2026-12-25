import type { EntityDefinition } from '@eavfw/manifest';
import { beforeEach, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import type { PanelProps } from './extensions';
import { useCommand, useCurrentRecord, useWizard } from './hooks';
import { testAppManifest, withTask } from './testAppManifest';
import { button, dialog, open, textbox } from './testPage';

const inOneSection = (settings: object) => ({ columns: { C: { sections: { S: settings } } } });
const wizards = {
  Plan: {
    title: 'Plan a task',
    triggers: {},
    tabs: {
      WHAT: { title: 'What', ...inOneSection({ fields: { Name: {}, Done: {} } }) },
      WHY: {
        title: 'Why',
        visible: "@equals(formvalue('done'), true)",
        ...inOneSection({ fields: { Notes: {} } }),
      },
      CHECK: { title: 'Check', control: 'Summary', actions: { send: { text: 'Send it' } } },
    },
  },
} as unknown as EntityDefinition['wizards'];

function Plan() {
  const { open: openWizard } = useWizard();
  useCommand({ key: 'plan', label: 'Plan', onRun: () => openWizard('task', 'Plan') });
  return null;
}
const Summary = ({ place }: PanelProps) => (
  <p>{`${place}: ${String(useCurrentRecord()?.values.name)}`}</p>
);

const step = (name: string) => dialog('Plan a task').getByRole('button', { name });

beforeEach(async () => {
  const { All } = testAppManifest.entities.Task.views ?? {};
  await open('/task', {
    manifest: withTask({
      wizards,
      views: { All: { ...All, ribbon: { plan: {} } } } as EntityDefinition['views'],
    }),
    extensions: { commands: { plan: Plan }, panels: { Summary } },
  });
  await button('Plan').click();
});

it('goes through the steps, and asks for what is missing in the one that is shown', async () => {
  await button('Next').click();
  await expect.element(page.getByText('Fill in this field')).toBeVisible();
  await textbox('Name').fill('Painting');
  await button('Next').click();
  await expect.element(page.getByText('step: Painting')).toBeVisible();
  await button('Send it').click();
  await expect.element(dialog('Plan a task')).not.toBeInTheDocument();
});

it('has a step more for some values, and can go back', async () => {
  await textbox('Name').fill('Painting');
  await expect.element(step('Why')).not.toBeInTheDocument();
  await page.getByRole('checkbox', { name: 'Done' }).click();
  await button('Next').click();
  await expect.element(textbox('Notes')).toBeVisible();
  await step('What').click();
  await expect.element(textbox('Name')).toHaveValue('Painting');
});

it('asks before what is filled in is lost', async () => {
  await textbox('Name').fill('Painting');
  await userEvent.keyboard('{Escape}');
  const question = page.getByRole('alertdialog', { name: 'You are not finished' });
  await question.getByRole('button', { name: 'Cancel' }).click();
  await expect.element(textbox('Name')).toHaveValue('Painting');
  await userEvent.keyboard('{Escape}');
  await question.getByRole('button', { name: 'Close' }).first().click();
  await expect.element(dialog('Plan a task')).not.toBeInTheDocument();
});
