import { createContext, useContext, useMemo } from 'react';

import { useEav } from '../EavProvider';
import type { SessionState } from '../session';
import { useSessionValue } from '../useSession';

/** What the page shows. */
export interface PageInfo {
  /** Logical name. Null on the start page and on a dashboard. */
  entityName: string | null;
  recordId: string | null;
  viewName: string | null;
  /** Key in the manifest. Left out on other pages. */
  dashboardName?: string;
}

/** Set around a page, because the session hears of a new page only after it is drawn. */
export const PageInfoContext = createContext<PageInfo | null>(null);

export interface AppInfo extends PageInfo {
  /** Key of the app in the manifest. */
  appName: string;
  title: string;
  area: string | null;
  /** Windows LCID as used in the manifest, e.g. `1030`. */
  locale: string;
}

const entityNameOf = ({ page }: SessionState) => page?.entityName ?? null;
const recordIdOf = ({ page }: SessionState) => page?.recordId ?? null;
const viewNameOf = ({ page }: SessionState) => page?.viewName ?? null;
const dashboardNameOf = ({ page }: SessionState) => page?.dashboardName;
const areaOf = ({ area }: SessionState) => area;

/**
 * Which app, area and page is shown.
 *
 * @example
 * ```ts
 * const { appName, entityName, recordId } = useAppInfo();
 * ```
 */
export function useAppInfo(): AppInfo {
  const { model, appName, area } = useEav();
  const own = useContext(PageInfoContext);
  const lastArea = useSessionValue(areaOf);
  const shownEntity = useSessionValue(entityNameOf);
  const shownRecord = useSessionValue(recordIdOf);
  const shownView = useSessionValue(viewNameOf);
  const shownDashboard = useSessionValue(dashboardNameOf);
  const { entityName, recordId, viewName, dashboardName } = own ?? {
    entityName: shownEntity,
    recordId: shownRecord,
    viewName: shownView,
    dashboardName: shownDashboard,
  };
  return useMemo(
    () => ({
      appName,
      title: model.manifest.apps?.[appName]?.title ?? appName,
      area: area ?? lastArea,
      locale: model.locale,
      entityName,
      recordId,
      viewName,
      dashboardName,
    }),
    [model, appName, area, lastArea, entityName, recordId, viewName, dashboardName],
  );
}
