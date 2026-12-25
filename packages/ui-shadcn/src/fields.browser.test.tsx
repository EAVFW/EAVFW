import { expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { getFixture } from '@eavfw/kit-contract';
import type { KitPart } from '@eavfw/core/kit';

import '../styles.css';
import { KitRoot, shadcnKit } from '.';

const getBackground = async (part: KitPart, fixture: string) => {
  const { unmount } = await render(
    <KitRoot theme="light">
      {getFixture(part, fixture).render(shadcnKit, () => () => undefined)}
    </KitRoot>,
  );
  const field = page.getByRole(part === 'ChoicesField' ? 'combobox' : 'textbox').element();
  const { backgroundColor } = getComputedStyle(field);
  await unmount();
  return backgroundColor;
};

it('shows whether several choices can be changed the way a text field does', async () => {
  const open = await getBackground('TextField', 'Udfyldt');
  const locked = await getBackground('TextField', 'Skrivebeskyttet');
  expect(open).not.toBe(locked);
  expect(await getBackground('ChoicesField', 'Udfyldt')).toBe(open);
  expect(await getBackground('ChoicesField', 'Skrivebeskyttet')).toBe(locked);
});
