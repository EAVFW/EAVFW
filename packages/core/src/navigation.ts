/** A navigation that has not happened yet. */
export interface NavigationAttempt {
  url: string;
  /** Go there now, without asking again. */
  proceed: () => void;
}

/** How records map to addresses. The app supplies it; the router stays out of the core. */
export interface Navigation {
  homeUrl: string;
  areaUrl: (area: string) => string;
  listUrl: (entityName: string, viewName?: string) => string;
  /** Leave out when the app has no page for them. They then have no place in the navigation. */
  dashboardUrl?: (dashboardName: string) => string;
  /** The first page of another app in the manifest. Leave out when there is one app. */
  appUrl?: (appName: string) => string;
  recordUrl: (entityName: string, recordId: string) => string;
  createUrl: (entityName: string, defaults?: Record<string, string>) => string;
  navigate: (url: string, options?: { replace?: boolean }) => void;
  back: () => void;
  getParam: (name: string) => string | null;
  /**
   * Adds start values to an address of this app that shows an entity, for the next page. Gives the
   * address back when it shows none. Leave out when a record that is saved on the way out should
   * not be filled in on the next page.
   */
  withStartValues?: (
    url: string,
    getValues: (entityName: string) => Record<string, string>,
  ) => string;
  /** Changes the address without leaving the page, so a guard is not asked. */
  setParam: (name: string, value: string) => void;
  /**
   * Called before the page is left, also by the browser's Back button. The handler returns true to
   * hold the navigation; it can call `proceed` later. Returns a function that removes the guard.
   */
  guard: (handler: (attempt: NavigationAttempt) => boolean) => () => void;
}
