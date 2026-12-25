import { afterEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { link, prepareSampleApp } from './testPage';

const button = (name: string) => page.getByRole('button', { name, exact: true });

describe.each(['fluent', 'shadcn'] as const)('the pages of an app in %s', (key) => {
  const open = prepareSampleApp(key);

  afterEach(() => page.viewport(1280, 800));

  it('has a dashboard in the navigation', async () => {
    await open('#/loan');
    await link('I dag').click();
    await expect.element(page.getByText('10 er ikke afleveret til tiden')).toBeVisible();
  });

  it('lets the user choose an app', async () => {
    await open('#/apps');
    await expect.element(page.getByRole('main').getByRole('link')).toHaveTextContent('Biblioteket');
    await expect.element(link('Udlån')).not.toBeInTheDocument();
  });

  it('shows a list as cards on a phone', async () => {
    await page.viewport(390, 800);
    await open('#/loan');
    const card = page.getByRole('main').getByRole('listitem').filter({ hasText: 'Udlån 1027' });
    await expect.element(card.getByRole('link', { name: 'Udlån 1027' })).toBeVisible();
    await expect.element(card.getByText('Status:')).toBeVisible();
  });

  it('saves an author together with a new book', async () => {
    await open('#/author/new');
    await page.getByRole('textbox', { name: 'Navn' }).fill('Lise Bæk');
    await page.getByRole('button', { name: key === 'fluent' ? 'New Bog' : 'Opret bog' }).click();
    const form = page.getByRole('dialog');
    await form.getByRole('textbox', { name: 'Navn' }).fill('Kysten');
    await form.getByRole('button', { name: /^(Save|Gem)$/ }).click();
    await expect.element(page.getByText('Kysten')).toBeVisible();
    await button(key === 'fluent' ? 'Save' : 'Gem').click();
    await expect.element(link('Kysten')).toBeVisible();
  });

  it('opens a wizard from a list, which asks for more than fields of the entity', async () => {
    await open('#/event');
    await button('Planlæg').click();
    const wizard = page.getByRole('dialog', { name: 'Planlæg arrangement' });
    await wizard.getByRole('textbox', { name: 'Antal' }).fill('12');
    await expect.element(wizard.getByRole('textbox', { name: 'Antal' })).toHaveValue('12');
  });
});
