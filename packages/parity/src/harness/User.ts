import { expect, vi } from 'vitest';

import { patience, textOf } from './dom';
import type { Difference, DifferenceName } from './differences';
import type { RecordingServer, SentRequest } from './recordingServer';
import type { Part, RunningUi, Screen, Steps, UiKey } from './Ui';

/** Long enough for a UI to do something it should not have done. */
const STAYS_MS = 60;

const waitFor = () => ({ timeout: patience.screen, interval: 25 });

/** Someone in front of one of the UIs: the steps, and what they expect to find. */
export interface User extends Omit<Steps, 'answer' | 'fill' | 'press'> {
  /** Presses a button in the open dialog. */
  answer: (button: string, difference?: Difference<string>) => Promise<void>;
  /** Presses a button on the page or in the open dialog, e.g. one the app has drawn. */
  press: (name: string, difference?: Difference<string>) => Promise<void>;
  /** Types in a field, in the open dialog if there is one. */
  fill: (label: string, value: string, difference?: Difference<string>) => Promise<void>;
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
  /** Finds a text anywhere on the screen. */
  seesText: (text: string, difference?: Difference<string>) => Promise<void>;
  seesNoText: (text: string) => Promise<void>;
  /** Whether a text is anywhere on the screen, when that is where the two differ. */
  shows: (text: string, expected: boolean, difference: Difference<boolean>) => Promise<void>;
  /**
   * The requests that changed something since the last time. The body of a changed record is what
   * differs from the record on the server.
   */
  sends: (expected: SentRequest[], difference?: Difference<SentRequest[]>) => Promise<void>;
  /** What the last workflow that was started got as its payload. */
  workflowGets: (payload: object) => Promise<void>;
  /** Waits until the page knows how the last workflow went. `@eavfw/apps` asks every 5 seconds. */
  workflowEnds: () => Promise<void>;
  /** Whether the last save sent values along that nobody had changed. */
  sendsUnchanged: (expected: boolean, difference?: Difference<boolean>) => Promise<void>;
  /** Filter, order and page of the rows last asked for. */
  reads: (collection: string, expected: string, difference?: Difference<string>) => Promise<void>;
  /** Steps that only the new UI needs. */
  inNewUi: (name: DifferenceName, steps: () => Promise<void>) => Promise<void>;
}

const screenHas = (text: string): boolean => textOf(document.body).includes(text);

export function makeUser(key: UiKey, ui: RunningUi, server: RecordingServer): User {
  const isOld = key === 'old';
  const pick = <T>(expected: T, difference: Difference<T> | undefined): T =>
    difference && !isOld ? difference.instead : expected;

  async function expectToStay<T>(
    what: string,
    read: () => T,
    expected: T,
    difference: Difference<T> | undefined,
  ): Promise<void> {
    if (difference) {
      expect(difference.instead, `${difference.name} is no difference`).not.toEqual(expected);
    }
    const wanted = pick(expected, difference);
    const check = () => {
      if (server.isBusy) throw new Error('The server is still working');
      expect(read(), what).toEqual(wanted);
    };
    await vi.waitFor(check, waitFor());
    const end = performance.now() + STAYS_MS;
    await vi.waitFor(() => expect(performance.now()).toBeGreaterThan(end), waitFor());
    await vi.waitFor(check, waitFor());
  }

  const readPart = <P extends Part>(part: P): Screen[P] => {
    const found = ui.read[part]();
    return typeof found === 'string' ? (server.withKnownIds(found) as Screen[P]) : found;
  };

  return {
    ...ui.steps,
    answer: (button, difference) => ui.steps.answer(pick(button, difference)),
    press: (name, difference) => ui.steps.press(pick(name, difference)),
    fill: (label, value, difference) => ui.steps.fill(label, pick(value, difference)),
    sees: (part, expected, difference) =>
      expectToStay(part, () => readPart(part), expected, difference),
    seesText: async (text, difference) => {
      const wanted = pick(text, difference);
      await expectToStay(`text ${wanted}`, () => screenHas(wanted), true, undefined);
    },
    seesNoText: (text) => expectToStay(`text ${text}`, () => screenHas(text), false, undefined),
    shows: (text, expected, difference) =>
      expectToStay(`text ${text}`, () => screenHas(text), expected, difference),
    sends: async (expected, difference) => {
      await expectToStay('requests', () => server.changesSoFar, expected, difference);
      server.takeChanges();
    },
    workflowGets: (payload) =>
      expectToStay('payload of the workflow', () => server.workflowPayload, payload, undefined),
    workflowEnds: () =>
      expectToStay('end of the workflow', () => server.hasToldWorkflowResult, true, undefined),
    sendsUnchanged: (expected, difference) =>
      expectToStay('unchanged values', () => server.sentUnchanged, expected, difference),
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
