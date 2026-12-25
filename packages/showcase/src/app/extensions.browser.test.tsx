import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { prepareSampleApp } from './testPage';

const button = (name: string) => page.getByRole('button', { name, exact: true });
const field = (name: string) => page.getByRole('textbox', { name });

describe.each(['fluent', 'shadcn'] as const)('what an app adds, in %s', (key) => {
  const open = prepareSampleApp(key);

  it('has a control of its own, and a field that is shown for some values', async () => {
    await open('#/event/event-1');
    await button('Stjerner: ★★☆☆☆').click();
    await expect.element(button('Stjerner: ★★★☆☆')).toBeVisible();
    await expect.element(field('Lokale')).not.toBeInTheDocument();
    await field('Form').fill('Forsamling');
    await expect.element(field('Lokale')).toBeVisible();
  });

  it('has a command that opens a wizard, with a step of its own', async () => {
    await open('#/event/event-1');
    await button('Planlæg').click();
    const wizard = page.getByRole('dialog', { name: 'Planlæg arrangement' });
    await expect.element(wizard.getByRole('textbox', { name: 'Navn' })).toBeVisible();
    await wizard.getByRole('button', { name: 'Næste' }).click();
    await expect.element(wizard.getByText('Udfyld feltet')).toBeVisible();
    await wizard.getByRole('textbox', { name: 'Navn' }).fill('Sangaften');
    await wizard.getByRole('textbox', { name: 'Form' }).fill('Koncert');
    await wizard.getByRole('button', { name: 'Næste' }).click();
    await expect.element(wizard.getByText('Sangaften, Koncert')).toBeVisible();
    await wizard.getByRole('button', { name: 'Fortæl det til personalet' }).click();
    await wizard.getByRole('button', { name: 'Afslut' }).click();
    await expect.element(wizard).not.toBeInTheDocument();
    await expect.element(page.getByText('Personalet har fået besked')).toBeVisible();
  });
});
