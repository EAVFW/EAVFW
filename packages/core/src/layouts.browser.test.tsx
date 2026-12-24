import type { PropsWithChildren } from 'react';
import type { ManifestDefinition } from '@eavfw/manifest';
import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { AppPicker, useAppInfo, useMessages } from './index';
import type { PanelProps } from './index';
import { testAppManifest, twoAreaManifest } from './testAppManifest';
import { button, isAt, navigationLink, open, row } from './testPage';

function WhereAmI() {
  const { show } = useMessages();
  return (
    <>
      <output data-testid="info">{JSON.stringify(useAppInfo())}</output>
      <button onClick={() => show({ key: 'hi', intent: 'info', title: 'Hello', timeout: 5000 })}>
        Greet
      </button>
    </>
  );
}

const info = page.getByTestId('info');
const readInfo = async () => {
  await expect.element(info).toBeVisible();
  return JSON.parse(info.element().textContent ?? '');
};
const menuButton = button('Show or hide navigation');

describe('the layout of a page', () => {
  it('is the whole frame unless the page says otherwise', async () => {
    await open('/task');
    await expect.element(navigationLink('Tasks')).toBeVisible();
    await expect.element(menuButton).toBeVisible();
  });

  it('can be the top bar alone', async () => {
    await open('/', { page: { layout: 'AppPickerLayout', children: <WhereAmI /> } });
    await expect.element(page.getByRole('link', { name: 'Planner' })).toBeVisible();
    await expect.element(info).toBeVisible();
    expect(page.getByRole('navigation').elements()).toEqual([]);
    expect(menuButton.elements()).toEqual([]);
  });

  it('can be nothing, and messages still show', async () => {
    await open('/', { page: { layout: 'EmptyLayout', children: <WhereAmI /> } });
    await expect.element(button('Greet')).toBeVisible();
    expect(page.getByRole('link').elements()).toEqual([]);
    await button('Greet').click();
    await expect.element(page.getByText('Hello')).toBeVisible();
  });

  it('can be one of the app, also in place of one of the core', async () => {
    const Paper = ({ children }: PropsWithChildren) => <article>{children}</article>;
    const extensions = { layouts: { Paper, FormLayout: Paper } };
    const app = await open('/task', { extensions });
    await expect.element(page.getByRole('article').getByText('Task 1')).toBeVisible();
    expect(page.getByRole('navigation').elements()).toEqual([]);
    await app.unmount();
    await open('/task', { extensions, page: { layout: 'Paper' } });
    await expect.element(page.getByRole('article').getByText('Task 1')).toBeVisible();
  });

  it('says so when nobody has it, and still shows the page', async () => {
    await open('/task', { page: { layout: 'Poster' } });
    await expect.element(page.getByText('No control is registered for Poster')).toBeVisible();
    await expect.element(row('Task 1')).toBeVisible();
  });
});

it('shows only that it is loading until it is known who the user is', async () => {
  await open('/task', { isUserKnown: false });
  await expect.element(page.getByText('Loading…')).toBeInTheDocument();
  expect(page.getByRole('main').elements()).toEqual([]);
});

it('offers the apps the user may open', async () => {
  const apps = {
    DefaultApp: { title: 'Planner', roles: { allowed: ['Editor'] } },
    Shop: { title: 'Shop', locale: { '1033': { title: 'The shop' } } },
    Secret: { title: 'Secret', roles: { allowed: ['Owner'] } },
  };
  const manifest = { ...testAppManifest, apps } as ManifestDefinition;
  await open('/', { manifest, page: { layout: 'AppPickerLayout', children: <AppPicker /> } });
  const links = page.getByRole('list', { name: 'Apps' }).getByRole('link');
  await expect.element(links.first()).toBeVisible();
  expect(links.elements().map((link) => link.textContent)).toEqual(['Planner', 'The shop']);
  await links.last().click();
  await isAt('/?app=Shop');
});

describe('a dashboard', () => {
  const Overview = ({ place, settings }: PanelProps) => (
    <>
      <p>{`${place} ${String(settings.displayName)}`}</p>
      <WhereAmI />
    </>
  );
  const sitemap = { app: 'DefaultApp', area: 'Office', group: 'Planning', order: 1 };
  const manifest = {
    ...twoAreaManifest,
    dashboards: { Numbers: { displayName: 'In numbers', control: 'Overview', sitemap } },
  } as ManifestDefinition;
  const extensions = { panels: { Overview } };

  it('has a place in the navigation and a page', async () => {
    await open('/project', { manifest, extensions });
    await navigationLink('In numbers').click();
    await isAt('/dashboards/Numbers');
    await expect.element(page.getByText('dashboard In numbers')).toBeVisible();
    await expect.element(navigationLink('In numbers')).toHaveAttribute('aria-current', 'page');
    expect(button('Back').elements()).toEqual([]);
    expect(await readInfo()).toEqual({
      appName: 'DefaultApp',
      title: 'Planner',
      area: 'Office',
      locale: '1033',
      entityName: null,
      recordId: null,
      viewName: null,
      dashboardName: 'Numbers',
    });
  });

  it('is the first page of its area', async () => {
    const app = await open('/?area=Office', { manifest, extensions });
    await expect.element(page.getByText('dashboard In numbers')).toBeVisible();
    await app.unmount();
    await open('/?area=Office', { manifest: twoAreaManifest });
    await expect.element(page.getByText('No Dashboard Configured')).toBeVisible();
  });

  it('says so when the app does not draw it', async () => {
    await open('/dashboards/Numbers', { manifest });
    await expect.element(page.getByText('No control is registered for Overview')).toBeVisible();
  });
});

it('tells code on the page which record it is on', async () => {
  const { Task } = testAppManifest.entities;
  const tab = { title: 'Info', control: 'WhereAmI' };
  const forms = { Main: { ...Task.forms?.Main, layout: { tabs: { INFO: tab } } } };
  const entities = { ...testAppManifest.entities, Task: { ...Task, forms } };
  const manifest = { ...testAppManifest, entities } as ManifestDefinition;
  await open('/task/t2', { manifest, extensions: { panels: { WhereAmI } } });
  expect(await readInfo()).toMatchObject({ area: 'Work', entityName: 'task', recordId: 't2' });
});
