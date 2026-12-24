import type { NavigationAttempt } from '@eavfw/core';
import * as nextRouter from 'next/router';
import { beforeAll, beforeEach, expect, it, vi } from 'vitest';

import { makeNextNavigation } from './nextNavigation';

const Router = nextRouter.default;
/** Exported, but left out of Next's types. */
const { createRouter } = nextRouter as unknown as {
  createRouter: (pathname: string, query: object, address: string, options: object) => void;
};

const PAGE = '/preview/[skin]/[[...path]]';
const LIST = '/preview/fluent/task/';
const RECORD = '/preview/fluent/task/t1/';

const Page = () => null;
const App = Object.assign(() => null, { getInitialProps: () => ({ pageProps: {} }) });
const loaded = { page: Page, mod: { default: Page }, styleSheets: [] };

/** Next's own router, with one page and nothing drawn. */
function startRouter(): void {
  const [pathname, query] = [PAGE, { skin: 'fluent', path: ['task'] }];
  window.history.replaceState(null, '', LIST);
  Object.assign(window, {
    __NEXT_DATA__: { gip: true, page: PAGE, query },
    __BUILD_MANIFEST: { sortedPages: [PAGE] },
  });
  createRouter(pathname, query, LIST, {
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

const isAt = (path: string) =>
  expect
    .poll(() => [window.location.pathname + window.location.search, Router.asPath])
    .toEqual([path, path]);

beforeAll(startRouter);
beforeEach(async () => {
  await Router.push(LIST);
  await isAt(LIST);
});

it('goes to a record and back with the browser', async () => {
  makeNextNavigation(Router, '/preview/fluent').navigate(RECORD);
  await isAt(RECORD);
  expect(Router.query).toEqual({ skin: 'fluent', path: ['task', 't1'] });
  window.history.back();
  await isAt(LIST);
});

it('writes and reads what a new record starts with', async () => {
  const navigation = makeNextNavigation(Router, '/preview/fluent');
  navigation.navigate(navigation.createUrl('task', { name: 'A & B' }));
  await isAt('/preview/fluent/task/new/?name=A+%26+B');
  expect(navigation.getParam('name')).toBe('A & B');
});

it('changes a value in the address without asking or adding a step', async () => {
  const navigation = makeNextNavigation(Router, '/preview/fluent');
  const guard = vi.fn(() => true);
  navigation.navigate(RECORD);
  await isAt(RECORD);
  navigation.guard(guard);
  const steps = window.history.length;
  navigation.setParam('tabName', 'MORE');
  await isAt(`${RECORD}?tabName=MORE`);
  expect(window.history.length).toBe(steps);
  expect(guard).not.toHaveBeenCalled();
});

it('holds a move until the user lets it go on', async () => {
  const navigation = makeNextNavigation(Router, '/preview/fluent');
  const attempts: NavigationAttempt[] = [];
  const release = navigation.guard((attempt) => attempts.push(attempt) > 0);
  navigation.navigate(RECORD);
  expect(attempts[0].url).toBe(RECORD);
  await isAt(LIST);
  attempts[0].proceed();
  await isAt(RECORD);
  release();
  navigation.navigate(LIST);
  await isAt(LIST);
});

it("holds the browser's Back, as often as it is pressed, until the user lets it go on", async () => {
  const navigation = makeNextNavigation(Router, '/preview/fluent');
  navigation.navigate(RECORD);
  await isAt(RECORD);
  const attempts: NavigationAttempt[] = [];
  navigation.guard((attempt) => attempts.push(attempt) > 0);

  for (const presses of [1, 2]) {
    window.history.back();
    await expect.poll(() => attempts.length).toBe(presses);
    expect(attempts[presses - 1].url).toBe(LIST);
    await isAt(RECORD);
  }

  attempts[1].proceed();
  await isAt(LIST);
  expect(attempts).toHaveLength(2);

  window.history.forward();
  await expect.poll(() => attempts.length).toBe(3);
  attempts[2].proceed();
  await isAt(RECORD);
  expect(Router.query).toEqual({ skin: 'fluent', path: ['task', 't1'] });
});
