import { useMemo } from 'react';

import { useEav } from '../EavProvider';
import { entriesOf, localize } from '../model/EntityModel';
import { isAllowed } from '../model/roles';
import type { RoleRule } from '../model/roles';

export interface AppLink {
  /** Key of the app in the manifest. */
  key: string;
  title: string;
  href: string;
}

/** The apps in the manifest that the user may open. */
export function useApps(): AppLink[] {
  const { model, user, navigation } = useEav();
  return useMemo(
    () =>
      entriesOf(model.manifest.apps)
        .filter(([, { roles }]) => isAllowed(roles as RoleRule | undefined, user))
        .map(([key, app]) => ({
          key,
          title: localize(app, 'title', model.locale) ?? key,
          href: navigation.appUrl?.(key) ?? navigation.homeUrl,
        })),
    [model, user, navigation],
  );
}
