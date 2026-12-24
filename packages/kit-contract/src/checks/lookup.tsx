import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { control, placeholder, sharedChecks, shown } from './fields';
import { click, expectElement, expectVisible, said } from './queries';
import type { Check } from './stage';

const combobox = () => page.getByRole('combobox', { name: 'Forfatter' });
const option = (name: string) => page.getByRole('option', { name });

export const lookupField: Check[] = [
  ...sharedChecks('LookupField'),
  placeholder,
  {
    name: 'opens, searches and chooses with the mouse',
    run: async ({ show, callsTo }) => {
      await show('Tom');
      await expectElement(combobox(), 'a closed list says that it is open').toHaveAttribute(
        'aria-expanded',
        'false',
      );
      await click(combobox());
      expect(callsTo('onOpenChange'), 'a click does not open the list').toEqual([[true]]);
      await expectVisible(option('Dorte Friis'), 'the options are not shown');
      await userEvent.keyboard('cla');
      expect(callsTo('onSearch').at(-1), 'what is typed is not searched for').toEqual(['cla']);
      await expectElement(
        option('Dorte Friis'),
        'an option that does not match is still shown',
      ).not.toBeInTheDocument();
      await click(option('Clara Winther'));
      expect(callsTo('onSelect'), 'a click on an option does not choose it').toEqual([
        [{ id: '3', label: 'Clara Winther' }],
      ]);
      await expect
        .poll(shown, { message: 'the chosen record is not shown' })
        .toContain('Clara Winther');
    },
  },
  {
    name: 'opens and chooses with the keyboard',
    run: async ({ show, callsTo }) => {
      await show('Tom');
      control().focus();
      await userEvent.keyboard('{ArrowDown}');
      await expectVisible(option('Anna Holm'), 'the arrow key does not open the list');
      await userEvent.keyboard('dorte');
      await expectElement(
        option('Anna Holm'),
        'typing does not narrow the options',
      ).not.toBeInTheDocument();
      await userEvent.keyboard('{Enter}');
      expect(callsTo('onSelect'), 'Enter does not choose the option').toEqual([
        [{ id: '4', label: 'Dorte Friis' }],
      ]);
    },
  },
  {
    name: 'chooses nothing until something is typed or an arrow is pressed',
    run: async ({ show, callsTo }) => {
      await show('Udfyldt');
      await click(combobox());
      await expectVisible(option('Anna Holm'), 'the options are not shown');
      expect(control().getAttribute('aria-activedescendant'), 'an option is marked').toBeNull();
      await userEvent.keyboard('{Enter}');
      expect(callsTo('onSelect'), 'Enter chooses what nobody asked for').toEqual([]);
      expect(callsTo('onOpenChange').at(-1), 'Enter does not close the list').toEqual([false]);

      await click(combobox());
      await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
      expect(callsTo('onSelect'), 'the arrows do not start with the first').toEqual([
        [{ id: '2', label: 'Bent Krogh' }],
      ]);
    },
  },
  {
    name: 'leaves the field empty when Enter follows the erasing',
    run: async ({ show, callsTo }) => {
      await show('Udfyldt');
      await click(combobox());
      await combobox().fill('');
      await expectVisible(option('Anna Holm'), 'the options are not shown');
      await userEvent.keyboard('{Enter}');
      expect(callsTo('onSelect'), 'Enter chooses instead of erasing').toEqual([]);
      expect(callsTo('onLeave'), 'an erased name is not reported on Enter').toEqual([[]]);
    },
  },
  {
    name: 'can be read and reached when it is locked',
    run: async ({ show, callsTo }) => {
      await show('Skrivebeskyttet');
      const field = control() as HTMLInputElement;
      expect(field.disabled, 'it cannot be reached').toBe(false);
      await click(combobox());
      await userEvent.keyboard('{ArrowDown}');
      expect(callsTo('onOpenChange'), 'a locked field opens its list').toEqual([]);
    },
  },
  {
    name: 'closes on Escape without choosing',
    run: async ({ show, callsTo }) => {
      await show('Tom');
      await click(combobox());
      await expectVisible(option('Anna Holm'), 'the options are not shown');
      await userEvent.keyboard('{Escape}');
      expect(callsTo('onOpenChange').at(-1), 'Escape does not close the list').toEqual([false]);
      expect(callsTo('onSelect'), 'Escape chooses something').toEqual([]);
    },
  },
  {
    name: 'says when it is left, and keeps the name until something is typed',
    run: async ({ show, callsTo }) => {
      await show('Udfyldt');
      const name = shown();
      await click(combobox());
      await expectVisible(option('Anna Holm'), 'the options are not shown');
      expect(shown(), 'opening the list hides the chosen name').toBe(name);
      await combobox().fill('');
      expect(callsTo('onSearch').at(-1), 'an erased name is not reported').toEqual(['']);
      expect(shown(), 'the name comes back while it is being erased').not.toBe(name);
      await userEvent.keyboard('{Escape}');
      expect(callsTo('onLeave'), 'Escape is taken for leaving').toEqual([]);
      await click(combobox());
      const { clientWidth, clientHeight } = document.documentElement;
      await userEvent.click(document.documentElement, {
        position: { x: clientWidth - 5, y: clientHeight - 5 },
      });
      await expect
        .poll(() => callsTo('onLeave'), { message: 'leaving the field is not reported' })
        .toEqual([[]]);
    },
  },
  {
    name: 'is left before the click outside does anything',
    run: async ({ show, callsTo }) => {
      const outside = document.createElement('button');
      const callsAtClick: number[] = [];
      outside.textContent = 'Udenfor';
      outside.onclick = () => callsAtClick.push(callsTo('onLeave').length);
      document.body.append(outside);
      try {
        await show('Udfyldt');
        await click(combobox());
        await expectVisible(option('Anna Holm'), 'the options are not shown');
        outside.style.cssText = 'position: fixed; right: 0; bottom: 0; z-index: 9999';
        await userEvent.click(outside);
        expect(callsAtClick, 'the click acts before the field is left').toEqual([1]);
      } finally {
        outside.remove();
      }
    },
  },
  {
    name: 'can be left with Tab',
    run: async ({ show, callsTo }) => {
      await show('Udfyldt');
      await click(combobox());
      await expectVisible(option('Anna Holm'), 'the options are not shown');
      for (let step = 0; step < 4 && callsTo('onLeave').length === 0; step++) {
        await userEvent.keyboard('{Tab}');
      }
      expect(callsTo('onLeave'), 'Tab never gets out of the list').toEqual([[]]);
    },
  },
  {
    name: 'clears a choice, also of a record that is not saved',
    run: async ({ show, callsTo }) => {
      await show('Ny post, der ikke er gemt');
      expect(shown(), 'the record that is not saved is not shown').toContain('Erik Juhl');
      await click(clearButton());
      expect(callsTo('onSelect'), 'clearing is not reported').toEqual([[null]]);
      expect(document.activeElement, 'focus is lost with the button').toBe(control());
      await expectElement(
        clearButton(),
        'an empty field can still be cleared',
      ).not.toBeInTheDocument();
    },
  },
  {
    name: 'offers a new record only when that is possible',
    run: async ({ show, callsTo }) => {
      const create = page
        .getByRole('button', { name: 'Opret' })
        .or(page.getByRole('option', { name: 'Opret' }));
      await show('Uden opret');
      await expectVisible(option('Anna Holm'), 'the options are not shown');
      expect(create.elements(), 'a new record is offered when it is not possible').toEqual([]);
      await show('Åben');
      await click(create);
      expect(callsTo('onCreate'), 'creating a new record is not reported').toHaveLength(1);
      expect(document.activeElement, 'focus is lost with the list').toBe(control());
    },
  },
  {
    name: 'tells empty from loading',
    run: async ({ show }) => {
      await show('Åben og henter');
      await expect
        .poll(() => said(document.body), { message: 'the wait for options is not announced' })
        .toContain('Henter');
      expect(
        page.getByText('Ingen fundet').elements(),
        'a list that is loading says that nothing was found',
      ).toEqual([]);
      await show('Åben, ingen fundet');
      await expectVisible(page.getByText('Ingen fundet'), 'a list without options does not say so');
    },
  },
];

const clearButton = () => page.getByRole('button', { name: 'Ryd' });
