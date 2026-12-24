import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import {
  button,
  choose,
  click,
  isDisabled,
  isDrawn,
  isLeftToBrowser,
  picker as findPicker,
  press,
  said,
  scrollerOf,
  top,
} from './queries';
import type { Check, Stage } from './stage';

const DOUBLE_CLICK = 'Dobbeltklik åbner, overskriften åbner panelet';
const CLICK = 'Klik åbner, overskriften sorterer';
const SHELVES = ['Reol 1', 'Reol 2', 'Reol 3', 'Reol 4', 'Reol 5'];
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
      expect(callsTo('onGesture')).toEqual([
        [{ kind: 'only', id: '2' }],
        [{ kind: 'toggle', id: '3' }],
        [{ kind: 'range', id: '5' }],
      ]);
      expect(callsTo('onOpen')).toEqual([]);
      await cell('Reol 4').dblClick();
      expect(callsTo('onOpen')).toEqual([['4']]);
    },
  },
  {
    name: 'opens on one click when it should',
    run: async ({ show, callsTo }) => {
      await show(CLICK);
      await click(cell('Reol 4'));
      expect(callsTo('onOpen')).toEqual([['4']]);
      expect(callsTo('onGesture')).toEqual([]);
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
      await expect.element(checkbox('Vælg Det stille fyr 2')).toBeChecked();
      expect(rowOf('Reol 2').getAttribute('aria-selected')).toBe('true');
      await click(checkbox('Vælg alle'));
      await expect.element(checkbox('Vælg alle')).toBeChecked();
      await click(checkbox('Vælg alle'));
      expect(callsTo('onGesture')).toEqual([
        [{ kind: 'toggle', id: '2' }],
        [{ kind: 'all' }],
        [{ kind: 'clear' }],
      ]);
      await show('Kun visning');
      expect(page.getByRole('checkbox').elements()).toEqual([]);
    },
  },
];

async function expectPanel({ callsTo }: Stage): Promise<void> {
  const panel = page.getByRole('dialog', { name: 'Filtrer kolonnen' });
  await expect.element(panel).toBeVisible();
  await click(panel.getByRole('button', { name: 'Anvend' }));
  expect(callsTo('onClick')).toEqual([['Anvend']]);
  await click(panel.getByRole('button', { name: 'Luk' }));
  await expect.element(panel).not.toBeInTheDocument();
  expect(callsTo('columnPanel.onOpenChange')).toEqual([['title'], [null]]);
}

const headerChecks: Check[] = [
  {
    name: 'opens the panel from the header',
    run: async (stage) => {
      await stage.show(DOUBLE_CLICK);
      expect(header('Titel').getByRole('button').elements()).not.toEqual([]);
      await click(headerText('Titel'));
      await expectPanel(stage);
    },
  },
  {
    name: 'sorts from the header and opens the panel from its own button',
    run: async (stage) => {
      await stage.show(CLICK);
      await click(headerText('Titel'));
      expect(stage.callsTo('onSort')).toEqual([['title']]);
      expect(stage.callsTo('columnPanel.onOpenChange')).toEqual([]);
      await click(button('Filtrer Titel'));
      await expectPanel(stage);
      expect(stage.callsTo('onSort')).toHaveLength(1);
    },
  },
  {
    name: 'closes the panel on Escape',
    run: async ({ show, callsTo }) => {
      await show(CLICK);
      await click(button('Filtrer Titel'));
      await expect.element(page.getByRole('dialog')).toBeVisible();
      await userEvent.keyboard('{Escape}');
      expect(callsTo('columnPanel.onOpenChange')).toEqual([['title'], [null]]);
    },
  },
  {
    name: 'tells how it is sorted and filtered',
    run: async ({ show }) => {
      await show('Sorteret, filtreret og valgt');
      await expect.element(header('Titel')).toHaveAttribute('aria-sort', 'ascending');
      expect(said(header('Titel').element())).toContain('Filtreret');
      expect(said(header('Forfatter').element())).not.toContain('Filtreret');
      await show('Kun visning');
      expect(header('Titel').getByRole('button').elements()).toEqual([]);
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
      await expect
        .element(
          page.getByRole('table', { name: 'Bøger' }).or(page.getByRole('grid', { name: 'Bøger' })),
        )
        .toBeInTheDocument();
      const book = page.getByRole('link', { name: 'Havets stemmer 1' });
      const author = page.getByRole('link', { name: 'Bent Krogh' }).first();
      expect(isLeftToBrowser(book.element())).toBe(true);
      expect([...callsTo('onOpen'), ...callsTo('onNavigate')]).toEqual([]);
      await click(author);
      expect(callsTo('onNavigate')).toEqual([['#Bent%20Krogh']]);
      await click(book);
      const opened = [...callsTo('onOpen'), ...callsTo('onNavigate').slice(1)];
      expect(opened).toHaveLength(1);
      expect(['1', '#bog-1']).toContain(opened[0][0]);
      expect(callsTo('onGesture')).toEqual([]);
    },
  },
  {
    name: 'tells empty from loading',
    run: async ({ show }) => {
      const empty = page.getByText('Her er ikke noget endnu');
      await show('Ingen rækker');
      await expect.element(empty).toBeVisible();
      expect(said(document.body)).not.toContain('Henter');
      await show('Henter første gang');
      expect(empty.elements()).toEqual([]);
      expect(said(document.body)).toContain('Henter');
      await show('Henter igen');
      expect(said(document.body)).toContain('Henter');
    },
  },
  {
    name: 'keeps the header in view and the pager after the rows',
    run: async ({ show }) => {
      await show('100 rækker i fast højde');
      const scroller = scrollerOf(rowOf('Havets stemmer 1'));
      expect(scroller.clientHeight).toBeLessThanOrEqual(400);
      const before = top(header('Titel').element());
      scroller.scrollTop = scroller.scrollHeight;
      expect(Math.abs(top(header('Titel').element()) - before)).toBeLessThan(4);
      const lastRow = rowOf('Under broen 100').getBoundingClientRect();
      const pagerButton = button('Næste side').element().getBoundingClientRect();
      expect(pagerButton.top).toBeGreaterThanOrEqual(lastRow.bottom - 1);
      expect(pagerButton.bottom).toBeLessThanOrEqual(scroller.getBoundingClientRect().top + 401);
    },
  },
  {
    // A kit may scroll sideways or leave out columns from the end, but not cut one off.
    name: 'shows or leaves out whole columns when there is no room',
    run: async ({ show }) => {
      await show('12 kolonner på smal plads');
      const all = Array.from({ length: 12 }, (_, index) => `Kolonne ${index + 1}`);
      const isShown = (name: string) =>
        page.getByRole('columnheader', { name, exact: true }).elements().length > 0;
      const shown = all.filter(isShown);
      expect(shown.length).toBeGreaterThan(0);
      expect(shown).toEqual(all.slice(0, shown.length));
      for (const name of shown) {
        const element = page.getByRole('columnheader', { name, exact: true }).element();
        element.scrollIntoView({ inline: 'end', block: 'nearest' });
        expect(isDrawn(element), name).toBe(true);
        expect(element.getBoundingClientRect().right, `${name} is cut off`).toBeLessThan(400);
      }
    },
  },
];

export const pager: Check[] = [
  {
    name: 'reports each step',
    run: async ({ show, callsTo }) => {
      await show('Midt i listen');
      await expect.element(page.getByText('101 - 200 af 240 (0 valgt)')).toBeVisible();
      await expect.element(page.getByText('Side 2')).toBeVisible();
      await click(button('Første side'));
      await click(button('Forrige side'));
      await click(button('Næste side'));
      for (const name of ['onFirst', 'onPrevious', 'onNext']) {
        expect(callsTo(name), name).toHaveLength(1);
      }
    },
  },
  {
    name: 'offers no step that is not possible',
    run: async ({ show }) => {
      await show('Første side');
      expect(isOffered('Første side')).toBe(false);
      expect(isOffered('Forrige side')).toBe(false);
      expect(isOffered('Næste side')).toBe(true);
      await show('Sidste side');
      expect(isOffered('Næste side')).toBe(false);
    },
  },
];

function isOffered(name: string): boolean {
  const found = button(name).elements();
  if (found.length > 0) press(button(name));
  return found.some((element) => !isDisabled(element));
}

export const picker: Check[] = [
  {
    name: 'shows the choice and reports another',
    run: async ({ show, callsTo }) => {
      for (const name of ['Med etiket', 'Skjult etiket']) {
        await show(name);
        const control = findPicker('Visning');
        await expect.element(control).toBeVisible();
        expect(shownIn(control.element()), name).toContain('Alle bøger');
        await choose(control, 'Udlånte bøger');
        await expect.poll(() => shownIn(control.element())).toContain('Udlånte bøger');
      }
      expect(callsTo('onSelect')).toEqual([['Udlånte bøger'], ['Udlånte bøger']]);
    },
  },
  {
    name: 'draws its label unless it is hidden',
    run: async ({ show }) => {
      const isLabelDrawn = () =>
        page.getByText('Visning', { exact: true }).elements().some(isDrawn);
      await show('Med etiket');
      expect(isLabelDrawn()).toBe(true);
      await show('Skjult etiket');
      expect(isLabelDrawn()).toBe(false);
    },
  },
];

const shownIn = (control: Element): string =>
  control instanceof HTMLSelectElement
    ? (control.selectedOptions[0]?.text ?? '')
    : control instanceof HTMLInputElement
      ? control.value
      : (control.textContent ?? '');

export const search: Check[] = [
  {
    name: 'reports what is typed',
    run: async ({ show, callsTo }) => {
      await show('Med tekst');
      const box = page
        .getByRole('searchbox', { name: 'Søg i bøger' })
        .or(page.getByRole('textbox', { name: 'Søg i bøger' }));
      await expect.element(box).toHaveValue('havet');
      await click(box);
      await userEvent.keyboard('{End}s');
      expect(callsTo('onChange')).toEqual([['havets']]);
    },
  },
];
