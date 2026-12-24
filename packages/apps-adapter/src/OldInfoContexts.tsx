import { useMemo } from 'react';
import type { ContextType, PropsWithChildren } from 'react';
import { AppContext, AppInfoContext, AppNavigationContext, ModelDrivenApp } from '@eavfw/apps';
import { useAppInfo, useEav } from '@eavfw/core';
import type { ManifestDefinition } from '@eavfw/manifest';

const models = new WeakMap<ManifestDefinition, Map<string, ModelDrivenApp>>();

/** One for each manifest and language, since it is slow to make and every old component needs it. */
function getOldModel(manifest: ManifestDefinition, locale: string): ModelDrivenApp {
  const byLocale = models.get(manifest) ?? new Map<string, ModelDrivenApp>();
  const model = byLocale.get(locale) ?? new ModelDrivenApp(manifest, locale);
  models.set(manifest, byLocale.set(locale, model));
  return model;
}

const NAVIGATION = { toggleNav: () => undefined };

/** Answers `useModelDrivenApp`, `useEAVApp` and `useAppInfo` for a component written for them. */
export function OldInfoContexts({ children }: PropsWithChildren) {
  const { model } = useEav();
  const { appName, title, area, locale, entityName, recordId } = useAppInfo();
  const app = useMemo<ContextType<typeof AppContext>>(
    () => [
      { model: getOldModel(model.manifest, locale), isModelDrivenNavigationOpen: true },
      NAVIGATION,
    ],
    [model, locale],
  );
  const info = useMemo(() => ({ title }), [title]);
  const place = useMemo(
    () => ({
      currentAppName: appName,
      currentAreaName: area ?? '',
      currentEntityName: entityName ?? '',
      currentRecordId: recordId ?? '',
    }),
    [appName, area, entityName, recordId],
  );
  return (
    <AppContext.Provider value={app}>
      <AppNavigationContext.Provider value={place}>
        <AppInfoContext.Provider value={info}>{children}</AppInfoContext.Provider>
      </AppNavigationContext.Provider>
    </AppContext.Provider>
  );
}
