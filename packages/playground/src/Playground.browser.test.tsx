import { beforeEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import type { Show } from './messages';
import { Playground } from './Playground';

const text = { type: 'string' };
const deal = {
  attributes: {
    Name: { ...text, isPrimaryField: true },
    Stage: { type: { type: 'choice', options: { New: 0, Won: 1 } } },
  },
};
const Contact = { attributes: { Name: { ...text, isPrimaryField: true } } };
const send = (message: Partial<Show>) =>
  window.postMessage({ type: 'eavfw:show', address: '#/deal', ...message }, window.location.origin);

beforeEach(async () => {
  window.history.replaceState(null, '', '#');
  const { fetch } = window;
  await render(<Playground />);
  return () => {
    window.fetch = fetch;
    vi.restoreAllMocks();
  };
});

it.each(['fluent', 'shadcn', 'own'])('draws the app of a manifest: %s', async (kit) => {
  send({ manifest: { entities: { Deal: deal } }, kit });
  await expect.element(page.getByText('Fleet renewal', { exact: true }).first()).toBeVisible();
});

it('draws the next manifest, and stays as it is when that one is wrong', async () => {
  send({ manifest: { entities: { Deal: deal } }, kit: 'shadcn' });
  const link = page.getByRole('link', { name: 'Contacts', exact: true });
  await expect.element(page.getByText('Fleet renewal', { exact: true }).first()).toBeVisible();
  send({ manifest: { entities: { Deal: deal, Contact } }, kit: 'shadcn' });
  await expect.element(link).toBeVisible();
  send({ manifest: { entities: {} }, kit: 'shadcn' });
  await expect.element(link).toBeVisible();
});

it('goes to the first list when the entity it shows is gone', async () => {
  send({ manifest: { entities: { Deal: deal, Contact } }, kit: 'shadcn', address: '#/contact' });
  await expect.element(page.getByText('Mikkel Lund', { exact: true }).first()).toBeVisible();
  send({ manifest: { entities: { Deal: deal } }, kit: 'shadcn', address: undefined });
  await expect.element(page.getByText('Fleet renewal', { exact: true }).first()).toBeVisible();
  expect(window.location.hash).toBe('#/deal');
});

it('goes back to the last good app when one cannot be drawn', async () => {
  const report = vi.spyOn(console, 'error').mockImplementation(() => {});
  const name = page.getByText('Fleet renewal', { exact: true }).first();
  send({ manifest: { entities: { Deal: deal } }, kit: 'shadcn' });
  await expect.element(name).toBeVisible();
  send({ manifest: { entities: { Deal: { ...deal, views: { All: null } } } }, kit: 'shadcn' });
  await vi.waitFor(() => expect(report).toHaveBeenCalled());
  await expect.element(name).toBeVisible();
});

it.each(['fluent', 'shadcn'])('changes the theme and stays where it is: %s', async (kit) => {
  send({ manifest: { entities: { Deal: deal } }, kit, address: '#/deal/new' });
  const name = page.getByRole('textbox', { name: 'Name' });
  await name.fill('Half written');
  window.postMessage({ type: 'eavfw:theme', theme: 'dark' }, window.location.origin);
  await vi.waitFor(() => expect(document.documentElement.style.colorScheme).toBe('dark'));
  await expect.element(name).toHaveValue('Half written');
});

it('says which card of the board was not moved', async () => {
  send({ manifest: { entities: { Deal: deal } }, kit: 'own' });
  const stage = page.getByLabelText('Stage of Fleet renewal', { exact: true });
  await expect.element(stage).toBeVisible();
  const { fetch } = window;
  const errors = [{ Error: 'Not yet', AttributeSchemaName: 'Stage' }];
  window.fetch = async (input, init) =>
    init?.method === 'PATCH'
      ? new Response(JSON.stringify({ errors }), { status: 409 })
      : fetch(input, init);
  await stage.selectOptions('Won');
  await expect.element(page.getByRole('alert')).toHaveTextContent('Fleet renewal: Stage: Not yet');
});
