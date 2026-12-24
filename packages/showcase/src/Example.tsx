import { Component, lazy, Suspense } from 'react';
import type { ReactNode } from 'react';
import { getFixture } from '@eavfw/kit-contract';

import type { View } from './address';
import { sendCall } from './calls';
import type { KitEntry } from './kits';

/** One fixture drawn by one kit. */
export function makeExample(entry: KitEntry, { part, fixture, theme }: View) {
  const Drawn = lazy(async () => {
    const { kit, Root } = await entry.load();
    const drawing = getFixture(part, fixture).render(kit, (name) => (...args) => {
      sendCall(entry.title, name, args);
    });
    return {
      default: () => (
        <Root theme={theme}>
          {part === 'Frame' ? drawing : <div style={{ padding: 24 }}>{drawing}</div>}
        </Root>
      ),
    };
  });
  return drawWhenLoaded(<Drawn />);
}

export const drawWhenLoaded = (drawing: ReactNode) => (
  <Fallback>
    <Suspense fallback={null}>{drawing}</Suspense>
  </Fallback>
);

/** A part that fails says so in its own pane, and the other kits still draw. */
class Fallback extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    const { error } = this.state;
    return error ? <p role="alert">Kunne ikke tegnes: {error.message}</p> : this.props.children;
  }
}
