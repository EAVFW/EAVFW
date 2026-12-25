import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import {
  button,
  click,
  expectElement,
  expectFound,
  expectVisible,
  isDrawn,
  region,
  said,
  top,
} from './queries';
import { NARROW } from './stage';
import type { Check } from './stage';

const box = (element: Element) => element.getBoundingClientRect();
const cards = () => [...document.querySelectorAll('[data-region="section"]')].map(box);
const tab = (name: string) => page.getByRole('tab', { name });

export const pageHeader: Check[] = [
  {
    name: 'has the title as the main heading',
    run: async ({ show }) => {
      await show('Titel og undertitel');
      const title = page.getByRole('heading', { level: 1, name: 'Havets stemmer' }).element();
      expect(isDrawn(title), 'the title is not drawn').toBe(true);
      expect(region('header').contains(title), 'the title is outside the header region').toBe(true);
      await expectVisible(page.getByText('Bøger'), 'the subtitle is not shown');
    },
  },
  {
    name: 'keeps a hidden title for screen readers',
    run: async ({ show }) => {
      await show('Skjult titel');
      const title = page.getByRole('heading', { level: 1, name: 'Bøger' }).element();
      expect(isDrawn(title), 'the hidden title is drawn').toBe(false);
    },
  },
];

export const tabs: Check[] = [
  {
    name: 'reports a click and marks the selected tab',
    run: async ({ show, callsTo }) => {
      await show('Tre faner');
      await expectFound(page.getByRole('tablist', { name: 'Bog' }), 'the tabs have no name');
      expect(tab('Udlån').element().id, 'a tab does not have the id its panel points to').toBe(
        'faner-tab-Udlån',
      );
      await expectElement(
        tab('Generelt'),
        'the first tab is not marked as selected',
      ).toHaveAttribute('aria-selected', 'true');
      await click(tab('Udlån'));
      expect(callsTo('onSelect'), 'a click on a tab is not reported').toEqual([['Udlån']]);
      await expectElement(tab('Udlån'), 'the new tab is not marked as selected').toHaveAttribute(
        'aria-selected',
        'true',
      );
      await expectElement(
        tab('Generelt'),
        'the old tab is still marked as selected',
      ).toHaveAttribute('aria-selected', 'false');
    },
  },
  {
    name: 'moves with the arrow keys',
    run: async ({ show, callsTo }) => {
      await show('Tre faner');
      await userEvent.keyboard('{Tab}');
      expect(document.activeElement, 'Tab does not reach the selected tab').toBe(
        tab('Generelt').element(),
      );
      await userEvent.keyboard('{ArrowRight}');
      expect(document.activeElement, 'the arrow key does not move to the next tab').toBe(
        tab('Udlån').element(),
      );
      expect(callsTo('onSelect'), 'a tab opens before Enter').toEqual([]);
      await userEvent.keyboard('{Enter}');
      expect(callsTo('onSelect'), 'Enter does not open the tab').toEqual([['Udlån']]);
    },
  },
  {
    name: 'tells of errors and does not open a locked tab',
    run: async ({ show, callsTo }) => {
      await show('Fejl og låst fane');
      expect(said(tab('Generelt').element()), 'a tab with errors does not say so').toContain(
        'Har fejl',
      );
      const locked = tab('Udlån').element();
      await expectElement(locked, 'a locked tab does not say that it is disabled').toHaveAttribute(
        'aria-disabled',
        'true',
      );
      await expectElement(locked, 'a locked tab does not say why').toHaveAccessibleDescription(
        'Kan åbnes, når posten er gemt',
      );
      await userEvent.keyboard('{Tab}{ArrowRight}');
      expect(document.activeElement, 'a locked tab cannot be reached').toBe(locked);
      await userEvent.keyboard('{Enter} ');
      expect(callsTo('onSelect'), 'a locked tab opens from the keyboard').toEqual([]);
      await userEvent.click(locked, { force: true });
      expect(callsTo('onSelect'), 'a locked tab opens on a click').toEqual([]);
    },
  },
  {
    name: 'reaches every tab when there are many',
    run: async ({ show, callsTo }) => {
      await show('Mange faner på smal plads');
      await click(tab('Kapitel 12'));
      expect(callsTo('onSelect'), 'a tab without room cannot be reached').toEqual([['Kapitel 12']]);
    },
  },
];

export const columns: Check[] = [
  {
    // A kit may take the space between the columns from the later ones.
    name: 'shares the room between the columns, side by side',
    run: async ({ show }) => {
      await show('To kolonner');
      const [left, right] = cards();
      expect(Math.abs(left.width - right.width), 'one column gets more room').toBeLessThan(32);
      expect(left.top, 'the columns do not start at the same height').toBeCloseTo(right.top, 0);
      expect(right.left, 'the columns overlap').toBeGreaterThanOrEqual(left.right);
    },
  },
  {
    name: 'lets the last card fill its column',
    run: async ({ show }) => {
      await show('To kort i samme kolonne');
      const [upper, lower, other] = cards();
      expect(lower.top, 'the cards in a column overlap').toBeGreaterThanOrEqual(upper.bottom);
      expect(
        Math.max(lower.bottom, other.bottom),
        'the last card does not fill its column',
      ).toBeCloseTo(Math.min(lower.bottom, other.bottom), 0);
    },
  },
  {
    name: 'stacks columns when there is no room',
    run: async ({ show }) => {
      await page.viewport(...NARROW);
      await show('Smal plads');
      const [first, second] = cards();
      expect(second.top, 'the columns are not on top of each other').toBeGreaterThanOrEqual(
        first.bottom,
      );
      expect(second.left, 'the stacked columns do not start at the same edge').toBeCloseTo(
        first.left,
        0,
      );
    },
  },
];

export const section: Check[] = [
  {
    name: 'can be named by something outside it',
    run: async ({ show }) => {
      await show('Med navn udenfor');
      await expectVisible(page.getByRole('region', { name: 'Udgave' }), 'the section has no name');
    },
  },
  {
    name: 'has a heading only when it has a title',
    run: async ({ show }) => {
      await show('Med titel');
      await expectVisible(
        page.getByRole('heading', { name: 'Udgivelse' }),
        'the title of the section is not shown',
      );
      expect(region('section').textContent, 'the content of the section is not shown').toContain(
        'Udgivet i 1987.',
      );
      await show('Uden titel');
      expect(
        page.getByRole('heading').elements(),
        'a section without a title has a heading',
      ).toEqual([]);
    },
  },
  {
    name: 'has the size it is given',
    run: async ({ show }) => {
      await show('Med egen bredde');
      expect(region('section').style.width, 'the section does not have the width').toBe('200px');
    },
  },
  {
    name: 'draws the toolbar above the content',
    run: async ({ show }) => {
      await show('Med kommandoer');
      const { bottom } = box(button('Opret udlån').element());
      expect(bottom, 'the toolbar is not above the content').toBeLessThanOrEqual(
        top(page.getByText('Bogen er hjemme.').element()),
      );
      expect(
        region('section').contains(button('Opret udlån').element()),
        'the toolbar is outside the section',
      ).toBe(true);
    },
  },
  {
    name: 'fills the height and gives it to its table',
    run: async ({ show }) => {
      await show('Fylder højden med en tabel');
      const { height } = box(region('section'));
      expect(height, 'the section does not fill the height').toBeGreaterThan(420 * 0.9);
      expect(height, 'the section is higher than its container').toBeLessThanOrEqual(421);
    },
  },
];

export const stack: Check[] = [
  {
    name: 'places a row at the start, the end or apart',
    run: async ({ draw }) => {
      const places: Array<[number, number]> = [];
      for (const align of ['start', 'end', 'between'] as const) {
        await draw((kit) => (
          <div id="ramme" style={{ width: 600 }}>
            <kit.Stack direction="row" align={align}>
              <span>Første</span>
              <span>Anden</span>
            </kit.Stack>
          </div>
        ));
        const outer = box(document.getElementById('ramme') ?? document.body);
        const first = box(page.getByText('Første').element());
        const last = box(page.getByText('Anden').element());
        expect(first.top, 'the row is not on one line').toBeCloseTo(last.top, 0);
        places.push([first.left - outer.left, outer.right - last.right]);
      }
      const [start, end, between] = places.map((ends) => ends.map((gap) => gap < 30));
      expect({ start, end, between }, 'the row is not aligned as asked').toEqual({
        start: [true, false],
        end: [false, true],
        between: [true, true],
      });
    },
  },
  {
    name: 'gives the last in a row the room that is left',
    run: async ({ draw }) => {
      await draw((kit) => (
        <div id="ramme" style={{ width: 600 }}>
          <kit.Stack direction="row" align="fill">
            <span>Første</span>
            <span>Anden</span>
          </kit.Stack>
        </div>
      ));
      const outer = box(document.getElementById('ramme') ?? document.body);
      const first = box(page.getByText('Første').element());
      const last = box(page.getByText('Anden').element());
      expect(last.top, 'the row is not on one line').toBeCloseTo(first.top, 0);
      expect(last.width, 'the last is not as wide as it can be').toBeGreaterThan(450);
      expect(last.right, 'the last is wider than the row').toBeLessThanOrEqual(outer.right + 1);
    },
  },
  {
    name: 'places a column from top to bottom',
    run: async ({ show }) => {
      await show('Kolonne');
      const [first, second, third] = page.getByRole('button').elements().map(box);
      expect(second.top, 'the second is not below the first').toBeGreaterThanOrEqual(first.bottom);
      expect(third.top, 'the third is not below the second').toBeGreaterThanOrEqual(second.bottom);
    },
  },
  {
    name: 'wraps a row that has no room',
    run: async ({ show }) => {
      await show('Række på smal plads');
      const buttons = page.getByRole('button').elements().map(box);
      expect(buttons[2].top, 'the row does not wrap').toBeGreaterThan(buttons[0].top);
      expect(
        Math.max(...buttons.map(({ right }) => right)),
        'the row is wider than its container',
      ).toBeLessThan(buttons[0].left + 240);
    },
  },
];
