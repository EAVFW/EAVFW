import { useState } from 'react';
import { AppFrame, EavProvider, RecordForm, RecordList } from '@eavfw/core';
import type { EavUser, Preset } from '@eavfw/core';
import { EAVClientProvider } from '@eavfw/manifest';
import type { ManifestDefinition } from '@eavfw/manifest';
import { SWRConfig } from 'swr';

import type { LoadedKit, Theme } from '../kits';
import { useHashNavigation } from './useHashNavigation';

const USER: EavUser = { name: 'Demo Admin', email: 'admin@demo.test', roles: ['Administrator'] };

export interface SampleAppProps {
  loaded: LoadedKit;
  preset: Preset;
  theme: Theme;
  manifest: ManifestDefinition;
  appName: string;
  logo: { src: string; alt: string } | null;
}

/** A whole app: core and a kit, put together as an app would do it. */
export function SampleApp({ loaded, theme, ...app }: SampleAppProps) {
  const { address, navigation } = useHashNavigation();
  const { entityName, recordId, viewName, area } = address;
  const [cache] = useState(() => new Map());
  const { kit, Root } = loaded;
  return (
    <Root theme={theme}>
      <SWRConfig value={{ provider: () => cache }}>
        <EAVClientProvider baseUrl="/api">
          <EavProvider
            {...app}
            kit={kit}
            navigation={navigation}
            user={USER}
            area={area}
            locale="1030"
          >
            <AppFrame>
              {entityName && recordId && (
                <RecordForm
                  entityName={entityName}
                  recordId={recordId === 'new' ? undefined : recordId}
                />
              )}
              {entityName && !recordId && (
                <RecordList entityName={entityName} viewName={viewName} />
              )}
            </AppFrame>
          </EavProvider>
        </EAVClientProvider>
      </SWRConfig>
    </Root>
  );
}
