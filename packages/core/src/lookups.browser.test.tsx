import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { makeHold } from './testHold';
import { button, dialog, open, PRESETS, server, textbox } from './testPage';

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

  it('is cleared and closed with Enter when its text was erased', async () => {
    await openLookup();
    await lookup.fill('');
    await userEvent.keyboard('{Enter}');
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

  it('is cleared as soon as its text is erased, until something is typed', async () => {
    await openLookup();
    await lookup.fill('');
    await expect.element(button('Save')).not.toHaveAttribute('aria-disabled', 'true');
    await userEvent.keyboard('Nowhere');
    await expect.element(button('Save')).toHaveAttribute('aria-disabled', 'true');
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

it('keeps a new record that is not saved yet when Escape follows the erasing', async () => {
  await open('/task/t1');
  await lookup.click();
  await page.getByRole('tabpanel').getByRole('button', { name: 'New' }).click();
  await dialog('New Project').getByRole('textbox', { name: 'Name' }).fill('Shed');
  await dialog('New Project').getByRole('button', { name: 'Save' }).click();
  await expect.element(lookup).toHaveValue('Shed');
  await lookup.click();
  await lookup.fill('');
  await userEvent.keyboard('{Escape}');
  await expect.element(lookup).toHaveValue('Shed');
  await button('Save').click();
  await expect
    .poll(() => server.sent('PATCH')[0]?.body)
    .toMatchObject({
      project: { name: 'Shed' },
    });
});

describe.each(PRESETS)('searching in a lookup with the %s preset', (_, preset) => {
  it('chooses with Enter only from what was found for the text', async () => {
    const { isOver, release } = makeHold();
    const answer = { body: { items: [{ id: 'p2', name: 'House' }] } };
    server.override = ({ url }) =>
      url.searchParams.get('$filter')?.includes('House') ? isOver.then(() => answer) : undefined;
    await open('/task/new?name=Paint', { preset });
    await lookup.click();
    await expect.element(page.getByRole('option', { name: 'Garden' })).toBeVisible();

    await userEvent.keyboard('House{Enter}');
    await expect.element(lookup).toHaveValue('House');
    await expect.element(lookup).toHaveAttribute('aria-expanded', 'true');
    await expect.poll(() => server.lists('Projects').at(-1)?.get('$filter')).toContain('House');
    const list = page.getByRole('listbox', { name: 'Project Id' });
    expect(list.getByRole('option').elements()).toEqual([]);

    release();
    await expect.element(page.getByRole('option', { name: 'House' })).toBeVisible();
    await userEvent.keyboard('{Enter}');
    await button('Save').click();
    await expect.poll(() => server.sent('POST')[0]?.body).toMatchObject({ projectid: 'p2' });
  });
});
