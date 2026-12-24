import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import type { FrameProps, KitRegion } from '@eavfw/core/kit';
import { getFixture, referencePageTheme, referenceTopBarTheme } from '@eavfw/kit-contract';

import { fluentKit } from '.';
import { makeTestRoot } from './testRoot';

const TestRoot = makeTestRoot(referencePageTheme, referenceTopBarTheme);

/** How far a part may be from where it is in the demo app at 1280x800. */
const TOLERANCE = 4;

const show = (part: 'Frame' | 'Button' | 'Columns' | 'Dialog', name: string) =>
  render(<TestRoot>{getFixture(part, name).render(fluentKit, () => vi.fn())}</TestRoot>);

function find(selector: string): Element {
  const element = document.querySelector(selector);
  if (!element) throw new Error(`Nothing matches ${selector}`);
  return element;
}

const region = (name: KitRegion, inside = '') => find(`[data-region="${name}"]${inside}`);

type Edges = Partial<Record<'left' | 'right' | 'top' | 'bottom', number>>;

function expectEdges(element: Element, edges: Edges) {
  const box = element.getBoundingClientRect();
  for (const [edge, expected] of Object.entries(edges) as Array<[keyof Edges, number]>) {
    expect(Math.abs(box[edge] - expected), `${edge} is ${box[edge]}`).toBeLessThanOrEqual(
      TOLERANCE,
    );
  }
}

function hex(colour: string): string {
  const parts = colour.match(/\d+/g)?.slice(0, 3) ?? [];
  return `#${parts.map((part) => Number(part).toString(16).padStart(2, '0')).join('')}`;
}

const background = (element: Element) => hex(getComputedStyle(element).backgroundColor);

const kit = fluentKit;

const command = (label: string) => ({
  key: label,
  label,
  icon: 'add',
  isDisabled: false,
  isBusy: false,
  onRun: vi.fn(),
  more: null,
});

const relatedList: FrameProps = {
  size: 'wide',
  topBar: <div style={{ height: 47 }} />,
  navigation: <div style={{ width: 331, flex: 'none' }} />,
  commands: (
    <kit.CommandBar
      label="Side"
      back={command('Tilbage')}
      commands={[]}
      texts={{ overflow: 'Flere' }}
    />
  ),
  messages: null,
  progress: null,
  contentFillsHeight: false,
  header: (
    <kit.PageHeader title="Havets stemmer" subtitle="Bøger" isTitleHidden={false}>
      <kit.Tabs
        idBase="post"
        label="Bog"
        items={[{ key: 'loans', title: 'Udlån', errorHint: null, disabledHint: null }]}
        selectedKey="loans"
        onSelect={vi.fn()}
      />
    </kit.PageHeader>
  ),
  children: (
    <kit.Section
      title={null}
      fillsHeight={false}
      toolbar={
        <kit.CommandBar
          label="Udlån"
          back={null}
          commands={[command('Opret')]}
          texts={{ overflow: 'Flere' }}
        />
      }
    >
      <kit.Table
        label="Udlån"
        columns={[
          {
            key: 'name',
            label: 'Navn',
            isNumeric: false,
            icon: null,
            sort: null,
            filterHint: null,
          },
        ]}
        rows={[{ id: '1', label: 'Et', href: '#1', cells: [] }]}
        selection={null}
        onSort={null}
        onOpen={vi.fn()}
        onNavigate={vi.fn()}
        columnPanel={null}
        openOn="doubleClick"
        isLoading={false}
        loadingLabel="Henter"
        emptyText="Ingen"
        fillsHeight={false}
        pager={
          <kit.Pager
            summary="1 - 1 af 1 (0 valgt)"
            current="Side 1"
            onFirst={vi.fn()}
            onPrevious={vi.fn()}
            onNext={vi.fn()}
            texts={{ first: 'Første', previous: 'Forrige', next: 'Næste' }}
          />
        }
      />
    </kit.Section>
  ),
};

const NAVIGATION = ' > div:first-child';
const NAVIGATION_FOOTER = ' > div:last-child';

describe('places', () => {
  it.each(['Liste', 'Post'])('are as before with navigation open: %s', async (name) => {
    await show('Frame', name);
    expectEdges(region('topbar'), { left: 5, right: 1275, top: 5, bottom: 47 });
    expectEdges(region('navigation', NAVIGATION), { left: 5, right: 327, top: 51, bottom: 765 });
    expectEdges(region('navigation', NAVIGATION_FOOTER), { left: 5, right: 327, top: 769 });
    expectEdges(region('navigation', NAVIGATION_FOOTER), { bottom: 795 });
    expectEdges(region('commands'), { left: 336, right: 1275, top: 51, bottom: 106 });
    const first = name === 'Post' ? region('header') : region('section');
    expectEdges(first, { left: 336, right: 1275, top: 115 });
  });

  it('are as before with navigation folded', async () => {
    await show('Frame', 'Liste, navigation foldet sammen');
    expectEdges(region('navigation', NAVIGATION), { left: 5, right: 31, top: 51, bottom: 765 });
    expectEdges(region('commands'), { left: 40, right: 1275, top: 51, bottom: 106 });
    expectEdges(region('section'), { left: 40, right: 1275, top: 115 });
  });

  it('are as before in a record', async () => {
    await show('Frame', 'Post');
    expectEdges(region('header'), { bottom: 227 });
    expectEdges(region('section'), { left: 336, top: 236, bottom: 795 });
    expectEdges(page.getByRole('textbox', { name: 'Titel' }).element(), { top: 265, bottom: 297 });
  });

  it('are as before in a list', async () => {
    await show('Frame', 'Liste');
    expectEdges(find('thead'), { left: 355, right: 1256, top: 121, bottom: 165 });
    expect(region('section').getBoundingClientRect().bottom).toBeGreaterThan(800);
    expectEdges(find('tbody tr'), { top: 165, bottom: 208 });
    expectEdges(find('thead th:nth-child(2)'), { left: 403, right: 573 });
  });
});

describe('dialogs', () => {
  /** A dialog grows into place. */
  const arrive = () => Promise.all(document.getAnimations().map((animation) => animation.finished));

  it('have the width of the window less a tenth when large', async () => {
    await show('Dialog', 'Stor med felter');
    await arrive();
    expectEdges(page.getByRole('dialog').element(), { left: 64, right: 1216 });
  });

  it.each([
    [['Slet', 'Annuller'], 340],
    [['Gem og fortsæt', 'Forlad siden', 'Bliv her'], 385],
  ])('are as wide as the buttons need when small: %s', async (buttons, width) => {
    await render(
      <TestRoot>
        <kit.Dialog
          isOpen
          onClose={vi.fn()}
          title="Data er ikke gemt"
          size="small"
          isAlert
          footer={
            <kit.Stack direction="row" align="end">
              {buttons.map((label) => (
                <kit.Button key={label} onClick={vi.fn()}>
                  {label}
                </kit.Button>
              ))}
            </kit.Stack>
          }
          texts={{ close: null }}
        />
      </TestRoot>,
    );
    await arrive();
    const box = page.getByRole('alertdialog').element().getBoundingClientRect();
    expect(Math.abs(box.width - width), `is ${box.width} wide`).toBeLessThanOrEqual(TOLERANCE);
    const tops = page
      .getByRole('button')
      .elements()
      .map((it) => it.getBoundingClientRect().top);
    expect(new Set(tops).size).toBe(1);
  });
});

describe('two columns', () => {
  const FIELD = 'input[type="text"]';
  const cards = () =>
    [...document.querySelectorAll('[data-region="section"]')].map((card) =>
      card.getBoundingClientRect(),
    );

  it.each([
    [1024, 652.7],
    [1280, 780.7],
    [1600, 940.7],
  ])('end the first field where they did at %i', async (width, right) => {
    await page.viewport(width, 800);
    await show('Frame', 'Post');
    const field = find(`[data-region="section"] ${FIELD}`).getBoundingClientRect();
    expect(field.left).toBeCloseTo(356, 0);
    expect(Math.abs(field.right - right), `ends at ${field.right}`).toBeLessThan(1);
    await page.viewport(1280, 800);
  });

  it('take the space between them from the second', async () => {
    await show('Columns', 'To kolonner');
    const [first, second] = cards();
    expect(first.width - second.width).toBeCloseTo(25, 0);
  });

  it.each([800, 600])(
    'stay side by side in a window of %i, beside the navigation',
    async (width) => {
      await page.viewport(width, 800);
      await show('Frame', 'Post');
      const [first, second] = cards();
      expect(second.top).toBe(first.top);
      expect(second.left).toBeGreaterThan(first.right);
      await page.viewport(1280, 800);
    },
  );

  it('have the same width on top of each other below 600', async () => {
    await page.viewport(599, 800);
    await show('Columns', 'To kolonner');
    const [first, second] = cards();
    expect(second.top).toBeGreaterThan(first.top);
    expect(second.left).toBe(first.left);
    expect(second.width).toBe(first.width);
    await page.viewport(1280, 800);
  });
});

it('names the web font after Segoe UI', async () => {
  await show('Button', 'Primær');
  const { fontFamily } = getComputedStyle(page.getByRole('button').element());
  expect(fontFamily).toMatch(/^"Segoe UI", "Segoe UI Web \(West European\)"/);
});

describe('pager', () => {
  it('is where it was below a related list', async () => {
    const frame = <kit.Frame {...relatedList} />;
    await render(<TestRoot>{frame}</TestRoot>);
    expectEdges(find('thead'), { left: 355, right: 1256, top: 286, bottom: 330 });
    const middle = (element: Element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      return { x: (left + right) / 2, y: (top + bottom) / 2 };
    };
    const places = ['Første', 'Forrige', 'Næste'].map((name) =>
      middle(page.getByRole('button', { name }).element()),
    );
    for (const { y } of places) expect(Math.abs(y - 390)).toBeLessThanOrEqual(TOLERANCE);
    [1134, 1166, 1240].forEach((x, index) =>
      expect(Math.abs(places[index].x - x), `${places[index].x}`).toBeLessThanOrEqual(TOLERANCE),
    );
    expectEdges(page.getByText('1 - 1 af 1 (0 valgt)').element(), { left: 355 });
  });
});

describe('colours', () => {
  it('are exactly as before', async () => {
    await show('Frame', 'Liste');
    // Away from the rows, where another test may have left the mouse.
    await userEvent.hover(region('topbar'));
    expect(background(region('topbar'))).toBe('#094080');
    expect(background(region('navigation', NAVIGATION))).toBe('#094080');
    expect(background(region('navigation', NAVIGATION_FOOTER))).toBe('#094080');
    expect(background(region('commands'))).toBe('#f8f3f0');
    expect(background(region('section'))).toBe('#f8f3f0');
    expect(background(region('commands').closest('.fui-FluentProvider > div') as Element)).toBe(
      '#f8f3f0',
    );
    expect(background(find('tbody tr:nth-child(1)'))).toBe('#f1ece9');
    expect(hex(getComputedStyle(find('tbody a')).color)).toBe('#0078d4');
  });

  it('show a selected row under the pointer', async () => {
    await show('Frame', 'Liste');
    await userEvent.click(find('tbody tr td:last-child'));
    expect(find('tbody tr').getAttribute('aria-selected')).toBe('true');
    expect(background(find('tbody tr'))).toBe('#d3d0cd');
  });

  it('show the primary action', async () => {
    await render(
      <TestRoot>
        <fluentKit.Button intent="primary" onClick={vi.fn()}>
          Gem
        </fluentKit.Button>
      </TestRoot>,
    );
    expect(background(page.getByRole('button', { name: 'Gem' }).element())).toBe('#4a9c35');
  });
});

describe('column panel', () => {
  const offset = (one: Element, other: Element, side: 'left' | 'right') =>
    one.getBoundingClientRect()[side] - other.getBoundingClientRect()[side];

  const openPanel = async (column: string) => {
    await render(
      <TestRoot>
        <div style={{ paddingLeft: 420 }}>
          {getFixture('Table', 'Dobbeltklik åbner, overskriften åbner panelet').render(kit, () =>
            vi.fn(),
          )}
        </div>
      </TestRoot>,
    );
    const header = page.getByRole('columnheader', { name: column });
    // Found first: an open panel hides the rest of the page from queries by role.
    const headerElement = header.element();
    await header.getByRole('button').click();
    const panel = page.getByRole('dialog', { name: 'Filtrer kolonnen' });
    await expect.element(panel).toBeVisible();
    return [headerElement, panel.element()];
  };

  it('starts at the left of a column in the left half of the window', async () => {
    const [header, panel] = await openPanel('Titel');
    await expect.poll(() => offset(panel, header, 'left')).toBeCloseTo(0, 0);
  });

  it('ends at the right of a column in the right half of the window', async () => {
    const [header, panel] = await openPanel('Forfatter');
    await expect.poll(() => offset(panel, header, 'right')).toBeCloseTo(0, 0);
  });

  it('has fields with square corners, one colour all the way round and 8 pixels inside', async () => {
    await render(
      <TestRoot>
        <kit.Table
          label="Bøger"
          columns={[
            {
              key: 'a',
              label: 'Titel',
              isNumeric: false,
              icon: null,
              sort: null,
              filterHint: null,
            },
          ]}
          rows={[]}
          onSort={null}
          columnPanel={{
            openKey: 'a',
            onOpenChange: vi.fn(),
            buttonLabel: (label) => label,
            title: 'Filter',
            closeLabel: 'Luk',
            content: (
              <>
                <kit.Picker
                  label="Regel"
                  isLabelHidden
                  options={[{ key: 'a', label: 'Indeholder' }]}
                  selectedKey="a"
                  onSelect={vi.fn()}
                />
                <kit.Search label="Tekst" value="" onChange={vi.fn()} />
              </>
            ),
          }}
          selection={null}
          openOn="doubleClick"
          onOpen={vi.fn()}
          onNavigate={vi.fn()}
          isLoading={false}
          loadingLabel="Henter"
          emptyText="Ingen"
          fillsHeight={false}
          pager={null}
        />
      </TestRoot>,
    );
    const panel = page.getByRole('dialog', { name: 'Filter' });
    await expect.element(panel).toBeVisible();
    const picker = panel.getByRole('combobox').element();
    const search = panel.getByRole('searchbox').element();
    expect(getComputedStyle(picker).paddingLeft).toBe('8px');
    expect(getComputedStyle(search).paddingLeft).toBe('8px');
    for (const box of [picker, search].map((field) => field.parentElement as HTMLElement)) {
      const look = getComputedStyle(box);
      expect(look.borderRadius).toBe('2px');
      expect(look.borderTopColor).toBe(look.borderBottomColor);
      const edges = [panel.element(), box].map((element) => element.getBoundingClientRect().left);
      expect(edges[1] - edges[0]).toBeCloseTo(8, 0);
    }
  });
});

describe.each(['content-box', 'border-box'])('rows in an app that uses %s', (boxSizing) => {
  it('have the height they have always had', async () => {
    const style = document.createElement('style');
    style.textContent = `* { box-sizing: ${boxSizing}; }`;
    document.head.prepend(style);
    try {
      await show('Frame', 'Liste');
      await expect.poll(() => document.querySelectorAll('tbody tr').length).toBeGreaterThan(2);
      const height = (selector: string) => find(selector).getBoundingClientRect().height;
      expect(height('thead tr')).toBe(44);
      expect(height('tbody tr')).toBe(43);
    } finally {
      style.remove();
    }
  });
});
