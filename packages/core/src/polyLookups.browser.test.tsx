import type { IRecord } from '@eavfw/manifest';
import { beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { useCurrentRecord } from './hooks';
import type { CurrentRecord } from './hooks';
import { polyManifest } from './fields/testPoly';
import { testAppManifest, withEntities } from './testAppManifest';
import { makeHold } from './testHold';
import { button, dialog, open, PRESETS, server } from './testPage';

const manifest = { ...testAppManifest, entities: polyManifest.entities };
const place = { tab: 'GENERAL', column: 'FIRST', section: 'A' };
const layout = {
  tabs: { GENERAL: { title: 'General', columns: { FIRST: { sections: { A: {} } } } } },
};
const columns = { Name: place, Inline: place, Between: place, Split: place };
/** With code of the app beside the fields. */
const withCode = withEntities(
  { Trip: { forms: { Main: { type: 'Main', layout, columns, ribbon: { code: {} } } } } },
  manifest,
);
const heron = { id: 'b1', name: 'Heron' };
const marie = { id: 'b2', name: 'Marie' };
const bodies = () => server.sent('PATCH').map(({ body }) => body);
const saved = page.getByText('Saved', { exact: true });

type Boat = typeof heron;

/** The ways to keep which boat a trip is about, and what is sent for another or the first. */
const STORAGES = [
  {
    name: 'inlineid',
    keep: (boat: Boat) => ({ boatid: boat.id, boat }),
    sent: (id: string) => ({ boatid: id }),
    anew: (id: string) => ({ boatid: id }),
  },
  {
    name: 'betweenid',
    keep: (boat: Boat) => ({ betweenid: 'x1', between: { id: 'x1', boatid: boat.id, boat } }),
    sent: (id: string) => ({ betweenid: id }),
    anew: (id: string) => ({ betweenid: id }),
  },
  {
    name: 'splitid',
    keep: (boat: Boat) => ({ tripboatreferences: [{ id: 'y1', boatid: boat.id, boat }] }),
    sent: (id: string) => ({ tripboatreferences: [{ id: 'y1', $type: 'boat', boatid: id }] }),
    anew: (id: string) => ({ tripboatreferences: [{ $type: 'boat', boatid: id }] }),
  },
];

describe.each(STORAGES)('a lookup of several kinds in $name', ({ name, keep, sent, anew }) => {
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

  it('keeps a choice like the last saved one when Escape follows the erasing', async () => {
    server.override = ({ method }) => (method === 'PATCH' ? {} : undefined);
    await openTrip();
    await choose('Marie');
    await button('Save').click();
    await expect.element(saved).toBeVisible();
    // The server has kept what it had.
    await expect.element(lookup).toHaveValue('Heron');
    await choose('Marie');
    await erase();
    await userEvent.keyboard('{Escape}');
    await expect.element(lookup).toHaveValue('Marie');
    await button('Save').click();
    await expect.poll(bodies).toEqual([sent('b2'), sent('b2')]);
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

  /** The app's own code saves while the user is in the lookup. Gives what lets the save end. */
  const saveFromCode = async (answer: () => { status?: number; body?: unknown }) => {
    const { isOver, release } = makeHold();
    server.override = ({ method }) =>
      method === 'PATCH' && bodies().length === 1 ? isOver.then(answer) : undefined;
    let record: CurrentRecord | null = null;
    const code = function Code() {
      record = useCurrentRecord();
      return null;
    };
    await open('/trip/t1', { manifest: withCode, extensions: { commands: { code } } });
    await expect.element(lookup).toHaveValue('Heron');
    await erase();
    const save = (record as CurrentRecord | null)?.save();
    await expect.poll(bodies).toHaveLength(1);
    return { save, release };
  };

  it('can be sent again when Escape follows a save by the app with nothing in it', async () => {
    const { save, release } = await saveFromCode(() => {
      server.tables.Trips = [{ id: 't1', name: 'Out' } as IRecord];
      return {};
    });
    await userEvent.keyboard('{Escape}');
    await expect.element(lookup).toHaveValue('Heron');
    release();
    await save;
    await expect.element(saved).toBeVisible();
    await expect.element(lookup).toHaveValue('Heron');
    await button('Save').click();
    await expect.poll(bodies).toHaveLength(2);
    expect(bodies()[1]).toEqual(anew('b1'));
  });

  it('is as it was when Escape follows a save by the app that fails', async () => {
    const { save, release } = await saveFromCode(() => ({ status: 500 }));
    release();
    await save;
    await userEvent.keyboard('{Escape}');
    await expect.element(lookup).toHaveValue('Heron');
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
