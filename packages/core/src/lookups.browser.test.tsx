import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { button, open, PRESETS, server, textbox } from './testPage';

const lookup = page.getByRole('combobox', { name: 'Project Id' });

describe.each(PRESETS)('a lookup that is left with the %s preset', (_, preset) => {
  const openLookup = async () => {
    await open('/task/t1', { preset });
    await expect.element(lookup).toHaveValue('Garden');
    await lookup.click();
    await expect.element(page.getByRole('option', { name: 'House' })).toBeVisible();
  };
  const isUnchanged = async () => {
    await expect.element(lookup).toHaveAttribute('aria-expanded', 'false');
    await expect.element(lookup).toHaveValue('Garden');
    await expect.element(button('Save')).toHaveAttribute('aria-disabled', 'true');
  };

  it('is cleared when its text was erased', async () => {
    await openLookup();
    await lookup.fill('');
    await textbox('Notes').click();
    await expect.element(lookup).toHaveAttribute('aria-expanded', 'false');
    await expect.element(lookup).toHaveValue('');
    await button('Save').click();
    await expect.poll(() => server.sent('PATCH').at(-1)?.body).toEqual({ projectid: null });
  });

  it('keeps its choice when nothing was typed', async () => {
    await openLookup();
    await textbox('Notes').click();
    await isUnchanged();
  });

  it('keeps its choice when the text matches nothing', async () => {
    await openLookup();
    await lookup.fill('Nowhere');
    await textbox('Notes').click();
    await isUnchanged();
  });

  it('keeps its choice when Escape follows the erasing', async () => {
    await openLookup();
    await lookup.fill('');
    await userEvent.keyboard('{Escape}');
    await isUnchanged();
  });
});
