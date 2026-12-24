import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { Locator } from 'vitest/browser';

import {
  button,
  click,
  expectElement,
  expectVisible,
  isDisabled,
  isDrawn,
  press,
  said,
} from './queries';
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
        await expectVisible(text, 'the message is not shown');
        expect(
          text.element().closest(LIVE),
          `${name}: the message is not announced`,
        ).not.toBeNull();
        expect(
          page.getByRole('button').elements(),
          'a message that cannot be closed has a button',
        ).toEqual([]);
      }
    },
  },
  {
    name: 'can be closed',
    run: async ({ show, callsTo }) => {
      await show('Kan lukkes og har indhold');
      await expectVisible(
        page.getByText('Det stille fyr er reserveret.'),
        'the content of the message is not shown',
      );
      await click(button('Luk'));
      expect(callsTo('onClose'), 'closing the message is not reported').toHaveLength(1);
    },
  },
];

export const progress: Check[] = [
  {
    name: 'is a named progress bar only while active',
    run: async ({ show }) => {
      await show('I gang');
      await expectElement(
        page.getByRole('progressbar', { name: 'Henter' }),
        'the progress bar has no name or region',
      ).toHaveAttribute('data-region', 'progress');
      await show('Ikke i gang');
      expect(
        page.getByRole('progressbar').elements(),
        'progress is shown when nothing happens',
      ).toEqual([]);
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
        expect(waiting.map(said).join(), `${name}: the wait is not announced`).toContain('Henter');
      }
    },
  },
];

const alert = () => page.getByRole('alertdialog', { name: 'Slet 2 poster?' });
const form = () => page.getByRole('dialog', { name: 'Opret forfatter' });
const question = () => page.getByRole('alertdialog', { name: 'Data er ikke gemt' });

export const dialog: Check[] = [
  {
    name: 'takes focus, closes on Escape and gives focus back',
    run: async ({ show, callsTo }) => {
      await show('Kræver svar');
      await expectVisible(alert(), 'the dialog is not shown');
      await expect
        .poll(() => alert().element().contains(document.activeElement), {
          message: 'the dialog does not take focus',
        })
        .toBe(true);
      await userEvent.keyboard('{Escape}');
      expect(callsTo('onClose'), 'Escape does not close the dialog once').toHaveLength(1);
      await expectElement(alert(), 'the dialog stays after Escape').not.toBeInTheDocument();

      await click(button('Åbn dialogen'));
      await expectVisible(alert(), 'the dialog does not open');
      await userEvent.keyboard('{Escape}');
      await expectElement(
        alert(),
        'the dialog does not close the second time',
      ).not.toBeInTheDocument();
      await expect
        .poll(() => document.activeElement, { message: 'the dialog does not give focus back' })
        .toBe(button('Åbn dialogen').element());
    },
  },
  {
    name: 'keeps focus inside',
    run: async ({ show }) => {
      await show('Kræver svar');
      await expectVisible(alert(), 'the dialog is not shown');
      const reached = new Set<Element | null>();
      for (let step = 0; step < 8; step += 1) {
        await userEvent.keyboard('{Tab}');
        reached.add(document.activeElement);
      }
      const behind = [...document.querySelectorAll('button')].filter(
        (element) => element.textContent === 'Åbn dialogen',
      );
      expect(
        behind.some((element) => reached.has(element)),
        'focus leaves the dialog',
      ).toBe(false);
    },
  },
  {
    name: 'has a close button, and its own buttons work',
    run: async ({ show, callsTo }) => {
      await show('Kræver svar');
      await click(button('Slet'));
      expect(callsTo('onClick'), 'the button in the dialog does not work').toEqual([['Slet']]);
      await click(button('Luk'));
      expect(callsTo('onClose'), 'the close button does not work').toHaveLength(1);
    },
  },
  {
    name: 'stays on a click outside, and still closes on Escape',
    run: async ({ show, callsTo }) => {
      for (const [name, dialogOf] of [
        ['Kræver svar', alert],
        ['Stor med felter', form],
      ] as const) {
        await show(name);
        await expectVisible(dialogOf(), 'the dialog is not shown');
        const before = callsTo('onClose').length;
        await clickCorner();
        expect(callsTo('onClose'), `${name}: a click outside closes it`).toHaveLength(before);
        await expectVisible(dialogOf(), `${name}: gone after a click outside`);
        await userEvent.keyboard('{Escape}');
        expect(callsTo('onClose'), `${name}: Escape is dead after a click outside`).toHaveLength(
          before + 1,
        );
      }
    },
  },
  {
    name: 'closes on a click outside when it is asked to',
    run: async ({ show, callsTo }) => {
      await show('Uden kryds, kan lukkes udenfor');
      await expectVisible(question(), 'the dialog is not shown');
      await clickCorner();
      expect(callsTo('onClose'), 'a click outside does not close it once').toHaveLength(1);
    },
  },
  {
    name: 'starts in its first field',
    run: async ({ show }) => {
      await show('Stor med felter');
      await expectVisible(form(), 'the dialog is not shown');
      await expect
        .poll(() => document.activeElement, { message: 'the first field does not have focus' })
        .toBe(form().getByRole('textbox', { name: 'Navn' }).element());
    },
  },
  {
    name: 'starts on the main button when it has no X',
    run: async ({ show }) => {
      await show('Uden kryds, kan lukkes udenfor');
      await expectVisible(question(), 'the dialog is not shown');
      await expect
        .poll(() => document.activeElement, { message: 'the main button does not have focus' })
        .toBe(button('Gem').element());
      expect(question().getByRole('button').elements(), 'there is a button too many').toHaveLength(
        2,
      );
    },
  },
  {
    name: 'lets a field inside open its list',
    run: async ({ show, callsTo }) => {
      await show('Stor med felter');
      await expectVisible(form(), 'the dialog is not shown');
      await click(page.getByRole('combobox', { name: 'Vejleder' }));
      await click(page.getByRole('option', { name: 'Bent Krogh' }));
      expect(callsTo('onSelect'), 'the field in the dialog does not choose').toEqual([
        [{ id: '2', label: 'Bent Krogh' }],
      ]);
      await expectVisible(form(), 'choosing in the field takes the dialog away');
      expect(callsTo('onClose'), 'choosing in the field closes the dialog').toEqual([]);
    },
  },
  {
    name: 'closes only the pop-up inside on Escape',
    run: async ({ show, callsTo }) => {
      await show('Stor med felter');
      await expectVisible(form(), 'the dialog is not shown');
      const genre = page.getByRole('combobox', { name: 'Genre' });
      const openers: Array<[Locator, Locator]> = [
        [page.getByRole('combobox', { name: 'Vejleder' }), page.getByRole('option')],
        [button('Om navnet'), page.getByText('Som på titelbladet.')],
        [button('Flere måder at hente på'), page.getByRole('menuitem', { name: 'Hent alt' })],
      ];
      const born = document.getElementById('dialog-dato');
      // What the browser draws itself, it also closes itself.
      const calendar = button('Åbn kalender');
      if (!born?.matches('[type="date"]') || calendar.elements().length > 0) {
        openers.push([calendar, page.getByRole('grid')]);
      }
      if (!(genre.element() instanceof HTMLSelectElement)) {
        openers.push([genre, page.getByRole('option', { name: 'Digte' })]);
      }
      for (const [opener, popUp] of openers) {
        await click(opener);
        await expectVisible(popUp, 'the pop-up does not open');
        await userEvent.keyboard('{Escape}');
        await expect
          .poll(() => popUp.elements().filter(isDrawn), { message: 'the pop-up stays open' })
          .toEqual([]);
        expect(callsTo('onClose'), 'Escape in a pop-up closes the dialog too').toEqual([]);
      }
      born?.focus();
      await userEvent.keyboard('{Escape}');
      expect(callsTo('onClose'), 'Escape no longer closes the dialog').toHaveLength(1);
    },
  },
  {
    name: 'stands along the side when it is asked to',
    run: async ({ show }) => {
      await show('Langs siden');
      const drawer = page.getByRole('dialog', { name: 'Nyt udlån' });
      await expect
        .poll(() => Math.round(drawer.element().getBoundingClientRect().right), {
          message: 'the drawer is not at the edge of the window',
        })
        .toBe(window.innerWidth);
      await expect
        .poll(() => Math.round(drawer.element().getBoundingClientRect().height), {
          message: 'the drawer is not as high as the window',
        })
        .toBe(window.innerHeight);
    },
  },
  {
    name: 'stays inside the window when the content is long',
    run: async ({ show, callsTo }) => {
      await show('Langt indhold');
      const { top, bottom } = page.getByRole('dialog').element().getBoundingClientRect();
      expect(top, 'the dialog starts above the window').toBeGreaterThanOrEqual(0);
      expect(bottom, 'the dialog ends below the window').toBeLessThanOrEqual(window.innerHeight);
      await click(button('Gem'));
      expect(callsTo('onClick'), 'the button of a long dialog cannot be reached').toEqual([
        ['Gem'],
      ]);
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
        expect(
          callsTo('onClick').length - before,
          `${name}: a click and Enter do not each run it once`,
        ).toBe(2);
      }
    },
  },
  {
    name: 'does nothing while disabled or busy, and says so',
    run: async ({ show, callsTo }) => {
      await show('Slået fra');
      expect(isDisabled(button('Gem').element()), 'a disabled button does not say so').toBe(true);
      press(button('Gem'));
      await show('I gang');
      await expectElement(button('Gem'), 'a busy button does not say so').toHaveAttribute(
        'aria-busy',
        'true',
      );
      press(button('Gem'));
      expect(callsTo('onClick'), 'a button that is disabled or busy runs').toEqual([]);
    },
  },
];
