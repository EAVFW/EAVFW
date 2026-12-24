import type { IRecord } from '@eavfw/manifest';
import { beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { polyManifest } from './fields/testPoly';
import { testAppManifest } from './testAppManifest';
import { makeHold } from './testHold';
import { button, dialog, open, PRESETS, server } from './testPage';

const manifest = { ...testAppManifest, entities: polyManifest.entities };
const heron = { id: 'b1', name: 'Heron' };
const marie = { id: 'b2', name: 'Marie' };
const bodies = () => server.sent('PATCH').map(({ body }) => body);
const saved = page.getByText('Saved', { exact: true });

type Boat = typeof heron;

/** The ways to keep which boat a trip is about, and what is sent for another. */
const STORAGES = [
  {
    name: 'inlineid',
    keep: (boat: Boat) => ({ boatid: boat.id, boat }),
    sent: (id: string) => ({ boatid: id }),
  },
  {
    name: 'betweenid',
    keep: (boat: Boat) => ({ betweenid: 'x1', between: { id: 'x1', boatid: boat.id, boat } }),
    sent: (id: string) => ({ betweenid: id }),
  },
  {
    name: 'splitid',
    keep: (boat: Boat) => ({ tripboatreferences: [{ id: 'y1', boatid: boat.id, boat }] }),
    sent: (id: string) => ({ tripboatreferences: [{ id: 'y1', $type: 'boat', boatid: id }] }),
  },
];

describe.each(STORAGES)('a lookup of several kinds in $name', ({ name, keep, sent }) => {
  const lookup = page.getByRole('combobox', { name, exact: true });
  const openTrip = async () => {
    await open('/trip/t1', { manifest });
    await expect.element(lookup).toHaveValue('Heron');
  };
  const choose = async (boat: string) => {
    await lookup.click();
    await page.getByRole('option', { name: boat }).click();
    await expect.element(lookup).toHaveValue(boat);
  };
  const erase = async () => {
    await lookup.click();
    await lookup.fill('');
    await expect.element(lookup).toHaveValue('');
  };
  const isClosed = () => expect.element(lookup).toHaveAttribute('aria-expanded', 'false');
  const canSave = () => expect.element(button('Save')).not.toHaveAttribute('aria-disabled', 'true');
  const cannotSave = () => expect.element(button('Save')).toHaveAttribute('aria-disabled', 'true');

  beforeEach(() => {
    server.reset({
      Trips: [{ id: 't1', name: 'Out', ...keep(heron) } as IRecord],
      Boats: [heron, marie],
      Crews: [],
    });
    server.override = ({ url }) =>
      url.searchParams.get('$filter')?.includes('Marie') ? { body: { items: [marie] } } : undefined;
  });

  it('is as it was when Escape follows the erasing', async () => {
    await openTrip();
    await erase();
    await canSave();
    await userEvent.keyboard('{Escape}');
    await isClosed();
    await expect.element(lookup).toHaveValue('Heron');
    await cannotSave();
  });

  it('keeps a choice that is not saved yet when Escape follows the erasing', async () => {
    await openTrip();
    await choose('Marie');
    await erase();
    await userEvent.keyboard('{Escape}');
    await expect.element(lookup).toHaveValue('Marie');
    await button('Save').click();
    await expect.poll(bodies).toEqual([sent('b2')]);
  });

  it.each([
    ['typing', 'Marie'],
    ['the arrow down', '{ArrowDown}{ArrowDown}'],
  ])('changes what was there when another is found with %s after erasing', async (_, keys) => {
    await openTrip();
    await erase();
    await expect.element(page.getByRole('option', { name: 'Marie' })).toBeVisible();
    await userEvent.keyboard(keys);
    await expect
      .element(lookup)
      .toHaveAttribute('aria-activedescendant', expect.stringMatching(/-b2$/));
    await userEvent.keyboard('{Enter}');
    await isClosed();
    await expect.element(lookup).toHaveValue('Marie');
    await button('Save').click();
    await expect.poll(bodies).toEqual([sent('b2')]);
  });

  it('is what was sent when it is erased during the save and Escape follows', async () => {
    const { isOver, release } = makeHold();
    server.override = ({ method }) => {
      if (method !== 'PATCH') return undefined;
      return isOver.then(() => {
        Object.assign(server.tables.Trips[0], keep(marie));
        return {};
      });
    };
    await openTrip();
    await choose('Marie');
    await button('Save').click();
    await expect.poll(bodies).toHaveLength(1);
    await erase();
    release();
    await expect.element(saved).toBeVisible();
    await canSave();
    await userEvent.keyboard('{Escape}');
    await expect.element(lookup).toHaveValue('Marie');
    await cannotSave();
  });
});

describe.each(PRESETS)(
  'a new record in a lookup of several kinds with the %s preset',
  (_, preset) => {
    const lookup = page.getByRole('combobox', { name: 'inlineid', exact: true });
    const create = dialog('New boat');

    it('cannot be changed from it is sent until its id is known', async () => {
      const save = makeHold();
      const read = makeHold();
      server.reset({ Trips: [{ id: 't1', name: 'Out' }], Boats: [heron], Crews: [] });
      server.override = ({ method, url }) => {
        if (method === 'PATCH') return save.isOver.then(() => ({}));
        if (bodies().length === 0 || !url.pathname.endsWith('/t1')) return undefined;
        const value = { id: 't1', name: 'Out', boatid: 'b9', boat: { id: 'b9', name: 'Tern' } };
        return read.isOver.then(() => ({ body: { value } }));
      };
      await open('/trip/t1', { preset, manifest });
      await lookup.click();
      await page.getByRole('button', { name: 'New', exact: true }).last().click();
      await create.getByRole('textbox', { name: 'name' }).fill('Tern');
      await create.getByRole('button', { name: 'Save' }).click();
      await expect.element(create).not.toBeInTheDocument();
      await expect.element(lookup).toHaveValue('Tern');
      await expect.element(lookup).not.toHaveAttribute('readonly');

      await button('Save').click();
      await expect.poll(bodies).toEqual([{ boat: { name: 'Tern' } }]);
      await expect.element(lookup).toHaveAttribute('readonly');
      save.release();
      await expect.element(saved).toBeVisible();
      await expect.element(lookup).toHaveAttribute('readonly');
      read.release();
      await expect.element(lookup).not.toHaveAttribute('readonly');
      await expect.element(lookup).toHaveValue('Tern');
    });
  },
);
