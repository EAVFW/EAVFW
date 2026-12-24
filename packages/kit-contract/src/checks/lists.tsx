import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import {
  button,
  choose,
  click,
  expectVisible,
  isDisabled,
  isDrawn,
  press,
  picker as findPicker,
} from './queries';
import type { Check } from './stage';

export const pager: Check[] = [
  {
    name: 'reports each step',
    run: async ({ show, callsTo }) => {
      await show('Midt i listen');
      await expectVisible(page.getByText('101 - 200 af 240 (0 valgt)'), 'the summary is not shown');
      await expectVisible(page.getByText('Side 2'), 'the current page is not shown');
      await click(button('Første side'));
      await click(button('Forrige side'));
      await click(button('Næste side'));
      for (const name of ['onFirst', 'onPrevious', 'onNext']) {
        expect(callsTo(name), `${name} is not reported once`).toHaveLength(1);
      }
    },
  },
  {
    name: 'offers no step that is not possible',
    run: async ({ show }) => {
      await show('Første side');
      expect(isOffered('Første side'), 'the first page offers a step to the first').toBe(false);
      expect(isOffered('Forrige side'), 'the first page offers a step back').toBe(false);
      expect(isOffered('Næste side'), 'the first page offers no step forward').toBe(true);
      await show('Sidste side');
      expect(isOffered('Næste side'), 'the last page offers a step forward').toBe(false);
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
        await expectVisible(control, 'the picker is not shown');
        expect(shownIn(control.element()), `${name}: the choice is not shown`).toContain(
          'Alle bøger',
        );
        await choose(control, 'Udlånte bøger');
        await expect
          .poll(() => shownIn(control.element()), {
            message: 'the picker does not show the new choice',
          })
          .toContain('Udlånte bøger');
      }
      expect(callsTo('onSelect'), 'the picker does not report the choice').toEqual([
        ['Udlånte bøger'],
        ['Udlånte bøger'],
      ]);
    },
  },
  {
    name: 'draws its label unless it is hidden',
    run: async ({ show }) => {
      const isLabelDrawn = () =>
        page.getByText('Visning', { exact: true }).elements().some(isDrawn);
      await show('Med etiket');
      expect(isLabelDrawn(), 'the label of the picker is not drawn').toBe(true);
      await show('Skjult etiket');
      expect(isLabelDrawn(), 'the hidden label of the picker is drawn').toBe(false);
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
      await expect
        .element(box, { message: 'the search field does not show its text' })
        .toHaveValue('havet');
      await click(box);
      await userEvent.keyboard('{End}s');
      expect(callsTo('onChange'), 'the search field does not report what is typed').toEqual([
        ['havets'],
      ]);
    },
  },
];
