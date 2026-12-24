import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { cleanup } from 'vitest-browser-react';

import { manifest } from '../app/manifest';
import { makeTables } from '../app/tables';
import { makeNewUi } from '../newUi/NewUi';
import { makeOldUi } from '../oldUi/OldUi';
import { patience } from './dom';
import { RecordingServer } from './recordingServer';
import type { AppSetup, Driver } from './Ui';
import { makeUser } from './User';
import type { User } from './User';

type Kit = 'fluent' | 'shadcn';

export const BOTH_KITS: readonly Kit[] = ['fluent', 'shadcn'];

/** Something a user does, written once and done in every UI. */
export interface Scenario {
  name: string;
  /** What the app needs beyond the workshop in `app/`. */
  setup?: Partial<AppSetup>;
  /**
   * Kits that cannot do it yet. The scenario must then fail in them; when it passes, it says so,
   * and the kit is taken off the list.
   */
  waiting?: readonly Kit[];
  /** Width of the window, for a scenario on a phone. */
  width?: number;
  run: (user: User) => Promise<void>;
}

const SIZE = { width: 1280, height: 800 };

const LIMIT_MS = 40_000;
/** What is expected to be missing is not waited long for. */
const HASTE: typeof patience = { step: 600, screen: 600 };

/** Mistakes in a scenario or a driver, as opposed to something missing on the screen. */
const isMistake = (error: unknown) => error instanceof TypeError || error instanceof ReferenceError;

/** A UI taken off the page in the middle of a save cannot show what was saved. */
async function letFinish(server: RecordingServer): Promise<void> {
  const check = () => expect(server.isBusy).toBe(false);
  await vi.waitFor(check, { timeout: 2000 }).catch(() => undefined);
}

async function runIn(driver: Driver, { setup, run, width = SIZE.width }: Scenario): Promise<void> {
  if (window.innerWidth !== width) await page.viewport(width, SIZE.height);
  const app: AppSetup = {
    manifest,
    tables: makeTables(),
    roles: ['Administrator'],
    workflows: {},
    extensions: {},
    inOldUi: () => undefined,
    ...setup,
  };
  const { tables, ...rest } = app;
  const server = new RecordingServer({ ...rest, tables: structuredClone(tables) });
  vi.stubGlobal('fetch', server.fetch);
  const user = makeUser(driver.key, driver.start(app), server);
  try {
    await run(user);
    await user.sends([]);
  } finally {
    await letFinish(server);
  }
}

/** @returns Why it does not work yet. */
async function expectToFail(driver: Driver, scenario: Scenario): Promise<string> {
  const usual = { ...patience };
  Object.assign(patience, HASTE);
  const error = await runIn(driver, scenario)
    .then(
      () => null,
      (reason: unknown) => reason,
    )
    .finally(() => Object.assign(patience, usual));
  if (isMistake(error)) throw error;
  expect(error, `Works now: take ${driver.key} off "waiting" in "${scenario.name}"`).not.toBeNull();
  return `Waiting: ${(error as Error).message}`;
}

const QUIET = [
  'debug',
  'error',
  'groupCollapsed',
  'groupEnd',
  'info',
  'log',
  'time',
  'timeEnd',
  'warn',
];

/** Runs each scenario in `@eavfw/apps` and in both kits. */
export function describeParity(scenarios: Scenario[]): void {
  const drivers = [makeOldUi(), ...BOTH_KITS.map(makeNewUi)];
  describe.each(drivers)('$key', (driver) => {
    beforeAll(() => driver.load(), 60_000);
    beforeEach(() => {
      for (const name of QUIET)
        vi.spyOn(console, name as 'log').mockImplementation(() => undefined);
    });
    afterEach(async () => {
      await cleanup();
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    });

    it.each(scenarios)(
      '$name',
      async (scenario) => {
        const isWaiting = scenario.waiting?.some((kit) => kit === driver.key);
        if (!isWaiting) await runIn(driver, scenario);
        else await expectToFail(driver, scenario);
      },
      LIMIT_MS,
    );
  });
}
