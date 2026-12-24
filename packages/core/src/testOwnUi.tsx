import type { ReactNode } from 'react';
import { EAVClientProvider } from '@eavfw/manifest';
import type { ManifestDefinition } from '@eavfw/manifest';
import { SWRConfig } from 'swr';
import { vi } from 'vitest';
import { render } from 'vitest-browser-react';

import { classicPreset, EavProvider } from './index';
import type { Extensions, Navigation } from './index';

/** The shortest that works for a page that shows one thing. */
const navigation: Navigation = {
  homeUrl: '#',
  areaUrl: (area) => `#area/${area}`,
  listUrl: (entity) => `#${entity}`,
  recordUrl: (entity, id) => `#${entity}/${id}`,
  createUrl: (entity) => `#${entity}/new`,
  navigate: vi.fn(),
  back: vi.fn(),
  getParam: () => null,
  setParam: vi.fn(),
  guard: () => () => undefined,
};

/** Shows components that use the hooks of core and draw everything themselves. */
export const openOwnUi = (
  children: ReactNode,
  manifest: ManifestDefinition,
  extensions: Extensions = {},
  changes: Partial<Navigation> = {},
) =>
  render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <EAVClientProvider baseUrl="/api">
        <EavProvider
          manifest={manifest}
          preset={classicPreset}
          navigation={{ ...navigation, ...changes }}
          appName="DefaultApp"
          user={{ name: 'Test User', email: null, roles: ['Editor'] }}
          extensions={extensions}
        >
          {children}
        </EavProvider>
      </EAVClientProvider>
    </SWRConfig>,
  );
