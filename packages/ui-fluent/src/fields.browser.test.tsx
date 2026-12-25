import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import type { KitPart } from '@eavfw/core/kit';
import { getFixture, referencePageTheme, referenceTopBarTheme } from '@eavfw/kit-contract';

import { fluentKit } from '.';
import { makeTestRoot } from './testRoot';

const TestRoot = makeTestRoot(referencePageTheme, referenceTopBarTheme);

const show = (part: KitPart, name: string) =>
  render(<TestRoot>{getFixture(part, name).render(fluentKit, () => vi.fn())}</TestRoot>);

function find(selector: string): Element {
  const element = document.querySelector(selector);
  if (!element) throw new Error(`Nothing matches ${selector}`);
  return element;
}

const boxOf = (selector: string) => find(selector).getBoundingClientRect();

describe('a yes or no', () => {
  it('has a box of 20 px where the field starts, and the label right after', async () => {
    await show('BooleanField', 'Slået fra');
    const field = boxOf('.fui-Checkbox');
    const box = boxOf('.fui-Checkbox__indicator');
    expect(field.height).toBe(24);
    expect([box.left - field.left, box.width, box.height]).toEqual([0, 20, 20]);
    expect(boxOf('.fui-Checkbox__label').left).toBe(box.right);
  });

  it.each(['Slået fra', 'Udfyldt'])('has a label in the colour of the text: %s', async (name) => {
    await show('BooleanField', name);
    const colour = getComputedStyle(find('.fui-Checkbox__label')).color;
    expect(colour).toBe(getComputedStyle(find('.fui-FluentProvider')).color);
  });
});

describe('a lookup', () => {
  it.each([
    ['Udfyldt', 1],
    ['Tom', 0],
  ])('has either an arrow or a button that clears it: %s', async (name, buttons) => {
    await show('LookupField', name);
    expect(document.querySelectorAll('.fui-Input__contentAfter svg')).toHaveLength(1);
    expect(page.getByRole('button', { name: 'Ryd' }).elements()).toHaveLength(buttons);
  });
});

describe('a description', () => {
  const text = page.getByText('Se bagsiden af bogen.');

  it('opens when the keyboard gets to it, from its icon and to the right', async () => {
    await show('TextField', 'Med hjælp');
    await userEvent.keyboard('{Tab}');
    await expect.element(page.getByRole('button', { name: 'Om feltet' })).toHaveFocus();
    await expect.element(text).toBeVisible();
    await expect
      .poll(() => Math.abs(boxOf('.fui-PopoverSurface').left - boxOf('.fui-Button').left))
      .toBeLessThanOrEqual(4);
    await userEvent.keyboard('{Tab}');
    await expect.element(text).not.toBeInTheDocument();
  });

  it('has an icon in the colour of the brand, 8 px from the label', async () => {
    await show('TextField', 'Med hjælp');
    expect(boxOf('.fui-Button svg').left - boxOf('label').right).toBeCloseTo(8, 0);
    expect(getComputedStyle(find('.fui-Button svg')).color).toBe('rgb(74, 156, 53)');
  });
});
