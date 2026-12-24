import { expect, vi } from 'vitest';

import type { Difference, DifferenceName } from './differences';
import type { RecordingServer, SentRequest } from './recordingServer';
import type { Part, RunningUi, Screen, Steps, UiKey } from './Ui';

const WAIT = { timeout: 2000, interval: 25 };
/** Long enough for a UI to do something it should not have done. */
const STAYS_MS = 60;

/** Someone in front of one of the UIs: the steps, and what they expect to find. */
export interface User extends Steps {
  /**
   * Waits until a part of the screen is as expected, and checks that it stays so.
   *
   * @param expected - What `@eavfw/apps` shows.
   * @param difference - What the new UI shows instead, when that is on purpose.
   */
  sees: <P extends Part>(
    part: P,
    expected: Screen[P],
    difference?: Difference<Screen[P]>,
  ) => Promise<void>;
  /** The changes sent to the server since the last time. */
  sends: (expected: SentRequest[], difference?: Difference<SentRequest[]>) => Promise<void>;
  /** Filter, order and page of the rows last asked for. */
  reads: (collection: string, expected: string, difference?: Difference<string>) => Promise<void>;
  /** Steps that only the new UI needs. */
  inNewUi: (name: DifferenceName, steps: () => Promise<void>) => Promise<void>;
}

export function makeUser(key: UiKey, ui: RunningUi, server: RecordingServer): User {
  const isOld = key === 'old';

  async function expectToStay<T>(
    what: string,
    read: () => T,
    expected: T,
    difference: Difference<T> | undefined,
  ): Promise<void> {
    if (difference) {
      expect(difference.instead, `${difference.name} is no difference`).not.toEqual(expected);
    }
    const wanted = difference && !isOld ? difference.instead : expected;
    const check = () => {
      if (server.isBusy) throw new Error('The server is still working');
      expect(read(), what).toEqual(wanted);
    };
    await vi.waitFor(check, WAIT);
    const end = performance.now() + STAYS_MS;
    await vi.waitFor(() => expect(performance.now()).toBeGreaterThan(end), WAIT);
    await vi.waitFor(check, WAIT);
  }

  const readPart = <P extends Part>(part: P): Screen[P] => {
    const found = ui.read[part]();
    return typeof found === 'string' ? (server.withKnownIds(found) as Screen[P]) : found;
  };

  return {
    ...ui.steps,
    sees: (part, expected, difference) =>
      expectToStay(part, () => readPart(part), expected, difference),
    sends: async (expected, difference) => {
      await expectToStay('requests', () => server.changesSoFar, expected, difference);
      server.takeChanges();
    },
    reads: (collection, expected, difference) =>
      expectToStay(
        `rows asked for in ${collection}`,
        () => server.getLastRead(collection),
        expected,
        difference,
      ),
    inNewUi: async (_, steps) => {
      if (!isOld) await steps();
    },
  };
}
