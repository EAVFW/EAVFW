import { useLayoutEffect, useState } from 'react';
import type { KeyboardEvent, RefObject } from 'react';

import { stepFocus } from './tabStop';

/** The buttons in an element that can be seen. */
const visibleButtons = (element: HTMLElement): HTMLElement[] =>
  [...element.querySelectorAll('button')].filter(
    (button) => getComputedStyle(button).visibility !== 'hidden',
  );

/** Left and Right in a toolbar move between its buttons, round and round. */
export function moveInToolbar(event: KeyboardEvent<HTMLElement>): void {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  // Keys pressed in an open menu arrive here too, through React.
  if (!step || !event.currentTarget.contains(event.target as Node)) return;
  stepFocus(visibleButtons(event.currentTarget), step, true);
}

/** How many of the children of a row are drawn in full. `items` is what the children show. */
export function useFittingCount(row: RefObject<HTMLElement>, items: readonly unknown[]): number {
  const [count, setCount] = useState(items.length);
  useLayoutEffect(() => {
    const element = row.current;
    if (!element) return undefined;
    const measure = () => {
      const { right } = element.getBoundingClientRect();
      const ends = [...element.children].map((child) => child.getBoundingClientRect().right);
      setCount(ends.filter((end) => end <= right + 0.5).length);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [row, items]);
  return count;
}
