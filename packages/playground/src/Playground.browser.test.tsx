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
  const Contact = { attributes: { Name: { ...text, isPrimaryField: true } } };
  send({ manifest: { entities: { Deal: deal, Contact } }, kit: 'shadcn' });
  await expect.element(link).toBeVisible();
  send({ manifest: { entities: {} }, kit: 'shadcn' });
  await expect.element(link).toBeVisible();
});
