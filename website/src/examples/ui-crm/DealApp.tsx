import { useState } from 'react';
import { EavProvider, modernPreset, readManifest } from '@eavfw/core';
import type { EavUser } from '@eavfw/core';
import { EAVClientProvider } from '@eavfw/manifest';

import { makeBrowserNavigation, usePath } from './browserNavigation';
import type { BrowserNavigation } from './browserNavigation';
import { DealForm } from './DealForm';
import { DealList } from './DealList';

interface DealAppProps {
  /** Imported from a file, or fetched. */
  manifestJson: unknown;
  /** Undefined until it is known, and null when nobody is signed in. */
  user: EavUser | null | undefined;
}

/** What the hooks need to know. Draw it once, around the whole app. */
export function DealApp({ manifestJson, user }: DealAppProps) {
  const [manifest] = useState(() => readManifest(manifestJson));
  const [navigation] = useState(() => makeBrowserNavigation('/crm'));
  return (
    <EAVClientProvider baseUrl="/api">
      <EavProvider
        manifest={manifest}
        preset={modernPreset}
        navigation={navigation}
        appName="CRM"
        user={user}
        locale="1033"
      >
        <Page navigation={navigation} />
      </EavProvider>
    </EAVClientProvider>
  );
}

/** `/crm` is the list, `/crm/deal/42` a record and `/crm/deal/new` a new one. */
function Page({ navigation }: { navigation: BrowserNavigation }) {
  const [, id] = usePath(navigation);
  if (!id) return <DealList />;
  return <DealForm key={id} recordId={id === 'new' ? undefined : id} />;
}
