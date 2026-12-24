import { useState } from 'react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import type { DateFieldProps, TableProps } from '@eavfw/core/kit';
import { referencePageTheme, referenceTopBarTheme } from '@eavfw/kit-contract';

import { fluentKit } from '.';
import { makeTestRoot } from './testRoot';

const TestRoot = makeTestRoot(referencePageTheme, referenceTopBarTheme);

const show = (children: ReactNode) => render(<TestRoot>{children}</TestRoot>);

const table = (changes: Partial<TableProps> = {}): TableProps => ({
  label: 'Bøger',
  columns: ['Titel', 'Forfatter'].map((label) => ({
    key: label,
    label,
    isNumeric: false,
    icon: null,
    sort: null,
    filterHint: null,
  })),
  rows: ['1', '2', '3'].map((id) => ({
    id,
    label: `Bog ${id}`,
    href: `#${id}`,
    cells: [
      { key: 'Titel', content: `Bog ${id}`, href: `#${id}` },
      { key: 'Forfatter', content: `Forfatter ${id}`, href: null },
    ],
  })),
  selection: null,
  onSort: null,
  onOpen: vi.fn(),
  onNavigate: vi.fn(),
  columnPanel: null,
  openOn: 'doubleClick',
  isLoading: false,
  loadingLabel: 'Henter',
  emptyText: 'Ingen',
  fillsHeight: false,
  pager: null,
  ...changes,
});

const date = (changes: Partial<DateFieldProps>): DateFieldProps => ({
  id: 'dato',
  label: 'Udgivet',
  isLabelHidden: false,
  description: null,
  placeholder: null,
  required: false,
  readOnly: false,
  errors: [],
  value: null,
  onChange: vi.fn(),
  withTime: false,
  culture: 'da-DK',
  texts: {
    openCalendar: 'Åbn',
    closeCalendar: 'Luk',
    today: 'I dag',
    previousMonth: 'Forrige måned',
    nextMonth: 'Næste måned',
    previousYear: 'Forrige år',
    nextYear: 'Næste år',
  },
  ...changes,
});

describe('Table', () => {
  it('makes a column wider when its edge is dragged', async () => {
    await show(<fluentKit.Table {...table()} />);
    const header = page.getByRole('columnheader', { name: 'Titel' }).element();
    const edge = header.lastElementChild as HTMLElement;
    vi.spyOn(edge, 'setPointerCapture').mockImplementation(() => undefined);
    const before = header.getBoundingClientRect().width;
    const send = (type: string, clientX: number) =>
      edge.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX, pointerId: 1 }));
    send('pointerdown', 100);
    await expect.poll(() => vi.mocked(edge.setPointerCapture)).toHaveBeenCalled();
    send('pointermove', 160);
    await expect.poll(() => header.getBoundingClientRect().width).toBeCloseTo(before + 60, 0);
  });

  it('fits a column to its contents on a double click on its edge', async () => {
    const long = 'En titel som er meget længere end den plads, som kolonnen har fra starten';
    const { rows } = table();
    rows[1].cells[0].content = long;
    await show(<fluentKit.Table {...table({ rows })} />);
    const header = (name: string) => page.getByRole('columnheader', { name }).element();
    const widthOf = (name: string) => header(name).getBoundingClientRect().width;
    const fit = (name: string) =>
      header(name).lastElementChild?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    fit('Titel');
    const link = page.getByRole('link', { name: long }).element();
    await expect.poll(() => widthOf('Titel')).toBeGreaterThan(300);
    const beside = widthOf('Titel') - link.getBoundingClientRect().width;
    expect(beside).toBeGreaterThanOrEqual(52);
    expect(beside).toBeLessThan(53);
    const before = widthOf('Forfatter');
    fit('Forfatter');
    await expect.poll(() => widthOf('Forfatter')).toBeLessThan(before);
  });

  it('shows a funnel before the title of a column with a filter', async () => {
    const { columns } = table();
    columns[0].filterHint = 'Filtreret';
    await show(<fluentKit.Table {...table({ columns })} />);
    const mark = page.getByRole('img', { name: 'Filtreret' }).element();
    const title = page.getByRole('columnheader').getByText('Titel').element();
    const gap = title.getBoundingClientRect().left - mark.getBoundingClientRect().right;
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThan(1);
  });

  it('gives focus back when the column panel closes', async () => {
    function WithPanel() {
      const [openKey, setOpenKey] = useState<string | null>(null);
      const columnPanel = {
        openKey,
        onOpenChange: setOpenKey,
        buttonLabel: (label: string) => label,
        title: 'Filter',
        closeLabel: 'Luk',
        content: null,
      };
      return <fluentKit.Table {...table({ columnPanel })} />;
    }
    await show(<WithPanel />);
    // The element and not its role: right after the panel has closed, the page is still hidden from
    // assistive technology, and a search by role finds nothing.
    const opener = page.getByRole('button', { name: 'Titel' }).element();
    await userEvent.click(opener);
    await expect.element(page.getByRole('dialog', { name: 'Filter' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
    await expect.poll(() => document.activeElement).toBe(opener);
  });
});

describe('DateField', () => {
  it('shows and reports the day in the calendar, wherever the user is', async () => {
    const onChange = vi.fn();
    await show(<fluentKit.DateField {...date({ value: '2024-03-01', onChange })} />);
    const input = page.getByRole('combobox', { name: 'Udgivet' });
    await expect.element(input).toHaveValue('2024-03-01');
    await input.click();
    await page.getByRole('gridcell', { name: /^31, marts/ }).click();
    expect(onChange.mock.calls).toEqual([['2024-03-31']]);
  });

  it('reads a typed day and reports an empty field', async () => {
    const onChange = vi.fn();
    await show(<fluentKit.DateField {...date({ value: '2024-03-01', onChange })} />);
    const input = page.getByRole('combobox', { name: 'Udgivet' });
    // Enter would open the calendar too, and hide the field behind it.
    await input.fill('2024-04-30');
    await userEvent.keyboard('{Tab}');
    expect(onChange.mock.calls.at(-1)).toEqual(['2024-04-30']);
    await input.fill('');
    await userEvent.keyboard('{Tab}');
    expect(onChange.mock.calls.at(-1)).toEqual([null]);
  });
});

it('shows a name in the profile only when the user has a full name', async () => {
  const topBar = (fullName: string | null) => (
    <TestRoot>
      <fluentKit.TopBar
        size="wide"
        title="Bibliotek"
        titleHref="#hjem"
        navigationToggle={null}
        user={{ name: 'Mikkel', detail: null, fullName, roles: ['Gæst'], signOutHref: '#log-ud' }}
        texts={{
          titleHint: 'Hjem',
          openProfile: 'Åbn profil',
          profileTitle: 'Brugerprofil',
          signOut: 'Log ud',
          close: 'Luk',
        }}
        onNavigate={vi.fn()}
      />
    </TestRoot>
  );
  const screen = await render(topBar('Mikkel Lund'));
  await page.getByRole('button', { name: 'Åbn profil' }).click();
  const profile = page.getByRole('dialog', { name: 'Brugerprofil' });
  await expect.element(profile.getByText('Mikkel Lund')).toBeVisible();
  await screen.rerender(topBar(null));
  await expect.element(profile.getByText('Gæst')).toBeVisible();
  await expect.element(profile.getByText('Mikkel')).not.toBeInTheDocument();
});

it('leaves the page usable when a dialog goes away while it is open', async () => {
  const page1 = <fluentKit.Button onClick={vi.fn()}>Næste</fluentKit.Button>;
  const dialog = (
    <fluentKit.Dialog
      isOpen
      onClose={vi.fn()}
      title="Slet?"
      size="small"
      isAlert
      footer={null}
      texts={{ close: 'Luk' }}
    >
      Kan ikke fortrydes
    </fluentKit.Dialog>
  );
  const screen = await show([page1, dialog]);
  await expect.element(page.getByRole('alertdialog')).toBeVisible();
  await screen.rerender(<TestRoot>{page1}</TestRoot>);
  await expect.element(page.getByRole('button', { name: 'Næste' })).toBeVisible();
});
