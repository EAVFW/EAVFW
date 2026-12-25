import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { getFixture, referencePageTheme, referenceTopBarTheme } from '@eavfw/kit-contract';

import { fluentKit as kit } from '.';
import { makeTestRoot } from './testRoot';

const TestRoot = makeTestRoot(referencePageTheme, referenceTopBarTheme);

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
