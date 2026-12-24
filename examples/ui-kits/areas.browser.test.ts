import { createElement, useSyncExternalStore } from 'react';
import { AppFrame, classicPreset, EavProvider, RecordList } from '@eavfw/core';
import { htmlKit, HtmlRoot } from '@eavfw/kit-contract';
import { EAVClientProvider } from '@eavfw/manifest';
import Router from 'next/router';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { TestServer } from '../../packages/core/src/testApp';
import { testRecords, twoAreaManifest } from '../../packages/core/src/testAppManifest';
import { makeNextNavigation } from './nextNavigation';
import { startTestRouter } from './startTestRouter';

const HOME = '/preview/fluent/';
const navigation = makeNextNavigation(Router, '/preview/fluent');
const user = { name: 'Test User', email: 'user@app.test', roles: ['Editor'] };

const onMove = (listener: () => void) => {
  Router.events.on('routeChangeComplete', listener);
  return () => Router.events.off('routeChangeComplete', listener);
};

/** The app as `Preview` puts it together, without a session or a theme. */
function App() {
  const address = new URL(
    useSyncExternalStore(onMove, () => Router.asPath),
    'http://localhost',
  );
  const entityName = address.pathname.split('/')[3];
  const list = entityName ? createElement(RecordList, { entityName }) : null;
  const provided = {
    manifest: twoAreaManifest,
    kit: htmlKit,
    preset: classicPreset,
    navigation,
    appName: 'DefaultApp',
    area: address.searchParams.get('area') ?? undefined,
    user,
    logo: null,
  };
  return createElement(
    EAVClientProvider,
    { baseUrl: '/api' },
    createElement(EavProvider, provided, createElement(AppFrame, null, list)),
  );
}

const link = (name: string) => page.getByRole('link', { name, exact: true });
const isAt = (path: string) => expect.poll(() => Router.asPath).toBe(path);

beforeAll(() => startTestRouter(HOME));
beforeEach(() => {
  const server = new TestServer();
  server.reset({ Projects: [testRecords.project('p1', 'Garden')], Tasks: [testRecords.task(1)] });
  vi.stubGlobal('fetch', server.fetch);
});
afterEach(() => vi.unstubAllGlobals());

it('stays in the chosen area, and follows a page to its own', async () => {
  await render(createElement(HtmlRoot, null, createElement(App)));
  await expect.element(link('Tasks')).toBeVisible();

  await page.getByRole('combobox', { name: 'Area' }).selectOptions('Office');
  await isAt(`${HOME}?area=Office`);
  await link('Projects').click();
  await isAt(`${HOME}project/`);
  await expect.element(link('Garden')).toBeVisible();
  await link('Planner').click();
  await isAt(HOME);
  await expect.element(link('Projects')).toBeVisible();
  await expect.element(link('Tasks')).not.toBeInTheDocument();

  await Router.push(`${HOME}task/`);
  await expect.element(link('Tasks')).toBeVisible();
  await expect.element(link('Projects')).not.toBeInTheDocument();
});
