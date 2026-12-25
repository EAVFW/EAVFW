import { expect } from 'vitest';
import { page } from 'vitest/browser';

import { control, placeholder, sharedChecks } from './fields';
import { button, click, expectElement, expectVisible } from './queries';
import type { Check } from './stage';

export const fieldFrame: Check[] = sharedChecks('FieldFrame');

export const choicesField: Check[] = [
  ...sharedChecks('ChoicesField'),
  {
    name: 'takes one away and reports what is left',
    run: async ({ show, callsTo }) => {
      await show('Udfyldt');
      const element = control();
      if (element instanceof HTMLSelectElement) {
        await page.elementLocator(element).selectOptions(['Roman']);
      } else {
        await click(page.elementLocator(element));
        const name = { name: 'Fagbog' };
        await click(page.getByRole('option', name).or(page.getByRole('menuitemcheckbox', name)));
      }
      await expect
        .poll(() => callsTo('onChange').at(-1), { message: 'the choices left are not reported' })
        .toEqual([[0]]);
    },
  },
];

export const timeField: Check[] = [
  ...sharedChecks('TimeField'),
  placeholder,
  {
    name: 'shows the time and reports another',
    run: async ({ show, callsTo }) => {
      await show('Med sekunder');
      await expectElement(control(), 'the seconds are not shown').toHaveValue('10:30:15');
      await show('Udfyldt');
      await expectElement(control(), 'the time is not shown').toHaveValue('10:30');
      await page.elementLocator(control()).fill('08:15');
      expect(callsTo('onChange').at(-1), 'another time is not reported').toEqual(['08:15']);
    },
  },
];

export const fileField: Check[] = [
  ...sharedChecks('FileField'),
  {
    name: 'reports a picked file and can take it away',
    run: async ({ show, callsTo }) => {
      await show('Udfyldt');
      await expectElement(
        page.getByRole('link', { name: 'forside.png' }),
        'the stored file has no link',
      ).toHaveAttribute('href', '/filer/1');
      await page.elementLocator(control()).upload(new File(['x'], 'ny.png'));
      expect(callsTo('onPick'), 'the picked file is not reported').toEqual([[expect.any(File)]]);
      await click(button('Fjern filen'));
      expect(callsTo('onChange'), 'taking the file away is not reported').toEqual([[null]]);
    },
  },
  {
    name: 'names a file that is not stored yet',
    run: async ({ show }) => {
      await show('Ikke gemt endnu');
      await expectVisible(page.getByText('ny.png'), 'the name of the file is not shown');
      expect(page.getByRole('link').elements(), 'a file with no address has a link').toEqual([]);
    },
  },
];
