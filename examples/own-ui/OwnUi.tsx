import { useEffect, useMemo, useState } from 'react';
import { classicPreset, EavProvider, readUser } from '@eavfw/core';
import type { EavUser, Extensions } from '@eavfw/core';
import { EAVClientProvider } from '@eavfw/manifest';

import { AddHourCommand } from './AddHourCommand';
import { makeBrowserNavigation } from './browserNavigation';
import { makeManifest } from './manifest';
import { TaskApp } from './TaskApp';

/** Code of the app, by the names the manifest uses. */
const extensions: Extensions = { commands: { addHour: AddHourCommand } };

/** Undefined until it is known, and null when nobody is signed in. */
function useSignedInUser(): EavUser | null | undefined {
  const [user, setUser] = useState<EavUser | null>();
  useEffect(() => {
    fetch('/.auth/me', { credentials: 'include' })
      .then(async (response) => (response.ok ? readUser(await response.json()) : null))
      .catch(() => null)
      .then(setUser);
  }, []);
  return user;
}

interface OwnUiProps {
  /** The manifest as the server has it, imported from a file or fetched. */
  manifestJson: unknown;
  /** Where the app is, e.g. `/crm`. */
  base?: string;
}

/** Everything around the app. Draw it once. */
export function OwnUi({ manifestJson, base }: OwnUiProps) {
  const user = useSignedInUser();
  const [navigation] = useState(() => makeBrowserNavigation(base));
  const manifest = useMemo(() => makeManifest(manifestJson), [manifestJson]);
  return (
    <EAVClientProvider baseUrl="/api">
      <EavProvider
        manifest={manifest}
        preset={classicPreset}
        navigation={navigation}
        appName="DefaultApp"
        user={user}
        locale="1033"
        extensions={extensions}
      >
        {user === null ? (
          <p role="alert">You are not signed in.</p>
        ) : (
          <TaskApp navigation={navigation} />
        )}
      </EavProvider>
    </EAVClientProvider>
  );
}
