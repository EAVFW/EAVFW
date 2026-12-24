import { expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { classicPreset, modernPreset } from './preset';
import { button, isAt, open, server, textbox } from './testPage';

const tab = (name: string) => page.getByRole('tab', { name });

it.each([
  ['classic', classicPreset],
  ['modern', modernPreset],
])('opens the tab with a field the server asks for, in %s', async (_, preset) => {
  await open('/task/new', { preset });
  await expect.element(tab('More')).toHaveAttribute('aria-disabled', 'true');
  server.override = ({ method, body }) =>
    method === 'POST' && !body?.budget
      ? {
          status: 400,
          body: { errors: [{ Error: 'Is needed', AttributeSchemaName: 'Budget' }] },
        }
      : undefined;
  await textbox('Name').fill('Paint');
  await button('Save').click();
  await expect.element(page.getByText('Budget on the tab More: Is needed')).toBeVisible();

  await tab('More').click();
  await textbox('Budget').fill('5');
  await expect.element(textbox('Budget')).toHaveValue('5');
  await tab('General').click();
  await expect.element(textbox('Name')).toHaveValue('Paint');
  await button('Save').click();
  await isAt('/task/created-4');
  expect(server.sent('POST').at(-1)?.body).toMatchObject({ name: 'Paint', budget: 5 });
});
