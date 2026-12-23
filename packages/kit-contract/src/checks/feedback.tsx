import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { button, click, isDisabled, press, said } from './queries';
import type { Check } from './stage';

const LIVE = '[role=alert], [role=status], [aria-live=polite], [aria-live=assertive]';

export const message: Check[] = [
  {
    name: 'is shown and announced',
    run: async ({ show }) => {
      for (const [name, title] of [
        ['Fejl', 'Posten blev ikke gemt'],
        ['Lykkedes', 'Gemt'],
      ]) {
        await show(name);
        const text = page.getByText(title, { exact: true }).first();
        await expect.element(text).toBeVisible();
        expect(text.element().closest(LIVE), name).not.toBeNull();
        expect(page.getByRole('button').elements()).toEqual([]);
      }
    },
  },
  {
    name: 'can be closed',
    run: async ({ show, callsTo }) => {
      await show('Kan lukkes og har indhold');
      await expect.element(page.getByText('Det stille fyr er reserveret.')).toBeVisible();
      await click(button('Luk'));
      expect(callsTo('onClose')).toHaveLength(1);
    },
  },
];

export const progress: Check[] = [
  {
    name: 'is a named progress bar only while active',
    run: async ({ show }) => {
      await show('I gang');
      await expect
        .element(page.getByRole('progressbar', { name: 'Henter' }))
        .toHaveAttribute('data-region', 'progress');
      await show('Ikke i gang');
      expect(page.getByRole('progressbar').elements()).toEqual([]);
    },
  },
];

export const loading: Check[] = [
  {
    name: 'says what it is waiting for',
    run: async ({ show }) => {
      for (const name of ['Formular', 'På linjen']) {
        await show(name);
        const waiting = [...document.querySelectorAll('[role=status], [role=progressbar]')];
        expect(waiting.map(said).join(), name).toContain('Henter');
      }
    },
  },
];

const alert = () => page.getByRole('alertdialog', { name: 'Slet 2 poster?' });
const form = () => page.getByRole('dialog', { name: 'Opret forfatter' });

export const dialog: Check[] = [
  {
    name: 'takes focus, closes on Escape and gives focus back',
    run: async ({ show, callsTo }) => {
      await show('Kræver svar');
      await expect.element(alert()).toBeVisible();
      await expect.poll(() => alert().element().contains(document.activeElement)).toBe(true);
      await userEvent.keyboard('{Escape}');
      expect(callsTo('onClose')).toHaveLength(1);
      await expect.element(alert()).not.toBeInTheDocument();

      await click(button('Åbn dialogen'));
      await expect.element(alert()).toBeVisible();
      await userEvent.keyboard('{Escape}');
      await expect.element(alert()).not.toBeInTheDocument();
      await expect.poll(() => document.activeElement).toBe(button('Åbn dialogen').element());
    },
  },
  {
    name: 'keeps focus inside',
    run: async ({ show }) => {
      await show('Kræver svar');
      await expect.element(alert()).toBeVisible();
      const reached = new Set<Element | null>();
      for (let step = 0; step < 8; step += 1) {
        await userEvent.keyboard('{Tab}');
        reached.add(document.activeElement);
      }
      const behind = [...document.querySelectorAll('button')].filter(
        (element) => element.textContent === 'Åbn dialogen',
      );
      expect(behind.some((element) => reached.has(element))).toBe(false);
    },
  },
  {
    name: 'has a close button, and its own buttons work',
    run: async ({ show, callsTo }) => {
      await show('Kræver svar');
      await click(button('Slet'));
      expect(callsTo('onClick')).toEqual([['Slet']]);
      await click(button('Luk'));
      expect(callsTo('onClose')).toHaveLength(1);
    },
  },
  {
    name: 'does not close an alert on a click outside',
    run: async ({ show, callsTo }) => {
      await show('Kræver svar');
      await expect.element(alert()).toBeVisible();
      await clickCorner();
      expect(callsTo('onClose')).toEqual([]);
      await expect.element(alert()).toBeVisible();
    },
  },
  {
    name: 'lets a field inside open its list',
    run: async ({ show, callsTo }) => {
      await show('Stor med felter');
      await expect.element(form()).toBeVisible();
      await click(page.getByRole('combobox', { name: 'Vejleder' }));
      await click(page.getByRole('option', { name: 'Bent Krogh' }));
      expect(callsTo('onSelect')).toEqual([[{ id: '2', label: 'Bent Krogh' }]]);
      await expect.element(form()).toBeVisible();
      expect(callsTo('onClose')).toEqual([]);
    },
  },
  {
    name: 'stays inside the window when the content is long',
    run: async ({ show, callsTo }) => {
      await show('Langt indhold');
      const { top, bottom } = page.getByRole('dialog').element().getBoundingClientRect();
      expect(top).toBeGreaterThanOrEqual(0);
      expect(bottom).toBeLessThanOrEqual(window.innerHeight);
      await click(button('Gem'));
      expect(callsTo('onClick')).toEqual([['Gem']]);
    },
  },
];

/** The corner of the window, well outside a small dialog. */
async function clickCorner(): Promise<void> {
  await userEvent.click(document.documentElement, { position: { x: 5, y: 5 }, force: true });
}

export const buttonChecks: Check[] = [
  {
    name: 'runs by mouse and keyboard',
    run: async ({ show, callsTo }) => {
      for (const [name, label] of [
        ['Primær', 'Gem'],
        ['Sekundær', 'Annuller'],
        ['Farlig', 'Slet'],
      ]) {
        const before = callsTo('onClick').length;
        await show(name);
        await click(button(label));
        (button(label).element() as HTMLElement).focus();
        await userEvent.keyboard('{Enter}');
        expect(callsTo('onClick').length - before, name).toBe(2);
      }
    },
  },
  {
    name: 'does nothing while disabled or busy, and says so',
    run: async ({ show, callsTo }) => {
      await show('Slået fra');
      expect(isDisabled(button('Gem').element())).toBe(true);
      press(button('Gem'));
      await show('I gang');
      await expect.element(button('Gem')).toHaveAttribute('aria-busy', 'true');
      press(button('Gem'));
      expect(callsTo('onClick')).toEqual([]);
    },
  },
];
