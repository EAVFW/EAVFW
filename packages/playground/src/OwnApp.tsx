import { useMemo } from 'react';
import { EAVClientProvider } from '@eavfw/manifest';
import type { ManifestDefinition } from '@eavfw/manifest';
import { EavProvider, modernPreset, useEav } from '@eavfw/core';
import { useHashNavigation } from '@eavfw/showcase/app';

import { OwnBoard } from './samples/OwnBoard';

const USER = { name: 'Demo Admin', email: 'admin@demo.test', roles: ['Administrator'] };

/** An app without a kit. */
export function OwnApp({ manifest, appName }: { manifest: ManifestDefinition; appName: string }) {
  const { navigation } = useHashNavigation();
  return (
    <EAVClientProvider baseUrl="/api">
      <EavProvider
        manifest={manifest}
        preset={modernPreset}
        navigation={navigation}
        appName={appName}
        user={USER}
        locale="1033"
      >
        <FirstBoard />
      </EavProvider>
    </EAVClientProvider>
  );
}

/** The board of the first entity that has a choice to make columns of. */
function FirstBoard() {
  const { model } = useEav();
  const found = useMemo(
    () =>
      model.entities.flatMap((entity) =>
        Object.entries(model.attributes(entity))
          .map(([key, attribute]) => ({ entity, by: model.field(key, attribute) }))
          .filter(({ by }) => by.kind === 'choice'),
      )[0],
    [model],
  );
  if (!found) return <p style={{ padding: 24 }}>Add a choice to an entity to get a board.</p>;
  return <OwnBoard entityName={found.entity.logicalName} by={found.by} />;
}
