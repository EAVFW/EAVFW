import { userEvent } from 'vitest/browser';

import { byName, click, fill, findAll, isOff, nameOf, need, textOf } from './dom';
import type { Screen } from './Ui';

/** A list where several can be chosen is a menu to a screen reader. */
const OPEN_LISTS = '[role="listbox"], [role="menu"]';
const OPTIONS = '[role="option"], [role="menuitemcheckbox"]';

type Value = string | boolean;

export interface Field {
  label: string;
  isRequired: boolean;
  control: HTMLElement;
}

/** A label with a star at the end is that of a field which must have a value. */
export function toField(text: string, control: HTMLElement): Field {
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

const getOptions = () => findAll(OPEN_LISTS).flatMap((list) => findAll(OPTIONS, list));

/** The label of a checkbox covers it. */
const getTarget = (option: HTMLElement | undefined) =>
  option instanceof HTMLInputElement ? option.labels?.[0] : option;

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
    await click(`choice ${option}`, () => getTarget(byName(getOptions(), option)));
  }
}

const isSame = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Reads and fills in the fields of a form through their labels. */
export function makeFields(
  getFields: () => Field[],
  getErrorText: (control: HTMLElement) => string,
) {
  const find = (label: string) => () =>
    getFields().find((field) => isSame(field.label, label))?.control;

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

  /** Fields are on a line when their middles are at the same height, give or take a little. */
  const readLines = (): string[] => {
    const lines = new Map<number, string[]>();
    for (const { label, control } of getFields()) {
      const { top, height } = control.getBoundingClientRect();
      const middle = top + height / 2;
      const line = [...lines.keys()].find((other) => Math.abs(other - middle) < 10) ?? middle;
      lines.set(line, [...(lines.get(line) ?? []), label]);
    }
    return [...lines.values()].map((labels) => labels.join(' '));
  };

  const readNarrow = (): string[] => {
    const widths = getFields().map(({ label, control }) => ({ label, width: control.offsetWidth }));
    const widest = Math.max(...widths.map(({ width }) => width));
    return widths.filter(({ width }) => width < widest * 0.8).map(({ label }) => label);
  };

  /** Higher than any control is by itself. */
  const readTall = (): string[] =>
    getFields()
      .filter(({ control }) => control.offsetHeight > 200)
      .map(({ label }) => label);

  const openChoices = async (label: string) => {
    const control = await need(`field ${label}`, find(label));
    if (!(control instanceof HTMLSelectElement)) await click(label, () => control);
  };

  return {
    read: {
      fields: readFields,
      fieldLines: readLines,
      narrowFields: readNarrow,
      tallFields: readTall,
      errors: readErrors,
      options: () => getOptions().map(nameOf),
    },
    steps: {
      openChoices,
      choose: (label: string, option: string) => chooseIn(`field ${label}`, find(label), option),
      fill: (label: string, value: string) => fill(`field ${label}`, find(label), value),
      toggle: (label: string) => click(`field ${label}`, find(label)),
    },
  };
}
