import { expect } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { Locator } from 'vitest/browser';
import type { KitRegion } from '@eavfw/core/kit';

const PATIENCE = { timeout: 2000 };

export const button = (name: string) => page.getByRole('button', { name, exact: true });

/**
 * Clicks what is there. The click itself has no limit but the test's: it goes through the test
 * runner, which is busy with other files too, so its time says nothing about the kit.
 */
export async function click(
  target: Locator,
  options: { modifiers?: Array<'Shift' | 'Control'> } = {},
) {
  await expect.element(target, { ...PATIENCE }).toBeInTheDocument();
  await target.click(options);
}

export function region(name: KitRegion): HTMLElement {
  const found = document.querySelector<HTMLElement>(`[data-region="${name}"]`);
  if (!found) throw new Error(`Nothing has data-region="${name}"`);
  return found;
}

/** Whether a sighted user can see it; a label kept for screen readers is not drawn. */
export function isDrawn(element: Element): boolean {
  const { width, height } = element.getBoundingClientRect();
  return width > 1 && height > 1 && getComputedStyle(element).visibility === 'visible';
}

/** Waits for what is expected of the element, but not until the whole test runs out of time. */
export const expectElement = (target: Locator | HTMLElement | SVGElement, message: string) =>
  expect.element(target, { ...PATIENCE, message });

/** Waits for the element. A missing one gives this message and not the locator's. */
export const expectFound = (target: Locator, message: string) =>
  expect.poll(() => target.elements().length, { ...PATIENCE, message }).toBeGreaterThan(0);

const isSeen = (element: Element): boolean =>
  isDrawn(element) && element.checkVisibility({ checkOpacity: true });

export const expectVisible = (target: Locator, message: string) =>
  expect.poll(() => target.elements().some(isSeen), { ...PATIENCE, message }).toBe(true);

/** Whether a disabled control says so, in either of the two ways. */
export const isDisabled = (element: Element): boolean =>
  element.matches(':disabled, [aria-disabled="true"]');

/** Clicks also when the control is disabled, where a locator would wait for it to change. */
export const press = (target: Locator): void => {
  target.element().dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
};

/** All that is said about an element, wherever the kit put it. */
export function said(element: Element): string {
  const byId = ['aria-labelledby', 'aria-describedby'].flatMap((name) =>
    (element.getAttribute(name) ?? '').split(' ').map((id) => document.getElementById(id)),
  );
  const inside = [element, ...element.querySelectorAll('*')];
  return [
    element.textContent,
    ...byId.map((other) => other?.textContent),
    ...inside.flatMap((other) =>
      ['aria-label', 'aria-description', 'title'].map((name) => other.getAttribute(name)),
    ),
  ].join(' ');
}

/** A click with Ctrl must reach the browser, so that the link opens in a new tab. */
export function isLeftToBrowser(link: Element, init: MouseEventInit = { ctrlKey: true }): boolean {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true, ...init });
  const outcome = { isLeft: false };
  const stop = (reached: Event) => {
    outcome.isLeft = !reached.defaultPrevented;
    reached.preventDefault();
  };
  window.addEventListener('click', stop, { once: true });
  link.dispatchEvent(event);
  window.removeEventListener('click', stop);
  return outcome.isLeft;
}

/** Chooses in a `<select>` or in a list that opens. */
export async function choose(control: Locator, option: string): Promise<void> {
  await expect.element(control, { ...PATIENCE }).toBeInTheDocument();
  if (control.element() instanceof HTMLSelectElement) {
    await userEvent.selectOptions(control, option);
    return;
  }
  await click(control);
  const name = { name: option, exact: true };
  await click(page.getByRole('option', name).or(page.getByRole('menuitemradio', name)));
}

/** The element that scrolls the given one. */
export function scrollerOf(element: Element): HTMLElement {
  const parent = element.parentElement;
  if (!parent) throw new Error('Nothing scrolls here');
  const scrolls = ['auto', 'scroll'].includes(getComputedStyle(parent).overflowY);
  return scrolls && parent.scrollHeight > parent.clientHeight ? parent : scrollerOf(parent);
}

export const top = (element: Element): number => element.getBoundingClientRect().top;

/** A `Picker` is a `<select>`, a combobox or a button with a menu. */
export const picker = (name: string): Locator =>
  page.getByRole('combobox', { name }).or(page.getByRole('button', { name }));
