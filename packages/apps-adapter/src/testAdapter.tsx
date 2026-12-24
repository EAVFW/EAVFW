import type { ManifestDefinition } from '@eavfw/manifest';
import { FluentRoot, fluentKit } from '@eavfw/ui-fluent';
import { webLightTheme } from '@fluentui/react-components';
import { render } from 'vitest-browser-react';

import { mergeExtensions } from '../../core/src';
import type { Extensions } from '../../core/src';
import { classicPreset } from '../../core/src/preset';
import { TestApp } from '../../core/src/testApp';

export type OldApps = typeof import('@eavfw/apps');
export type OldForms = typeof import('@eavfw/forms');

/** Loads the adapter and what the app registers. It takes long, so do it outside the tests. */
export async function loadAdapter(register: (apps: OldApps, forms: OldForms) => void) {
  // In place before the packages are imported, as Next puts them there when it builds an app.
  Object.assign(process, { browser: true });
  Object.assign(globalThis, { global: globalThis });
  const apps = await import('@eavfw/apps');
  Object.assign(globalThis, { require: () => apps });
  register(apps, await import('@eavfw/forms'));
  const { adaptRegistrations } = await import('./index');
  return adaptRegistrations;
}

/** Opens a page of core with what the app has registered, and what it has written anew. */
export const openApp = (
  start: string,
  manifest: ManifestDefinition,
  adapted: Extensions,
  ours: Extensions = {},
) =>
  render(
    <FluentRoot theme={webLightTheme} topBarTheme={webLightTheme}>
      <TestApp
        start={start}
        kit={fluentKit}
        preset={classicPreset}
        manifest={manifest}
        logo={null}
        extensions={mergeExtensions(adapted, ours)}
        renderAddress={(address) => <output data-testid="address">{address}</output>}
      />
    </FluentRoot>,
  );
