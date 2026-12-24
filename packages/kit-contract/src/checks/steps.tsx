import { expect } from 'vitest';
import { page } from 'vitest/browser';

import {
  button,
  click,
  expectElement,
  expectVisible,
  isDisabled,
  isLeftToBrowser,
} from './queries';
import type { Check } from './stage';

const step = (name: string) => page.getByRole('button', { name });

export const steps: Check[] = [
  {
    name: 'marks the current step, and says which are done and closed',
    run: async ({ show, callsTo }) => {
      await show('Midtvejs');
      await expectVisible(page.getByRole('list', { name: 'Nyt udlån' }), 'the steps have no name');
      await expectElement(step('Bog'), 'the current step is not marked').toHaveAttribute(
        'aria-current',
        'step',
      );
      await expectElement(
        step('Låner'),
        'a step does not say that it is done',
      ).toHaveAccessibleName(expect.stringContaining('Udført'));
      await expectVisible(page.getByText('Her er Bog'), 'the step itself is not shown');
      expect(isDisabled(step('Kvittering').element()), 'a closed step does not say so').toBe(true);
      await click(step('Låner'));
      expect(callsTo('onSelect'), 'choosing a step is not reported').toEqual([['Låner']]);
      await expectElement(step('Låner'), 'the new step is not marked').toHaveAttribute(
        'aria-current',
        'step',
      );
    },
  },
];

export const tiles: Check[] = [
  {
    name: 'are links that stay in the app on a plain click',
    run: async ({ show, callsTo }) => {
      await show('Tre fliser');
      const loans = page.getByRole('link', { name: 'Udlån', exact: true });
      await click(loans);
      expect(callsTo('onNavigate'), 'a click is not reported').toEqual([['/Udlån']]);
      expect(isLeftToBrowser(loans.element()), 'a click with Ctrl opens no new tab').toBe(true);
    },
  },
];

export const htmlContent: Check[] = [
  {
    name: 'draws the html it is given',
    run: async ({ show }) => {
      await show('Afsnit, liste og link');
      await expectVisible(page.getByRole('listitem'), 'the list is not drawn');
      await expectElement(
        page.getByRole('link', { name: 'Læs reglerne' }),
        'the link is not drawn',
      ).toHaveAttribute('href', '/regler');
    },
  },
];

export const cards: Check[] = [
  {
    name: 'have a link to the record and run their commands',
    run: async ({ show, callsTo }) => {
      await show('To bøger');
      await expectVisible(page.getByText('Roman fra 2019'), 'the subtitle is not shown');
      await click(page.getByRole('link', { name: 'Det stille fyr' }));
      expect(callsTo('onNavigate'), 'opening a card is not reported').toEqual([['/boeger/2']]);
      await expectVisible(
        page.getByRole('toolbar', { name: 'Kommandoer til Havets stemmer' }),
        'the commands of a card have no name',
      );
      await click(button('Udlån'));
      expect(callsTo('onRun'), 'a command of a card does not run').toEqual([['Udlån']]);
    },
  },
  {
    name: 'say when there are none, and when they are on their way',
    run: async ({ show }) => {
      await show('Ingen');
      await expectVisible(page.getByText('Ingen bøger'), 'nothing says that there are none');
      await show('Henter');
      await expectVisible(page.getByText('Henter'), 'nothing says that they are on their way');
      expect(page.getByText('Ingen bøger').elements(), 'it says none before it knows').toEqual([]);
    },
  },
];

export const toasts: Check[] = [
  {
    name: 'announce themselves and can be closed',
    run: async ({ show, callsTo }) => {
      await show('Ingen');
      expect(
        document.querySelectorAll('[data-region="toasts"][aria-live="polite"]'),
        'the place of the notices is not there before them',
      ).toHaveLength(1);
      await show('To beskeder');
      await expectVisible(page.getByText('Afleveres om en måned.'), 'the text is not shown');
      await click(button('Luk').first());
      expect(callsTo('onClose'), 'closing one does not say which').toEqual([['a']]);
    },
  },
];
