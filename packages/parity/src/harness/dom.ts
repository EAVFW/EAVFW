import { vi } from 'vitest';
import { userEvent } from 'vitest/browser';

/** How long to wait for something, in milliseconds. Long, for a machine that is busy. */
export const patience = { step: 10_000, screen: 10_000 };
/** Letters of an icon font. */
const ICONS = /[\uE000-\uF8FF]/g;

const isVisible = (element: Element): boolean =>
  element.checkVisibility({ checkVisibilityCSS: true }) && element.getClientRects().length > 0;

export const findAll = (selector: string, root: ParentNode = document): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>(selector)].filter(isVisible);

export const textOf = (element: Element | null | undefined): string =>
  ((element as HTMLElement | null)?.innerText ?? '').replace(ICONS, '').replace(/\s+/g, ' ').trim();

/** The name a screen reader would read, for a button or a choice with or without a text. */
export const nameOf = (element: Element): string =>
  textOf(element) ||
  element.getAttribute('aria-label') ||
  textOf(document.getElementById(element.getAttribute('aria-labelledby') ?? '')) ||
  (element.getAttribute('title') ?? '');

export const isOff = (element: Element): boolean =>
  element.getAttribute('aria-disabled') === 'true' || element.matches(':disabled');

export const byName = (elements: HTMLElement[], name: string): HTMLElement | undefined =>
  elements.find((element) => nameOf(element) === name);

/** Waits for something to be there. */
export const need = <T>(what: string, find: () => T | null | undefined): Promise<T> =>
  vi.waitFor(
    () => {
      const found = find();
      if (found === null || found === undefined) throw new Error(`There is no ${what}`);
      return found;
    },
    { timeout: patience.step, interval: 20 },
  );

const TARGET = 'parity-target';

/** Returns what takes the mark off again. */
function mark(element: Element): () => void {
  const before = element.getAttribute('data-testid');
  element.setAttribute('data-testid', TARGET);
  return () => {
    if (before === null) element.removeAttribute('data-testid');
    else element.setAttribute('data-testid', before);
  };
}

/**
 * The element is marked while it is used. Otherwise the browser is told where on the page it is,
 * and that can be another place a moment later. One that is drawn anew meanwhile gets the mark, and
 * the browser, which looks for the mark, goes on with that one.
 */
async function withTarget(what: string, find: () => Element | null | undefined, act: Act) {
  const element = await need(what, find);
  let marked = element;
  let unmark = mark(element);
  const observer = new MutationObserver(() => {
    const next = marked.isConnected ? null : find();
    if (!next) return;
    unmark();
    marked = next;
    unmark = mark(next);
  });
  observer.observe(document, { childList: true, subtree: true });
  try {
    await act(element, { timeout: patience.step });
  } finally {
    observer.disconnect();
    unmark();
  }
}

type Act = (element: Element, options: { timeout: number }) => Promise<void>;

export const click = (what: string, find: () => Element | null | undefined): Promise<void> =>
  withTarget(what, find, (element, options) => userEvent.click(element, options));

export const fill = (what: string, find: () => Element | undefined, value: string) =>
  withTarget(what, find, (element, options) => userEvent.fill(element, value, options));

export const pressKeys = (keys: string): Promise<void> => userEvent.keyboard(keys);

export const readFocused = (): string =>
  document.activeElement === document.body ? '' : nameOf(document.activeElement ?? document.body);

/** What an app draws on its own has a name, but no place of its own. */
export const press = (name: string): Promise<void> =>
  click(`button ${name}`, () => byName(findAll('button').reverse(), name));

export const makePressOn =
  (cards: string) =>
  (text: string, name: string): Promise<void> =>
    click(`button ${name} on ${text}`, () => {
      const card = findAll(cards).find((element) => textOf(element).includes(text));
      return card && byName(findAll('button', card), name);
    });
