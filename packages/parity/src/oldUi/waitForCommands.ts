import { expect, vi } from 'vitest';

import { patience } from '../harness/dom';
import { getCommands } from './readScreen';

const DRAW_AGAIN = 'parity:draw-again';
const DRAW_AGAIN_MS = 1500;

/**
 * On a busy machine the command bar can be done measuring its first, empty set of commands after
 * it was given the real ones. It then stays empty until the app is drawn again.
 */
export async function waitForCommands(): Promise<void> {
  let next = performance.now() + DRAW_AGAIN_MS;
  const check = () => {
    const isShown = getCommands().length > 0;
    if (!isShown && performance.now() > next) {
      next += DRAW_AGAIN_MS;
      window.dispatchEvent(new Event(DRAW_AGAIN));
    }
    expect(isShown).toBe(true);
  };
  await vi.waitFor(check, { timeout: patience.step, interval: 20 });
}

/** @returns Stops listening. */
export function onDrawAgain(draw: () => void): () => void {
  window.addEventListener(DRAW_AGAIN, draw);
  return () => window.removeEventListener(DRAW_AGAIN, draw);
}
