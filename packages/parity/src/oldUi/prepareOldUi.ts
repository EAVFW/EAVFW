import type { ComponentType } from 'react';
import { createTheme, initializeIcons } from '@fluentui/react';
import { webLightTheme } from '@fluentui/react-components';
import type { ManifestDefinition } from '@eavfw/manifest';

import { startRouter } from './startRouter';
import type { OldApps } from './types/registrations';

export interface OldUiPackages {
  App: ComponentType<{ manifest: ManifestDefinition }>;
  apps: OldApps;
}

/**
 * Next puts these in place when it builds an app, and `@eavfw/forms` reads them.
 * They must be there before the packages are imported.
 */
async function loadPackages() {
  Object.assign(process, { browser: true });
  Object.assign(process.env, { NEXT_PUBLIC_API_BASE_URL: '/api' });
  Object.assign(globalThis, { global: globalThis });
  const apps = await import('@eavfw/apps');
  Object.assign(globalThis, { require: () => apps });
  const { useEAVForm } = await import('@eavfw/forms');
  const { runWorkflow } = await import('@eavfw/utils');
  return { ...apps, useEAVForm, runWorkflow };
}

/** Does what the start files of an app made from the template do. */
export async function prepareOldUi(): Promise<OldUiPackages> {
  const apps = await loadPackages();
  const { RegisterFeature } = apps;
  initializeIcons();
  RegisterFeature('defaultTheme', createTheme({}));
  RegisterFeature('topBarTheme', createTheme({}));
  RegisterFeature('defaultV2Theme', webLightTheme);
  RegisterFeature('topBarV2Theme', webLightTheme);
  RegisterFeature('WizardExpressionsProvider', () => ({}));
  startRouter();
  const { OldApp } = await import('./OldApp');
  return { App: OldApp, apps };
}
