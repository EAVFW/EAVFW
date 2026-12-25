import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { cleanup, render } from 'vitest-browser-react';
import { fixtures } from '@eavfw/kit-contract';
import type { KitPart } from '@eavfw/core/kit';

import { KitRoot, shadcnKit } from '.';
import '../styles.css';

const parts = Object.keys(fixtures) as KitPart[];
const record = () => () => undefined;

/** The shared suite leaves contrast out, because most kits get their colours from the app. */
describe.each(['light', 'dark'] as const)('text contrast in %s', (theme) => {
  it.each(parts)('%s', async (part) => {
    const faults: string[] = [];
    for (const { name, render: draw } of fixtures[part]) {
      await render(<KitRoot theme={theme}>{draw(shadcnKit, record)}</KitRoot>);
      const { violations } = await axe.run(document.body, { runOnly: ['color-contrast'] });
      const nodes = violations.flatMap((violation) => violation.nodes);
      faults.push(...nodes.map(({ html }) => `${name}: ${html}`));
      await cleanup();
    }
    expect(faults).toEqual([]);
  });
});
