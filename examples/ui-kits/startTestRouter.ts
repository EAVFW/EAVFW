import * as nextRouter from 'next/router';

/** Exported, but left out of Next's types. */
const { createRouter } = nextRouter as unknown as {
  createRouter: (pathname: string, query: object, address: string, options: object) => void;
};

const PAGE = '/preview/[skin]/[[...path]]';

const Page = () => null;
const App = Object.assign(() => null, { getInitialProps: () => ({ pageProps: {} }) });
const loaded = { page: Page, mod: { default: Page }, styleSheets: [] };

/** Next's own router, with one page and nothing drawn. */
export function startTestRouter(address: string): void {
  const [pathname, query] = [PAGE, { skin: 'fluent', path: ['task'] }];
  window.history.replaceState(null, '', address);
  Object.assign(window, {
    __NEXT_DATA__: { gip: true, page: PAGE, query },
    __BUILD_MANIFEST: { sortedPages: [PAGE] },
  });
  createRouter(pathname, query, address, {
    initialProps: {},
    pageLoader: {
      getPageList: async () => [PAGE],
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
