import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import {
  button,
  click,
  expectElement,
  expectFound,
  expectVisible,
  isDrawn,
  isLeftToBrowser,
  said,
  scrollerOf,
  top,
} from './queries';
import type { Check, Stage } from './stage';

const DOUBLE_CLICK = 'Dobbeltklik åbner, overskriften åbner panelet';
const CLICK = 'Klik åbner, overskriften sorterer';
const SHELVES = ['Reol 1', 'Reol 2', 'Reol 3', 'Reol 4', 'Reol 5'];
const CHECKS = ['Havets stemmer 1', 'Det stille fyr 2', 'Vinterhaven 3', 'Nattens kort 4'].map(
  (title) => `Vælg ${title}`,
);
const header = (name: string) => page.getByRole('columnheader', { name });
const headerText = (name: string) => header(name).getByText(name, { exact: true }).first();
const cell = (text: string) => page.getByText(text, { exact: true }).first();
const checkbox = (name: string) => page.getByRole('checkbox', { name, exact: true });

function rowOf(text: string): HTMLElement {
  const row = cell(text).element().closest<HTMLElement>('tr, [role=row]');
  if (!row) throw new Error(`"${text}" is not in a row`);
  return row;
}

const expectSelected = (shelves: string[], message: string) =>
  expect
    .poll(() => SHELVES.filter((shelf) => rowOf(shelf).ariaSelected === 'true'), {
      message,
      timeout: 2000,
    })
    .toEqual(shelves);

/** Shelf 1 to 5 stand in rows 1 to 5, in a cell without a link. */
const gestureChecks: Check[] = [
  {
    name: 'reports what a click on a row means',
    run: async ({ show, callsTo }) => {
      await show(DOUBLE_CLICK);
      await click(cell('Reol 2'));
      await click(cell('Reol 3'), { modifiers: ['Control'] });
      await click(cell('Reol 5'), { modifiers: ['Shift'] });
      // A kit may select on the press already, and then say so twice.
      const gestures = [...new Set(callsTo('onGesture').map((call) => JSON.stringify(call[0])))];
      expect(
        gestures.map((gesture) => JSON.parse(gesture)),
        'a click does not report the right gesture',
      ).toEqual([
        { kind: 'only', id: '2' },
        { kind: 'toggle', id: '3' },
        { kind: 'range', id: '5' },
      ]);
      expect(callsTo('onOpen'), 'a click on a row opens it').toEqual([]);
      await cell('Reol 4').dblClick();
      expect(callsTo('onOpen'), 'a double click does not open the row').toEqual([['4']]);
    },
  },
  {
    name: 'opens on one click when it should',
    run: async ({ show, callsTo }) => {
      await show(CLICK);
      await click(cell('Reol 4'));
      expect(callsTo('onOpen'), 'a click does not open the row').toEqual([['4']]);
      expect(callsTo('onGesture'), 'a click that opens also selects').toEqual([]);
    },
  },
  {
    // Whether moving selects, and what Space does to the other rows, is up to the kit.
    name: 'works from the keyboard',
    run: async ({ show, callsTo }) => {
      await show(DOUBLE_CLICK);
      rowOf('Reol 2').focus();
      expect(document.activeElement, 'a row cannot take focus').toBe(rowOf('Reol 2'));
      await userEvent.keyboard(' ');
      await expectSelected(['Reol 2'], 'Space does not select the focused row');
      await userEvent.keyboard('{Control>}a{/Control}');
      await expectSelected(SHELVES, 'Ctrl+A does not select every row');
      await userEvent.keyboard('{Escape}');
      await expectSelected([], 'Escape does not clear the selection');
      await userEvent.keyboard('{Enter}');
      expect(callsTo('onOpen'), 'Enter does not open the focused row').toEqual([['2']]);
    },
  },
  {
    name: 'moves from row to row with the keys, as one tab stop',
    run: async ({ show }) => {
      await show(DOUBLE_CLICK);
      const stops = SHELVES.map(rowOf).filter((row) => row.tabIndex === 0);
      expect(stops, 'the rows are not one tab stop').toHaveLength(1);
      rowOf('Reol 1').focus();
      for (const [keys, shelf] of [
        ['{ArrowDown}', 'Reol 2'],
        ['{End}', 'Reol 5'],
        ['{ArrowUp}', 'Reol 4'],
        ['{Home}', 'Reol 1'],
        ['{Control>}{ArrowDown}{ArrowDown}{/Control}', 'Reol 3'],
      ]) {
        await userEvent.keyboard(keys);
        expect(document.activeElement, `${keys} does not move to ${shelf}`).toBe(rowOf(shelf));
      }
      expect(rowOf('Reol 3').tabIndex, 'the tab stop does not follow the focus').toBe(0);
      await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
      await expectSelected(['Reol 3', 'Reol 4'], 'Shift does not extend from the focused row');
    },
  },
  {
    name: 'selects with checkboxes and shows what is selected',
    run: async ({ show, callsTo }) => {
      await show(DOUBLE_CLICK);
      await click(checkbox('Vælg Det stille fyr 2'));
      await expectElement(
        checkbox('Vælg Det stille fyr 2'),
        'the checkbox of a selected row is not checked',
      ).toBeChecked();
      expect(rowOf('Reol 2').getAttribute('aria-selected'), 'a selected row does not say so').toBe(
        'true',
      );
      await click(checkbox('Vælg alle'));
      await expectElement(
        checkbox('Vælg alle'),
        "the header's checkbox is not checked when every row is selected",
      ).toBeChecked();
      await click(checkbox('Vælg alle'));
      expect(callsTo('onGesture'), 'a checkbox does not report the right gesture').toEqual([
        [{ kind: 'toggle', id: '2' }],
        [{ kind: 'all' }],
        [{ kind: 'clear' }],
      ]);
    },
  },
  {
    name: 'selects a range with Shift, also on the checkboxes',
    run: async ({ show }) => {
      await show(DOUBLE_CLICK);
      const check = (shelf: number, modifiers: ('Control' | 'Shift')[]) =>
        click(checkbox(CHECKS[shelf - 1]), { modifiers });
      await check(2, []);
      await check(4, ['Shift']);
      await expectSelected(SHELVES.slice(1, 4), 'Shift on a checkbox does not select a range');
      await expectElement(
        checkbox(CHECKS[3]),
        'the clicked checkbox does not take the focus',
      ).toHaveFocus();
      await check(1, ['Shift']);
      await expectSelected(SHELVES.slice(0, 2), 'a second Shift does not replace the range');
      await check(4, []);
      await click(cell('Reol 5'), { modifiers: ['Control', 'Shift'] });
      await expectSelected(
        SHELVES.filter((shelf) => shelf !== 'Reol 3'),
        'Ctrl+Shift does not add a range to the selection',
      );
      expect(getSelection()?.toString(), 'Shift marks the text between two clicks').toBe('');
    },
  },
  {
    name: 'opens its rows when nothing can be selected',
    run: async ({ show, callsTo }) => {
      await show('Kun visning');
      expect(
        page.getByRole('checkbox').elements(),
        'a table without selection has checkboxes',
      ).toEqual([]);
      await cell('Reol 4').dblClick();
      expect(callsTo('onOpen'), 'a table without selection does not open its rows').toEqual([
        ['4'],
      ]);
      expect(callsTo('onGesture'), 'a table without selection selects').toEqual([]);
    },
  },
];

async function expectPanel({ callsTo }: Stage): Promise<void> {
  const panel = page.getByRole('dialog', { name: 'Filtrer kolonnen' });
  await expectVisible(panel, 'the column panel does not open');
  await click(panel.getByRole('button', { name: 'Anvend' }));
  expect(callsTo('onClick'), 'the content of the panel does not work').toEqual([['Anvend']]);
  await click(panel.getByRole('button', { name: 'Luk' }));
  await expectElement(panel, 'the panel does not close').not.toBeInTheDocument();
  expect(
    callsTo('columnPanel.onOpenChange'),
    'the panel does not report that it opens and closes',
  ).toEqual([['title'], [null]]);
}

const headerChecks: Check[] = [
  {
    name: 'opens the panel from the header',
    run: async (stage) => {
      await stage.show(DOUBLE_CLICK);
      expect(
        header('Titel').getByRole('button').elements(),
        'the header has no button',
      ).not.toEqual([]);
      await click(headerText('Titel'));
      await expectPanel(stage);
    },
  },
  {
    name: 'sorts from the header and opens the panel from its own button',
    run: async (stage) => {
      await stage.show(CLICK);
      await click(headerText('Titel'));
      expect(stage.callsTo('onSort'), 'the header does not sort').toEqual([['title']]);
      expect(stage.callsTo('columnPanel.onOpenChange'), 'sorting opens the panel').toEqual([]);
      await click(button('Filtrer Titel'));
      await expectPanel(stage);
      expect(stage.callsTo('onSort'), 'opening the panel sorts').toHaveLength(1);
    },
  },
  {
    name: 'closes the panel on Escape',
    run: async ({ show, callsTo }) => {
      await show(CLICK);
      await click(button('Filtrer Titel'));
      await expectVisible(page.getByRole('dialog'), 'the column panel does not open');
      await userEvent.keyboard('{Escape}');
      expect(callsTo('columnPanel.onOpenChange'), 'Escape does not close the panel once').toEqual([
        ['title'],
        [null],
      ]);
    },
  },
  {
    name: 'tells how it is sorted and filtered',
    run: async ({ show }) => {
      await show('Sorteret, filtreret og valgt');
      await expectElement(
        header('Titel'),
        'the header does not say how it is sorted',
      ).toHaveAttribute('aria-sort', 'ascending');
      expect(
        said(header('Titel').element()),
        'the header does not say that it is filtered',
      ).toContain('Filtreret');
      expect(
        said(header('Forfatter').element()),
        'a header without a filter says that it is filtered',
      ).not.toContain('Filtreret');
      await expectElement(
        page.getByRole('columnheader').getByText('Hylde'),
        'a header the app draws is not shown',
      ).toBeVisible();
      await show('Kun visning');
      expect(
        header('Titel').getByRole('button').elements(),
        'a header with nothing to do has a button',
      ).toEqual([]);
    },
  },
];

export const table: Check[] = [
  ...gestureChecks,
  ...headerChecks,
  {
    name: 'is a named table with real links',
    run: async ({ show, callsTo }) => {
      await show(DOUBLE_CLICK);
      await expectFound(
        page.getByRole('table', { name: 'Bøger' }).or(page.getByRole('grid', { name: 'Bøger' })),
        'the table has no name',
      );
      const book = page.getByRole('link', { name: 'Havets stemmer 1' });
      const author = page.getByRole('link', { name: 'Bent Krogh' }).first();
      await expectFound(book, 'a cell with an address is not a link');
      expect(isLeftToBrowser(book.element()), 'a link in a cell cannot open in a new tab').toBe(
        true,
      );
      expect(
        [...callsTo('onOpen'), ...callsTo('onNavigate')],
        'a Ctrl+click on a link also opens it here',
      ).toEqual([]);
      await click(author);
      expect(callsTo('onNavigate'), 'a link to another record does not go there').toEqual([
        ['#Bent%20Krogh'],
      ]);
      await click(book);
      const opened = [...callsTo('onOpen'), ...callsTo('onNavigate').slice(1)];
      expect(opened, 'the link to the record does not open it once').toHaveLength(1);
      expect(['1', '#bog-1'], 'the link opens something else than the record').toContain(
        opened[0][0],
      );
      expect(callsTo('onGesture'), 'a click on a link selects the row').toEqual([]);
    },
  },
  {
    name: 'tells empty from loading',
    run: async ({ show }) => {
      const empty = page.getByText('Her er ikke noget endnu');
      await show('Ingen rækker');
      await expectVisible(empty, 'an empty table does not say so');
      expect(said(document.body), 'an empty table says that it is loading').not.toContain('Henter');
      await show('Henter første gang');
      expect(empty.elements(), 'a table that is loading says that it is empty').toEqual([]);
      expect(said(document.body), 'the first load is not announced').toContain('Henter');
      await show('Henter igen');
      expect(said(document.body), 'a later load is not announced').toContain('Henter');
    },
  },
  {
    name: 'keeps the header in view and the pager after the rows',
    run: async ({ show }) => {
      await show('100 rækker i fast højde');
      const scroller = scrollerOf(rowOf('Havets stemmer 1'));
      expect(scroller.clientHeight, 'the table is higher than its container').toBeLessThanOrEqual(
        400,
      );
      const before = top(header('Titel').element());
      scroller.scrollTop = scroller.scrollHeight;
      expect(
        Math.abs(top(header('Titel').element()) - before),
        'the header scrolls away',
      ).toBeLessThan(4);
      const lastRow = rowOf('Under broen 100').getBoundingClientRect();
      const pagerButton = button('Næste side').element().getBoundingClientRect();
      expect(pagerButton.top, 'the pager is not below the last row').toBeGreaterThanOrEqual(
        lastRow.bottom - 1,
      );
      expect(pagerButton.bottom, 'the pager is outside the table').toBeLessThanOrEqual(
        scroller.getBoundingClientRect().top + 401,
      );
    },
  },
  {
    name: 'shows every column it has room for, and none that is cut off',
    run: async ({ show, narrowTable }) => {
      await show('12 kolonner på smal plads');
      const columnHeader = (name: string) => page.getByRole('columnheader', { name, exact: true });
      const all = Array.from({ length: 12 }, (_, index) => `Kolonne ${index + 1}`);
      const shown = all.filter((name) => columnHeader(name).elements().length > 0);
      expect(shown[0], 'the first column is left out').toBe(all[0]);
      if (narrowTable === 'scrolls') {
        expect(shown, 'a table that scrolls leaves out columns').toEqual(all);
      } else {
        const room = roomFrom(columnHeader(all[0]).element());
        const fitting = all.slice(0, Math.floor(room / narrowTable.dropsBelow));
        expect(shown, 'the columns are not the ones there is room for').toEqual(fitting);
      }
      for (const name of shown) {
        const element = columnHeader(name).element();
        element.scrollIntoView({ inline: 'end', block: 'nearest' });
        expect(isDrawn(element), `${name} is not drawn`).toBe(true);
        expect(element.getBoundingClientRect().right, `${name} is cut off`).toBeLessThan(400);
      }
    },
  },
];

/** Pixels from the left of an element to the scrollbar of what it is in. */
function roomFrom(element: Element): number {
  const scroller = scrollerOf(element);
  const left = scroller.getBoundingClientRect().left + scroller.clientLeft;
  return left + scroller.clientWidth - element.getBoundingClientRect().left;
}
