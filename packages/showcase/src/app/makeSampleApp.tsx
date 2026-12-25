import { lazy } from 'react';

import type { View } from '../address';
import { drawWhenLoaded } from '../Example';
import type { KitEntry } from '../kits';
import { MemoryServer } from './MemoryServer';
import { SampleApp } from './SampleApp';
import { sampleExtensions } from './sampleExtensions';
import { sampleManifest } from './sampleManifest';
import { makeSampleTables } from './sampleTables';

const LOGO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 150"><path fill="#8fa3b8" ' +
    'd="M30 30h50v90H30zM95 30h50v90H95zM160 40l48-14 24 86-48 14z"/></svg>',
)}`;

/** The library app in one kit. Its server lives in this page, and forgets when it is loaded again. */
export function makeSampleApp({ load, preset }: KitEntry, { theme }: View) {
  window.fetch = new MemoryServer(sampleManifest, makeSampleTables()).fetch;
  const Loaded = lazy(async () => {
    const loaded = await load();
    return {
      default: () => (
        <SampleApp
          loaded={loaded}
          preset={preset}
          theme={theme}
          manifest={sampleManifest}
          appName="Library"
          extensions={sampleExtensions}
          logo={{ src: LOGO, alt: 'Biblioteket' }}
        />
      ),
    };
  });
  return drawWhenLoaded(<Loaded />);
}
