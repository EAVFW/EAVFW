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

const show = (name: string) =>
  render(<TestRoot>{getFixture('Table', name).render(fluentKit, () => vi.fn())}</TestRoot>);

const showFiveRows = () => show('Dobbeltklik åbner, overskriften åbner panelet');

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

const active = () => document.activeElement as HTMLElement;

it('moves a page with PageDown and PageUp', async () => {
  await show('100 rækker i fast højde');
  await userEvent.click(rows()[1].children[2]);
  const scroller = rows()[0].closest('table')?.parentElement as HTMLElement;
  const step = Math.floor(scroller.clientHeight / rows()[0].offsetHeight) + 1;
  await press([
    ['{PageDown}', [1 + step], 1 + step],
    ['{PageUp}', [1], 1],
    ['{PageUp}', [0], 0],
    ['{Control>}{PageDown}{/Control}', [0], step],
  ]);
});

it('goes to the links of a row with Right and stays among them', async () => {
  await showFiveRows();
  await userEvent.click(page.getByText('Reol 2', { exact: true }));
  const links = [...rows()[1].querySelectorAll('a')];
  expect(links.length).toBeGreaterThan(1);
  for (const [key, link] of [
    ['{ArrowRight}', links[0]],
    ['{ArrowRight}', links[1]],
    ['{End}', links[links.length - 1]],
    ['{ArrowRight}', links[links.length - 1]],
    ['{Home}', links[0]],
    ['{ArrowLeft}', links[0]],
  ] as const) {
    await userEvent.keyboard(key);
    expect(active(), key).toBe(link);
  }
  await press([['{ArrowDown}', [2], 2]]);
  expect(active()).toBe(rows()[2]);
});

it('has one tab stop in the header and one in the rows', async () => {
  await showFiveRows();
  const header = document.querySelector('thead') as HTMLElement;
  const selectAll = page.getByRole('checkbox', { name: 'Vælg alle' }).element();
  await userEvent.click(page.getByText('Reol 2', { exact: true }));
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
  expect(active()).toBe(selectAll);
  await userEvent.keyboard('{Tab}');
  expect(active()).toBe(rows()[1]);
  await userEvent.keyboard('{Tab}');
  expect(active().closest('table')).toBeNull();
  expect(header.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
});

it('moves in the header with the arrow keys, and between the header and the rows', async () => {
  await showFiveRows();
  const selectAll = page.getByRole('checkbox', { name: 'Vælg alle' }).element();
  const titles = [...document.querySelectorAll('thead button')];
  await userEvent.click(page.getByText('Reol 1', { exact: true }));
  for (const [key, element] of [
    ['{ArrowUp}', selectAll],
    ['{ArrowLeft}', selectAll],
    ['{ArrowRight}', titles[0]],
    ['{End}', titles[titles.length - 1]],
    ['{ArrowRight}', titles[titles.length - 1]],
    ['{Home}', selectAll],
    ['{ArrowRight}', titles[0]],
    ['{ArrowDown}', rows()[0]],
    ['{ArrowUp}', titles[0]],
  ] as const) {
    await userEvent.keyboard(key);
    expect(active(), key).toBe(element);
  }
  await expect.poll(state).toEqual({ selected: [0], focused: -1 });
});

it('selects the row that ArrowDown goes to from the header when none is selected', async () => {
  await showFiveRows();
  (page.getByRole('checkbox', { name: 'Vælg alle' }).element() as HTMLElement).focus();
  await press([['{ArrowDown}', [0], 0]]);
});

it('selects a row when a mouse button is pressed on it, unless it is selected', async () => {
  await showFiveRows();
  await userEvent.click(page.getByText('Reol 2', { exact: true }), { button: 'right' });
  await expect.poll(state).toEqual({ selected: [1], focused: 1 });
  await userEvent.click(page.getByText('Reol 4', { exact: true }), { modifiers: ['Control'] });
  await userEvent.click(page.getByText('Reol 2', { exact: true }), { button: 'right' });
  await expect.poll(state).toEqual({ selected: [1, 3], focused: 1 });
});

it('selects the row where a drag starts and marks no text', async () => {
  await showFiveRows();
  await userEvent.dragAndDrop(
    page.getByText('Reol 1', { exact: true }),
    page.getByText('Reol 4', { exact: true }),
  );
  await expect.poll(state).toEqual({ selected: [0], focused: 0 });
  expect(getSelection()?.toString()).toBe('');
});
