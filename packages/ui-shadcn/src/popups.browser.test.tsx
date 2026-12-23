import { expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { getFixture } from '@eavfw/kit-contract';

import '../styles.css';
import { KitRoot, shadcnKit } from '.';

/** Outside the root a pop-up would have no colours. */
it.each([
  ['CommandBar', '12 kommandoer på smal plads', 'Flere kommandoer', 'menu'],
  ['TopBar', 'Med bruger', 'Åbn profil for Mikkel Lund', 'dialog'],
  ['Table', 'Dobbeltklik åbner, overskriften åbner panelet', 'Titel', 'dialog'],
  ['Dialog', 'Kræver svar', null, 'alertdialog'],
] as const)('opens the pop-up of %s inside the root', async (part, fixture, opener, role) => {
  await render(
    <KitRoot theme="light">
      {getFixture(part, fixture).render(shadcnKit, () => () => undefined)}
    </KitRoot>,
  );
  if (opener) await page.getByRole('button', { name: opener, exact: true }).click();
  const popUp = page.getByRole(role);
  await expect.element(popUp).toBeVisible();
  expect(popUp.element().closest('.eavfw-shadcn')).not.toBeNull();
});
