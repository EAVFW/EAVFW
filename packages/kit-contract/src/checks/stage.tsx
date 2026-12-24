import axe from 'axe-core';
import { vi } from 'vitest';
import { cleanup, render } from 'vitest-browser-react';
import { page } from 'vitest/browser';
import type { KitPart } from '@eavfw/core/kit';

import { getFixture } from '../fixtures';
import type { Fixture, KitUnderTest } from '../types';
import { watchWords } from './words';

export interface Stage extends Pick<KitUnderTest, 'narrowTable'> {
  /** Draws one of the part's own fixtures. */
  show: (fixtureName: string) => Promise<void>;
  draw: (draw: Fixture['render']) => Promise<void>;
  /** The arguments of every call to a callback so far. */
  callsTo: (name: string) => unknown[][];
}

export interface Check {
  name: string;
  run: (stage: Stage) => Promise<void>;
}

export const WIDE = [1280, 800] as const;
export const NARROW = [390, 800] as const;

/** Runs one check on one kit. After it, no word may be the kit's own and nothing may be logged. */
export async function runCheck(
  { kit, Root, narrowTable }: KitUnderTest,
  part: KitPart,
  check: Check,
) {
  const words = watchWords(kit);
  const calls: Array<{ name: string; args: unknown[] }> = [];
  const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const record =
    (name: string) =>
    (...args: unknown[]) => {
      calls.push({ name, args });
    };
  const draw = async (drawFixture: Fixture['render']) => {
    await cleanup();
    await render(<Root>{drawFixture(words.kit, record)}</Root>);
  };
  try {
    await check.run({
      narrowTable,
      draw,
      show: (name) => draw(getFixture(part, name).render),
      callsTo: (name) => calls.filter((call) => call.name === name).map((call) => call.args),
    });
    expectNone('words that are not in the props', words.findStray());
    expectNone(
      'console errors',
      errors.mock.calls.map((args) => args.map(String).join(' ')),
    );
  } finally {
    errors.mockRestore();
    await cleanup();
    await page.viewport(...WIDE);
  }
}

/** Contrast is left out: the colours come from the theme an app gives the kit's root. */
export async function expectAccessible(): Promise<void> {
  const { violations } = await axe.run(document.body, {
    rules: { 'color-contrast': { enabled: false } },
  });
  const serious = violations.filter(({ impact }) => impact === 'serious' || impact === 'critical');
  expectNone(
    'accessibility faults',
    serious.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.html).join(' ')}`),
  );
}

function expectNone(what: string, found: string[]): void {
  if (found.length > 0) throw new Error(`${what}: ${found.join('\n')}`);
}
