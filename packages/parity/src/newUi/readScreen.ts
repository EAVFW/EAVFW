import { byName, findAll, isOff, nameOf, readFocused, textOf } from '../harness/dom';
import { toField } from '../harness/fields';
import type { Field } from '../harness/fields';
import type { Screen } from '../harness/Ui';

const LIST_BARS = '[role="tabpanel"] [role="toolbar"]';
const DIALOGS = '[role="dialog"], [role="alertdialog"]';
const COLUMN_PANEL = '[role="dialog"][aria-label="Filter"]';
export const SAVE_MENU = 'More ways to save';
const NOT_COMMANDS = [SAVE_MENU, 'More commands', 'Back'];

export const getDialog = () =>
  findAll(DIALOGS)
    .filter((dialog) => !dialog.matches(COLUMN_PANEL))
    .pop();

export const getColumnPanel = (): ParentNode =>
  findAll(COLUMN_PANEL)[0] ?? document.createDocumentFragment();

const getMain = (): ParentNode => document.querySelector('main') ?? document;

/** Where a user works now: the open dialog, or the page. */
export const getScope = (): ParentNode => getDialog() ?? getMain();

/** The control a label names, or the one that names the label. */
const findControl = (label: HTMLLabelElement) =>
  label.control ??
  document.getElementById(label.htmlFor) ??
  // Around other fields there is a section.
  document.querySelector<HTMLElement>(`[aria-labelledby~="${label.id || '-'}"]:not(section)`);

const FORM_PICKER = 'Formular';

export const getFieldsIn = (scope: ParentNode): Field[] =>
  findAll('label', scope).flatMap((label) => {
    const control = findControl(label as HTMLLabelElement);
    const isField = textOf(label) && textOf(label) !== FORM_PICKER;
    return control && !label.contains(control) && isField ? [toField(textOf(label), control)] : [];
  });

const buttonsIn = (bars: ParentNode[]) => bars.flatMap((bar) => findAll('button', bar));

export const getCommands = () =>
  buttonsIn(findAll('[role="toolbar"]').filter((bar) => !bar.matches(LIST_BARS)));

export const getListCommands = () => buttonsIn(findAll(LIST_BARS));

const describeCommands = (buttons: HTMLElement[]): string[] =>
  buttons
    .filter((button) => !NOT_COMMANDS.includes(nameOf(button)))
    .map((button) => (isOff(button) ? `${nameOf(button)} (off)` : nameOf(button)));

export const getRow = (text: string) =>
  findAll('tbody tr').find((row) => textOf(row).includes(text));

const readCells = (row: HTMLElement): string =>
  [...row.querySelectorAll('td')]
    .filter((cell) => !cell.querySelector('[type="checkbox"], [role="checkbox"]'))
    .map(textOf)
    .join(' | ');

/** Fluent draws the title of a tab twice, to keep its width when it turns bold. */
export const nameOfTab = (tab: HTMLElement): string =>
  nameOf(tab)
    .replace('Har fejl', '')
    .trim()
    .replace(/^(.+) \1$/, '$1');

const mark = (name: string, isCurrent: boolean): string => (isCurrent ? `> ${name}` : name);

function readTab(tab: HTMLElement): string {
  const name = nameOfTab(tab);
  return isOff(tab) ? `${name} (off)` : mark(name, tab.ariaSelected === 'true');
}

/** Fluent names the control itself or points at its label; shadcn wraps a `select` in its label. */
export function getPicker(label: string, scope: ParentNode) {
  const [named] = findAll(`[role="combobox"][aria-label="${label}"]`, scope);
  if (named) return named;
  const labels = findAll('label', scope) as HTMLLabelElement[];
  const around = labels.find((element) => textOf(element.firstElementChild) === label);
  const beside = labels.find((element) => textOf(element) === label);
  return around?.querySelector('select') ?? (beside && findControl(beside));
}

export const getViewPicker = () => getPicker('Visning', getMain());

function readView(): string | null {
  const picker = getViewPicker();
  if (!picker) return null;
  return picker instanceof HTMLSelectElement ? picker.selectedOptions[0].text : textOf(picker);
}

function readDialog(): Screen['dialog'] {
  const dialog = getDialog();
  if (!dialog) return null;
  const buttons = findAll('button:not([role])', dialog).map(textOf).filter(Boolean);
  return { title: textOf(dialog.querySelector('h1, h2')), buttons };
}

export const findCreate = () => byName(findAll('[role="tabpanel"] button'), 'New');

export const read = {
  place: () => decodeURIComponent(window.location.hash.replace(/^#\/?/, '')),
  navigation: () =>
    findAll('nav h2, nav a').map((item) => mark(textOf(item), item.ariaCurrent === 'page')),
  header: () => findAll('main header h1, main header p').map(textOf),
  commands: () => describeCommands(getCommands()),
  listCommands: () => describeCommands(getListCommands()),
  view: readView,
  columns: () => findAll('thead th').map(textOf).filter(Boolean),
  rows: () => findAll('tbody tr').map(readCells),
  pager: () =>
    findAll('main span')
      .map(textOf)
      .find((text) => /^\d+ - \d+ of/.test(text)) ?? '',
  steps: () =>
    findAll('ol button').map((step) => {
      const name = textOf(step).replace(/ (Udført|Færdig)$/, '');
      return isOff(step) ? `${name} (off)` : mark(name, step.ariaCurrent === 'step');
    }),
  tabs: () => findAll('[role="tab"]').map(readTab),
  fieldLinks: () => findAll('[role="tabpanel"] a').map(nameOf),
  canCreate: () => findCreate() !== undefined,
  focused: readFocused,
  cards: () => findAll('main li').map(textOf),
  messages: () =>
    findAll('main [role="alert"], main [role="status"]')
      .filter((message) => message.offsetWidth > 1)
      .map(textOf),
  isWorking: () =>
    findAll(
      '[data-region="progress"] [role="progressbar"], [data-region="progress"][role="progressbar"]',
    ).length > 0,
  dialog: readDialog,
};
