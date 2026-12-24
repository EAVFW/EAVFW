import { expect, it } from 'vitest';
import { render } from 'vitest-browser-react';

import { useProgress } from './useProgress';

interface Change {
  isShown: boolean;
  at: number;
}

/** Notes each time the answer changes, and when. */
function makeProbe() {
  const changes: Change[] = [];
  function Probe({ isBusy }: { isBusy: boolean }) {
    const isShown = useProgress(isBusy);
    if (changes.at(-1)?.isShown !== isShown) changes.push({ isShown, at: performance.now() });
    return null;
  }
  return { changes, Probe };
}

const isShownOf = (changes: Change[]) => changes.map((change) => change.isShown);

it('stays long enough to be seen after a fast answer', async () => {
  const { changes, Probe } = makeProbe();
  const { rerender } = await render(<Probe isBusy />);
  await rerender(<Probe isBusy={false} />);
  await expect.poll(() => isShownOf(changes)).toEqual([false, true, false]);
  const [, shown, hidden] = changes;
  expect(hidden.at - shown.at).toBeGreaterThan(480);
});

it('does not blink between two tasks', async () => {
  const { changes, Probe } = makeProbe();
  const { rerender } = await render(<Probe isBusy />);
  await rerender(<Probe isBusy={false} />);
  await rerender(<Probe isBusy />);
  const [, shown] = changes;
  await expect.poll(() => performance.now() - shown.at).toBeGreaterThan(700);
  expect(isShownOf(changes)).toEqual([false, true]);
  await rerender(<Probe isBusy={false} />);
  await expect.poll(() => isShownOf(changes)).toEqual([false, true, false]);
});
