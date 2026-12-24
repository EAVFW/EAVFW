import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import type { Command, SelectionGesture, TableProps } from '@eavfw/core/kit';

import { htmlKit, HtmlRoot } from '.';

const { CommandBar, Dialog, Frame, LookupField, Table, Tabs, TextField } = htmlKit;

const command = (key: string, onRun = vi.fn()): Command => ({
  key,
  label: key,
  icon: null,
  isDisabled: false,
  isBusy: false,
  onRun,
  more: null,
});

const table = (changes: Partial<TableProps>): TableProps => ({
  label: 'People',
  columns: [
    { key: 'name', label: 'Name', isNumeric: false, icon: null, sort: null, filterHint: null },
  ],
  rows: ['a', 'b'].map((id) => ({
    id,
    label: `Row ${id}`,
    href: `/people/${id}`,
    cells: [{ key: 'name', content: `Name ${id}`, href: null }],
  })),
  onSort: null,
  columnPanel: null,
  selection: null,
  openOn: 'doubleClick',
  onOpen: vi.fn(),
  onNavigate: vi.fn(),
  isLoading: false,
  loadingLabel: 'Loading',
  emptyText: 'Nothing here',
  fillsHeight: false,
  pager: null,
  ...changes,
});

describe('CommandBar', () => {
  it('is one tab stop with arrow keys', async () => {
    await render(
      <CommandBar
        label="Actions"
        back={null}
        commands={[command('New'), command('Save')]}
        texts={{ overflow: 'More' }}
      />,
    );
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement?.textContent).toBe('New');
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement?.textContent).toBe('Save');
    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).toBe(document.body);
  });

  it('moves what does not fit into a menu', async () => {
    const onRun = vi.fn();
    const commands = [command('First command'), command('Second command'), command('Third', onRun)];
    const screen = await render(
      <div style={{ width: 180 }}>
        <CommandBar label="Actions" back={null} commands={commands} texts={{ overflow: 'More' }} />
      </div>,
    );
    await screen.getByRole('button', { name: 'More' }).click();
    await screen.getByRole('menuitem', { name: 'Third' }).click();
    expect(onRun).toHaveBeenCalledOnce();
  });
});

describe('Table', () => {
  it('reports gestures and opens on a double click', async () => {
    const gestures: SelectionGesture[] = [];
    const onOpen = vi.fn();
    const screen = await render(
      <Table
        {...table({
          onOpen,
          selection: {
            selectedIds: ['a'],
            onGesture: (gesture) => gestures.push(gesture),
            texts: { selectAll: 'Select all', selectRow: (label) => `Select ${label}` },
          },
        })}
      />,
    );
    await screen.getByText('Name b').click();
    await screen.getByText('Name b').click({ modifiers: ['Shift'] });
    await screen.getByRole('checkbox', { name: 'Select Row b' }).click();
    await screen.getByRole('checkbox', { name: 'Select all' }).click();
    expect(gestures).toEqual([
      { kind: 'only', id: 'b' },
      { kind: 'range', id: 'b' },
      { kind: 'toggle', id: 'b' },
      { kind: 'all' },
    ]);
    expect(onOpen).not.toHaveBeenCalled();
    await screen.getByText('Name b').dblClick();
    expect(onOpen).toHaveBeenCalledExactlyOnceWith('b');
  });

  it('sorts from the header and opens the panel from its own button', async () => {
    const onSort = vi.fn();
    const onOpenChange = vi.fn();
    const columnPanel = {
      openKey: null,
      onOpenChange,
      buttonLabel: (label: string) => `Options for ${label}`,
      title: 'Column options',
      closeLabel: 'Close',
      content: null,
    };
    const screen = await render(<Table {...table({ onSort, columnPanel })} />);
    await screen.getByRole('button', { name: 'Name', exact: true }).click();
    expect(onSort).toHaveBeenCalledWith('name');
    expect(onOpenChange).not.toHaveBeenCalled();
    await screen.getByRole('button', { name: 'Options for Name' }).click();
    expect(onOpenChange).toHaveBeenCalledWith('name');

    await screen.rerender(<Table {...table({ onSort: null, columnPanel })} />);
    await screen.getByRole('button', { name: 'Name' }).click();
    expect(onOpenChange).toHaveBeenCalledTimes(2);
  });
});

describe('Dialog', () => {
  it('traps focus, closes on Escape and gives focus back', async () => {
    function Example() {
      const [isOpen, setIsOpen] = useState(false);
      return (
        <>
          <button onClick={() => setIsOpen(true)}>Open</button>
          <Dialog
            isOpen={isOpen}
            onClose={() => setIsOpen(false)}
            title="Sure?"
            size="small"
            isAlert
            footer={null}
            texts={{ close: 'Close' }}
          />
        </>
      );
    }
    const screen = await render(<Example />);
    await screen.getByRole('button', { name: 'Open' }).click();
    const dialog = screen.getByRole('alertdialog', { name: 'Sure?' });
    await expect.element(dialog).toBeVisible();
    expect(dialog.element().contains(document.activeElement)).toBe(true);
    await userEvent.keyboard('{Escape}');
    expect(dialog.query()).toBeNull();
    expect(document.activeElement?.textContent).toBe('Open');
  });
});

describe('Frame', () => {
  it.each([true, false])('gives the content the height that is left (fills: %s)', async (fills) => {
    await render(
      <HtmlRoot>
        <Frame
          size="wide"
          topBar={<div style={{ height: 40 }} />}
          navigation={null}
          commands={null}
          messages={null}
          progress={null}
          header={<div style={{ height: 50 }} />}
          contentFillsHeight={fills}
        >
          <div style={{ height: 3000, flex: 'none' }} />
        </Frame>
      </HtmlRoot>,
    );
    const content = document.querySelector('[data-region="content"]');
    expect(content?.clientHeight).toBe(window.innerHeight - 40);
    expect(content && getComputedStyle(content).overflowY).toBe(fills ? 'hidden' : 'auto');
  });
});

describe('Tabs', () => {
  it('stops at a tab that cannot be opened, without opening it', async () => {
    const onSelect = vi.fn();
    const items = ['One', 'Two', 'Three'].map((title) => ({
      key: title,
      title,
      errorHint: null,
      disabledHint: title === 'Two' ? 'Save first' : null,
    }));
    const screen = await render(
      <Tabs idBase="t" label="Parts" items={items} selectedKey="One" onSelect={onSelect} />,
    );
    await screen.getByRole('tab', { name: 'One' }).click();
    await userEvent.keyboard('{ArrowRight}{Enter}{ArrowRight}{Enter}');
    expect(onSelect.mock.calls).toEqual([['One'], ['Three']]);
  });
});

describe('fields', () => {
  const field = {
    id: 'field',
    label: 'Owner',
    isLabelHidden: true,
    description: null,
    placeholder: null,
    required: true,
    readOnly: false,
    errors: ['Choose one'],
    value: null,
  };

  it('ties label and errors to the control', async () => {
    const onChange = vi.fn();
    const screen = await render(<TextField {...field} onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Owner' });
    await expect.element(input).toHaveAccessibleDescription('Choose one');
    await input.fill('Ann');
    expect(onChange).toHaveBeenLastCalledWith('Ann');
  });

  it('chooses a lookup option with the keyboard', async () => {
    const onSelect = vi.fn();
    const options = [
      { id: '1', label: 'Ann' },
      { id: '2', label: 'Bo' },
    ];
    const texts = { search: '', clear: '', empty: '', loading: '', choose: '', create: '' };
    const screen = await render(
      <LookupField
        {...field}
        onChange={vi.fn()}
        selectedLabel=""
        options={options}
        isLoading={false}
        isOpen
        onOpenChange={vi.fn()}
        onLeave={vi.fn()}
        search=""
        onSearch={vi.fn()}
        onSelect={onSelect}
        onCreate={null}
        texts={texts}
      />,
    );
    await screen.getByRole('combobox').click();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(onSelect).toHaveBeenCalledWith(options[1]);
  });
});
