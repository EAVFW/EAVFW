import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { KitPart } from '@eavfw/core/kit';

import { button, choose, click, expectVisible, isDisabled, isDrawn, said } from './queries';
import type { Check } from './stage';

type FieldPart = Extract<KitPart, `${string}Field`>;

const LABELS: Record<FieldPart, string> = {
  TextField: 'Titel',
  MultilineField: 'Beskrivelse',
  NumberField: 'Vægt',
  BooleanField: 'Udlånt',
  ChoiceField: 'Genre',
  DateField: 'Udgivet',
  LookupField: 'Forfatter',
};

/** The element with the field's id, which is the one that takes focus. */
function control(): HTMLElement {
  const found = document.getElementById('felt');
  if (!found) throw new Error('Nothing has the id of the field');
  return found;
}

const locate = () => page.elementLocator(control());

/** What every field does, whatever it holds. */
const sharedChecks = (part: FieldPart): Check[] => [
  {
    name: 'puts its id and label on what takes focus',
    run: async ({ show }) => {
      await show('Udfyldt');
      control().focus();
      expect(
        document.activeElement,
        'the element with the id of the field does not take focus',
      ).toBe(control());
      await expect
        .element(control(), { message: 'the control does not have the name of the field' })
        .toHaveAccessibleName(expect.stringContaining(LABELS[part]));
      expect(labelIsDrawn(part), 'the label is not drawn').toBe(true);
      await show('Skjult etiket');
      await expect
        .element(control(), { message: 'the control loses its name when the label is hidden' })
        .toHaveAccessibleName(expect.stringContaining(LABELS[part]));
      expect(labelIsDrawn(part), 'the hidden label is drawn').toBe(false);
    },
  },
  {
    name: 'shows every error and ties it to the control',
    run: async ({ show }) => {
      await show('Udfyldt');
      expect(
        control().getAttribute('aria-invalid') ?? 'false',
        'a field without errors says that it is invalid',
      ).toBe('false');
      await show('Udfyldt med to fejl');
      await expect
        .element(control(), { message: 'a field with errors does not say that it is invalid' })
        .toHaveAttribute('aria-invalid', 'true');
      const text = 'Kontakt biblioteket';
      await expectVisible(page.getByText(text), 'the second error is not shown');
      await expect
        .element(control(), { message: 'the error does not belong to the control' })
        .toHaveAccessibleDescription(expect.stringContaining(text));
    },
  },
  {
    name: 'says that it is required',
    run: async ({ show }) => {
      await show('Tom med fejl');
      expect(
        control().matches(':required, [aria-required="true"]'),
        'a required field does not say so',
      ).toBe(true);
    },
  },
  {
    name: 'cannot be changed when read only',
    run: async ({ show, callsTo }) => {
      await show('Skrivebeskyttet');
      const isLocked =
        isDisabled(control()) || control().matches(':read-only, [aria-readonly="true"]');
      expect(isLocked, 'a read only field does not say so').toBe(true);
      control().focus();
      control().click();
      await userEvent.keyboard('9 {Enter}');
      expect(
        [...callsTo('onChange'), ...callsTo('onSelect')],
        'a read only field can be changed',
      ).toEqual([]);
    },
  },
  {
    name: 'explains itself behind a button',
    run: async ({ show }) => {
      await show('Med hjælp');
      const isShown = () => page.getByText('Se bagsiden af bogen.').elements().some(isDrawn);
      expect(isShown(), 'the help is shown from the start').toBe(false);
      await click(button('Om feltet'));
      await expect.poll(isShown, { message: 'the help is not shown on a click' }).toBe(true);
    },
  },
];

const labelIsDrawn = (part: FieldPart): boolean =>
  page.getByText(LABELS[part], { exact: true }).elements().some(isDrawn);

const typing = (before: string, added: string): Check => ({
  name: 'reports the text as typed, and null when it is empty',
  run: async ({ show, callsTo }) => {
    await show('Udfyldt');
    await expect.element(control(), { message: 'the text is not shown' }).toHaveValue(before);
    control().focus();
    await userEvent.keyboard(`{Control>}{End}{/Control}${added}`);
    expect(callsTo('onChange').at(-1), 'the text is not reported as typed').toEqual([
      before + added,
    ]);
    await userEvent.clear(locate());
    expect(callsTo('onChange').at(-1), 'an empty field does not report null').toEqual([null]);
  },
});

const placeholder: Check = {
  name: 'shows its placeholder when empty',
  run: async ({ show }) => {
    await show('Skrivebeskyttet og tom');
    expect(shown(), 'the placeholder is not shown').toBe('Beregnes ved gem');
  },
};

export const textField: Check[] = [
  ...sharedChecks('TextField'),
  typing('Havets stemmer', ' 2'),
  placeholder,
];

export const multilineField: Check[] = [
  ...sharedChecks('MultilineField'),
  typing('Første linje.\nAnden linje.', ' Ny'),
  placeholder,
];

export const numberField: Check[] = [
  ...sharedChecks('NumberField'),
  typing('1,5', '5x'),
  placeholder,
  {
    name: 'asks a phone for the right keyboard',
    run: async ({ show }) => {
      await show('Udfyldt');
      expect(control().inputMode, 'a decimal number does not get the decimal keyboard').toBe(
        'decimal',
      );
      await show('Heltal');
      expect(control().inputMode, 'a whole number does not get the numeric keyboard').toBe(
        'numeric',
      );
    },
  },
];

export const booleanField: Check[] = [
  ...sharedChecks('BooleanField'),
  {
    name: 'turns off and on',
    run: async ({ show, callsTo }) => {
      await show('Udfyldt');
      await expect
        .element(control(), { message: 'the field is not on when its value is true' })
        .toBeChecked();
      await click(locate());
      await expect
        .element(control(), { message: 'a click does not turn it off' })
        .not.toBeChecked();
      control().focus();
      await userEvent.keyboard(' ');
      expect(callsTo('onChange'), 'turning it off and on is not reported').toEqual([
        [false],
        [true],
      ]);
    },
  },
];

export const choiceField: Check[] = [
  ...sharedChecks('ChoiceField'),
  placeholder,
  {
    name: 'shows the choice and reports another',
    run: async ({ show, callsTo }) => {
      await show('Tom');
      expect(shown(), 'an empty choice does not show its placeholder').toContain('Vælg');
      await show('Udfyldt');
      expect(shown(), 'the chosen option is not shown').toContain('Digte');
      await choose(locate(), 'Roman');
      expect(callsTo('onChange'), 'the choice is not reported').toEqual([[0]]);
      await expect.poll(shown, { message: 'the new choice is not shown' }).toContain('Roman');
    },
  },
  {
    name: 'has no empty option when it has no placeholder',
    run: async ({ show }) => {
      await show('Udfyldt uden pladsholder');
      if (!(control() instanceof HTMLSelectElement)) await click(locate());
      await expect
        .poll(
          () =>
            page
              .getByRole('option')
              .elements()
              .map((it) => it.textContent),
          {
            message: 'the options are not only those of the field',
          },
        )
        .toEqual(['Roman', 'Digte', 'Fagbog']);
    },
  },
];

/** What the control shows, whichever element it is. */
function shown(): string {
  const element = control();
  if (element instanceof HTMLSelectElement) return element.selectedOptions[0]?.text ?? '';
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
    // A date input accepts a placeholder and draws none.
    return element.value || (element.matches(':placeholder-shown') ? element.placeholder : '');
  }
  return element.textContent ?? '';
}

/** Types in the browser's own field, or picks the day in the calendar. */
async function changeDay(): Promise<void> {
  const element = control();
  const nativeValue = { date: '2024-03-20', 'datetime-local': '2024-03-20T08:15' };
  if (element instanceof HTMLInputElement && element.type in nativeValue) {
    await locate().fill(nativeValue[element.type as keyof typeof nativeValue]);
    return;
  }
  if (page.getByRole('grid').elements().length === 0) await click(calendarOpener());
  await click(page.getByRole('grid').getByLabelText(/\b20\b.*marts/));
}

const calendarOpener = () =>
  page.getByRole('button', { name: 'Åbn kalender' }).or(locate()).first();

export const dateField: Check[] = [
  ...sharedChecks('DateField'),
  placeholder,
  {
    name: 'shows its placeholder when it has a time as well',
    run: async ({ show }) => {
      await show('Dato og tid, skrivebeskyttet og tom');
      expect(shown(), 'the placeholder of a date with a time is not shown').toBe(
        'Beregnes ved gem',
      );
    },
  },
  {
    name: 'shows the date and reports another day',
    run: async ({ show, callsTo }) => {
      await show('Udfyldt');
      expect(shown(), 'the year is not shown').toContain('2024');
      expect(shown(), 'the day is not shown').toContain('15');
      await changeDay();
      await expect
        .poll(() => callsTo('onChange').at(-1), { message: 'another day is not reported' })
        .toEqual(['2024-03-20']);
    },
  },
  {
    name: 'reports a full time when it has one',
    run: async ({ show, callsTo }) => {
      await show('Dato og tid');
      await changeDay();
      await expect
        .poll(() => String(callsTo('onChange').at(-1)), {
          message: 'another time is not reported in full',
        })
        .toMatch(/^2024-03-(19|20)T\d\d:\d\d:\d\d(\.\d+)?Z$/);
    },
  },
  {
    name: 'lets a year be typed one digit at a time',
    run: async ({ show, callsTo }) => {
      await show('Dato og tid');
      const element = control();
      if (!(element instanceof HTMLInputElement) || element.type !== 'datetime-local') return;
      element.focus();
      // Month and day come first; the year follows after two steps.
      await userEvent.keyboard('{Tab}{Tab}1987');
      expect(String(callsTo('onChange').at(-1)), 'the first digits of a year are lost').toMatch(
        /^1987-/,
      );
    },
  },
];

const combobox = () => page.getByRole('combobox', { name: LABELS.LookupField });
const option = (name: string) => page.getByRole('option', { name });

export const lookupField: Check[] = [
  ...sharedChecks('LookupField'),
  placeholder,
  {
    name: 'opens, searches and chooses with the mouse',
    run: async ({ show, callsTo }) => {
      await show('Tom');
      await expect
        .element(combobox(), { message: 'a closed list says that it is open' })
        .toHaveAttribute('aria-expanded', 'false');
      await click(combobox());
      expect(callsTo('onOpenChange'), 'a click does not open the list').toEqual([[true]]);
      await expectVisible(option('Dorte Friis'), 'the options are not shown');
      await userEvent.keyboard('cla');
      expect(callsTo('onSearch').at(-1), 'what is typed is not searched for').toEqual(['cla']);
      await expect
        .element(option('Dorte Friis'), { message: 'an option that does not match is still shown' })
        .not.toBeInTheDocument();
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
      await expect
        .element(option('Anna Holm'), { message: 'typing does not narrow the options' })
        .not.toBeInTheDocument();
      await userEvent.keyboard('{Enter}');
      expect(callsTo('onSelect'), 'Enter does not choose the option').toEqual([
        [{ id: '4', label: 'Dorte Friis' }],
      ]);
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
    name: 'clears a choice, also of a record that is not saved',
    run: async ({ show, callsTo }) => {
      await show('Ny post, der ikke er gemt');
      expect(shown(), 'the record that is not saved is not shown').toContain('Erik Juhl');
      await click(clearButton());
      expect(callsTo('onSelect'), 'clearing is not reported').toEqual([[null]]);
      expect(document.activeElement, 'focus is lost with the button').toBe(control());
      await expect
        .element(clearButton(), { message: 'an empty field can still be cleared' })
        .not.toBeInTheDocument();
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
