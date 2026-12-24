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
  fluent: { create: 'New Udlån', remove: 'Delete' },
  shadcn: { create: 'Opret udlån', remove: 'Slet' },
};

beforeEach(() => {
  vi.stubGlobal('fetch', new MemoryServer(sampleManifest, makeSampleTables()).fetch);
});
afterEach(() => vi.unstubAllGlobals());

const link = (name: string) => page.getByRole('link', { name, exact: true });
const row = (name: string) => page.getByRole('row').filter({ hasText: name });
const isAt = (address: string) => expect.poll(() => window.location.hash).toBe(address);

describe.each(['fluent', 'shadcn'] as const)('the lists of an app in %s', (key) => {
  const words = WORDS[key];

  async function open(address: string): Promise<void> {
    const entry = KITS.find((kit) => kit.key === key);
    if (!entry) throw new Error(`No kit named ${key}`);
    const loaded = await entry.load();
    window.history.pushState(null, '', address);
    await render(
      <SampleApp
        loaded={loaded}
        preset={entry.preset}
        theme="light"
        manifest={sampleManifest}
        appName="Library"
        logo={null}
      />,
    );
  }

  it('hides the command the lookup of a related list hides', async () => {
    await open('#/book/book-1?tabName=LOANS');
    await expect.element(link('Udlån 1001')).toBeVisible();
    await expect.element(page.getByRole('button', { name: words.create })).toBeVisible();
    const tab = page.getByRole('tabpanel');
    await expect.element(tab.getByRole('button', { name: words.remove })).not.toBeInTheDocument();
  });

  it('shows why a record cannot be deleted', async () => {
    await open('#/borrower');
    await row('Mikkel Lund').getByRole('checkbox').click();
    await page.getByRole('button', { name: words.remove, exact: true }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Slet' }).click();
    await expect.element(page.getByText(/Bruges stadig af 10 andre/)).toBeVisible();
    await expect.element(link('Mikkel Lund')).toBeVisible();
  });

  it('names what a list without a view leaves out', async () => {
    await open('#/branch');
    await expect.element(link('Havnen')).toBeVisible();
    await expect.element(page.getByRole('main').getByText(/Position/)).toBeVisible();
  });

  it('shows an audio book as the book it also is, and names the list it leaves out', async () => {
    await open('#/audiobook');
    await link('Havet bind 1').click();
    await isAt('#/audiobook/book-1');
    await expect.element(page.getByRole('textbox', { name: 'Navn' })).toHaveValue('Havet bind 1');
    await expect.element(page.getByRole('textbox', { name: 'Indlæser' })).toHaveValue('Sofie Dahl');
    await expect.element(page.getByText('Reservationer: split')).toBeVisible();
    await page.getByRole('tab', { name: 'Udlån' }).click();
    await expect.element(link('Udlån 1001')).toBeVisible();
  });

  it('opens a view of its own from the navigation, without anything to select', async () => {
    await open('#/loan');
    await link('Gebyrer').click();
    await isAt('#/loan?view=Fees');
    await expect.element(link('Gebyrer')).toHaveAttribute('aria-current', 'page');
    await expect.element(link('Udlån 1001')).toBeVisible();
    await expect.poll(() => page.getByRole('checkbox').elements()).toEqual([]);
    await link('Udlån 1001').click();
    await isAt('#/loan/loan-1');
  });

  it('opens a record without a name', async () => {
    await open('#/shelf');
    await link('<ingen navn>').click();
    await isAt('#/shelf/shelf-2');
  });
});
