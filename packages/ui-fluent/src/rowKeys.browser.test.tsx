import { expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { getFixture, referencePageTheme, referenceTopBarTheme } from '@eavfw/kit-contract';

import { fluentKit } from '.';
import { makeTestRoot } from './testRoot';

const TestRoot = makeTestRoot(referencePageTheme, referenceTopBarTheme);

const rows = () => [...document.querySelectorAll<HTMLElement>('tbody tr')];

const state = () => ({
  selected: rows().flatMap((row, index) => (row.ariaSelected === 'true' ? [index] : [])),
  focused: rows().findIndex((row) => row.contains(document.activeElement)),
});

const showFiveRows = () => {
  const { render: draw } = getFixture('Table', 'Dobbeltklik åbner, overskriften åbner panelet');
  return render(<TestRoot>{draw(fluentKit, () => vi.fn())}</TestRoot>);
};

type Step = [keys: string, selected: number[], focused: number];

async function press(steps: Step[]): Promise<void> {
  for (const [index, [keys, selected, focused]] of steps.entries()) {
    await userEvent.keyboard(keys);
    await expect
      .poll(state, { message: `after step ${index + 1}, ${keys}`, timeout: 2000 })
      .toEqual({ selected, focused });
  }
}

it('selects while moving, as in @eavfw/apps', async () => {
  await showFiveRows();
  await userEvent.click(page.getByText('Reol 1', { exact: true }));
  await expect.poll(state).toEqual({ selected: [0], focused: 0 });
  await press([
    ['{ArrowDown}', [1], 1],
    ['{Shift>}{ArrowDown}{/Shift}', [1, 2], 2],
    ['{Control>}{ArrowDown}{/Control}', [1, 2], 3],
    [' ', [3], 3],
    ['{End}', [4], 4],
    ['{Home}', [0], 0],
    ['{Shift>}{End}{/Shift}', [0, 1, 2, 3, 4], 4],
    ['{Control>}{Home}{/Control}', [0, 1, 2, 3, 4], 0],
    ['{Escape}', [], 0],
    ['{ArrowDown}', [1], 1],
  ]);
});

it('starts a range where Ctrl moved to, and turns a row on and off with Ctrl+Space', async () => {
  await showFiveRows();
  await userEvent.click(page.getByText('Reol 1', { exact: true }));
  await press([
    ['{Control>}{ArrowDown}{ArrowDown}{/Control}', [0], 2],
    ['{Control>} {/Control}', [0, 2], 2],
    ['{Control>} {/Control}', [0], 2],
    ['{Shift>}{ArrowDown}{/Shift}', [2, 3], 3],
    ['{Escape}', [], 3],
    ['{Shift>}{ArrowDown}{/Shift}', [2, 3, 4], 4],
  ]);
});

it('starts a range at the first row when it is reached with Tab', async () => {
  await showFiveRows();
  rows()[0].focus();
  await press([['{Shift>}{ArrowDown}{/Shift}', [0, 1], 1]]);
});

it('understands the keys from a checkbox in the row too', async () => {
  await showFiveRows();
  await userEvent.click(page.getByRole('checkbox', { name: 'Vælg Vinterhaven 3' }));
  await press([
    ['{Control>}a{/Control}', [0, 1, 2, 3, 4], 2],
    ['{Escape}', [], 2],
    ['{ArrowDown}', [3], 3],
  ]);
});

it('goes on from a row that was reached with Shift+click', async () => {
  await showFiveRows();
  await userEvent.click(page.getByText('Reol 2', { exact: true }));
  await userEvent.click(page.getByText('Reol 4', { exact: true }), { modifiers: ['Shift'] });
  await expect.poll(state).toEqual({ selected: [1, 2, 3], focused: 3 });
  await press([['{ArrowDown}', [4], 4]]);
});
