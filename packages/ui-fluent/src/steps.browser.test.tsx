import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { referencePageTheme, referenceTopBarTheme } from '@eavfw/kit-contract';

import { fluentKit as kit } from '.';
import { makeTestRoot } from './testRoot';

const TestRoot = makeTestRoot(referencePageTheme, referenceTopBarTheme);

const showDrawer = (children: ReactNode) =>
  render(
    <TestRoot>
      <kit.Dialog
        isOpen
        onClose={vi.fn()}
        title="Nyt udlån"
        size="large"
        placement="end"
        isAlert={false}
        footer={null}
        texts={{ close: 'Luk' }}
      >
        {children}
      </kit.Dialog>
    </TestRoot>,
  );

const showSteps = () =>
  showDrawer(
    <kit.Steps
      label="Trin"
      items={['Låner', 'Bog', 'Kvittering'].map((title, at) => ({
        key: title,
        title,
        isDone: at < 1,
        isDisabled: at > 1,
      }))}
      currentKey="Bog"
      onSelect={vi.fn()}
      doneLabel="Udført"
    >
      <kit.Section title={null} toolbar={null} fillsHeight={false}>
        <p>Vælg en bog</p>
        <kit.Section title="Bøger" toolbar={null} fillsHeight={false} />
      </kit.Section>
    </kit.Steps>,
  );

const boxOf = (name: string) =>
  page.getByRole('button', { name }).element().getBoundingClientRect();
/** Not that of its box, which grows while it opens. */
const dialogWidth = () => document.querySelector<HTMLElement>('[role="dialog"]')?.offsetWidth;
const content = () => page.getByText('Vælg en bog').element().getBoundingClientRect();

describe('the steps of a wizard', () => {
  it('stand below each other, to the left of what is shown', async () => {
    await page.viewport(1280, 800);
    await showSteps();
    expect(boxOf('Bog').top).toBeGreaterThanOrEqual(boxOf('Låner').bottom);
    expect(boxOf('Kvittering').top).toBeGreaterThanOrEqual(boxOf('Bog').bottom);
    expect(boxOf('Bog').left).toBe(boxOf('Låner').left);
    expect(content().left).toBeGreaterThanOrEqual(boxOf('Kvittering').right);
    expect(content().top).toBeLessThan(boxOf('Låner').bottom);
  });

  it('are not cards, but what is grouped inside them is', async () => {
    await showSteps();
    const shadows = [...document.querySelectorAll('section')].map(
      (section) => getComputedStyle(section).boxShadow !== 'none',
    );
    expect(shadows).toEqual([false, true]);
  });

  it('make its drawer wide, and no other', async () => {
    await page.viewport(1280, 800);
    const { unmount } = await showSteps();
    expect(dialogWidth()).toBe(940);
    await unmount();
    await showDrawer(<p>Ingen trin</p>);
    expect(dialogWidth()).toBe(600);
  });

  it('stand above what is shown on a phone', async () => {
    await page.viewport(390, 800);
    await showSteps();
    expect(dialogWidth()).toBe(390);
    expect(content().top).toBeGreaterThanOrEqual(boxOf('Kvittering').bottom);
  });
});
