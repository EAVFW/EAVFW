import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { KitPart } from '@eavfw/core/kit';

import {
  button,
  choose,
  click,
  expectElement,
  expectFound,
  expectVisible,
  isDisabled,
  isDrawn,
} from './queries';
import type { Check } from './stage';

type FieldPart = Extract<KitPart, `${string}Field` | 'FieldFrame'>;

const LABELS: Record<FieldPart, string> = {
  TextField: 'Titel',
  MultilineField: 'Beskrivelse',
  NumberField: 'Vægt',
  BooleanField: 'Udlånt',
  ChoiceField: 'Genre',
  DateField: 'Udgivet',
  LookupField: 'Forfatter',
  ChoicesField: 'Emner',
  TimeField: 'Åbner',
  FileField: 'Forside',
  FieldFrame: 'Stregkode',
};

/** The element with the field's id, which is the one that takes focus. */
export function control(): HTMLElement {
  const found = document.getElementById('felt');
  if (!found) throw new Error('Nothing has the id of the field');
  return found;
}

const locate = () => page.elementLocator(control());

const ownSizeAndFocus: Check[] = [
  {
    name: 'has the size it is given',
    run: async ({ show }) => {
      await show('Med egen højde');
      const heights = parentsOf(control()).flatMap(({ style }) => style.height || []);
      expect(heights, 'the field and what is inside it do not have the height').toEqual(
        expect.arrayContaining(['100%', '200px']),
      );
    },
  },
  {
    name: 'says when the user comes and goes',
    run: async ({ show, callsTo }) => {
      await show('Udfyldt');
      control().focus();
      expect(callsTo('onFocusChange'), 'coming to the field is not reported').toEqual([[true]]);
      control().blur();
      expect(callsTo('onFocusChange').at(-1), 'leaving it is not reported').toEqual([false]);
    },
  },
];

/** What every field does, whatever it holds. */
export const sharedChecks = (part: FieldPart): Check[] => [
  {
    name: 'puts its id and label on what takes focus',
    run: async ({ show }) => {
      await show('Udfyldt');
      control().focus();
      expect(
        document.activeElement,
        'the element with the id of the field does not take focus',
      ).toBe(control());
      await expectElement(
        control(),
        'the control does not have the name of the field',
      ).toHaveAccessibleName(expect.stringContaining(LABELS[part]));
      expect(labelIsDrawn(part), 'the label is not drawn').toBe(true);
      await show('Skjult etiket');
      await expectElement(
        control(),
        'the control loses its name when the label is hidden',
      ).toHaveAccessibleName(expect.stringContaining(LABELS[part]));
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
      await expectElement(
        control(),
        'a field with errors does not say that it is invalid',
      ).toHaveAttribute('aria-invalid', 'true');
      const text = 'Kontakt biblioteket';
      await expectVisible(page.getByText(text), 'the second error is not shown');
      await expectElement(
        control(),
        'the error does not belong to the control',
      ).toHaveAccessibleDescription(expect.stringContaining(text));
    },
  },
  {
    name: 'shows a warning without calling the field invalid',
    run: async ({ show }) => {
      await show('Med advarsel');
      const text = 'Kontrollér lige denne';
      await expectVisible(page.getByText(text), 'the warning is not shown');
      expect(
        control().getAttribute('aria-invalid') ?? 'false',
        'a warning makes the field invalid',
      ).toBe('false');
      await expectElement(
        control(),
        'the warning does not belong to the control',
      ).toHaveAccessibleDescription(expect.stringContaining(text));
    },
  },
  {
    name: 'has its link beside it',
    run: async ({ show }) => {
      await show('Med link');
      await expectElement(
        page.getByRole('link', { name: 'Åbn stedet' }),
        'the link of the field does not lead to its address',
      ).toHaveAttribute('href', '/hjem');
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
  ...ownSizeAndFocus,
  {
    name: 'explains itself behind a button',
    run: async ({ show }) => {
      // Help may also open under the mouse, which another check may have left where the button comes.
      await show('Tom');
      await userEvent.hover(document.body);
      await show('Med hjælp');
      const isShown = () => page.getByText('Se bagsiden af bogen.').elements().some(isDrawn);
      expect(isShown(), 'the help is shown from the start').toBe(false);
      await click(button('Om feltet'));
      await expect.poll(isShown, { message: 'the help is not shown on a click' }).toBe(true);
    },
  },
];

const parentsOf = (element: HTMLElement): HTMLElement[] =>
  element.parentElement ? [element.parentElement, ...parentsOf(element.parentElement)] : [];

const labelIsDrawn = (part: FieldPart): boolean =>
  page.getByText(LABELS[part], { exact: true }).elements().some(isDrawn);

const typing = (before: string, added: string): Check => ({
  name: 'reports the text as typed, and null when it is empty',
  run: async ({ show, callsTo }) => {
    await show('Udfyldt');
    await expectElement(control(), 'the text is not shown').toHaveValue(before);
    control().focus();
    await userEvent.keyboard(`{Control>}{End}{/Control}${added}`);
    expect(callsTo('onChange').at(-1), 'the text is not reported as typed').toEqual([
      before + added,
    ]);
    await userEvent.clear(locate());
    expect(callsTo('onChange').at(-1), 'an empty field does not report null').toEqual([null]);
  },
});

export const placeholder: Check = {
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
      await expectElement(control(), 'the field is not on when its value is true').toBeChecked();
      await click(locate());
      await expectElement(control(), 'a click does not turn it off').not.toBeChecked();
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
export function shown(): string {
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
    name: 'still has the focus when it is in the calendar',
    run: async ({ show, callsTo }) => {
      await show('Udfyldt');
      if (button('Åbn kalender').elements().length === 0) return;
      control().focus();
      await click(button('Åbn kalender'));
      await expectFound(page.getByRole('grid'), 'the calendar does not open');
      await userEvent.keyboard('{ArrowRight}');
      expect(callsTo('onFocusChange').at(-1), 'the calendar is not counted in').toEqual([true]);
      await userEvent.keyboard('{Enter}');
      await expect
        .poll(() => callsTo('onChange').length, { message: 'the chosen day is not reported' })
        .toBeGreaterThan(0);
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
