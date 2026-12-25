import { byName, findAll, isOff, nameOf, readFocused, textOf } from '../harness/dom';
import { toField } from '../harness/fields';
import type { Field } from '../harness/fields';
import type { Screen } from '../harness/Ui';

const LIST_BARS = '.ms-ScrollablePane [role="menubar"]';
const PAGE = '#web-container';

export const getDialog = () => findAll('[role="dialog"], [role="alertdialog"]').pop();

/** The small form under a column header. */
export const getColumnPanel = (): ParentNode =>
  findAll('.ms-Callout').find((callout) => findAll('h3', callout).length > 0) ??
  document.createDocumentFragment();

/** Where a user works now: the open dialog, or the page. */
export const getScope = (): ParentNode => getDialog() ?? document.querySelector(PAGE) ?? document;

const CONTROLS = 'input, textarea, [role="combobox"], [role="spinbutton"], [role="switch"]';

/** The label is the first thing in a field, except beside a checkbox. Without one, its key. */
export const getFieldsIn = (scope: ParentNode): Field[] =>
  findAll('.fui-Field:not(:has(.fui-Field))', scope).flatMap((field) => {
    const control = field.querySelector<HTMLElement>(CONTROLS);
    const label = field.querySelector('label') ?? field.firstElementChild;
    const name = textOf(label) || control?.getAttribute('name')?.split('_').pop();
    return control && name ? [toField(name, control)] : [];
  });

const itemsIn = (bars: ParentNode[]) => bars.flatMap((bar) => findAll('[role="menuitem"]', bar));

export const getCommands = () =>
  itemsIn(findAll('[role="menubar"]').filter((bar) => !bar.matches(LIST_BARS)));

export const getListCommands = () => itemsIn(findAll(LIST_BARS));

const describeCommands = (items: HTMLElement[]): string[] =>
  items
    .filter((item) => textOf(item) && !item.closest('[role="menuitem"] [role="menuitem"]'))
    .map((item) => (isOff(item) ? `${nameOf(item)} (off)` : nameOf(item)));

export const getRow = (text: string) =>
  findAll('.ms-DetailsRow').find((row) => textOf(row).includes(text));

const readCells = (row: HTMLElement): string =>
  findAll('[data-automationid="DetailsRowCell"]', row).map(textOf).join(' | ');

const mark = (name: string, isCurrent: boolean): string => (isCurrent ? `> ${name}` : name);

const readTab = (tab: HTMLElement): string =>
  isOff(tab) ? `${textOf(tab)} (off)` : mark(textOf(tab), tab.ariaSelected === 'true');

export const getViewPicker = () => findAll(`${PAGE} [aria-label="Views"]`)[0];

/** After a new record is saved, the parts of the path are in the query too. */
const PATH_PARTS = ['appname', 'area', 'entityName', 'formname', 'recordId', 'view'];

/** Both halves of the address: `/apps/A/areas/B/entities/order/records/o1/forms/Main/`. */
function readPlace(): string {
  const { pathname, search } = window.location;
  const [, entity = '', rest = ''] = /\/entities\/([^/]+)\/(.*)/.exec(pathname) ?? [];
  const [kind, key] = rest.split('/');
  const values = new URLSearchParams(search);
  PATH_PARTS.forEach((name) => values.delete(name));
  const query = values.size > 0 ? `?${decodeURIComponent(values.toString())}` : '';
  if (kind === 'records') return `${entity}/${key}${query}`;
  if (kind === 'forms') return `${entity}/new${query}`;
  return kind === 'views' ? `${entity}?view=${key}` : `${entity}${query}`;
}

export const findCreate = () => byName(findAll('[role="listbox"] button'), 'New');

export const read = {
  place: readPlace,
  navigation: () =>
    findAll('.fui-NavSectionHeader, .fui-NavItem').map((item) =>
      mark(textOf(item), item.ariaCurrent === 'page'),
    ),
  header: () =>
    findAll(`${PAGE} :is(h2, h3):not(.fui-NavSectionHeader)`).map(textOf).filter(Boolean),
  commands: () => describeCommands(getCommands()),
  listCommands: () => describeCommands(getListCommands()),
  view: () => textOf(getViewPicker()) || null,
  columns: () => findAll('.ms-DetailsHeader [role="columnheader"]').map(textOf).filter(Boolean),
  rows: () => findAll('.ms-DetailsRow').map(readCells),
  pager: () => textOf(findAll('.Footer .ms-StackItem')[0]),
  steps: () => findAll('[role="dialog"] [aria-orientation="vertical"] [role="tab"]').map(readTab),
  tabs: () => findAll(':not([aria-orientation="vertical"]) > [role="tab"]').map(readTab),
  fieldLinks: () => findAll(`${PAGE} .fui-Field a`).map(nameOf),
  canCreate: () => findCreate() !== undefined,
  focused: readFocused,
  cards: () => findAll('.fui-Card').map(textOf),
  messages: () => findAll('.ms-MessageBar').map(textOf),
  isWorking: () => findAll('.ms-ProgressIndicator [role="progressbar"]').length > 0,
  dialog: (): Screen['dialog'] => {
    const dialog = getDialog();
    if (!dialog) return null;
    const buttons = findAll('.ms-Button--default, .ms-Button--primary, .fui-Button', dialog);
    return {
      title: textOf(dialog.querySelector('.ms-Dialog-title, .ms-Panel-headerText, h1, h2')),
      buttons: buttons.map(textOf).filter(Boolean),
    };
  },
};
