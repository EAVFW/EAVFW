import type { ComponentType } from 'react';
import { createTheme, initializeIcons } from '@fluentui/react';
import { webLightTheme } from '@fluentui/react-components';
import type { ManifestDefinition } from '@eavfw/manifest';

import { startRouter } from './startRouter';

/**
 * Next puts these in place when it builds an app, and `@eavfw/forms` reads them.
 * They must be there before the packages are imported.
 */
async function loadPackages() {
  Object.assign(process, { browser: true });
  Object.assign(globalThis, { global: globalThis });
  const apps = await import('@eavfw/apps');
  Object.assign(globalThis, { require: () => apps });
  return apps;
}

/** Does what the start files of an app made from the template do. */
export async function prepareOldUi(): Promise<ComponentType<{ manifest: ManifestDefinition }>> {
  const { RegisterFeature } = await loadPackages();
  initializeIcons();
  RegisterFeature('defaultTheme', createTheme({}));
  RegisterFeature('topBarTheme', createTheme({}));
  RegisterFeature('defaultV2Theme', webLightTheme);
  RegisterFeature('topBarV2Theme', webLightTheme);
  RegisterFeature('WizardExpressionsProvider', () => ({}));
  startRouter();
  return (await import('./OldApp')).OldApp;
}
