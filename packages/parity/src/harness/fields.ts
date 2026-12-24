import { userEvent } from 'vitest/browser';

import { byName, click, fill, findAll, isOff, need, textOf } from './dom';
import type { Screen } from './Ui';

const OPEN_LISTS = '[role="listbox"]';

type Value = string | boolean;

export interface Field {
  label: string;
  isRequired: boolean;
  control: HTMLElement;
}

/** A label with a star at the end is that of a field which must have a value. */
export function toField(label: Element, control: HTMLElement): Field {
  const text = textOf(label);
  return { label: text.replace(/\s*\*$/, ''), isRequired: text.endsWith('*'), control };
}

function readValue(control: HTMLElement): Value {
  if (control instanceof HTMLSelectElement) return control.selectedOptions[0]?.text ?? '';
  if (control.matches('[type="checkbox"]')) return (control as HTMLInputElement).checked;
  if (control.matches('[role="switch"], [role="checkbox"]')) return control.ariaChecked === 'true';
  if (control instanceof HTMLInputElement) return control.value;
  return control instanceof HTMLTextAreaElement ? control.value : textOf(control);
}

const isLocked = (control: HTMLElement): boolean =>
  isOff(control) || control.ariaReadOnly === 'true' || control.matches('input:read-only');

const getOptions = () => findAll(OPEN_LISTS).flatMap((list) => findAll('[role="option"]', list));

/** Chooses in a list, whether the browser draws it or the page. */
export async function chooseIn(
  what: string,
  find: () => HTMLElement | null | undefined,
  option: string,
): Promise<void> {
  const control = await need(what, find);
  if (control instanceof HTMLSelectElement) await userEvent.selectOptions(control, option);
  else {
    if (getOptions().length === 0) await click(what, () => control);
    await click(`choice ${option}`, () => byName(getOptions(), option));
  }
}

/** Reads and fills in the fields of a form through their labels. */
export function makeFields(
  getFields: () => Field[],
  getErrorText: (control: HTMLElement) => string,
) {
  const find = (label: string) => () => getFields().find((field) => field.label === label)?.control;

  const readFields = (): Screen['fields'] =>
    Object.fromEntries(
      getFields().map(({ label, isRequired, control }) => {
        const value = readValue(control);
        return [
          isRequired ? `${label} *` : label,
          isLocked(control) && !control.matches('[type="checkbox"]:enabled')
            ? `${value} (locked)`
            : value,
        ];
      }),
    );

  const readErrors = (): Screen['errors'] =>
    Object.fromEntries(
      getFields()
        .map(({ label, control }) => [label, getErrorText(control)])
        .filter(([, error]) => error),
    );

  const openChoices = async (label: string) => {
    const control = await need(`field ${label}`, find(label));
    if (!(control instanceof HTMLSelectElement)) await click(label, () => control);
  };

  return {
    read: {
      fields: readFields,
      errors: readErrors,
      options: () => getOptions().map(textOf),
    },
    steps: {
      openChoices,
      choose: (label: string, option: string) => chooseIn(`field ${label}`, find(label), option),
      fill: (label: string, value: string) => fill(`field ${label}`, find(label), value),
      toggle: (label: string) => click(`field ${label}`, find(label)),
    },
  };
}
