import { expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { getFixture } from '@eavfw/kit-contract';

import '../styles.css';
import { KitRoot, shadcnKit } from '.';

const rows = () => [...document.querySelectorAll<HTMLElement>('tbody tr')];

const state = () => ({
  selected: rows().flatMap((row, index) => (row.ariaSelected === 'true' ? [index] : [])),
  focused: rows().indexOf(document.activeElement as HTMLElement),
});

const show = (name: string) =>
  render(
    <KitRoot theme="light">{getFixture('Table', name).render(shadcnKit, () => vi.fn())}</KitRoot>,
  );

it('moves without selecting; Space turns a row on and off and Shift extends', async () => {
  await show('Klik åbner, overskriften sorterer');
  rows()[0].focus();
  for (const [keys, selected, focused] of [
    ['{ArrowDown}', [], 1],
    [' ', [1], 1],
    ['{ArrowDown}{ArrowDown}', [1], 3],
    [' ', [1, 3], 3],
    [' ', [1], 3],
    ['{Home}', [1], 0],
    ['{Shift>}{ArrowDown}{/Shift}', [0, 1], 1],
    ['{End}', [0, 1], 4],
    ['{Escape}', [], 4],
  ] as const) {
    await userEvent.keyboard(keys);
    await expect.poll(state, { message: keys, timeout: 2000 }).toEqual({ selected, focused });
  }
});

it('keeps the focused row clear of the header that stays', async () => {
  await show('100 rækker i fast højde');
  rows()[40].focus();
  await userEvent.keyboard('{ArrowUp>12/}');
  expect(document.activeElement).toBe(rows()[28]);
  const header = document.querySelector('thead th')?.getBoundingClientRect();
  expect(rows()[28].getBoundingClientRect().top).toBeGreaterThanOrEqual((header?.bottom ?? 0) - 1);
});
