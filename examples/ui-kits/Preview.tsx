import { useMemo } from 'react';
import type { ReactNode } from 'react';
import Router, { useRouter } from 'next/router';
import { webDarkTheme, webLightTheme } from '@fluentui/react-components';
import { useUserProfile } from '@eavfw/apps';
import { classicPreset, EavPage, EavProvider, modernPreset } from '@eavfw/core';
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
      // More than one when several parts of the sign-in name it.
      email: String([email].flat()[0] ?? ''),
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

  const [place, name] = (query.path ?? []) as string[];
  const isDashboard = place === 'dashboards';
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
      <EavPage
        entityName={isDashboard ? undefined : place}
        recordId={isDashboard ? undefined : name}
        dashboardName={isDashboard ? name : undefined}
        viewName={query.view as string | undefined}
      />
    </EavProvider>,
  );
}
