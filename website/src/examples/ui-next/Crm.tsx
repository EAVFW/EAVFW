import { useMemo } from 'react';
import Router, { useRouter } from 'next/router';
import { webDarkTheme, webLightTheme } from '@fluentui/react-components';
import { classicPreset, EavPage, EavProvider } from '@eavfw/core';
import type { EavProviderProps } from '@eavfw/core';
import { EAVClientProvider } from '@eavfw/manifest';
import { fluentKit, FluentRoot } from '@eavfw/ui-fluent';

import { makeNextNavigation } from './nextNavigation';

type CrmProps = Pick<EavProviderProps, 'manifest' | 'user'>;

/** `/crm/deal` is a list and `/crm/deal/42` a record. */
export function Crm({ manifest, user }: CrmProps) {
  const { isReady, query } = useRouter();
  const navigation = useMemo(() => makeNextNavigation(Router, '/crm'), []);
  if (!isReady) return null;

  const [entityName, recordId] = (query.path ?? []) as string[];
  return (
    <FluentRoot theme={webLightTheme} topBarTheme={webDarkTheme}>
      <EAVClientProvider baseUrl="/api">
        <EavProvider
          manifest={manifest}
          kit={fluentKit}
          preset={classicPreset}
          navigation={navigation}
          appName="CRM"
          user={user}
          locale="1033"
          logo={null}
        >
          <EavPage
            entityName={entityName}
            recordId={recordId}
            viewName={query.view as string | undefined}
          />
        </EavProvider>
      </EAVClientProvider>
    </FluentRoot>
  );
}
