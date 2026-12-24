import { afterEach, beforeAll, beforeEach, expect, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { KITS } from '../kits';
import type { KitEntry, LoadedKit } from '../kits';
import { MemoryServer } from './MemoryServer';
import { SampleApp } from './SampleApp';
import { sampleExtensions } from './sampleExtensions';
import { sampleManifest } from './sampleManifest';
import { makeSampleTables } from './sampleTables';

export const link = (name: string) => page.getByRole('link', { name, exact: true });

export const isAt = (address: string) => expect.poll(() => window.location.hash).toBe(address);

/**
 * Call it in a `describe`. Loads the kit before the tests, so no test spends its time on that.
 *
 * @returns Opens the library app at an address.
 */
export function prepareSampleApp(key: 'fluent' | 'shadcn') {
  const { load, preset } = KITS.find((kit) => kit.key === key) as KitEntry;
  let loaded: LoadedKit;
  beforeAll(async () => {
    loaded = await load();
  });
  beforeEach(() => {
    vi.stubGlobal('fetch', new MemoryServer(sampleManifest, makeSampleTables()).fetch);
  });
  afterEach(() => vi.unstubAllGlobals());

  return async (address: string, manifest = sampleManifest): Promise<void> => {
    window.history.pushState(null, '', address);
    await render(
      <SampleApp
        loaded={loaded}
        preset={preset}
        theme="light"
        manifest={manifest}
        appName="Library"
        extensions={sampleExtensions}
        logo={null}
      />,
    );
  };
}
