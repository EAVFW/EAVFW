import type { ManifestDefinition } from '@eavfw/manifest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { KITS } from '../kits';
import { MemoryServer } from './MemoryServer';
import { SampleApp } from './SampleApp';
import { sampleManifest } from './sampleManifest';
import { makeSampleTables } from './sampleTables';

/** The words of the commands follow the preset. */
const WORDS = {
  fluent: { create: 'New', save: 'Save' },
  shadcn: { create: 'Opret', save: 'Gem' },
};

const { Branch } = sampleManifest.entities;

/** The branches have an area of their own. */
const twoAreaManifest = {
  ...sampleManifest,
  entities: {
    ...sampleManifest.entities,
    Branch: { ...Branch, sitemap: { app: 'Library', area: 'Kontor', group: 'Huse', order: 20 } },
  },
} as unknown as ManifestDefinition;

beforeEach(() => {
  vi.stubGlobal('fetch', new MemoryServer(sampleManifest, makeSampleTables()).fetch);
});
afterEach(() => vi.unstubAllGlobals());

const link = (name: string) => page.getByRole('link', { name, exact: true });
const button = (name: string) => page.getByRole('button', { name, exact: true });
const field = (name: string) => page.getByRole('textbox', { name });
const leaveDialog = page.getByRole('alertdialog', { name: 'Data er ikke gemt' });
const isAt = (address: string) => expect.poll(() => window.location.hash).toBe(address);

describe.each(['fluent', 'shadcn'] as const)('a whole app in %s', (key) => {
  const words = WORDS[key];

  async function open(address: string, manifest = sampleManifest): Promise<void> {
    const entry = KITS.find((kit) => kit.key === key);
    if (!entry) throw new Error(`No kit named ${key}`);
    const loaded = await entry.load();
    window.history.pushState(null, '', address);
    await render(
      <SampleApp
        loaded={loaded}
        preset={entry.preset}
        theme="light"
        manifest={manifest}
        appName="Library"
        logo={null}
      />,
    );
  }

  it('goes from the list to a record, its tabs and its related records', async () => {
    await open('#/book');
    await link('Havet bind 1').click();
    await isAt('#/book/book-1');
    await expect.element(field('Navn')).toHaveValue('Havet bind 1');
    await page.getByRole('tab', { name: 'Udlån' }).click();
    await isAt('#/book/book-1?tabName=LOANS');
    await expect.element(link('Udlån 1001')).toBeVisible();
    window.history.back();
    await isAt('#/book');
    await expect.element(link('Fyret bind 2')).toBeVisible();
  });

  it('stays in the chosen area, and follows a page to its own', async () => {
    await open('#/?area=Kontor', twoAreaManifest);
    await link('Afdelinger').click();
    await isAt('#/branch');
    await expect.element(link('Afdelinger')).toHaveAttribute('aria-current', 'page');
    await expect.element(link('Bøger')).not.toBeInTheDocument();
    await link('Biblioteket').click();
    await isAt('#/');
    await expect.element(link('Afdelinger')).toBeVisible();
    await expect.element(link('Bøger')).not.toBeInTheDocument();

    window.location.hash = '#/book';
    await expect.element(link('Bøger')).toBeVisible();
    await expect.element(link('Afdelinger')).not.toBeInTheDocument();
  });

  it('saves a new record and opens it', async () => {
    await open('#/book');
    await button(words.create).click();
    await isAt('#/book/new');
    await field('Navn').fill('Bakken bind 1');
    await button(words.save).click();
    await expect.poll(() => window.location.hash).toMatch(/^#\/book\/[\da-f-]{36}$/);
    await expect.element(page.getByRole('heading', { name: 'Bakken bind 1' })).toBeVisible();
    await expect.element(leaveDialog).not.toBeInTheDocument();
  });

  it('asks before a link leaves unsaved changes', async () => {
    await open('#/book/book-1');
    await field('Navn').fill('Rettet');
    await link('Forfattere').click();
    await leaveDialog.getByRole('button', { name: 'Bliv her' }).click();
    await expect.element(leaveDialog).not.toBeInTheDocument();
    await isAt('#/book/book-1');
    await expect.element(field('Navn')).toHaveValue('Rettet');

    await link('Forfattere').click();
    await leaveDialog.getByRole('button', { name: 'Gem og fortsæt' }).click();
    await isAt('#/author');
    await link('Bøger').click();
    await expect.element(link('Rettet')).toBeVisible();
  });

  it("asks when the browser's Back leaves unsaved changes", async () => {
    await open('#/book');
    await link('Havet bind 1').click();
    await field('Navn').fill('Rettet');
    window.history.back();
    await leaveDialog.getByRole('button', { name: 'Bliv her' }).click();
    await isAt('#/book/book-1');
    await expect.element(field('Navn')).toHaveValue('Rettet');

    window.history.back();
    await leaveDialog.getByRole('button', { name: 'Forlad siden' }).click();
    await isAt('#/book');
    await expect.element(link('Havet bind 1')).toBeVisible();
    await expect.element(leaveDialog).not.toBeInTheDocument();
  });
});
