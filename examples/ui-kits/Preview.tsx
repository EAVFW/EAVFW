import React from 'react';
import { useRouter } from 'next/router';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { RegisterFeature } from '@eavfw/apps';
import { AppShell, EavProvider, RecordForm, RecordList } from '@eavfw/core';
import type { Navigation } from '@eavfw/core';
import { fluentKit } from '@eavfw/ui-fluent';
import { KitRoot, shadcnKit } from '@eavfw/ui-shadcn';
import manifest from '../manifest';

RegisterFeature('BareLayout', ({ children }: any) => <>{children}</>);

/** The same list and form, from the same manifest, in either UI kit. */
export function Preview() {
  const router = useRouter();
  const { skin, entityName, recordId, ...defaults } = router.query as Record<string, string>;
  const navigation = React.useMemo<Navigation>(() => {
    const base = `/preview/${skin}`;
    return {
      listUrl: (entity) => `${base}/${entity}/`,
      recordUrl: (entity, id) => `${base}/${entity}/${id}/`,
      createUrl: (entity, values) =>
        `${base}/${entity}/new/${values ? `?${new URLSearchParams(values)}` : ''}`,
      navigate: (url, options) => {
        options?.replace ? router.replace(url) : router.push(url);
      },
    };
  }, [skin]);
  if (!router.isReady) return null;

  const page = (
    <EavProvider
      manifest={manifest}
      locale="1030"
      navigation={navigation}
      kit={skin === 'fluent' ? fluentKit : shadcnKit}
    >
      <AppShell appName="DefaultApp" currentEntity={entityName}>
        {recordId ? (
          <RecordForm
            key={recordId}
            entityName={entityName}
            recordId={recordId === 'new' ? undefined : recordId}
            defaults={recordId === 'new' ? defaults : undefined}
          />
        ) : (
          <RecordList key={entityName} entityName={entityName} />
        )}
      </AppShell>
    </EavProvider>
  );
  return skin === 'fluent' ? (
    <FluentProvider theme={webLightTheme}>{page}</FluentProvider>
  ) : (
    <KitRoot theme="light">{page}</KitRoot>
  );
}
