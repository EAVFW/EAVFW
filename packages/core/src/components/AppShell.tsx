import { useMemo } from 'react';
import type { PropsWithChildren } from 'react';

import { useEav } from '../EavProvider';
import { buildNavigation } from '../model/listModel';

export interface AppShellProps {
  appName: string;
  currentEntity?: string;
}

/** Navigation from the manifest's sitemap around the current page. */
export function AppShell({ appName, currentEntity, children }: PropsWithChildren<AppShellProps>) {
  const { kit, model, navigation, texts } = useEav();
  const groups = useMemo(() => buildNavigation(model, appName), [model, appName]);
  const app = model.manifest.apps?.[appName] as { title?: string } | undefined;
  return (
    <kit.Shell
      brand={app?.title ?? appName}
      menuLabel={texts.menu}
      onNavigate={navigation.navigate}
      groups={groups.map((group) => ({
        title: group.title,
        items: group.items.map(({ entityName, title }) => ({
          key: entityName,
          title,
          href: navigation.listUrl(entityName),
          isCurrent: entityName === currentEntity?.toLowerCase(),
        })),
      }))}
    >
      {children}
    </kit.Shell>
  );
}
