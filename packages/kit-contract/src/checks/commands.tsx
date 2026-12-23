import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { TWELVE } from '../fixtures/commands';
import { button, click, isDisabled, isDrawn, press, region } from './queries';
import type { Check } from './stage';

const OVERFLOW = 'Flere kommandoer';
const MORE = 'Flere måder at gemme på';
const toolbar = () => page.getByRole('toolbar', { name: 'Kommandoer' });
const menuItem = (name: string) => page.getByRole('menuitem', { name, exact: true });
const labels = (elements: Element[]) =>
  elements.map((element) => element.textContent?.trim() ?? '');

export const commandBar: Check[] = [
  {
    name: 'is a named toolbar that runs its commands',
    run: async ({ show, callsTo }) => {
      await show('Tilbage, opret, gem og slet');
      expect(region('commands').contains(toolbar().element())).toBe(true);
      const names = ['Tilbage', 'Opret', 'Gem', 'Slet'];
      for (const name of names) await click(button(name));
      expect(callsTo('onRun')).toEqual(names.map((name) => [name]));
    },
  },
  {
    name: 'is one tab stop with arrow keys',
    run: async ({ show, callsTo }) => {
      await show('Tilbage, opret, gem og slet');
      const isInside = () => toolbar().element().contains(document.activeElement);
      await userEvent.keyboard('{Tab}');
      expect(document.activeElement).toBe(button('Tilbage').element());
      await userEvent.keyboard('{ArrowRight}');
      expect(document.activeElement).toBe(button('Opret').element());
      await userEvent.keyboard('{Enter}');
      expect(callsTo('onRun')).toEqual([['Opret']]);
      await userEvent.keyboard('{Tab}');
      expect(isInside()).toBe(false);
    },
  },
  {
    name: 'opens the extra choices of a command by keyboard',
    run: async ({ show, callsTo }) => {
      await show('Tilbage, opret, gem og slet');
      const opener = button(MORE);
      (opener.element() as HTMLElement).focus();
      await userEvent.keyboard('{Enter}');
      await expect.element(menuItem('Gem og luk')).toBeVisible();
      await expect.poll(() => document.activeElement?.closest('[role=menu]')).not.toBeNull();
      await userEvent.keyboard('{Escape}');
      await expect.element(menuItem('Gem og luk')).not.toBeInTheDocument();
      await expect.poll(() => document.activeElement).toBe(opener.element());
      await userEvent.keyboard('{Enter}');
      await click(menuItem('Gem og luk'));
      expect(callsTo('onRun')).toEqual([['Gem og luk']]);
    },
  },
  {
    name: 'runs nothing that is disabled or busy, and says so',
    run: async ({ show, callsTo }) => {
      await show('Slået fra og i gang');
      expect(isDisabled(button('Opret').element())).toBe(true);
      await expect.element(button('Gem')).toHaveAttribute('aria-busy', 'true');
      press(button('Opret'));
      press(button('Gem'));
      expect(callsTo('onRun')).toEqual([]);
    },
  },
  {
    name: 'loses no command when there is no room',
    run: async ({ show, callsTo }) => {
      await show('12 kommandoer på smal plads');
      await expect.element(button(OVERFLOW)).toBeVisible();
      await click(button(OVERFLOW));
      await expect.element(menuItem('Importér')).toBeVisible();
      const bar = region('commands');
      const { right } = bar.getBoundingClientRect();
      const inBar = [...bar.querySelectorAll('button')].filter(
        (element) => isDrawn(element) && element.getBoundingClientRect().right <= right + 1,
      );
      const inMenu = page.getByRole('menuitem').elements();
      expect(labels([...inBar, ...inMenu]).filter((label) => TWELVE.includes(label))).toEqual(
        TWELVE,
      );
      await click(menuItem('Importér'));
      expect(callsTo('onRun')).toEqual([['Importér']]);
    },
  },
  {
    name: 'keeps the extra choices of a command that has no room',
    run: async ({ show, callsTo }) => {
      await show('Valg i overløb');
      await click(button(OVERFLOW));
      await expect.element(page.getByRole('menuitem').first()).toBeVisible();
      if (menuItem('Gem og luk').elements().length === 0) {
        await click(menuItem(MORE).or(button(MORE)));
      }
      await click(menuItem('Gem og luk'));
      expect(callsTo('onRun')).toEqual([['Gem og luk']]);
    },
  },
  {
    name: 'has no overflow menu without need',
    run: async ({ show }) => {
      for (const name of ['Ingen kommandoer', 'Tilbage, opret, gem og slet']) {
        await show(name);
        expect(button(OVERFLOW).elements(), name).toEqual([]);
      }
    },
  },
];
