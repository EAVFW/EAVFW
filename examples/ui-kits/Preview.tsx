import { useMemo } from 'react';
import type { ReactNode } from 'react';
import Router, { useRouter } from 'next/router';
import { webDarkTheme, webLightTheme } from '@fluentui/react-components';
import { useUserProfile } from '@eavfw/apps';
import {
  AppFrame,
  classicPreset,
  EavProvider,
  modernPreset,
  RecordForm,
  RecordList,
} from '@eavfw/core';
import type { EavUser } from '@eavfw/core';
import { fluentKit, FluentRoot } from '@eavfw/ui-fluent';
import { KitRoot, shadcnKit } from '@eavfw/ui-shadcn';
import manifest from '../manifest';
import { makeNextNavigation } from './nextNavigation';

const APP_NAME = 'DefaultApp';
const LOGO = { src: '/logo.svg', alt: 'Logo' };

/** What tells the two looks apart. Use the themes the app already registers. */
const SKINS = {
  fluent: {
    kit: fluentKit,
    preset: classicPreset,
    draw: (app: ReactNode) => (
      <FluentRoot theme={webLightTheme} topBarTheme={webDarkTheme}>
        {app}
      </FluentRoot>
    ),
  },
  shadcn: {
    kit: shadcnKit,
    preset: modernPreset,
    draw: (app: ReactNode) => <KitRoot theme="light">{app}</KitRoot>,
  },
};

/** Who is signed in, as `_app.tsx` has read it. */
function useUser(): EavUser | null {
  const profile = useUserProfile();
  return useMemo(() => {
    if (!profile) return null;
    const { name, fullname, email, role } = profile;
    return {
      name: String(name ?? ''),
      fullName: String(fullname ?? ''),
      email: String(email ?? ''),
      roles: role ?? [],
    };
  }, [profile]);
}

/** The same app, from the same manifest, in either UI kit. */
export function Preview() {
  const { isReady, query } = useRouter();
  const user = useUser();
  const skin = query.skin === 'shadcn' ? 'shadcn' : 'fluent';
  // `Router` is the same object on every page, so the navigation is only made once.
  const navigation = useMemo(() => makeNextNavigation(Router, `/preview/${skin}`), [skin]);
  if (!isReady) return null;

  const [entityName, recordId] = (query.path ?? []) as string[];
  const { kit, preset, draw } = SKINS[skin];
  return draw(
    <EavProvider
      manifest={manifest}
      kit={kit}
      preset={preset}
      navigation={navigation}
      appName={APP_NAME}
      area={query.area as string | undefined}
      user={user}
      logo={LOGO}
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
          <RecordList entityName={entityName} viewName={query.view as string | undefined} />
        )}
      </AppFrame>
    </EavProvider>,
  );
}
