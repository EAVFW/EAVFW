import type { IRecord, ManifestDefinition } from '@eavfw/manifest';
import { expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { polyManifest } from './fields/testPoly';
import { useChoices, useLookup, usePolyLookup, useRecordForm } from './index';
import type { FieldModel, RecordFormState } from './index';
import { makeHold } from './testHold';
import { openOwnUi } from './testOwnUi';
import { button, server } from './testPage';

const { Trip, Boat } = polyManifest.entities;
const attribute = (logicalName: string, type: object) => ({
  logicalName,
  displayName: logicalName,
  type,
});
const meals = { type: 'choices', logicalName: 'meal', options: { Lunch: 0, Dinner: 1 } };

/** A trip about a boat or its crew, with one or more meals. */
const manifest = {
  entities: {
    ...polyManifest.entities,
    Trip: { ...Trip, attributes: { ...Trip.attributes, Meals: attribute('meals', meals) } },
    Meal: {
      ...Boat,
      logicalName: 'meal',
      collectionSchemaName: 'Meals',
      attributes: { Meal: attribute('meal', { ...meals, type: 'choice' }) },
    },
  },
} as unknown as ManifestDefinition;

interface PartProps {
  field: FieldModel;
  form: RecordFormState;
}

function About({ field, form }: PartProps) {
  const lookup = usePolyLookup(field, form);
  const { targets, target, setTarget, id, choose, setDraft, isSent } = lookup;
  const entityName = target?.lookupEntity ?? '';
  const { options, selectedLabel, search, setSearch, setIsOpen } = useLookup({
    entityName,
    selectedId: id,
  });
  return (
    <>
      <p>{`About ${entityName} ${selectedLabel}`}</p>
      {targets.map((kind) => (
        <button key={kind.key} onClick={() => setTarget(kind)}>
          {kind.lookupEntity}
        </button>
      ))}
      <input
        aria-label="Find"
        value={search ?? ''}
        onFocus={() => setIsOpen(true)}
        onChange={(event) => setSearch(event.target.value)}
      />
      <button
        onClick={() => {
          choose(null);
          setDraft({ name: 'Tern' });
        }}
      >
        Another boat
      </button>
      {options.map((option) => (
        <button key={option.id} disabled={isSent} onClick={() => choose(option.id)}>
          {option.label}
        </button>
      ))}
    </>
  );
}

function Meals({ field, form }: PartProps) {
  const { chosen, choose } = useChoices(field, form);
  return (
    <>
      {field.options.map(({ value, label }) => (
        <label key={value}>
          <input
            type="checkbox"
            checked={chosen.includes(value)}
            onChange={({ target }) =>
              choose(
                target.checked ? [...chosen, value] : chosen.filter((other) => other !== value),
              )
            }
          />
          {label}
        </label>
      ))}
    </>
  );
}

function MyTrip({ about: name }: { about: string }) {
  const form = useRecordForm({ entityName: 'trip', recordId: 't1' });
  const fields = form.tabs.flatMap(({ columns }) =>
    columns.flatMap(({ sections }) => sections.flatMap((section) => section.fields)),
  );
  const find = (wanted: string) => fields.find(({ logicalName }) => logicalName === wanted);
  const about = find(name);
  const eaten = find('meals');
  if (form.isLoading || !about || !eaten) return null;
  return (
    <>
      <About field={about} form={form} />
      <Meals field={eaten} form={form} />
      <button onClick={() => void form.save()}>Save</button>
    </>
  );
}

it('gives a page without a kit a lookup of several kinds, and several choices', async () => {
  server.reset({
    Trips: [{ id: 't1', name: 'Out', boatid: 'b1' }],
    Boats: [{ id: 'b1', name: 'Marie' }],
    Crews: [{ id: 'c1', name: 'Anders' }],
    Meals: [{ id: 'm1', tripid: 't1', meal: 1 }],
  });
  await openOwnUi(<MyTrip about="inlineid" />, manifest);
  await expect.element(page.getByText('About boat Marie')).toBeVisible();
  await button('crew').click();
  await page.getByRole('textbox', { name: 'Find' }).fill('And');
  await button('Anders').click();
  await expect.element(page.getByText('About crew Anders')).toBeVisible();
  const dinner = page.getByRole('checkbox', { name: 'Dinner' });
  await expect.element(dinner).toBeChecked();
  await dinner.click();
  await page.getByRole('checkbox', { name: 'Lunch' }).click();
  await button('Save').click();
  await expect
    .poll(() => server.sent('PATCH')[0]?.body)
    .toEqual({ boatid: null, crewid: 'c1', meals: [{ meal: 0 }], 'meals@deleted': ['m1'] });
});

it('leaves a lookup of several kinds empty for the kind that was not chosen', async () => {
  server.reset({
    Trips: [{ id: 't1', name: 'Out' }],
    Boats: [{ id: 'b1', name: 'Marie' }],
    Crews: [{ id: 'c1', name: 'Anders' }],
    Meals: [],
  });
  await openOwnUi(<MyTrip about="betweenid" />, manifest);
  await button('crew').click();
  await page.getByRole('textbox', { name: 'Find' }).fill('And');
  await button('Anders').click();
  await expect.element(page.getByText('About crew Anders')).toBeVisible();
  await button('boat').click();
  await expect.element(page.getByText('About boat', { exact: true })).toBeVisible();
  const addresses = server.requests.map(({ url }) => url.pathname);
  expect(addresses).not.toContain('/api/entities/Boats/records/c1');
  await button('crew').click();
  await expect.element(page.getByText('About crew Anders')).toBeVisible();
});

it('says that a new row of a lookup cannot be changed until its id is known', async () => {
  const { isOver, release } = makeHold();
  server.reset({
    Trips: [{ id: 't1', name: 'Out' }],
    Boats: [{ id: 'b1', name: 'Marie' }],
    Crews: [],
    Meals: [],
  });
  const tripboatreferences = [{ id: 'r1', boatid: 'b1', boat: { id: 'b1', name: 'Marie' } }];
  server.override = ({ method, url }) => {
    if (method === 'PATCH') return {};
    if (server.sent('PATCH').length === 0 || !url.pathname.endsWith('/t1')) return undefined;
    const value = { id: 't1', name: 'Out', tripboatreferences };
    return isOver.then(() => ({ body: { value } }));
  };
  await openOwnUi(<MyTrip about="splitid" />, manifest);
  await page.getByRole('textbox', { name: 'Find' }).fill('Mar');
  await button('Marie').click();
  await expect.element(button('Marie')).toBeEnabled();
  await button('Save').click();
  await expect.poll(() => server.sent('PATCH')).toHaveLength(1);
  await expect.element(button('Marie')).toBeDisabled();
  release();
  await expect.element(button('Marie')).toBeEnabled();
});

it('sends one row for a new record that takes the place of what was cleared just before', async () => {
  const tripboatreferences = [{ id: 'r1', boatid: 'b1', boat: { id: 'b1', name: 'Marie' } }];
  server.reset({
    Trips: [{ id: 't1', name: 'Out', tripboatreferences } as IRecord],
    Boats: [{ id: 'b1', name: 'Marie' }],
    Crews: [],
    Meals: [],
  });
  await openOwnUi(<MyTrip about="splitid" />, manifest);
  await expect.element(page.getByText('About boat Marie')).toBeVisible();
  await button('Another boat').click();
  await button('Save').click();
  await expect
    .poll(() => server.sent('PATCH').map(({ body }) => body))
    .toEqual([
      { tripboatreferences: [{ boat: { name: 'Tern' } }], 'tripboatreferences@deleted': ['r1'] },
    ]);
});
