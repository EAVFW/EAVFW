import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { TWELVE } from '../fixtures/commands';
import {
  button,
  click,
  expectElement,
  expectVisible,
  isDisabled,
  isDrawn,
  press,
  region,
} from './queries';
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
      expect(
        region('commands').contains(toolbar().element()),
        'the toolbar is outside its region',
      ).toBe(true);
      const names = ['Tilbage', 'Opret', 'Gem', 'Slet'];
      for (const name of names) await click(button(name));
      expect(callsTo('onRun'), 'a click does not run the command').toEqual(
        names.map((name) => [name]),
      );
    },
  },
  {
    name: 'is one tab stop with arrow keys',
    run: async ({ show, callsTo }) => {
      await show('Tilbage, opret, gem og slet');
      const isInside = () => toolbar().element().contains(document.activeElement);
      await userEvent.keyboard('{Tab}');
      expect(document.activeElement, 'Tab does not reach the first command').toBe(
        button('Tilbage').element(),
      );
      await userEvent.keyboard('{ArrowRight}');
      expect(document.activeElement, 'the arrow key does not move to the next command').toBe(
        button('Opret').element(),
      );
      await userEvent.keyboard('{Enter}');
      expect(callsTo('onRun'), 'Enter does not run the command').toEqual([['Opret']]);
      await userEvent.keyboard('{Tab}');
      expect(isInside(), 'the toolbar has more than one tab stop').toBe(false);
    },
  },
  {
    name: 'opens the extra choices of a command by keyboard',
    run: async ({ show, callsTo }) => {
      await show('Tilbage, opret, gem og slet');
      const opener = button(MORE);
      (opener.element() as HTMLElement).focus();
      await userEvent.keyboard('{Enter}');
      await expectVisible(menuItem('Gem og luk'), 'the menu does not open from the keyboard');
      await expect
        .poll(() => document.activeElement?.closest('[role=menu]'), {
          message: 'focus does not move into the menu',
        })
        .not.toBeNull();
      await userEvent.keyboard('{Escape}');
      await expectElement(
        menuItem('Gem og luk'),
        'Escape does not close the menu',
      ).not.toBeInTheDocument();
      await expect
        .poll(() => document.activeElement, { message: 'the menu does not give focus back' })
        .toBe(opener.element());
      await userEvent.keyboard('{Enter}');
      await click(menuItem('Gem og luk'));
      expect(callsTo('onRun'), 'the choice in the menu does not run').toEqual([['Gem og luk']]);
    },
  },
  {
    name: 'runs nothing that is disabled or busy, and says so',
    run: async ({ show, callsTo }) => {
      await show('Slået fra og i gang');
      expect(isDisabled(button('Opret').element()), 'a disabled command does not say so').toBe(
        true,
      );
      await expectElement(button('Gem'), 'a busy command does not say so').toHaveAttribute(
        'aria-busy',
        'true',
      );
      press(button('Opret'));
      press(button('Gem'));
      expect(callsTo('onRun'), 'a command that is disabled or busy runs').toEqual([]);
    },
  },
  {
    name: 'loses no command when there is no room',
    run: async ({ show, callsTo }) => {
      await show('12 kommandoer på smal plads');
      await expectVisible(button(OVERFLOW), 'there is no menu for the commands without room');
      await click(button(OVERFLOW));
      await expectVisible(menuItem('Importér'), 'the menu does not show the last command');
      const bar = region('commands');
      const { right } = bar.getBoundingClientRect();
      const inBar = [...bar.querySelectorAll('button')].filter(
        (element) => isDrawn(element) && element.getBoundingClientRect().right <= right + 1,
      );
      const inMenu = page.getByRole('menuitem').elements();
      expect(
        labels([...inBar, ...inMenu]).filter((label) => TWELVE.includes(label)),
        'a command is lost or shown twice',
      ).toEqual(TWELVE);
      await click(menuItem('Importér'));
      expect(callsTo('onRun'), 'the command in the menu does not run').toEqual([['Importér']]);
    },
  },
  {
    name: 'keeps the extra choices of a command that has no room',
    run: async ({ show, callsTo }) => {
      await show('Valg i overløb');
      await click(button(OVERFLOW));
      await expectVisible(page.getByRole('menuitem').first(), 'the menu does not open');
      if (menuItem('Gem og luk').elements().length === 0) {
        await click(menuItem(MORE).or(button(MORE)));
      }
      await click(menuItem('Gem og luk'));
      expect(callsTo('onRun'), 'the extra choice does not run').toEqual([['Gem og luk']]);
    },
  },
  {
    name: 'draws an icon of the app, and shows the title of a command',
    run: async ({ show }) => {
      await show('Eget ikon og forklaring');
      await expectElement(button('Send'), 'the title is not shown').toHaveAttribute(
        'title',
        'Til alle, der har svaret',
      );
      const icon = button('Send').element().querySelector('[data-icon=plane]');
      expect(icon && isDrawn(icon), 'the icon is not drawn').toBe(true);
    },
  },
  {
    name: 'has no overflow menu without need',
    run: async ({ show }) => {
      for (const name of ['Ingen kommandoer', 'Tilbage, opret, gem og slet']) {
        await show(name);
        expect(button(OVERFLOW).elements(), `${name}: there is a menu without need`).toEqual([]);
      }
    },
  },
];
