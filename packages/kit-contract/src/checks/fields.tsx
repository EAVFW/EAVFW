import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { KitPart } from '@eavfw/core/kit';

import { button, choose, click, isDisabled, isDrawn, said } from './queries';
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
      expect(document.activeElement).toBe(control());
      await expect.element(control()).toHaveAccessibleName(expect.stringContaining(LABELS[part]));
      expect(labelIsDrawn(part)).toBe(true);
      await show('Skjult etiket');
      await expect.element(control()).toHaveAccessibleName(expect.stringContaining(LABELS[part]));
      expect(labelIsDrawn(part)).toBe(false);
    },
  },
  {
    name: 'shows every error and ties it to the control',
    run: async ({ show }) => {
      await show('Udfyldt');
      expect(control().getAttribute('aria-invalid') ?? 'false').toBe('false');
      await show('Udfyldt med to fejl');
      await expect.element(control()).toHaveAttribute('aria-invalid', 'true');
      const text = 'Kontakt biblioteket';
      await expect.element(page.getByText(text)).toBeVisible();
      await expect.element(control()).toHaveAccessibleDescription(expect.stringContaining(text));
    },
  },
  {
    name: 'says that it is required',
    run: async ({ show }) => {
      await show('Tom med fejl');
      expect(control().matches(':required, [aria-required="true"]')).toBe(true);
    },
  },
  {
    name: 'cannot be changed when read only',
    run: async ({ show, callsTo }) => {
      await show('Skrivebeskyttet');
      const isLocked =
        isDisabled(control()) || control().matches(':read-only, [aria-readonly="true"]');
      expect(isLocked).toBe(true);
      control().focus();
      control().click();
      await userEvent.keyboard('9 {Enter}');
      expect([...callsTo('onChange'), ...callsTo('onSelect')]).toEqual([]);
    },
  },
  {
    name: 'explains itself behind a button',
    run: async ({ show }) => {
      await show('Med hjælp');
      const isShown = () => page.getByText('Se bagsiden af bogen.').elements().some(isDrawn);
      expect(isShown()).toBe(false);
      await click(button('Om feltet'));
      await expect.poll(isShown).toBe(true);
    },
  },
];

const labelIsDrawn = (part: FieldPart): boolean =>
  page.getByText(LABELS[part], { exact: true }).elements().some(isDrawn);

const typing = (before: string, added: string): Check => ({
  name: 'reports the text as typed, and null when it is empty',
  run: async ({ show, callsTo }) => {
    await show('Udfyldt');
    await expect.element(control()).toHaveValue(before);
    control().focus();
    await userEvent.keyboard(`{Control>}{End}{/Control}${added}`);
    expect(callsTo('onChange').at(-1)).toEqual([before + added]);
    await userEvent.clear(locate());
    expect(callsTo('onChange').at(-1)).toEqual([null]);
  },
});

const placeholder: Check = {
  name: 'shows its placeholder when empty',
  run: async ({ show }) => {
    await show('Skrivebeskyttet og tom');
    await expect.element(control()).toHaveAttribute('placeholder', 'Beregnes ved gem');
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
      expect(control().inputMode).toBe('decimal');
      await show('Heltal');
      expect(control().inputMode).toBe('numeric');
    },
  },
];

export const booleanField: Check[] = [
  ...sharedChecks('BooleanField'),
  {
    name: 'turns off and on',
    run: async ({ show, callsTo }) => {
      await show('Udfyldt');
      await expect.element(control()).toBeChecked();
      await click(locate());
      await expect.element(control()).not.toBeChecked();
      control().focus();
      await userEvent.keyboard(' ');
      expect(callsTo('onChange')).toEqual([[false], [true]]);
    },
  },
];

export const choiceField: Check[] = [
  ...sharedChecks('ChoiceField'),
  {
    name: 'shows the choice and reports another',
    run: async ({ show, callsTo }) => {
      await show('Tom');
      expect(shown()).toContain('Vælg');
      await show('Udfyldt');
      expect(shown()).toContain('Digte');
      await choose(locate(), 'Roman');
      expect(callsTo('onChange')).toEqual([[0]]);
      await expect.poll(shown).toContain('Roman');
    },
  },
];

/** What the control shows, whichever element it is. */
function shown(): string {
  const element = control();
  if (element instanceof HTMLSelectElement) return element.selectedOptions[0]?.text ?? '';
  if (element instanceof HTMLInputElement) return element.value || element.placeholder;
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
  {
    name: 'shows the date and reports another day',
    run: async ({ show, callsTo }) => {
      await show('Udfyldt');
      expect(shown()).toContain('2024');
      expect(shown()).toContain('15');
      await changeDay();
      await expect.poll(() => callsTo('onChange').at(-1)).toEqual(['2024-03-20']);
    },
  },
  {
    name: 'reports a full time when it has one',
    run: async ({ show, callsTo }) => {
      await show('Dato og tid');
      await changeDay();
      await expect
        .poll(() => String(callsTo('onChange').at(-1)))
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
      expect(String(callsTo('onChange').at(-1))).toMatch(/^1987-/);
    },
  },
];

const combobox = () => page.getByRole('combobox', { name: LABELS.LookupField });
const option = (name: string) => page.getByRole('option', { name });

export const lookupField: Check[] = [
  ...sharedChecks('LookupField'),
  {
    name: 'opens, searches and chooses with the mouse',
    run: async ({ show, callsTo }) => {
      await show('Tom');
      await expect.element(combobox()).toHaveAttribute('aria-expanded', 'false');
      await click(combobox());
      expect(callsTo('onOpenChange')).toEqual([[true]]);
      await expect.element(option('Dorte Friis')).toBeVisible();
      await userEvent.keyboard('cla');
      expect(callsTo('onSearch').at(-1)).toEqual(['cla']);
      await expect.element(option('Dorte Friis')).not.toBeInTheDocument();
      await click(option('Clara Winther'));
      expect(callsTo('onSelect')).toEqual([[{ id: '3', label: 'Clara Winther' }]]);
      await expect.poll(shown).toContain('Clara Winther');
    },
  },
  {
    name: 'opens and chooses with the keyboard',
    run: async ({ show, callsTo }) => {
      await show('Tom');
      control().focus();
      await userEvent.keyboard('{ArrowDown}');
      await expect.element(option('Anna Holm')).toBeVisible();
      await userEvent.keyboard('dorte');
      await expect.element(option('Anna Holm')).not.toBeInTheDocument();
      await userEvent.keyboard('{Enter}');
      expect(callsTo('onSelect')).toEqual([[{ id: '4', label: 'Dorte Friis' }]]);
    },
  },
  {
    name: 'closes on Escape without choosing',
    run: async ({ show, callsTo }) => {
      await show('Tom');
      await click(combobox());
      await expect.element(option('Anna Holm')).toBeVisible();
      await userEvent.keyboard('{Escape}');
      expect(callsTo('onOpenChange').at(-1)).toEqual([false]);
      expect(callsTo('onSelect')).toEqual([]);
    },
  },
  {
    name: 'clears a choice, also of a record that is not saved',
    run: async ({ show, callsTo }) => {
      await show('Ny post, der ikke er gemt');
      expect(shown()).toContain('Erik Juhl');
      await click(clearButton());
      expect(callsTo('onSelect')).toEqual([[null]]);
      await expect.element(clearButton()).not.toBeInTheDocument();
    },
  },
  {
    name: 'offers a new record only when that is possible',
    run: async ({ show, callsTo }) => {
      const create = page
        .getByRole('button', { name: 'Opret' })
        .or(page.getByRole('option', { name: 'Opret' }));
      await show('Uden opret');
      await expect.element(option('Anna Holm')).toBeVisible();
      expect(create.elements()).toEqual([]);
      await show('Åben');
      await click(create);
      expect(callsTo('onCreate')).toHaveLength(1);
    },
  },
  {
    name: 'tells empty from loading',
    run: async ({ show }) => {
      await show('Åben og henter');
      await expect.poll(() => said(document.body)).toContain('Henter');
      expect(page.getByText('Ingen fundet').elements()).toEqual([]);
      await show('Åben, ingen fundet');
      await expect.element(page.getByText('Ingen fundet')).toBeVisible();
    },
  },
];

const clearButton = () => page.getByRole('button', { name: 'Ryd' });
