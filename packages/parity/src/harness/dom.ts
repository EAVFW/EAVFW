import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';

const STEP = { timeout: 1500, interval: 20 };
/** Letters of an icon font. */
const ICONS = /[\uE000-\uF8FF]/g;

export const isVisible = (element: Element): boolean =>
  element.checkVisibility({ checkVisibilityCSS: true }) && element.getClientRects().length > 0;

export const findAll = (selector: string, root: ParentNode = document): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>(selector)].filter(isVisible);

export const textOf = (element: Element | null | undefined): string =>
  ((element as HTMLElement | null)?.innerText ?? '').replace(ICONS, '').replace(/\s+/g, ' ').trim();

/** The name a screen reader would read, for a button with or without a text. */
export const nameOf = (element: Element): string =>
  textOf(element) || element.getAttribute('aria-label') || '';

export const isOff = (element: Element): boolean =>
  element.getAttribute('aria-disabled') === 'true' || element.matches(':disabled');

export const byName = (elements: HTMLElement[], name: string): HTMLElement | undefined =>
  elements.find((element) => nameOf(element) === name);

/** Waits for something to be there. */
export const need = <T>(what: string, find: () => T | null | undefined): Promise<T> =>
  vi.waitFor(() => {
    const found = find();
    if (found === null || found === undefined) throw new Error(`There is no ${what}`);
    return found;
  }, STEP);

export async function click(what: string, find: () => Element | null | undefined): Promise<void> {
  await userEvent.click(await need(what, find), { timeout: STEP.timeout });
}

export async function fill(what: string, find: () => Element | undefined, value: string) {
  await userEvent.fill(await need(what, find), value, { timeout: STEP.timeout });
}
