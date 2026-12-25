import { useEffect, useState } from 'react';
import {
  EAVApp,
  FormLayout,
  ModelDrivenApp,
  RootLayout,
  useAppInfo,
  useModelDrivenApp,
  UserProvider,
} from '@eavfw/apps';
import type { ManifestDefinition } from '@eavfw/manifest';
import { RouterBasedAppContextProvider } from '@eavfw/next';
import { RouterContext } from 'next/dist/shared/lib/router-context.shared-runtime';
import Router, { makePublicRouterInstance, useRouter } from 'next/router';
import type { NextRouter } from 'next/router';
import { mutate } from 'swr';

import { ignoreHeldNavigation, onPageLoad } from './onPageLoad';
import { ListPage, NewRecordPage, RecordPage } from './pages';
import { onDrawAgain } from './waitForCommands';

function Page() {
  const { asPath, query } = useRouter();
  const key = asPath.split('?')[0];
  if (query.recordId) return <RecordPage key={key} />;
  if (query.formname) return <NewRecordPage key={key} />;
  return query.entityName ? <ListPage key={key} /> : null;
}

function Layout() {
  const app = useModelDrivenApp();
  const { title } = useAppInfo();
  const { pathname } = useRouter();
  return (
    <RootLayout key={pathname}>
      <FormLayout {...app._data} title={title}>
        <Page />
      </FormLayout>
    </RootLayout>
  );
}

/**
 * A browser that loads a page has fetched nothing. The app keeps what it fetches outside React, and
 * fetches again through the same place, so that is emptied and not replaced.
 */
function useEmptyCache(): boolean {
  const [isEmpty, setIsEmpty] = useState(false);
  useEffect(() => {
    void mutate(() => true, undefined).then(() => setIsEmpty(true));
  }, []);
  return isEmpty;
}

/** What `_app.tsx` of an app made from the template puts around its pages. */
function App({ manifest }: { manifest: ManifestDefinition }) {
  const [model] = useState(() => new ModelDrivenApp(structuredClone(manifest)));
  const isEmpty = useEmptyCache();
  if (!isEmpty) return null;
  return (
    <EAVApp model={model} baseUrl="/api">
      <RouterBasedAppContextProvider>
        <UserProvider authorize>
          <Layout />
        </UserProvider>
      </RouterBasedAppContextProvider>
    </EAVApp>
  );
}

const readRouter = (): NextRouter => makePublicRouterInstance(Router.router);

/** The app in a browser. It starts from scratch when the page is loaded again. */
export function OldApp({ manifest }: { manifest: ManifestDefinition }) {
  const [router, setRouter] = useState(readRouter);
  const [loads, setLoads] = useState(0);
  useEffect(() => {
    const update = () => setRouter(readRouter());
    Router.events.on('routeChangeComplete', update);
    const stop = onDrawAgain(update);
    return () => {
      Router.events.off('routeChangeComplete', update);
      stop();
    };
  }, []);
  useEffect(
    () =>
      onPageLoad((address) => {
        void Router.push(address).then(() => setLoads((count) => count + 1));
      }),
    [],
  );
  useEffect(ignoreHeldNavigation, []);
  return (
    <RouterContext.Provider value={router}>
      <App key={loads} manifest={manifest} />
    </RouterContext.Provider>
  );
}
