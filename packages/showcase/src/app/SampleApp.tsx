import { useMemo, useState } from 'react';
import { AppPicker, EavPage, EavProvider } from '@eavfw/core';
import type { Extensions, EavUser, Preset } from '@eavfw/core';
import { EAVClientProvider } from '@eavfw/manifest';
import type { ManifestDefinition } from '@eavfw/manifest';
import { SWRConfig } from 'swr';

import type { LoadedKit, Theme } from '../kits';
import { useHashNavigation } from './useHashNavigation';

const USER: Omit<EavUser, 'roles'> = { name: 'Demo Admin', email: 'admin@demo.test' };
const ROLES = ['Administrator'];

export interface SampleAppProps {
  loaded: LoadedKit;
  preset: Preset;
  theme: Theme;
  manifest: ManifestDefinition;
  appName: string;
  logo: { src: string; alt: string } | null;
  roles?: string[];
  extensions?: Extensions;
  locale?: string;
}

/** A whole app: core and a kit, put together as an app would do it. */
export function SampleApp({
  loaded,
  theme,
  roles = ROLES,
  locale = '1030',
  ...app
}: SampleAppProps) {
  const { address, navigation } = useHashNavigation();
  const { area, ...page } = address;
  const [cache] = useState(() => new Map());
  const user = useMemo(() => ({ ...USER, roles }), [roles]);
  const { kit, Root } = loaded;
  return (
    <Root theme={theme}>
      <SWRConfig value={{ provider: () => cache }}>
        <EAVClientProvider baseUrl="/api">
          <EavProvider
            {...app}
            kit={kit}
            navigation={navigation}
            user={user}
            area={area}
            locale={locale}
          >
            {page.entityName === 'apps' ? (
              <EavPage layout="AppPickerLayout">
                <AppPicker />
              </EavPage>
            ) : (
              <EavPage {...page} />
            )}
          </EavProvider>
        </EAVClientProvider>
      </SWRConfig>
    </Root>
  );
}
