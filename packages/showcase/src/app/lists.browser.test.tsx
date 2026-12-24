import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { isAt, link, prepareSampleApp } from './testSampleApp';

/** The words of the commands follow the preset. */
const WORDS = {
  fluent: { create: 'New Udlån', remove: 'Delete' },
  shadcn: { create: 'Opret udlån', remove: 'Slet' },
};

const row = (name: string) => page.getByRole('row').filter({ hasText: name });

describe.each(['fluent', 'shadcn'] as const)('the lists of an app in %s', (key) => {
  const words = WORDS[key];
  const open = prepareSampleApp(key);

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
