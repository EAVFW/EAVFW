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
  it('goes from row to row with the arrows and opens with Enter', async () => {
    const onOpen = vi.fn();
    await show(<fluentKit.Table {...table({ onOpen })} />);
    const rows = document.querySelectorAll<HTMLElement>('tbody tr');
    rows[0].focus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}');
    expect(document.activeElement).toBe(rows[1]);
    await userEvent.keyboard('{Enter}');
    expect(onOpen.mock.calls).toEqual([['2']]);
  });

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
    const opener = page.getByRole('button', { name: 'Titel' });
    await opener.click();
    await expect.element(page.getByRole('dialog', { name: 'Filter' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
    await expect.poll(() => document.activeElement).toBe(opener.element());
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
