import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { button, click, isDisabled, isDrawn, press, region, said, top } from './queries';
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
      expect(isDrawn(title)).toBe(true);
      expect(region('header').contains(title)).toBe(true);
      await expect.element(page.getByText('Bøger')).toBeVisible();
    },
  },
  {
    name: 'keeps a hidden title for screen readers',
    run: async ({ show }) => {
      await show('Skjult titel');
      const title = page.getByRole('heading', { level: 1, name: 'Bøger' }).element();
      expect(isDrawn(title)).toBe(false);
    },
  },
];

export const tabs: Check[] = [
  {
    name: 'reports a click and marks the selected tab',
    run: async ({ show, callsTo }) => {
      await show('Tre faner');
      await expect.element(page.getByRole('tablist', { name: 'Bog' })).toBeInTheDocument();
      expect(tab('Udlån').element().id).toBe('faner-tab-Udlån');
      await expect.element(tab('Generelt')).toHaveAttribute('aria-selected', 'true');
      await click(tab('Udlån'));
      expect(callsTo('onSelect')).toEqual([['Udlån']]);
      await expect.element(tab('Udlån')).toHaveAttribute('aria-selected', 'true');
      await expect.element(tab('Generelt')).toHaveAttribute('aria-selected', 'false');
    },
  },
  {
    name: 'moves with the arrow keys',
    run: async ({ show, callsTo }) => {
      await show('Tre faner');
      await userEvent.keyboard('{Tab}');
      expect(document.activeElement).toBe(tab('Generelt').element());
      await userEvent.keyboard('{ArrowRight}');
      expect(document.activeElement).toBe(tab('Udlån').element());
      if (callsTo('onSelect').length === 0) await userEvent.keyboard('{Enter}');
      expect(callsTo('onSelect')).toEqual([['Udlån']]);
    },
  },
  {
    name: 'tells of errors and does not open a locked tab',
    run: async ({ show, callsTo }) => {
      await show('Fejl og låst fane');
      expect(said(tab('Generelt').element())).toContain('Har fejl');
      const locked = tab('Udlån').element();
      expect(isDisabled(locked)).toBe(true);
      await userEvent.hover(locked);
      await expect
        .poll(() => said(locked) + said(document.querySelector('[role=tooltip]') ?? locked))
        .toContain('Kan åbnes, når posten er gemt');
      press(tab('Udlån'));
      expect(callsTo('onSelect')).toEqual([]);
    },
  },
  {
    name: 'reaches every tab when there are many',
    run: async ({ show, callsTo }) => {
      await show('Mange faner på smal plads');
      await click(tab('Kapitel 12'));
      expect(callsTo('onSelect')).toEqual([['Kapitel 12']]);
    },
  },
];

export const columns: Check[] = [
  {
    name: 'gives columns the same width and height',
    run: async ({ show }) => {
      await show('To kolonner');
      const [left, right] = cards();
      expect(left.width).toBeCloseTo(right.width, 0);
      expect(left.top).toBeCloseTo(right.top, 0);
      expect(right.left).toBeGreaterThanOrEqual(left.right);
    },
  },
  {
    name: 'lets the last card fill its column',
    run: async ({ show }) => {
      await show('To kort i samme kolonne');
      const [upper, lower, other] = cards();
      expect(lower.top).toBeGreaterThanOrEqual(upper.bottom);
      expect(Math.max(lower.bottom, other.bottom)).toBeCloseTo(
        Math.min(lower.bottom, other.bottom),
        0,
      );
    },
  },
  {
    name: 'stacks columns when there is no room',
    run: async ({ show }) => {
      await show('Smal plads');
      const [first, second] = cards();
      expect(second.top).toBeGreaterThanOrEqual(first.bottom);
      expect(second.left).toBeCloseTo(first.left, 0);
    },
  },
];

export const section: Check[] = [
  {
    name: 'has a heading only when it has a title',
    run: async ({ show }) => {
      await show('Med titel');
      await expect.element(page.getByRole('heading', { name: 'Udgivelse' })).toBeVisible();
      expect(region('section').textContent).toContain('Udgivet i 1987.');
      await show('Uden titel');
      expect(page.getByRole('heading').elements()).toEqual([]);
    },
  },
  {
    name: 'draws the toolbar above the content',
    run: async ({ show }) => {
      await show('Med kommandoer');
      const { bottom } = box(button('Opret udlån').element());
      expect(bottom).toBeLessThanOrEqual(top(page.getByText('Bogen er hjemme.').element()));
      expect(region('section').contains(button('Opret udlån').element())).toBe(true);
    },
  },
  {
    name: 'fills the height and gives it to its table',
    run: async ({ show }) => {
      await show('Fylder højden med en tabel');
      const { height } = box(region('section'));
      expect(height).toBeGreaterThan(420 * 0.9);
      expect(height).toBeLessThanOrEqual(421);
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
        expect(first.top).toBeCloseTo(last.top, 0);
        places.push([first.left - outer.left, outer.right - last.right]);
      }
      const [start, end, between] = places.map((ends) => ends.map((gap) => gap < 30));
      expect({ start, end, between }).toEqual({
        start: [true, false],
        end: [false, true],
        between: [true, true],
      });
    },
  },
  {
    name: 'places a column from top to bottom',
    run: async ({ show }) => {
      await show('Kolonne');
      const [first, second, third] = page.getByRole('button').elements().map(box);
      expect(second.top).toBeGreaterThanOrEqual(first.bottom);
      expect(third.top).toBeGreaterThanOrEqual(second.bottom);
    },
  },
  {
    name: 'wraps a row that has no room',
    run: async ({ show }) => {
      await show('Række på smal plads');
      const buttons = page.getByRole('button').elements().map(box);
      expect(buttons[2].top).toBeGreaterThan(buttons[0].top);
      expect(Math.max(...buttons.map(({ right }) => right))).toBeLessThan(buttons[0].left + 240);
    },
  },
];
