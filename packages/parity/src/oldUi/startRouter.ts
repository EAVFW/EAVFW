import * as nextRouter from 'next/router';

/** Exported, but left out of Next's types. */
const { createRouter } = nextRouter as unknown as {
  createRouter: (pathname: string, query: object, address: string, options: object) => void;
};

const HOME = '/apps/[appname]';
const AREA = `${HOME}/areas/[area]`;
const LIST = `${AREA}/entities/[entityName]`;
/** The pages of an app made from the template. */
const PAGES = [
  '/',
  HOME,
  AREA,
  LIST,
  `${LIST}/views/[view]`,
  `${LIST}/forms/[formname]`,
  `${LIST}/records/[recordId]/forms/[formname]`,
];

const Page = () => null;
const App = Object.assign(() => null, { getInitialProps: () => ({ pageProps: {} }) });
const loaded = { page: Page, mod: { default: Page }, styleSheets: [] };

/** Next's own router with the pages above. `OldApp` draws what belongs to the address. */
export function startRouter(): void {
  Object.assign(window, {
    __NEXT_DATA__: { gip: true, page: '/', query: {} },
    __BUILD_MANIFEST: { sortedPages: PAGES },
  });
  createRouter('/', {}, '/', {
    initialProps: {},
    pageLoader: {
      getPageList: async () => PAGES,
      getMiddleware: async () => undefined,
      getDataHref: () => '',
      loadPage: async () => loaded,
    },
    App,
    Component: Page,
    wrapApp: () => null,
    err: undefined,
    subscription: async () => undefined,
    isFallback: false,
    isPreview: false,
  });
}
